// Search over everything the app teaches. The rows come ready from the build: {k: kind, at: where, t: title, s?: more}.

export const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** The address of an item of a list: "foot, feet" is "foot-feet". */
export const slug = s => plain(s).replaceAll(' ', '-');

/** Units first, then what is inside them, when two rows match equally well. */
const ORDER = ['unit', 'tense', 'ask', 'use', 'verb', 'list', 'word', 'sound', 'place'];

const ready = new WeakMap();
const textOf = row => {
  if (!ready.has(row)) ready.set(row, [plain(row.t), plain(row.s ?? '')]);
  return ready.get(row);
};

/** How well one word of the search fits: the whole word, its beginning, or a part of it. Who types a plural may be after the singular. */
function fit(text, word) {
  if (!text.includes(word)) return word.length > 4 && word.endsWith('s') ? fit(text, word.slice(0, -1)) * 0.6 : 0;
  const words = text.split(' ');
  return words[0] === word ? 4 : words.includes(word) ? 3 : words.some(w => w.startsWith(word)) ? 2 : word.length > 2 ? 1 : 0;
}

/**
 * @param {{k: string, at: string, t: string, s?: string}[]} rows
 * @returns {object[]} the best rows first
 */
export function search(rows, query, limit = 40) {
  const words = plain(query).split(' ').filter(Boolean), asked = words.join(' ');
  if (!words.length) return [];
  const out = [];
  for (const row of rows) {
    const [title, more] = textOf(row);
    let score = title === asked ? 6 : title.includes(asked) ? 1 : 0;
    for (const w of words) {
      const s = Math.max(fit(title, w), fit(more, w) * 0.7);
      if (!s) { score = 0; break; }
      score += s;
    }
    // Who types "went" is after the verb, wherever else the word appears.
    if (score && row.k === 'verb' && title.split(' ').includes(asked)) score += 2;
    if (score) out.push([score, row]);
  }
  return out.sort((a, b) => b[0] - a[0] || ORDER.indexOf(a[1].k) - ORDER.indexOf(b[1].k)).slice(0, limit).map(x => x[1]);
}
