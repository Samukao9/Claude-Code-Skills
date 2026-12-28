// Loads the compiled content once, when it is first needed.
import { readings, ipaOf as soundOf, aloud as inCompany } from './core/phonetics.js';

const cache = new Map();
const get = path => {
  if (!cache.has(path)) {
    const p = fetch(new URL(`../data/${path}`, import.meta.url)).then(r => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path);
};

let index = null;
/** @returns {Promise<{segments: object[], units: object[], byId: Record<string, object>, lists: object[], topics: object[], helpers: object[], door: object}>} */
export async function loadIndex() {
  if (!index) {
    const rows = await get('index.json');
    const units = rows.filter(r => r.type === 'unit');
    index = { segments: rows.filter(r => r.type === 'segment'), units, byId: Object.fromEntries(units.map(u => [u.id, u])), lists: rows.filter(r => r.type === 'list'), topics: rows.filter(r => r.type === 'topic'), helpers: rows.filter(r => r.type === 'helper'), door: rows.find(r => r.type === 'door') };
  }
  return index;
}

export async function loadUnit(id) {
  const { byId } = await loadIndex();
  const rows = await get(`units/${byId[id].segment}.json`);
  return rows.find(u => u.id === id);
}

export const loadSounds = async () => Object.fromEntries((await get('sounds.json')).map(s => [s.id, s]));
export const loadBooks = () => get('books.json');
/** Verbs, places and tenses. */
export const loadGuide = () => get('guide.json');
/** The pages about be, do, have, to and the modals. */
export const loadHelpers = () => get('helpers.json');
/** One list of the course, with its groups and their reasons. */
export const loadList = key => get(`lists/${encodeURIComponent(key)}.json`);
export const loadTalks = () => get('talks.json');
export const loadFree = () => get('free.json');
/** What each section of the books teaches, and in which unit. */
export const loadShelf = () => get('shelf.json');
export const loadFind = () => get('find.json');

let pron = null;
const entries = new Map();
export const loadPron = async () => { pron = await get('pron.json'); };

const clean = w => w.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
/** Pronunciation of one word, or null. `other` carries a second reading, `note` when it is used, and `own` when this one is. */
export function lookup(word, pos = '') {
  const w = clean(word), key = `${w} ${pos}`;
  if (!pron || !w) return null;
  if (!entries.has(key)) entries.set(key, pron[w] ? readings(pron[w], pos) : null);
  return entries.get(key);
}
export const isWord = w => !!pron?.[clean(w)];
/** IPA of a word or a short expression, or '' when any part is unknown. */
export const ipaOf = text => soundOf(text, w => lookup(w));
/** What to give to the voice for a word alone, so that it says the reading on the screen. */
export const aloud = (word, pos) => inCompany(word, lookup(word, pos), pos);
