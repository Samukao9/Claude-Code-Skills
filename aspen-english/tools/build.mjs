// content/ -> app/data/. Stops at the first broken rule instead of shipping a doubtful lesson.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dictionary } from 'cmu-pronouncing-dictionary';
import { parseUnits } from './parse.mjs';
import { validateUnit, collectWords, checkBooks, checkCovers } from './validate.mjs';
import { pronounce, oneStress, parsePronunciation, parseJoins, joined, unsettled, parseSounds, unheard, alike } from './pron.mjs';
import { parseVerbs, parsePlaces, parseTenses, parseTopics, parseLists, parseShelves } from './lists.mjs';
import { parseHelpers, validateHelpers, helperWords, helperRows } from './helpers.mjs';
import { pageRows, topicRows, listRows } from '../app/js/core/pages.js';
import { parseFree, freeWords } from './free.mjs';
import { parseTongues, marker, setApart, dictionaryOf } from './tongue.mjs';
import { HELPERS } from '../app/js/core/helpers.js';
import { bare, unclued } from '../app/js/core/markup.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = path.join(root, 'content'), out = path.join(root, 'app', 'data');
const read = f => fs.readFileSync(path.join(content, f), 'utf8');
const RUNS = ['green', 'blue', 'black', 'double'];

const errors = [], warnings = [];
const overrides = parsePronunciation(read('pronunciation.txt')), joins = parseJoins(read('pronunciation.txt'));
const sounds = parseSounds(read('sounds.txt'));
const pron = {};
const say = (word, where) => {
  const w = word.toLowerCase();
  if (w in pron || overrides[w]?.arpa === '-') return; // '-' marks a word that is not English
  const arpa = pronounce(w, dictionary, overrides);
  if (!arpa) { errors.push(`${where}: no pronunciation for "${w}" (add it to content/pronunciation.txt)`); pron[w] = ''; return; }
  if (!oneStress(arpa)) errors.push(`${where}: "${w}" has two main stresses in the dictionary, ${arpa} (choose one in content/pronunciation.txt)`);
  const o = overrides[w], whole = joined(w, arpa, joins, x => pronounce(x, dictionary, overrides));
  pron[w] = o?.other ? [whole, o.other, ...[o.note, o.own].filter(Boolean)] : whole;
};
/** The first reading of a word, without the mark of where the second part of it begins. */
const saidAs = w => [].concat(pron[w] ?? '')[0].replace(' . ', ' ');

const segments = [], units = [], seen = new Map(), taught = new Map();
for (const run of RUNS) {
  const dir = path.join(content, run);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
    const name = `${run}/${file}`;
    const parsed = parseUnits(read(name), name);
    errors.push(...parsed.errors);
    if (!parsed.segment) errors.push(`${name}: missing "@ English | Português" title line`);
    const key = `${run}-${file.slice(0, 2)}`;
    segments.push({ key, run, ...parsed.segment, units: parsed.units.map(u => u.id) });
    for (const u of parsed.units) {
      if (seen.has(u.id)) errors.push(`${u.at}: ${u.id} already exists at ${seen.get(u.id)}`);
      seen.set(u.id, u.at);
      errors.push(...validateUnit(u, { sounds: new Set(Object.keys(sounds)) }).map(e => `${u.at} ${e}`));
      for (const w of collectWords(u)) say(w, u.id);
      for (const k of unheard(u.sound ?? {}, saidAs)) errors.push(`${u.at} ${u.id} sound: "${k}" is not in its words nor in its line`);
      for (const w of u.words) if (unsettled(pron[w.w.toLowerCase()], w.pos)) errors.push(`${u.at} ${u.id}: "${w.w}" is a ${w.pos} here, and content/pronunciation.txt does not say which of its two readings that is`);
      for (const w of u.words) { if (taught.has(w.w)) warnings.push(`"${w.w}" is taught in ${taught.get(w.w)} and ${u.id}`); else taught.set(w.w, u.id); }
      units.push({ ...u, run, segment: key });
    }
  }
}
for (const s of Object.values(sounds)) {
  for (const w of [...s.words, ...(s.pairs ?? []).flat(), s.line]) for (const x of w.toLowerCase().match(/[a-z']+/g)) say(x, `sound ${s.id}`);
  for (const p of alike(s, saidAs)) errors.push(`sound ${s.id}: nothing to hear between "${p.join('" and "')}"`);
}
// The guide: verbs, places, tenses, and every unit under a subject.
const ids = units.map(u => u.id), { groups: verbs, errors: e1 } = parseVerbs(read('verbs.txt')), { places, errors: e2 } = parsePlaces(read('places.txt')), { tenses, errors: e3 } = parseTenses(read('tenses.txt'), ids), { topics, errors: e4 } = parseTopics(read('topics.txt'), ids);
errors.push(...e1, ...e2, ...e3, ...e4);
const lists = fs.readdirSync(path.join(content, 'lists')).filter(f => f.endsWith('.txt')).sort().flatMap(f => { const got = parseLists(read(`lists/${f}`), f, ids); errors.push(...got.errors); return got.lists; });
const itemsOf = l => l.groups.flatMap(g => g.items);
const { shelves, errors: e5 } = parseShelves(read('shelves.txt'), lists.map(l => l.key));
errors.push(...e5);
for (const l of lists) for (const x of itemsOf(l)) for (const w of `${bare(x.en)} ${bare(unclued(x.ex ?? ''))}`.match(/[A-Za-z]+(?:'[a-z]+)?/g)) say(w, `list ${l.key}, ${bare(x.en)}`);
for (const v of verbs.flatMap(g => g.verbs)) {
  for (const w of [v.b, ...v.p.split('/'), ...v.pp.split('/')]) say(w, 'verbs.txt');
  for (const w of v.second ?? []) if (!Array.isArray(pron[w.split(':')[1]])) errors.push(`verbs.txt: "${w.split(':')[1]}" has one reading only, and "~" asks for the second`);
}
for (const t of [...places.map(p => bare(p.ex)), ...Object.values(tenses).flatMap(t => t.ex.map(e => e.en))]) for (const w of t.match(/[A-Za-z]+(?:'[a-z]+)?/g)) say(w, 'the guide');

// The pages about be, do, have, to and the modals.
const helpers = parseHelpers(read('helpers.txt'), 'helpers.txt');
errors.push(...helpers.errors, ...validateHelpers(helpers, ids, HELPERS.map(x => x.key)));
for (const w of helperWords(helpers)) say(w, 'helpers.txt');
for (const { key, page } of HELPERS) if (!helpers.words.some(w => w.key === page)) errors.push(`helpers.txt: the bench sends "${key}" to a page that is not there: ${page}`);

// Conversations that belong to no unit.
const free = parseFree(read('free.txt'));
errors.push(...free.errors);
for (const w of freeWords(free)) say(w, 'free.txt');

// In the order the learner meets them.
const books = Object.fromEntries([...new Set(units.flatMap(u => u.refs.map(r => r.book)))].filter(k => fs.existsSync(path.join(content, 'books', `${k}.json`))).map(k => [k, JSON.parse(read(`books/${k}.json`))]));
const { errors: wrong, loose } = checkBooks(units, books);
errors.push(...wrong);
// The last level goes beyond the books, so by then nothing in them may be left out.
if (loose.length && units.some(u => u.run === 'double')) errors.push(`parts of the books in no unit: ${loose.join(', ')}`);

// Every section of the books needs an activity that teaches it, and every unit its reasons.
const owned = checkCovers(units, books), noWhy = units.filter(u => !u.why).map(u => u.id);
errors.push(...owned.errors);
if (owned.loose.length) errors.push(`${owned.loose.length} sections of the books taught in no activity: ${owned.loose.join(', ')}`);
if (noWhy.length) errors.push(`${noWhy.length} units without ~why: ${noWhy.join(' ')}`);

// The English inside the explanations in Portuguese.
const { errors: e6, ...tongues } = parseTongues(read('tongues.txt'));
errors.push(...e6);
const portuguese = new Set([...units.flatMap(u => [...u.say.map(s => s.pt), ...(u.why?.uses ?? []).map(x => x.pt), ...u.words.map(w => w.pt)]), ...lists.flatMap(l => itemsOf(l).map(x => x.tr))].flatMap(s => s?.toLowerCase().match(/\p{L}+(?:-\p{L}+)*/gu) ?? []));
const { isEnglish, undecided } = dictionaryOf({ course: w => !!pron[w], english: w => w in dictionary, portuguese });
const told = setApart(marker({ isEnglish, ...tongues }));
// A mark written by hand is only for a text that the pages draw with it.
const plainly = setApart(s => s.replace(/\*([^*]+)\*/g, '$1'));
const everything = f => ({ units: units.map(f.unit), segments: segments.map(f.segment), verbs: verbs.map(f.family), places: places.map(f.place), tenses: Object.fromEntries(Object.entries(tenses).map(([k, t]) => [k, f.tense(t)])), topics: topics.map(f.topic), lists: lists.map(f.list), sounds: Object.fromEntries(Object.entries(sounds).map(([k, s]) => [k, f.sound(s)])), door: helpers.door && f.helper(helpers.door), helpers: helpers.words.map(f.helper) });
for (const stray of JSON.stringify([everything(plainly), free]).match(/"[^"]*\*[^"]*"/g) ?? []) errors.push(`an asterisk where the page does not draw it, or without its pair: ${stray.slice(0, 120)}`);
/** What the pages show, with the English marked. */
const set = everything(told);
if (undecided.size) errors.push(`words that the course says in English and in Portuguese, and that tongues.txt has in no list: ${[...undecided].join(' ')}`);

if (process.argv.includes('--warnings')) for (const w of warnings) console.log(`warning: ${w}`);
if (errors.length) {
  console.error(errors.slice(0, 80).join('\n'));
  console.error(`\n${errors.length} problem(s). Nothing was written.`);
  process.exit(1);
}

const rows = list => `[\n${list.map(x => JSON.stringify(x)).join(',\n')}\n]\n`;
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'units'), { recursive: true });
const write = (f, text) => fs.writeFileSync(path.join(out, f), text);
for (const s of segments) write(`units/${s.key}.json`, rows(set.units.filter(u => u.segment === s.key).map(({ at, run, segment, ...u }) => u)));
write('index.json', rows([
  ...set.segments.map(s => ({ type: 'segment', ...s })),
  ...set.units.map((u, i) => ({ type: 'unit', id: u.id, n: i + 1, level: u.level, title: u.title, pt: u.pt, goal: u.goal, run: u.run, segment: u.segment, refs: u.refs })),
  ...shelves.flatMap(s => s.lists.map(k => set.lists.find(l => l.key === k)).map(l => ({ type: 'list', shelf: s.name, key: l.key, name: l.name, lead: l.lead, count: itemsOf(l).length }))),
  ...set.topics.map(t => ({ type: 'topic', ...t })),
  { type: 'door', title: set.door.title, about: set.door.about },
  ...set.helpers.map(w => ({ type: 'helper', key: w.key, name: w.name, job: w.job, pt: w.pt, forms: [...w.forms, ...w.short], units: w.units })),
]));
write('pron.json', `{\n${Object.keys(pron).sort().map(w => `${JSON.stringify(w)}:${JSON.stringify(pron[w])}`).join(',\n')}\n}\n`);
write('sounds.json', rows(Object.values(set.sounds)));
fs.mkdirSync(path.join(out, 'lists'));
for (const l of set.lists) write(`lists/${l.key}.json`, `${JSON.stringify(l)}\n`);
write('guide.json', `${JSON.stringify({ verbs: set.verbs, places: set.places, tenses: set.tenses })}\n`);
write('helpers.json', `${JSON.stringify({ door: set.door, words: set.helpers })}\n`);
write('talks.json', rows(units.map(u => ({ u: u.id, ...u.role }))));
write('free.json', `${JSON.stringify({ scenes: free.scenes, partners: free.partners })}\n`);
write('shelf.json', rows(set.units.flatMap(u => (u.covers ?? []).flatMap(c => c.at.map(at => ({ at, u: u.id, t: c.pt }))))));
write('find.json', rows([
  ...set.units.map(u => ({ k: 'unit', at: u.id, t: u.title, s: u.pt })),
  ...helperRows({ door: set.door, words: set.helpers }),
  ...topicRows(set.topics), ...listRows(set.lists), ...pageRows(),
  ...set.units.flatMap(u => (u.why?.asks ?? []).map((a, i) => ({ k: 'ask', at: u.id, i, t: a.q }))),
  ...set.units.flatMap(u => (u.why?.uses ?? []).map((x, i) => ({ k: 'use', at: u.id, i, t: x.form, s: x.when }))),
  ...units.flatMap(u => u.words.map(w => ({ k: 'word', at: u.id, t: w.w, s: w.pt }))),
  ...verbs.flatMap(g => g.verbs.map(v => ({ k: 'verb', at: v.b, t: `${v.b}, ${v.p}, ${v.pp}`, s: v.pt }))),
  ...Object.entries(set.tenses).map(([k, t]) => ({ k: 'tense', at: k, t: k.replaceAll('-', ' '), s: `${t.pt}: ${t.when}` })),
  ...Object.values(set.sounds).map(x => ({ k: 'sound', at: x.id, t: x.name, a: x.also })),
  ...places.map(x => ({ k: 'place', at: x.w, t: x.w, s: x.pt })),
  ...set.lists.flatMap(l => itemsOf(l).map(x => ({ k: 'list', at: l.key, t: bare(x.en), s: x.pt }))),
  ...free.scenes.map(x => ({ k: 'free', at: x.key, t: x.name, s: x.about })),
]));
write('books.json', `{\n${Object.entries(books).map(([k, b]) => `${JSON.stringify(k)}:${JSON.stringify(b)}`).join(',\n')}\n}\n`);
const kb = f => Math.round(fs.statSync(path.join(out, f)).size / 1024);
console.log(`${units.length} units in ${segments.length} segments, ${Object.keys(pron).length} words, ${warnings.length} repeated words; pron ${kb('pron.json')} KB, books ${kb('books.json')} KB, search ${kb('find.json')} KB, guide ${kb('guide.json')} KB, helpers ${kb('helpers.json')} KB${loose.length ? `; ${loose.length} parts of the books still in no unit` : ''}`);
