// Boot, navigation and what every screen shares.
import { h, icon, button, dialog, toast } from './ui/dom.js';
import { mapScreen } from './ui/map.js';
import { lessonScreen, command, forget, redoPending, flushDrafts, nowDoing, writing } from './ui/lesson.js';
import { progressScreen, notebookScreen, settingsScreen, finishDialog, pasteDialog } from './ui/pages.js';
import { closeSide } from './ui/side.js';
import { COMMANDS, place, stepStatus } from './core/session.js';
import { STEPS } from './core/plan.js';
import { mergeStates } from './core/progress.js';
import { createStore } from './core/store.js';
import { loadIndex, loadSounds, loadBooks, loadPron } from './data.js';
import { initAi } from './ai.js';
import { initVoice, prefs, stop } from './voice.js';
import { restoreBooks } from './book.js';
import { remoteStore, onClaude } from './platform.js';

const PAGES = [['mapa', 'Mapa', 'map'], ['aula', 'Aula', 'lesson'], ['progresso', 'Progresso', 'chart'], ['caderno', 'Caderno', 'notebook'], ['ajustes', 'Ajustes', 'tune']];
const TOLD = {
  CONTINUAR: 'Retomar do ponto em que parei', APROFUNDAR: 'Mais exemplos e prática deste assunto', REVISAR: 'Trabalhar as dificuldades acumuladas',
  SPEAKING: 'Simular uma conversa desta unidade', LISTENING: 'Ouvir e responder', SHADOWING: 'Imitar a fala em blocos',
  TESTE: 'Avaliar sem pistas', PROGRESSO: 'Ver desempenho e pendências', FINALIZAR: 'Gerar o registro para retomar',
};
const $ = id => document.getElementById(id);
const box = (() => { try { return window.localStorage; } catch { return null; } })();
const store = createStore({ storage: box, bring: read => catchUp(read) });
const app = { store, index: null, sounds: {}, books: {}, learner: {} };
let remote = null, linked = null, at = '';

const route = () => { const r = location.hash.slice(1); return PAGES.some(p => p[0] === r) ? r : 'mapa'; };
/** Draws at once, so that whoever asked can go on from there. */
const goTo = r => { if (route() !== r) location.hash = r; draw(); };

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
const actions = { study, paste, next: nowDoing, redo: async p => { goTo('aula'); await lessonReady; await redoPending(p); }, saveProfile };

function saveProfile(p) {
  app.learner = p;
  try { box?.setItem('teresa:profile', JSON.stringify(p)); } catch { /* kept for this visit */ }
  remote?.saveProfile(p).catch(() => toast('Não consegui sincronizar agora. Ficou salvo neste aparelho.'));
}

async function onCommand(name) {
  if (name === 'LISTA') {
    const d = dialog('Comandos', h('p', { class: 'muted' }, 'Toque em um ou escreva o nome dele no campo. Qualquer outra frase vai como pergunta para a Teresa.'),
      h('div', { class: 'cmdlist' }, COMMANDS.map(c => h('button', { type: 'button', class: 'btn', on: { click: () => { d.close(); onCommand(c); } } }, h('span', {}, c, h('small', {}, TOLD[c]))))));
    return;
  }
  if (name === 'PROGRESSO') { goTo('progresso'); return; }
  if (name === 'FINALIZAR') { finishDialog(app, nowDoing()); return; }
  await command(name);
}

let lessonReady = Promise.resolve();
function draw() {
  const r = route(), main = $('main');
  flushDrafts();
  stop();
  closeSide();
  document.body.classList.toggle('in-lesson', r === 'aula');
  document.documentElement.dataset.run = app.index.byId[place(store.get(), app.index.units).unit].run;
  $('nav').replaceChildren(...PAGES.map(([key, name, i]) => h('a', { href: `#${key}`, 'aria-current': key === r ? 'page' : null, data: ['mapa', 'progresso'].includes(key) ? { keep: '1' } : {} }, icon(i), h('span', {}, name))));
  if (r === 'aula') { const { el, ready } = lessonScreen(app, { onCommand }); lessonReady = ready; main.replaceChildren(el); }
  else main.replaceChildren({ mapa: mapScreen, progresso: progressScreen, caderno: notebookScreen, ajustes: settingsScreen }[r](app, actions));
  if (r !== 'aula') document.title = `${PAGES.find(p => p[0] === r)[1]} | Teresa: inglês do A1 ao C2`;
  if (r !== at) { scrollTo({ top: 0 }); if (at) main.focus({ preventScroll: true }); }
  at = r;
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
  const inLesson = route() === 'aula';
  if (inLesson && (store.deeds !== deeds || writing())) { toast('Chegou o progresso de outro aparelho. Você continua onde está.'); return; }
  forget();
  if (inLesson || !typing()) draw();
  if (inLesson) toast('A aula abriu onde você parou no outro aparelho.');
}

async function connect() {
  remote = await remoteStore().catch(() => null);
  if (!remote) return;
  await catchUp(() => store.connect(remote));
  const saved = await remote.profile().catch(() => null);
  if (saved && !app.learner.about && !app.learner.name) { app.learner = saved; try { box?.setItem('teresa:profile', JSON.stringify(saved)); } catch { /* fine */ } }
  if (at === 'ajustes' && !typing()) draw();
}

/** How long a device with nothing kept waits for the database before it starts a first lesson, in ms. */
const PATIENCE = 3000;

async function start(data) {
  if (data?.state) store.update(s => mergeStates(s, data.state), { quiet: true });
  try { app.learner = JSON.parse(box?.getItem('teresa:profile') ?? '{}') ?? {}; } catch { app.learner = {}; }
  const tune = s => { prefs.rate = s.prefs?.rate ?? 1; };
  tune(store.get());
  const isNew = !store.get().pos;
  linked ??= connect();
  try {
    [app.index, app.sounds, app.books] = await Promise.all([loadIndex(), loadSounds(), loadBooks(), loadPron()]);
  } catch {
    $('main').replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'A montanha não carregou'), h('p', {}, 'Verifique a conexão e tente de novo. Seu progresso está guardado.'), button('Tentar de novo', { icon: 'again', kind: 'main', on: () => start(data) })));
    return;
  }
  if (isNew && onClaude()) await Promise.race([linked.catch(() => {}), new Promise(ok => setTimeout(ok, PATIENCE))]);
  draw();
  drawSync();
  store.subscribe(s => { drawSync(); tune(s); });
  addEventListener('hashchange', () => { if (route() !== at) draw(); });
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
