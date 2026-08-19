/**
 * Armazenamento com degradação suave.
 *
 * O app corre em três contextos: ficheiro local, servidor de desenvolvimento e artifact
 * embebido. Nos dois primeiros o localStorage existe; no último pode não existir ou lançar.
 * Nunca se deve assumir persistência — daí o fallback em memória e a exportação para
 * ficheiro como caminho portátil de verdade.
 */
const MEM = new Map();
let ok = null;

function usable() {
  if (ok !== null) return ok;
  try {
    const k = '__7s_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    ok = true;
  } catch (e) { ok = false; }
  return ok;
}

export const persistente = () => usable();

export function load(key, def) {
  try {
    const raw = usable() ? localStorage.getItem('7s.' + key) : MEM.get(key);
    return raw ? JSON.parse(raw) : def;
  } catch (e) { return def; }
}

export function save(key, val) {
  const raw = JSON.stringify(val);
  try {
    if (usable()) localStorage.setItem('7s.' + key, raw);
    else MEM.set(key, raw);
  } catch (e) { MEM.set(key, raw); }
}

/** Descarrega um objeto como ficheiro JSON — a via portátil de guardar progresso. */
export function exportJSON(nome, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Abre o seletor de ficheiros e devolve o JSON lido. */
export function importJSON() {
  return new Promise((res, rej) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'application/json';
    i.onchange = () => {
      const f = i.files && i.files[0];
      if (!f) return rej(new Error('sem ficheiro'));
      const r = new FileReader();
      r.onload = () => { try { res(JSON.parse(r.result)); } catch (e) { rej(e); } };
      r.onerror = () => rej(r.error);
      r.readAsText(f);
    };
    i.click();
  });
}
