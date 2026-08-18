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
