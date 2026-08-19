import { el, btn, canvas, loop, onCleanup } from '../core/dom.js';
import { note, chord, click, now, stopAll, scheduler, pad, mtof } from '../core/audio.js';
import { PC, CH } from '../core/theory.js';

/**
 * Ritmo: célula, colar e ritmo harmónico.
 *
 * O módulo da métrica trata de compasso. Este trata de ritmo, que é outra coisa: que ataques
 * acontecem dentro do compasso, como se transformam, e a que velocidade a harmonia se move
 * por baixo deles.
 *
 * A metáfora é deliberadamente a mesma do módulo 2: um padrão rítmico é um conjunto
 * assimétrico de pontos num círculo — um colar. Rodar o colar é deslocar o padrão, e é
 * exatamente por isso que a clave 3-2 e a clave 2-3 são o mesmo objeto em posições diferentes.
 */

const PADROES = {
  'quatro no chão': { n: 16, on: [0, 4, 8, 12], d: 'Regular e simétrico: sem tensão, sem informação. Serve de chão, não de ideia.' },
  'tresillo':       { n: 16, on: [0, 3, 6],     d: '3+3+2. A assimetria mínima que gera balanço — a base de meio mundo rítmico.' },
  'cinquillo':      { n: 16, on: [0, 2, 3, 5, 6], d: 'O tresillo com os espaços preenchidos. Mesma espinha, mais densidade.' },
  'clave son 3-2':  { n: 16, on: [0, 3, 6, 10, 12], d: 'Cinco ataques em dezasseis. Três num compasso, dois no outro.' },
  'clave son 2-3':  { n: 16, on: [2, 4, 8, 11, 14], d: 'O mesmo colar rodado meia volta. Não é outro padrão — é o mesmo, noutra posição.' },
  'clave rumba':    { n: 16, on: [0, 3, 7, 10, 12], d: 'Um ataque desloca-se face à son. Uma unidade de diferença, outro género.' },
  'bossa':          { n: 16, on: [0, 3, 6, 10, 13], d: 'Variante com o último ataque adiado — o que lhe dá o carácter suspenso.' },
  'sino 12/8':      { n: 12, on: [0, 2, 4, 5, 7, 9, 11], d: 'O padrão de sino africano. Sete ataques em doze — exatamente o mesmo colar da escala maior.' }
};

export default {
  id: 'ritmo',
  nav: '8 · Ritmo',
  title: 'Ritmo: célula, colar e ritmo harmónico',
  sub: 'Um padrão rítmico é um colar assimétrico — e as regras são as mesmas das escalas.',
  build(r) {
    r.appendChild(el('div', '', `
    <p>Um padrão rítmico é um conjunto de pontos num círculo. Se o conjunto for simétrico
    (quatro no chão), nenhum ponto tem posição privilegiada e não há tensão. Se for assimétrico,
    aparecem um ponto de referência e uma direção — e é daí que vem o balanço.</p>
    <p>É literalmente a mesma matemática do módulo das escalas. Repara no <b>sino 12/8</b>:
    sete ataques em doze, com as mesmas distâncias da escala maior. Não é coincidência nem
    misticismo — é a mesma propriedade de máxima repartição num círculo, a aparecer nos dois
    domínios.</p>`));

    /* ---------- colar rítmico ---------- */
    const c = el('div', 'card'); r.appendChild(c);
    const cv = canvas(c, 380, 'Colar rítmico: círculo com os ataques do padrão marcados e um ponteiro a rodar.');
    const rw = el('div', 'row'); c.appendChild(rw);
    const rw2 = el('div', 'row'); c.appendChild(rw2);
    const ro = el('div', 'readout'); c.appendChild(ro);

    let key = 'clave son 3-2', rot = 0, retro = false, comp = false, bpm = 96, swing = 0, sched = null;

    const bs = Object.keys(PADROES).map(k => btn(k, () => { key = k; rot = 0; retro = false; comp = false; upd(); }, k === key ? 'on' : ''));
    bs.forEach(b => rw.appendChild(b));

    /** O padrão depois das transformações: rotação, retrogradação e complemento. */
    function padrao() {
      const p = PADROES[key], N = p.n;
      let on = p.on.slice();
      if (retro) on = on.map(v => (N - v) % N);
      if (comp) { const set = new Set(on); on = []; for (let i = 0; i < N; i++) if (!set.has(i)) on.push(i); }
      on = on.map(v => ((v + rot) % N + N) % N).sort((a, b) => a - b);
      return { N, on };
    }

    const tRow = el('div', 'row'); c.insertBefore(tRow, rw2);
    tRow.appendChild(el('span', 'tag', 'transformar'));
    tRow.appendChild(btn('◀ rodar', () => { rot--; upd(); }));
    tRow.appendChild(btn('rodar ▶', () => { rot++; upd(); }));
    const bRetro = btn('retrógrado', () => { retro = !retro; upd(); });
    const bComp = btn('complemento', () => { comp = !comp; upd(); });
    tRow.appendChild(bRetro); tRow.appendChild(bComp);
    tRow.appendChild(btn('repor', () => { rot = 0; retro = false; comp = false; upd(); }));

    const playBtn = btn('▶ tocar', () => {
      if (sched && sched.running) { sched.stop(); stopAll(); playBtn.textContent = '▶ tocar'; playBtn.classList.remove('on'); return; }
      const { N, on } = padrao();
      const set = new Set(on);
      const passo = () => (60 / bpm) / (N / 4);          // N passos por 4 tempos
      sched = scheduler(
        (i) => {
          const base = passo();
          if (!swing || N % 2) return base;
          return (i % 2 === 0) ? base * (1 + swing) : base * (1 - swing);
        },
        (t, i) => {
          const k = i % N;
          if (set.has(k)) note(72, t, 0.18, 0.16, 'triangle');
          if (k % (N / 4) === 0) click(t, k === 0);
        });
      sched.start();
      playBtn.textContent = '■ parar'; playBtn.classList.add('on');
    }, 'pri');
    rw2.appendChild(playBtn);
    onCleanup(() => { if (sched) sched.stop(); });

    const slider = (label, min, max, val, step, fn) => {
      rw2.appendChild(el('label', 'lb', label));
      const s = el('input'); s.type = 'range'; s.min = min; s.max = max; s.value = val; s.step = step;
      s.style.width = '120px'; s.oninput = () => { fn(+s.value); upd(); };
      rw2.appendChild(s);
    };
    slider('andamento', 50, 160, bpm, 1, v => bpm = v);
    slider('swing', 0, 0.34, 0, 0.01, v => swing = v);

    function upd() {
      bs.forEach(b => b.classList.toggle('on', b.textContent === key));
      bRetro.classList.toggle('on', retro); bComp.classList.toggle('on', comp);
      const { N, on } = padrao();
      // intervalos entre ataques consecutivos: a "impressão digital" do padrão
      const iv = on.map((v, i) => ((on[(i + 1) % on.length] - v + N) % N) || N);
      const razao = swing ? `${Math.round((1 + swing) / 2 * 100)}:${Math.round((1 - swing) / 2 * 100)}` : '50:50';
      ro.innerHTML = `<b>${key}</b>${rot ? ` · rodado ${rot > 0 ? '+' : ''}${rot}` : ''}${retro ? ' · retrógrado' : ''}${comp ? ' · complemento' : ''}` +
        ` — ${on.length} ataques em ${N} · intervalos <b>${iv.join('+')}</b> · swing <b>${razao}</b>` +
        `<br><span style="color:var(--dim)">${PADROES[key].d}</span>`;
      if (sched && sched.running) { sched.stop(); playBtn.click(); }
    }
    upd();

    this._state = () => ({ p: key, r: rot });
    this._restore = st => { if (st.p && PADROES[st.p]) key = st.p; if (st.r != null) rot = +st.r; upd(); };

    loop(() => {
      const { w, h } = cv.fit(), g = cv.ctx;
      g.clearRect(0, 0, w, h);
      const { N, on } = padrao(), set = new Set(on);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 40;
      const P = i => ({ x: cx + R * Math.sin(i / N * Math.PI * 2), y: cy - R * Math.cos(i / N * Math.PI * 2) });

      g.strokeStyle = '#1d242c'; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();

      // polígono dos ataques — a forma do padrão
      if (on.length > 1) {
        g.beginPath();
        on.forEach((v, i) => { const p = P(v); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); });
        g.closePath();
        g.fillStyle = 'rgba(224,164,88,.10)'; g.fill();
        g.strokeStyle = '#e0a458'; g.lineWidth = 1.8; g.stroke();
      }

      let passoAtual = -1;
      if (sched && sched.running) {
        const dec = (now() - (sched.startTime || 0));
        const dur = (60 / bpm) / (N / 4) * N;
        passoAtual = Math.floor((((dec % dur) + dur) % dur) / dur * N);
      }
      for (let i = 0; i < N; i++) {
        const p = P(i), ata = set.has(i), forte = i % (N / 4) === 0;
        const agora = i === passoAtual;
        g.beginPath(); g.arc(p.x, p.y, agora ? 11 : (ata ? 8 : (forte ? 5 : 3)), 0, 7);
        g.fillStyle = agora ? '#fff2dc' : (ata ? '#e0a458' : (forte ? '#5ec4b6' : '#39434f'));
        g.fill();
        if (forte) {
          g.fillStyle = '#4d5764'; g.font = '10px ui-monospace,monospace';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          const q = { x: cx + (R + 18) * Math.sin(i / N * Math.PI * 2), y: cy - (R + 18) * Math.cos(i / N * Math.PI * 2) };
          g.fillText(String(i / (N / 4) + 1), q.x, q.y);
        }
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.fillStyle = '#6c7787'; g.font = '11px ui-monospace,monospace';
      g.fillText(`${on.length} em ${N}`, 14, 22);
    });

    r.appendChild(el('div', 'note', `<p><b>Clave 3-2 e 2-3 são o mesmo colar.</b> Escolhe "clave son 3-2" e carrega
    em "rodar" oito vezes: chegas à 2-3. É a mesma relação que existe entre o modo jónio e o eólio — o conjunto não
    muda, muda onde começa a contagem. Daí a regra prática de que uma música "está em clave" e não pode trocar a
    meio: trocar equivale a mudar de tónica sem avisar.</p>`));

    /* ---------- ritmo harmónico ---------- */
    const c2 = el('div', 'card'); r.appendChild(c2);
    c2.appendChild(el('h3', null, 'Ritmo harmónico'));
    c2.appendChild(el('p', '', `A que velocidade os acordes mudam — independentemente do andamento e do compasso.
    A mesma progressão, o mesmo andamento, três velocidades harmónicas. A sensação de urgência muda por completo,
    e não se mexeu num único parâmetro rítmico da superfície.`));
    const rwh = el('div', 'row'); c2.appendChild(rwh);
    const roh = el('div', 'readout'); c2.appendChild(roh);
    const PROG = [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, 'dom7']];
    const VELS = [
      { n: 'um acorde por dois compassos', comp: 2, d: 'Espaçoso. Deixa a melodia respirar e desenvolver-se; é o território da balada e do modal.' },
      { n: 'um por compasso', comp: 1, d: 'O ritmo harmónico por omissão da canção popular. Neutro, quase invisível.' },
      { n: 'dois por compasso', comp: 0.5, d: 'Urgente. Cada mudança puxa a atenção; a melodia deixa de poder divagar.' }
    ];
    let hTimer = null;
    VELS.forEach(v => rwh.appendChild(btn(v.n, () => {
      stopAll(); if (hTimer) clearInterval(hTimer);
      const compasso = 4 * (60 / 96);
      const dur = compasso * v.comp;
      const t0 = now() + 0.06;
      PROG.forEach((ch, i) => {
        CH[ch[1]].forEach(iv => pad(mtof(48 + ch[0] + iv), t0 + i * dur, dur * 0.98, 0.03));
        chord(CH[ch[1]].map(iv => 60 + ((ch[0] + iv) % 12)), t0 + i * dur, dur * 0.6, 0.06);
      });
      const total = PROG.length * dur;
      let k = 0;
      hTimer = setInterval(() => { k++; if (k * (60 / 96) > total) clearInterval(hTimer); }, 60 / 96 * 1000);
      onCleanup(() => clearInterval(hTimer));
      // marcação do pulso por cima, sempre igual
      for (let b = 0; b * (60 / 96) < total; b++) click(t0 + b * (60 / 96), b % 4 === 0);
      roh.innerHTML = `<b>${v.n}</b> — ${v.d}<br><span style="color:var(--dim)">progressão e andamento idênticos nos três casos: 96 bpm, Cmaj7 – Am7 – Dm7 – G7</span>`;
    })));
    roh.innerHTML = 'Toca as três e compara. O andamento é o mesmo nas três.';

    r.appendChild(el('div', 'train', `<h4>Treino</h4>
    <p><b>1.</b> Escolhe a clave son 3-2 e toca-a com a mão enquanto cantas uma melodia por cima. Depois roda o
    colar duas unidades e canta a mesma melodia. Vais perceber que a melodia deixa de encaixar — a clave não é
    acompanhamento, é gramática.</p>
    <p><b>2.</b> Pega no tresillo e aplica o complemento. O resultado é outro padrão usável, e não é coincidência:
    os complementos de padrões bem repartidos também são bem repartidos.</p>
    <p><b>3.</b> Pega numa música tua e escreve-a com metade do ritmo harmónico. Não mudes mais nada. Em metade
    dos casos vais preferir a versão nova — é o erro mais comum de quem começa a compor: mudar de acorde depressa
    demais porque parece que assim "acontece mais coisa".</p>`));
  },
  state() { return this._state ? this._state() : {}; },
  restore(st) { if (this._restore) this._restore(st); }
};
