// Finding out what the learner already uses: three questions from each unit, without hints. Nothing in the lessons changes.
import { fromItem, loose, shuffle } from './steps.js';
import { gapsIn } from './markup.js';
import { write } from './progress.js';

/** Right answers in a row that show a unit is in use. */
const ENOUGH = 3;
const keyOf = unit => `${unit}:probe`;
const kept = (state, unit) => state.mine[keyOf(unit)];

/** One mark for each answer: '1' right, 's' right by the learner's word, '0' missed. */
export const probeMarks = (state, unit) => kept(state, unit)?.c ?? '';

/** 'solid' when nothing was missed, 'weak' when something was, 'begun' while there is not enough to tell, 'none' before the first answer. */
export function probeStatus(state, unit) {
  const marks = probeMarks(state, unit);
  return marks.includes('0') ? 'weak' : marks.length >= ENOUGH ? 'solid' : marks ? 'begun' : 'none';
}

/** The question of one item, under the name the memory gives to it. A sentence comes with its meaning in sight. */
function ask(u, item) {
  if (item[0] !== 's') return fromItem(u, item);
  const s = u.say[item.slice(1)];
  return s && loose('', { k: 'gap', stem: gapsIn(s.target) }, { label: 'Complete a frase', ctx: { pt: s.pt }, mem: `${u.id}:${item}` });
}

const words = text => text.split(/\s+/).filter(t => /\w/.test(t)).length;
/** One or two gaps, and enough around them to know what is missing. */
function clear(target) {
  const parts = gapsIn(target), gaps = parts.filter(Array.isArray), around = words(parts.filter(p => !Array.isArray(p)).join(' '));
  return gaps.length <= 2 && around >= 2 && gaps.every(g => !g[0].startsWith("'") && words(g[0]) <= 3);
}

/** A sentence, a question about the rule and a common mistake. Each round moves on to the next of each. */
function itemsOf(u, round) {
  const turn = (items, name, ...better) => {
    const found = better.map(good => items.filter(good)).find(x => x.length) ?? items;
    return shuffle(found, `${u.id}${name}`)[(round - 1) % found.length].item;
  };
  return [turn(u.say.map((s, i) => ({ item: `s${i}`, s })), 'say', x => clear(x.s.target)),
    turn(u.teach.flatMap((t, i) => t.qs.map((q, j) => ({ item: `t${i}.${j}`, q }))), 'rule', x => x.q.k === 'gap' || x.q.k === 'full', x => x.q.k !== 'pick'),
    turn(u.watch.map((_, i) => ({ item: `x${i}` })), 'watch')];
}

function actsOf(u, items, round) {
  return items.map((item, i) => ({ ...ask(u, item), id: `${u.id}:probe${round}.${i}`, unit: u.id, step: 'grammar', mode: 'test',
    /** Keeps the answer. The same question again replaces it, and what came after it. */
    keep(state, code, answer) {
      const old = kept(state, u.id), same = old?.r === round ? old : { a: [], c: '' };
      return write(state, keyOf(u.id), { r: round, q: items.slice(0, i + 1), a: [...same.a.slice(0, i), answer], c: same.c.slice(0, i) + code });
    },
    /** After a miss, the rest of the unit has nothing to add. */
    over: state => kept(state, u.id)?.r === round && probeStatus(state, u.id) === 'weak',
  }));
}

export const probeOf = (u, round) => actsOf(u, itemsOf(u, round), round);

/** What was answered about a unit the last time: the question, the answer ('' for "I do not know yet") and what it was worth. */
export function probeAnswers(state, u) {
  const p = kept(state, u.id);
  return p ? actsOf(u, p.q, p.r).map((act, i) => ({ act, answer: p.a[i], mark: p.c[i], ok: p.c[i] !== '0' })).filter(r => r.act.q) : [];
}

/** Each subject has rounds, so that all of it can be asked again. */
export const roundOf = (state, subject) => state.mine[`sonda:${subject}`] ?? 1;
export const askAgain = (state, subject, ids) => write(state, `sonda:${subject}`, Math.max(roundOf(state, subject), ...ids.map(id => kept(state, id)?.r ?? 0)) + 1);

/** The units this round still has something to ask about, in order. */
export const toAsk = (state, ids, round) => ids.filter(id => (kept(state, id)?.r ?? 0) < round || !['solid', 'weak'].includes(probeStatus(state, id)));

/** The questions of these units, each from where it stopped. `again` asks about a unit anew, whatever the round. */
export function probeDrill(units, state, round, { again = false } = {}) {
  return units.flatMap(u => {
    const p = kept(state, u.id), now = Math.max(round, (p?.r ?? 0) + (again ? 1 : 0));
    return probeOf(u, now).slice(p?.r === now ? p.c.length : 0).filter(a => !a.over(state));
  });
}
