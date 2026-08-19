import { el, btn, canvas, loop, onCleanup } from '../core/dom.js';
import { note, now, stopAll } from '../core/audio.js';
import { PC, MODES, CH } from '../core/theory.js';
import { criarMicrofone } from '../core/mic.js';
import { REDUCED } from '../core/dom.js';

/**
 * Hélice de alturas.
 *
 * O círculo cromático do módulo 2 é honesto quanto à classe de altura e mentiroso quanto
 * à altura: nele Dó3 e Dó5 são o mesmo ponto. A hélice resolve isso — uma volta por oitava.
 * Notas com a mesma classe de altura ficam alinhadas na vertical; a melodia passa a ser
 * uma fita que sobe, e vê-se ao mesmo tempo o intervalo e o registo.
 */

const LINHAS = {
  'escala maior':   { gen: () => [0,2,4,5,7,9,11,12].map(v => 55 + v) },
  'arpejo maj7':    { gen: () => CH.maj7.concat([12, 16]).map(v => 55 + v) },
  'ciclo de quintas': { gen: () => [0,7,14,21,28,35].map(v => 48 + v) },
  'cromática':      { gen: () => Array.from({ length: 17 }, (_, i) => 55 + i) },
  'salto de oitava': { gen: () => [55, 67, 57, 69, 59, 71, 60, 72] },
  'modo dórico':    { gen: () => MODES[1].s.concat([12]).map(v => 55 + v) }
};

export default {
  id: 'helice',
  nav: '13 · Hélice de alturas',
  title: 'A hélice: altura e classe de altura ao mesmo tempo',
  sub: 'Uma volta por oitava. O que no círculo era ambíguo, aqui separa-se.',
  build(r) {
    r.appendChild(el('div', '', `
    <p>No círculo cromático, Dó3 e Dó5 ocupam o mesmo ponto — o que é verdade quanto à
    <b>classe de altura</b> e falso quanto à <b>altura</b>. A hélice mostra as duas coisas de uma
    vez: uma volta completa por oitava, com as notas do mesmo nome sempre alinhadas na vertical.</p>
    <p>Repara no que acontece com a rota cromática: sobe uma espiral apertada e regular. E com o
    ciclo de quintas: dá voltas largas, atravessando oitavas depressa. As duas percorrem o mesmo
    espaço, com geometrias opostas.</p>`));

    const c = el('div', 'card'); r.appendChild(c);
    const cv = canvas(c, 460, 'Hélice de alturas: uma volta por oitava, com a linha melódica desenhada sobre ela.');
    const rw = el('div', 'row'); c.appendChild(rw);
    const rw2 = el('div', 'row'); c.appendChild(rw2);
    const ro = el('div', 'readout'); c.appendChild(ro);

    let key = 'ciclo de quintas', rot = -0.5, dragging = false, lastX = 0, auto = !REDUCED, playIdx = -1;
    const mic = criarMicrofone();
    let micLigado = false, gravado = [], micErro = null;
    const bs = Object.keys(LINHAS).map(k => btn(k, () => { key = k; upd(); play(); }, k === key ? 'on' : ''));
    bs.forEach(b => rw.appendChild(b));
    rw2.appendChild(btn('▶ ouvir', () => play(), 'pri'));
    const autoB = btn('rotação automática', () => { auto = !auto; autoB.classList.toggle('on', auto); }, auto ? 'on' : '');
    rw2.appendChild(autoB);

    // Microfone: em vez de um preset, a hélice desenha a linha que tu cantas ou tocas.
    const micBtn = btn('🎤 desenhar o que eu cantar', async () => {
      if (micLigado) { mic.desligar(); micLigado = false; micBtn.classList.remove('on');
        micBtn.textContent = '🎤 desenhar o que eu cantar'; return; }
      try { await mic.ligar(); micLigado = true; gravado = []; micErro = null;
        micBtn.classList.add('on'); micBtn.textContent = '🎤 a gravar a tua linha'; }
      catch (e) { micErro = 'sem acesso ao microfone — verifica a permissão do browser'; upd(); }
    });
    rw2.appendChild(micBtn);
    rw2.appendChild(btn('limpar gravação', () => { gravado = []; upd(); }));
    onCleanup(() => { if (micLigado) mic.desligar(); });
    rw2.appendChild(el('span', 'tag', 'arrasta para rodar'));

    // Quando há linha gravada pelo microfone, é essa que se desenha; senão, o preset.
    function seq() { return gravado.length > 1 ? gravado.map(v => Math.round(v)) : LINHAS[key].gen(); }
    function seqCont() { return gravado.length > 1 ? gravado : LINHAS[key].gen(); }
    function upd() {
      bs.forEach(b => b.classList.toggle('on', b.textContent === key && gravado.length < 2));
      const s = seq();
      if (micErro) { ro.innerHTML = `<span style="color:var(--hot)">${micErro}</span>`; return; }
      if (gravado.length > 1) {
        const lo = Math.min(...s), hi = Math.max(...s);
        ro.innerHTML = `<b>a tua linha</b> — ${s.length} pontos · âmbito <b>${hi - lo} semitons</b>` +
          ` (${((hi - lo) / 12).toFixed(1)} oitavas) · nota mais grave ${PC[((lo % 12) + 12) % 12]}, mais aguda ${PC[((hi % 12) + 12) % 12]}`;
        return;
      }
      ro.innerHTML = `<b>${key}</b> — ${s.length} notas · âmbito <b>${s[s.length - 1] - s[0]} semitons</b>` +
        ` (${((s[s.length - 1] - s[0]) / 12).toFixed(1)} oitavas) · ${s.map(m => PC[m % 12]).join(' ')}`;
    }
    let timer = null;
    function play() {
      stopAll(); if (timer) clearInterval(timer);
      const s = seq(), t0 = now() + 0.06, step = 0.30;
      s.forEach((m, i) => note(m, t0 + i * step, step * 1.7, 0.14));
      playIdx = 0;
      timer = setInterval(() => { playIdx++; if (playIdx >= s.length) { clearInterval(timer); playIdx = -1; } }, step * 1000);
      onCleanup(() => clearInterval(timer));
    }
    cv.c.style.cursor = 'ew-resize';
    cv.c.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; cv.c.setPointerCapture(e.pointerId); });
    cv.c.addEventListener('pointermove', e => { if (dragging) { rot += (e.clientX - lastX) * 0.012; lastX = e.clientX; } });
    cv.c.addEventListener('pointerup', () => { dragging = false; });
    upd();

    let acumUpd = 0;
    loop(t => {
      if (auto && !dragging) rot += 0.004;
      if (micLigado) {
        const d = mic.ler();
        if (d && d.hz > 0 && d.clareza > 0.9) {
          const ult = gravado[gravado.length - 1];
          if (ult == null || Math.abs(d.midiF - ult) > 0.12) gravado.push(d.midiF);
          if (gravado.length > 260) gravado.shift();
        }
        if (t - acumUpd > 0.25) { acumUpd = t; upd(); }
      }
      const { w, h } = cv.fit(), g = cv.ctx;
      g.clearRect(0, 0, w, h);
      const s = seq();

      // garantir pelo menos duas oitavas visíveis, senão a hélice não se lê como hélice
      let lo = Math.min(...s) - 2, hi = Math.max(...s) + 2;
      const MIN = 26;
      if (hi - lo < MIN) { const c0 = (hi + lo) / 2; lo = c0 - MIN / 2; hi = c0 + MIN / 2; }

      const cx = w / 2, R = Math.min(w * 0.20, 108), SQ = 0.34;
      const padT = 60, padB = 30, H = h - padT - padB;
      const Y = m => padT + H - ((m - lo) / (hi - lo)) * H;
      const ang = m => (m / 12) * Math.PI * 2 + rot;
      const P = m => ({ x: cx + R * Math.sin(ang(m)), y: Y(m) + R * SQ * Math.cos(ang(m)),
                        z: (1 + Math.cos(ang(m))) / 2 });   // z: 1 = à frente, 0 = atrás

      // hélice contínua ao longo de todo o âmbito
      for (let m = lo; m < hi; m += 0.08) {
        const a = P(m), b = P(m + 0.08);
        g.lineWidth = 0.8 + a.z * 1.4;
        g.strokeStyle = `rgba(94,196,182,${0.07 + a.z * 0.30})`;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }

      // marcas de oitava: cada Dó, com etiqueta
      for (let m = Math.ceil(lo / 12) * 12; m <= hi; m += 12) {
        const p0 = P(m);
        g.strokeStyle = 'rgba(255,255,255,.07)';
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(cx - R - 14, Y(m)); g.lineTo(cx + R + 14, Y(m)); g.stroke();
        g.fillStyle = '#4d5764'; g.font = '10px ui-monospace,monospace';
        g.textAlign = 'right'; g.textBaseline = 'middle';
        g.fillText('C' + (Math.floor(m / 12) - 1), cx - R - 20, Y(m));
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';

      // bússola das 12 classes de altura, no topo
      const by = 30;
      g.strokeStyle = 'rgba(255,255,255,.06)';
      g.beginPath(); g.ellipse(cx, by, R, R * SQ, 0, 0, 7); g.stroke();
      for (let pc = 0; pc < 12; pc++) {
        const a = (pc / 12) * Math.PI * 2 + rot;
        const px = cx + R * Math.sin(a), py = by + R * SQ * Math.cos(a);
        const z = (1 + Math.cos(a)) / 2;
        const naLinha = s.some(m => ((m % 12) + 12) % 12 === pc);
        g.fillStyle = naLinha ? `rgba(224,164,88,${0.35 + z * 0.6})` : `rgba(120,132,148,${0.18 + z * 0.35})`;
        g.font = (naLinha ? '600 ' : '') + '10px ui-monospace,monospace';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(PC[pc], px, py);
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';

      // a linha melódica sobre a hélice
      const pts = s.map(P);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const z = (a.z + b.z) / 2;
        g.strokeStyle = `rgba(224,164,88,${0.28 + z * 0.68})`;
        g.lineWidth = 1.3 + z * 2.6;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
      pts.forEach((p0, i) => {
        const isNow = i === playIdx;
        if (isNow) {
          const gl = g.createRadialGradient(p0.x, p0.y, 0, p0.x, p0.y, 26);
          gl.addColorStop(0, 'rgba(224,164,88,.55)'); gl.addColorStop(1, 'rgba(224,164,88,0)');
          g.fillStyle = gl; g.beginPath(); g.arc(p0.x, p0.y, 26, 0, 7); g.fill();
        }
        g.beginPath(); g.arc(p0.x, p0.y, (isNow ? 6.5 : 3.2) + p0.z * 2, 0, 7);
        g.fillStyle = isNow ? '#fff2dc' : `rgba(224,164,88,${0.32 + p0.z * 0.62})`;
        g.fill();
        if (p0.z > 0.45) {
          g.fillStyle = `rgba(207,215,226,${(p0.z - 0.45) * 1.3})`;
          g.font = '10px ui-monospace,monospace'; g.textAlign = 'center';
          g.fillText(PC[((s[i] % 12) + 12) % 12], p0.x, p0.y - 12);
          g.textAlign = 'left';
        }
      });

      g.fillStyle = '#6c7787'; g.font = '11px ui-monospace,monospace';
      g.fillText('uma volta = uma oitava', 14, 18);
    });

    r.appendChild(el('div', 'note', `<p><b>Para que serve isto na prática:</b> a hélice torna visível a diferença entre
    duas melodias com o mesmo contorno mas registos diferentes — algo que o círculo esconde e a pauta só mostra a quem
    já lê fluentemente. Ao escrever, é a vista certa para decidir <i>onde</i> pôr a nota, não só <i>qual</i>.</p>`));

    r.appendChild(el('div', 'train', `<h4>Treino</h4>
    <p><b>1.</b> Compara a cromática com o ciclo de quintas. Ambas percorrem as 12 classes de altura; uma sobe devagar
    em espiral apertada, a outra atravessa oitavas aos saltos. Toca as duas e associa som a geometria.</p>
    <p><b>2.</b> Toca "salto de oitava" e repara em como a linha salta entre a frente e o fundo da hélice. É o gesto
    melódico que mais depressa cria drama — e o mais fácil de abusar.</p>
    <p><b>3.</b> Escreve uma frase de 8 notas com âmbito máximo de uma 5ª e outra com âmbito de duas oitavas, com o
    mesmo ritmo. Compara-as aqui. O âmbito é uma decisão de composição tão forte quanto a harmonia.</p>`));
  }
};
