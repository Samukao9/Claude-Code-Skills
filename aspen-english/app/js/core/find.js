// Search over everything the app teaches. The rows come ready from the build: {k: kind, at: where, t: title, s?: more, a?: other names it goes by}.

export const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** The address of an item of a list: "foot, feet" is "foot-feet". */
export const slug = s => plain(s).replaceAll(' ', '-');

/** Units first, then what is inside them, when two rows match equally well. */
const ORDER = ['unit', 'aux', 'topic', 'lists', 'page', 'tense', 'ask', 'auxq', 'use', 'verb', 'group', 'list', 'word', 'sound', 'place', 'free'];
/** Who types "went" is after the verb, who types "do" or "have to" is after the page of that helper, and who types "gerúndio" is after the subject, wherever else the words appear. */
const WHOLE = { aux: 8, topic: 4, lists: 3, page: 3, verb: 2 };
/** These also answer to the beginning of their name: "conversa" is after "Conversas". */
const DOORS = ['topic', 'lists', 'page'];

const ready = new WeakMap();
const textOf = row => {
  if (!ready.has(row)) {
    const title = plain(row.t), more = plain(`${row.s ?? ''} ${row.a ?? ''}`);
    ready.set(row, [title, more, ` ${row.k === 'page' ? `${title} ${more}` : plain(`${row.t} ${row.a ?? ''}`)} `]);
  }
  return ready.get(row);
};

/** How well one word of the search fits: the whole word, its beginning, or a part of it. Who types a plural may be after the singular. */
function fit(text, word) {
  if (!text.includes(word)) return word.length > 4 && word.endsWith('s') ? fit(text, word.slice(0, -1)) * 0.6 : 0;
  const words = text.split(' ');
  return words[0] === word ? 4 : words.includes(word) ? 3 : words.some(w => w.startsWith(word)) ? 2 : word.length > 2 ? 1 : 0;
}
const fitRow = ([title, more], word) => Math.max(fit(title, word), fit(more, word) * 0.7);
/** From [score, row], the best first. */
const sorted = found => found.sort((a, b) => b[0] - a[0] || ORDER.indexOf(a[1].k) - ORDER.indexOf(b[1].k)).map(x => x[1]);

/**
 * @param {{k: string, at: string, t: string, s?: string, a?: string}[]} rows
 * @returns {object[]} the best rows first
 */
export function search(rows, query, limit = 40) {
  const words = plain(query).split(' ').filter(Boolean), asked = words.join(' ');
  if (!words.length) return [];
  const out = [];
  for (const row of rows) {
    const text = textOf(row), [title, , names] = text;
    let score = title === asked ? 6 : title.includes(asked) ? 1 : 0;
    for (const w of words) {
      const s = fitRow(text, w);
      if (!s) { score = 0; break; }
      score += s;
    }
    if (score && WHOLE[row.k] && (names.includes(` ${asked} `) || DOORS.includes(row.k) && title.startsWith(asked))) score += WHOLE[row.k];
    if (score) out.push([score, row]);
  }
  return sorted(out).slice(0, limit);
}

/** The words of a question that say nothing about its subject. */
const LITTLE = new Set(('a as o os um uma uns umas e ou or and de da das dos na nas nos em por pra para com que qual quais quando como onde porque entre se eu voce gente posso pode devo sei saber '
  + 'falar fala falo dizer diz digo escrever escreve escrevo quer significa uso usa usar usam usamos diferenca palavra palavras frase frases ingles portugues exemplo exemplos').split(' '));

/** One letter more, less, changed or out of its place. */
function slip(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const known = new WeakMap();
const wordsOf = rows => { if (!known.has(rows)) known.set(rows, new Set(rows.flatMap(row => textOf(row).slice(0, 2).join(' ').split(' ')))); return known.get(rows); };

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
 * @returns {{rows: object[], near: boolean}} `near` when no row has all the words that matter: then come the ones with some of them, and a rare word counts more.
 */
export function answers(rows, query, limit = 40) {
  const said = plain(query).split(' ').filter(Boolean), words = said.filter(w => !LITTLE.has(w));
  const all = [...new Set([...search(rows, query, limit), ...(words.length < said.length ? search(rows, words.join(' '), limit) : [])])];
  if (all.length) return { rows: all.slice(0, limit), near: false };
  const some = new Map();
  for (const word of words) {
    const has = having(rows, word);
    for (const [row, s] of has) some.set(row, (some.get(row) ?? 0) + s * Math.log(1 + rows.length / has.length));
  }
  return { rows: sorted([...some].map(([row, s]) => [s, row])).slice(0, 12), near: true };
}
