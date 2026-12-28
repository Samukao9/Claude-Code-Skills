// What speech recognition wrote, beside the text that was read aloud. It writes in its own way what sounds the same, and none of that is a slip of the learner.
import { tokens, straight, checkAnswer, aligned, numberAt, canonical } from './check.js';
import { sentences } from './markup.js';

/** So many words with nothing heard in their place were not mispronounced: they were not read, or the recognition had already stopped. */
const LOST = 5;
const DATE = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march|april|may|june|july|august|september|october|november|december)s?$/i;
const TITLES = { mister: 'mr', missus: 'mrs', doctor: 'dr' };
/** Times and halves of the day in the pieces they are said in: "6:30" is six, thirty. */
const inPieces = w => tokens(w.replace(/^(\d{1,2}):00/, '$1').replace(/^(\d{1,2}):(\d\d)/, '$1 $2').replace(/(\d)([ap]m)$/i, '$1 $2')).map(p => TITLES[p.toLowerCase()] ?? p.toLowerCase());

/** The words of a text, with each number in one piece, however it is written: { text, key, sound, name }. */
function unitsOf(text, soundOf) {
  const words = sentences(text).flatMap(s => tokens(s).map((w, i) => ({ w, name: i > 0 && /^\p{Lu}/u.test(w) && !/^I(?:'|$)/.test(w) && !DATE.test(w) })));
  const flat = words.flatMap(({ w }, i) => inPieces(w).map(p => [p, i])), list = flat.map(([p]) => p), out = [];
  for (let from = 0; from < list.length;) {
    let to = from;
    for (let n; (n = to < list.length && numberAt(list, to));) [, to] = n;
    if (to > from && list[to] === "o'clock") to++;
    to = Math.max(to, from + 1);
    while (to < list.length && flat[to][1] === flat[to - 1][1]) to++;
    const mine = words.slice(flat[from][1], flat[to - 1][1] + 1), said = mine.map(x => x.w).join(' ');
    out.push({ text: said, key: canonical(list.slice(from, to)).join(' '), sound: mine.length === 1 ? soundOf(said) : undefined, name: mine[0].name });
    from = to;
  }
  return out;
}

const textOf = units => units.map(u => u.text).join(' ');
const letters = units => textOf(units).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** One stretch written in two ways: together or apart, in full or short, or with other words that sound the same. `after` is what follows it in the text. */
function sameSaid(got, want, after) {
  if (!got.length || !want.length) return false;
  if (letters(got) === letters(want)) return true;
  if ([...got, ...want].every(u => u.sound) && got.map(u => u.sound).join('') === want.map(u => u.sound).join('')) return true;
  const { verdict, typos } = checkAnswer(textOf(got), [textOf(want)], { after });
  return verdict === 'right' || (verdict === 'typo' && typos.every(t => t.spoken));
}

/** The stretch as it stands in the text, with its marks. */
const asWritten = (units, text) => new RegExp(units.flatMap(u => u.text.split(' ')).map(w => w.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&')).join('[^\\p{L}\\p{N}]+'), 'u').exec(straight(text))?.[0] ?? textOf(units);

/**
 * @param {string} target the text to read aloud
 * @param {string} heard what came back
 * @param {(word: string) => string|undefined} soundOf how a word sounds, to know that "their" was said when "there" came back
 * @returns {{missed: string[], names: string[], lost: string[]}} the words that came back as something else, the names among them, and the stretches that did not arrive
 */
export function unheard(target, heard, soundOf = () => undefined) {
  const want = unitsOf(target, soundOf), diff = aligned(unitsOf(heard, soundOf), want, (x, y) => x.key === y.key || (!!x.sound && x.sound === y.sound));
  const out = { missed: [], names: [], lost: [] };
  let at = 0, open = null;
  const close = () => {
    if (!open) return;
    const { got, want: off } = open;
    open = null;
    if (!off.length || sameSaid(got, off, textOf(want.slice(at, at + 4)))) return;
    if (off.length - got.length >= LOST) { out.lost.push(asWritten(off, target)); return; }
    for (const u of off) out[u.name ? 'names' : 'missed'].push(asWritten([u], target));
  };
  for (const { op, a, b } of diff) {
    if (op === 'same') { close(); at++; continue; }
    open ??= { got: [], want: [] };
    if (a) open.got.push(a);
    if (b) { open.want.push(b); at++; }
  }
  close();
  return out;
}
