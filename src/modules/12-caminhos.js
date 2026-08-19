import { el, btn, canvas, loop, onCleanup } from '../core/dom.js';
import { note, chord, now, stopAll, pad, mtof } from '../core/audio.js';
import { PC, MODES, CH, buildRoutes } from '../core/theory.js';

/**
 * Grafo de caminhos cromáticos.
 *
 * Dada uma nota de partida e uma nota-alvo, desenha lado a lado TODAS as maneiras
 * de lá chegar — escalar, cromática, aproximações, cerco, duplo cromático, retardada,
 * arpejo. Todas ocupam a mesma duração, por isso quanto mais notas tem a rota, mais
 * densa fica: é assim que se lê a diferença de urgência entre elas.
 */

const TARGET_CHORDS = [
  { n: 'Cmaj7', root: 0, type: 'maj7' },
  { n: 'Dm7',   root: 2, type: 'm7' },
  { n: 'G7',    root: 7, type: 'dom7' },
  { n: 'Am7',   root: 9, type: 'm7' }
];

export default {
  id: 'caminhos',
  nav: '11 · Caminhos melódicos',
  title: 'Como chegar a uma nota',
  sub: 'Entre duas notas há sempre mais do que um caminho — e a escolha é a frase.',
  build(r) {
    r.appendChild(el('div', '', `
    <p>Escrever melodia raramente é escolher <i>que</i> nota. É escolher <b>como</b> se chega a ela.
    A mesma nota-alvo, atingida por salto, por grau, por semitom inferior ou por cerco, produz
    quatro frases com carácter completamente diferente — e é este vocabulário, não a escala, que
    separa uma linha que respira de uma linha que só cumpre a harmonia.</p>
    <p>Todas as rotas abaixo ocupam a <b>mesma duração</b>. Por isso a rota cromática aparece densa
    e a direta aparece vazia: não é só uma questão de notas, é de quanta informação enfias no mesmo
    tempo. Clica numa rota para a ouvir isolada.</p>`));

    const c = el('div', 'card'); r.appendChild(c);
    const cv = canvas(c, 380, 'Nove rotas melódicas entre a nota de partida e a nota-alvo, desenhadas em altura por tempo.');
    const rw = el('div', 'row'); c.appendChild(rw);
    const rw2 = el('div', 'row'); c.appendChild(rw2);
    const ro = el('div', 'readout'); c.appendChild(ro);

    let from = 60, to = 67, modeIdx = 0, chIdx = 0, sel = 1, playingIdx = -1;

    const mkSel = (label, opts, val, fn) => {
      rw.appendChild(el('label', 'lb', label));
      const s = el('select');
      opts.forEach(o => { const op = el('option', null, o.n); op.value = o.v; s.appendChild(op); });
      s.value = val; s.onchange = () => { fn(+s.value); refresh(); };
      rw.appendChild(s); return s;
    };
    const notesOpts = [];
    for (let m = 55; m <= 79; m++) notesOpts.push({ n: PC[m % 12] + (Math.floor(m / 12) - 1), v: m });
    mkSel('de', notesOpts, from, v => from = v);
    mkSel('para', notesOpts, to, v => to = v);
    mkSel('modo', MODES.map((m, i) => ({ n: m.n.split(' ')[0], v: i })), modeIdx, v => modeIdx = v);
    mkSel('acorde', TARGET_CHORDS.map((x, i) => ({ n: x.n, v: i })), chIdx, v => chIdx = v);

    let routes = [];
    const routeRow = el('div', 'row'); c.insertBefore(routeRow, rw2);

    function scalePcs() { return MODES[modeIdx].s.map(x => x % 12); }
    function chordPcs() { const t = TARGET_CHORDS[chIdx]; return CH[t.type].map(x => (t.root + x) % 12); }

    function refresh() {
      routes = buildRoutes(from, to, scalePcs(), chordPcs());
      if (sel >= routes.length) sel = 0;
      routeRow.innerHTML = '';
      routes.forEach((rt, i) => {
        const b = btn(rt.n, () => { sel = i; refresh(); play(); }, i === sel ? 'on' : '');
        b.style.borderColor = i === sel ? rt.cor : '';
        routeRow.appendChild(b);
      });
      const rt = routes[sel];
      ro.innerHTML = rt
        ? `<b>${rt.n}</b> — ${rt.d}<br><span style="color:var(--dim)">${rt.path.length} notas: ` +
          `${rt.path.map(m => PC[m % 12]).join(' → ')}</span>`
        : 'sem rota disponível para este par de notas.';
    }

    let seqTimer = null;
    function play() {
      stopAll(); if (seqTimer) clearInterval(seqTimer);
      const rt = routes[sel]; if (!rt) return;
      const t0 = now() + 0.06, dur = 2.4, step = dur / rt.path.length;
      const t = TARGET_CHORDS[chIdx];
      CH[t.type].forEach(iv => pad(mtof(48 + t.root + iv), t0, dur + 0.5, 0.022));
      rt.path.forEach((m, i) => note(m, t0 + i * step, step * 1.5, 0.15));
      playingIdx = 0;
      seqTimer = setInterval(() => { playingIdx++; if (playingIdx >= rt.path.length) { clearInterval(seqTimer); playingIdx = -1; } }, step * 1000);
      onCleanup(() => clearInterval(seqTimer));
    }

    rw2.appendChild(btn('▶ ouvir a rota', () => play(), 'pri'));
    rw2.appendChild(btn('▶ ouvir todas em sequência', () => {
      stopAll();
      let i = 0;
      const next = () => {
        if (i >= routes.length) return;
        sel = i; refresh(); play(); i++;
        const id = setTimeout(next, 2900); onCleanup(() => clearTimeout(id));
      };
      next();
    }));
    rw2.appendChild(btn('trocar sentido', () => { const a = from; from = to; to = a; refresh(); }));

    refresh();

    this._state = () => ({ de: from, para: to, modo: modeIdx, ac: chIdx, rota: sel });
    this._restore = st => {
      if (st.de) from = +st.de; if (st.para) to = +st.para;
      if (st.modo != null) modeIdx = +st.modo; if (st.ac != null) chIdx = +st.ac;
      if (st.rota != null) sel = +st.rota;
      refresh();
    };

    loop(() => {
      const { w, h } = cv.fit(), g = cv.ctx;
      g.clearRect(0, 0, w, h);
      if (!routes.length) return;
      const all = routes.flatMap(rt => rt.path);
      const lo = Math.min(...all) - 1.5, hi = Math.max(...all) + 1.5;
      const padL = 46, padR = 22, padT = 26, padB = 30;
      const W = w - padL - padR, H = h - padT - padB;
      const X = u => padL + u * W;
      const Y = m => padT + H - ((m - lo) / (hi - lo)) * H;

      // grelha: notas do acorde-alvo em destaque
      const cp = chordPcs(), sp = scalePcs();
      for (let m = Math.ceil(lo); m <= hi; m++) {
        const pc = ((m % 12) + 12) % 12;
        const isCh = cp.indexOf(pc) >= 0, isSc = sp.indexOf(pc) >= 0;
        g.strokeStyle = isCh ? 'rgba(127,201,138,.22)' : (isSc ? 'rgba(255,255,255,.045)' : 'rgba(255,255,255,.02)');
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(padL, Y(m)); g.lineTo(w - padR, Y(m)); g.stroke();
        if (isCh || m === from || m === to) {
          g.fillStyle = isCh ? '#7fc98a' : '#59636f';
          g.font = '10px ui-monospace,monospace'; g.textAlign = 'right'; g.textBaseline = 'middle';
          g.fillText(PC[pc], padL - 8, Y(m));
        }
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';

      // rotas
      const drawRoute = (rt, active) => {
        const n = rt.path.length;
        const pts = rt.path.map((m, i) => ({ x: X(n === 1 ? 0 : i / (n - 1)), y: Y(m) }));
        g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1], p1 = pts[i], mx = (p0.x + p1.x) / 2;
          g.bezierCurveTo(mx, p0.y, mx, p1.y, p1.x, p1.y);
        }
        g.strokeStyle = rt.cor;
        g.globalAlpha = active ? 1 : 0.16;
        g.lineWidth = active ? 2.6 : 1.4;
        if (active) { g.shadowColor = rt.cor; g.shadowBlur = 12; }
        g.stroke();
        g.shadowBlur = 0;
        if (active) pts.forEach((p, i) => {
          const isNow = i === playingIdx;
          g.beginPath(); g.arc(p.x, p.y, isNow ? 7 : 4, 0, 7);
          g.fillStyle = isNow ? '#fff2dc' : rt.cor; g.fill();
        });
        g.globalAlpha = 1;
      };
      routes.forEach((rt, i) => { if (i !== sel) drawRoute(rt, false); });
      if (routes[sel]) drawRoute(routes[sel], true);

      // marcas de partida e alvo
      [[from, 'partida'], [to, 'alvo']].forEach(([m, lbl], i) => {
        const x = i ? w - padR : padL;
        g.beginPath(); g.arc(x, Y(m), 6, 0, 7);
        g.fillStyle = i ? '#e0a458' : '#8e9aab'; g.fill();
        g.fillStyle = '#6c7787'; g.font = '10px ui-monospace,monospace';
        g.textAlign = i ? 'right' : 'left';
        g.fillText(lbl, i ? x : x, padT - 10);
      });
      g.textAlign = 'left';
    });

    r.appendChild(el('div', 'note', `<p><b>A regra que vale a pena reter:</b> a força de uma aproximação vem de dois
    fatores — a distância (semitom puxa mais que tom) e a direção (de baixo puxa mais que de cima, porque imita a
    sensível). O cerco combina as duas e por isso soa a "chegada anunciada". A rota direta não tem nenhuma delas:
    é neutra, e usa-se justamente quando não se quer preparar nada.</p>`));

    r.appendChild(el('div', 'train', `<h4>Treino</h4>
    <p><b>1.</b> Escolhe um alvo e toca as nove rotas seguidas no instrumento, sem olhar para o ecrã. Depois escolhe
    as três que te soam mais tuas. Essas três são o teu vocabulário — passa a usá-las conscientemente.</p>
    <p><b>2.</b> Pega numa melodia que já escreveste e substitui uma aproximação direta por um cerco. Uma só. Ouve
    quanto muda com uma alteração de duas notas.</p>
    <p><b>3.</b> Restrição de 20 minutos: escreve 8 compassos em que cada frase termina numa nota do acorde,
    alcançada sempre por uma rota diferente. Proibido repetir a mesma rota.</p>`));
  },
  state() { return this._state ? this._state() : {}; },
  restore(st) { if (this._restore) this._restore(st); }
};
