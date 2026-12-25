// The frame of the pages outside the lesson.
import { h, icon, button, runSign } from './dom.js';
import { en } from './parts.js';
import { scenery, placeAt } from './vignettes.js';
import { plain } from '../core/find.js';
import { RUNS } from '../core/plan.js';

/** Title on the snow, under the place that belongs to the address and the sky of the run the learner is in. `back` is [address, name]. Without `sky`, the page brings a landscape of its own. */
export function page({ title, lead, back, seed = 5, sky = true }, ...parts) {
  return h('div', { class: 'strip' }, sky && scenery(placeAt(location.hash), { sky: document.documentElement.dataset.sky, seed }),
    h('div', { class: 'page' }, h('header', {}, back && h('a', { class: 'back', href: back[0] }, icon('back'), back[1]), h('h1', { tabIndex: -1 }, title), lead && h('p', { class: 'lead muted' }, lead)), parts));
}
export const part = (title, ...kids) => h('section', { class: 'part' }, h('h2', {}, title), kids);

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
export const unitLink = (app, id) => { const u = app.index.byId[id]; return h('li', {}, h('a', { href: `#guia/gramatica/${id}` }, runSign(u.run, RUNS[u.run].name), en(u.title), h('span', { class: 'pt' }, u.pt), h('span', { class: 'n' }, u.level))); };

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
  const d = h('details', { class: 'seg', id, on: { toggle: () => { if (d.open) fill(); } } }, h('summary', {}, h('span', {}, title), extra && h('span', { class: 'count' }, extra), icon('down')), box);
  if (open) { fill(); d.open = true; }
  return d;
}

/**
 * Groups that share a reason, and a field that leaves only the rows with what was typed. Each row keeps its words in data-find.
 * @param {{name: string, why: string, mark?: Element, label: string, drill?: () => void, table: HTMLElement}[]} groups
 */
export function families(groups, { label, hint, none }) {
  const all = groups.map(g => h('section', { class: 'family' }, h('div', { class: 'family-head' }, g.mark, h('h2', {}, g.name), h('p', {}, g.why), g.drill && h('div', { class: 'row' }, button(g.label, { icon: 'again', on: g.drill }))), h('div', { class: 'tablewrap' }, g.table)));
  const nothing = h('p', { class: 'muted', role: 'status', hidden: true }, none);
  const field = h('input', { class: 'field', type: 'search', 'aria-label': label, placeholder: hint, autocomplete: 'off', spellcheck: 'false', on: { input: () => {
    const q = plain(field.value);
    for (const f of all) { const rows = [...f.querySelectorAll('tbody tr')]; for (const r of rows) r.hidden = !r.dataset.find.includes(q); f.hidden = rows.every(r => r.hidden); }
    nothing.hidden = all.some(f => !f.hidden);
  } } });
  return [h('div', { class: 'ask-field' }, icon('search'), field), nothing, all];
}

/** Brings to view what the address names, and says which one it is. */
export function reach(el) {
  if (!el) return;
  el.classList.add('reached');
  requestAnimationFrame(() => { el.scrollIntoView({ block: 'center' }); el.querySelector('a, button, summary')?.focus({ preventScroll: true }); });
}
