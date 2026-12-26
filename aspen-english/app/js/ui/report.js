// What the learner sees at the end of a step and at the end of a unit.
import { h, icon, button } from './dom.js';
import { s as svg, tree, dice } from './art.js';
import { scenery, STEP_PLACE } from './vignettes.js';
import { en, mixed, verdict, fixList, waiting } from './parts.js';
import { STEPS, stepOf } from '../core/plan.js';
import { unitReport, mastery, pending, amended } from '../core/progress.js';
import { startAttempt, submit, solutionOf } from '../core/attempt.js';
import { shownOption } from '../core/markup.js';
import { judgePrompt, readJudge } from '../core/prompts.js';
import { aiReady, askFor, explainAi } from '../ai.js';
import { isWord } from '../data.js';

export const STATUS = { solid: ['check', 'Domino'], weak: ['again', 'Preciso reforçar'], none: ['', 'Sem avaliação'] };
export const statusTag = (status, [name, text] = STATUS[status]) => h('span', { class: `tag ${status}` }, name && icon(name), text);

export function stepEnd({ state, unit, step, next, detour, onNext, onMore, onBack }) {
  const s = stepOf(step), n = next && stepOf(next), ev = state.units[unit.id]?.steps[step]?.ev ?? '';
  const ahead = !detour && n && scenery(STEP_PLACE[next], { sky: document.documentElement.dataset.sky, w: 1000 });
  return h('div', { class: 'act' }, ahead && h('div', { class: 'ahead' }, ahead),
    h('div', { class: 'act-head' }, h('h2', { tabIndex: -1 }, `${s.en}: fim da etapa`), statusTag(mastery(ev))),
    detour ? h('p', {}, 'Seu ponto de retomada continua onde você o deixou.') : n && h('p', {}, `A próxima etapa é ${n.en}: ${n.pt.toLowerCase()}. Ela espera por você, agora ou quando quiser voltar.`),
    h('div', { class: 'row' },
      detour ? button('Voltar para a aula', { kind: 'main', on: onBack }) : n && button(`Começar ${n.en}`, { kind: 'main', on: onNext }),
      button(step === 'review' ? 'Revisar mais' : `Aprofundar ${s.en}`, { icon: 'again', on: onMore })));
}

const askedOf = q => (q.k === 'gap' ? q.stem.map(p => (Array.isArray(p) ? '____' : p)).join('') : q.stem || q.pieces?.join(' / ') || '');

/** A question answered without hints, with what was right. An empty answer means "I do not know yet", and the mark 's' is the learner's own word. `title` says how it went in other words. */
export function answered({ act: { q, ctx, why }, answer, ok, mark, title }, ...more) {
  const shown = s => (q.k === 'pick' && s ? shownOption(s) : s), own = shown(Array.isArray(answer) ? answer.join(' / ') : answer), asked = askedOf(q);
  return h('li', {}, h('p', {}, q.instr && mixed(`${q.instr}: `), q.lang === 'pt' ? h('span', { class: 'pt' }, asked) : en(asked)), ctx.pt && h('p', { class: 'muted' }, mixed(ctx.pt)),
    verdict(ok ? 'right' : 'miss', mark === 's' ? 'Contada como certa por você' : title ?? (ok ? 'Certo' : own ? 'Para rever' : 'Você ainda não sabia'), fixList([own && ['Sua resposta', own], !ok && ['Resposta', shown(solutionOf(q))]]), (q.why ?? why?.pt) && h('p', {}, mixed(q.why ?? why.pt)), more));
}

/**
 * For an answer that was refused: the learner says that it is also right. Aspen judges it when Claude is here; without Claude, the learner's word counts.
 * `accept` gets the mark to keep, '1' or 's'. A choice has one right option, and an answer that was not given has nothing to defend.
 */
export function defend({ act: { q, ctx }, answer, ok }, unit, accept) {
  if (ok || q.k === 'pick' || !String(answer)) return null;
  const words = Array.isArray(answer) ? q.stem.map(p => (Array.isArray(p) ? answer[q.stem.filter(Array.isArray).indexOf(p)] : p)).join('') : answer;
  const box = h('div', { class: 'row', 'aria-live': 'polite' }), again = () => button('Minha resposta também vale', { kind: 'quiet', on: plead });
  async function plead() {
    if (!aiReady()) { accept('s'); return; }
    const stopper = new AbortController();
    box.replaceChildren(waiting('A Aspen está avaliando a sua resposta', () => stopper.abort()));
    try {
      const j = await askFor(readJudge, judgePrompt({ q, answer: words, unit, shown: ctx }), { signal: stopper.signal });
      if (!box.isConnected) return;
      if (j.accept) accept('1'); else box.replaceChildren(h('p', {}, mixed(j.why)));
    } catch (e) { box.replaceChildren(h('p', {}, explainAi(e)), again()); }
  }
  box.append(again());
  return box;
}

const testRows = (state, unit, acts, onAccept) => acts.filter(a => a.kind === 'question' && state.mine[a.id] !== undefined).map(act => {
  const answer = state.mine[act.id], mark = amended(state, act.id, answer), ok = !!mark || submit(startAttempt(act.q, { mode: 'test', isWord }), answer).ok;
  const row = answered({ act, answer, ok, mark, title: mark && 'Aceita: também está certa' }, defend({ act, answer, ok }, unit, code => onAccept(act, answer, code)));
  row.id = `item-${act.id.replaceAll(':', '-')}`;
  return row;
});

const CLOSING = {
  open: 'A próxima unidade só abre quando você autorizar. Se preferir, reforce antes o que ainda não está firme.',
  closed: 'Você já encerrou esta unidade.',
  last: 'Esta é a última unidade da montanha. Encerre quando quiser.',
  lastClosed: 'Você encerrou a última unidade da montanha. As quatro pistas continuam abertas, e REVISAR traz o que ainda não está firme.',
};

/** The aspen of this unit, still with few leaves or already gold. */
function unitTree(kind, unit) {
  const roll = dice(unit.id.charCodeAt(0) + Number(unit.id.slice(1)) * 7), w = 700, back = Array.from({ length: 26 }, (_, i) => [i * 28 + roll() * 18, roll()]);
  return svg('svg', { class: 'unit-tree', viewBox: `0 0 ${w} 150`, preserveAspectRatio: 'xMidYMax slice', role: 'img', 'aria-label': kind === 'gold' ? 'O aspen desta unidade está dourado no mapa.' : 'O aspen desta unidade fica dourado quando você a encerra.' },
    svg('path', { class: 'far', d: `M0 92L90 48 170 84 260 40 350 82 450 36 540 80 620 46 ${w} 82V150H0Z` }), back.map(([x, r]) => tree(`pine-${Math.floor(r * 3)}`, x, 118, 26 + r * 20)),
    svg('path', { class: 'snow', d: `M0 118Q175 104 350 114T${w} 112V150H0Z` }), tree(`${kind}-1`, w / 2, 138, 122));
}

/** Three lists, the test itself, and the only button that opens the next unit. */
export function unitEnd({ state, unit, acts, next, onNext, onClose, onReinforce, onStep, onAccept }) {
  const report = unitReport(state, unit.id);
  const group = (status, empty) => {
    const rows = report.filter(r => r.status === status);
    return h('div', { class: 'part' }, h('h3', {}, statusTag(status)), rows.length ? h('ul', { class: 'row' }, rows.map(r => h('li', {}, button(stepOf(r.step).en, { on: () => onStep(r.step) })))) : h('p', { class: 'muted' }, empty));
  };
  const rows = testRows(state, unit, acts, onAccept), closed = state.closed.includes(unit.id);
  return h('div', { class: 'act' }, unitTree(closed ? 'gold' : 'part', unit),
    h('div', { class: 'act-head' }, h('h2', { tabIndex: -1 }, 'Avaliação da unidade'), en(unit.title)),
    h('p', {}, 'Isto vem do que você respondeu nesta unidade. Resposta com pista vale menos, e menos de três respostas não dizem nada: por isso algumas etapas ficam sem avaliação.'),
    group('solid', 'Nenhuma etapa ainda.'), group('weak', 'Nada pendente.'), group('none', 'Todas as etapas foram avaliadas.'),
    rows.length > 0 && h('section', { class: 'part' }, h('h3', {}, 'O teste, item por item'), h('ul', { class: 'errs' }, rows)),
    h('div', { class: 'fb' }, h('p', {}, CLOSING[next ? (closed ? 'closed' : 'open') : closed ? 'lastClosed' : 'last']),
      h('div', { class: 'row' }, next && button(closed ? 'Ir para a próxima unidade' : 'Autorizar a próxima unidade', { kind: 'main', on: onNext }), !next && !closed && button('Encerrar a unidade', { kind: 'main', on: onClose }), button('Reforçar as dificuldades', { icon: 'again', on: onReinforce })),
      next && h('p', { class: 'small' }, 'Depois desta: ', en(next.title), mixed(`, ${next.pt}.`))));
}

/** How far from the edge a run passes by its stop number `i`. */
export const bend = i => 24 + Math.sin(i * 1.15) * 9;
/** The red pin where the learner is. */
export const flagpin = () => svg('svg', { class: 'flagpin pin', viewBox: '-13 -33 26 35', 'aria-hidden': 'true' }, svg('path', { d: 'M0 0C-4-9-11-13-11-21a11 11 0 0 1 22 0C11-13 4-9 0 0Z' }), svg('circle', { class: 'eye', cx: 0, cy: -21, r: 4.2 }));
/** The 13 stops of the unit on a run of their own, with the red pin where the learner is. */
export function stepList(state, unitId, status, current, onStep) {
  const n = STEPS.length, owed = new Set(pending(state).filter(p => p.unit === unitId).map(p => p.step));
  let line = `M${bend(0)} .5`;
  for (let i = 1; i < n; i++) line += `C${bend(i - 1)} ${i} ${bend(i)} ${i} ${bend(i)} ${i + 0.5}`;
  return h('div', { class: 'steps' }, svg('svg', { class: 'trail', viewBox: `0 0 48 ${n}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ['edge', 'swath', 'dots'].map(c => svg('path', { class: c, d: line, 'vector-effect': 'non-scaling-stroke' }))),
    h('ol', {}, STEPS.map((x, i) => {
      const now = status(state, unitId, x.key), st = now === 'done' && owed.has(x.key) ? 'owed' : now;
      return h('li', {}, h('button', { type: 'button', 'aria-current': x.key === current ? 'step' : null, on: { click: () => onStep(x.key) } },
        h('span', { class: `dot ${st}`, style: `--x:${bend(i).toFixed(1)}px` }, st === 'done' && icon('check'), x.key === current && flagpin()),
        h('span', {}, x.en, h('span', { class: 'visually-hidden' }, { done: ', concluída', part: ', em andamento', owed: ', com pendências', none: '' }[st]))));
    })));
}
