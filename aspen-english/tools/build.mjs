// content/ -> app/data/. Stops at the first broken rule instead of shipping a doubtful lesson.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dictionary } from 'cmu-pronouncing-dictionary';
import { parseUnits } from './parse.mjs';
import { validateUnit, collectWords, checkBooks } from './validate.mjs';
import { pronounce, oneStress, parsePronunciation, parseSounds } from './pron.mjs';
import { toEntry } from '../app/js/core/phonetics.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = path.join(root, 'content'), out = path.join(root, 'app', 'data');
const read = f => fs.readFileSync(path.join(content, f), 'utf8');
const RUNS = ['green', 'blue', 'black', 'double'];

const errors = [], warnings = [];
const overrides = parsePronunciation(read('pronunciation.txt'));
const sounds = parseSounds(read('sounds.txt'));
const pron = {};
const say = (word, where) => {
  const w = word.toLowerCase();
  if (w in pron || overrides[w]?.arpa === '-') return; // '-' marks a word that is not English
  const arpa = pronounce(w, dictionary, overrides);
  if (!arpa) { errors.push(`${where}: no pronunciation for "${w}" (add it to content/pronunciation.txt)`); pron[w] = ''; return; }
  if (!oneStress(arpa)) errors.push(`${where}: "${w}" has two main stresses in the dictionary, ${arpa} (choose one in content/pronunciation.txt)`);
  const o = overrides[w];
  pron[w] = o?.other ? [arpa, o.other, o.note] : arpa;
};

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
      for (const w of u.words) { if (taught.has(w.w)) warnings.push(`"${w.w}" is taught in ${taught.get(w.w)} and ${u.id}`); else taught.set(w.w, u.id); }
      units.push({ ...u, run, segment: key });
    }
  }
}
for (const s of Object.values(sounds)) {
  for (const w of [...s.words, ...(s.pairs ?? []).flat(), s.line]) for (const x of w.toLowerCase().match(/[a-z']+/g)) say(x, `sound ${s.id}`);
  const ipa = w => w.split(' ').map(x => toEntry([].concat(pron[x.toLowerCase()])[0]).ipa).join(' ');
  for (const [a, b] of s.pairs ?? []) if (ipa(a).replace(/[ˈˌ]/g, '') === ipa(b).replace(/[ˈˌ]/g, '')) errors.push(`sound ${s.id}: "${a}" and "${b}" sound the same`);
}
// In the order the learner meets them.
const books = Object.fromEntries([...new Set(units.flatMap(u => u.refs.map(r => r.book)))].filter(k => fs.existsSync(path.join(content, 'books', `${k}.json`))).map(k => [k, JSON.parse(read(`books/${k}.json`))]));
const { errors: wrong, loose } = checkBooks(units, books);
errors.push(...wrong);
// The last level goes beyond the books, so by then nothing in them may be left out.
if (loose.length && units.some(u => u.run === 'double')) errors.push(`parts of the books in no unit: ${loose.join(', ')}`);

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
for (const s of segments) write(`units/${s.key}.json`, rows(units.filter(u => u.segment === s.key).map(({ at, run, segment, ...u }) => u)));
write('index.json', rows([
  ...segments.map(s => ({ type: 'segment', ...s })),
  ...units.map((u, i) => ({ type: 'unit', id: u.id, n: i + 1, level: u.level, title: u.title, pt: u.pt, goal: u.goal, run: u.run, segment: u.segment, refs: u.refs })),
]));
write('pron.json', `{\n${Object.keys(pron).sort().map(w => `${JSON.stringify(w)}:${JSON.stringify(pron[w])}`).join(',\n')}\n}\n`);
write('sounds.json', rows(Object.values(sounds)));
write('books.json', `{\n${Object.entries(books).map(([k, b]) => `${JSON.stringify(k)}:${JSON.stringify(b)}`).join(',\n')}\n}\n`);
const kb = f => Math.round(fs.statSync(path.join(out, f)).size / 1024);
console.log(`${units.length} units in ${segments.length} segments, ${Object.keys(pron).length} words, ${warnings.length} repeated words; pron ${kb('pron.json')} KB, books ${kb('books.json')} KB${loose.length ? `; ${loose.length} parts of the books still in no unit` : ''}`);
