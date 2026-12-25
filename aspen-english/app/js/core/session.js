// Where the learner is, where they go next, and what each command means.
import { STEPS, stepIndex } from './plan.js';
import { queue } from './memory.js';

export const COMMANDS = ['CONTINUAR', 'APROFUNDAR', 'REVISAR', 'SPEAKING', 'LISTENING', 'SHADOWING', 'TESTE', 'PROGRESSO', 'FINALIZAR'];

/** The command a message stands for, or null when it is a question to Aspen. */
export function commandOf(text) {
  const t = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}]+/gu, ' ').trim().toUpperCase();
  return COMMANDS.includes(t) ? t : null;
}

/** The resume point. `fresh` is there only when it had to be made up; true means there is no history at all. */
export function place(state, units) {
  if (state.pos && units.some(u => u.id === state.pos.unit)) return stepIndex(state.pos.step) < 0 ? { unit: state.pos.unit, step: 'grammar', i: 0 } : { ...state.pos };
  const first = units.find(u => !state.closed.includes(u.id)) ?? units[0];
  return { unit: first.id, step: 'grammar', i: 0, fresh: !state.pos && !state.closed.length };
}

export const doneIn = (state, unit, step) => new Set(state.units[unit]?.steps[step]?.done ?? []);

/** The activity of a pending item. The id can carry a note after a colon, as in an unreadable item of a book. */
export const actOf = (acts, id) => acts.find(a => a.id === id) ?? acts.find(a => id.startsWith(`${a.id}:`));

export function firstOpen(acts, done, from = 0) {
  let i = from;
  while (i < acts.length && done.has(acts[i].id)) i++;
  return i;
}

export function stepStatus(state, unit, step) {
  const s = state.units[unit]?.steps[step];
  return s?.full ? 'done' : s?.done.length ? 'part' : 'none';
}

export function finishStep(state, unit, step) {
  const u = state.units[unit] ?? { steps: {} };
  const s = u.steps[step] ?? { done: [], ev: '' };
  return { ...state, units: { ...state.units, [unit]: { ...u, steps: { ...u.steps, [step]: { ...s, full: true } } } } };
}

/** The next step that is not finished yet, or null after the last one. */
export function nextStepOf(state, unit, step) {
  return STEPS.slice(stepIndex(step) + 1).find(s => stepStatus(state, unit, s.key) !== 'done')?.key ?? null;
}

/** Only the learner calls this: it is the authorization to go on. */
export function closeUnit(state, unit, units) {
  const next = units[units.findIndex(u => u.id === unit) + 1];
  return {
    ...state,
    closed: [...new Set([...state.closed, unit])],
    pos: next ? { unit: next.id, step: 'grammar', i: 0 } : state.pos,
  };
}

/** What a review will bring: open mistakes and the items that most need it, from units `has` says are here. */
export function reviewPlan(state, has, { errors = 3, items = 8 } = {}) {
  const open = state.errors.filter(e => e.open).slice(0, errors).map(e => e.tag);
  const keys = queue(state.mem, state.clock, { atLeast: Infinity }).map(m => m.id).filter(id => !open.includes(id) && has(id.split(':')[0]));
  return { errors: open, keys: keys.slice(0, items) };
}
