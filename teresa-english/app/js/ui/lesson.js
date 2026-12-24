// The lesson on screen: where the learner is, one activity, the way forward, the detours and the way back.
import { h, icon, button, textbox, runSign, toast, coarse } from './dom.js';
import { en, hear, noVoice, waiting } from './parts.js';
import { question } from './question.js';
import { open, role } from './open.js';
import { say, pair, shadow, readaloud, transcript, info } from './sound.js';
import { book } from './bookstep.js';
import { openBook, openTeresa } from './side.js';
import { stepEnd, unitEnd, stepList } from './report.js';
import { STEPS, stepOf, stepIndex } from '../core/plan.js';
import { buildStep, reviewItems, extraPractice, fromQuestions } from '../core/steps.js';
import { place, doneIn, firstOpen, stepStatus, finishStep, nextStepOf, closeUnit, reviewPlan, commandOf, actOf } from '../core/session.js';
import { record, addError, settleError } from '../core/progress.js';
import { whereIn } from '../core/books.js';
import { morePrompt, readMore } from '../core/prompts.js';
import { aiReady, askFor } from '../ai.js';
import { loadUnit, lookup, ipaOf } from '../data.js';
import { stop } from '../voice.js';

const RENDER = { question, open, role, say, pair, shadow, readaloud, transcript, info, book };
const ORIGIN = { teresa: 'da Teresa', livro: 'do livro' };

let app = null, run = null, root = null, stage = null, rail = null, head = null;
const later = {};

const { get, update } = { get: () => app.store.get(), update: fn => app.store.update(fn) };
const keep = (key, value) => update(s => { const mine = { ...s.mine, [key]: value }; if (value === '' || value === undefined) delete mine[key]; return { ...s, mine }; });

/** Drafts are saved a moment after the last key, and at once when the page goes away. */
function draft(key, value) {
  clearTimeout(later[key]?.timer);
  const save = () => { delete later[key]; keep(key, value); };
  later[key] = { save, timer: setTimeout(save, 500) };
}
export const flushDrafts = () => Object.values(later).forEach(d => { clearTimeout(d.timer); d.save(); });

async function envFor(unit, step) {
  const s = get(), errors = s.errors;
  let plan = { errors: [], keys: [] };
  if (step === 'review') {
    plan = s.mine[`${unit.id}:plan`];
    if (!plan || !doneIn(s, unit.id, 'review').size) { plan = reviewPlan(s, id => !!app.index.byId[id]); keep(`${unit.id}:plan`, plan); }
  }
  return {
    sounds: app.sounds, books: app.books, mine: get().mine, bookPref: s.prefs?.book,
    units: await unitsFor(plan.keys), review: plan.keys, errors: plan.errors.map(t => errors.find(e => e.tag === t)).filter(Boolean),
  };
}
const unitsFor = async keys => Object.fromEntries(await Promise.all([...new Set(keys.map(k => k.split(':')[0]))].map(async id => [id, await loadUnit(id)])));

async function openStep(unitId, step, { detour = false, redo = false } = {}) {
  const unit = await loadUnit(unitId), acts = buildStep(unit, step, await envFor(unit, step));
  let i = redo ? 0 : firstOpen(acts, doneIn(get(), unitId, step));
  if (i >= acts.length && step !== 'final') i = 0;
  run = { kind: 'step', unit, step, acts, i, detour };
  if (!detour) update(s => ({ ...s, pos: { unit: unitId, step, i } }));
  if (i >= acts.length) showUnitEnd(); else show();
}

/** Back to the resume point. */
export async function resume() {
  const at = place(get(), app.index.units);
  await openStep(at.unit, at.step);
}

function extra(name, acts) {
  run = { kind: 'extra', name, unit: run.unit, step: run.step, acts, i: 0, detour: true };
  show();
}

function describe(a) {
  const q = a.q;
  const text = q ? [q.instr, Array.isArray(q.stem) ? q.stem.map(p => (Array.isArray(p) ? '____' : p)).join('') : q.stem, q.options && `Options: ${q.options.join(' / ')}`, q.pieces && `Words: ${q.pieces.join(' / ')}`].filter(Boolean).join(' ') : a.prompt ?? a.text ?? a.role?.goal ?? (a.ctx.n ? `Book exercise ${a.ctx.no}${a.ctx.to ? `, items ${a.ctx.from} to ${a.ctx.to}` : ''}` : '');
  return `${a.label}. ${text} ${a.ctx.idea ? `Idea being taught: ${a.ctx.idea.en}` : ''}`.trim();
}
const where = () => ({ unit: run.unit, step: stepOf(run.step).en, activity: run.acts[run.i] ? describe(run.acts[run.i]) : 'End of the step.', open: !!run.acts[run.i] && !run.closed, learner: app.learner });

function envOf(a, foot) {
  let counted = false;
  const code = (c, id) => update(s => record(s, { unit: run.unit.id, step: a.step ?? run.step, id, code: c, mem: a.mem }));
  return {
    unit: run.unit, books: app.books, learner: app.learner,
    finish(c, { mine } = {}) {
      if (!counted) { counted = true; if (mine !== undefined) keep(a.id, mine); code(c, run.kind === 'extra' ? null : a.id); }
      run.closed = true;
      foot.enable('Continuar', true);
      drawRail();
    },
    enable: label => foot.enable(label, false, () => { if (!counted) { counted = true; code('-', run.kind === 'extra' ? null : a.id); } }),
    extra: c => update(s => record(s, { unit: run.unit.id, step: a.step ?? run.step, id: null, code: c, mem: a.mem })),
    miss: e => update(s => addError(s, { unit: run.unit.id, ...e })),
    settle: (tag, ok) => update(s => settleError(s, tag, ok)),
    learn: w => update(s => (s.words.includes(w) ? s : { ...s, words: [...s.words, w] })),
    draft, keep, draftOf: key => get().mine[key],
    pending: why => update(s => ({ ...s, pend: [...s.pend.filter(p => p.why !== why), { unit: run.unit.id, step: run.step, id: `${a.id}:${why}`, why }] })),
    siblings: x => run.acts.filter(y => y.ctx?.n === x.ctx.n && y.ctx.book === x.ctx.book),
    openBook: (key, page) => openBook(app.books, key, page),
    word: showWord,
  };
}

function show() {
  const a = run.acts[run.i];
  run.closed = false;
  stop();
  const next = button('Continuar', { kind: 'main', hidden: true, on: advance });
  let onLeave = null;
  const foot = {
    enable(label, focus, before) {
      next.lastChild.textContent = label;
      onLeave = before;
      next.hidden = false;
      skip.hidden = true;
      if (focus && !coarse()) next.focus({ preventScroll: true });
      if (focus) requestAnimationFrame(() => next.scrollIntoView({ block: 'nearest' }));
    },
  };
  const skip = button('Pular por enquanto', { kind: 'quiet', on: () => {
    if (run.kind === 'step') update(s => record(s, { unit: run.unit.id, step: run.step, id: a.id, code: 'k', why: a.label }));
    toast(run.kind === 'step' ? 'Guardada nas pendências.' : 'Pulada.');
    advance();
  } });
  function advance() { onLeave?.(); flushDrafts(); go(1); }
  const body = RENDER[a.kind](a, envOf(a, foot));
  const title = h('h2', { tabIndex: -1 }, a.label);
  const first = run.kind === 'step' && run.step === 'grammar' && run.i === 0;
  stage.replaceChildren(...[
    run.detour && detourStrip(),
    first && h('div', { class: 'opening' }, [['O que você vai conseguir', run.unit.goal], ['A cena', run.unit.scene]].map(([name, text]) => h('div', {}, h('p', { class: 'small muted' }, name), en(text, 'p')))),
    h('div', { class: 'act' },
      h('div', { class: 'act-head' }, title, h('span', { class: 'origin' }, `${ORIGIN[a.origin]}, ${run.i + 1} de ${run.acts.length}`)),
      a.kind === 'book' && bookChoice(), body,
      h('div', { class: 'row foot' }, next, skip, run.i > 0 && button('Voltar uma', { icon: 'back', kind: 'quiet', on: () => go(-1) }))),
  ].filter(Boolean));
  drawHead();
  drawRail();
  scrollTo({ top: 0 });
  title.focus({ preventScroll: true });
  body.start?.();
}

/** Units with two books let the learner pick the edition. */
function bookChoice() {
  const keys = [...new Set(run.unit.refs.map(r => r.book))].filter(k => app.books[k]);
  if (keys.length < 2) return null;
  const now = run.acts[run.i].ctx.book;
  return h('div', { class: 'seg-ctl', role: 'group', 'aria-label': 'Livro desta etapa' }, keys.map(k => h('button', { type: 'button', 'aria-pressed': String(k === now), on: { click: () => { update(s => ({ ...s, prefs: { ...s.prefs, book: k } })); openStep(run.unit.id, 'book', { detour: run.detour }); } } }, app.books[k].short)));
}

const detourStrip = () => h('div', { class: 'detour' }, h('p', {}, h('strong', {}, run.kind === 'extra' ? run.name : stepOf(run.step).en), ': desvio da aula. O ponto de retomada está guardado.'), button('Voltar para a aula', { on: resume }));

async function go(by) {
  run.i += by;
  if (run.i < run.acts.length) {
    if (run.kind === 'step') {
      // The way back in Translation depends on what was just written.
      if (run.step === 'translation') run.acts = buildStep(run.unit, run.step, await envFor(run.unit, run.step));
      if (!run.detour) update(s => ({ ...s, pos: { unit: run.unit.id, step: run.step, i: run.i } }));
    }
    show();
    return;
  }
  if (run.kind === 'extra') { showExtraEnd(); return; }
  update(s => finishStep(s, run.unit.id, run.step));
  if (run.step === 'final') { showUnitEnd(); return; }
  const next = nextStepOf(get(), run.unit.id, run.step) ?? 'final';
  if (!run.detour) update(s => ({ ...s, pos: { unit: run.unit.id, step: next, i: 0 } }));
  paint(stepEnd({ state: get(), unit: run.unit, step: run.step, next, detour: run.detour, onNext: () => openStep(run.unit.id, next), onBack: resume, onMore: () => (run.step === 'review' ? command('REVISAR') : command('APROFUNDAR')) }));
}

function paint(node) {
  stop();
  stage.replaceChildren(node);
  drawHead();
  drawRail();
  scrollTo({ top: 0 });
  node.querySelector('h2')?.focus({ preventScroll: true });
}

const showExtraEnd = () => paint(h('div', { class: 'act' }, h('div', { class: 'act-head' }, h('h2', { tabIndex: -1 }, `${run.name}: fim deste bloco`)), h('p', {}, 'O que não saiu de primeira volta em outra forma nas próximas revisões.'),
  h('div', { class: 'row' }, button('Voltar para a aula', { kind: 'main', on: resume }), button('Mais um bloco', { icon: 'again', on: () => command(run.again) }))));

function showUnitEnd() {
  const { units } = app.index, unit = run.unit, next = units[units.findIndex(u => u.id === unit.id) + 1];
  paint(unitEnd({
    state: get(), unit, acts: run.acts, next,
    onNext: () => { update(s => closeUnit(s, unit.id, units)); openStep(next.id, 'grammar'); },
    onClose: () => { update(s => closeUnit(s, unit.id, units)); showUnitEnd(); },
    onStep: key => openStep(unit.id, key, { detour: true, redo: true }),
    onReinforce: () => reinforce(unit),
  }));
}

async function reinforce(unit) {
  const s = get(), plan = reviewPlan(s, id => id === unit.id, { errors: 0, items: 8 });
  const errors = s.errors.filter(e => e.open && e.unit === unit.id).slice(0, 4);
  startExtra('Reforço', 'APROFUNDAR', reviewItems({ errors, review: plan.keys, units: { [unit.id]: unit } }, s.clock));
}

function startExtra(name, again, acts) {
  if (!acts.length) { toast('Ainda não há nada acumulado para revisar. Responda algumas atividades primeiro.'); return; }
  extra(name, acts.map(a => ({ ...a, step: a.step ?? 'review' })));
  run.again = again;
}

async function deepen() {
  const unit = run.unit, key = `${unit.id}:rounds`, round = (get().mine[key] ?? 0) + 1;
  keep(key, round);
  let acts = extraPractice(unit, round);
  if (aiReady()) {
    const stopper = new AbortController();
    stage.replaceChildren(waiting('A Teresa está escrevendo exercícios novos sobre este ponto', () => stopper.abort()));
    try {
      const qs = await askFor(v => readMore(v), morePrompt({ unit, errors: get().errors.filter(e => e.open), learner: app.learner }), { signal: stopper.signal });
      acts = [...fromQuestions(unit, qs, `more${round}`), ...acts.slice(0, 2)];
    } catch { /* the practice made from the unit is enough */ }
  }
  startExtra('Aprofundar', 'APROFUNDAR', acts);
}

/** Runs one of the commands. Returns false when it belongs to another screen. */
export async function command(name) {
  if (!run) await resume();
  const unit = run.unit.id;
  const jump = step => openStep(unit, step, { detour: true, redo: stepStatus(get(), unit, step) === 'done' });
  switch (name) {
    case 'CONTINUAR': await resume(); break;
    case 'APROFUNDAR': await deepen(); break;
    case 'REVISAR': {
      const s = get(), plan = reviewPlan(s, id => !!app.index.byId[id], { errors: 5, items: 8 });
      startExtra('Revisão', 'REVISAR', reviewItems({ errors: plan.errors.map(t => s.errors.find(e => e.tag === t)), review: plan.keys, units: await unitsFor(plan.keys) }, s.clock));
      break;
    }
    case 'SPEAKING': await jump('speaking'); break;
    case 'LISTENING': await jump('listening'); break;
    case 'SHADOWING': await jump('shadowing'); break;
    case 'TESTE': await openStep(unit, 'final', { detour: true, redo: true }); break;
    default: return false;
  }
  return true;
}

/** Opens one skipped activity again. */
export async function redoPending(p) {
  const unit = await loadUnit(p.unit), acts = buildStep(unit, p.step, await envFor(unit, p.step));
  const act = actOf(acts, p.id);
  if (!act) { update(s => ({ ...s, pend: s.pend.filter(x => x !== p) })); return; }
  run = { kind: 'step', unit, step: p.step, acts, i: acts.indexOf(act), detour: true };
  show();
}

let card = null;
const closeWord = () => { card?.remove(); card = null; };
/** Pronunciation of a word the learner touched. */
function showWord(word, event, context) {
  closeWord();
  const entry = lookup(word);
  const sentence = (context.match(/[^.!?]+[.!?]*/g) ?? []).find(s => s.includes(word))?.trim() ?? context.slice(0, 160);
  card = h('div', { class: 'lookup', role: 'dialog', 'aria-label': `Palavra ${word}` },
    h('div', { class: 'word' }, en(word, 'b', 'big'), entry && h('span', { class: 'ipa' }, `/${entry.ipa}/`)),
    entry?.syl > 1 && h('p', { class: 'small muted' }, `A sílaba forte é a ${entry.strong}ª de ${entry.syl}.`),
    h('div', { class: 'row' }, !noVoice() && hear(word),
      button('Guardar', { icon: 'notebook', on: () => { keep(`w:${word.toLowerCase()}`, { w: word, ipa: ipaOf(word), ex: sentence }); toast(`"${word}" está no caderno.`); closeWord(); } }),
      button('Perguntar', { icon: 'chat', on: () => { closeWord(); openTeresa(where, `What does "${word}" mean here? "${sentence}"`); } })));
  document.body.append(card);
  const box = card.getBoundingClientRect();
  card.style.left = `${Math.max(12, Math.min(event.pageX - box.width / 2, scrollX + innerWidth - box.width - 12))}px`;
  card.style.top = `${event.pageY + 18}px`;
}
document.addEventListener('pointerdown', e => { if (card && !card.contains(e.target)) closeWord(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeWord(); });

function drawHead() {
  const u = app.index.byId[run.unit.id];
  const refs = run.unit.refs.filter(r => app.books[r.book]);
  const books = [...new Set(refs.map(r => r.book))].map(k => [app.books[k], refs.filter(r => r.book === k)]);
  document.documentElement.dataset.run = u.run;
  head.replaceChildren(
    h('div', { class: 'line' }, runSign(u.run), h('h1', { lang: 'en' }, run.unit.title), h('span', { class: 'muted' }, run.unit.pt)),
    h('p', { class: 'small muted' }, `Unidade ${u.n} de ${app.index.units.length}, nível ${u.level}.`, books.length > 0 && ` No livro: ${books.map(([b, at]) => `${b.short}, ${whereIn(b, at)} (${whereIn(b, at, p => p).replace(/^\S+ /, '')} do PDF)`).join('; ')}.`));
  document.title = `${run.unit.title} | Teresa`;
}
function drawRail() {
  const wasOpen = rail.open;
  rail.replaceChildren(h('summary', {}, icon('lesson'), `Etapa ${stepIndex(run.step) + 1} de ${STEPS.length}: ${stepOf(run.step).en}`, icon('down')),
    h('nav', { 'aria-label': 'Etapas da unidade' }, stepList(get(), run.unit.id, stepStatus, run.step, key => { rail.open = false; openStep(run.unit.id, key, { redo: stepStatus(get(), run.unit.id, key) === 'done' }); })));
  rail.open = wasOpen || innerWidth >= 1000;
}

/** Commands and questions share one field, always in reach. */
function commandBar(onOther) {
  const field = textbox({ 'aria-label': 'Comando ou pergunta para a Teresa', placeholder: 'Pergunta ou comando' });
  const form = h('form', { on: { submit: e => { e.preventDefault(); const text = field.value.trim(); if (!text) return; field.put(''); const name = commandOf(text); if (name) onOther(name); else openTeresa(where, text); } } },
    button('', { icon: 'menu', label: 'Ver os comandos', on: () => onOther('LISTA') }), field, h('button', { type: 'submit', class: 'btn main', 'aria-label': 'Enviar' }, icon('send')));
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  return h('div', { class: 'cmd' }, form);
}

/** Builds the frame. `ready` resolves when an activity is on the screen. */
export function lessonScreen(theApp, { onCommand }) {
  app = theApp;
  head = h('header', { class: 'lesson-head' });
  rail = h('details', { class: 'rail' });
  stage = h('div', { class: 'stage' });
  root = h('div', { class: 'lesson' }, head, rail, stage);
  const ready = (run ? Promise.resolve(run.i < run.acts.length ? show() : resume()) : resume()).catch(() => {
    stage.replaceChildren(h('div', { class: 'empty' }, h('h2', {}, 'A aula não carregou'), h('p', {}, 'Verifique a conexão. Seu ponto de retomada está guardado.'), button('Tentar de novo', { icon: 'again', kind: 'main', on: () => resume() })));
  });
  return { el: h('div', {}, root, commandBar(onCommand)), ready };
}
/** Forgets the activity in memory so the lesson opens at the saved point. */
export const forget = () => { run = null; };
export const nowDoing = () => (run?.acts[run.i] ? `${stepOf(run.step).en}, ${run.acts[run.i].label}` : '');
