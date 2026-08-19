import { el, btn, canvas, loop, onCleanup } from '../core/dom.js';
import { note, chord, click, now, stopAll, pad, mtof } from '../core/audio.js';
import { MODES, CH } from '../core/theory.js';

/**
 * A curva de energia de uma forma.
 *
 * Tudo o que o app ensina até aqui acontece dentro de segundos. Isto acontece ao longo de
 * minutos: como a peça distribui energia no tempo. É a decisão que mais determina se uma
 * música "anda", e é a que menos se ensina — porque não cabe num acorde nem numa escala.
 *
 * Três curvas independentes, desenháveis com o rato ou o dedo:
 *   densidade — quantos eventos por unidade de tempo
 *   registo   — quão agudo é o material
 *   dinâmica  — quão forte
 * O esboço sonoro é gerado a partir delas, para que a curva deixe de ser teoria.
 */

const M = 48;                                  // pontos de controlo por curva
const FORMAS = {
  'AABA': { secs: [['A', 8], ['A', 8], ['B', 8], ['A', 8]], d: 'O padrão do songbook. O último A soa a casa porque houve um B.' },
  'verso–refrão': { secs: [['V', 8], ['R', 8], ['V', 8], ['R', 8], ['P', 8], ['R', 8]], d: 'V=verso, R=refrão, P=ponte. A ponte existe para tornar o último refrão maior.' },
  'crescendo único': { secs: [['1', 12], ['2', 12], ['3', 12], ['4', 12]], d: 'Sem retorno: uma só subida. Funciona quando o material é hipnótico, falha quando é narrativo.' },
  'arco': { secs: [['i', 8], ['ii', 8], ['clímax', 8], ['iii', 8], ['fim', 8]], d: 'Sobe, chega, desce. A forma mais antiga e a mais difícil de estragar.' }
};
const CURVAS = [
  { id: 'dens', n: 'densidade', cor: '#5ec4b6', d: 'quantos eventos por compasso' },
  { id: 'reg',  n: 'registo',   cor: '#e0a458', d: 'quão agudo é o material' },
  { id: 'din',  n: 'dinâmica',  cor: '#b98be0', d: 'quão forte' }
];
const PERFIS = {
  'plano (o erro comum)': { dens: () => 0.5, reg: () => 0.5, din: () => 0.5 },
  'arco clássico':        { dens: u => 0.25 + 0.6 * Math.sin(Math.PI * u), reg: u => 0.2 + 0.65 * Math.sin(Math.PI * u), din: u => 0.32 + 0.5 * Math.sin(Math.PI * u) },
  'escadas (verso–refrão)': { dens: u => 0.3 + 0.45 * (Math.floor(u * 6) % 2), reg: u => 0.35 + 0.4 * (Math.floor(u * 6) % 2), din: u => 0.3 + 0.5 * (Math.floor(u * 6) % 2) },
  'recuo antes do fim':   { dens: u => u < 0.7 ? 0.3 + u : (u < 0.8 ? 0.12 : 0.95), reg: u => u < 0.8 ? 0.3 + u * 0.4 : 0.9, din: u => u < 0.7 ? 0.3 + u * 0.5 : (u < 0.8 ? 0.1 : 1) }
};

export default {
  id: 'energia',
  nav: '15 · Curva de energia',
  title: 'A curva de energia de uma forma',
  sub: 'A arquitetura no tempo — o que decide se a peça anda ou fica parada.',
  build(r) {
    r.appendChild(el('div', '', `
    <p>Uma peça pode ter harmonia interessante, melodia bem construída e ritmo bem escolhido, e
    mesmo assim não andar. Quando isso acontece, o problema quase nunca está no material — está na
    <b>distribuição de energia ao longo do tempo</b>.</p>
    <p>Energia aqui não é uma metáfora vaga: decompõe-se em três parâmetros mensuráveis e
    independentes — <b>densidade</b> (quantos eventos), <b>registo</b> (quão agudo) e
    <b>dinâmica</b> (quão forte). Desenha-as abaixo e ouve o esboço. O diagnóstico mais frequente
    em música que não anda: as três linhas estão planas. O clímax mais eficaz: as três sobem
    juntas <i>depois</i> de terem descido juntas.</p>`));

    const c = el('div', 'card'); r.appendChild(c);
    const cv = canvas(c, 380, 'Três curvas de energia sobre a forma da peça: densidade, registo e dinâmica.');
    const rw = el('div', 'row'); c.appendChild(rw);
    const rw2 = el('div', 'row'); c.appendChild(rw2);
    const rw3 = el('div', 'row'); c.appendChild(rw3);
    const ro = el('div', 'readout'); c.appendChild(ro);

    let forma = 'AABA', edit = 'dens', tocando = false, prog = 0, t0Play = 0, timerId = null;
    const dados = {};
    function aplicarPerfil(nome) {
      const p = PERFIS[nome];
      CURVAS.forEach(cu => { dados[cu.id] = Array.from({ length: M }, (_, i) => Math.max(0.02, Math.min(1, p[cu.id](i / (M - 1))))); });
    }
    aplicarPerfil('arco clássico');

    Object.keys(FORMAS).forEach(k => rw.appendChild(btn(k, () => { forma = k; upd(); }, k === forma ? 'on' : '')));
    rw2.appendChild(el('span', 'tag', 'desenhar'));
    const eb = CURVAS.map(cu => {
      const b = btn(cu.n, () => { edit = cu.id; upd(); }, cu.id === edit ? 'on' : '');
      b.style.borderColor = cu.id === edit ? cu.cor : '';
      return b;
    });
    eb.forEach(b => rw2.appendChild(b));
    rw2.appendChild(el('span', 'tag', 'perfis'));
    Object.keys(PERFIS).forEach(k => rw2.appendChild(btn(k, () => { aplicarPerfil(k); upd(); })));

    const playBtn = btn('▶ ouvir o esboço', () => {
      if (tocando) { parar(); return; }
      tocar();
    }, 'pri');
    rw3.appendChild(playBtn);
    rw3.appendChild(btn('achatar', () => { CURVAS.forEach(cu => dados[cu.id] = Array(M).fill(0.5)); upd(); }));

    /* ---------- desenho por arrasto ---------- */
    let pintando = false;
    const pos = ev => {
      const b = cv.c.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (ev.clientX - b.left) / b.width));
      const padT = 34, padB = 34;
      const y = Math.max(0, Math.min(1, 1 - (ev.clientY - b.top - padT) / (b.height - padT - padB)));
      return { i: Math.round(u * (M - 1)), v: Math.max(0.02, Math.min(1, y)) };
    };
    const pintar = ev => { const { i, v } = pos(ev); dados[edit][i] = v;
      if (i > 0) dados[edit][i - 1] = (dados[edit][i - 1] + v) / 2;
      if (i < M - 1) dados[edit][i + 1] = (dados[edit][i + 1] + v) / 2; upd(); };
    cv.c.style.cursor = 'crosshair';
    cv.c.addEventListener('pointerdown', e => { pintando = true; cv.c.setPointerCapture(e.pointerId); pintar(e); });
    cv.c.addEventListener('pointermove', e => { if (pintando) pintar(e); });
    cv.c.addEventListener('pointerup', () => { pintando = false; });

    /* ---------- diagnóstico ---------- */
    const amplitude = a => Math.max(...a) - Math.min(...a);
    function upd() {
      Array.from(rw.children).forEach(b => b.classList.toggle('on', b.textContent === forma));
      eb.forEach((b, i) => { b.classList.toggle('on', CURVAS[i].id === edit); b.style.borderColor = CURVAS[i].id === edit ? CURVAS[i].cor : ''; });
      const amps = CURVAS.map(cu => amplitude(dados[cu.id]));
      const planas = amps.filter(a => a < 0.2).length;
      const pico = dados.dens.indexOf(Math.max(...dados.dens)) / (M - 1);
      let diag;
      if (planas === 3) diag = '<span style="color:var(--hot)">As três curvas estão planas.</span> É o desenho de uma peça que não anda: nada muda ao longo do tempo, e por isso nada é ouvido como chegada.';
      else if (planas >= 1) diag = `${planas} de 3 curvas quase planas. Costuma ser sinal de que o contraste está a ser feito por um único parâmetro — funciona, mas cansa.`;
      else if (pico > 0.9) diag = 'O pico está mesmo no fim. Funciona em música de acumulação; se houver letra, a última palavra fica sem espaço.';
      else if (pico < 0.25) diag = 'O pico está no início. É difícil de sustentar: tudo o que vem depois soa a queda.';
      else diag = `Pico de densidade a <b>${Math.round(pico * 100)}%</b> da peça. É a zona onde a maior parte da música ocidental põe o clímax — perto da secção de ouro, entre 60 e 75%.`;
      ro.innerHTML = `<b>${forma}</b> — ${FORMAS[forma].d}<br>` +
        CURVAS.map((cu, i) => `<span style="color:${cu.cor}">${cu.n}</span> amplitude ${amps[i].toFixed(2)}`).join(' · ') +
        `<br><span style="color:var(--dim)">${diag}</span>`;
    }
    upd();

    /* ---------- sonificação ---------- */
    const ESCALA = MODES[0].s;
    function tocar() {
      stopAll();
      tocando = true; playBtn.textContent = '■ parar'; playBtn.classList.add('on');
      const dur = 22, t0 = now() + 0.1;
      t0Play = t0;
      const passos = 128, dt = dur / passos;
      const PROG = [[0, 'maj7'], [9, 'm7'], [5, 'maj7'], [7, 'dom7']];
      for (let i = 0; i < passos; i++) {
        const u = i / (passos - 1), k = Math.min(M - 1, Math.round(u * (M - 1)));
        const d = dados.dens[k], reg = dados.reg[k], din = dados.din[k];
        const t = t0 + i * dt;
        if (i % 8 === 0) {
          const ch = PROG[(i / 8) % PROG.length];
          CH[ch[1]].forEach(iv => pad(mtof(48 + ch[0] + iv), t, dt * 8.2, 0.012 + din * 0.03));
        }
        if (i % 4 === 0) click(t, i % 16 === 0);
        // a densidade governa a probabilidade de haver evento; usa-se um limiar determinista
        const eventos = Math.round(d * 3);
        for (let e = 0; e < eventos; e++) {
          const grau = ESCALA[(i * 3 + e * 2) % 7];
          const oitava = Math.round(reg * 2);
          note(48 + 12 * oitava + grau + 12, t + e * dt / Math.max(1, eventos), dt * 1.1, 0.03 + din * 0.13);
        }
      }
      timerId = setTimeout(parar, dur * 1000 + 400);
      onCleanup(() => clearTimeout(timerId));
    }
    function parar() {
      tocando = false; prog = 0; stopAll();
      if (timerId) clearTimeout(timerId);
      playBtn.textContent = '▶ ouvir o esboço'; playBtn.classList.remove('on');
    }
    onCleanup(parar);

    loop(() => {
      const { w, h } = cv.fit(), g = cv.ctx;
      g.clearRect(0, 0, w, h);
      const padL = 8, padR = 8, padT = 34, padB = 34;
      const W = w - padL - padR, H = h - padT - padB;
      const X = u => padL + u * W, Y = v => padT + H - v * H;

      // secções da forma
      const secs = FORMAS[forma].secs;
      const total = secs.reduce((a, s) => a + s[1], 0);
      let acum = 0;
      secs.forEach((s, i) => {
        const u0 = acum / total; acum += s[1];
        const u1 = acum / total;
        g.fillStyle = i % 2 ? 'rgba(255,255,255,.022)' : 'rgba(255,255,255,.008)';
        g.fillRect(X(u0), padT, X(u1) - X(u0), H);
        g.strokeStyle = 'rgba(255,255,255,.06)';
        g.beginPath(); g.moveTo(X(u0), padT); g.lineTo(X(u0), padT + H); g.stroke();
        g.fillStyle = '#59636f'; g.font = '11px ui-monospace,monospace'; g.textAlign = 'center';
        g.fillText(s[0], (X(u0) + X(u1)) / 2, padT - 12);
      });
      g.textAlign = 'left';
      // linha de meio
      g.strokeStyle = 'rgba(255,255,255,.05)';
      g.beginPath(); g.moveTo(padL, Y(0.5)); g.lineTo(w - padR, Y(0.5)); g.stroke();

      CURVAS.forEach(cu => {
        const a = dados[cu.id], ativo = cu.id === edit;
        g.beginPath();
        a.forEach((v, i) => { const p = { x: X(i / (M - 1)), y: Y(v) }; i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); });
        g.strokeStyle = cu.cor;
        g.globalAlpha = ativo ? 1 : 0.42;
        g.lineWidth = ativo ? 2.6 : 1.6;
        g.stroke();
        if (ativo) {
          g.lineTo(X(1), Y(0)); g.lineTo(X(0), Y(0)); g.closePath();
          g.globalAlpha = 0.10; g.fillStyle = cu.cor; g.fill();
        }
        g.globalAlpha = 1;
      });

      if (tocando) {
        const u = Math.max(0, Math.min(1, (now() - t0Play) / 22));
        g.strokeStyle = '#fff2dc'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(X(u), padT); g.lineTo(X(u), padT + H); g.stroke();
      }
      g.fillStyle = '#6c7787'; g.font = '11px ui-monospace,monospace';
      g.fillText('arrasta para desenhar · ' + CURVAS.find(x => x.id === edit).n, 14, h - 10);
    });

    r.appendChild(el('div', 'note', `<p><b>Por que três parâmetros e não um:</b> porque são independentes, e é da
    independência que nasce o interesse. Uma secção densa mas grave e suave soa a agitação contida; uma secção rala
    mas aguda e forte soa a exposição. Subir os três ao mesmo tempo é o clímax óbvio — e é por ser óbvio que só
    resulta uma vez por peça.</p>`));

    r.appendChild(el('div', 'train', `<h4>Treino</h4>
    <p><b>1.</b> Desenha o perfil "plano" e ouve 20 segundos. Depois o "arco clássico". A diferença que ouves não
    tem nada a ver com harmonia nem com melodia — é só distribuição no tempo.</p>
    <p><b>2.</b> Experimenta o "recuo antes do fim": baixa tudo mesmo antes do último refrão. É o truque mais
    fiável que existe para fazer uma secção soar maior sem lhe acrescentar nada.</p>
    <p><b>3.</b> Pega numa música tua e desenha aqui, de memória, a curva que achas que ela tem. Depois ouve-a e
    desenha a que ela tem mesmo. A distância entre os dois desenhos é a tua lista de trabalho.</p>`));
    this._state = () => ({ f: forma, c: edit });
    this._restore = st => { if (st.f && FORMAS[st.f]) forma = st.f; if (st.c) edit = st.c; upd(); };
  },
  state() { return this._state ? this._state() : {}; },
  restore(st) { if (this._restore) this._restore(st); }
};
