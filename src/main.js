/**
 * 7th Sense — router e arranque.
 *
 * Cada módulo é um objeto { id, nav, title, sub, build(root) }.
 * Para adicionar um módulo: criar o ficheiro em src/modules/ e registá-lo em MODULES abaixo,
 * na posição desejada. A numeração do menu é derivada da ordem do array.
 */
import { el, btn, runCleanup } from './core/dom.js';

import mapa         from './modules/00-mapa.js';
import intervalos   from './modules/01-intervalos.js';
import modos        from './modules/02-modos.js';
import acordes      from './modules/03-acordes.js';
import tonnetz      from './modules/04-tonnetz.js';
import metrica      from './modules/05-metrica.js';
import funcao       from './modules/06-funcao.js';
import melodia      from './modules/07-melodia.js';
import motivo       from './modules/08-motivo.js';
import treino       from './modules/09-treino.js';
import gravidade    from './modules/10-gravidade.js';
import harmonografo from './modules/11-harmonografo.js';
import caminhos     from './modules/12-caminhos.js';
import helice       from './modules/13-helice.js';
import fita         from './modules/14-fita.js';

export const MODULES = [
  mapa, intervalos, modos,
  acordes, tonnetz, fita,
  metrica, harmonografo, funcao,
  melodia, caminhos, gravidade,
  helice, motivo, treino
];

const nav = document.getElementById('nav');
const main = document.getElementById('main');
let active = null;

MODULES.forEach((m, i) => {
  const b = el('button', 'navbtn', `<span class="n">${String(i).padStart(2, '0')}</span>${m.nav}`);
  b.onclick = () => go(m.id);
  b.dataset.id = m.id;
  nav.appendChild(b);
});

export function go(id) {
  runCleanup();
  const m = MODULES.find(x => x.id === id);
  if (!m) return;
  active = id;
  Array.from(nav.children).forEach(b => b.classList.toggle('on', b.dataset.id === id));
  main.innerHTML = '';
  main.appendChild(el('h2', 'mtitle', m.title));
  main.appendChild(el('p', 'msub', m.sub));
  const body = el('div');
  main.appendChild(body);
  m.build(body);

  const idx = MODULES.indexOf(m);
  const foot = el('div', 'row');
  foot.style.marginTop = '40px';
  if (idx > 0) foot.appendChild(btn('← ' + MODULES[idx - 1].nav, () => go(MODULES[idx - 1].id)));
  if (idx < MODULES.length - 1) foot.appendChild(btn(MODULES[idx + 1].nav + ' →', () => go(MODULES[idx + 1].id), 'pri'));
  main.appendChild(foot);

  window.scrollTo(0, 0);
  try { location.hash = id; } catch (e) {}
}

go((location.hash || '').replace('#', '') || MODULES[0].id);
window.addEventListener('hashchange', () => {
  const h = location.hash.replace('#', '');
  if (h && h !== active) go(h);
});
