/**
 * 7th Sense — dados e funções de teoria musical.
 * Sem efeitos secundários: tudo aqui é testável em Node (ver test/theory.test.mjs).
 */


export const PC=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const PC_BR=['Dó','Dó#','Ré','Ré#','Mi','Fá','Fá#','Sol','Sol#','Lá','Lá#','Si'];
export const IVL=['uníssono','2ª menor','2ª maior','3ª menor','3ª maior','4ª justa','trítono',
           '5ª justa','6ª menor','6ª maior','7ª menor','7ª maior','8ª'];
export const RATIO=['1:1','16:15','9:8','6:5','5:4','4:3','45:32','3:2','8:5','5:3','16:9','15:8','2:1'];
export const MODES=[
 {n:'Jônio (maior)',   s:[0,2,4,5,7,9,11], c:'brilhante, neutro — o padrão de referência'},
 {n:'Dórico',          s:[0,2,3,5,7,9,10], c:'menor com 6ª maior — melancolia sem peso'},
 {n:'Frígio',          s:[0,1,3,5,7,8,10], c:'2ª menor — tensão ibérica/andaluza'},
 {n:'Lídio',           s:[0,2,4,6,7,9,11], c:'4ª aumentada — suspensão, flutuação'},
 {n:'Mixolídio',       s:[0,2,4,5,7,9,10], c:'7ª menor — modal, blues, folk'},
 {n:'Eólio (menor)',   s:[0,2,3,5,7,8,10], c:'menor natural — gravidade descendente'},
 {n:'Lócrio',          s:[0,1,3,5,6,8,10], c:'5ª diminuta — sem repouso, raro como centro'}
];
export const CH={ maj:[0,4,7], min:[0,3,7], dim:[0,3,6], aug:[0,4,8], sus4:[0,5,7], sus2:[0,2,7],
  maj7:[0,4,7,11], m7:[0,3,7,10], dom7:[0,4,7,10], m7b5:[0,3,6,10], dim7:[0,3,6,9],
  mMaj7:[0,3,7,11], maj6:[0,4,7,9], m6:[0,3,7,9], dom9:[0,4,7,10,14], maj9:[0,4,7,11,14] };
export const CH_LBL={ maj:'maior',min:'menor',dim:'diminuto',aug:'aumentado',sus4:'sus4',sus2:'sus2',
  maj7:'maj7',m7:'m7',dom7:'7 (dominante)',m7b5:'m7♭5 (meio-dim.)',dim7:'dim7',mMaj7:'mMaj7',
  maj6:'6',m6:'m6',dom9:'9',maj9:'maj9' };


/* ---------- Tonnetz ---------- */
/** Classe de altura no retículo: eixo x = 5ª justa, eixo y = 3ª maior. */
export const tonnetzPc = (x, y) => ((7 * x + 4 * y) % 12 + 12) % 12;
export const triadNotes = t => t.q === 'maj' ? [t.root, t.root + 4, t.root + 7]
                                             : [t.root, t.root + 3, t.root + 7];
export const triadName = t => PC[t.root] + (t.q === 'maj' ? '' : 'm');
/** Operações neo-riemannianas. Cada uma mantém 2 notas e move 1 por <=2 semitons. */
export const PLR = {
  P: t => ({ root: t.root, q: t.q === 'maj' ? 'min' : 'maj' }),
  L: t => t.q === 'maj' ? { root: (t.root + 4) % 12, q: 'min' } : { root: (t.root + 8) % 12, q: 'maj' },
  R: t => t.q === 'maj' ? { root: (t.root + 9) % 12, q: 'min' } : { root: (t.root + 3) % 12, q: 'maj' }
};

/* ---------- Distâncias no círculo de classes de altura ---------- */
/** Distância mínima entre duas posições contínuas no círculo de 12. */
export function pcDist(a, b) {
  let d = Math.abs(a - b) % 12;
  return d > 6 ? 12 - d : d;
}

/* ---------- Campo harmónico: notas do acorde, tensões, notas a evitar ---------- */
export const HARMONIC_FIELD = {
  m7:    { ct: [0, 3, 7, 10], tn: [2, 5, 9],     av: [] },
  dom7:  { ct: [0, 4, 7, 10], tn: [2, 6, 9, 1, 3], av: [5] },
  maj7:  { ct: [0, 4, 7, 11], tn: [2, 6, 9],     av: [5] },
  min:   { ct: [0, 3, 7],     tn: [2, 5, 10],    av: [] },
  maj:   { ct: [0, 4, 7],     tn: [2, 9, 11],    av: [5] }
};
/** Devolve o campo transposto para uma fundamental. */
export function fieldFor(root, type) {
  const f = HARMONIC_FIELD[type] || HARMONIC_FIELD.maj;
  const t = a => a.map(v => (v + root) % 12);
  return { ct: t(f.ct), tn: t(f.tn), av: t(f.av) };
}

/* ---------- Caminhos melódicos (Fase B) ---------- */

/**
 * Famílias de rota entre uma nota de partida e uma nota-alvo.
 * Cada gerador devolve um array de alturas MIDI que TERMINA no alvo.
 * As rotas são o vocabulário melódico real de improviso e de escrita de linhas —
 * o objetivo do módulo é torná-las visíveis lado a lado.
 */
export const ROUTES = [
  {
    id: 'direta', n: 'direta', cor: '#8e9aab',
    d: 'O salto. Máxima clareza, mínima tensão — e nenhuma preparação.',
    gen: (a, b) => [a, b]
  },
  {
    id: 'escalar', n: 'escalar', cor: '#5ec4b6',
    d: 'Por graus do modo. É a rota que soa mais "cantada"; o ouvido antecipa o destino.',
    gen: (a, b, sc) => {
      const up = b > a, out = [a];
      let cur = a, guard = 0;
      while (cur !== b && guard++ < 48) {
        cur = nextInScale(cur, up ? 1 : -1, sc);
        if ((up && cur > b) || (!up && cur < b)) { cur = b; }
        out.push(cur);
      }
      if (out[out.length - 1] !== b) out.push(b);
      return out;
    }
  },
  {
    id: 'cromatica', n: 'cromática', cor: '#b98be0',
    d: 'Meio tom a meio tom. Apaga a tonalidade durante o trajeto e cria tensão crescente.',
    gen: (a, b) => {
      const st = b > a ? 1 : -1, out = [];
      for (let m = a; m !== b; m += st) out.push(m);
      out.push(b);
      return out;
    }
  },
  {
    id: 'aprox-baixo', n: 'aproximação por baixo', cor: '#7fc98a',
    d: 'Chegar pelo semitom inferior. É a sensível — a aproximação mais forte que existe.',
    gen: (a, b) => [a, b - 1, b]
  },
  {
    id: 'aprox-cima', n: 'aproximação por cima', cor: '#9dd6a8',
    d: 'Chegar pelo semitom superior. Mais suave que a de baixo: sem a tração da sensível.',
    gen: (a, b) => [a, b + 1, b]
  },
  {
    id: 'cerco', n: 'cerco (enclosure)', cor: '#e0a458',
    d: 'Cercar o alvo por cima e por baixo antes de o tocar. O gesto de bebop por excelência.',
    gen: (a, b) => [a, b + 1, b - 1, b]
  },
  {
    id: 'duplo-cromatico', n: 'duplo cromático', cor: '#e0685c',
    d: 'Dois semitons do mesmo lado. Empurra com mais força do que uma única aproximação.',
    gen: (a, b) => [a, b - 2, b - 1, b]
  },
  {
    id: 'retardada', n: 'aproximação retardada', cor: '#d98ec0',
    d: 'Rodeia e adia. O alvo já era esperado dois tempos antes — é aí que mora o suspense.',
    gen: (a, b) => [a, b + 2, b - 1, b + 1, b]
  },
  {
    id: 'arpejo', n: 'arpejo', cor: '#6fa8dc',
    d: 'Por notas do acorde. Nunca dissona, mas também nunca cria atrito.',
    gen: (a, b, sc, ch) => {
      const up = b > a, out = [a];
      let cur = a, guard = 0;
      while (guard++ < 24) {
        const nx = nextInSet(cur, up ? 1 : -1, ch);
        if ((up && nx >= b) || (!up && nx <= b)) break;
        out.push(nx); cur = nx;
      }
      out.push(b);
      return out;
    }
  }
];

/** Próxima altura MIDI que pertence a um conjunto de classes de altura, na direção dada. */
export function nextInSet(midi, dir, pcs) {
  const set = pcs.map(p => ((p % 12) + 12) % 12);
  let m = midi + dir, guard = 0;
  while (guard++ < 36) {
    if (set.indexOf(((m % 12) + 12) % 12) >= 0) return m;
    m += dir;
  }
  return midi + dir;
}
/** Próximo grau de uma escala (array de classes de altura). */
export const nextInScale = (midi, dir, pcs) => nextInSet(midi, dir, pcs);

/** Gera todas as rotas entre duas notas. Descarta as que não terminam no alvo. */
export function buildRoutes(from, to, scalePcs, chordPcs) {
  return ROUTES.map(r => {
    let path;
    try { path = r.gen(from, to, scalePcs, chordPcs); } catch (e) { return null; }
    if (!path || path.length < 2) return null;
    if (path[path.length - 1] !== to) return null;
    if (path[0] !== from) return null;
    if (path.some(m => !Number.isFinite(m))) return null;
    return { ...r, path };
  }).filter(Boolean);
}

/* ---------- Condução de vozes (Fase B) ---------- */

/** Permutações de um array pequeno. */
function perms(a) {
  if (a.length <= 1) return [a];
  const out = [];
  a.forEach((v, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).forEach(p => out.push([v, ...p])));
  return out;
}
/** Oitava da classe de altura pc mais próxima de uma altura de referência. */
export function nearestPitch(pc, ref) {
  const base = ((pc % 12) + 12) % 12;
  let best = null;
  for (let oct = -1; oct <= 9; oct++) {
    const m = base + oct * 12;
    if (m < 24 || m > 96) continue;
    const d = Math.abs(m - ref);
    if (!best || d < best.d) best = { m, d };
  }
  return best.m;
}

/**
 * Escolhe o voicing de cada acorde que minimiza o movimento total das vozes
 * face ao acorde anterior. Devolve um array de arrays de alturas MIDI.
 * Compara-se com rootPositionVoicing() para mostrar quanto se ganha.
 */
export function voiceLead(chordsPcs, start) {
  const out = [];
  let prev = start ? start.slice() : null;
  chordsPcs.forEach(pcs => {
    if (!prev) {
      prev = pcs.map((p, i) => nearestPitch(p, 60 + i * 3));
      out.push(prev.slice());
      return;
    }
    let best = null;
    perms(pcs).forEach(perm => {
      const cand = perm.map((p, i) => nearestPitch(p, prev[i]));
      const cost = cand.reduce((s, m, i) => s + Math.abs(m - prev[i]), 0);
      if (!best || cost < best.cost) best = { cand, cost };
    });
    out.push(best.cand.slice());
    prev = best.cand;
  });
  return out;
}

/** Voicing ingénuo: tudo em posição fundamental, sempre na mesma oitava. */
export function rootPositionVoicing(chordsPcs, base) {
  const b = base || 60;
  return chordsPcs.map(pcs => {
    const root = ((pcs[0] % 12) + 12) % 12;
    return pcs.map(p => b + root + (((p - pcs[0]) % 12) + 12) % 12);
  });
}

/** Soma dos semitons percorridos por todas as vozes ao longo de uma sequência de voicings. */
export function totalMotion(voicings) {
  let s = 0;
  for (let i = 1; i < voicings.length; i++)
    for (let v = 0; v < voicings[i].length; v++)
      s += Math.abs(voicings[i][v] - voicings[i - 1][v]);
  return s;
}
