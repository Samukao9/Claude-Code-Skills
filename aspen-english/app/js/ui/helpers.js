// Be, do, have, to and the modals: what each one does, why the sentence needs it, and a bench to try them on.
import { h, icon, button, slideTo } from './dom.js';
import { en, hearRow, noVoice, silent } from './parts.js';
import { page, part, later, reach, unitLink } from './page.js';
import { rootView, formed, lit } from './root.js';
import { lift } from './lift.js';
import { benchDrill } from '../core/helpers.js';
import { helperDrill } from '../core/drills.js';
import { bare } from '../core/markup.js';
import { loadHelpers, isWord } from '../data.js';

/** Lists of the course that go on from the page of a word. */
const MORE = { to: ['ing-ou-to', 'preposicoes'], have: ['estado'], be: ['estado'] };

export function helpersPart(app, actions, [key, spot]) {
  const known = app.index.helpers.some(x => x.key === key);
  return known ? wordPage(app, actions, key, spot) : doorPage(app, actions, /^[pu]\d+$/.test(key ?? '') ? key : spot);
}

/** Opens and shows the doubt or the use that the address names. */
function goTo(root, spot) {
  const [, k, i] = /^([pu])(\d+)$/.exec(spot ?? '') ?? [], el = k && root.querySelectorAll(k === 'p' ? '.ask' : '.branches > li')[i];
  if (!el) return;
  if (k === 'p') el.open = true;
  requestAnimationFrame(() => reach(el));
}
const onBench = (app, actions, name, key) => button('Treinar na bancada', { icon: 'again', kind: key ? '' : 'main', on: () => actions.practise(name, round => benchDrill(app.store.get().mem, round, 8, key)) });
const onPages = (app, actions, label, name, words, kind) => button(label, { icon: 'again', kind, on: () => actions.practise(name, round => helperDrill(words, app.store.get().mem, round)) });

/** The forms that the name of the word does not show. */
const others = w => w.forms.filter(f => !w.name.split(', ').includes(f)).join(', ');

/** The way in: the bench, the words, and why English needs them. */
function doorPage(app, actions, spot) {
  const bench = lift(), { title, about } = app.index.door;
  const try_ = key => { bench.ride(key); slideTo(bench, 'start'); bench.querySelector('.chair[aria-checked="true"]').focus({ preventScroll: true }); };
  return page({ title, lead: about, back: ['#guia', 'Guia'], sky: false }, bench,
    later(loadHelpers, ({ door, words }) => {
      const why = rootView(door.why, { native: true });
      goTo(why, spot);
      return [
        h('div', { class: 'row' }, onBench(app, actions, 'Auxiliares: a bancada'), onPages(app, actions, 'Treinar todas as palavras', 'Auxiliares: todas', words)),
        part('Uma página para cada palavra', h('ul', { class: 'helper-words' }, words.map(w => h('li', {}, h('a', { href: `#guia/auxiliares/${w.key}` }, en(w.name, 'b'), h('span', {}, others(w) && h('span', { class: 'en muted', lang: 'en' }, others(w)), h('span', {}, w.job)), icon('next')))))),
        part('Por que o inglês precisa deles', why),
        part('Os quatro pares', h('p', { class: 'measure' }, 'O segundo de cada par nasceu como passado do primeiro. O passado, em inglês, também serve para dar um passo atrás: longe de agora, longe da realidade ou longe de quem ouve.'),
          h('ul', { class: 'pairs' }, door.pairs.map(p => h('li', {}, h('div', { class: 'pair-ex' }, p.ex.map((x, i) => h('div', { class: i ? 'far-one' : 'near-one' }, en(i ? p.b : p.a, 'b'), h('div', { class: 'ex' }, hearRow(bare(x)), formed(x))))), h('p', {}, p.why))))),
        part('A mesma ideia nas duas línguas', h('p', { class: 'measure' }, 'O português guarda no fim do verbo o que o inglês põe na frente dele. Toque em uma linha para ver a frase na bancada.'),
          h('ul', { class: 'bridge' }, door.bridge.map(x => h('li', {}, h('button', { type: 'button', on: { click: () => try_(x.key) } }, h('span', { class: 'pt' }, lit(x.pt)), h('span', { class: 'en', lang: 'en' }, lit(x.en))))))),
      ];
    }));
}

/** A cell is in English when every word of it is, and then it is read and set as English. */
const inEnglish = text => bare(text).split(/[\s/]+/).filter(w => /[a-z]/i.test(w)).every(w => isWord(w) && w !== 'com');
const cell = text => (inEnglish(text) ? h('td', { lang: 'en' }, lit(text)) : h('td', { class: 'pt' }, lit(text)));

/** One word: what it does, when, why, how it changes and how it sounds. */
function wordPage(app, actions, key, spot) {
  const bench = lift({ page: key }), all = app.index.helpers, n = all.findIndex(x => x.key === key), { name, job, forms, pt } = all[n];
  const step = (x, i, cls) => x && h('a', { class: `btn ${cls}`, href: `#guia/auxiliares/${x.key}` }, i < 0 && icon('back'), en(x.name), i > 0 && icon('next'));
  return page({ title: en(name), lead: job, back: ['#guia/auxiliares', app.index.door.title], sky: false }, h('div', { class: 'helper-who' }, h('p', { class: 'en forms-of', lang: 'en' }, forms.map(f => h('span', {}, f))), h('p', { class: 'muted' }, `Em português: ${pt}.`)), bench, later(loadHelpers, ({ words }) => {
    const w = words[n], why = rootView(w.why), lists = (MORE[key] ?? []).map(k => app.index.lists.find(l => l.key === k)).filter(Boolean);
    goTo(why, spot);
    return [
      h('div', { class: 'row' }, onPages(app, actions, 'Treinar esta palavra', `Auxiliares: ${name}`, [w], 'main'), onBench(app, actions, `Bancada: ${name}`, key)),
      part('Quando usar, e por quê', why),
      part('As formas', h('div', { class: 'tablewrap' }, h('table', { class: 'forms' }, h('thead', {}, h('tr', {}, w.form[0].map(c => h('th', { scope: 'col' }, c)))), h('tbody', {}, w.form.slice(1).map(r => h('tr', {}, r.map(cell))))))),
      part('Como soa na fala', noVoice() && silent('Leia o som escrito e tente em voz alta.'), h('ul', { class: 'weak' }, w.weak.map(x => h('li', {}, h('div', { class: 'ex' }, hearRow(bare(x.ex)), h('div', {}, h('p', {}, en(x.w, 'b'), ' ', h('span', { class: 'ipa' }, `/${x.ipa}/`)), formed(x.ex), h('p', { class: 'muted small' }, `${x.when[0].toUpperCase()}${x.when.slice(1)}.`))))))),
      part('Tropeços comuns', h('ul', { class: 'errs' }, w.watch.map(x => h('li', {}, h('p', {}, en(x.wrong, 'del')), h('p', {}, en(x.right[0], 'strong')), h('p', { class: 'muted' }, x.why))))),
      w.usuk && part('Americano e britânico', h('p', { class: 'measure' }, w.usuk)),
      lists.length > 0 && part('Listas que continuam o assunto', h('div', { class: 'row' }, lists.map(l => h('a', { class: 'btn', href: `#guia/listas/${l.key}` }, icon('list'), l.name)))),
      part('Nas unidades', h('ul', { class: 'units ways' }, w.units.map(id => unitLink(app, id)))),
      h('nav', { class: 'row helper-steps', 'aria-label': 'Outras palavras' }, step(all[n - 1], -1, ''), step(all[n + 1], 1, 'on')),
    ];
  }));
}
