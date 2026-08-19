/**
 * 7th Sense — router, seletor de idioma e barra de ferramentas.
 *
 * Cada módulo é um objeto { id, nav, title, sub, build(root) } e, opcionalmente,
 * { state(): object, restore(obj) } para participar nos links partilháveis.
 *
 * Para adicionar um módulo: criar o ficheiro em src/modules/, importá-lo aqui e colocá-lo em
 * MODULES na posição pedagógica certa (a numeração do menu vem da ordem do array; o prefixo
 * em `nav` é manual e tem de ser renumerado nos módulos seguintes).
 */
import { el, btn, runCleanup } from './core/dom.js';
import { LANGS, getLang, setLang, onLangChange, t, hasTranslation } from './core/i18n.js';
import { load, save } from './core/storage.js';

import mapa         from './modules/00-mapa.js';
import intervalos   from './modules/01-intervalos.js';
import modos        from './modules/02-modos.js';
import acordes      from './modules/03-acordes.js';
import tonnetz      from './modules/04-tonnetz.js';
import fita         from './modules/14-fita.js';
import metrica      from './modules/05-metrica.js';
import harmonografo from './modules/11-harmonografo.js';
import ritmo        from './modules/15-ritmo.js';
import funcao       from './modules/06-funcao.js';
import melodia      from './modules/07-melodia.js';
import caminhos     from './modules/12-caminhos.js';
import gravidade    from './modules/10-gravidade.js';
import helice       from './modules/13-helice.js';
import motivo       from './modules/08-motivo.js';
import energia      from './modules/16-energia.js';
import treino       from './modules/09-treino.js';

export const MODULES = [
  mapa, intervalos, modos, acordes, tonnetz, fita,
  metrica, harmonografo, ritmo, funcao, melodia, caminhos,
  gravidade, helice, motivo, energia, treino
];

const nav = document.getElementById('nav');
const main = document.getElementById('main');
const brandSub = document.querySelector('#brand p');
let active = null, currentMod = null;

/* ---------- seletor de idioma ---------- */
const langWrap = el('div', 'langsel');
const langLabel = el('label', 'lb', t('ui.lang', 'Idioma'));
langLabel.htmlFor = 'lang';
const langSel = el('select');
langSel.id = 'lang';
LANGS.forEach(l => { const o = el('option', null, l.n); o.value = l.id; langSel.appendChild(o); });
langSel.value = load('lang', 'pt-PT');
langSel.onchange = () => { setLang(langSel.value); save('lang', langSel.value); };
langWrap.appendChild(langLabel); langWrap.appendChild(langSel);
document.getElementById('side').insertBefore(langWrap, nav);
setLang(langSel.value);

/* ---------- navegação ---------- */
function buildNav() {
  nav.innerHTML = '';
  MODULES.forEach((m, i) => {
    const rotulo = t('nav.' + m.id, m.nav);
    const b = el('button', 'navbtn', `<span class="n">${String(i).padStart(2, '0')}</span>${rotulo}`);
    b.onclick = () => go(m.id);
    b.dataset.id = m.id;
    b.setAttribute('aria-current', m.id === active ? 'page' : 'false');
    nav.appendChild(b);
  });
}

/* ---------- estado na URL ---------- */
function lerHash() {
  const h = (location.hash || '').replace(/^#/, '');
  const [id, qs] = h.split('?');
  const st = {};
  if (qs) qs.split('&').forEach(p => { const [k, v] = p.split('='); if (k) st[k] = decodeURIComponent(v || ''); });
  return { id, st };
}
function escreverHash(id, st) {
  const qs = st && Object.keys(st).length
    ? '?' + Object.keys(st).map(k => k + '=' + encodeURIComponent(st[k])).join('&') : '';
  const novo = '#' + id + qs;
  if (location.hash !== novo) { suprimirHash = true; location.hash = novo; }
}
let suprimirHash = false;

/* ---------- render ---------- */
export function go(id, estado) {
  runCleanup();
  const m = MODULES.find(x => x.id === id) || MODULES[0];
  active = m.id;
  currentMod = m;
  buildNav();

  main.innerHTML = '';
  main.appendChild(el('h2', 'mtitle', t('title.' + m.id, m.title)));
  main.appendChild(el('p', 'msub', t('sub.' + m.id, m.sub)));

  if (getLang() === 'en' && !hasTranslation('body.' + m.id)) {
    main.appendChild(el('div', 'aviso', t('ui.untranslated',
      'Este módulo ainda não foi traduzido — o texto aparece em português.')));
  }

  const barra = el('div', 'row toolbar');
  barra.appendChild(btn('⤓ ' + t('ui.png', 'PNG'), exportarPNG));
  const linkBtn = btn('🔗 ' + t('ui.link', 'copiar link'), () => {
    const st = m.state ? m.state() : {};
    escreverHash(m.id, st);
    const url = location.href;
    const done = () => { linkBtn.textContent = '✓ ' + t('ui.linkCopied', 'link copiado');
      setTimeout(() => { linkBtn.textContent = '🔗 ' + t('ui.link', 'copiar link'); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
  });
  barra.appendChild(linkBtn);
  main.appendChild(barra);

  const body = el('div');
  main.appendChild(body);
  m.build(body);
  if (estado && m.restore) { try { m.restore(estado); } catch (e) {} }

  const idx = MODULES.indexOf(m);
  const foot = el('div', 'row');
  foot.style.marginTop = '40px';
  if (idx > 0) foot.appendChild(btn('← ' + t('nav.' + MODULES[idx - 1].id, MODULES[idx - 1].nav), () => go(MODULES[idx - 1].id)));
  if (idx < MODULES.length - 1) foot.appendChild(btn(t('nav.' + MODULES[idx + 1].id, MODULES[idx + 1].nav) + ' →', () => go(MODULES[idx + 1].id), 'pri'));
  main.appendChild(foot);

  window.scrollTo(0, 0);
  escreverHash(m.id, m.state ? m.state() : null);
  save('ultimo', m.id);
}

function exportarPNG() {
  const c = main.querySelector('canvas');
  if (!c) return;
  const a = document.createElement('a');
  a.download = `7th-sense-${active}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
}

onLangChange(() => {
  brandSub.textContent = t('brand.sub', 'composição em formas e som');
  langLabel.textContent = t('ui.lang', 'Idioma');
  if (active) go(active);
  else buildNav();
});

const inicial = lerHash();
go(inicial.id || load('ultimo', MODULES[0].id), inicial.st);

window.addEventListener('hashchange', () => {
  if (suprimirHash) { suprimirHash = false; return; }
  const { id, st } = lerHash();
  if (id && id !== active) go(id, st);
});
