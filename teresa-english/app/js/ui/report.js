// What the learner sees at the end of a step and at the end of a unit.
import { h, icon, button } from './dom.js';
import { en, verdict, fixList } from './parts.js';
import { STEPS, stepOf } from '../core/plan.js';
import { unitReport, mastery } from '../core/progress.js';
import { startAttempt, submit, solutionOf } from '../core/attempt.js';
import { isWord } from '../data.js';

export const STATUS = { solid: ['check', 'Domino'], weak: ['again', 'Preciso reforçar'], none: ['', 'Sem avaliação'] };
export const statusTag = status => h('span', { class: `tag ${status}` }, STATUS[status][0] && icon(STATUS[status][0]), STATUS[status][1]);

export function stepEnd({ state, unit, step, next, detour, onNext, onMore, onBack }) {
  const s = stepOf(step), n = next && stepOf(next), ev = state.units[unit.id]?.steps[step]?.ev ?? '';
  return h('div', { class: 'act' },
    h('div', { class: 'act-head' }, h('h2', { tabIndex: -1 }, `${s.en}: fim da etapa`), statusTag(mastery(ev))),
    detour ? h('p', {}, 'Seu ponto de retomada continua onde você o deixou.') : n && h('p', {}, `A próxima etapa é ${n.en}: ${n.pt.toLowerCase()}. Ela espera por você, agora ou quando quiser voltar.`),
    h('div', { class: 'row' },
      detour ? button('Voltar para a aula', { kind: 'main', on: onBack }) : n && button(`Começar ${n.en}`, { kind: 'main', on: onNext }),
      button(step === 'review' ? 'Revisar mais' : `Aprofundar ${s.en}`, { icon: 'again', on: onMore })));
}

const askedOf = q => (q.k === 'gap' ? q.stem.map(p => (Array.isArray(p) ? '____' : p)).join('') : q.stem || q.pieces?.join(' / ') || '');

function testRows(acts, answers) {
  return acts.filter(a => a.kind === 'question' && answers[a.id] !== undefined).map(a => {
    const at = submit(startAttempt(a.q, { mode: 'test', isWord }), answers[a.id]);
    const own = Array.isArray(at.answer) ? at.answer.join(' / ') : at.answer;
    return h('li', {}, h('p', {}, a.q.instr && `${a.q.instr}: `, en(askedOf(a.q))),
      verdict(at.ok ? 'right' : 'miss', at.ok ? 'Certo' : 'Para rever', fixList([['Sua resposta', own], !at.ok && ['Resposta', solutionOf(a.q)]]), a.q.why && h('p', {}, a.q.why)));
  });
}

const CLOSING = {
  open: 'A próxima unidade só abre quando você autorizar. Se preferir, reforce antes o que ainda não está firme.',
  closed: 'Você já encerrou esta unidade.',
  last: 'Esta é a última unidade da montanha. Encerre quando estiver satisfeito com ela.',
  lastClosed: 'Você encerrou a última unidade da montanha. As quatro pistas continuam abertas, e REVISAR traz o que ainda não está firme.',
};

/** Three lists, the test itself, and the only button that opens the next unit. */
export function unitEnd({ state, unit, acts, next, onNext, onClose, onReinforce, onStep }) {
  const report = unitReport(state, unit.id);
  const group = (status, empty) => {
    const rows = report.filter(r => r.status === status);
    return h('div', { class: 'part' }, h('h3', {}, statusTag(status)), rows.length ? h('ul', { class: 'row' }, rows.map(r => h('li', {}, button(stepOf(r.step).en, { on: () => onStep(r.step) })))) : h('p', { class: 'muted' }, empty));
  };
  const rows = testRows(acts, state.mine), closed = state.closed.includes(unit.id);
  return h('div', { class: 'act' },
    h('div', { class: 'act-head' }, h('h2', { tabIndex: -1 }, 'Avaliação da unidade'), en(unit.title)),
    h('p', {}, 'Isto vem do que você respondeu nesta unidade. Resposta com pista vale menos, e menos de três respostas não dizem nada: por isso algumas etapas ficam sem avaliação.'),
    group('solid', 'Nenhuma etapa ainda.'), group('weak', 'Nada pendente.'), group('none', 'Todas as etapas foram avaliadas.'),
    rows.length > 0 && h('section', { class: 'part' }, h('h3', {}, 'O teste, item por item'), h('ul', { class: 'errs' }, rows)),
    h('div', { class: 'fb' }, h('p', {}, CLOSING[next ? (closed ? 'closed' : 'open') : closed ? 'lastClosed' : 'last']),
      h('div', { class: 'row' }, next && button(closed ? 'Ir para a próxima unidade' : 'Autorizar a próxima unidade', { kind: 'main', on: onNext }), !next && !closed && button('Encerrar a unidade', { kind: 'main', on: onClose }), button('Reforçar as dificuldades', { icon: 'again', on: onReinforce })),
      next && h('p', { class: 'small' }, 'Depois desta: ', en(next.title), `, ${next.pt}.`)));
}

/** Dots of the 13 steps. */
export const stepList = (state, unitId, status, current, onStep) => h('ol', {}, STEPS.map(s => {
  const owed = state.pend.some(p => p.unit === unitId && p.step === s.key);
  const st = status(state, unitId, s.key) === 'done' && owed ? 'owed' : status(state, unitId, s.key);
  return h('li', {}, h('button', { type: 'button', 'aria-current': s.key === current ? 'step' : null, on: { click: () => onStep(s.key) } },
    h('span', { class: `dot ${st}` }, st === 'done' && icon('check')), h('span', {}, s.en, h('span', { class: 'visually-hidden' }, { done: ', concluída', part: ', em andamento', owed: ', com pendências', none: '' }[st]))));
}));
