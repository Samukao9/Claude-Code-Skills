// The few marks Claude puts in a message: *English*, **strong**, lists and headings. The page draws what they mean, and never the marks.

/** An asterisk is a mark only when it hugs a word from outside. "5 * 3" and "*I have 22 years", the way linguists show a mistake, have none. */
const MARK = /^(?:\*\*\*|\*\*|\*|_|`)(?=[^\s*_`])/;
const isWord = c => /[\p{L}\p{N}]/u.test(c ?? '');
const inner = s => s.replace(/[*`]/g, '');

/** Where the mark that opens at `i` closes, or -1. Another one that opens before that means this one never does. */
function closing(text, i, mark) {
  for (let j = i + mark.length; j < text.length; j++) {
    if (!text.startsWith(mark, j)) continue;
    const before = text[j - 1], after = text[j + mark.length];
    if (mark === '`' || (!/\s/.test(before) && !isWord(after) && after !== mark[0])) return j;
    if (/[\s("']/.test(before)) return -1;
  }
  return -1;
}

/** -> ["Use ", {en: "am"}, " com ", {b: "I"}] */
function spans(text) {
  const out = [], put = x => { if (typeof x === 'string' && typeof out.at(-1) === 'string') out.push(out.pop() + x); else if (x) out.push(x); };
  for (let i = 0; i < text.length;) {
    const mark = isWord(text[i - 1]) ? null : MARK.exec(text.slice(i))?.[0], end = mark ? closing(text, i, mark) : -1;
    if (end > 0) { const said = inner(text.slice(i + mark.length, end)); put(mark.length > 1 ? { b: said } : { en: said }); i = end + mark.length; }
    else if (text.startsWith('**', i) && !/[\s*]/.test(text[i + 2] ?? '')) { put(text[i + 2] ? { b: inner(text.slice(i + 2)) } : ''); break; } // the rest is still on its way
    else put(text[i++]);
  }
  return out;
}

/** @returns {({k: 'p', of: (string|{en: string}|{b: string})[]} | {k: 'ul'|'ol', items: object[][]})[]} */
export function rich(text) {
  const blocks = [];
  let now = null;
  const add = (k, line) => { if (now?.k !== k) blocks.push(now = { k, items: [] }); now.items.push(line); };
  for (const raw of text.split('\n')) {
    const line = raw.trim().replace(/^>\s?/, ''), item = /^(?:([-*•])|\d+[.)])\s+(.+)$/.exec(line), head = /^#{1,6}\s+(.+)$/.exec(line);
    if (!line || /^(?:-{3,}|\*{3,})$/.test(line)) now = null;
    else if (head) { blocks.push({ k: 'p', items: [`**${inner(head[1])}**`] }); now = null; }
    else if (item) add(item[1] ? 'ul' : 'ol', item[2]);
    else if (now) now.items.push(`${now.items.pop()}\n${line}`);
    else add('p', line);
  }
  return blocks.map(({ k, items }) => (k === 'p' ? { k, of: spans(items[0]) } : { k, items: items.map(spans) }));
}

/** The same words without the marks, for a reply in fields. */
export const plain = text => text && spans(text).map(x => x.b ?? x.en ?? x).join('');
/** A short note with the marks of the pages: only its English stays between asterisks. See `tonguesIn` in markup.js. */
export const apart = text => text && spans(text).map(x => (x.en ? `*${x.en}*` : (x.b ?? x).replaceAll('*', ''))).join('');
