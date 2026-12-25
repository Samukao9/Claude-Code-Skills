// The frame of the pages outside the lesson.
import { h, icon, button, runSign } from './dom.js';
import { en, mixed } from './parts.js';
import { scenery, placeAt } from './vignettes.js';
import { plain, slug } from '../core/find.js';
import { RUNS } from '../core/plan.js';

/** A text may bring marks around its English. What is already on the page goes as it is. */
const drawn = x => (typeof x === 'string' ? mixed(x) : Array.isArray(x) ? x.map(drawn) : x);

/** Title on the snow, under the place that belongs to the address and the sky of the run the learner is in. `back` is [address, name]. Without `sky`, the page brings a landscape of its own. */
export function page({ title, lead, back, seed = 5, sky = true }, ...parts) {
  return h('div', { class: 'strip' }, sky && scenery(placeAt(location.hash), { sky: document.documentElement.dataset.sky, seed }),
    h('div', { class: 'page' }, h('header', {}, back && h('a', { class: 'back', href: back[0] }, icon('back'), drawn(back[1])), h('h1', { tabIndex: -1 }, drawn(title)), lead && h('p', { class: 'lead muted' }, drawn(lead))), parts));
}
export const part = (title, ...kids) => h('section', { class: 'part' }, h('h2', {}, drawn(title)), kids);

/** A place for what still has to load. Without a connection, it offers another try. */
export function later(bring, make) {
  const box = h('div', { class: 'part', 'aria-busy': 'true' }), slow = setTimeout(() => { if (!box.children.length) box.append(h('p', { class: 'muted' }, 'Abrindo.')); }, 300);
  async function run() {
    try {
      const got = await bring();
      box.replaceChildren(...[make(got)].flat(Infinity).filter(Boolean));
    } catch (e) {
      console.warn(e);
      box.replaceChildren(h('p', {}, 'Esta parte não carregou. Verifique a conexão.'), button('Tentar de novo', { icon: 'again', on: run }));
    } finally { clearTimeout(slow); box.removeAttribute('aria-busy'); }
  }
  run();
  return box;
}

/** A unit in a list, with its sign, its name in the two languages and its level. */
export const unitLink = (app, id) => { const u = app.index.byId[id]; return h('li', {}, h('a', { href: `#guia/gramatica/${id}` }, runSign(u.run, RUNS[u.run].name), en(u.title), h('span', { class: 'pt' }, mixed(u.pt)), h('span', { class: 'n' }, u.level))); };

/** One choice out of a few. */
export function choice(label, options, now, onPick) {
  return h('div', { class: 'seg-ctl', role: 'group', 'aria-label': label }, options.map(([value, text, name]) => h('button', { type: 'button', 'aria-pressed': String(value === now), on: { click: e => {
    [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
    onPick(value);
  } } }, name && icon(name), text)));
}

/** Lists that open: the content is only made when someone looks. */
export function fold(title, extra, make, { open = false, id } = {}) {
  const box = h('div', { class: 'seg-body' }), fill = () => { if (!box.children.length) box.append(...[make()].flat(Infinity).filter(Boolean)); };
  const d = h('details', { class: 'seg', id, on: { toggle: () => { if (d.open) fill(); } } }, h('summary', {}, h('span', {}, drawn(title)), extra && h('span', { class: 'count' }, extra), icon('down')), box);
  if (open) { fill(); d.open = true; }
  return d;
}

/** Groups that the learner left open. They are still open on the way back from a practice. */
const leftOpen = new Set();

/**
 * Groups that share a reason. Closed, each one shows its reason and the words it holds; a tap on the name opens the table. A field leaves only the
 * rows with what was typed, and opens them. Each row keeps its words in data-find.
 * @param {{name: string, why: string, mark?: Element, words: string[], apart?: boolean, label: string, drill?: () => void, table: HTMLElement}[]} groups
 * @param {{label: string, hint: string, none: string, at?: string}} texts `at` is the id of a row, or of a group, that starts open
 */
export function families(groups, { label, hint, none, at }) {
  const all = groups.map((g, i) => {
    const key = `${label} ${g.name}`, id = `${slug(label)}-${i}`, own = `group-${slug(g.name)}`, rows = [...g.table.querySelectorAll('tbody tr')];
    if (at && (at === own || rows.some(r => r.id === at))) leftOpen.add(key);
    const name = h('button', { type: 'button', class: 'family-name', 'aria-controls': id, on: { click: () => { const open = !el.classList.contains('open'); show(open); leftOpen[open ? 'add' : 'delete'](key); if (!open && el.getBoundingClientRect().top < 0) el.scrollIntoView(); } } },
      h('span', {}, mixed(g.name)), h('span', { class: 'count' }, `${rows.length} ${rows.length === 1 ? 'item' : 'itens'}`), icon('down'));
    const words = h('p', { class: 'family-words en', lang: 'en', 'aria-hidden': 'true' }, g.apart ? g.words.flatMap(w => [h('span', {}, w), ' ']) : g.words.join(', ')), table = h('div', { class: 'tablewrap', id }, g.table);
    const drill = g.drill && h('div', { class: 'row' }, button(g.label, { icon: 'again', on: g.drill }));
    const el = h('section', { class: 'family', id: own }, h('div', { class: 'family-head' }, h('h2', {}, name), g.mark, h('p', { class: 'family-why' }, mixed(g.why)), drill), words, table);
    function show(open) {
      el.classList.toggle('open', open);
      name.setAttribute('aria-expanded', String(open));
      words.hidden = open; table.hidden = !open;
      if (drill) drill.hidden = !open;
    }
    show(leftOpen.has(key));
    return { el, rows, show, kept: () => leftOpen.has(key) };
  });
  const nothing = h('p', { class: 'muted', role: 'status', hidden: true }, mixed(none));
  const field = h('input', { class: 'field', type: 'search', 'aria-label': label, placeholder: hint, autocomplete: 'off', spellcheck: 'false', on: { input: () => {
    const q = plain(field.value);
    for (const { el, rows, show, kept } of all) { for (const r of rows) r.hidden = !r.dataset.find.includes(q); el.hidden = rows.every(r => r.hidden); show(q ? true : kept()); }
    nothing.hidden = all.some(f => !f.el.hidden);
  } } });
  return [h('div', { class: 'ask-field' }, icon('search'), field), nothing, all.map(f => f.el)];
}

/** Brings to view what the address names, and says which one it is. What may be taller than the window comes by its `start`. */
export function reach(el, block = 'center') {
  if (!el) return;
  el.classList.add('reached');
  requestAnimationFrame(() => { el.scrollIntoView({ block }); (el.matches('summary') ? el : el.querySelector('a, button, summary'))?.focus({ preventScroll: true }); });
}
