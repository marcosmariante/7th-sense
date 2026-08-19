/**
 * Deteção de altura a partir do microfone.
 *
 * Algoritmo: McLeod Pitch Method (autocorrelação normalizada, NSDF) — mais estável que a
 * autocorrelação simples em vozes e cordas, e barato o suficiente para correr a cada frame.
 * Devolve também uma medida de clareza, que é o que permite não mostrar lixo quando não há sinal.
 *
 * Nada aqui arranca sozinho: o microfone só liga depois de um gesto explícito do utilizador.
 */
import { ctx } from './audio.js';

const TAM = 2048;
const CLAREZA_MIN = 0.90;

export function criarMicrofone() {
  let stream = null, node = null, analyser = null, buf = null, ligado = false;

  async function ligar() {
    if (ligado) return true;
    const c = ctx();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    });
    node = c.createMediaStreamSource(stream);
    analyser = c.createAnalyser();
    analyser.fftSize = TAM * 2;
    buf = new Float32Array(TAM);
    node.connect(analyser);      // o analisador não vai à saída: não há realimentação
    ligado = true;
    return true;
  }

  function desligar() {
    ligado = false;
    try { node && node.disconnect(); } catch (e) {}
    try { stream && stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    stream = null; node = null; analyser = null;
  }

  /** @returns {{hz:number, midi:number, cents:number, clareza:number, rms:number}|null} */
  function ler() {
    if (!ligado || !analyser) return null;
    analyser.getFloatTimeDomainData(buf);
    const sr = ctx().sampleRate;

    let rms = 0;
    for (let i = 0; i < TAM; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / TAM);
    if (rms < 0.006) return { hz: 0, midi: 0, cents: 0, clareza: 0, rms };

    // NSDF por diferença quadrática normalizada
    const maxLag = Math.floor(sr / 60);          // não procurar abaixo de ~60 Hz
    const minLag = Math.floor(sr / 1400);        // nem acima de ~1400 Hz
    const nsdf = new Float32Array(maxLag);
    for (let lag = minLag; lag < maxLag; lag++) {
      let acf = 0, sq = 0;
      for (let i = 0; i < TAM - lag; i++) {
        acf += buf[i] * buf[i + lag];
        sq += buf[i] * buf[i] + buf[i + lag] * buf[i + lag];
      }
      nsdf[lag] = sq > 0 ? (2 * acf) / sq : 0;
    }
    // primeiro máximo acima do limiar, não o máximo global: evita a oitava errada
    let pico = -1, valor = 0;
    let i0 = minLag;
    while (i0 < maxLag && nsdf[i0] > 0) i0++;    // saltar o lóbulo em torno de lag 0
    for (let lag = i0 + 1; lag < maxLag - 1; lag++) {
      if (nsdf[lag] > nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1]) {
        if (nsdf[lag] > valor) { valor = nsdf[lag]; pico = lag; }
        if (valor > CLAREZA_MIN) break;
      }
    }
    if (pico < 0 || valor < 0.6) return { hz: 0, midi: 0, cents: 0, clareza: valor, rms };

    // interpolação parabólica para resolução abaixo da amostra
    const a = nsdf[pico - 1], b = nsdf[pico], c2 = nsdf[pico + 1];
    const desvio = (a - c2) / (2 * (2 * b - a - c2) || 1);
    const hz = sr / (pico + desvio);
    const midiF = 69 + 12 * Math.log2(hz / 440);
    const midi = Math.round(midiF);
    return { hz, midi, cents: Math.round((midiF - midi) * 100), clareza: valor, rms, midiF };
  }

  return { ligar, desligar, ler, get ligado() { return ligado; } };
}
