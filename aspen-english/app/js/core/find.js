// Search over everything the app teaches. The rows come ready from the build: {k: kind, at: where, t: title, s?: more, a?: other names it goes by, set apart by commas}.

export const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** The address of an item of a list: "foot, feet" is "foot-feet". */
export const slug = s => plain(s).replaceAll(' ', '-');

/** Units first, then what is inside them, when two rows match equally well. */
const ORDER = ['unit', 'aux', 'topic', 'lists', 'page', 'tense', 'ask', 'auxq', 'use', 'verb', 'group', 'list', 'word', 'sound', 'place', 'free'];
/** Who types "went" is after the verb, who types "do" or "have to" is after the page of that helper, and who types "gerúndio" is after the subject, wherever else the words appear. */
const WHOLE = { aux: 8, topic: 4, lists: 3, page: 3, verb: 2 };
/** These also answer to the beginning of their name: "conversa" is after "Conversas". */
const DOORS = ['topic', 'lists', 'page'];
/** What people say before the name: "verbo be", "som do th", "passado do go". */
const CALLED = { aux: ['verbo', 'verbos', 'auxiliar', 'auxiliares', 'modal', 'modais'], sound: ['som', 'sons', 'pronuncia', 'pronunciar'], verb: ['verbo', 'verbos', 'passado', 'participio'] };

const ready = new WeakMap();
/** title: its words. more: the words around it. names: everything it is called by, as one text. whole: each name by itself. */
const textOf = row => {
  if (!ready.has(row)) {
    const title = plain(row.t), more = plain(`${row.s ?? ''} ${row.a ?? ''}`);
    ready.set(row, { title, more, names: ` ${row.k === 'page' ? `${title} ${more}` : plain(`${row.t} ${row.a ?? ''}`)} `, whole: [title, ...(row.a ?? '').split(',').map(plain)], called: CALLED[row.k] ?? [] });
  }
  return ready.get(row);
};

/** How well one word of the search fits: the whole word, its beginning, or a part of it. Who types a plural may be after the singular. */
function fit(text, word) {
  if (!text.includes(word)) return word.length > 4 && word.endsWith('s') ? fit(text, word.slice(0, -1)) * 0.6 : 0;
  const words = text.split(' ');
  return words[0] === word ? 4 : words.includes(word) ? 3 : words.some(w => w.startsWith(word)) ? 2 : word.length > 2 ? 1 : 0;
}
const fitRow = ({ title, more, called }, word) => Math.max(fit(title, word), fit(more, word) * 0.7, called.includes(word) ? 3 : 0);
/** From [score, row], the best first. */
const sorted = found => found.sort((a, b) => b[0] - a[0] || ORDER.indexOf(a[1].k) - ORDER.indexOf(b[1].k)).map(x => x[1]);

/**
 * @param {{k: string, at: string, t: string, s?: string, a?: string}[]} rows
 * @returns {object[]} the rows that have every word, the best first
 */
export function search(rows, query, limit = 40) {
  const words = plain(query).split(' ').filter(Boolean), asked = words.join(' ');
  if (!words.length) return [];
  const out = [];
  for (const row of rows) {
    const text = textOf(row);
    let score = text.title === asked ? 6 : text.whole.includes(asked) ? 3 : text.title.includes(asked) ? 1 : 0;
    for (const w of words) {
      const s = fitRow(text, w);
      if (!s) { score = 0; break; }
      score += s;
    }
    const mine = text.names.includes(` ${asked} `) || (row.k === 'aux' && text.title.split(' ')[0] === words.at(-1)) || (DOORS.includes(row.k) && text.title.startsWith(asked));
    if (score && WHOLE[row.k] && mine) score += WHOLE[row.k];
    if (score) out.push([score, row]);
  }
  return sorted(out).slice(0, limit);
}

/** The kinds of row whose title is a question. */
const REASONS = ['ask', 'auxq'];
/** The words of a question that say nothing about its subject. */
const LITTLE = new Set(('a as o os um uma uns umas e ou or and de da das dos na nas nos em por pra para com que qual quais quando como onde porque entre se eu voce gente posso pode devo sei saber '
  + 'falar fala falo dizer diz digo escrever escreve escrevo quer significa uso usa usar usam usamos diferenca palavra palavras frase frases ingles portugues exemplo exemplos').split(' '));
/** "Do" is the verb beside one of these, at either end, or alone: "do ou make", "entre do e make". Between other words it is as small as "de": "som do th". */
const BESIDE = new Set(['e', 'ou', 'or', 'and', 'entre', 'com']);
const says = (word, i, said) => (word === 'do' ? !i || i === said.length - 1 || BESIDE.has(said[i - 1]) || BESIDE.has(said[i + 1]) : !LITTLE.has(word));

/** One letter more, less, changed or out of its place. */
function slip(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const known = new WeakMap();
const wordsOf = rows => { if (!known.has(rows)) known.set(rows, new Set(rows.flatMap(row => `${textOf(row).title} ${textOf(row).more}`.split(' ')))); return known.get(rows); };

/** The rows with a word, or with the one it stands for: a word of six letters or more that nobody has may have a slip, or a wrong end. */
function having(rows, word) {
  const has = w => rows.map(row => [row, fitRow(textOf(row), w)]).filter(x => x[1]), found = has(word);
  if (found.length || word.length < 6) return found;
  for (const w of wordsOf(rows)) if (slip(word, w)) return has(w);
  for (let w = word.slice(0, -1); w.length > 4; w = w.slice(0, -1)) { const cut = has(w); if (cut.length) return cut; }
  return [];
}

/**
 * What the learner may be after, who writes one word or a whole question.
 * First come the rows with the phrase as it was written and, for who asks why, the reasons with every word. Then the ones with all the words that matter.
 * @returns {{rows: object[], near: boolean}} `near` when no row has all of them: then come the ones with some, and a rare word counts more.
 */
export function answers(rows, query, limit = 40) {
  const said = plain(query).replace(/\bporque\b/g, 'por que').split(' ').filter(Boolean), words = said.filter(says), phrase = ` ${said.join(' ')} `;
  const all = search(rows, said.join(' '), limit), why = phrase.startsWith(' por que ');
  const found = words.length && words.length < said.length ? [...new Set([...all.filter(row => textOf(row).names.includes(phrase) || (why && REASONS.includes(row.k))), ...search(rows, words.join(' '), limit)])] : all;
  if (found.length) return { rows: found.slice(0, limit), near: false };
  const some = new Map();
  for (const word of words) {
    const has = having(rows, word);
    for (const [row, s] of has) some.set(row, (some.get(row) ?? 0) + s * Math.log(1 + rows.length / has.length));
  }
  return { rows: sorted([...some].map(([row, s]) => [s, row])).slice(0, 12), near: true };
}
