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
