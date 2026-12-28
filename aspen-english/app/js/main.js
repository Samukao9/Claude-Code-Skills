// Boot, navigation and what every screen shares.
import { h, icon, button, dialog, toast } from './ui/dom.js';
import { mapScreen } from './ui/map.js';
import { lessonScreen, command, forget, redoPending, practise, flushDrafts, nowDoing, lessonNow, writing } from './ui/lesson.js';
import { progressScreen, notebookScreen, settingsScreen, finishDialog, pasteDialog } from './ui/pages.js';
import { guideScreen } from './ui/guide.js';
import { openFinder, asksFrom } from './ui/finder.js';
import { listenKeys } from './ui/keys.js';
import { closeSide } from './ui/side.js';
import { s, symbols, tree, SKY } from './ui/art.js';
import { applyLook, isDark, onLook } from './ui/look.js';
import { COMMANDS, place, stepStatus } from './core/session.js';
import { STEPS } from './core/plan.js';
import { mergeStates } from './core/progress.js';
import { createStore } from './core/store.js';
import { loadIndex, loadSounds, loadBooks, loadPron } from './data.js';
import { initAi } from './ai.js';
import { initVoice, prefs, stop } from './voice.js';
import { restoreBooks } from './book.js';
import { remoteStore, onClaude } from './platform.js';

// Safari only shows the pressed look of a button on a page that listens to touches.
document.addEventListener('touchstart', () => {}, { passive: true });
const PAGES = [['mapa', 'Mapa', 'map'], ['guia', 'Guia', 'guide'], ['aula', 'Aula', 'lesson'], ['caderno', 'Caderno', 'notebook'], ['progresso', 'Progresso', 'chart'], ['ajustes', 'Ajustes', 'tune']];
const TOLD = {
  CONTINUAR: 'Retomar do ponto em que parei', APROFUNDAR: 'Mais exemplos e prática deste assunto', REVISAR: 'Trabalhar as dificuldades acumuladas',
  SPEAKING: 'Simular uma conversa desta unidade', LISTENING: 'Ouvir e responder', SHADOWING: 'Imitar a fala em blocos',
  TESTE: 'Avaliar sem pistas', PROGRESSO: 'Ver desempenho e pendências', FINALIZAR: 'Gerar o registro para retomar',
};
const $ = id => document.getElementById(id);
const box = (() => { try { return window.localStorage; } catch { return null; } })();
const store = createStore({ storage: box, bring: read => catchUp(read) });
const app = { store, index: null, sounds: {}, books: {}, get learner() { return store.get().learner ?? {}; } };
let at = '';

/** An address cut in the middle of a letter stays as it came. */
const decoded = x => { try { return decodeURIComponent(x); } catch { return x; } };
/** "#guia/tempos" is the page "guia" with the path ["tempos"]. */
const route = (hash = location.hash) => { const [r, ...path] = hash.slice(1).split('/').map(decoded); return PAGES.some(p => p[0] === r) ? { r, path } : { r: 'mapa', path: [] }; };
const address = hash => { const { r, path } = route(hash); return [r, ...path].join('/'); };
/** Draws at once, so that whoever asked can go on from there. */
const goTo = r => { const left = address(); if (location.hash.slice(1) !== r) location.hash = r; draw(left); };

/** Without arguments, resumes. With a unit, moves the point there. With a command, runs it in the lesson. */
async function study(what, step) {
  if (COMMANDS.includes(what)) { goTo('aula'); await lessonReady; await command(what); return; }
  if (what) {
    const first = STEPS.find(s => stepStatus(store.get(), what, s.key) !== 'done')?.key ?? 'final';
    store.update(s => ({ ...s, pos: { unit: what, step: step ?? first, i: 0 } }));
    forget();
  }
  goTo('aula');
}
const paste = () => pasteDialog(app, () => { forget(); draw(); });
/** Practice that a page asks for. It ends with a way back to that page, or on it when it shows the result. */
async function practice(name, make, { report } = {}) {
  const back = location.hash;
  goTo('aula');
  await lessonReady;
  await practise(name, make, { back, report });
}
const setPrefs = change => { store.update(x => ({ ...x, prefs: { ...x.prefs, ...change } })); applyLook(store.get().prefs); };
const actions = { study, paste, setPrefs, redraw: () => draw(), practise: practice, next: nowDoing, redo: async p => { goTo('aula'); await lessonReady; await redoPending(p); }, saveProfile: p => store.update(x => ({ ...x, learner: { ...p, at: Date.now() } })) };

async function onCommand(name) {
  if (name === 'LISTA') {
    const d = dialog('Comandos', h('p', { class: 'muted' }, 'Toque em um ou escreva o nome dele no campo. Qualquer outra frase vai como pergunta para a Aspen.'),
      h('div', { class: 'cmdlist' }, COMMANDS.map(c => h('button', { type: 'button', class: 'btn', on: { click: () => { d.close(); onCommand(c); } } }, h('span', {}, c, h('small', {}, TOLD[c]))))),
      // On a phone the bar of the lesson has no room for these two.
      h('div', { class: 'row' }, button(isDark() ? 'Modo claro' : 'Modo escuro', { icon: isDark() ? 'sun' : 'moon', on: () => { d.close(); setPrefs({ look: isDark() ? 'light' : 'dark' }); } }), h('a', { class: 'btn', href: '#ajustes', on: { click: () => d.close() } }, icon('tune'), 'Ajustes')));
    return;
  }
  if (name === 'PROGRESSO') { goTo('progresso'); return; }
  if (name === 'FINALIZAR') { finishDialog(app, nowDoing()); return; }
  await command(name);
}

/** The pages behind this one and where each was left, so that going back lands on the same spot. */
const trail = [];
let landing;
/** Part of the page may still be loading: it insists until the page is tall enough, or until the learner scrolls. */
function land(y) {
  const { signal } = landing = new AbortController(), until = performance.now() + 3000;
  for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => landing.abort(), { signal, passive: true });
  (function insist() {
    if (signal.aborted) return;
    scrollTo({ top: y });
    if (Math.abs(scrollY - y) < 2 || performance.now() > until) landing.abort(); else requestAnimationFrame(insist);
  })();
}

let lessonReady = Promise.resolve();
/** `left` is the address the learner comes from. Without it, the page is drawn again in place. */
function draw(left = at && address()) {
  const { r, path } = route(), main = $('main'), here = address(), y = scrollY;
  flushDrafts();
  stop();
  closeSide();
  document.body.classList.toggle('in-lesson', r === 'aula');
  const { run } = app.index.byId[place(store.get(), app.index.units).unit];
  Object.assign(document.documentElement.dataset, { run, sky: SKY[run] });
  $('nav').replaceChildren(...PAGES.filter(p => p[0] !== 'ajustes').map(([key, name, i]) => h('a', { href: `#${key}`, class: key === 'aula' ? 'go' : null, 'aria-current': key === r ? 'page' : null }, icon(i), h('span', {}, name))));
  $('tools').lastChild.setAttribute('aria-current', r === 'ajustes' ? 'page' : 'false');
  if (r === 'aula') { const { el, ready } = lessonScreen(app, { onCommand }); lessonReady = ready; main.replaceChildren(el); }
  else main.replaceChildren({ mapa: mapScreen, guia: guideScreen, progresso: progressScreen, caderno: notebookScreen, ajustes: settingsScreen }[r](app, actions, path));
  if (r !== 'aula') document.title = `${main.querySelector('.page h1')?.textContent ?? PAGES.find(p => p[0] === r)[1]} | Aspen: inglês do A1 ao C2`;
  if (here !== left) {
    landing?.abort();
    const back = trail.at(-1)?.page === here && trail.pop();
    if (!back && left) trail.push({ page: left, y });
    if (trail.length > 40) trail.shift();
    // The lesson finds its own spot.
    if (back && r !== 'aula') land(back.y); else scrollTo({ top: 0 });
    if (left) main.focus({ preventScroll: true });
  }
  at = here;
}

/** The parts of the page around the screens. */
function drawFrame() {
  document.body.prepend(symbols());
  $('brand').prepend(s('svg', { viewBox: '-15 -46 30 48', 'aria-hidden': 'true' }, tree('gold-1', 0, 1, 46)));
  const look = button('', { label: '', on: () => setPrefs({ look: isDark() ? 'light' : 'dark' }) });
  const paint = () => { look.replaceChildren(icon(isDark() ? 'sun' : 'moon')); look.setAttribute('aria-label', isDark() ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'); look.title = look.getAttribute('aria-label'); };
  paint();
  onLook(paint);
  $('tools').replaceChildren(button('', { icon: 'search', label: 'Buscar no curso', title: 'Buscar no curso (tecla /)', on: openFinder }), look, h('a', { class: 'btn', href: '#ajustes', 'aria-label': 'Ajustes', title: 'Ajustes' }, icon('tune')));
}
const SYNC = { local: 'Salvo neste aparelho', syncing: 'Sincronizando', synced: 'Salvo e sincronizado', offline: 'Salvo neste aparelho, sem sincronizar' };
function drawSync() {
  const lost = !store.local && !['synced', 'syncing'].includes(store.status());
  $('sync').toggleAttribute('data-warn', lost);
  $('sync').textContent = lost ? 'Nada fica salvo nesta página: gere o registro antes de sair' : SYNC[store.status()];
}

const typing = () => !!document.activeElement?.matches('input, textarea');

/** Brings what was done on other devices. If the lesson went on there, and nobody is in the middle of something here, it opens at that point. */
async function catchUp(bring) {
  const pos = JSON.stringify(store.get().pos), { deeds } = store;
  await bring();
  if (!at || JSON.stringify(store.get().pos) === pos) return;
  flushDrafts();
  const inLesson = route().r === 'aula';
  if (inLesson && (store.deeds !== deeds || writing())) { toast('Chegou o progresso de outro aparelho. Você continua onde está.'); return; }
  forget();
  if (inLesson || !typing()) draw();
  if (inLesson) toast('A aula abriu onde você parou no outro aparelho.');
}

/** The first versions of the app kept what the learner told about themselves in a place of its own. */
const inherit = p => { if (p && !store.get().learner) store.update(x => ({ ...x, learner: p }), { quiet: true }); };

async function connect() {
  const remote = await remoteStore().catch(() => null);
  if (!remote) return;
  await catchUp(() => store.connect(remote));
  if (!store.get().learner) inherit(await remote.profile().catch(() => null));
  if (at === 'ajustes' && !typing()) draw();
}

/** How long a device with nothing kept waits for the database before it starts a first lesson, in ms. */
const PATIENCE = 3000;

/** What every page needs. When it does not arrive, the page says so, and the learner decides when to try again. */
async function load() {
  const say = (...what) => $('main').replaceChildren(h('div', { class: 'page' }, what));
  for (;;) {
    try { [app.index, app.sounds, app.books] = await Promise.all([loadIndex(), loadSounds(), loadBooks(), loadPron()]); return; } catch { /* said below */ }
    await new Promise(again => say(h('h1', {}, 'A montanha não carregou'), h('p', {}, 'Verifique a conexão e tente de novo. Seu progresso está guardado.'), button('Tentar de novo', { icon: 'again', kind: 'main', on: again })));
    say(h('p', {}, 'Preparando a montanha.'));
    $('main').focus({ preventScroll: true });
  }
}

async function start(data) {
  if (data?.state) store.update(x => mergeStates(x, data.state), { quiet: true });
  try { inherit(JSON.parse(box?.getItem('teresa:profile') ?? 'null')); } catch { /* nothing kept there */ }
  let worn = '';
  /** The voice and the look follow what the learner chose, here or on another device. */
  const tune = x => {
    prefs.rate = x.prefs?.rate ?? 1;
    const now = JSON.stringify([x.prefs?.look, x.prefs?.size]);
    if (x.prefs && now !== worn) { worn = now; applyLook(x.prefs); }
  };
  tune(store.get());
  drawFrame();
  listenKeys();
  const isNew = !store.get().pos, linked = connect();
  await load();
  if (isNew && onClaude()) await Promise.race([linked.catch(() => {}), new Promise(ok => setTimeout(ok, PATIENCE))]);
  asksFrom(() => (route().r === 'aula' && lessonNow()) || { unit: app.index.byId[place(store.get(), app.index.units).unit], step: 'Grammar', activity: `Looking something up in the course, on the page "${document.querySelector('main h1')?.textContent}". The question may be about any other subject.`, open: false, learner: app.learner });
  draw();
  drawSync();
  store.subscribe(x => { drawSync(); tune(x); });
  try { history.scrollRestoration = 'manual'; } catch { /* the browser keeps its own way */ }
  addEventListener('hashchange', e => { if (address() !== at) draw(address(new URL(e.oldURL).hash)); });
  $('skip').addEventListener('click', e => { e.preventDefault(); $('main').focus(); });
  addEventListener('pagehide', () => { flushDrafts(); store.flush(); });
  addEventListener('online', () => catchUp(() => store.sync()));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') catchUp(() => store.sync()); else { flushDrafts(); store.flush(); } });
  initAi();
  initVoice();
  restoreBooks();
}

window.claude?.hot?.snapshot?.(() => ({ state: store.get() }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
