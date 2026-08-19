/**
 * Testes de teoria musical. Correm em Node puro (sem DOM) — `npm test`.
 * Regra do projeto: qualquer afirmação teórica que o app faz no ecrã deve ter um teste aqui.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, CH, tonnetzPc, triadNotes, PLR, pcDist, fieldFor } from '../src/core/theory.js';

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

test('cada modo é uma rotação do colar maior', () => {
  MODES.forEach((m, i) => {
    const set = [...new Set(m.s.map(x => (x + MAJOR[i]) % 12))].sort((a, b) => a - b);
    assert.deepEqual(set, MAJOR, `${m.n} não é rotação do colar de Dó maior`);
  });
});

test('todos os triângulos do Tonnetz são tríades maiores ou menores', () => {
  for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) {
    const A = tonnetzPc(x, y), B = tonnetzPc(x + 1, y), C = tonnetzPc(x, y + 1), D = tonnetzPc(x + 1, y + 1);
    const maj = [A, B, C].map(v => ((v - A) % 12 + 12) % 12).sort((a, b) => a - b);
    const min = [B, C, D].map(v => ((v - C) % 12 + 12) % 12).sort((a, b) => a - b);
    assert.deepEqual(maj, [0, 4, 7]);
    assert.deepEqual(min, [0, 3, 7]);
  }
});

test('P, L e R mantêm 2 notas, movem 1 por <=2 semitons, e são involuções', () => {
  for (let root = 0; root < 12; root++) for (const q of ['maj', 'min']) {
    for (const [nome, f] of Object.entries(PLR)) {
      const t = { root, q };
      const a = triadNotes(t).map(v => v % 12).sort((x, y) => x - y);
      const b = triadNotes(f(t)).map(v => v % 12).sort((x, y) => x - y);
      const comuns = a.filter(v => b.includes(v));
      assert.equal(comuns.length, 2, `${nome} manteve ${comuns.length} notas`);
      const saiu = a.find(v => !b.includes(v)), entrou = b.find(v => !a.includes(v));
      let d = entrou - saiu; if (d > 6) d -= 12; if (d < -6) d += 12;
      assert.ok(Math.abs(d) <= 2, `${nome} moveu ${Math.abs(d)} semitons`);
      const volta = f(f(t));
      assert.deepEqual(volta, t, `${nome} não é involução`);
    }
  }
});

test('substituição de trítono: G7 e Db7 partilham o mesmo trítono', () => {
  const tri = r => [(r + 4) % 12, (r + 10) % 12].sort((a, b) => a - b).join();
  assert.equal(tri(7), tri(1));
});

test('guide tones do ii-V-I: F é comum a Dm7 e G7; C move para B', () => {
  const gt = (r, t) => [(r + ({ m7: 3, dom7: 4, maj7: 4 })[t]) % 12,
                        (r + ({ m7: 10, dom7: 10, maj7: 11 })[t]) % 12];
  const dm = gt(2, 'm7'), g7 = gt(7, 'dom7'), cm = gt(0, 'maj7');
  assert.deepEqual(dm.filter(v => g7.includes(v)), [5]);
  assert.equal(dm.find(v => !g7.includes(v)), 0);
  assert.equal(g7.find(v => !dm.includes(v)), 11);
  assert.deepEqual(cm.sort((a, b) => a - b), [4, 11]);
});

test('série harmónica: desvios em cents face ao temperamento igual', () => {
  const cents = n => { const s = 12 * Math.log2(n); return Math.round((s - Math.round(s)) * 100); };
  assert.equal(cents(3), 2);      // 5ª justa
  assert.equal(cents(5), -14);    // 3ª maior
  assert.equal(cents(7), -31);    // 7ª harmónica
  assert.equal(cents(11), -49);   // a meio caminho entre Fá e Fá#
});

test('estrutura dos acordes: dim7 e aug são simétricos, tríades não', () => {
  const intervalos = a => a.map((v, i) => i ? v - a[i - 1] : null).slice(1);
  assert.deepEqual(intervalos(CH.dim7), [3, 3, 3]);
  assert.deepEqual(intervalos(CH.aug), [4, 4]);
  assert.notDeepEqual(intervalos(CH.maj), [4, 4]);
});

test('pcDist é a distância mínima no círculo de 12', () => {
  assert.equal(pcDist(0, 1), 1);
  assert.equal(pcDist(0, 11), 1);
  assert.equal(pcDist(0, 6), 6);
  assert.equal(pcDist(3, 9), 6);
});

test('campo harmónico transposto: G7 tem F como nota do acorde e C a evitar', () => {
  const f = fieldFor(7, 'dom7');
  assert.ok(f.ct.includes(5));   // F = 7ª de G7
  assert.ok(f.av.includes(0));   // C = 11ª natural, a evitar
  assert.ok(f.ct.includes(11));  // B = 3ª
});

/* ---------- Fase B ---------- */
import { buildRoutes, nextInSet, voiceLead, rootPositionVoicing, totalMotion, nearestPitch }
  from '../src/core/theory.js';

const MAIOR = [0, 2, 4, 5, 7, 9, 11];
const CMAJ7 = [0, 4, 7, 11];

test('toda a rota começa na partida e termina no alvo', () => {
  for (const [de, para] of [[60, 67], [67, 60], [60, 61], [55, 72], [72, 55]]) {
    const rotas = buildRoutes(de, para, MAIOR, CMAJ7);
    assert.ok(rotas.length >= 7, `poucas rotas para ${de}->${para}: ${rotas.length}`);
    rotas.forEach(r => {
      assert.equal(r.path[0], de, `${r.id} não começa em ${de}`);
      assert.equal(r.path.at(-1), para, `${r.id} não termina em ${para}`);
      assert.ok(r.path.every(Number.isFinite), `${r.id} tem alturas inválidas`);
      assert.ok(r.path.length <= 40, `${r.id} demasiado longa`);
    });
  }
});

test('a rota cromática move-se sempre por um semitom', () => {
  const rota = buildRoutes(60, 67, MAIOR, CMAJ7).find(r => r.id === 'cromatica');
  for (let i = 1; i < rota.path.length; i++)
    assert.equal(Math.abs(rota.path[i] - rota.path[i - 1]), 1);
});

test('a rota escalar usa apenas notas do modo', () => {
  const rota = buildRoutes(60, 71, MAIOR, CMAJ7).find(r => r.id === 'escalar');
  rota.path.forEach(m => assert.ok(MAIOR.includes(((m % 12) + 12) % 12), `${m} fora da escala`));
});

test('o cerco toca acima e abaixo antes do alvo', () => {
  const rota = buildRoutes(60, 67, MAIOR, CMAJ7).find(r => r.id === 'cerco');
  assert.deepEqual(rota.path.slice(-3), [68, 66, 67]);
});

test('nextInSet salta para a próxima nota do conjunto', () => {
  assert.equal(nextInSet(60, 1, [0, 4, 7]), 64);
  assert.equal(nextInSet(60, -1, [0, 4, 7]), 55);
  assert.equal(nextInSet(64, 1, [0, 4, 7]), 67);
});

test('nearestPitch devolve a oitava mais próxima da referência', () => {
  assert.equal(nearestPitch(0, 60), 60);
  assert.equal(nearestPitch(0, 65), 60);
  assert.equal(nearestPitch(0, 68), 72);
  assert.equal(nearestPitch(11, 60), 59);
});

test('voiceLead move menos que a posição fundamental', () => {
  const progs = [
    [[2, 5, 9, 0], [7, 11, 2, 5], [0, 4, 7, 11]],
    [[0, 4, 7, 11], [9, 0, 4, 7], [2, 5, 9, 0], [7, 11, 2, 5]],
    [[4, 8, 11, 2], [9, 1, 4, 7], [2, 6, 9, 0], [7, 11, 2, 5], [0, 4, 7, 11]]
  ];
  progs.forEach(p => {
    const a = totalMotion(voiceLead(p)), b = totalMotion(rootPositionVoicing(p));
    assert.ok(a < b, `condução (${a}) devia mover menos que posição fundamental (${b})`);
  });
});

test('voiceLead preserva as classes de altura de cada acorde', () => {
  const prog = [[2, 5, 9, 0], [7, 11, 2, 5], [0, 4, 7, 11]];
  voiceLead(prog).forEach((v, i) => {
    const pcs = v.map(m => ((m % 12) + 12) % 12).sort((a, b) => a - b);
    assert.deepEqual(pcs, prog[i].slice().sort((a, b) => a - b), `acorde ${i} alterado`);
  });
});

test('voiceLead nunca move uma voz mais de 6 semitons por acorde', () => {
  const prog = [[0, 4, 7, 11], [5, 8, 0, 3], [0, 4, 7, 11]];
  const vs = voiceLead(prog);
  for (let i = 1; i < vs.length; i++)
    vs[i].forEach((m, v) => assert.ok(Math.abs(m - vs[i - 1][v]) <= 6,
      `voz ${v} saltou ${Math.abs(m - vs[i - 1][v])} semitons`));
});

/* ---------- Fase C: SM-2 e i18n ---------- */
import { sm2, qualidade } from '../src/modules/09-treino.js';
import { adapt, setLang, getLang, t } from '../src/core/i18n.js';

test('SM-2: acertar aumenta o intervalo pela sequência 1, 6, I×EF', () => {
  const agora = 0, DIA = 86400000;
  let c = { ef: 2.5, reps: 0, intervalo: 0, prox: 0 };
  c = sm2(c, 5, agora); assert.equal(c.intervalo, 1);
  c = sm2(c, 5, agora); assert.equal(c.intervalo, 6);
  c = sm2(c, 5, agora); assert.ok(c.intervalo > 6, 'terceiro intervalo devia crescer');
  assert.equal(c.prox, agora + c.intervalo * DIA);
});

test('SM-2: falhar repõe o intervalo a um dia e baixa a facilidade', () => {
  let c = { ef: 2.5, reps: 3, intervalo: 20, prox: 0 };
  const antes = c.ef;
  c = sm2(c, 2, 0);
  assert.equal(c.intervalo, 1);
  assert.equal(c.reps, 0);
  assert.ok(c.ef < antes, 'a facilidade devia baixar');
});

test('SM-2: a facilidade nunca desce abaixo de 1.3', () => {
  let c = { ef: 2.5, reps: 0, intervalo: 0, prox: 0 };
  for (let i = 0; i < 30; i++) c = sm2(c, 0, 0);
  assert.ok(c.ef >= 1.3, `ef=${c.ef}`);
});

test('SM-2: a qualidade premeia a resposta rápida', () => {
  assert.equal(qualidade(true, 1000), 5);
  assert.equal(qualidade(true, 4000), 4);
  assert.equal(qualidade(true, 9000), 3);
  assert.ok(qualidade(false, 1000) < 3);
});

test('SM-2: um item bem sabido afasta-se depressa, um mal sabido não', () => {
  let bom = { ef: 2.5, reps: 0, intervalo: 0, prox: 0 };
  let mau = { ef: 2.5, reps: 0, intervalo: 0, prox: 0 };
  for (let i = 0; i < 6; i++) { bom = sm2(bom, 5, 0); mau = sm2(mau, i % 2 ? 5 : 2, 0); }
  assert.ok(bom.intervalo > mau.intervalo * 3,
    `bom=${bom.intervalo} mau=${mau.intervalo}`);
});

test('adaptação regional só actua em pt-BR e por palavra inteira', () => {
  const original = 'No ecrã do telemóvel, a série harmónica e a tónica.';
  setLang('pt-PT');
  assert.equal(adapt(original), original);
  setLang('pt-BR');
  const br = adapt(original);
  assert.ok(br.includes('tela') && br.includes('celular') && br.includes('harmônica') && br.includes('tônica'), br);
  assert.ok(!br.includes('ecrã') && !br.includes('telemóvel'));
  setLang('pt-PT');
});

test('adaptação preserva a maiúscula inicial', () => {
  setLang('pt-BR');
  assert.ok(adapt('Ecrã grande').startsWith('Tela'));
  setLang('pt-PT');
});

test('t() devolve o fallback quando não há tradução', () => {
  setLang('en');
  assert.equal(t('nav.ritmo', 'x'), '8 · Rhythm');
  assert.equal(t('chave.inexistente', 'reserva'), 'reserva');
  setLang('pt-PT');
  assert.equal(t('nav.ritmo', '8 · Ritmo'), '8 · Ritmo');
});
