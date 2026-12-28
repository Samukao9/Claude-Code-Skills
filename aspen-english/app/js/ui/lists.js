// The lists of the course: what no rule solves alone, in groups that share a reason.
import { h, icon, button } from './dom.js';
import { mixed, hearRow } from './parts.js';
import { page, part, later, reach, families, unitLink } from './page.js';
import { finder } from './finder.js';
import { formed, lit } from './root.js';
import { place, PLACES } from './places.js';
import { openChat } from './side.js';
import { diffMarks } from '../core/check.js';
import { listDrill } from '../core/drills.js';
import { plain, slug } from '../core/find.js';
import { bare, unclued, unmarked } from '../core/markup.js';
import { loadList } from '../data.js';

const LISTS = ['#guia/listas', 'Listas'];
/** The picture of the preposition that names a group: "up, para cima". */
const picture = name => { const [word] = unmarked(name).split(/[ ,]/); return PLACES.includes(word) && place(word); };
/** A sentence written the wrong way, with the wrong words underlined. */
const wrongWay = (wrong, right) => h('span', { class: 'en', lang: 'en' }, diffMarks(wrong, right).flatMap(([text, off], i) => [i > 0 && ' ', off ? h('u', {}, text) : text]));
const isFirm = (mem, key, item) => mem[`list:${key}:${item}`]?.s >= 3;

export function listsPart(app, actions, [key, item]) {
  const about = app.index.lists.find(l => l.key === key);
  if (about) return listPage(app, actions, about, item);
  const { mem } = app.store.get(), firm = l => Object.keys(mem).filter(k => k.startsWith(`list:${l.key}:`) && mem[k].s >= 3).length;
  return page({ title: 'Listas', lead: 'O que nenhuma regra resolve sozinha, em grupos com o mesmo porquê.', back: ['#guia', 'Guia'], seed: 101 },
    finder({ kinds: ['lists', 'group', 'list'], label: 'Buscar em todas as listas', hint: 'Por exemplo: depend, dentes', tries: ['pretender', 'afraid', 'fazer', 'although', 'dentes'] }),
    [...new Set(app.index.lists.map(l => l.shelf))].map(shelf => part(shelf, h('ul', { class: 'catalog' }, app.index.lists.filter(l => l.shelf === shelf).map(l => h('li', {}, h('a', { href: `#guia/listas/${l.key}` }, h('strong', {}, mixed(l.name)), h('span', { class: 'muted' }, mixed(l.lead)), h('span', { class: 'n' }, `${l.count} itens`, firm(l) > 0 && `, ${firm(l)} ${firm(l) === 1 ? 'firme' : 'firmes'}`))))))));
}

function listPage(app, actions, { key, name, lead }, item) {
  return page({ title: name, lead, back: LISTS, seed: key.length + 101 }, later(() => loadList(key), list => {
    const { mem } = app.store.get(), all = list.groups.flatMap(g => g.items), firm = all.filter(x => isFirm(mem, key, bare(x.en))).length;
    const lessons = part('Nas aulas', h('ul', { class: 'units ways' }, list.units.map(id => unitLink(app, id))));
    const drill = (title, groups) => actions.practise(title, round => listDrill(list, groups, app.store.get().mem, round));
    const row = x => h('tr', { id: `item-${slug(bare(x.en))}`, data: { find: plain([x.en, x.pt, x.ex, x.tr, ...(x.not ?? [])].join(' ')) } }, h('th', { scope: 'row' }, hearRow(bare(unclued(x.ex ?? x.en)))),
      h('td', {}, h('span', { class: 'en listed', lang: 'en' }, lit(x.en)), h('span', { class: 'pt' }, mixed(x.pt)), isFirm(mem, key, bare(x.en)) && h('span', { class: 'tag solid small' }, icon('check'), 'firme')),
      h('td', {}, x.ex && [formed(unclued(x.ex)), h('p', { class: 'muted small' }, x.tr)], x.not?.map(s => h('p', { class: 'not' }, icon('cross'), h('span', { class: 'visually-hidden' }, 'Errado: '), wrongWay(s, bare(x.ex))))));
    const groups = list.groups.map(g => ({ name: g.name, why: g.why, mark: picture(g.name), words: g.items.map(x => (x.not ? bare(x.en) : bare(x.en).split(',')[0])), apart: g.items.some(x => x.not), label: 'Treinar este grupo', drill: g.items.some(x => /\{/.test(x.ex ?? x.en)) && (() => drill(`${name}: ${g.name}`, [g])),
      table: h('table', { class: 'verbs listing' }, h('thead', {}, h('tr', {}, h('th', {}, h('span', { class: 'visually-hidden' }, 'Ouvir')), ['Item', 'Na frase'].map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, g.items.map(row))) }));
    const where = () => ({ unit: app.index.byId[list.units[0]], step: 'Grammar', activity: `Reading the reference list "${name}" in the guide. ${lead} Its groups: ${list.groups.map(g => g.name).join('; ')}.`, open: false, learner: app.learner });
    // An address names an item or a whole group.
    const at = item && `${all.some(x => slug(bare(x.en)) === item) ? 'item' : 'group'}-${item}`;
    if (at) requestAnimationFrame(() => (at.startsWith('group') ? reach(document.querySelector(`#${CSS.escape(at)} h2`), 'start') : reach(document.getElementById(at))));
    return [h('div', { class: 'row' }, button('Treinar a lista', { icon: 'again', kind: 'main', on: () => drill(name, list.groups) }), button('Perguntar', { icon: 'chat', on: () => openChat(where) }),
      h('span', { class: 'muted' }, `${all.length} itens em ${list.groups.length} grupos${firm ? `, ${firm} já ${firm === 1 ? 'firme' : 'firmes'}` : ''}.`), h('button', { type: 'button', class: 'linkish', on: { click: () => reach(lessons) } }, `Ver as ${list.units.length} unidades que ensinam isto`)),
      families(groups, { label: `Filtrar: ${unmarked(name)}`, hint: 'Filtrar em inglês ou português', none: 'Nada nesta lista com essas letras. Tente uma parte menor da palavra.', at }), lessons];
  }));
}
