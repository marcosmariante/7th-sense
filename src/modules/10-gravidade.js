import { el, btn, canvas, loop, onCleanup } from '../core/dom.js';
import { now, mtof, chord, stopAll, glideVoice, pad } from '../core/audio.js';
import { PC, fieldFor, pcDist } from '../core/theory.js';
import { criarMicrofone } from '../core/mic.js';

/**
 * Campo de gravidade tonal.
 *
 * Cada nota do acorde é um poço de potencial no círculo cromático; as tensões são
 * depressões rasas; as notas a evitar são cristas. A melodia é uma partícula sujeita
 * a esse campo — a "vontade de resolver" deixa de ser metáfora e passa a ser física.
 */

const CHORDS = [
  { n: 'Cmaj7', root: 0, type: 'maj7', notes: [60, 64, 67, 71] },
  { n: 'Dm7',   root: 2, type: 'm7',   notes: [62, 65, 69, 72] },
  { n: 'G7',    root: 7, type: 'dom7', notes: [55, 59, 62, 65] },
  { n: 'Am7',   root: 9, type: 'm7',   notes: [57, 60, 64, 67] },
  { n: 'Fm7',   root: 5, type: 'm7',   notes: [53, 56, 60, 63] }
];

const W_CT = 1.00, S_CT = 0.85;   // notas do acorde: poços fundos e estreitos
const W_TN = 0.34, S_TN = 0.75;   // tensões: depressões rasas
const W_AV = -0.55, S_AV = 0.55;  // notas a evitar: cristas (peso negativo)

function potential(x, f) {
  let v = 0;
  const add = (arr, w, s) => arr.forEach(p => {
    const d = pcDist(x, p);
    v -= w * Math.exp(-(d * d) / (2 * s * s));
  });
  add(f.ct, W_CT, S_CT); add(f.tn, W_TN, S_TN); add(f.av, W_AV, S_AV);
  return v;
}
const force = (x, f) => -(potential(x + 0.02, f) - potential(x - 0.02, f)) / 0.04;

export default {
  id: 'gravidade',
  nav: '12 · Gravidade tonal',
  title: 'O campo de gravidade tonal',
  sub: 'Resolver não é uma regra de estilo — é cair.',
  build(r) {
    r.appendChild(el('div', '', `
    <p>Toda a gente diz que uma nota "quer resolver". Aqui isso é literal: as notas do acorde são
    <b>poços de gravidade</b> no círculo cromático, as tensões são depressões rasas e as notas a
    evitar são cristas. A melodia é uma <b>partícula</b> largada nesse relevo.</p>
    <p>Arrasta a partícula para onde quiseres e solta. Ela cai — e o caminho que faz a cair
    <i>é</i> a resolução. Troca o acorde por baixo com a partícula parada e vê o chão mudar de
    forma debaixo dela.</p>`));

    const c = el('div', 'card'); r.appendChild(c);
    const cv = canvas(c, 400, 'Círculo cromático deformado pelo campo de gravidade do acorde ativo, com a partícula da melodia e o seu rasto.');
    const rw = el('div', 'row'); c.appendChild(rw);
    const rw2 = el('div', 'row'); c.appendChild(rw2);
    const ro = el('div', 'readout'); c.appendChild(ro);

    let ci = 0, x = 6.0, v = 0, dragging = false, trail = [], voice = null, padTimer = null;
    let sound = false;
    const mic = criarMicrofone();
    let micLigado = false, micInfo = null;

    const cbs = CHORDS.map((ch, i) => btn(ch.n, () => { ci = i; report(); }, i === 0 ? 'on' : ''));
    cbs.forEach(b => rw.appendChild(b));

    const soundBtn = btn('♪ ligar som', () => {
      sound = !sound;
      soundBtn.classList.toggle('on', sound);
      soundBtn.textContent = sound ? '♪ som ligado' : '♪ ligar som';
      if (sound) { voice = glideVoice(); voice.setGain(0.05); startPad(); }
      else { if (voice) { voice.setGain(0); voice.stop(); voice = null; } stopPad(); }
    }, 'pri');
    rw2.appendChild(soundBtn);
    rw2.appendChild(btn('soltar ao acaso', () => { x = Math.random() * 12; v = 0; trail = []; }));
    rw2.appendChild(btn('empurrar', () => { v += (Math.random() < 0.5 ? -1 : 1) * 7; }));

    // Microfone: em vez de arrastares a partícula, cantas ou tocas — e a tua nota
    // passa a ser a partícula, com o relevo do acorde por baixo.
    const micBtn = btn('🎤 microfone', async () => {
      if (micLigado) { mic.desligar(); micLigado = false; micBtn.classList.remove('on');
        micBtn.textContent = '🎤 microfone'; micInfo = null; return; }
      try {
        await mic.ligar();
        micLigado = true; micBtn.classList.add('on'); micBtn.textContent = '🎤 a ouvir-te';
        if (!sound) startPad();
      } catch (e) {
        micInfo = 'sem acesso ao microfone — verifica a permissão do browser';
      }
    });
    rw2.appendChild(micBtn);
    onCleanup(() => { if (micLigado) mic.desligar(); });

    function startPad() {
      stopPad();
      const fire = () => { const ch = CHORDS[ci]; ch.notes.forEach(m => pad(mtof(m), now() + 0.02, 3.4, 0.028)); };
      fire(); padTimer = setInterval(fire, 3200);
    }
    function stopPad() { if (padTimer) clearInterval(padTimer); padTimer = null; }
    onCleanup(() => { stopPad(); if (voice) voice.stop(); });

    function nearest(f) {
      let best = null;
      f.ct.forEach(p => { const d = pcDist(x, p); if (!best || d < best.d) best = { p, d, k: 'nota do acorde' }; });
      f.tn.forEach(p => { const d = pcDist(x, p); if (d < 0.5 && (!best || d < best.d)) best = { p, d, k: 'tensão' }; });
      return best;
    }
    function report() {
      cbs.forEach((b, i) => b.classList.toggle('on', i === ci));
      const f = fieldFor(CHORDS[ci].root, CHORDS[ci].type);
      const nb = nearest(f);
      const pot = potential(x, f);
      let extra = '';
      if (micInfo) extra = ` · <span style="color:var(--hot)">${micInfo}</span>`;
      else if (micLigado) {
        const m = mic.ler();
        extra = (m && m.hz > 0 && m.clareza > 0.85)
          ? ` · <span style="color:var(--acc2)">🎤 ${m.hz.toFixed(1)} Hz · ${PC[((m.midi % 12) + 12) % 12]} ${m.cents > 0 ? '+' : ''}${m.cents} cents</span>`
          : ' · <span style="color:var(--dim)">🎤 sem sinal claro</span>';
      }
      ro.innerHTML = `acorde <b>${CHORDS[ci].n}</b> · partícula em <b>${PC[Math.round(x) % 12]}</b>` +
        ` (${x.toFixed(2)}) · energia potencial <b>${pot.toFixed(2)}</b>` +
        ` · atrator mais próximo: <b>${PC[nb.p]}</b> (${nb.k}, a ${nb.d.toFixed(2)} semitons)` + extra;
    }
    report();

    // interação por ponteiro
    const toX = ev => {
      const rect = cv.c.getBoundingClientRect();
      const dx = ev.clientX - rect.left - rect.width / 2;
      const dy = ev.clientY - rect.top - rect.height / 2;
      let a = Math.atan2(dx, -dy);
      if (a < 0) a += Math.PI * 2;
      return a / (Math.PI * 2) * 12;
    };
    cv.c.style.cursor = 'grab';
    cv.c.addEventListener('pointerdown', e => { dragging = true; v = 0; x = toX(e); cv.c.setPointerCapture(e.pointerId); cv.c.style.cursor = 'grabbing'; });
    cv.c.addEventListener('pointermove', e => { if (dragging) { x = toX(e); trail.push(x); if (trail.length > 90) trail.shift(); } });
    cv.c.addEventListener('pointerup', () => { dragging = false; cv.c.style.cursor = 'grab'; });

    let lastT = 0, acc = 0;
    loop(t => {
      const dt = Math.min(0.05, t - lastT || 0.016); lastT = t;
      const f = fieldFor(CHORDS[ci].root, CHORDS[ci].type);
      let doMic = null;
      if (micLigado) {
        doMic = mic.ler();
        if (doMic && doMic.hz > 0 && doMic.clareza > 0.85) {
          x = ((doMic.midiF % 12) + 12) % 12;   // a altura cantada vira posição no círculo
          v = 0;
          trail.push(x); if (trail.length > 90) trail.shift();
        }
      }
      if (!dragging && !micLigado) {
        v += force(x, f) * dt * 9;
        v *= 0.955;                      // atrito: sem ele a partícula orbita para sempre
        x += v * dt;
        x = ((x % 12) + 12) % 12;
        trail.push(x); if (trail.length > 90) trail.shift();
      }
      if (voice) { voice.setFreq(mtof(60 + x), 0.02); voice.setGain(0.05); }
      acc += dt; if (acc > 0.12) { acc = 0; report(); }

      const { w, h } = cv.fit(), g = cv.ctx;
      g.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 46, AMP = R * 0.30;
      const pt = a => ({ x: cx + a.r * Math.sin(a.t / 12 * Math.PI * 2), y: cy - a.r * Math.cos(a.t / 12 * Math.PI * 2) });

      // relevo do potencial
      const N = 480, pts = [];
      for (let i = 0; i <= N; i++) {
        const px = i / N * 12;
        pts.push(pt({ t: px, r: R + potential(px, f) * AMP }));
      }
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath();
      const grd = g.createRadialGradient(cx, cy, R * 0.25, cx, cy, R * 1.15);
      grd.addColorStop(0, 'rgba(94,196,182,.20)'); grd.addColorStop(1, 'rgba(185,139,224,.05)');
      g.fillStyle = grd; g.fill();
      g.strokeStyle = '#5ec4b6'; g.lineWidth = 1.6; g.stroke();

      // círculo de referência (potencial zero)
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#232b34'; g.lineWidth = 1; g.stroke();

      // raios até cada atrator
      f.ct.forEach(p => {
        const q = pt({ t: p, r: R + potential(p, f) * AMP });
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(q.x, q.y);
        g.strokeStyle = 'rgba(127,201,138,.18)'; g.stroke();
        g.beginPath(); g.arc(q.x, q.y, 5, 0, 7); g.fillStyle = '#7fc98a'; g.fill();
      });
      f.tn.forEach(p => {
        const q = pt({ t: p, r: R + potential(p, f) * AMP });
        g.beginPath(); g.arc(q.x, q.y, 3.5, 0, 7); g.fillStyle = '#e0a458'; g.fill();
      });
      f.av.forEach(p => {
        const q = pt({ t: p, r: R + potential(p, f) * AMP });
        g.beginPath(); g.arc(q.x, q.y, 3.5, 0, 7); g.fillStyle = '#e0685c'; g.fill();
      });

      // etiquetas
      for (let i = 0; i < 12; i++) {
        const q = pt({ t: i, r: R + AMP * 0.55 + 26 });
        const isCt = f.ct.indexOf(i) >= 0;
        g.fillStyle = isCt ? '#cfd7e2' : '#59636f';
        g.font = (isCt ? '600 ' : '') + '11px -apple-system,sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(PC[i], q.x, q.y);
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';

      // rasto
      g.lineWidth = 2;
      for (let i = 1; i < trail.length; i++) {
        const a = pt({ t: trail[i - 1], r: R + potential(trail[i - 1], f) * AMP });
        const b = pt({ t: trail[i], r: R + potential(trail[i], f) * AMP });
        if (Math.abs(trail[i] - trail[i - 1]) > 6) continue;   // não ligar através da costura
        g.strokeStyle = `rgba(224,164,88,${(i / trail.length) * 0.55})`;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }

      // partícula
      const P = pt({ t: x, r: R + potential(x, f) * AMP });
      const glow = g.createRadialGradient(P.x, P.y, 0, P.x, P.y, 26);
      glow.addColorStop(0, 'rgba(224,164,88,.85)'); glow.addColorStop(1, 'rgba(224,164,88,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(P.x, P.y, 26, 0, 7); g.fill();
      g.beginPath(); g.arc(P.x, P.y, 6.5, 0, 7); g.fillStyle = '#fff2dc'; g.fill();

      g.fillStyle = '#6c7787'; g.font = '11px ui-monospace,monospace';
      g.fillText(micLigado ? 'canta ou toca — a tua nota é a partícula' : 'arrasta a partícula e solta', 14, 22);
    });

    c.appendChild(el('div', 'legend', `<span><i class="sw" style="background:#7fc98a"></i>nota do acorde (poço fundo)</span>
      <span><i class="sw" style="background:#e0a458"></i>tensão (depressão rasa)</span>
      <span><i class="sw" style="background:#e0685c"></i>nota a evitar (crista)</span>`));

    r.appendChild(el('div', 'note', `<p><b>O que isto mostra e as pautas não mostram:</b> a tensão de uma nota não é
    binária, é <i>contínua</i> — depende de quão longe está do atrator mais próximo e de quão fundo esse atrator é.
    Por isso a mesma nota muda de sentido conforme o acorde: não mudou a nota, mudou o relevo.</p>`));

    r.appendChild(el('div', 'train', `<h4>Treino</h4>
    <p><b>1.</b> Larga a partícula exatamente em cima de uma crista (nota a evitar) e observa para que lado cai.
    Repete com o mesmo acorde. Depois faz o mesmo no instrumento, sem olhar para o ecrã.</p>
    <p><b>2.</b> Deixa a partícula parada numa nota e vai trocando de acorde. Escreve que função ela assume em cada um.
    É o exercício que ensina pedal e nota comum melhor do que qualquer texto.</p>
    <p><b>3.</b> Usa "empurrar" para dar velocidade e vê a partícula passar por cima de um poço antes de assentar.
    Isso é uma nota de passagem — e explica por que ela funciona apesar de dissonante: não tem tempo de assentar.</p>`));
  }
};
