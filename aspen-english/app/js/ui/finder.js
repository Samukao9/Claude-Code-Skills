// Search over everything the course teaches: units, reasons, words, verbs, lists, sounds.
import { h, icon, dialog } from './dom.js';
import { en, mixed, wordCard } from './parts.js';
import { search, slug } from '../core/find.js';
import { loadFind, loadUnit } from '../data.js';

const LOOK = {
  aux: ['helpers', 'Auxiliar', r => `#guia/auxiliares${r.at && `/${r.at}`}`], auxq: ['root', 'Por quê', r => `#guia/auxiliares${r.at && `/${r.at}`}/p${r.i}`],
  unit: ['lesson', 'Unidade', r => `#guia/gramatica/${r.at}`], ask: ['root', 'Por quê', r => `#guia/gramatica/${r.at}/p${r.i}`], use: ['root', 'Quando usar', r => `#guia/gramatica/${r.at}/u${r.i}`],
  word: ['words', 'Palavra'], verb: ['verbs', 'Verbo irregular', r => `#guia/verbos/${r.at}`], tense: ['time', 'Tempo verbal', r => `#guia/tempos/${r.at}`],
  list: ['list', 'Lista', r => `#guia/listas/${r.at}/${encodeURIComponent(slug(r.t))}`],
  free: ['talk', 'Conversa livre', r => `#guia/livre/${r.at}`],
  sound: ['ear', 'Som', r => `#guia/sons/${r.at}`], place: ['place', 'Lugar', r => `#guia/lugares/${encodeURIComponent(r.at)}`],
};
const inEnglish = r => !['ask', 'auxq', 'sound', 'free'].includes(r.k) && !(r.k === 'aux' && !r.at);

/** The card of a word of the course, with the unit that teaches it. */
async function openWord({ at, t }) {
  const u = await loadUnit(at), w = u.words.find(x => x.w === t);
  const d = dialog('Palavra do curso', wordCard(w), h('p', {}, 'Ela é ensinada em ', h('a', { href: `#guia/gramatica/${at}`, on: { click: () => d.close() } }, en(u.title)), '.'));
}

const TRY = ['por que', 'desde', 'would', 'ship', 'get', 'medo'];

/** The field and its answers. `onGo` runs when one of them is chosen. */
export function finder({ onGo, kinds, label = 'Buscar no curso', hint = matchMedia('(max-width: 599px)').matches ? 'Dúvida, palavra ou verbo' : 'Uma dúvida, uma palavra ou um verbo, em português ou inglês', tries = TRY } = {}) {
  let rows = null, asked = 0;
  const say = h('p', { class: 'small muted', role: 'status' }), list = h('ul', { class: 'found' });
  const field = h('input', { class: 'field', type: 'search', 'aria-label': label, placeholder: hint, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search' });
  const ideas = h('div', { class: 'row small tries' }, h('span', { class: 'muted' }, 'Experimente:'), tries.map(t => h('button', { type: 'button', class: 'linkish', on: { click: () => { field.value = t; look(); field.focus(); } } }, t)));
  async function look() {
    const mine = ++asked, q = field.value;
    ideas.hidden = !!q.trim();
    if (!q.trim()) { list.replaceChildren(); say.textContent = ''; return; }
    try { rows ??= (await loadFind()).filter(r => !kinds || kinds.includes(r.k)); } catch { say.textContent = 'A busca não carregou. Verifique a conexão e tente de novo.'; return; }
    if (mine !== asked) return;
    const found = search(rows, q, 40);
    say.textContent = found.length ? `${found.length === 40 ? 'Os 40 mais próximos' : found.length === 1 ? 'Um resultado' : `${found.length} resultados`}.` : 'Nada com essas palavras. Tente uma só, ou escreva em português.';
    list.replaceChildren(...found.map(r => {
      const [i, name, to] = LOOK[r.k], body = [icon(i), h('span', { class: 'what' }, h('span', { class: inEnglish(r) ? 'en' : 'pt', lang: inEnglish(r) ? 'en' : null }, inEnglish(r) ? r.t : mixed(r.t)), r.s && h('span', { class: 'muted small' }, mixed(r.s))), h('span', { class: 'kind small muted' }, name)];
      return h('li', {}, to ? h('a', { href: to(r), on: { click: () => onGo?.() } }, body) : h('button', { type: 'button', on: { click: () => { onGo?.(); openWord(r); } } }, body));
    }));
  }
  field.addEventListener('input', look);
  const box = h('div', { class: 'finder' }, h('div', { class: 'ask-field' }, icon('search'), field), ideas, say, list);
  box.addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const all = [field, ...list.querySelectorAll('a, button')], next = all[all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1)];
    if (next) { e.preventDefault(); next.focus(); }
  });
  return Object.assign(box, { field });
}

export function openFinder() {
  if (document.querySelector('dialog[open]')) return;
  const box = finder({ onGo: () => d.close() }), d = dialog('Buscar', box);
  d.classList.add('tall');
  // In a search field the browser uses the first Escape to empty it. Here one is enough to leave.
  box.field.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); d.close(); } });
  box.field.focus();
}
