import { el, btn, canvas, loop, onCleanup } from '../core/dom.js';
import { chord, now, stopAll } from '../core/audio.js';
import { PC, CH, voiceLead, rootPositionVoicing, totalMotion } from '../core/theory.js';

/**
 * Fita de condução de vozes.
 *
 * A mesma progressão desenhada duas vezes: com voicings escolhidos por minimização de
 * movimento, e com tudo em posição fundamental. As fitas mostram de imediato o que o ouvido
 * já sabia — suavidade visual e suavidade sonora são a mesma coisa.
 */

const PROGS = {
  'ii–V–I': [[2, 5, 9, 0], [7, 11, 2, 5], [0, 4, 7, 11]],
  'I–vi–ii–V': [[0, 4, 7, 11], [9, 0, 4, 7], [2, 5, 9, 0], [7, 11, 2, 5]],
  'ciclo de dominantes': [[4, 8, 11, 2], [9, 1, 4, 7], [2, 6, 9, 0], [7, 11, 2, 5], [0, 4, 7, 11]],
  'empréstimo modal': [[0, 4, 7, 11], [5, 8, 0, 3], [0, 4, 7, 11]],
  'cromática descendente': [[0, 4, 7, 11], [11, 2, 6, 9], [10, 2, 5, 9], [9, 0, 4, 7]]
};
const CORES = ['#5ec4b6', '#e0a458', '#b98be0', '#7fc98a'];

export default {
  id: 'fita',
  nav: '5 · Fita de vozes',
  title: 'A fita da condução de vozes',
  sub: 'A mesma progressão, dois voicings. A diferença vê-se antes de se ouvir.',
  build(r) {
    r.appendChild(el('div', '', `
    <p>Uma progressão não é uma sequência de acordes: é <b>quatro linhas a andar ao mesmo tempo</b>.
    Escolher o voicing é escolher o percurso de cada uma dessas linhas. Abaixo, a mesma progressão
    aparece com as vozes conduzidas por movimento mínimo e, por baixo, com tudo em posição
    fundamental — o que qualquer sequenciador faz por omissão.</p>
    <p>O número de semitons percorridos no total é o indicador. Não é uma métrica de gosto: é
    literalmente quanto trabalho as vozes fazem, e correlaciona-se com o que se ouve como
    "ligado" ou "aos solavancos".</p>`));

    const c = el('div', 'card'); r.appendChild(c);
    const cv = canvas(c, 420, 'Fitas das vozes ao longo da progressão, com voicing conduzido em cima e posição fundamental em baixo.');
    const rw = el('div', 'row'); c.appendChild(rw);
    const rw2 = el('div', 'row'); c.appendChild(rw2);
    const ro = el('div', 'readout'); c.appendChild(ro);

    let key = 'ii–V–I', showBoth = true, playIdx = -1;
    const bs = Object.keys(PROGS).map(k => btn(k, () => { key = k; upd(); play(true); }, k === key ? 'on' : ''));
    bs.forEach(b => rw.appendChild(b));

    const both = btn('mostrar os dois', () => { showBoth = !showBoth; both.classList.toggle('on', showBoth); }, 'on');
    rw2.appendChild(both);
    rw2.appendChild(btn('▶ conduzido', () => play(true), 'pri'));
    rw2.appendChild(btn('▶ posição fundamental', () => play(false)));

    const V = () => voiceLead(PROGS[key]);
    const RP = () => rootPositionVoicing(PROGS[key]);

    function upd() {
      bs.forEach(b => b.classList.toggle('on', b.textContent === key));
      const a = totalMotion(V()), b = totalMotion(RP());
      const ganho = b === 0 ? 0 : Math.round((1 - a / b) * 100);
      ro.innerHTML = `<b>${key}</b> · movimento total das vozes — conduzido: <b style="color:var(--acc2)">${a} semitons</b>` +
        ` · posição fundamental: <b style="color:var(--hot)">${b} semitons</b>` +
        ` · redução de <b>${ganho}%</b>`;
    }
    let timer = null;
    function play(cond) {
      stopAll(); if (timer) clearInterval(timer);
      const vs = cond ? V() : RP();
      const t0 = now() + 0.06, dur = 1.05;
      vs.forEach((v, i) => chord(v, t0 + i * dur, dur * 0.95, 0.075));
      playIdx = 0;
      timer = setInterval(() => { playIdx++; if (playIdx >= vs.length) { clearInterval(timer); playIdx = -1; } }, dur * 1000);
      onCleanup(() => clearInterval(timer));
    }
    upd();

    loop(() => {
      const { w, h } = cv.fit(), g = cv.ctx;
      g.clearRect(0, 0, w, h);
      const a = V(), b = RP();
      const all = [...a.flat(), ...b.flat()];
      const lo = Math.min(...all) - 2, hi = Math.max(...all) + 2;
      const padL = 40, padR = 20;
      const secs = showBoth ? 2 : 1;
      const secH = (h - 34) / secs;

      const draw = (vs, top, titulo, dim) => {
        const padT = top + 22, H = secH - 42;
        const Y = m => padT + H - ((m - lo) / (hi - lo)) * H;
        const X = i => padL + (i / Math.max(1, vs.length - 1)) * (w - padL - padR);

        g.fillStyle = dim ? '#59636f' : '#8e9aab';
        g.font = '11px ui-monospace,monospace';
        g.fillText(`${titulo} — ${totalMotion(vs)} semitons`, padL, top + 14);

        // guias de compasso
        vs.forEach((_, i) => {
          g.strokeStyle = i === playIdx ? 'rgba(224,164,88,.28)' : 'rgba(255,255,255,.05)';
          g.lineWidth = i === playIdx ? 2 : 1;
          g.beginPath(); g.moveTo(X(i), padT); g.lineTo(X(i), padT + H); g.stroke();
        });

        // fitas: uma por voz
        const nv = vs[0].length;
        for (let v = 0; v < nv; v++) {
          const pts = vs.map((ch, i) => ({ x: X(i), y: Y(ch[v]) }));
          g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            const p0 = pts[i - 1], p1 = pts[i], mx = (p0.x + p1.x) / 2;
            g.bezierCurveTo(mx, p0.y, mx, p1.y, p1.x, p1.y);
          }
          g.strokeStyle = CORES[v % CORES.length];
          g.globalAlpha = dim ? 0.40 : 0.95;
          g.lineWidth = dim ? 2 : 3.4;
          g.lineCap = 'round';
          g.stroke();
          g.globalAlpha = 1;
          pts.forEach((p, i) => {
            g.beginPath(); g.arc(p.x, p.y, i === playIdx ? 5.5 : 3.4, 0, 7);
            g.fillStyle = i === playIdx ? '#fff2dc' : CORES[v % CORES.length];
            g.globalAlpha = dim ? 0.5 : 1; g.fill(); g.globalAlpha = 1;
          });
        }
        // nomes dos acordes
        vs.forEach((ch, i) => {
          g.fillStyle = '#59636f'; g.font = '10px ui-monospace,monospace';
          g.textAlign = i === 0 ? 'left' : (i === vs.length - 1 ? 'right' : 'center');
          g.fillText(PC[ch.slice().sort((x, y) => x - y)[0] % 12], X(i), padT + H + 14);
        });
        g.textAlign = 'left';
      };

      draw(a, 8, 'conduzido por movimento mínimo', false);
      if (showBoth) draw(b, 8 + secH, 'tudo em posição fundamental', true);
    });

    r.appendChild(el('div', 'note', `<p><b>Onde isto muda a tua escrita:</b> se uma progressão te soa desconexa, o
    problema quase nunca são os acordes — é o voicing. Antes de trocar a harmonia, tenta conduzir as vozes. E o
    inverso também vale: quando quiseres um corte abrupto, o salto de vozes é a ferramenta, não um erro a corrigir.</p>`));

    r.appendChild(el('div', 'train', `<h4>Treino</h4>
    <p><b>1.</b> Ouve o "ciclo de dominantes" nas duas versões, de olhos fechados. Depois abre os olhos e associa o
    que ouviste às duas imagens. É o exercício que ensina a ouvir voicing como algo separado da harmonia.</p>
    <p><b>2.</b> No instrumento: toca a progressão em posição fundamental e depois procura, sem sair de uma região do
    braço/teclado, o caminho mais curto. Compara com a fita de cima.</p>
    <p><b>3.</b> Pega numa progressão tua de 4 acordes e escreve a linha da voz superior sozinha. Se essa linha for
    uma melodia decente por si só, o voicing está bom. Se não for, ainda há trabalho.</p>`));
  }
};
