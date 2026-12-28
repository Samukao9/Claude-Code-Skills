// Everything the app remembers about the learner. Plain data in, plain data out.
import { STEPS, stepIndex, stepOf } from './plan.js';
import { touch } from './memory.js';

const WEIGHT = { 1: 1, 2: 0.6, s: 0.8, 0: 0, n: 0 };
const KEPT = 20;

export const newState = () => ({ v: 1, clock: 0, pos: null, units: {}, closed: [], mem: {}, errors: [], words: [], pend: [], mine: {}, learner: null });

/** Judged by the last ten answers. Fewer than three is not enough to say anything. */
export function mastery(ev) {
  const last = [...ev].slice(-10);
  if (last.length < 3) return 'none';
  return last.reduce((sum, c) => sum + WEIGHT[c], 0) / last.length >= 0.8 ? 'solid' : 'weak';
}

/** Something left for later: a skipped activity, or an item nobody could read. */
export const owe = (state, { unit, step, id, why }) => ({ ...state, pend: [...state.pend.filter(p => p.id !== id), { unit, step, id, why, at: state.clock }] });
export const pending = state => state.pend.filter(p => !p.gone);
/** What is taken off the list stays marked, or another device would bring it back. The same goes for an erased text. */
export const dropPending = (state, id) => ({ ...state, pend: state.pend.map(p => (p.id === id ? { ...p, gone: true } : p)) });
export const write = (state, key, value) => ({ ...state, mine: { ...state.mine, [key]: value === '' ? null : value ?? null } });

/**
 * `code`: 1 first try, 2 with help, 0 missed, s and n marked by the learner, k skipped, - only read.
 * Without `id` it is extra practice: it counts as evidence, not as a lesson activity.
 * @param {{unit: string, step: string, id: string|null, code: string, mem?: string, why?: string}} r
 */
export function record(state, { unit, step, id, code, mem, why }) {
  const skipped = code === 'k', silent = skipped || code === '-';
  const clock = state.clock + (silent ? 0 : 1);
  const u = state.units[unit] ?? { steps: {} };
  const s = u.steps[step] ?? { done: [], ev: '' };
  const done = !id || s.done.includes(id) ? s.done : [...s.done, id];
  return {
    ...state,
    clock,
    units: { ...state.units, [unit]: { ...u, steps: { ...u.steps, [step]: { ...s, done, ev: silent ? s.ev : (s.ev + code).slice(-KEPT) } } } },
    mem: mem && !silent ? touch(state.mem, mem, code, clock) : state.mem,
    pend: skipped ? owe(state, { unit, step, id, why }).pend : state.pend.filter(p => p.id !== id),
  };
}

/** An answer that the app refused and that turned out to be right: its mark takes the place of the last miss of the step. */
export function amend(state, { unit, step, id, answer, code }) {
  const u = state.units[unit], s = u?.steps[step], i = s?.ev.lastIndexOf('0') ?? -1, next = write(state, `${id}:ok`, { a: answer, c: code });
  return i < 0 ? next : { ...next, units: { ...state.units, [unit]: { ...u, steps: { ...u.steps, [step]: { ...s, ev: s.ev.slice(0, i) + code + s.ev.slice(i + 1) } } } } };
}
/** What `amend` left for this answer. Another answer to the same question has nothing. */
export const amended = (state, id, answer) => { const kept = state.mine[`${id}:ok`]; return kept && String(kept.a) === String(answer) ? kept.c : undefined; };

export function unitReport(state, unit) {
  return STEPS.map(({ key }) => {
    const ev = state.units[unit]?.steps[key]?.ev ?? '';
    return { step: key, status: mastery(ev), n: ev.length };
  });
}

/** The same step of every unit, added up. `share` is how much came out, counting help as part. */
export function skillReport(state) {
  return STEPS.map(({ key }) => {
    const ev = Object.values(state.units).map(u => u.steps[key]?.ev ?? '').join('');
    return { step: key, n: ev.length, share: ev ? Math.round((100 * [...ev].reduce((sum, c) => sum + WEIGHT[c], 0)) / ev.length) / 100 : 0 };
  });
}

/** The pass of the mountain: one stamp for each stretch of the runs. */
export const passOf = (state, segments) => segments.map(x => { const done = x.units.filter(id => state.closed.includes(id)).length; return { ...x, done, full: done === x.units.length }; });

export function addError(state, { unit, mine, fix, natural, why, tag }) {
  const key = tag ?? fix.toLowerCase();
  const old = state.errors.find(e => e.tag === key);
  const next = { unit, mine, fix, ...(natural && { natural }), why, tag: key, n: (old?.n ?? 0) + 1, fixed: 0, open: true, at: state.clock };
  return { ...state, errors: [next, ...state.errors.filter(e => e !== old)] };
}

/** The latest mistakes first, one entry for each. */
export function sortErrors(errors) {
  const byTag = new Map();
  for (const e of errors) if (!(byTag.get(e.tag)?.n > e.n)) byTag.set(e.tag, e);
  return [...byTag.values()].sort((a, b) => (b.at ?? -1) - (a.at ?? -1));
}

export const sortPending = pend => [...pend].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));

export function settleError(state, tag, ok) {
  return {
    ...state,
    errors: state.errors.map(e => {
      if (e.tag !== tag) return e;
      const fixed = ok ? e.fixed + 1 : 0;
      return { ...e, fixed, open: fixed < 2 };
    }),
  };
}

const list = (items, none = 'nenhum') => (items.length ? items.join(', ') : none);

const idOf = (run, n) => run + String(n).padStart(3, '0');
/** Closed units in the order of the course, three or more in a row as "g001 a g116". */
function shortList(ids, index) {
  const runs = [];
  for (const id of [...Object.keys(index).filter(x => ids.includes(x)), ...ids.filter(x => !index[x])]) {
    const last = runs.at(-1)?.at(-1);
    if (last && id === idOf(last[0], +last.slice(1) + 1)) runs.at(-1).push(id); else runs.push([id]);
  }
  return runs.flatMap(r => (r.length > 2 ? `${r[0]} a ${r.at(-1)}` : r));
}
const longList = text => [...text.matchAll(/([a-z])(\d{3})(?:\s+a\s+\1(\d{3}))?/g)].flatMap(([, run, a, z = a]) => Array.from({ length: Math.max(0, z - a) + 1 }, (_, i) => idOf(run, +a + i)));

/** Short text to paste into another conversation. `next` names the next activity in words. */
export function registerText(state, index, { next = '' } = {}) {
  const { unit, step } = state.pos ?? {};
  const u = index[unit];
  const report = unit ? unitReport(state, unit) : [];
  const names = status => list(report.filter(r => r.status === status).map(r => stepOf(r.step).en));
  const open = state.errors.filter(e => e.open).slice(0, 12), oneLine = s => s.replace(/\s+/g, ' ').trim();
  return [
    'REGISTRO DA ASPEN',
    u ? `Unidade: ${u.id}, ${u.title}${u.book ? ` (${u.book})` : ''}` : 'Unidade: nenhuma iniciada',
    ...(u ? [`Etapa: ${stepIndex(step) + 1} de 13, ${stepOf(step).en}`] : []),
    `Unidades encerradas: ${list(shortList(state.closed, index), 'nenhuma')}`,
    `Domino: ${names('solid')}`,
    `Preciso reforçar: ${names('weak')}`,
    `Sem avaliação: ${names('none')}`,
    `Vocabulário: ${list(state.words.slice(-24))}`,
    'Erros recorrentes:',
    ...(open.length ? open.map(e => `- "${oneLine(e.mine)}" -> "${oneLine(e.fix)}" (${e.n}x)`) : ['- nenhum']),
    `Pendências: ${list([...new Set(pending(state).map(p => `${p.unit} ${stepOf(p.step)?.en ?? p.step}: ${p.why}`))], 'nenhuma')}`,
    `Próxima atividade: ${next || 'escolher a unidade'}`,
    '',
    'Para retomar: cole este registro em uma conversa nova e escreva CONTINUAR.',
  ].join('\n');
}

/** Reads a register back. Returns null when the text is not one. */
export function parseRegister(text, index) {
  const field = name => new RegExp(`^${name}:\\s*(.+)$`, 'mi').exec(text)?.[1].trim();
  const unit = /^([a-z]\d{3})\b/.exec(field('Unidade') ?? '')?.[1];
  if (!/REGISTRO DA (?:ASPEN|TERESA)/i.test(text) || !unit || !index[unit]) return null;
  const n = Number(/^(\d+) de 13/.exec(field('Etapa') ?? '')?.[1] ?? 1);
  const errors = [...text.matchAll(/^- "(.+)" -> "(.+)" \((\d+)x\)$/gm)].map(([, mine, fix, times]) => ({ mine, fix, n: +times }));
  return { pos: { unit, step: STEPS[n - 1]?.key ?? 'grammar', i: 0 }, closed: longList(field('Unidades encerradas') ?? ''), errors };
}

const allDone = state => new Set(Object.values(state.units).flatMap(u => Object.values(u.steps).flatMap(s => s.done)));
const union = (a, b) => [...new Set([...a, ...b])];

function mergeKeyed(a, b, pick) {
  const out = { ...a };
  for (const k of Object.keys(b)) out[k] = k in a ? pick(a[k], b[k]) : b[k];
  return out;
}

/** What the learner told about themselves, as it was saved last. The first versions of the app kept no time. */
const lastTold = (older, newer) => ((newer?.at ?? 0) >= (older?.at ?? 0) ? newer ?? older : older) ?? null;

/** Joins the progress of two devices. `saved` is when the learner last did something there; it only decides which resume point wins. */
export function mergeStates(a, b) {
  const [older, newer] = (a.saved ?? 0) > (b.saved ?? 0) ? [b, a] : [a, b];
  const units = mergeKeyed(older.units, newer.units, (x, y) => ({
    ...x, ...y,
    steps: mergeKeyed(x.steps, y.steps, (p, q) => ({ done: union(p.done, q.done), ev: q.ev.length >= p.ev.length ? q.ev : p.ev, ...((p.full || q.full) && { full: true }) })),
  }));
  const doneLater = allDone(newer);
  return {
    ...older, ...newer,
    pos: newer.pos ?? older.pos,
    learner: lastTold(older.learner, newer.learner),
    clock: Math.max(a.clock, b.clock),
    units,
    closed: union(older.closed, newer.closed),
    words: union(older.words, newer.words),
    mem: mergeKeyed(older.mem, newer.mem, (x, y) => (x.at > y.at ? x : y)),
    errors: sortErrors([...older.errors, ...newer.errors]),
    pend: sortPending([...newer.pend, ...older.pend.filter(p => !doneLater.has(p.id) && !newer.pend.some(x => x.id === p.id))]),
    mine: { ...older.mine, ...newer.mine },
    ...((older.prefs || newer.prefs) && { prefs: { ...older.prefs, ...newer.prefs } }),
  };
}
