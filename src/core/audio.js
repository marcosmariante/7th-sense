/**
 * 7th Sense — motor de áudio v2
 *
 * Objetivos face à v1 (oscilador triangular puro):
 *  - timbres agradáveis de ouvir durante minutos (corda pinçada por Karplus-Strong, pad, percussão)
 *  - espaço (reverb por convolução com IR sintética)
 *  - humanização de tempo e dinâmica
 *  - agendamento com look-ahead, imune a throttling de separador em segundo plano
 *
 * A API pública mantém os nomes da v1 (note/chord/click/tone/now/stopAll/mtof)
 * para que os módulos existentes continuem a funcionar sem alterações.
 */

let C = null, BUS = null, WET = null, DRY = null;
let LIVE = [];
const PLUCK_CACHE = new Map();

export const HUMANIZE = { time: 0.008, vel: 0.10, enabled: true };

export function ctx() {
  if (!C) {
    C = new (window.AudioContext || window.webkitAudioContext)();
    BUS = C.createGain(); BUS.gain.value = 0.9;

    const comp = C.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12;
    comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.18;

    const conv = C.createConvolver();
    conv.buffer = impulseResponse(2.2, 2.6);
    WET = C.createGain(); WET.gain.value = 0.22;
    DRY = C.createGain(); DRY.gain.value = 0.85;

    BUS.connect(DRY); DRY.connect(comp);
    BUS.connect(conv); conv.connect(WET); WET.connect(comp);
    comp.connect(C.destination);
  }
  if (C.state === 'suspended') C.resume();
  return C;
}

export const now = () => ctx().currentTime;
export const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
export const ftom = f => 69 + 12 * Math.log2(f / 440);

function impulseResponse(seconds, decay) {
  const c = C, sr = c.sampleRate, n = Math.floor(sr * seconds);
  const buf = c.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (1 - t * 0.2);
    }
  }
  return buf;
}

/** Corda pinçada (Karplus-Strong) sintetizada offline para um AudioBuffer. */
function pluckBuffer(freq, dur, bright) {
  const key = Math.round(freq * 4) + ':' + Math.round(dur * 20) + ':' + Math.round((bright || 0.5) * 100);
  if (PLUCK_CACHE.has(key)) return PLUCK_CACHE.get(key);
  const c = ctx(), sr = c.sampleRate, N = Math.max(1, Math.floor(sr * dur));
  const buf = c.createBuffer(1, N, sr);
  const out = buf.getChannelData(0);
  const L = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(L);
  let prev = 0;
  for (let i = 0; i < L; i++) {
    const w = Math.random() * 2 - 1;
    prev = prev * 0.6 + w * 0.4;          // ruído inicial suavizado = ataque menos áspero
    ring[i] = prev;
  }
  const damp = bright == null ? 0.5 : bright;
  const decay = 1 - Math.min(0.02, 2.2 / (sr / freq) * 0.02);
  let last = 0, idx = 0;
  for (let i = 0; i < N; i++) {
    const cur = ring[idx];
    out[i] = cur;
    const nv = (cur * damp + last * (1 - damp)) * decay;
    last = nv; ring[idx] = nv;
    idx = (idx + 1) % L;
  }
  // fade-out para não cortar abruptamente
  const f = Math.min(N, Math.floor(sr * 0.06));
  for (let i = 0; i < f; i++) out[N - 1 - i] *= i / f;
  PLUCK_CACHE.set(key, buf);
  return buf;
}

function jitter(t, g) {
  if (!HUMANIZE.enabled) return [t, g];
  return [t + (Math.random() - 0.5) * HUMANIZE.time,
          g * (1 + (Math.random() - 0.5) * HUMANIZE.vel)];
}

function track(...nodes) { LIVE.push(...nodes); return nodes[0]; }

/** Nota tocada com corda pinçada. Compatível com a assinatura da v1. */
export function note(m, t0, dur, gain, type) {
  const c = ctx();
  let g0 = gain == null ? 0.16 : gain;
  [t0, g0] = jitter(t0, g0);
  if (type === 'sine' || type === 'triangle' || type === 'sawtooth' || type === 'square') {
    return tone(mtof(m), t0, dur, g0, type);
  }
  const src = c.createBufferSource();
  src.buffer = pluckBuffer(mtof(m), Math.max(0.25, dur + 0.4), 0.5);
  const g = c.createGain();
  g.gain.setValueAtTime(g0 * 2.2, t0);
  g.gain.setTargetAtTime(0.0001, t0 + dur * 0.85, Math.max(0.05, dur * 0.2));
  src.connect(g); g.connect(BUS);
  src.start(t0); src.stop(t0 + dur + 0.7);
  return track(src, g);
}

/** Oscilador simples — mantido para parciais puros e demonstrações de intervalo. */
export function tone(freq, t0, dur, gain, type) {
  const c = ctx();
  gain = gain == null ? 0.16 : gain; type = type || 'triangle';
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * 0.55), t0 + Math.min(dur * 0.5, 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(BUS);
  o.start(t0); o.stop(t0 + dur + 0.06);
  return track(o, g);
}

/** Pad sustentado (duas serras desafinadas + filtro), para camas harmónicas. */
export function pad(freq, t0, dur, gain) {
  const c = ctx(); gain = gain == null ? 0.05 : gain;
  const f = c.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(600, t0);
  f.frequency.linearRampToValueAtTime(1900, t0 + dur * 0.4);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.5, dur * 0.3));
  g.gain.setTargetAtTime(0.0001, t0 + dur * 0.8, 0.25);
  [-6, 6].forEach(cents => {
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq * Math.pow(2, cents / 1200), t0);
    o.connect(f); o.start(t0); o.stop(t0 + dur + 1.2); track(o);
  });
  f.connect(g); g.connect(BUS);
  return track(f, g);
}

/** Acorde com leve arpejar (strum) e humanização. */
export function chord(ms, t0, dur, gain) {
  const g = gain == null ? 0.11 : gain;
  ms.forEach((m, i) => note(m, t0 + i * 0.018, dur, g));
}

/** Clique de metrónomo por ruído filtrado — mais agradável que a onda quadrada. */
export function click(t0, accent) {
  const c = ctx();
  const n = c.createBufferSource();
  const len = Math.floor(c.sampleRate * 0.05);
  const b = c.createBuffer(1, len, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
  n.buffer = b;
  const f = c.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = accent ? 2400 : 1500; f.Q.value = 2.2;
  const g = c.createGain(); g.gain.value = accent ? 0.30 : 0.13;
  n.connect(f); f.connect(g); g.connect(BUS);
  n.start(t0); n.stop(t0 + 0.08);
  return track(n, f, g);
}

/**
 * Voz contínua com glissando — a melodia como partícula do módulo "gravidade".
 * setFreq() usa setTargetAtTime para que o movimento se ouça como deslize, não como salto.
 */
export function glideVoice(gain) {
  const c = ctx();
  const o = c.createOscillator(), o2 = c.createOscillator();
  const f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'triangle'; o2.type = 'sine';
  f.type = 'lowpass'; f.frequency.value = 2600;
  g.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g); g.connect(BUS);
  o.start(); o2.start(); track(o, o2, f, g);
  return {
    setFreq(hz, smooth = 0.03) {
      o.frequency.setTargetAtTime(hz, c.currentTime, smooth);
      o2.frequency.setTargetAtTime(hz * 2, c.currentTime, smooth);
    },
    setGain(v, smooth = 0.05) { g.gain.setTargetAtTime(v, c.currentTime, smooth); },
    stop() { try { o.stop(); o2.stop(); } catch (e) {} }
  };
}

/**
 * Agendador com look-ahead. Chama fn(tempoAbsoluto, passo) para cada evento que caia
 * na janela seguinte. Imune ao throttling de setInterval em separadores inativos.
 */
export function scheduler(stepDurFn, fn, { lookahead = 0.12, tick = 25 } = {}) {
  let step = 0, nextTime = 0, id = null, running = false;
  function loop() {
    const c = ctx();
    while (nextTime < c.currentTime + lookahead) {
      fn(nextTime, step);
      nextTime += stepDurFn(step);
      step++;
    }
    id = setTimeout(loop, tick);
  }
  return {
    start() { if (running) return; running = true; nextTime = ctx().currentTime + 0.08; step = 0; loop(); },
    stop() { running = false; if (id) clearTimeout(id); id = null; },
    get running() { return running; },
    get startTime() { return nextTime; },
    get step() { return step; }
  };
}

export function stopAll() {
  LIVE.forEach(n => { try { n.stop ? n.stop() : n.disconnect(); } catch (e) {} });
  LIVE = [];
}
