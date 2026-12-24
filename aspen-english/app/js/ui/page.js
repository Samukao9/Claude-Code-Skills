// The frame of the pages outside the lesson.
import { h, icon, button } from './dom.js';
import { horizon } from './art.js';

/** Title on the snow, under the same sky as the run the learner is in. `back` is [address, name]. */
export function page({ title, lead, back, seed = 5 }, ...parts) {
  return h('div', { class: 'strip' }, horizon({ sky: document.documentElement.dataset.sky, seed }),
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

/** One choice out of a few. */
export function choice(label, options, now, onPick) {
  return h('div', { class: 'seg-ctl', role: 'group', 'aria-label': label }, options.map(([value, text, name]) => h('button', { type: 'button', 'aria-pressed': String(value === now), on: { click: e => {
    [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
    onPick(value);
  } } }, name && icon(name), text)));
}

/** Lists that open: the content is only made when someone looks. */
export function fold(title, extra, make, { open = false, id } = {}) {
  const box = h('div', {}), fill = () => { if (!box.children.length) box.append(...[make()].flat(Infinity).filter(Boolean)); };
  const d = h('details', { class: 'seg', id, on: { toggle: () => { if (d.open) fill(); } } }, h('summary', {}, h('span', {}, title), extra && h('span', { class: 'count' }, extra), icon('down')), box);
  if (open) { fill(); d.open = true; }
  return d;
}

/** Brings to view what the address names, and says which one it is. */
export function reach(el) {
  if (!el) return;
  el.classList.add('reached');
  requestAnimationFrame(() => { el.scrollIntoView({ block: 'center' }); el.querySelector('a, button, summary')?.focus({ preventScroll: true }); });
}
