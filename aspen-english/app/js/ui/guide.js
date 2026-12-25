// The guide: everything the lessons teach, to look up in any order.
import { h, icon, button, runSign } from './dom.js';
import { en, hearRow } from './parts.js';
import { page, part, later, fold, reach, choice, unitLink } from './page.js';
import { finder } from './finder.js';
import { rootView, formed, lit, helperLinks } from './root.js';
import { place, PLACES } from './places.js';
import { openBook, openChat } from './side.js';
import { tensesPart, verbsPart, soundsPart } from './lab.js';
import { listsPart } from './lists.js';
import { helpersPart } from './helpers.js';
import { probePart } from './probe.js';
import { freePart } from './free.js';
import { s, tree } from './art.js';
import { glimpse, placeAt } from './vignettes.js';
import { isOpen } from '../book.js';
import { RUNS, nameOf, numberIn, STEPS } from '../core/plan.js';
import { sectionAt, printed, chapterName } from '../core/books.js';
import { causeDrill, wordDrill } from '../core/drills.js';
import { fromItem, buildStep } from '../core/steps.js';
import { bare } from '../core/markup.js';
import { stepStatus } from '../core/session.js';
import { loadUnit, loadGuide, loadTalks, loadShelf } from '../data.js';

const PARTS = {
  gramatica: ['Gramática com o porquê', 'Quando usar cada forma, e a razão', grammarPart],
  auxiliares: ['Verbos auxiliares', 'Be, do, have, will, can e o to: o trabalho de cada um', helpersPart],
  tempos: ['Tempos verbais', 'Monte qualquer frase e veja no desenho', tensesPart],
  verbos: ['Verbos irregulares', 'Em famílias, com o motivo de cada uma', verbsPart],
  listas: ['Listas', 'Falsos amigos, frases prontas, preposições, números e outras', listsPart],
  sons: ['Sons', 'Onde fica a língua, e por que confundimos', soundsPart],
  lugares: ['Lugares e caminhos', 'In, on, at e os outros, desenhados', placesPart],
  conversas: ['Conversas', 'Todas as simulações do curso', talksPart],
  livre: ['Prática livre', 'Converse sobre o que quiser e corrija textos seus', freePart],
  palavras: ['Palavras', 'O vocabulário inteiro, para treinar', wordsPart],
  sondagem: ['Sondagem', 'O que você já usa, e por onde começar', probePart],
  livros: ['Os quatro livros', 'Onde cada seção entra na aula', booksPart],
};
const HOME = ['#guia', 'Guia'];

export function guideScreen(app, actions, [name, ...rest]) {
  return Object.hasOwn(PARTS, name ?? '') ? PARTS[name][2](app, actions, rest) : index();
}

/** A signpost where the ways part. */
function index() {
  return page({ title: 'Guia', lead: 'Para consultar quando a dúvida aparece, fora da ordem da aula.', seed: 12 }, finder(),
    h('nav', { class: 'signpost', 'aria-label': 'Partes do guia' }, h('ul', {}, Object.entries(PARTS).map(([key, [name, about]]) => h('li', {}, h('a', { class: 'plank-way', href: `#guia/${key}` }, h('span', { class: 'wood' }, glimpse(placeAt(`#guia/${key}`), { sky: document.documentElement.dataset.sky, seed: key.length }), h('span', {}, h('strong', {}, name), h('small', {}, about)))))))));
}

/* Grammar */

function grammarPart(app, actions, [id, spot]) {
  if (Object.hasOwn(app.index.byId, id ?? '')) return rootPage(app, actions, id, spot);
  return page({ title: 'Gramática com o porquê', lead: 'Cada assunto junta as unidades do A1 ao C2, da ideia mais simples ao detalhe mais fino.', back: HOME, seed: 21 },
    finder({ kinds: ['unit', 'ask', 'use'], label: 'Buscar uma dúvida de gramática', hint: 'Por exemplo: por que are', tries: ['por que', 'desde', 'would', 'ainda', 'the'] }),
    h('div', { class: 'groves' }, app.index.topics.map(t => fold([t.pt, h('small', { class: 'muted' }, t.about)], String(t.units.length), () => [h('ul', { class: 'units ways' }, t.units.map(u => unitLink(app, u))), h('div', { class: 'row' }, button('Treinar os porquês', { icon: 'again', on: () => drillCauses(app, actions, t.pt, t.units) }), h('a', { class: 'btn', href: `#guia/sondagem/${t.key}` }, icon('probe'), 'Sondar este assunto'))]))));
}

const drillCauses = (app, actions, name, ids) => actions.practise(`Porquês: ${name}`, async round => causeDrill(await Promise.all(ids.map(loadUnit)), app.store.get().mem, round));

/** Everything about one unit that is good to look up later. */
function rootPage(app, actions, id, spot) {
  const u = app.index.byId[id];
  const where = () => ({ unit: { ...u, refs: u.refs }, step: 'Grammar', activity: `Reading in the guide why "${u.title}" works the way it does.`, open: false, learner: app.learner });
  return page({ title: u.title, lead: `${u.pt[0].toUpperCase()}${u.pt.slice(1)}. ${nameOf(u)}, nível ${u.level}.`, back: ['#guia/gramatica', 'Gramática'], seed: u.n + 3 },
    h('div', { class: 'row' }, button('Estudar esta unidade', { icon: 'lesson', kind: 'main', on: () => actions.study(id) }), button('Treinar os porquês', { icon: 'again', on: () => drillCauses(app, actions, u.title, [id]) }), button('Perguntar', { icon: 'chat', on: () => openChat(where) })),
    later(() => loadUnit(id), unit => {
      const topic = app.index.topics.find(t => t.units.includes(id)), why = unit.why && rootView(unit.why, { links: helperLinks(app.index.helpers, id) });
      const shelf = (unit.covers ?? []).map(c => h('li', {}, h('span', {}, c.pt), h('span', { class: 'row' }, c.at.map(at => sectionAt(app.books, at)).filter(Boolean).map(x => h('button', { type: 'button', class: 'linkish', on: { click: () => openBook(app.books, x.book, x.page, x.y) } }, x.name)))));
      if (why && spot) requestAnimationFrame(() => {
        const [, k, i] = /^([pu])(\d+)$/.exec(spot) ?? [], el = k && why.querySelectorAll(k === 'p' ? '.ask' : '.branches > li')[i];
        if (k === 'p' && el) el.open = true;
        reach(el);
      });
      return [why,
        unit.form.length > 1 && part('A forma', h('div', { class: 'tablewrap' }, h('table', { class: 'forms' }, h('thead', {}, h('tr', {}, unit.form[0].map(c => h('th', { scope: 'col' }, c)))), h('tbody', {}, unit.form.slice(1).map(r => h('tr', {}, r.map(c => h('td', { lang: 'en' }, lit(c))))))))),
        unit.watch.length > 0 && part('Tropeços comuns', h('ul', { class: 'errs' }, unit.watch.map(x => h('li', {}, h('p', {}, en(x.wrong, 'del')), h('p', {}, en(x.right[0], 'strong')), h('p', { class: 'muted' }, x.why))))),
        unit.usuk && part('Americano e britânico', en(unit.usuk, 'p')),
        shelf.length > 0 && part('Nos livros', h('ul', { class: 'shelf-rows' }, shelf)),
        topic && part(`Do mesmo assunto: ${topic.pt.toLowerCase()}`, h('ul', { class: 'units ways' }, topic.units.filter(x => x !== id).map(x => unitLink(app, x)))),
      ];
    }));
}

/* Places */

const MOVES = new Set(['into', 'out of', 'onto', 'off', 'through', 'across', 'along', 'around', 'past', 'to', 'from', 'toward', 'up', 'down']);
function placesPart(app, actions, [name]) {
  const card = p => h('li', { class: 'place-card', id: `lugar-${p.w.replaceAll(' ', '-')}` }, place(p.w), h('div', {}, h('h3', { class: 'en', lang: 'en' }, p.w), h('p', { class: 'muted small' }, p.pt)), h('div', { class: 'ex' }, hearRow(bare(p.ex)), h('div', {}, formed(p.ex), h('p', { class: 'muted small' }, p.tr))));
  return page({ title: 'Lugares e caminhos', lead: 'A bola dourada é aquilo de que a frase fala.', back: HOME, seed: 31 },
    h('p', {}, 'O português resolve quase tudo com "em". O inglês pergunta que imagem está na cabeça de quem fala: um espaço que envolve (in), uma superfície que encosta (on) ou só um ponto no mapa (at). ', h('a', { href: '#guia/gramatica/g099' }, 'Ver o porquê completo'), '.'),
    later(loadGuide, ({ places }) => {
      const all = places.filter(p => PLACES.includes(p.w)), of = keep => h('ul', { class: 'place-cards' }, all.filter(p => MOVES.has(p.w) === keep).map(card));
      if (name) requestAnimationFrame(() => reach(document.getElementById(`lugar-${name.replaceAll(' ', '-')}`)));
      return [part('Onde está', of(false)), part('Para onde vai', of(true))];
    }));
}

/* Conversations and words, one stretch of the runs at a time */

const byRun = (app, make) => Object.entries(RUNS).map(([run, r]) => {
  const mine = app.index.segments.filter(x => x.run === run);
  return mine.length > 0 && h('section', { class: 'part', data: { run } }, h('h2', { class: 'line' }, runSign(run), `${r.name}, ${r.level}`), h('div', { class: 'groves' }, mine.map(make)));
});

function talksPart(app, actions, [id]) {
  /** The scene that was chosen comes first. Another block brings the conversation of the lesson, with the learner in it. */
  const begin = u => { let n = 0; return actions.practise('Conversa', async () => { const all = buildStep(await loadUnit(u), 'speaking', { sounds: {}, books: {}, mine: {}, units: {}, review: [], errors: [] }).reverse(); return [all[n++ % all.length]]; }); };
  return page({ title: 'Conversas', lead: 'Escolha uma cena. Você fala do seu jeito, e a outra pessoa sempre traz um imprevisto.', back: HOME, seed: 41 },
    h('p', {}, 'Quer falar de outra coisa? ', h('a', { href: '#guia/livre' }, 'Na prática livre você escolhe o assunto'), '.'),
    later(loadTalks, talks => {
      const of = Object.fromEntries(talks.map(t => [t.u, t])), row = u => { const t = of[u]; return h('li', { id: `cena-${u}` }, h('p', { class: 'en', lang: 'en' }, h('span', { class: 'who' }, 'You: '), `${t.you}.`), h('p', { class: 'en', lang: 'en' }, h('span', { class: 'who' }, 'With: '), `${t.they}.`), en(t.goal, 'p', 'goal'), h('div', { class: 'row' }, button('Conversar', { icon: 'talk', on: () => begin(u) }), h('a', { class: 'linkish', href: `#guia/gramatica/${u}` }, en(app.index.byId[u].title)))); };
      if (id) requestAnimationFrame(() => reach(document.getElementById(`cena-${id}`)));
      return byRun(app, x => fold([x.pt, en(x.en)], String(x.units.length), () => h('ul', { class: 'errs' }, x.units.map(row)), { open: x.units.includes(id) }));
    }));
}

function wordsPart(app, actions) {
  const { mem } = app.store.get();
  const strength = (u, w) => mem[`${u.id}:w:${w.w}`]?.s;
  const list = async x => {
    const units = await Promise.all(x.units.map(loadUnit));
    return [h('ul', { class: 'units words-of' }, units.flatMap(u => u.words.map(w => { const s = strength(u, w); return h('li', {}, en(w.w, 'b'), h('span', {}, w.pt), h('span', { class: 'state small' }, s === undefined ? '' : s >= 3 ? [icon('check'), 'firme'] : 'em treino')); })))];
  };
  const drill = (name, ids) => actions.practise(`Palavras: ${name}`, async round => wordDrill(await Promise.all(ids.map(loadUnit)), app.store.get().mem, round));
  return page({ title: 'Palavras', lead: 'O treino pede primeiro o que está fraco ou ainda não apareceu.', back: HOME, seed: 51 },
    finder({ kinds: ['word', 'verb'], label: 'Buscar uma palavra', hint: 'Em inglês ou em português', tries: ['neve', 'caro', 'get', 'medo', 'shift'] }),
    byRun(app, x => fold([x.pt, en(x.en)], '', () => [h('div', { class: 'row' }, button('Treinar estas palavras', { icon: 'again', kind: 'main', on: () => drill(x.pt, x.units) })), later(() => list(x), y => y)])));
}

/* The four books: every section, and where the course teaches it */

let shelfBook = 'ess';
function booksPart(app, actions, [key]) {
  if (Object.hasOwn(app.books, key ?? '')) shelfBook = key;
  const box = h('div', { class: 'part' });
  const draw = shelf => {
    const k = shelfBook, b = app.books[k], topics = Object.fromEntries(shelf.filter(x => x.at.startsWith(`${k} `)).map(x => [x.at.slice(k.length + 1), x]));
    const mine = app.index.units.filter(u => u.refs.some(r => r.book === k)), exercises = b.ex?.length ?? Object.values(b.units).reduce((n, u) => n + u.ex.length, 0);
    const link = (at, page, y, name) => h('button', { type: 'button', class: 'linkish', on: { click: () => openBook(app.books, k, page, y) } }, name);
    const facts = [b.chapters ? `${b.chapters} capítulos e o apêndice` : `${Object.keys(b.units).length} unidades`, b.charts ? `${b.charts.length} quadros` : `${Object.values(b.units).reduce((n, u) => n + u.s.length, 0)} seções de explicação`, `${exercises} exercícios`, b.extra?.length && `${b.extra.length} exercícios adicionais`, b.appendix?.length && `${b.appendix.length} apêndices`].filter(Boolean);
    const rows = b.charts
      ? Object.entries(Object.groupBy(b.charts, c => c[0].split('-')[0])).map(([c, charts]) => fold(chapterName(b, /^\d+$/.test(c) ? +c : 99) + (/^\d+$/.test(c) ? '' : `, unidade ${c}`), `${charts.length} quadros`, () => h('ul', { class: 'shelf-rows' }, charts.map(([id, p, y]) => { const t = topics[id]; return h('li', {}, link(id, p, y, `Quadro ${id}`), t && h('a', { href: `#guia/gramatica/${t.u}` }, t.t)); }))))
      : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(i => Object.entries(b.units).slice(i * 10, i * 10 + 10)).filter(x => x.length).map(list => fold(`Unidades ${list[0][0]} a ${list.at(-1)[0]}`, '', () => h('ul', { class: 'shelf-rows' }, list.flatMap(([n, u]) => {
        const owner = mine.find(x => x.refs.some(r => r.book === k && r.unit === +n));
        return u.s.map((y, i) => { const id = `${n}${String.fromCharCode(65 + i)}`, t = topics[id]; return h('li', {}, link(id, u.p[0], y, id), h('a', { href: `#guia/gramatica/${t?.u ?? owner?.id}` }, t ? t.t : en(owner?.title ?? ''))); });
      }))));
    const extras = [...(b.appendix ?? []).map(a => [a.name, a.pages[0], a.after[0]]), ...(b.extra ?? []).map(e => [`Exercício adicional ${e.n}`, e.crop[0][0], e.after])];
    box.replaceChildren(h('p', {}, h('strong', {}, b.name), `, de ${b.by}. ${facts.join(', ')}. `, h('span', { class: 'muted' }, isOpen(k) ? 'Aberto neste aparelho: toque em uma seção para ver a página.' : 'Toque em uma seção e abra o seu PDF para ver a página.')),
      h('div', { class: 'groves' }, rows, b.study && fold('Guia de estudo', `${b.study.length} assuntos`, () => h('ul', { class: 'shelf-rows' }, b.study.map(x => h('li', {}, link('', x.page, x.y, x.name), h('span', {}, x.of.map((key, i) => [i > 0 && ', ', h('a', { href: `#guia/sondagem/${key}` }, `Sondagem: ${app.index.topics.find(t => t.key === key).pt}`)])))))), extras.length > 0 && fold('Apêndices e exercícios adicionais', String(extras.length), () => h('ul', { class: 'shelf-rows' }, extras.map(([name, p, after]) => h('li', {}, link('', p, 0, name), h('span', { class: 'muted small' }, `página ${printed(b, p)}, depois da unidade ${after}`)))))));
  };
  return page({ title: 'Os quatro livros', lead: 'O que cada seção ensina e em qual unidade do curso ela entra.', back: HOME, seed: 61 },
    later(loadShelf, shelf => { draw(shelf); return [choice('Livro', Object.entries(app.books).map(([k, b]) => [k, b.short]), shelfBook, k => { shelfBook = k; draw(shelf); }), box]; }));
}
