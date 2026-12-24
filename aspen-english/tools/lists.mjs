// Reads the lists of the guide: irregular verbs by family, prepositions of place, and what each tense is for.
import { gapsIn } from '../app/js/core/markup.js';
import { parseDrawing } from './parse.mjs';

const clean = s => s.trim().replace(/\s+/g, ' ');
/** Every line that is not empty nor a note, with its number. */
const linesOf = text => text.split('\n').map((l, i) => [clean(l), i + 1]).filter(([l]) => l && !l.startsWith('//'));

/** "= family | reason", and under it "go went gone | ir", with "/" between two forms of the same tense. */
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
    if (seen.has(forms[0])) { fail(`"${forms[0]}" is here twice`); continue; }
    seen.add(forms[0]);
    groups.at(-1).verbs.push({ b: forms[0], p: forms[1], pp: forms[2], pt: right });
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

/** "be | Be | ser e estar | g001-g003 b001". `ids` are all the units: each one has to be here once. */
export function parseTopics(text, ids) {
  const topics = [], errors = [], seen = new Set();
  for (const [line, n] of linesOf(text)) {
    const fail = m => errors.push(`topics.txt:${n} ${m}`);
    const [key, pt, about, list] = line.split(' | ').map(clean);
    if (!list) { fail('expected "key | name | about | units"'); continue; }
    const units = list.split(' ').flatMap(r => {
      const [a, z = a] = r.split('-');
      return Array.from({ length: Math.max(1, z.slice(1) - a.slice(1) + 1) }, (_, i) => a[0] + String(+a.slice(1) + i).padStart(3, '0'));
    });
    for (const u of units) { if (!ids.includes(u)) fail(`no unit ${u}`); else if (seen.has(u)) fail(`${u} is here twice`); seen.add(u); }
    topics.push({ key, pt, about, units });
  }
  const left = ids.filter(id => !seen.has(id));
  if (left.length) errors.push(`topics.txt: units in no subject: ${left.join(' ')}`);
  return { topics, errors };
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
