// The lesson on screen: where the learner is, one activity, the way forward, the detours and the way back.
import { h, icon, button, textbox, runSign, toast, coarse, bring } from './dom.js';
import { en, mixed, waiting } from './parts.js';
import { question } from './question.js';
import { open, role } from './open.js';
import { say, pair, shadow, readaloud, transcript, info } from './sound.js';
import { book } from './bookstep.js';
import { openBook, openChat, openRoot } from './side.js';
import { rootView, helperLinks } from './root.js';
import { SKY } from './art.js';
import { scenery, glimpse, rider, placeAt, STEP_PLACE } from './vignettes.js';
import { stepEnd, unitEnd, stepList } from './report.js';
import { reach } from './page.js';
import { showWord, closeWord } from './word.js';
import { STEPS, stepOf, stepIndex } from '../core/plan.js';
import { buildStep, reviewItems, extraPractice, fromQuestions } from '../core/steps.js';
import { place, doneIn, firstOpen, stepStatus, finishStep, nextStepOf, closeUnit, reviewPlan, commandOf, actOf } from '../core/session.js';
import { record, amend, addError, settleError, owe, dropPending, write } from '../core/progress.js';
import { whereIn, refPages } from '../core/books.js';
import { unmarked } from '../core/markup.js';
import { morePrompt, readMore } from '../core/prompts.js';
import { aiReady, askFor } from '../ai.js';
import { loadUnit } from '../data.js';
import { stop } from '../voice.js';

const root = (a, env) => { env.enable('Entendi a lógica'); return rootView(env.unit.why, { links: helperLinks(app.index.helpers, env.unit.id) }); };
const RENDER = { question, open, role, say, pair, shadow, readaloud, transcript, info, book, root };
const ORIGIN = { aspen: ['leaf', 'da Aspen'], livro: ['book', 'do livro'] };

let app = null, run = null, frame = null, stage = null, rail = null, head = null, strip = null, pocket = null, small = null;
/** Goes up whenever something else takes the stage: what was still loading for an earlier request is dropped. */
let turn = 0;
/** When what is on the stage got there. */
let arrived = 0;
/** What must end when the activity on the stage gives its place to another. */
const leaving = [];
const later = {};

const get = () => app.store.get();
const update = (fn, opts) => app.store.update(fn, opts);
const keep = (key, value, opts) => update(s => write(s, key, value), opts);

/** Drafts are saved a moment after the last key, and at once when the page goes away. */
function draft(key, value) {
  clearTimeout(later[key]?.timer);
  const save = () => { delete later[key]; keep(key, value); };
  later[key] = { save, timer: setTimeout(save, 500) };
}
export const flushDrafts = () => Object.values(later).forEach(d => { clearTimeout(d.timer); d.save(); });

function leave() {
  turn++;
  stop();
  closeWord();
  leaving.splice(0).forEach(end => end());
}

/** Opens what has to load first. Only the latest request gets the stage, and a failure offers another try. */
async function load(bring, put) {
  const mine = ++turn, slow = setTimeout(() => { if (mine === turn) toast('Abrindo a aula.'); }, 600);
  let got;
  try { got = await bring(); } catch { if (mine === turn) failed(() => load(bring, put)); return; } finally { clearTimeout(slow); }
  if (mine === turn) put(got);
}

function failed(again) {
  leave();
  stage.replaceChildren(h('div', { class: 'empty' }, h('h2', { tabIndex: -1 }, 'A aula não carregou'), h('p', {}, 'Verifique a conexão. Seu ponto de retomada está guardado.'),
    h('div', { class: 'row' }, button('Tentar de novo', { icon: 'again', kind: 'main', on: again }), run && button('Voltar para a aula', { on: () => (run.acts[run.i] ? show() : resume()) }))));
  stage.querySelector('h2').focus({ preventScroll: true });
}

const unitsFor = async keys => Object.fromEntries(await Promise.all([...new Set(keys.filter(Boolean).map(k => k.split(':')[0]))].filter(id => app.index.byId[id]).map(async id => [id, await loadUnit(id)])));
/** The unit an activity is about, for whoever judges the answer. In a practice or in a review it may not be the one on screen, and it may be none. */
const topicOf = a => { const id = a.about ?? a.unit ?? run.unit.id; return id === run.unit.id ? run.unit : run.units?.[id] ?? null; };
const mistakes = tags => tags.map(t => get().errors.find(e => e.tag === t)).filter(Boolean);
const envNow = () => ({ sounds: app.sounds, books: app.books, mine: get().mine, bookPref: get().prefs?.book, units: {}, review: [], errors: [] });

/** One unit and what its activities are made with. A review keeps the items it was opened with until it is done. */
async function bringUnit(id, step) {
  const unit = await loadUnit(id);
  if (step !== 'review') return { unit, env: envNow() };
  let plan = get().mine[`${id}:plan`];
  if (!plan || !doneIn(get(), id, step).size) { plan = reviewPlan(get(), x => !!app.index.byId[x]); keep(`${id}:plan`, plan, { quiet: true }); }
  const errors = mistakes(plan.errors);
  return { unit, env: { ...envNow(), units: await unitsFor([...plan.keys, ...errors.map(e => e.unit)]), review: plan.keys, errors } };
}

const openStep = (unitId, step, { detour = false, redo = false, quiet = false } = {}) => load(() => bringUnit(unitId, step), ({ unit, env }) => {
  const acts = buildStep(unit, step, env);
  let i = redo ? 0 : firstOpen(acts, doneIn(get(), unitId, step));
  if (i >= acts.length && step !== 'final') i = 0;
  run = { kind: 'step', unit, step, acts, i, detour, units: env.units };
  if (!detour) update(s => ({ ...s, pos: { unit: unitId, step, i } }), { quiet });
  if (acts[i]) show(); else showUnitEnd();
});

/** Back to the resume point. */
export function resume() {
  const at = place(get(), app.index.units);
  return openStep(at.unit, at.step, { quiet: true });
}

/** Opens one pending activity again. Doing it takes it off the list. */
export const redoPending = p => load(() => bringUnit(p.unit, p.step), ({ unit, env }) => {
  const acts = buildStep(unit, p.step, env), act = actOf(acts, p.id);
  if (!act) { update(s => dropPending(s, p.id)); toast('Esta atividade mudou e saiu das pendências.'); return; }
  run = { kind: 'step', unit, step: p.step, acts, i: acts.indexOf(act), detour: true, units: env.units, owed: { act: act.id, id: p.id } };
  show();
});

/** `around` is the unit and the step that stay on screen around the practice: those of the lesson, unless it has not opened yet. */
function startExtra(name, again, acts, { back, report, units, around = run } = {}) {
  if (!acts.length) { toast('Ainda não há nada acumulado para revisar. Responda algumas atividades primeiro.'); return; }
  run = { kind: 'extra', name, again, back, report, units, unit: around.unit, step: around.step, acts: acts.map(a => ({ ...a, step: a.step ?? 'review' })), i: 0, detour: true };
  show();
}

/** Practice asked for on another page. `make(round)` brings the activities, and each new block is another round. With `report`, the page it came from shows how it went. */
export function practise(name, make, { back, report, round = (get().clock % 997) + 1 } = {}) {
  const bring = async () => { const acts = await make(round); return [acts, run ?? await resumePoint(), await unitsFor(acts.map(a => a.about ?? a.unit))]; };
  return load(bring, ([acts, around, units]) => startExtra(name, () => practise(name, make, { back, round: round + 1 }), acts, { back, report, around, units }));
}
async function resumePoint() {
  const { unit, step } = place(get(), app.index.units);
  return { unit: await loadUnit(unit), step };
}
const wayBack = () => run.back && h('a', { class: 'btn', href: run.back }, icon('back'), run.back.startsWith('#guia') ? 'Voltar para o guia' : 'Voltar para o caderno');

function describe(a) {
  const q = a.q;
  const text = q ? [q.instr, Array.isArray(q.stem) ? q.stem.map(p => (Array.isArray(p) ? '____' : p)).join('') : q.stem, q.options && `Options: ${q.options.join(' / ')}`, q.pieces && `Words: ${q.pieces.join(' / ')}`].filter(Boolean).join(' ') : a.prompt ?? a.text ?? a.role?.goal ?? (a.ctx.n ? `Book exercise ${a.ctx.no}${a.ctx.to ? `, items ${a.ctx.from} to ${a.ctx.to}` : ''}` : '');
  return `${a.label}. ${text} ${a.ctx.pt ? `Meaning, in Portuguese: ${a.ctx.pt}` : ''} ${a.ctx.idea ? `Idea being taught: ${a.ctx.idea.en}` : ''}`.trim();
}
const where = () => ({ unit: run.unit, step: stepOf(run.step).en, activity: run.acts[run.i] ? describe(run.acts[run.i]) : 'End of the step.', open: !!run.acts[run.i] && !run.closed, learner: app.learner });

/** What the lesson offers to one activity. It keeps its own unit and step, even if an answer arrives after the learner left. */
function envOf(a, foot) {
  // In a practice, an answer counts in the unit that taught it.
  const { unit, kind } = run, home = kind === 'extra' && a.unit ? a.unit : unit.id, at = { unit: home, step: a.step ?? run.step };
  const away = home !== unit.id && app.index.byId[home];
  let counted = false, left = false, owed = run.owed?.act === a.id ? run.owed.id : null;
  leaving.push(() => { left = true; });
  const extra = (code, id = null) => update(s => record(s, { ...at, id, code, mem: a.mem }));
  function count(code) {
    if (counted) return;
    counted = true;
    extra(code, kind === 'extra' ? null : a.id);
    if (owed) update(s => dropPending(s, owed));
  }
  return {
    unit: topicOf(a), books: app.books, get learner() { return app.learner; },
    /** `said` is what the page answered: it stays in sight, with the way on. */
    finish(code, { mine, said } = {}) {
      // What only finds out where the learner is does not count as study.
      if (a.keep) { if (!counted) update(s => a.keep(s, code, mine)); counted = true; } else {
        if (!counted && mine !== undefined) keep(a.id, mine);
        count(code);
      }
      if (left) return;
      run.closed = true;
      foot.enable('Continuar', true, null, said);
      drawRail();
    },
    enable: label => foot.enable(label, false, () => count('-')),
    extra: code => extra(code),
    miss: e => update(s => addError(s, { unit: home, ...e })),
    settle: (tag, ok) => update(s => settleError(s, tag, ok)),
    /** The latest words of the lesson, for the register. */
    learn: w => update(s => ({ ...s, words: [...s.words.filter(x => x !== w), w].slice(-60) })),
    draft, keep, flush: flushDrafts, draftOf: key => get().mine[key],
    pending(why) {
      const id = `${a.id}:${why}`;
      if (id === owed) owed = null;
      update(s => owe(s, { ...at, id, why }));
    },
    onLeave: end => { if (left) end(); else leaving.push(end); },
    /** To cancel a request: a button can do it, and leaving the activity does. */
    stopper() { const c = new AbortController(); this.onLeave(() => c.abort()); return c; },
    siblings: x => run.acts.filter(y => y.ctx?.n === x.ctx.n && y.ctx.book === x.ctx.book),
    openBook: (key, page, y) => openBook(app.books, key, page, y),
    openRoot: away ? () => loadUnit(home).then(openRoot, () => toast('Esta parte não carregou. Verifique a conexão.')) : home === unit.id && unit.why && (() => openRoot(unit)),
    word: (word, event, context) => showWord(word, event, context, { helpers: app.index.helpers, onKeep: w => keep(`w:${w.w.toLowerCase()}`, w), onAsk: text => openChat(where, text) }),
  };
}

/** Below this width the steps close into a strip above the activity. The style sheet has the same width. */
const narrow = () => innerWidth < 1000;
/** Whether the window holds what comes above the activity too. On a phone, only the first activity of a step has the landscape. A unit always opens on its name. */
const roomy = arriving => arriving === 'unit' || innerHeight > (narrow() ? 480 : arriving ? 640 : 820);

/** The place on the mountain of what is on the stage. */
const placeNow = () => (run.kind === 'step' ? STEP_PLACE[run.step] : run.back ? placeAt(run.back) : run.name === 'Aprofundar' ? 'roots' : 'fox');
/** The same place through a small window, drawn once for each place. */
function thumb() {
  const place = placeNow(), sky = SKY[app.index.byId[run.unit.id].run];
  if (small?.dataset.place !== place || small.dataset.sky !== sky) { small = glimpse(place, { sky, seed: 7 }); small.dataset.sky = sky; }
  return small;
}

/** Where the page was left for what is on the stage. What arrives late above it, like a font, brings it back there, unless the learner moved the page since. */
let spot = null;
const holdSpot = () => { if (spot && frame.isConnected && Math.abs(scrollY - spot.y) < 2) toSpot(); };
function toSpot() { spot.find(); spot.y = scrollY; }

/** Finds the place of what was just put on the stage. `arriving` is the first look at a "step", or at a whole "unit", with its landscape and its name. */
function settle(arriving = '') {
  arrived = performance.now();
  // Practice about something else: the tip and the steps of this unit step back.
  frame.classList.toggle('elsewhere', run.kind === 'extra' && !!run.back);
  frame.classList.toggle('practice', run.kind === 'extra');
  frame.classList.toggle('arriving', !!arriving);
  if (narrow()) rail.open = false;
  drawHead();
  drawRail();
  if (!frame.isConnected) return;
  // In a low window the activity starts under the bar, and a detour says its name before the first one.
  spot = { find: () => (roomy(arriving) ? scrollTo({ top: 0 }) : ((run.i === 0 && stage.querySelector('.detour')) || stage.querySelector('.along') || stage.querySelector('.act')).scrollIntoView({ block: 'start' })) };
  toSpot();
}
/** The second click of a double click belongs to what was on the stage before. */
const stray = e => e.detail > 1 && e.timeStamp - arrived < 500;

function show() {
  leave();
  const a = run.acts[run.i];
  run.closed = false;
  const advance = () => { onLeave?.(); flushDrafts(); go(1); };
  const next = button('Continuar', { kind: 'main', hidden: true, on: advance });
  let onLeave = null;
  const foot = {
    enable(label, focus, before, said = next) {
      next.lastChild.textContent = label;
      onLeave = before;
      next.hidden = false;
      skip.hidden = true;
      if (focus && !coarse()) next.focus({ preventScroll: true });
      if (focus) bring(said, next);
    },
  };
  const skip = a.keep ? button('Ainda não sei', { on: () => { update(s => a.keep(s, '0', '')); advance(); } }) : button('Pular por enquanto', { kind: 'quiet', on: () => {
    if (run.kind === 'step') update(s => record(s, { unit: run.unit.id, step: run.step, id: a.id, code: 'k', why: unmarked(a.label) }));
    toast(run.kind === 'step' ? 'Guardada nas pendências.' : 'Pulada.');
    advance();
  } });
  const body = RENDER[a.kind](a, envOf(a, foot));
  const title = h('h2', { tabIndex: -1 }, mixed(a.label));
  const arriving = run.kind === 'step' && run.i === 0, first = arriving && run.step === 'grammar';
  stage.replaceChildren(...[
    run.detour && detourStrip(),
    first && h('div', { class: 'opening' }, [['flag', 'O que você vai conseguir', run.unit.goal], ['talk', 'A cena', run.unit.scene]].map(([i, name, text]) => h('div', {}, h('p', { class: 'small muted' }, icon(i), name), en(text, 'p')))),
    along(), h('div', { class: 'act' },
      h('div', { class: 'act-head' }, title, h('span', { class: 'origin' }, icon(ORIGIN[a.origin][0]), `${ORIGIN[a.origin][1]}, ${run.i + 1} de ${run.acts.length}`)),
      a.kind === 'book' && bookChoice(), body,
      h('div', { class: 'row foot' }, next, skip, run.i > 0 && button('Voltar uma', { icon: 'back', kind: 'quiet', on: () => go(-1) }))),
  ].filter(Boolean));
  settle(first ? 'unit' : arriving && 'step');
  title.focus({ preventScroll: true });
  body.start?.();
}

/** How far the block has come: the learner skis along the top of the card. */
function along() {
  const to = (100 * Math.min(run.i + 1, run.acts.length)) / run.acts.length, from = run.way ?? 0;
  run.way = to;
  return h('div', { class: 'along', 'aria-hidden': 'true' }, h('i', { style: `--from:${from.toFixed(1)}%;--to:${to.toFixed(1)}%` }, rider()));
}

/** Units with two books let the learner pick the edition. */
function bookChoice() {
  const keys = [...new Set(run.unit.refs.map(r => r.book))].filter(k => app.books[k]);
  if (keys.length < 2) return null;
  const now = run.acts[run.i].ctx.book;
  return h('div', { class: 'seg-ctl', role: 'group', 'aria-label': 'Livro desta etapa' }, keys.map(k => h('button', { type: 'button', 'aria-pressed': String(k === now), on: { click: () => { update(s => ({ ...s, prefs: { ...s.prefs, book: k } })); openStep(run.unit.id, 'book', { detour: run.detour }); } } }, app.books[k].short)));
}

/** "Falsos amigos: Verbos entre pessoas" is a subject and a name. A phone has no room for both in one line. */
const titled = name => { const [subject, ...rest] = name.split(': '); return rest.length ? [h('span', { class: 'subject' }, mixed(subject), h('span', { class: 'colon' }, ': ')), h('span', { class: 'name' }, mixed(rest.join(': ')))] : h('span', { class: 'name' }, mixed(name)); };
const detourStrip = () => h('div', { class: `detour ${run.i ? 'going' : ''}`.trim() }, run.kind === 'extra' && thumb(), h('p', {}, h('strong', {}, titled(run.kind === 'extra' ? run.name : stepOf(run.step).en)), h('span', { class: 'small' }, 'Desvio da aula. O ponto de retomada está guardado.')),
  h('div', { class: 'row' }, wayBack(), h('button', { type: 'button', class: 'btn', 'aria-label': 'Voltar para a aula', on: { click: resume } }, h('span', { class: 'at-length' }, 'Voltar para a aula'), h('span', { class: 'in-short' }, icon('back'), 'Aula'))));

function go(by) {
  // The answers so far can leave an activity with nothing to add.
  if (by > 0) run.acts = run.acts.filter((a, i) => i <= run.i || !a.over?.(get()));
  run.i += by;
  if (run.acts[run.i]) {
    if (run.kind === 'step') {
      // The way back in Translation depends on what was just written.
      if (run.step === 'translation') run.acts = buildStep(run.unit, run.step, envNow());
      if (!run.detour) update(s => ({ ...s, pos: { unit: run.unit.id, step: run.step, i: run.i } }));
    }
    show();
    return;
  }
  if (run.report) { const { back } = run; forget(); location.hash = back; return; }
  if (run.kind === 'extra') { showExtraEnd(); return; }
  update(s => finishStep(s, run.unit.id, run.step));
  if (run.step === 'final') { showUnitEnd(); return; }
  const next = nextStepOf(get(), run.unit.id, run.step) ?? 'final';
  if (!run.detour) update(s => ({ ...s, pos: { unit: run.unit.id, step: next, i: 0 } }));
  paint(stepEnd({ state: get(), unit: run.unit, step: run.step, next, detour: run.detour, onNext: () => openStep(run.unit.id, next), onBack: resume, onMore: run.step === 'review' ? review : deepen }));
}

function paint(node) {
  leave();
  stage.replaceChildren(node);
  settle();
  node.querySelector('h2')?.focus({ preventScroll: true });
}

const showExtraEnd = () => paint(h('div', { class: 'act' }, h('div', { class: 'act-head' }, h('h2', { class: 'done-name', tabIndex: -1 }, titled(run.name))), h('p', {}, 'Fim deste bloco. O que não saiu de primeira volta em outra forma nas próximas revisões.'),
  h('div', { class: 'row' }, button('Voltar para a aula', { kind: 'main', on: resume }), button('Mais um bloco', { icon: 'again', on: run.again }), wayBack())));

function showUnitEnd() {
  const { units } = app.index, unit = run.unit, next = units[units.findIndex(u => u.id === unit.id) + 1];
  paint(unitEnd({
    state: get(), unit, acts: run.acts, next,
    onNext: () => { update(s => closeUnit(s, unit.id, units)); openStep(next.id, 'grammar'); },
    onClose: () => { update(s => closeUnit(s, unit.id, units)); showUnitEnd(); },
    onStep: key => openStep(unit.id, key, { detour: true, redo: true }),
    onReinforce: () => reinforce(unit),
    onAccept: (act, answer, code) => { update(s => amend(s, { unit: unit.id, step: 'final', id: act.id, answer, code })); showUnitEnd(); reach(document.getElementById(`item-${act.id.replaceAll(':', '-')}`)); },
  }));
}

function reinforce(unit) {
  const s = get(), plan = reviewPlan(s, id => id === unit.id, { errors: 0, items: 8 });
  const errors = s.errors.filter(e => e.open && e.unit === unit.id).slice(0, 4);
  startExtra('Reforço', deepen, reviewItems({ errors, review: plan.keys, units: { [unit.id]: unit } }, s.clock));
}

function review() {
  const { clock } = get(), plan = reviewPlan(get(), id => !!app.index.byId[id], { errors: 5, items: 8 }), errors = mistakes(plan.errors);
  return load(() => unitsFor([...plan.keys, ...errors.map(e => e.unit)]), units => startExtra('Revisão', review, reviewItems({ errors, review: plan.keys, units }, clock), { units }));
}

async function deepen() {
  const { unit } = run, key = `${unit.id}:rounds`, round = (get().mine[key] ?? 0) + 1, own = extraPractice(unit, round);
  keep(key, round);
  if (!aiReady()) { startExtra('Aprofundar', deepen, own); return; }
  leave();
  const mine = turn, stopper = new AbortController();
  leaving.push(() => stopper.abort());
  stage.replaceChildren(waiting('A Aspen está escrevendo exercícios novos sobre este ponto', () => stopper.abort()));
  // Without an answer, the practice made from the unit is enough.
  const qs = await askFor(v => readMore(v), morePrompt({ unit, errors: get().errors.filter(e => e.open), learner: app.learner }), { signal: stopper.signal }).catch(() => null);
  if (mine === turn) startExtra('Aprofundar', deepen, qs ? [...fromQuestions(unit, qs, `more${round}`), ...own.slice(0, 2)] : own);
}

const jump = step => openStep(run.unit.id, step, { detour: true, redo: stepStatus(get(), run.unit.id, step) === 'done' });
const COMMAND = {
  CONTINUAR: resume, APROFUNDAR: deepen, REVISAR: review,
  SPEAKING: () => jump('speaking'), LISTENING: () => jump('listening'), SHADOWING: () => jump('shadowing'),
  TESTE: () => openStep(run.unit.id, 'final', { detour: true, redo: true }),
};
/** Runs one of the commands of the lesson. */
export async function command(name) {
  if (!run) await resume();
  if (run) await COMMAND[name]();
}

/** The three things a doubt may need, always one touch away. */
function unitTools() {
  const { unit } = run, ref = unit.refs.find(r => r.book === get().prefs?.book && app.books[r.book]) ?? unit.refs.find(r => app.books[r.book]);
  return [unit.why && button('A raiz', { icon: 'root', on: () => openRoot(unit) }),
    ref && button('O livro', { icon: 'book', on: () => openBook(app.books, ref.book, refPages(app.books[ref.book], ref)[0]) }),
    button('Perguntar', { icon: 'chat', on: () => openChat(where) })].filter(Boolean);
}

function drawHead() {
  const u = app.index.byId[run.unit.id];
  const refs = run.unit.refs.filter(r => app.books[r.book]);
  const books = [...new Set(refs.map(r => r.book))].map(k => [app.books[k], refs.filter(r => r.book === k)]);
  const place = placeNow();
  if (strip.dataset.unit !== u.id || strip.dataset.place !== place) {
    Object.assign(strip.dataset, { unit: u.id, place, sky: SKY[u.run] });
    strip.replaceChildren(scenery(place, { sky: SKY[u.run], seed: u.n + 3 }));
  }
  head.replaceChildren(
    h('div', { class: 'line' }, runSign(u.run), h('h1', { lang: 'en' }, run.unit.title), h('span', { class: 'muted' }, mixed(run.unit.pt))),
    h('p', { class: 'small muted' }, `Unidade ${u.n} de ${app.index.units.length}, nível ${u.level}.`, books.length > 0 && ` No livro: ${books.map(([b, at]) => `${b.short}, ${whereIn(b, at)} (${whereIn(b, at, p => p).replace(/^\S+ /, '')} do PDF)`).join('; ')}.`),
    h('div', { class: 'unit-tools' }, unitTools()));
  pocket.replaceChildren(...[run.unit.why && h('div', { class: 'wood' }, h('p', {}, 'Na hora de falar, pergunte'), h('p', {}, mixed(run.unit.why.tip))), ...unitTools()].filter(Boolean));
  if (!frame.isConnected) return;
  // On a phone the bar at the top belongs to the lesson: the way out, the reasons and the book.
  const [way, name] = run.back ? [run.back, run.back.startsWith('#guia') ? 'Guia' : 'Caderno'] : ['#mapa', 'Mapa'], out = document.getElementById('way-out');
  out.href = way;
  out.replaceChildren(icon('back'), name);
  document.getElementById('at-hand').replaceChildren(...(frame.classList.contains('elsewhere') ? [] : unitTools().slice(0, -1)));
  document.documentElement.dataset.run = u.run;
  document.title = `${run.unit.title} | Aspen`;
}
function drawRail() {
  const wasOpen = rail.open;
  const { en: name, pt: about } = stepOf(run.step);
  rail.replaceChildren(h('summary', {}, run.kind === 'step' && thumb(), h('span', { class: 'step-name' }, h('strong', { lang: 'en' }, name), h('span', { class: 'about' }, about), en(run.unit.title, 'span', 'of-unit')), h('span', { class: 'n' }, h('span', { class: 'word-step' }, 'Etapa '), `${stepIndex(run.step) + 1} de ${STEPS.length}`), icon('down')),
    h('nav', { 'aria-label': 'Etapas da unidade' }, stepList(get(), run.unit.id, stepStatus, run.step, key => { rail.open = false; openStep(run.unit.id, key, { redo: stepStatus(get(), run.unit.id, key) === 'done' }); })));
  rail.open = wasOpen || !narrow();
}

/** Commands and questions share one field, always in reach. */
function commandBar(onCommand) {
  const field = textbox({ 'aria-label': 'Comando ou pergunta para a Aspen', placeholder: 'Pergunta ou comando' });
  function send(e) {
    e.preventDefault();
    const text = field.value.trim(), name = commandOf(text);
    if (!text) return;
    if (!name && !run) { toast('Espere a aula carregar para perguntar.'); return; }
    field.put('');
    if (name) onCommand(name); else openChat(where, text);
  }
  const form = h('form', { on: { submit: send } }, button('', { icon: 'menu', label: 'Ver os comandos', on: () => onCommand('LISTA') }), field, h('button', { type: 'submit', class: 'btn main', 'aria-label': 'Enviar' }, icon('send')));
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  return h('div', { class: 'cmd' }, form);
}

/** The lesson, which stays as it was while the learner looks at other pages. `ready` resolves when there is something on the stage. */
export function lessonScreen(theApp, { onCommand }) {
  app = theApp;
  if (!frame) {
    strip = h('div', { class: 'strip' });
    pocket = h('aside', { class: 'pocket', 'aria-label': 'À mão nesta unidade' });
    head = h('header', { class: 'lesson-head' });
    rail = h('details', { class: 'rail' });
    stage = h('div', { class: 'stage' });
    stage.addEventListener('click', e => { if (stray(e)) { e.preventDefault(); e.stopPropagation(); } }, { capture: true });
    frame = h('div', {}, h('div', { class: 'lesson' }, strip, head, rail, stage, pocket), commandBar(onCommand));
    const above = new ResizeObserver(holdSpot);
    [strip, head].forEach(x => above.observe(x));
  }
  return { el: frame, ready: run ? Promise.resolve().then(() => { drawHead(); drawRail(); }) : resume() };
}
/** Forgets the activity in memory so the lesson opens at the saved point. */
export function forget() {
  leave();
  run = null;
  stage?.replaceChildren();
}
/** What Aspen is told when the question comes from a part of the page outside the lesson. */
export const lessonNow = () => (run ? where() : null);
export const nowDoing = () => (run?.acts[run.i] ? `${stepOf(run.step).en}, ${unmarked(run.acts[run.i].label)}` : '');
/** Something is written on the stage and not answered yet. */
export const writing = () => !!stage && [...stage.querySelectorAll('input, textarea')].some(x => !x.readOnly && x.type !== 'checkbox' && x.value.trim());
