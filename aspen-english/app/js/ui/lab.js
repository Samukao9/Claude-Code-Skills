// Three workbenches of the guide: tenses, irregular verbs and sounds.
import { h, icon, button } from './dom.js';
import { en, hear, noVoice } from './parts.js';
import { page, part, later, reach, choice, fold } from './page.js';
import { timeline } from './timeline.js';
import { s } from './art.js';
import { conjugate, contracted, TENSES } from '../core/tenses.js';
import { VOWELS, GLIDES, ZONES, CONSONANTS } from '../core/ipa.js';
import { verbDrill, tenseDrill, soundDrill } from '../core/drills.js';
import { plain } from '../core/find.js';
import { loadGuide, ipaOf, isWord } from '../data.js';

const HOME = ['#guia', 'Guia'];
const irregularOf = groups => Object.fromEntries(groups.flatMap(g => g.verbs.map(v => [v.b, [v.p, v.pp]])));
const play = (text, label = '') => !noVoice() && Object.assign(hear(text, { label, kind: 'quiet' }), { ariaLabel: `Ouvir: ${text}` });

/* Tenses */

/** What is on the bench. It stays there while the learner looks at other pages. */
const bench = { subject: 'She', verb: 'work', form: '+', tense: 'present-perfect' };
const ROWS = [['past', 'Passado'], ['present', 'Presente'], ['future', 'Futuro']];
const COLS = [['simple', 'Simples', 'o fato inteiro'], ['continuous', 'Contínuo', 'a ação aberta: be + -ing'], ['perfect', 'Perfeito', 'o resultado: have + particípio'], ['both', 'Perfeito contínuo', 'a duração: have been + -ing']];

/** A sentence with each piece in its color: helper, not, verb and its ending. */
const sentence = pieces => h('span', { class: 'said en', lang: 'en' }, pieces.map((p, i) => [i > 0 && p.k !== 'end' ? ' ' : '', p.end ? h('span', { class: `p-${p.k}` }, p.text.slice(0, -p.end), h('b', {}, p.text.slice(-p.end))) : h('span', { class: `p-${p.k}` }, p.text)]));
const spokenOf = pieces => pieces.map(p => p.text).join(' ').replace(/ \?$/, '?');

export function tensesPart(app, actions, [key]) {
  if (TENSES[key]) bench.tense = key;
  return page({ title: 'Tempos verbais', lead: 'Troque a pessoa, o verbo e a forma. As peças de cada tempo mudam na sua frente.', back: HOME, seed: 71 }, later(loadGuide, guide => bench3(app, actions, guide)));
}

function bench3(app, actions, { verbs, tenses }) {
  const irregular = irregularOf(verbs), grid = h('div', { class: 'tenses' }), detail = h('section', { class: 'part tense-detail', 'aria-live': 'polite' });
  const make = tense => conjugate({ ...bench, tense, irregular });
  const cell = tense => h('button', { type: 'button', class: 'tense', 'aria-pressed': String(tense === bench.tense), data: { tense }, on: { click: () => { pick(tense); detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } }, h('span', { class: 'small' }, tenses[tense].pt), sentence(make(tense)));
  function pick(tense) {
    bench.tense = tense;
    try { history.replaceState(null, '', `#guia/tempos/${tense}`); } catch { /* the address stays */ }
    draw();
  }
  function draw() {
    const find = (time, look) => Object.keys(TENSES).find(k => TENSES[k].time === time && TENSES[k].look === look);
    grid.replaceChildren(h('div', { class: 'corner' }), ...COLS.map(([, name, about]) => h('div', { class: 'col-name' }, h('strong', {}, name), h('small', {}, about))),
      ...ROWS.flatMap(([time, name]) => [h('div', { class: 'row-name' }, h('strong', {}, name)), ...COLS.map(([look]) => cell(find(time, look)))]),
      h('div', { class: 'row-name' }, h('strong', {}, 'Fora da grade')), ...Object.keys(TENSES).filter(k => TENSES[k].time === 'other').map(cell));
    const t = tenses[bench.tense], pieces = make(bench.tense), short = contracted(pieces);
    detail.replaceChildren(...[h('h2', {}, t.pt[0].toUpperCase() + t.pt.slice(1), ' ', TENSES[bench.tense].en !== t.pt && h('span', { class: 'en muted', lang: 'en' }, TENSES[bench.tense].en)),
      h('div', { class: 'ex big' }, play(short ?? spokenOf(pieces)), h('div', {}, h('p', { class: 'stem' }, sentence(pieces)), short && h('p', {}, h('span', { class: 'muted' }, 'Na fala: '), en(short)))),
      h('p', { class: 'when' }, `Uso quando ${t.when}.`), h('p', { class: 'measure' }, t.why), timeline(t.draw),
      h('ul', { class: 'ex-list' }, t.ex.map(x => h('li', { class: 'ex' }, play(x.en), h('div', {}, en(x.en, 'p', 'formed'), h('p', { class: 'muted small' }, x.pt))))),
      h('div', { class: 'row' }, button('Treinar este tempo', { icon: 'again', kind: 'main', on: () => drill([bench.tense], t.pt) }), ...t.units.map(u => h('a', { class: 'btn', href: `#guia/gramatica/${u}` }, icon('root'), en(app.index.byId[u].title))))].filter(Boolean));
  }
  const drill = (keys, name) => actions.practise(`Tempos: ${name}`, round => tenseDrill(keys, tenses, irregular, round));
  const say = h('span', { class: 'small', role: 'alert' });
  const verb = h('input', { class: 'field', type: 'text', list: 'verbos', autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Verbo na forma base', on: { change: () => {
    const v = verb.value.trim().toLowerCase().replace(/^to /, '');
    const ok = /^[a-z]+$/.test(v) && isWord(v), changed = verbs.flatMap(g => g.verbs).find(x => x.b !== v && [...x.p.split('/'), ...x.pp.split('/')].includes(v));
    say.textContent = !ok ? 'Escreva um verbo em inglês, uma palavra só, como go.' : changed ? `Esta é uma forma de ${changed.b}. Usei ${changed.b}.` : '';
    if (ok) bench.verb = changed ? changed.b : v;
    verb.value = bench.verb;
    draw();
  } } });
  verb.value = bench.verb;
  draw();
  const COMMON = ['work', 'study', 'live', 'play', 'help', 'open', 'stop', 'wait', 'try', 'watch'];
  return [h('div', { class: 'bench' }, choice('Pessoa', ['I', 'You', 'He', 'She', 'It', 'We', 'They'].map(x => [x, en(x)]), bench.subject, x => { bench.subject = x; draw(); }),
    h('label', { class: 'verb-field' }, h('span', {}, 'Verbo'), verb, h('datalist', { id: 'verbos' }, [...COMMON, ...Object.keys(irregular)].sort().map(v => h('option', { value: v })))),
    choice('Forma da frase', [['+', 'Afirmativa'], ['-', 'Negativa'], ['?', 'Pergunta']], bench.form, x => { bench.form = x; draw(); }), say),
  h('ul', { class: 'piece-names', 'aria-label': 'O que cada cor mostra' }, h('li', {}, h('span', { class: 'p-aux' }, 'ajudante'), ' carrega o tempo'), h('li', {}, h('span', { class: 'p-verb' }, 'verbo'), ' carrega o sentido'), h('li', {}, h('span', { class: 'p-verb' }, h('b', {}, '-ing, -ed, -s')), ' a terminação'), h('li', {}, h('span', { class: 'p-not' }, 'not'), ' nega')),
  grid, detail, h('div', { class: 'row' }, button('Treinar os dezesseis misturados', { icon: 'again', on: () => drill(Object.keys(TENSES), 'todos') }))];
}

/* Irregular verbs */

export function verbsPart(app, actions, [verb]) {
  return page({ title: 'Verbos irregulares', lead: 'Cada família mudou pelo mesmo motivo. Quem entende o motivo decora uma vez só.', back: HOME, seed: 81 }, later(loadGuide, ({ verbs }) => {
    const { mem } = app.store.get(), total = verbs.reduce((n, g) => n + g.verbs.length, 0), firm = verbs.flatMap(g => g.verbs).filter(v => mem[`verb:${v.b}`]?.s >= 3).length;
    const drill = (name, groups) => actions.practise(name, round => verbDrill(groups, app.store.get().mem, round));
    const form = text => h('td', { lang: 'en' }, text.split('/').map(w => h('span', { class: 'form-of' }, en(w), h('span', { class: 'ipa small' }, ipaOf(w) && `/${ipaOf(w)}/`))));
    const row = v => h('tr', { id: `verbo-${v.b}`, data: { find: plain(`${v.b} ${v.p} ${v.pp} ${v.pt}`) } }, h('th', { scope: 'row' }, play(`${v.b}, ${v.p.replace('/', ', ')}, ${v.pp.split('/')[0]}`)), form(v.b), form(v.p), form(v.pp), h('td', { class: 'pt' }, v.pt, mem[`verb:${v.b}`]?.s >= 3 && h('span', { class: 'tag solid small' }, icon('check'), 'firme')));
    const families = verbs.map(g => h('section', { class: 'family' }, h('div', { class: 'family-head' }, h('h2', {}, g.name), h('p', {}, g.why), h('div', { class: 'row' }, button('Treinar esta família', { icon: 'again', on: () => drill(`Verbos: ${g.name}`, [g]) }))),
      h('div', { class: 'tablewrap' }, h('table', { class: 'verbs' }, h('thead', {}, h('tr', {}, h('th', {}, h('span', { class: 'visually-hidden' }, 'Ouvir')), ['Base', 'Passado', 'Particípio', 'Em português'].map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, g.verbs.map(row))))));
    const none = h('p', { class: 'muted', hidden: true }, 'Nenhum verbo irregular com essas letras. Se ele existe em inglês, é regular: passado e particípio em -ed.');
    const filter = h('input', { class: 'field', type: 'search', 'aria-label': 'Filtrar verbos', placeholder: 'Filtrar: bring, trouxe, trazer', autocomplete: 'off', spellcheck: 'false', on: { input: () => {
      const q = plain(filter.value);
      for (const f of families) { const rows = [...f.querySelectorAll('tbody tr')]; rows.forEach(r => { r.hidden = !r.dataset.find.includes(q); }); f.hidden = rows.every(r => r.hidden); }
      none.hidden = families.some(f => !f.hidden);
    } } });
    if (verb) requestAnimationFrame(() => reach(document.getElementById(`verbo-${verb}`)));
    return [h('div', { class: 'row' }, button('Treinar todas', { icon: 'again', kind: 'main', on: () => drill('Verbos irregulares', verbs) }), h('span', { class: 'muted' }, `${total} verbos em ${verbs.length} famílias${firm ? `, ${firm} já firmes` : ''}.`)), h('div', { class: 'ask-field' }, icon('search'), filter), none, families];
  }));
}

/* Sounds */

export function soundsPart(app, actions, [id]) {
  const list = Object.values(app.sounds), told = h('div', { class: 'sound-told', 'aria-live': 'polite' });
  const tell = (sound, b) => {
    const [symbol, word] = sound, how = sound.at(-1);
    for (const x of document.querySelectorAll('.sound-btn')) x.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-pressed', 'true');
    const near = list.filter(x => x.ipa.split(' ').includes(symbol));
    told.replaceChildren(...[h('p', { class: 'big' }, h('span', { class: 'ipa' }, `/${symbol}/`), ' ', en(word, 'b'), ' ', h('span', { class: 'ipa' }, `/${ipaOf(word)}/`)), h('p', {}, how), h('div', { class: 'row' }, !noVoice() && hear(word, { label: `Ouvir ${word}` }), near.map(x => h('a', { class: 'btn', href: `#guia/sons/${x.id}` }, x.name)))].filter(Boolean));
  };
  const touch = (v, style, ...kids) => { const b = h('button', { type: 'button', class: 'sound-btn', style, 'aria-pressed': 'false', on: { click: () => { tell(v, b); if (!noVoice()) told.querySelector('.btn')?.click(); } } }, h('span', { class: 'ipa' }, v[0]), h('span', { class: 'en small', lang: 'en' }, v[1]), kids); return b; };
  const pc = x => `${(x * 100).toFixed(1)}%`;
  const chart = h('div', { class: 'vowels' }, s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, s('path', { class: 'mouth', d: 'M0 0H100V100H34Z' })),
    ZONES.map(([name, x, y, rx, ry, lx, ly]) => [h('span', { class: 'zone', 'aria-hidden': 'true', style: `left:${pc(x - rx)};top:${pc(y - ry)};width:${pc(rx * 2)};height:${pc(ry * 2)}` }), h('b', { class: 'zone-name', 'aria-hidden': 'true', style: `left:${pc(lx)};top:${pc(ly)}` }, name)]),
    VOWELS.map(v => touch(v, `left:${pc(v[2])};top:${pc(v[3])}`)));
  const pairs = (name, some) => actions.practise(name, round => soundDrill(some, round));
  tell(VOWELS[1], chart.querySelectorAll('.sound-btn')[1]);
  const card = x => fold([h('span', { class: 'ipa' }, x.ipa.split(' ').map(i => `/${i}/`).join(' ')), ` ${x.name}`], '', () => [h('p', {}, x.mouth), h('p', {}, h('strong', {}, 'O tropeço comum: '), x.trap), h('ul', { class: 'soundwords' }, x.words.map(w => h('li', {}, hear(w, { label: w }), h('span', { class: 'ipa' }, ipaOf(w) && `/${ipaOf(w)}/`)))), h('p', { class: 'ex' }, play(x.line), en(x.line)), x.pairs && h('div', { class: 'row' }, button('Qual das duas você ouviu?', { icon: 'ear', on: () => pairs(x.name, [x]) }))], { open: x.id === id, id: `som-${x.id}` });
  if (id) setTimeout(() => reach(document.getElementById(`som-${id}`)), 60);
  return page({ title: 'Sons', lead: 'O português tem sete vogais. O inglês americano usa treze no mesmo espaço da boca.', back: HOME, seed: 91 },
    part('Vogais', h('p', { class: 'measure' }, 'O desenho é a sua boca vista de lado: à esquerda, os dentes; em cima, a boca quase fechada. As manchas são as vogais do português. Quando duas vogais do inglês caem na mesma mancha, o ouvido brasileiro junta as duas, e é por isso que ship e sheep parecem iguais. Toque em uma para ouvir.'), h('div', { class: 'vowel-bench' }, chart, told),
      h('div', { class: 'row' }, h('span', { class: 'muted' }, 'As que deslizam:'), GLIDES.map(v => touch(v, '')))),
    part('Consoantes', h('p', { class: 'measure' }, 'Agrupadas pelo lugar onde o ar encontra barreira, dos lábios até a garganta.'), h('div', { class: 'mouth-row' }, CONSONANTS.map(c => h('div', {}, h('h3', {}, c.at), h('div', { class: 'row' }, c.items.map(v => touch(v, ''))))))),
    part('Os sons que mais atrapalham brasileiros', h('div', { class: 'row' }, button('Treinar o ouvido com todos os pares', { icon: 'ear', kind: 'main', on: () => pairs('Pares de sons', list.filter(x => x.pairs)) })), h('div', { class: 'groves' }, list.map(card))));
}
