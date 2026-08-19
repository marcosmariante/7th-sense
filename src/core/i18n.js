/**
 * 7th Sense — internacionalização.
 *
 * Estratégia em duas camadas, escolhida para não bloquear o desenvolvimento na tradução:
 *
 *  1. `t(chave, fallback)` — dicionário explícito. É por aqui que passa toda a interface
 *     (navegação, botões comuns, títulos e subtítulos dos módulos, blocos de treino).
 *  2. `adapt(html)` — adaptação regional automática entre variantes de português, por
 *     substituição de palavra inteira. Evita manter duas cópias de milhares de palavras de
 *     prosa que só diferem em vocabulário e ortografia.
 *
 * O corpo de texto dos módulos ainda está só em português. Quando o idioma é inglês e não
 * existe tradução, mostra-se o original com um aviso — é preferível a esconder conteúdo.
 * Traduzir um módulo = acrescentar as chaves em EN abaixo e trocar o texto por chamadas a t().
 */

export const LANGS = [
  { id: 'pt-PT', n: 'Português (PT)' },
  { id: 'pt-BR', n: 'Português (BR)' },
  { id: 'en',    n: 'English' }
];

let LANG = 'pt-PT';
const listeners = [];

export function getLang() { return LANG; }
export function setLang(id) {
  if (!LANGS.some(l => l.id === id)) return;
  LANG = id;
  if (typeof document !== 'undefined') document.documentElement.lang = id;   // i18n.js corre também em Node, nos testes
  listeners.forEach(f => { try { f(id); } catch (e) {} });
}
export function onLangChange(f) { listeners.push(f); }

/* ---------- 1. dicionário ---------- */
const DICT = {
  en: {
    'brand.sub': 'composition in shapes and sound',
    'ui.lang': 'Language',
    'ui.next': 'next',
    'ui.prev': 'previous',
    'ui.png': 'PNG',
    'ui.link': 'copy link',
    'ui.linkCopied': 'link copied',
    'ui.train': 'Practice',
    'ui.play': 'play',
    'ui.stop': 'stop',
    'ui.listen': 'listen',
    'ui.reset': 'reset',
    'ui.clear': 'clear',
    'ui.mic': 'microphone',
    'ui.micOn': 'microphone on',
    'ui.micDenied': 'microphone not available — check the browser permission',
    'ui.untranslated': 'This module has not been translated yet — showing the Portuguese text.',
    'ui.figure': 'interactive figure',
    'nav.mapa': 'The map',
    'nav.ivl': '1 · Frequency and interval',
    'nav.modos': '2 · Chromatic wheel and modes',
    'nav.acordes': '3 · Chords',
    'nav.tonnetz': '4 · Voice leading',
    'nav.fita': '5 · Voice ribbon',
    'nav.metrica': '6 · Metre and subdivision',
    'nav.harmonografo': '7 · Harmonograph',
    'nav.ritmo': '8 · Rhythm',
    'nav.funcao': '9 · Functional harmony',
    'nav.melodia': '10 · Melody over harmony',
    'nav.caminhos': '11 · Melodic paths',
    'nav.gravidade': '12 · Tonal gravity',
    'nav.helice': '13 · Pitch helix',
    'nav.motivo': '14 · Motif and form',
    'nav.energia': '15 · Energy curve',
    'nav.treino': '16 · Ear training',
    'title.mapa': 'The course map',
    'title.ivl': 'Frequency, interval and the harmonic series',
    'title.modos': 'Scales as necklaces, modes as rotations',
    'title.acordes': 'Chords as polygons',
    'title.tonnetz': 'The Tonnetz: move one note, not three',
    'title.fita': 'The voice-leading ribbon',
    'title.metrica': 'Metre: pulse × internal division',
    'title.harmonografo': 'The harmonograph of the bar',
    'title.ritmo': 'Rhythm: cell, necklace and harmonic rhythm',
    'title.funcao': 'Tension, resolution and deception',
    'title.melodia': 'Target note, tension and avoid note',
    'title.caminhos': 'How to arrive at a note',
    'title.gravidade': 'The field of tonal gravity',
    'title.helice': 'The helix: pitch and pitch class at once',
    'title.motivo': 'One cell, several transformations',
    'title.energia': 'The energy curve of a form',
    'title.treino': 'Training'
  }
};

export function t(key, fallback) {
  const d = DICT[LANG];
  if (d && d[key] != null) return d[key];
  return fallback != null ? fallback : key;
}
export function hasTranslation(key) {
  return !!(DICT[LANG] && DICT[LANG][key] != null);
}

/* ---------- 2. adaptação regional pt-PT → pt-BR ---------- */
/**
 * Substituição por palavra inteira, preservando maiúscula inicial.
 * Só entram aqui pares em que a troca é sempre correta no contexto do app —
 * palavras ambíguas ficam de fora de propósito.
 */
const BR = {
  // Formas com artigo primeiro: há palavras que mudam de género na travessia
  // (ecrã é masculino, tela é feminino) e a concordância tem de acompanhar.
  'o ecrã': 'a tela', 'no ecrã': 'na tela', 'do ecrã': 'da tela', 'ao ecrã': 'à tela',
  'os ecrãs': 'as telas', 'nos ecrãs': 'nas telas', 'dos ecrãs': 'das telas',
  'o separador': 'a aba', 'no separador': 'na aba', 'do separador': 'da aba',
  'os separadores': 'as abas', 'nos separadores': 'nas abas', 'dos separadores': 'das abas',
  'num ecrã': 'numa tela', 'num separador': 'numa aba',
  'este ecrã': 'esta tela', 'esse ecrã': 'essa tela',
  'ecrã': 'tela', 'ecrãs': 'telas',
  'telemóvel': 'celular', 'telemóveis': 'celulares',
  'utilizador': 'usuário', 'utilizadores': 'usuários',
  'facto': 'fato', 'factos': 'fatos',
  'contacto': 'contato', 'contactos': 'contatos',
  'ficheiro': 'arquivo', 'ficheiros': 'arquivos',
  'separador': 'aba', 'separadores': 'abas',
  'rato': 'mouse',
  'connosco': 'conosco',
  'óptimo': 'ótimo', 'óptima': 'ótima',
  'harmónica': 'harmônica', 'harmónico': 'harmônico',
  'harmónicas': 'harmônicas', 'harmónicos': 'harmônicos',
  'tónica': 'tônica', 'tónicas': 'tônicas', 'tónico': 'tônico', 'tónicos': 'tônicos',
  'subtónica': 'subtônica',
  'género': 'gênero', 'géneros': 'gêneros',
  'fenómeno': 'fenômeno', 'fenómenos': 'fenômenos',
  'ténue': 'tênue', 'ténues': 'tênues',
  'anónimo': 'anônimo',
  'quilómetro': 'quilômetro',
  'sinónimo': 'sinônimo', 'sinónimos': 'sinônimos',
  'polifónico': 'polifônico', 'polifónica': 'polifônica',
  'sinfónico': 'sinfônico', 'sinfónica': 'sinfônica',
  'eletrónico': 'eletrônico', 'eletrónica': 'eletrônica',
  'cromático': 'cromático'
};
// Limitações assumidas e conscientes:
//  - resolve vocabulário e ortografia, não sintaxe: "está a escrever" (PT) continua assim em BR;
//  - a concordância de género só está tratada nas formas com artigo listadas acima.
// Para prosa nova, preferir palavras que não mudem de género entre variantes; quando não for
// possível, acrescentar aqui a forma com artigo. Isto é uma heurística deliberada — a alternativa
// era manter duas cópias de milhares de palavras, que apodreceriam em semanas.
// \b não serve: em JS, letras acentuadas não são \w, por isso "ecrã " não daria fronteira.
const LETRA = '[0-9A-Za-zÀ-ÖØ-öø-ÿ]';
const BR_RE = new RegExp(
  '(?<!' + LETRA + ')(' + Object.keys(BR).sort((a, b) => b.length - a.length).join('|') + ')(?!' + LETRA + ')',
  'gi');

export function adapt(html) {
  if (LANG !== 'pt-BR' || typeof html !== 'string') return html;
  return html.replace(BR_RE, m => {
    const rep = BR[m.toLowerCase()];
    if (!rep) return m;
    return m[0] === m[0].toUpperCase() ? rep[0].toUpperCase() + rep.slice(1) : rep;
  });
}
