// Reads the short content format in content/**/*.txt. The format is described in content/FORMAT.md.

import { bare, gapsIn, spread } from '../app/js/core/markup.js';

const clean = s => s.trim().replace(/\s+/g, ' ');
const parts = (s, sep) => s.split(sep).map(clean).filter(Boolean);
/** "He {came|got} back. | He returned." are three answers: a bar inside braces divides a part of the sentence. */
const answersIn = s => parts(s, /\|(?![^{]*\})/).flatMap(spread);

/** One question line, without the leading "? ". */
export function parseQuestion(line) {
  const [body, hint, why] = line.split(' || ').map(clean);
  const q = {};
  let rest = body;
  const tag = /^\[([^\]]+)\]\s*/.exec(rest);
  if (tag) { q.instr = tag[1]; rest = rest.slice(tag[0].length); }
  if (rest.includes(' :: ')) {
    const [stem, options] = rest.split(' :: ');
    Object.assign(q, { k: 'pick', stem: clean(stem), options: parts(options, '|') });
  } else if (rest.includes(' => ')) {
    const [stem, answers] = rest.split(' => ');
    const list = answersIn(answers);
    if (q.instr === 'Ponha em ordem') Object.assign(q, { k: 'order', stem: '', pieces: parts(stem, '/'), answers: list, end: /[.!?]$/.exec(list[0])?.[0] ?? '' });
    else Object.assign(q, { k: 'full', stem: clean(stem), answers: list, ...(q.instr === 'Diga em inglês' && { lang: 'pt' }), ...(/^Escreva a forma/.test(q.instr) && { spell: true }) });
  } else if (/\{[^}]+\}/.test(rest)) {
    Object.assign(q, { k: 'gap', stem: gapsIn(rest) });
  } else return null;
  if (hint) q.hint = hint;
  if (why) q.why = why;
  return q;
}

function parseRef(s) {
  const m = /^(\w+) (\d+)$/.exec(s);
  if (m) return { book: m[1], unit: +m[2] };
  const a = /^azar c(\d+) p(A?\d+)(?:-(A?\d+))?(?: e(\d+)(?:-(\d+))?)?$/.exec(s);
  const page = p => (p[0] === 'A' ? p : +p);
  return a ? { book: 'azar', chapter: +a[1], pages: [page(a[2]), page(a[3] ?? a[2])], ...(a[4] && { ex: [+a[4], +(a[5] ?? a[4])] }) } : null;
}

/** Marks of a timeline: the kind, how many positions it takes, and what is left is its label. Now is 0. */
const MARKS = { now: 0, dot: 1, dots: 1, aim: 1, bar: 2, wave: 2, link: 2, box: 2 };
function parseMark(s) {
  const [k, ...rest] = s.split(' '), n = MARKS[k];
  if (n === undefined || rest.length < n) return null;
  const at = rest.slice(0, n).flatMap(x => x.split(',')).map(Number), text = rest.slice(n).join(' ');
  if (at.some(x => !Number.isFinite(x) || Math.abs(x) > 6)) return null;
  return { k, ...(k === 'dots' ? { at } : { ...(n > 0 && { a: at[0] }), ...(n > 1 && { b: at[1] }) }), ...(text && { text }) };
}
export function parseDrawing(s) {
  const [cap, items] = s.split(' :: ').map(clean);
  const marks = parts(items ?? '', ';').map(parseMark);
  return marks.length && marks.every(Boolean) ? { cap, items: marks } : null;
}

const KEYED = { sound: ['use', 'words', 'line'], role: ['you', 'they', 'goal', 'twist'] };
const HEADER = new Set(['refs', 'pt', 'goal', 'scene']);

/** How each kind of section reads one line into what is being built. */
export const SECTIONS = {
  teach(u, line, fail) {
    if (line.startsWith('? ')) {
      const block = u.teach.at(-1), q = parseQuestion(line.slice(2));
      if (!block) return fail('question before any idea');
      return q ? block.qs.push(q) : fail('unreadable question');
    }
    const [en, pt] = line.split(' || ').map(clean);
    u.teach.push({ en, ...(pt && { pt }), qs: [] });
  },
  covers(u, line, fail) {
    const [at, pt, where] = line.split(' | ').map(clean);
    if (!where) return fail('expected "book section, ... | topic | places"');
    u.covers.push({ at: parts(at, ','), pt, in: where.split(' ') });
  },
  why(u, line, fail) {
    const w = u.why;
    if (line.startsWith('= ')) {
      const [form, when, why, ex, pt, more] = line.slice(2).split(' | ').map(clean);
      return pt ? w.uses.push({ form, when, why, ex, pt, ...(more && { more }) }) : fail('expected "= form | when | why | example | português"');
    }
    if (line.startsWith('? ')) {
      const [q, a] = line.slice(2).split(' || ').map(clean);
      return a ? w.asks.push({ q, a }) : fail('expected "? question || answer"');
    }
    if (line.startsWith('! ')) { w.tip = line.slice(2); return; }
    if (line.startsWith('draw: ')) { const d = parseDrawing(line.slice(6)); return d ? (w.draw ??= []).push(d) : fail('unreadable drawing'); }
    if (line.startsWith('places: ')) { w.places = parts(line.slice(8), ','); return; }
    if (w.open) w.core[w.core.length - 1] += ` ${line}`; else w.core.push(line);
    w.open = true;
  },
  form(u, line) { u.form.push(line.split(' | ').map(clean)); },
  watch(u, line, fail) {
    const [body, why] = line.split(' :: ').map(clean);
    const [wrong, right] = body.split(' => ').map(clean);
    if (!right || !why) return fail('expected "wrong => right :: why"');
    u.watch.push({ wrong, right: answersIn(right), why });
  },
  usuk(u, line) { u.usuk = u.usuk ? `${u.usuk} ${line}` : line; },
  say(u, line, fail) {
    const [main, ...alt] = line.split(' == ').map(clean);
    const [target, pt] = main.split(' | ').map(clean);
    if (!pt) return fail('expected "English | português"');
    u.say.push({ en: bare(target), target, pt, ...(alt.length && { alt }) });
  },
  words(u, line, fail) {
    const [w, pos, def, pt, ex, more] = line.split(' | ').map(clean);
    if (!ex) return fail('expected "word | class | definition | português | example"');
    u.words.push({ w, pos, def, pt, ex, ...(more && { more }) });
  },
  talk(u, line, fail) {
    if (line.startsWith('? ')) return pushQuestion(u.talk.qs, line, fail);
    const m = /^(\p{Lu}[\p{L}\d' .-]{0,24}): (.+)$/u.exec(line);
    return m ? u.talk.lines.push([m[1], m[2]]) : fail('expected "Name: line"');
  },
  read(u, line, fail) {
    if (line.startsWith('? ')) return pushQuestion(u.read.qs, line, fail);
    if (u.read.open) u.read.text[u.read.text.length - 1] += ` ${line}`;
    else u.read.text.push(line);
    u.read.open = true;
  },
  sound(u, line, fail) { keyed(u.sound, 'sound', line, fail); },
  role(u, line, fail) { return line.startsWith('> ') ? u.role.lines.push(line.slice(2)) : keyed(u.role, 'role', line, fail); },
  write(u, line) {
    if (line.startsWith('- ')) u.write.checks.push(line.slice(2));
    else u.write.prompt = u.write.prompt ? `${u.write.prompt} ${line}` : line;
  },
  think(u, line) { u.think.push(line); },
  test(u, line, fail) {
    if (line.startsWith('open: ')) u.test.open = line.slice(6);
    else if (line.startsWith('? ')) pushQuestion(u.test.qs, line, fail);
    else fail('expected "? question" or "open: task"');
  },
};

export const EMPTY = {
  covers: () => [], why: () => ({ core: [], uses: [], asks: [] }),
  teach: () => [], form: () => [], watch: () => [], usuk: () => '', say: () => [], words: () => [], think: () => [],
  talk: title => ({ title, lines: [], qs: [] }), read: title => ({ title, text: [], qs: [] }),
  sound: () => ({}), role: () => ({ lines: [] }), write: () => ({ prompt: '', checks: [] }), test: () => ({ qs: [] }),
};

function pushQuestion(list, line, fail) {
  const q = parseQuestion(line.slice(2));
  return q ? list.push(q) : fail('unreadable question');
}

function keyed(target, section, line, fail) {
  const m = /^(\w+): (.+)$/.exec(line);
  if (!m || !KEYED[section].includes(m[1])) return fail(`expected one of ${KEYED[section].join(', ')}`);
  target[m[1]] = section === 'sound' && m[1] !== 'line' ? parts(m[2], ',') : clean(m[2]);
}

/** @returns {{units: object[], errors: string[], segment: {en: string, pt: string} | null}} */
export function parseUnits(text, file = 'content') {
  const units = [], errors = [];
  let u = null, section = null, segment = null;
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = clean(raw);
    const fail = why => { errors.push(`${file}:${i + 1}: ${why}: ${line.slice(0, 80)}`); };
    if (!line) { for (const x of [u?.read, u?.why]) if (x) x.open = false; return; }
    if (line.startsWith('//')) return;
    if (line.startsWith('@ ') && !u) {
      const [en, pt] = line.slice(2).split(' | ').map(clean);
      segment = { en, pt };
      return;
    }
    if (line.startsWith('# ')) {
      const [id, level, ...title] = line.slice(2).split(' | ').map(clean);
      u = { id, level, title: title.join(' | '), refs: [], teach: [], form: [], watch: [], say: [], words: [], think: [], at: `${file}:${i + 1}` };
      section = null;
      units.push(u);
      return;
    }
    if (!u) return fail('text before the first unit');
    if (line.startsWith('~')) {
      const [, name, title = ''] = /^~(\w+)\s*(.*)$/.exec(line) ?? [];
      if (!SECTIONS[name]) { section = 'unknown'; return fail('unknown section'); }
      section = name;
      u[name] = EMPTY[name](title);
      return;
    }
    if (section === 'unknown') return;
    if (section) return void SECTIONS[section](u, line, fail);
    const m = /^(\w+): (.+)$/.exec(line);
    if (!m || !HEADER.has(m[1])) return fail('unknown header');
    if (m[1] !== 'refs') { u[m[1]] = m[2]; return; }
    for (const r of parts(m[2], ';')) { const ref = parseRef(r); ref ? u.refs.push(ref) : fail(`unknown reference "${r}"`); }
  });
  for (const u of units) for (const x of [u.read, u.why]) if (x) delete x.open;
  return { units, errors, segment };
}
