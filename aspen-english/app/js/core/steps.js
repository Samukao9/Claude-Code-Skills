// Turns one unit into the activities of its 13 steps. Same unit, same ids, same order, every time.
import { bare, gapsIn as gaps, unclued, filled, spread } from './markup.js';
import { POS } from './plan.js';
import { refPages, chapterName } from './books.js';

const BLOCK = 5;

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function shuffle(list, seed) {
  const out = [...list];
  let h = hash(seed);
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const j = (h >>> 8) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const optionsOf = a => shuffle(a.q.options, a.id);

const count = s => s.split(/\s+/).length;
const LABEL = { gap: 'Complete a frase', pick: 'Escolha a melhor opção', full: 'Responda em inglês' };
const label = q => (q.instr ? q.instr : LABEL[q.k]);

const question = (id, q, extra = {}) => ({ id, kind: 'question', origin: 'aspen', label: extra.label ?? label(q), q, ctx: {}, ...extra });
const open = (id, prompt, extra = {}) => ({ id, kind: 'open', origin: 'aspen', label: extra.label ?? 'Escreva em inglês', prompt, checks: [], ctx: {}, ...extra });
const info = (id, extra) => ({ id, kind: 'info', origin: 'aspen', ctx: {}, ...extra });

/** Whatever fits a gap of the sentence is right in the whole of it too. */
const answersOf = s => [...new Set([s.target, ...(s.alt ?? [])].flatMap(spread))];
/** The sentence with its gaps. The Portuguese is always in sight, so any way to say the whole of it is right English in a gap too. */
export const sentenceGap = s => ({ k: 'gap', stem: gaps(s.target), whole: { pt: s.pt, answers: answersOf(s) } });
/** `stem` can be the learner's own Portuguese. What counts as another way to say it still goes by the sentence of the course. */
const intoEnglish = (s, stem = s.pt) => ({ k: 'full', lang: 'pt', stem, answers: answersOf(s), ...(stem !== s.pt && { from: s.pt }) });
/** The finished sentence, for the learner to hear once the question is closed. */
const said = q => (q.k === 'gap' ? q.stem.map(p => (Array.isArray(p) ? p[0] : p)).join('') : q.k === 'pick' && q.stem.includes('__') ? filled(q.stem, q.options[0]) : q.k === 'full' ? q.answers[0] : undefined);
/** Two sides of the same idea have "=" between them on the screen. The voice only stops there. */
const spoken = q => said(q) && unclued(said(q)).replace(/([.!?]["']?)? = /g, (_, end) => (end ? `${end} ` : ', '));

const orderQ = (s, seed) => {
  const line = x => x.replace(/[.!?]$/, ''), answers = answersOf(s), right = new Set(answers.map(a => line(a).toLowerCase())), pieces = shuffle(line(s.en).split(' '), seed);
  // Now and then a shuffle lands on an answer. The first word goes to the end until it does not.
  for (let n = 1; n < pieces.length && right.has(pieces.join(' ').toLowerCase()); n++) pieces.push(pieces.shift());
  return { k: 'order', stem: '', pieces, answers, end: /[.!?]$/.exec(s.en)?.[0] ?? '' };
};

const sentenceForms = {
  toEn: (u, i, id) => question(id, intoEnglish(u.say[i]), { label: 'Traduza para o inglês', stemLang: 'pt', skill: 'translation' }),
  gap: (u, i, id) => question(id, sentenceGap(u.say[i]), { label: 'Complete a frase', ctx: { pt: u.say[i].pt } }),
  order: (u, i, id) => question(id, orderQ(u.say[i], id), { label: 'Monte a frase', ctx: { pt: u.say[i].pt } }),
  dictation: (u, i, id) => question(id, { k: 'full', stem: '', answers: [u.say[i].en] }, { label: 'Ditado', ctx: { audio: { lines: [['', u.say[i].en]], hidden: true } }, skill: 'listening' }),
};
const ROTATION = ['toEn', 'gap', 'order', 'dictation'];

function wordRecall(u, w, id) {
  return question(id, { k: 'gap', stem: gaps(w.ex), hint: w.pt }, { label: 'Que palavra é esta?', ctx: { clue: w.def }, after: { word: w }, mem: `${u.id}:w:${w.w}` });
}

/** The dialogue from Listening again, now with the learner in it. Only works with two voices. */
function standIn(u, id) {
  const [them, me, ...others] = new Set(u.talk.lines.map(l => l[0]));
  if (!me || others.length) return [];
  const role = {
    you: `${me}, in "${u.talk.title}"`, they: `${them}, the other person in that conversation`,
    goal: 'Have the same conversation in your own words, not with the lines you heard. Add one detail that was not there.',
    twist: 'Ask about something that did not come up the first time.',
    lines: u.talk.lines.filter(l => l[0] === them).map(l => l[1]), heard: u.talk.lines.map(l => l.join(': ')).join('\n'),
  };
  return [{ id: id('standin'), kind: 'role', origin: 'aspen', label: `Assuma o lugar de ${me}`, role, scene: u.scene, goal: u.goal, words: u.words.map(w => w.w), ctx: {} }];
}

/** What the course accepts for the sentence where a mistake was made, when the mistake was in a sentence of the course. */
function acceptedFor({ tag }, units) {
  const [unit, ...item] = tag.split(':'), a = units[unit] && fromItem(units[unit], item.join(':'));
  return a?.q.k === 'full' ? a.q.answers : [];
}

/** The learner's own mistakes first, then what the memory asked for. `round` changes the shape of each item. */
export function reviewItems({ errors, review, units }, round = 0) {
  const out = errors.map(e => ({ ...question(`e:${e.tag}`, { k: 'full', stem: e.mine, answers: [...new Set([e.fix, ...(e.natural ? [e.natural] : []), ...acceptedFor(e, units)])], why: e.why }, { label: 'Você já errou isto. Corrija.', wrongStem: true }), settle: e.tag, about: e.unit }));
  review.forEach((key, i) => {
    const [unit, ...item] = key.split(':');
    const a = units[unit] && fromItem(units[unit], item.join(':'), round + i + 1);
    if (a && !out.some(x => x.mem === a.mem)) out.push({ ...a, about: unit });
  });
  return out;
}

/** Rebuilds an activity from what the memory kept. `round` changes the shape of the exercise. */
export function fromItem(u, item, round = 0) {
  const id = `${u.id}:r${round}:${item}`, mem = `${u.id}:${item}`;
  let m;
  if ((m = /^s(\d+)$/.exec(item)) && u.say[m[1]]) {
    const usable = ROTATION.filter(f => f !== 'order' || count(u.say[m[1]].en) <= 14);
    return { ...sentenceForms[usable[round % usable.length]](u, +m[1], id), mem };
  }
  if ((m = /^w:(.+)$/.exec(item))) {
    const w = u.words.find(x => x.w === m[1]);
    return w ? wordRecall(u, w, id) : null;
  }
  if ((m = /^t(\d+)\.(\d+)$/.exec(item))) {
    const t = u.teach[m[1]], q = t?.qs[m[2]];
    return q ? question(id, q, { mem, ctx: {}, say: spoken(q), why: t }) : null;
  }
  if ((m = /^x(\d+)$/.exec(item)) && u.watch[m[1]]) return { ...fixIt(u, +m[1], id), mem };
  if ((m = /^c(\d+)$/.exec(item)) && u.why?.uses[m[1]]?.more) return cause(u, +m[1], id);
  return null;
}

function fixIt(u, i, id) {
  const x = u.watch[i];
  return question(id, { k: 'full', stem: x.wrong, answers: x.right, why: x.why, strict: false }, { label: 'Corrija a frase', wrongStem: true, mem: `${u.id}:x${i}`, say: x.right[0] });
}

/** A sentence the lesson has not shown yet, and the reasons of this unit to choose from. */
function cause(u, i, id) {
  const { uses, tip } = u.why, w = uses[i];
  const others = shuffle(uses.filter(x => x !== w), id).slice(0, 3);
  return question(id, { k: 'pick', stem: bare(w.more), options: [w.when, ...others.map(x => x.when)], hint: tip, why: w.why, optLang: 'pt' },
    { label: 'Qual é a razão da parte destacada?', ctx: { target: gaps(w.more).find(Array.isArray)[0] }, mem: `${u.id}:c${i}`, say: bare(w.more) });
}
const causesOf = u => (u.why?.uses ?? []).map((w, i) => (w.more ? i : -1)).filter(i => i >= 0);

function tableQuestion(u, id) {
  const [head, ...rows] = u.form;
  const cells = rows.map(r => r.map(gaps));
  return question(id, { k: 'gap', stem: cells.flat(2) }, { label: 'Complete a tabela de memória', ctx: { table: { head, cells } } });
}

const pickIndexes = (n, wanted) => [...new Set(wanted.map(i => Math.min(i, n - 1)))].filter(i => i >= 0);

const MARGIN = 0.005;
/** What to show of an exercise for items `from` to `to`: its directions and those items, when the book says where each item is. */
function piecesOf(e, from, to) {
  const whole = e.crop.map(([p, y0, y1]) => [p, 0, y0, 1, y1]);
  if (!e.at || (from <= 1 && to >= e.items)) return whole;
  const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const lift = ([p, y]) => [p, y - MARGIN];
  const between = (a, b) => whole.map(([p, , y0, , y1]) => [p, 0, a && a[0] === p ? Math.max(y0, a[1]) : y0, 1, b && b[0] === p ? Math.min(y1, b[1]) : y1])
    .filter(([p, , y0, , y1]) => (!a || !before([p, y1], a)) && (!b || before([p, y0], b)) && y1 - y0 > 0.005).map(r => r.map(v => Math.round(v * 1000) / 1000));
  const end = to < e.items ? lift(e.at[to]) : null;
  return from <= 1 ? between(null, end) : [...between(null, lift(e.at[0])), ...between(lift(e.at[from - 1]), end)];
}

const BUILD = {
  grammar(u, id) {
    const from = i => (u.covers ?? []).filter(c => c.in.includes(`t${i + 1}`)).flatMap(c => c.at);
    const out = u.why ? [{ id: id('root'), kind: 'root', origin: 'aspen', label: 'A raiz: por que é assim', ctx: {} }] : [];
    out.push(...u.teach.flatMap((t, i) => t.qs.map((q, j) => question(id(`t${i}.${j}`), q, { mem: `${u.id}:t${i}.${j}`, ctx: { idea: { en: t.en, pt: t.pt, again: j > 0, from: from(i) } }, say: spoken(q) }))));
    out.push(...causesOf(u).slice(0, 3).map(i => cause(u, i, id(`c${i}`))));
    if (u.form.length > 1 && u.form.some(r => r.some(c => c.includes('{')))) out.push(tableQuestion(u, id('form')));
    u.watch.forEach((_, i) => out.push(fixIt(u, i, id(`x${i}`))));
    u.say.map((s, i) => [s, i]).filter(([s]) => count(s.en) >= 5 && count(s.en) <= 12).slice(1, 3).forEach(([s, i]) => out.push(question(id(`o${i}`), orderQ(s, `${u.id}o${i}`), { label: 'Monte a frase', ctx: { pt: s.pt }, mem: `${u.id}:s${i}`, say: s.en })));
    if (u.usuk) out.push(info(id('usuk'), { label: 'Americano e britânico', lang: 'en', text: u.usuk }));
    if (u.why) out.push(open(id('why'), u.why.asks[0].q, { label: 'Explique com as suas palavras', model: u.why.asks[0].a, answerLang: 'pt', reason: true, mini: true }));
    out.push(open(id('own'), `Write two sentences of your own with this structure: ${u.title}. Make one of them about your life right now.`, { label: 'Crie seus próprios exemplos', checks: ['usa a estrutura da unidade', 'uma das frases é verdadeira para você'], mini: true }));
    return out;
  },
  vocab(u, id) {
    const meet = w => {
      const others = u.words.filter(x => x !== w).sort((a, b) => (b.pos === w.pos) - (a.pos === w.pos));
      return question(id(`meet:${w.w}`), { k: 'pick', stem: bare(w.ex), options: [w.def, ...others.slice(0, 2).map(x => x.def)], hint: `Pense na frase inteira. A classe da palavra é ${POS[w.pos] ?? w.pos}.` }, { label: 'O que a palavra destacada quer dizer aqui?', ctx: { word: w.w, target: gaps(w.ex).find(Array.isArray)?.[0] }, after: { word: w }, mem: `${u.id}:w:${w.w}`, say: bare(w.ex) });
    };
    const out = [];
    for (let i = 0; i < u.words.length; i += 3) {
      const group = u.words.slice(i, i + 3);
      out.push(...group.map(meet), ...group.map(w => ({ ...wordRecall(u, w, id(`recall:${w.w}`)), say: bare(w.ex) })));
    }
    const [a, b, c] = shuffle(u.words, u.id);
    out.push(open(id('use'), `Use "${a.w}," "${b.w}," and "${c.w}" in sentences about something that really happened to you.`, { label: 'Use as palavras do seu jeito', checks: ['cada palavra aparece com o sentido certo', 'as frases são suas, não as do exemplo'] }));
    return out;
  },
  book(u, id, env) {
    const here = u.refs.filter(r => env.books[r.book]);
    const chosen = here.find(r => r.book === env.bookPref) ?? here[0];
    const out = here.filter(r => r.book === chosen.book).flatMap(ref => {
      const book = env.books[ref.book], base = { kind: 'book', origin: 'livro' };
      const reading = (key, label, [from, to], extra) => ({ id: id(`${ref.book}:${key}`), ...base, label, ctx: { book: ref.book, pages: range(from, to), ...extra } });
      /** `n` names the exercise, `no` is the number printed next to it, `at` is where the key lists it, `read` is the page that explains it. */
      const blocks = (e, key, { n, no, at, read }) => {
        const many = Math.max(1, Math.ceil((e.items || 1) / BLOCK - 0.21));
        return Array.from({ length: many }, (_, b) => {
          const from = e.items ? b * BLOCK + 1 : 0, to = b === many - 1 ? e.items : from + BLOCK - 1;
          return { id: id(`${ref.book}:${key}:${from}`), ...base, label: `Exercício ${n}`, ctx: { book: ref.book, pages, n, no, at, read, from, to, pieces: piecesOf(e, from, to), key: e.key ?? [] } };
        });
      };
      if (ref.unit && !book.units?.[ref.unit]) return [];
      const pages = refPages(book, ref);
      if (ref.pages) {
        const chapter = chapterName(book, ref.chapter);
        if (!ref.ex) return [reading(`c${ref.chapter}`, `${book.name}, ${chapter}`, pages, { chapter: ref.chapter })];
        // An exercise whose second part counts from 1 again is there twice, once for each part.
        return (book.ex ?? []).filter(e => e.c === ref.chapter && e.n >= ref.ex[0] && e.n <= ref.ex[1])
          .flatMap(e => blocks(e, `${e.c}.${e.n}${e.part ?? ''}`, { n: `${e.n}${e.part ? `, parte ${e.part},` : ''} do ${chapter}`, no: `${e.n}${e.part ? `, part ${e.part}` : ''}`, at: `${chapter}, exercício ${e.n}`, read: e.chart ?? pages[0] }));
      }
      const unit = book.units[ref.unit];
      return [
        ...unit.ex.flatMap(e => { const n = `${ref.unit}.${e.n}`; return blocks({ ...e, crop: [[pages[1], e.y0, e.y1]] }, n, { n, no: n, at: `unidade ${ref.unit}, exercício ${n}`, read: pages[0] }); }),
        ...(book.appendix ?? []).filter(x => x.after.includes(ref.unit)).map(x => reading(`a${x.pages[0]}`, x.name, x.pages, { look: true })),
        ...(book.extra ?? []).filter(x => x.after === ref.unit).flatMap(e => blocks(e, `+${e.n}`, { n: `adicional ${e.n}`, no: `${e.n}`, at: `exercícios adicionais, exercício ${e.n}`, read: pages[0] })),
      ];
    });
    return out.length ? out : [info(id('none'), { label: 'Unidade sem livro', text: 'Esta unidade foi criada pela Aspen. Não há página nem exercício de livro para ela, então a prática extra vem das outras etapas.' })];
  },
  listening(u, id) {
    const audio = { lines: u.talk.lines, title: u.talk.title, hidden: true };
    const out = u.talk.qs.map((q, i) => question(id(`q${i}`), q, { label: i === 0 ? 'Ouça a conversa: qual é a ideia geral?' : 'Ouça de novo: detalhe', ctx: { audio } }));
    const good = u.talk.lines.map(([, s], i) => [s, i]).filter(([s]) => count(s) >= 4 && count(s) <= 12);
    good.filter((_, k) => k === 1 || k === good.length - 1).forEach(([s, i]) => out.push(question(id(`d${i}`), { k: 'full', stem: '', answers: [s] }, { label: 'Ditado', ctx: { audio: { lines: [u.talk.lines[i]], hidden: true } } })));
    const fast = pickIndexes(u.say.length, [4])[0];
    out.push(question(id(`fast${fast}`), { k: 'full', stem: '', answers: [u.say[fast].en] }, { label: 'Ditado em velocidade natural', ctx: { audio: { lines: [['', u.say[fast].en]], hidden: true, rate: 1.15 } }, mem: `${u.id}:s${fast}` }));
    out.push({ id: id('transcript'), kind: 'transcript', origin: 'aspen', label: 'Agora leia o que você ouviu', ctx: { audio: { ...audio, hidden: false } } });
    return out;
  },
  speaking: (u, id) => [...standIn(u, id), { id: id('role'), kind: 'role', origin: 'aspen', label: 'Simulação', role: u.role, scene: u.scene, goal: u.goal, words: u.words.map(w => w.w), ctx: {} }],
  pron(u, id, env) {
    const out = [];
    for (const key of u.sound?.use ?? []) {
      const s = env.sounds[key];
      if (!s) continue;
      out.push(info(id(`${key}:tip`), { label: s.name, sound: s }));
      shuffle(s.pairs ?? [], u.id + key).slice(0, 3).forEach((p, i) => out.push({ id: id(`${key}:p${i}`), kind: 'pair', origin: 'aspen', label: 'Qual das duas você ouviu?', pair: p, answer: hash(u.id + key + i) % 2, ctx: {} }));
      out.push({ id: id(`${key}:line`), kind: 'say', origin: 'aspen', label: 'Diga a frase em voz alta', text: s.line, focus: key, ctx: {} });
    }
    (u.sound?.words ?? []).forEach((w, i) => out.push({ id: id(`word${i}`), kind: 'say', origin: 'aspen', label: 'Diga a palavra', text: w, single: true, ctx: {} }));
    if (u.sound?.line) out.push({ id: id('unit-line'), kind: 'say', origin: 'aspen', label: 'Diga a frase da unidade', text: u.sound.line, ctx: {} });
    return out;
  },
  shadowing(u, id) {
    const talk = u.talk.lines.map(l => l[1]).filter(s => count(s) >= 6).sort((a, b) => count(a) - count(b));
    const lines = [...pickIndexes(u.say.length, [1, u.say.length - 1]).map(i => u.say[i].en), talk[Math.floor(talk.length / 2)]].filter(Boolean).sort((a, b) => count(a) - count(b));
    return lines.map((text, i) => ({ id: id(`l${i}`), kind: 'shadow', origin: 'aspen', label: 'Ouça e imite', text, ctx: {} }));
  },
  reading(u, id) {
    const text = { title: u.read.title, paragraphs: u.read.text };
    return [
      { id: id('aloud'), kind: 'readaloud', origin: 'aspen', label: 'Leia o texto em voz alta', ctx: { text } },
      ...u.read.qs.map((q, i) => question(id(`q${i}`), q, { ctx: { text }, label: q.instr ?? (q.k === 'pick' ? 'Escolha a melhor resposta' : 'Responda em inglês') })),
      open(id('summary'), `Tell the story of "${u.read.title}" in your own words. Two or three sentences are enough.`, { label: 'Resuma com suas palavras', checks: ['conta o principal', 'não copia frases do texto'], ctx: { text } }),
    ];
  },
  writing: (u, id) => [open(id('text'), u.write.prompt, { checks: u.write.checks, checksLang: 'en', rewrite: true })],
  translation(u, id, env) {
    const n = u.say.length;
    const there = pickIndexes(n, [3, 5]);
    const toEn = pickIndexes(n, [0, 2, 4]).filter(i => !there.includes(i));
    return [
      ...toEn.map(i => ({ ...sentenceForms.toEn(u, i, id(`en${i}`)), mem: `${u.id}:s${i}`, say: u.say[i].en })),
      ...there.map(i => open(id(`pt${i}`), u.say[i].en, { label: 'Traduza para o português', model: u.say[i].pt, answerLang: 'pt', saveAs: `${u.id}:pt${i}`, mini: true })),
      ...there.map(i => question(id(`back${i}`), intoEnglish(u.say[i], env.mine[`${u.id}:pt${i}`]), { label: 'Tradução reversa: reconstrua a frase em inglês', stemLang: 'pt', mem: `${u.id}:s${i}`, say: u.say[i].en })),
    ];
  },
  thinking: (u, id) => u.think.map((p, i) => open(id(`t${i}`), p, { label: 'Pense em inglês', voiceFirst: true, checks: ['só em inglês', 'faltou palavra? explicou a ideia com as que já sabe'] })),
  review(u, id, env) {
    const out = reviewItems(env).map(a => ({ ...a, id: id(a.id) }));
    const filler = [...u.words.map(w => `w:${w.w}`), ...u.say.map((_, i) => `s${i}`)];
    for (const [i, item] of shuffle(filler, `${u.id}review`).entries()) {
      if (out.length >= 7) break;
      const a = fromItem(u, item, i + 1);
      if (!out.some(x => x.mem === a.mem)) out.push({ ...a, id: id(a.id) });
    }
    return out;
  },
  final(u, id) {
    const strip = ({ hint, ...q }) => q;
    return [
      ...u.test.qs.map((q, i) => question(id(`q${i}`), strip(q), { mode: 'test' })),
      open(id('open'), u.test.open, { label: 'Situação inédita', mode: 'test', voiceFirst: true, checks: ['resolve a situação', 'usa a estrutura da unidade sem ajuda', 'dá para entender tudo'] }),
    ];
  },
};

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/**
 * @param {object} u unit
 * @param {string} step key from STEPS
 * @param {{sounds: object, books: object, units: object, review: string[], errors: object[], mine: object, bookPref?: string}} env
 */
export function buildStep(u, step, env) {
  return BUILD[step](u, x => `${u.id}:${step}:${x}`, env).map(a => ({ step, unit: u.id, ...a }));
}

/** A question that belongs to no unit, for the drills of the guide. */
export const loose = (id, q, extra) => question(id, q, extra);
export { shuffle, causesOf };

/** Questions written on the spot, as activities of this unit. */
export const fromQuestions = (u, qs, tag) => qs.map((q, i) => ({ step: 'grammar', unit: u.id, ...question(`${u.id}:${tag}:${i}`, q, { say: spoken(q), ...(q.lang && { stemLang: q.lang }) }) }));

/** APROFUNDAR: new shapes for what the lesson already showed. `round` grows each time it is asked for. */
export function extraPractice(u, round) {
  const items = [...u.say.map((_, i) => `s${i}`), ...u.words.map(w => `w:${w.w}`), ...u.watch.map((_, i) => `x${i}`), ...causesOf(u).map(i => `c${i}`)];
  return shuffle(items, `${u.id}extra${round}`).slice(0, 6).map((item, i) => {
    const a = fromItem(u, item, round + i);
    return { step: 'grammar', unit: u.id, ...a, id: `${u.id}:extra${round}:${item}` };
  });
}
