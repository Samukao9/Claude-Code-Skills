// Reads what the guide has besides the units: irregular verbs by family, prepositions of place, what each tense is for, and the lists.
import { bare, gapsIn, unclued } from '../app/js/core/markup.js';
import { parseDrawing } from './parse.mjs';
import { textProblem, markProblem, questionProblems } from './validate.mjs';

const clean = s => s.trim().replace(/\s+/g, ' ');
/** Every line that is not empty nor a note, with its number. */
const linesOf = text => text.split('\n').map((l, i) => [clean(l), i + 1]).filter(([l]) => l && !l.startsWith('//'));

/** "= family | reason", and under it "go went gone | ir", with "/" between two forms of the same tense and "~" after the one that takes the second reading of its word ("read read~ read~"). */
export function parseVerbs(text) {
  const groups = [], errors = [], seen = new Set();
  for (const [line, n] of linesOf(text)) {
    const fail = m => errors.push(`verbs.txt:${n} ${m}`);
    const [left, right] = line.replace(/^= /, '').split(' | ').map(clean);
    if (!right) { fail('expected "a | b"'); continue; }
    if (line.startsWith('= ')) { groups.push({ name: left, why: right, verbs: [] }); continue; }
    const forms = left.split(' ');
    if (!groups.length) { fail('verb outside a family'); continue; }
    if (forms.length !== 3) { fail('expected the three forms of the verb'); continue; }
    const base = forms[0].replace('~', '');
    if (seen.has(base)) { fail(`"${base}" is here twice`); continue; }
    seen.add(base);
    const second = forms.flatMap((f, i) => f.split('/').filter(w => w.endsWith('~')).map(w => `${['b', 'p', 'pp'][i]}:${w.slice(0, -1)}`)), [b, p, pp] = forms.map(f => f.replaceAll('~', ''));
    groups.at(-1).verbs.push({ b, p, pp, pt: right, ...(second.length > 0 && { second }) });
  }
  return { groups, errors };
}

/** "in | dentro de | The boots are {in} the box. | As botas estão na caixa." */
export function parsePlaces(text) {
  const places = [], errors = [];
  for (const [line, n] of linesOf(text)) {
    const [w, pt, ex, tr] = line.split(' | ').map(clean);
    if (!tr) errors.push(`places.txt:${n} expected "word | meaning | sentence | translation"`);
    else if (!gapsIn(ex).some(Array.isArray)) errors.push(`places.txt:${n} no {mark} in the sentence`);
    else places.push({ w, pt, ex, tr });
  }
  return { places, errors };
}

/** "g001-g003 b001" is four units. */
export const unitsIn = list => list.split(' ').flatMap(r => {
  const [a, z = a] = r.split('-');
  return Array.from({ length: Math.max(1, z.slice(1) - a.slice(1) + 1) }, (_, i) => a[0] + String(+a.slice(1) + i).padStart(3, '0'));
});

/** "be | Be | ser e estar | g001-g003 b001 | verbo to be". The last part is optional: the names that other books give the subject. `ids` are all the units: each one has to be here once. */
export function parseTopics(text, ids) {
  const topics = [], errors = [], seen = new Set();
  for (const [line, n] of linesOf(text)) {
    const fail = m => errors.push(`topics.txt:${n} ${m}`);
    const [key, pt, about, list, also] = line.split(' | ').map(clean);
    if (!list) { fail('expected "key | name | about | units | other names"'); continue; }
    const units = unitsIn(list);
    for (const u of units) { if (!ids.includes(u)) fail(`no unit ${u}`); else if (seen.has(u)) fail(`${u} is here twice`); seen.add(u); }
    topics.push({ key, pt, about, units, ...(also && { also }) });
  }
  const left = ids.filter(id => !seen.has(id));
  if (left.length) errors.push(`topics.txt: units in no subject: ${left.join(' ')}`);
  return { topics, errors };
}

/** "Falando com as pessoas | frases perguntas" is a shelf of the guide. `keys` are all the lists: each one has to be on one shelf. */
export function parseShelves(text, keys) {
  const shelves = [], errors = [], seen = new Set();
  for (const [line, n] of linesOf(text)) {
    const fail = m => errors.push(`shelves.txt:${n} ${m}`);
    const [name, list] = line.split(' | ').map(clean);
    if (!list) { fail('expected "shelf | keys of the lists"'); continue; }
    const lists = list.split(' ');
    for (const k of lists) { if (!keys.includes(k)) fail(`no list ${k}`); else if (seen.has(k)) fail(`${k} is here twice`); seen.add(k); }
    shelves.push({ name, lists });
  }
  const left = keys.filter(k => !seen.has(k));
  if (left.length) errors.push(`shelves.txt: lists on no shelf: ${left.join(' ')}`);
  return { shelves, errors };
}

/** "# past-simple | passado simples | g011 b005", then "when:", "why:", "draw:" and "ex:" lines. */
export function parseTenses(text, ids) {
  const tenses = {}, errors = [];
  let t = null;
  for (const [line, n] of linesOf(text)) {
    const fail = m => errors.push(`tenses.txt:${n} ${m}`);
    if (line.startsWith('# ')) {
      const [key, pt, units] = line.slice(2).split(' | ').map(clean);
      if (!units) { fail('expected "# key | name | units"'); continue; }
      t = tenses[key] = { pt, units: units.split(' '), ex: [] };
      for (const u of t.units) if (!ids.includes(u)) fail(`no unit ${u}`);
      continue;
    }
    const [, k, v] = /^(when|why|draw|ex): (.+)$/.exec(line) ?? [];
    if (!t || !k) { fail('unreadable line'); continue; }
    if (k === 'ex') { const [en, pt] = v.split(' | ').map(clean); if (pt) t.ex.push({ en, pt }); else fail('example without translation'); }
    else if (k === 'draw') { t.draw = parseDrawing(v); if (!t.draw) fail('unreadable drawing'); }
    else t[k] = v;
  }
  for (const [k, x] of Object.entries(tenses)) for (const need of ['when', 'why', 'draw']) if (!x[need]) errors.push(`tenses.txt ${k}: missing ${need}`);
  return { tenses, errors };
}

/**
 * "# plurais | name | about | units" opens a list (and "| pt" at the end says that its clues are in Portuguese), "= group | reason" a group in it, and each line is one item:
 * "foot, {feet} | pé | My {feet} hurt. | Meus pés doem.", or only the first two parts. A fifth part has the wrong ways to write the sentence, with " / " between them.
 * "~also", under the name of the list, has the names that books and classes give it, and "~exact" says that its matter is the spelling.
 */
export function parseLists(text, file, ids) {
  const lists = [], errors = [];
  let list = null, group = null, seen;
  for (const [line, n] of linesOf(text)) {
    const fail = m => errors.push(`${file}:${n} ${m}`), parts = line.replace(/^[#=] /, '').split(' | ').map(clean);
    if (line.startsWith('# ')) {
      const [key, name, lead, units, clue] = parts;
      if (!units) { fail('expected "# key | name | about | units"'); continue; }
      if (clue && clue !== 'pt') fail(`the clues are in English, or in "pt", and not in "${clue}"`);
      lists.push(list = { key, name, lead, units: units.split(' '), ...(clue && { clue }), groups: [] });
      group = null; seen = new Set();
      for (const u of list.units) if (!ids.includes(u)) fail(`no unit ${u}`);
      continue;
    }
    if (line.startsWith('~also ')) { if (list) list.also = line.slice(6); else fail('the other names go under the name of a list'); continue; }
    if (line === '~exact') { if (list) list.exact = true; else fail('"~exact" goes under the name of a list'); continue; }
    if (line.startsWith('= ')) {
      const [name, why] = parts;
      if (!list || !why) { fail('expected "= group | reason" inside a list'); continue; }
      list.groups.push(group = { name, why, items: [] });
      continue;
    }
    if (!group) { fail('item outside a group'); continue; }
    const [en, pt, ex, tr, wrong, more] = parts, name = bare(en), not = wrong?.split(' / ').map(clean);
    if (!pt || more) { fail('expected "item | meaning | sentence | translation | wrong ways"'); continue; }
    if (ex && !tr) { fail('sentence without translation'); continue; }
    if (ex && !gapsIn(ex).some(Array.isArray)) fail('no {mark} in the sentence');
    if (seen.has(name)) fail(`"${name}" is here twice`);
    seen.add(name);
    // What is taught is American. Another accepted answer may be British.
    for (const s of [en, ex, ex && unclued(ex)]) { const problem = textProblem(s && bare(s)) || markProblem(s); if (problem) { fail(problem); break; } }
    if (ex) questionProblems({ k: 'gap', stem: gapsIn(ex) }).forEach(fail);
    if (not) {
      const right = bare(ex), letters = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      if (not.includes(right)) fail('a wrong way is the same as the right one');
      if (new Set(not).size < not.length) fail('the same wrong way is here twice');
      if (not.some(s => letters(s) !== letters(right))) fail('a wrong way has the same words, and only other marks or capitals');
    }
    group.items.push(ex ? { en, pt, ex, tr, ...(not && { not }) } : { en, pt });
  }
  for (const l of lists) for (const g of l.groups) if (!g.items.length) errors.push(`${file} ${l.key}, ${g.name}: empty group`);
  return { lists, errors };
}
