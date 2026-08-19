import { el, btn, onCleanup } from '../core/dom.js';
import { note, chord, click, now, stopAll } from '../core/audio.js';
import { IVL, CH } from '../core/theory.js';
import { load, save, persistente, exportJSON, importJSON } from '../core/storage.js';

/**
 * Treino de ouvido com repetição espaçada (SM-2).
 *
 * O quiz aleatório da versão anterior não tinha memória: perguntava à sorte e mostrava uma
 * percentagem. Aqui cada item carrega o seu próprio agendamento, por isso o app pergunta
 * aquilo que estás prestes a esquecer, e deixa de perguntar aquilo que já dominas.
 *
 * SM-2 (Wozniak, 1987), a base do Anki:
 *   ef' = ef + (0.1 − (5−q)(0.08 + (5−q)·0.02)),  mínimo 1.3
 *   q < 3  → repetições = 0, intervalo = 1 dia
 *   q >= 3 → intervalo = 1, depois 6, depois intervalo × ef'
 * A qualidade q vem do acerto e do tempo de resposta: acertar depressa vale mais do que
 * acertar depois de hesitar, porque o objetivo é reconhecimento e não dedução.
 */

const DIA = 86400000;

/* ---------- banco de itens ---------- */
const ITENS = [];
[3, 4, 5, 6, 7, 8, 9, 10, 11].forEach(s => ITENS.push({
  id: 'ivl' + s, tipo: 'intervalo', n: IVL[s],
  tocar() {
    stopAll();
    const b = 55 + Math.floor(Math.random() * 10), t = now() + 0.05;
    note(b, t, 0.6, 0.14); note(b + s, t + 0.55, 0.9, 0.14);
    note(b, t + 1.7, 1.1, 0.11); note(b + s, t + 1.7, 1.1, 0.11);
  }
}));
[
  { n: 'autêntica (V–I)',      c: [[2, 'm7'], [7, 'dom7'], [0, 'maj7']] },
  { n: 'enganadora (V–vi)',    c: [[2, 'm7'], [7, 'dom7'], [9, 'm7']] },
  { n: 'plagal (IV–I)',        c: [[0, 'maj7'], [5, 'maj7'], [0, 'maj7']] },
  { n: 'meia cadência (→V)',   c: [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, 'dom7']] }
].forEach((x, i) => ITENS.push({
  id: 'cad' + i, tipo: 'cadência', n: x.n,
  tocar() {
    stopAll(); const t = now() + 0.05;
    x.c.forEach((ch, j) => chord([48 + ch[0]].concat(CH[ch[1]].map(v => 60 + ((ch[0] + v) % 12))), t + j * 0.95, 1.15, 0.075));
  }
}));
[
  { n: '3/4', g: [2, 2, 2] }, { n: '6/8', g: [3, 3] }, { n: '12/8', g: [3, 3, 3, 3] },
  { n: '4/4', g: [2, 2, 2, 2] }, { n: '7/8', g: [3, 2, 2] }
].forEach((x, i) => ITENS.push({
  id: 'met' + i, tipo: 'métrica', n: x.n,
  tocar() {
    stopAll(); const bd = 60 / 84, step = bd / x.g[0]; let t = now() + 0.1;
    for (let bar = 0; bar < 4; bar++) x.g.forEach(g => { for (let k = 0; k < g; k++) { click(t, k === 0); t += step; } });
  }
}));

const PARES = tipo => ITENS.filter(i => i.tipo === tipo);

/* ---------- SM-2 ---------- */
function novoCartao() { return { ef: 2.5, reps: 0, intervalo: 0, prox: 0, acertos: 0, erros: 0, conf: {} }; }
export function sm2(cartao, q, agora) {
  const c = { ...cartao };
  c.ef = Math.max(1.3, c.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  if (q < 3) { c.reps = 0; c.intervalo = 1; }
  else {
    c.reps += 1;
    c.intervalo = c.reps === 1 ? 1 : (c.reps === 2 ? 6 : Math.round(c.intervalo * c.ef));
  }
  c.prox = agora + c.intervalo * DIA;
  return c;
}
export const qualidade = (certo, ms) => certo ? (ms < 2500 ? 5 : (ms < 6000 ? 4 : 3)) : 2;

export default {
  id: 'treino',
  nav: '16 · Treino de ouvido',
  title: 'Treino',
  sub: 'Repetição espaçada: o app pergunta o que estás prestes a esquecer.',
  build(r) {
    let estado = load('sm2', {});
    ITENS.forEach(i => { if (!estado[i.id]) estado[i.id] = novoCartao(); });
    const guardar = () => save('sm2', estado);

    r.appendChild(el('div', '', `
    <p>Esquecer é previsível. Existe uma curva, e o melhor momento para rever uma coisa é
    imediatamente antes de a perderes — mais cedo é desperdício, mais tarde é começar do zero.
    O agendamento abaixo usa o <b>SM-2</b>, o algoritmo que está por trás do Anki: cada item tem
    um intervalo próprio que cresce quando acertas e colapsa quando falhas.</p>
    <p>Regra da casa: <b>responde antes de repetir o som</b>. Repetir antes de arriscar treina a
    memória de curto prazo, que não é o que queres treinar.</p>`));

    /* ---------- sessão agendada ---------- */
    const c = el('div', 'card'); r.appendChild(c);
    c.appendChild(el('h3', null, 'Sessão de hoje'));
    const info = el('div', 'readout'); c.appendChild(info);
    const opts = el('div', 'row'); c.appendChild(opts);
    const fb = el('div', 'readout'); c.appendChild(fb);
    const ctrl = el('div', 'row'); c.appendChild(ctrl);

    let atual = null, tPergunta = 0, sessao = { certos: 0, total: 0 };

    function vencidos() {
      const agora = Date.now();
      return ITENS.filter(i => (estado[i.id].prox || 0) <= agora);
    }
    function proximaData() {
      const ds = ITENS.map(i => estado[i.id].prox || 0).filter(p => p > Date.now());
      if (!ds.length) return null;
      return new Date(Math.min(...ds));
    }
    function resumo() {
      const v = vencidos().length;
      const novos = ITENS.filter(i => estado[i.id].reps === 0).length;
      const prox = proximaData();
      info.innerHTML = `<b>${v}</b> ${v === 1 ? 'item vencido' : 'itens vencidos'} de ${ITENS.length}` +
        ` · ${novos} por aprender` +
        (prox ? ` · próxima revisão: <b>${prox.toLocaleDateString()}</b>` : '') +
        (sessao.total ? ` · nesta sessão: <b>${sessao.certos}/${sessao.total}</b>` : '') +
        (persistente() ? '' : ' · <span style="color:var(--hot)">sem persistência neste contexto: exporta o progresso</span>');
    }

    function perguntar() {
      const pool = vencidos();
      if (!pool.length) {
        atual = null; opts.innerHTML = '';
        fb.innerHTML = '<b>Nada vencido.</b> Volta amanhã — ou usa o treino livre abaixo, que não mexe no agendamento.';
        resumo(); return;
      }
      // primeiro os que nunca foram vistos, depois os mais atrasados
      pool.sort((a, b) => (estado[a.id].reps - estado[b.id].reps) || ((estado[a.id].prox || 0) - (estado[b.id].prox || 0)));
      atual = pool[Math.min(pool.length - 1, Math.floor(Math.random() * Math.min(4, pool.length)))];
      tPergunta = performance.now();
      atual.tocar();
      fb.innerHTML = `A ouvir um item de <b>${atual.tipo}</b>. Escolhe.`;
      opts.innerHTML = '';
      PARES(atual.tipo).forEach(alt => opts.appendChild(btn(alt.n, () => responder(alt))));
      resumo();
    }

    function responder(alt) {
      if (!atual) return;
      const certo = alt.id === atual.id;
      const ms = performance.now() - tPergunta;
      const cart = estado[atual.id];
      if (certo) cart.acertos++; else { cart.erros++; cart.conf[alt.id] = (cart.conf[alt.id] || 0) + 1; }
      estado[atual.id] = { ...sm2(cart, qualidade(certo, ms), Date.now()), acertos: cart.acertos, erros: cart.erros, conf: cart.conf };
      sessao.total++; if (certo) sessao.certos++;
      guardar();
      const dias = estado[atual.id].intervalo;
      fb.innerHTML = (certo
        ? '<span style="color:var(--ok)">✓ certo</span>'
        : `<span style="color:var(--hot)">✗ era <b>${atual.n}</b></span>`) +
        ` · volta a aparecer daqui a <b>${dias} ${dias === 1 ? 'dia' : 'dias'}</b>` +
        ` · facilidade ${estado[atual.id].ef.toFixed(2)}`;
      atual = null; opts.innerHTML = '';
      resumo(); diagnostico();
    }

    ctrl.appendChild(btn('▶ próxima', () => perguntar(), 'pri'));
    ctrl.appendChild(btn('repetir o som', () => { if (atual) atual.tocar(); }));
    ctrl.appendChild(btn('⤓ exportar progresso', () => exportJSON('7th-sense-progresso.json', { versao: 1, sm2: estado })));
    ctrl.appendChild(btn('⤒ importar', () => importJSON().then(o => {
      if (o && o.sm2) { estado = o.sm2; ITENS.forEach(i => { if (!estado[i.id]) estado[i.id] = novoCartao(); }); guardar(); resumo(); diagnostico(); }
    }).catch(() => {})));
    ctrl.appendChild(btn('reiniciar', () => {
      estado = {}; ITENS.forEach(i => estado[i.id] = novoCartao());
      sessao = { certos: 0, total: 0 }; guardar(); resumo(); diagnostico(); fb.innerHTML = 'Agendamento reposto.';
    }));

    /* ---------- diagnóstico ---------- */
    const cd = el('div', 'card'); r.appendChild(cd);
    cd.appendChild(el('h3', null, 'Diagnóstico'));
    const diag = el('div', 'readout'); cd.appendChild(diag);
    function diagnostico() {
      const linhas = [];
      ITENS.forEach(i => {
        const c2 = estado[i.id];
        const tot = c2.acertos + c2.erros;
        if (tot < 3) return;
        const taxa = c2.acertos / tot;
        if (taxa >= 0.8) return;
        const conf = Object.keys(c2.conf).sort((a, b) => c2.conf[b] - c2.conf[a])[0];
        const alvo = ITENS.find(x => x.id === conf);
        linhas.push(`<b>${i.n}</b> — ${Math.round(taxa * 100)}% de acerto em ${tot} tentativas` +
          (alvo ? `, confundes sobretudo com <b>${alvo.n}</b>` : ''));
      });
      const dominados = ITENS.filter(i => estado[i.id].intervalo >= 21).length;
      diag.innerHTML = (linhas.length
        ? 'Pontos fracos:<br>' + linhas.join('<br>')
        : 'Ainda sem dados suficientes — faz pelo menos três tentativas por item.') +
        `<br><span style="color:var(--dim)">itens com intervalo de 21 dias ou mais (dominados): <b>${dominados}/${ITENS.length}</b></span>`;
    }

    resumo(); diagnostico();

    /* ---------- treino livre (não mexe no agendamento) ---------- */
    r.appendChild(el('h3', null, 'Treino livre'));
    r.appendChild(el('p', 'readout', 'Os mesmos três jogos sem agendamento — para aquecer ou para insistir num tipo específico. Não afeta a repetição espaçada.'));
    ['intervalo', 'cadência', 'métrica'].forEach(tipo => {
      const cc = el('div', 'card'); r.appendChild(cc);
      cc.appendChild(el('h3', null, tipo[0].toUpperCase() + tipo.slice(1)));
      let alvo = null, sc = 0, n = 0;
      const rw = el('div', 'row'), rw2 = el('div', 'row'), ro = el('div', 'readout');
      cc.appendChild(rw); cc.appendChild(rw2); cc.appendChild(ro);
      const pares = PARES(tipo);
      const nova = () => { alvo = pares[Math.floor(Math.random() * pares.length)]; alvo.tocar(); ro.innerHTML = 'A ouvir… escolhe.'; };
      rw.appendChild(btn('▶ nova pergunta', nova, 'pri'));
      rw.appendChild(btn('repetir', () => { if (alvo) alvo.tocar(); }));
      pares.forEach(alt => rw2.appendChild(btn(alt.n, () => {
        if (!alvo) { ro.innerHTML = 'Clica em "nova pergunta" primeiro.'; return; }
        n++; const certo = alt.id === alvo.id; if (certo) sc++;
        ro.innerHTML = (certo ? '<span style="color:var(--ok)">✓ certo</span>'
          : `<span style="color:var(--hot)">✗ era <b>${alvo.n}</b></span>`) +
          ` &nbsp;·&nbsp; <span class="score">${sc}/${n} (${Math.round(sc / n * 100)}%)</span>`;
        alvo = null;
      })));
    });

    r.appendChild(el('div', 'note', `<p><b>Rotina sugerida (10 min/dia):</b> faz a sessão agendada até não haver
    itens vencidos — normalmente 3 a 5 minutos depois da primeira semana — e usa o resto do tempo a cantar aquilo
    que erraste. Se o diagnóstico não melhorar em duas semanas, o problema é o método e não o ouvido: abranda o
    andamento dos exemplos e canta a resposta antes de a escolher.</p>`));
    r.appendChild(el('div', 'train', `<h4>Treino</h4>
    <p><b>1.</b> Faz a sessão agendada todos os dias durante duas semanas, mesmo que sejam dois minutos. A curva de
    esquecimento não negoceia com sessões longas e esporádicas.</p>
    <p><b>2.</b> Exporta o progresso ao fim de cada semana. Além de segurança, o ficheiro é um registo do que
    realmente melhorou.</p>
    <p><b>3.</b> Quando um item chegar aos 21 dias de intervalo, testa-o fora do app: no instrumento, sem opções
    à escolha. Reconhecer entre quatro botões é mais fácil do que reconhecer no mundo.</p>`));

    onCleanup(() => { guardar(); stopAll(); });
  }
};
