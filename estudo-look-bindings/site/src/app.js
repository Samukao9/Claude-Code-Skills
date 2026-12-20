// Rental Attendant: hash routes, lessons with Portuguese or Spanish help, the release calculator and practice.
import { LESSONS } from './content/lessons.js';
import { GLOSSARY } from './content/glossary.js';
import { EXAMS } from './content/exams.js';
import { CHAPTERS } from './content/chapters.js';
import { COLS, ROWS } from './content/chart.js';
import { FIGS } from './figures.js';
import { computeSetting } from './lib/release.js';
import { calcInput } from './lib/calcinput.js';
import { scoreExam } from './lib/quiz.js';
import { newCard, review } from './lib/srs.js';
import { store } from './lib/store.js';
import { LANGS, pick } from './lib/lang.js';
import { parseRoute } from './lib/route.js';
import { makeMatcher, linkTerms } from './lib/terms.js';
import { pagesLabel, fold } from './lib/format.js';
import { makeDrill } from './lib/drill.js';
import * as P from './lib/progress.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const main = $('#main');

// ---------- icons (one stroke family, 24px) ----------
const ICON = {
  book: '<path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2z"/><path d="M22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z"/>',
  calc: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h8"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  cross: '<path d="M6 6l12 12M18 6 6 18"/>',
  warn: '<path d="M12 3 22 20H2z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  prev: '<path d="M15 5l-7 7 7 7"/>',
  sound: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  word: '<path d="M4 5h7M7.5 3v2M5.5 12.5c2.5-1.5 4.5-4.5 5-7.5M6 8.5c1 2 3 4 5 5"/><path d="m13 21 4-9 4 9M14.4 18h5.2"/>',
  exam: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 10h6M9 14h6M9 18h3"/>',
  cards: '<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v11"/>',
  dial: '<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4M12 3v2M4 13H2M22 13h-2"/>',
  pt: '<path d="M4 6h16v10H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
};
const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;

// ---------- help language (Portuguese or Spanish) and listening ----------
const isLang = l => typeof l === 'string' && Object.hasOwn(LANGS, l);
let helpLang = isLang(store.get('helpLang')) ? store.get('helpLang') : 'pt';
const HL = () => LANGS[helpLang];
const H = x => pick(x, helpLang);
const TERM_INDEX = new Map(GLOSSARY.map((g, i) => [g, i]));
const matcher = makeMatcher(GLOSSARY);
const linked = text => linkTerms(String(text), matcher)
  .map(s => (s.term ? `<button type="button" class="term" data-term="${TERM_INDEX.get(s.term)}">${esc(s.text)}</button>` : esc(s.text)))
  .join('');
const ptBtn = () => `<button type="button" class="pt-btn" aria-expanded="false">${HL().code}<span class="sr"> ${HL().show}</span></button>`;
const sayBtn = text => `<button type="button" class="say" data-say="${esc(text)}" aria-label="Listen in English">${icon('sound')}<span>Listen</span></button>`;
const ptText = x => `<p class="pt" lang="${HL().tag}">${esc(H(x))}</p>`;
const helpSpan = (x, cls = '') => `<span${cls ? ` class="${cls}"` : ''} lang="${HL().tag}">${esc(H(x))}</span>`;
const langPick = () => `<div class="langpick"><span class="lp-label" id="lp-l">Help in</span><span class="lp-seg" role="group" aria-labelledby="lp-l">${Object.entries(LANGS).map(([k, l]) => `<button type="button" data-help-lang="${k}" lang="${l.tag}" aria-pressed="${k === helpLang}">${l.name}</button>`).join('')}</span></div>`;
const tools = en => `<div class="tools">${ptBtn()}${en ? sayBtn(en) : ''}</div>`;
const para = (en, x) => `<div class="para scope"><p>${linked(en)}</p>${ptText(x)}${tools(en)}</div>`;

const tag = t => (t === 'retail' ? '<span class="tag retail">Retail</span>' : t === 'rental' ? '<span class="tag">Rental</span>' : '');
const ftIn = inches => `${Math.floor(inches / 12)}'${inches % 12}"`;
const kg = lb => Math.round(lb * 0.4536);
const meters = inches => (inches * 0.0254).toFixed(2).replace('.', ',');

const head = (title, en, x, kicker = '') => `<header class="vhead band"><div class="wrap">${kicker}<h1 tabindex="-1">${esc(title)}</h1>${en ? `<div class="para scope"><p>${esc(en)}</p>${ptText(x)}${tools()}</div>` : ''}</div></header>`;

// ---------- progress (browser, plus the person's Claude account when available) ----------
let progress = P.mergeProgress(store.get('progress', null), null);
// A random name for this device, so drills done offline on two devices add up after a sync.
const DEVICE = (() => {
  const d = store.get('device', null);
  if (typeof d === 'string' && /^[a-z0-9]{4,16}$/.test(d)) return d;
  const id = Math.random().toString(36).slice(2, 10) || 'device';
  store.set('device', id);
  return id;
})();
const sync = { ref: null, ready: false, writing: false, again: false, timer: 0 };

function save() {
  store.set('progress', progress);
  if (!sync.ready) return;
  clearTimeout(sync.timer);
  sync.timer = setTimeout(flush, 1200);
}

async function flush() {
  if (sync.writing) { sync.again = true; return; }
  sync.writing = true;
  try { await sync.ref.set(progress); } catch { /* keep the browser copy */ }
  sync.writing = false;
  if (sync.again) { sync.again = false; flush(); }
}

function syncNote(where) {
  const el = $('#sync-note');
  if (el) el.textContent = where === 'account'
    ? 'Your progress is saved to your Claude account, so it follows you to other devices.'
    : 'Your progress is saved in this browser.';
}

async function startSync() {
  const cl = window.claude;
  if (!cl || typeof cl.use !== 'function') return;
  try {
    const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    sync.ref = db.doc(`data/users/${id}/progress`);
    const timer = setTimeout(() => syncNote('browser'), 10000);
    sync.ref.onSnapshot(snap => {
      clearTimeout(timer);
      const remote = snap.exists ? snap.data() : null;
      const merged = P.mergeProgress(progress, remote);
      if (!P.sameProgress(merged, progress)) {
        progress = merged;
        store.set('progress', progress);
        const v = parseRoute(location.hash).view;
        if (v === 'home' || v === 'learn') render();
      }
      if (snap.metadata && snap.metadata.fromCache) return; // only write once the server has answered
      sync.ready = true;
      syncNote('account');
      if (P.hasProgress(progress) && !P.sameProgress(P.mergeProgress(remote, null), progress)) save();
    }, () => { clearTimeout(timer); syncNote('browser'); });
  } catch { /* stay in this browser */ }
}

let tts = null;
let speaking = null;
function startTts() {
  const cl = window.claude;
  if (!cl || typeof cl.use !== 'function') return;
  cl.use('tts').then(t => {
    if (!t) return;
    tts = t;
    document.documentElement.classList.add('has-tts');
    if (typeof t.onState === 'function') t.onState(({ state }) => { if (state !== 'speaking' && state !== 'paused') stopMark(); });
  }).catch(() => {});
}
function stopMark() { if (speaking) speaking.classList.remove('on'); speaking = null; }
function say(btn) {
  if (!tts) return;
  if (speaking === btn) { stopMark(); try { tts.stop(); } catch { /* ignore */ } return; }
  stopMark();
  speaking = btn;
  btn.classList.add('on');
  tts.speak(btn.dataset.say, { language: 'en', rate: 0.85 }).then(() => { if (speaking === btn) stopMark(); }).catch(err => {
    if (speaking === btn) stopMark();
    if (err && err.code === 'not_granted') { tts = null; document.documentElement.classList.remove('has-tts'); }
  });
}

// ---------- word sheet ----------
let sheetFrom = null;
function openTerm(i, from) {
  const g = GLOSSARY[i];
  if (!g) return;
  $('#sheet-t').textContent = g.en;
  $('#sheet-pt').textContent = H(g);
  $('#sheet-def').textContent = g.def.en;
  $('#sheet-defpt').textContent = H(g.def);
  $('#sheet-say').dataset.say = `${g.en}. ${g.def.en}`;
  $('#sheet').hidden = false;
  sheetFrom = from;
  $('#sheet-x').focus();
}
function closeSheet() {
  if ($('#sheet').hidden) return;
  $('#sheet').hidden = true;
  if (sheetFrom && document.contains(sheetFrom)) sheetFrom.focus();
  sheetFrom = null;
}

// ---------- home ----------
const how = () => [
  ['word', `Tap an underlined word to see it in ${HL().word}, with its meaning.`, { pt: 'Toque numa palavra sublinhada para ver em português, com o significado.', es: 'Toca una palabra subrayada para verla en español, con su significado.' }],
  ['pt', `Read the English first. Then tap ${HL().code} under a paragraph to check the ${HL().word}. Choose Portuguese or Spanish help at the top of this page.`, { pt: 'Leia primeiro em inglês. Depois toque em PT embaixo do parágrafo para conferir em português. Escolha a ajuda em português ou espanhol no alto desta página.', es: 'Lee primero en inglés. Después toca ES debajo del párrafo para comprobarlo en español. Elige la ayuda en portugués o español arriba en esta página.' }],
  ['check', 'End each lesson with its 3 quick questions. Your progress is saved.', { pt: 'Termine cada lição com as 3 perguntas rápidas. Seu progresso fica salvo.', es: 'Termina cada lección con sus 3 preguntas rápidas. Tu progreso queda guardado.' }],
  ['calc', 'Practice the release chart with the calculator and the drills: they show every step.', { pt: 'Treine a tabela de regulagem com a calculadora e os treinos: eles mostram cada passo.', es: 'Practica la tabla de ajuste con la calculadora y los ejercicios: muestran cada paso.' }],
  ['exam', 'Take the Rental mock review: 20 questions, 17 to pass, and questions 8 to 18 must all be right.', { pt: 'Faça o simulado de Rental: 20 questões, 17 para passar, e as questões 8 a 18 têm que estar todas certas.', es: 'Haz el simulacro de Rental: 20 preguntas, 17 para aprobar, y las preguntas 8 a 18 tienen que estar todas correctas.' }],
  ['sound', 'Tap Listen to hear the English read slowly.', { pt: 'Toque em Listen para ouvir o inglês devagar.', es: 'Toca Listen para escuchar el inglés despacio.' }],
];

function home() {
  const next = P.continueLesson(LESSONS, progress);
  const nl = next && LESSONS.find(l => l.id === next);
  const done = LESSONS.filter(l => P.lessonDone(l, progress)).length;
  const started = Boolean(progress.lastLesson) || P.hasProgress(progress);
  const rental = progress.exams.rental?.best;
  const cta = nl
    ? `<a class="btn" href="#learn-${nl.id}">${icon('book')}<span>${started ? 'Continue' : 'Start'}: ${esc(nl.title.en)}</span></a>`
    : `<a class="btn" href="#practice">${icon('check')}<span>All lessons done: practice</span></a>`;
  return `
<section class="hero band"><div class="wrap hero-grid">
  <div>
    <h1 tabindex="-1">Rental Attendant</h1>
    <div class="para scope"><p class="lead">Learn the LOOK binding manual 2026/27 in English. Help in Portuguese or Spanish is one tap away on every word and paragraph.</p>${ptText({ pt: 'Aprenda o manual de fixações LOOK 2026/27 em inglês. A ajuda em português ou espanhol está a um toque, em cada palavra e em cada parágrafo.', es: 'Aprende el manual de fijaciones LOOK 2026/27 en inglés. La ayuda en portugués o español está a un toque, en cada palabra y en cada párrafo.' })}${tools()}</div>
    ${langPick()}
    <div class="cta">${cta}<a class="btn line" href="#calc">${icon('calc')}<span>Release calculator</span></a></div>
  </div>
  <figure class="hero-fig">${FIGS.bindingOverview()}</figure>
</div></section>
<section class="wrap sec">
  <h2>Your progress</h2>
  <div class="stats">
    <a class="stat" href="#learn"><b>${done}<small> / ${LESSONS.length}</small></b><span>lessons done</span></a>
    <a class="stat" href="#practice-cards"><b>${cardsDue().length}</b><span>flashcards to review</span></a>
    <a class="stat" href="#practice-rental"><b>${rental ? `${esc(rental.correct)}<small> / ${esc(rental.total)}</small>` : '–'}</b><span>${rental ? (rental.passed ? 'best Rental review: passed' : 'best Rental review') : 'Rental review not taken'}</span></a>
    <a class="stat" href="#practice-drills"><b>${esc(progress.drills.right)}<small> / ${esc(progress.drills.total)}</small></b><span>calculation drills right</span></a>
  </div>
  <h3>Chapters</h3>
  <ul class="chapters">${P.chapterStats(LESSONS, progress).map(c => {
    const ch = CHAPTERS.find(x => x.n === c.chapter);
    return `<li><a class="crow" href="#learn-${c.lessons[0]}"><span class="ct">${esc(ch.title.en)}</span><span class="cn">${c.done} of ${c.total} answers</span><span class="meter" role="img" aria-label="${c.pct}% done"><i style="width:${c.pct}%"></i></span></a></li>`;
  }).join('')}</ul>
</section>
<section class="wrap sec">
  <h2>How to study here</h2>
  <ul class="how-list">${how().map(([ic, en, x]) => `<li class="scope${ic === 'sound' ? ' tts-only' : ''}"><span class="hi">${icon(ic)}</span><div><p>${esc(en)}</p>${ptText(x)}<div class="tools">${ptBtn()}</div></div></li>`).join('')}</ul>
</section>`;
}

// ---------- learn ----------
function lessonRow(l) {
  const got = l.checks.filter((_, i) => progress.lessons[l.id]?.checks[i] === true).length;
  const done = got === l.checks.length;
  return `<li><a class="lrow${done ? ' done' : ''}" href="#learn-${l.id}">
    <span class="lstate" aria-hidden="true">${done ? icon('check') : `${got}/${l.checks.length}`}</span>
    <span class="ltext"><b>${esc(l.title.en)}</b>${helpSpan(l.title, 'lpt')}<span class="lmeta">${pagesLabel(l.pages)}${tag(l.tag)}<span class="sr">${done ? 'Done' : `${got} of ${l.checks.length} quick questions right`}</span></span></span>
    ${icon('next', 'chev')}</a></li>`;
}

function learn() {
  const stats = P.chapterStats(LESSONS, progress);
  return head('Learn', `${LESSONS.length} lessons in ${CHAPTERS.length} chapters, in the order of the manual. Lessons only for Retail have a Retail tag: you can skip them for rental work.`,
    { pt: `${LESSONS.length} lições em ${CHAPTERS.length} capítulos, na ordem do manual. As lições só de Retail (loja) têm a etiqueta Retail: dá para pular no trabalho de aluguel.`, es: `${LESSONS.length} lecciones en ${CHAPTERS.length} capítulos, en el orden del manual. Las lecciones solo de Retail (tienda) tienen la etiqueta Retail: puedes saltarlas en el trabajo de alquiler.` })
    + `<div class="wrap mid sec">${CHAPTERS.map(ch => {
      const s = stats.find(x => x.chapter === ch.n);
      return `<section class="chap"><h2><span class="num">${ch.n}</span> ${esc(ch.title.en)}</h2><p class="chap-pt" lang="${HL().tag}">${esc(H(ch.title))}</p>
        <span class="meter" role="img" aria-label="${s.pct}% done"><i style="width:${s.pct}%"></i></span>
        <ul class="lessons">${LESSONS.filter(l => l.chapter === ch.n).map(lessonRow).join('')}</ul></section>`;
    }).join('')}</div>`;
}

// ---------- lesson ----------
function block(b) {
  if (b.type === 'p') return para(b.en, b);
  if (b.type === 'tip' || b.type === 'warn') {
    const label = b.type === 'tip' ? 'Tip.' : 'Warning.';
    return `<aside class="note ${b.type} scope">${icon(b.type)}<div><p><b>${label}</b> ${linked(b.en)}</p>${ptText(b)}${tools(b.en)}</div></aside>`;
  }
  if (b.type === 'figure') {
    return `<figure class="figbox scope">${FIGS[b.fig]()}<figcaption>${esc(b.caption.en)}${ptText(b.caption)}${tools()}</figcaption></figure>`;
  }
  if (b.type === 'table') {
    return `<figure class="tbl scope"><figcaption>${esc(b.caption.en)}</figcaption>${ptText(b.caption)}<div class="scroll"><table class="${b.head.length > 2 ? 'stack' : ''}"><thead><tr>${b.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${tools()}</figure>`;
  }
  return '';
}

function checkBlock(L, i) {
  const q = L.checks[i];
  const before = progress.lessons[L.id]?.checks[i] === true;
  return `<div class="q scope" data-lesson="${L.id}" data-i="${i}">
    <p class="qtext">${i + 1}. ${linked(q.q.en)}</p>${ptText(q.q)}
    <div class="opts">${q.options.map((o, k) => `<button type="button" class="opt" data-check="${k}"><span class="ol">${'abcd'[k]}</span><span>${esc(o.en)}<span class="pt opt-pt" lang="${HL().tag}">${esc(H(o))}</span></span></button>`).join('')}</div>
    <div class="tools">${ptBtn()}${before ? `<span class="tag">${icon('check')} Right before</span>` : ''}</div>
    <div class="vbox" aria-live="polite"></div>
  </div>`;
}

const verdict = (ok, en, x) => `<div class="verdict ${ok ? 'ok' : 'no'} scope">${icon(ok ? 'check' : 'cross')}<div><p><b>${ok ? 'Right.' : 'Not quite.'}</b> ${linked(en)}</p>${ptText(x)}<div class="tools">${ptBtn()}</div></div></div>`;

function doneNote(L) {
  const i = LESSONS.indexOf(L);
  const nx = LESSONS[i + 1];
  return `<p class="done-note">${icon('check')}<span>Lesson done. ${nx ? `Next: <a href="#learn-${nx.id}">${esc(nx.title.en)}</a>` : '<a href="#practice">Go to practice</a>'}</span></p>`;
}

function lesson(r) {
  const L = LESSONS.find(l => l.id === r.id);
  const ch = CHAPTERS.find(c => c.n === L.chapter);
  const i = LESSONS.indexOf(L);
  const prev = LESSONS[i - 1];
  const nx = LESSONS[i + 1];
  const words = L.terms.map(t => GLOSSARY.find(g => g.en === t)).filter(Boolean);
  return `<header class="vhead band"><div class="wrap narrow">
      <p class="kicker"><a href="#learn">Learn</a> · Chapter ${ch.n}, ${esc(ch.title.en)}</p>
      <h1 tabindex="-1">${esc(L.title.en)}</h1>
      <p class="sub-pt" lang="${HL().tag}">${esc(H(L.title))}</p>
      <p class="meta">${pagesLabel(L.pages)} ${tag(L.tag)}</p>
    </div></header>
    <article class="wrap narrow sec lesson">
      <section class="inshort scope"><h2>In short</h2><p>${linked(L.summary.en)}</p>${ptText(L.summary)}${tools(L.summary.en)}</section>
      ${L.blocks.map(block).join('')}
      <section class="words"><h2>Words in this lesson</h2><ul>${words.map(g => `<li><button type="button" class="term" data-term="${TERM_INDEX.get(g)}"><b>${esc(g.en)}</b>${helpSpan(g)}</button></li>`).join('')}</ul></section>
      <section class="checks"><h2>Quick check</h2>${L.checks.map((_, k) => checkBlock(L, k)).join('')}<div id="ldone">${P.lessonDone(L, progress) ? doneNote(L) : ''}</div></section>
      <nav class="pager" aria-label="Lessons">${prev ? `<a class="prev" href="#learn-${prev.id}"><span>Previous</span><b>${esc(prev.title.en)}</b></a>` : ''}${nx ? `<a class="next" href="#learn-${nx.id}"><span>Next</span><b>${esc(nx.title.en)}</b></a>` : ''}</nav>
    </article>`;
}

function answerCheck(btn) {
  const box = btn.closest('.q');
  const L = LESSONS.find(l => l.id === box.dataset.lesson);
  const i = Number(box.dataset.i);
  const q = L.checks[i];
  const k = Number(btn.dataset.check);
  const ok = k === q.answer;
  $$('.opt', box).forEach((b, j) => {
    b.disabled = true;
    if (j === q.answer) b.classList.add('right');
    else if (j === k) b.classList.add('wrong');
  });
  $('.vbox', box).innerHTML = verdict(ok, q.why.en, q.why) + (ok ? '' : '<button type="button" class="btn line small" data-retry>Try again</button>');
  progress = P.recordCheck(progress, L.id, i, ok, Date.now());
  save();
  if (P.lessonDone(L, progress)) $('#ldone').innerHTML = doneNote(L);
}

// ---------- calculator ----------
const EXAMPLE = { wu: 'lb', w: '100', hu: 'ft', ft: '4', inch: '8', cm: '', age: '30', pref: 'I', bsl: '280' };
const PREFS = [
  ['-I', 'Discretionary: toe one row up from type I (p.72).'],
  ['I', 'Type I: the chart as printed. Lower settings, easier release.'],
  ['II', 'Type II: one row down.'],
  ['III', 'Type III: two rows down. Higher settings, harder release.'],
  ['III+', 'Discretionary: heel one row down from type III (p.72).'],
];
let calcState = { ...EXAMPLE, ...store.get('calc', {}) };

const radio = (name, value, label, checked) => `<label><input type="radio" name="${name}" value="${esc(value)}"${checked ? ' checked' : ''}>${esc(label)}</label>`;

function calc() {
  const s = calcState;
  return head('Release calculator', 'The five steps of p.70 on the chart of p.71. The row and the column you use light up on the chart.',
    { pt: 'Os cinco passos da p.70 na tabela da p.71. A linha e a coluna usadas acendem na tabela.', es: 'Los cinco pasos de la p.70 en la tabla de la p.71. La fila y la columna que usas se iluminan en la tabla.' })
    + `<div class="wrap sec"><div class="calc-grid">
    <form id="cf" class="cform" novalidate>
      <p class="sample" id="sample">Filled in with the example from the manual, p.70. Change any value.</p>
      <div class="field"><label for="w">Weight</label><div class="irow"><input id="w" name="w" type="number" inputmode="decimal" min="1" step="any" value="${esc(s.w)}"><span class="seg">${radio('wu', 'lb', 'lb', s.wu === 'lb')}${radio('wu', 'kg', 'kg', s.wu === 'kg')}</span></div></div>
      <div class="field"><label for="${s.hu === 'cm' ? 'cm' : 'ft'}">Height (optional)</label>
        <div class="irow"><span class="irow" id="hft"${s.hu === 'cm' ? ' hidden' : ''}><input id="ft" name="ft" type="number" inputmode="numeric" min="0" aria-label="Feet" value="${esc(s.ft)}"><span class="unit">ft</span><input id="inch" name="inch" type="number" inputmode="numeric" min="0" max="11" aria-label="Inches" value="${esc(s.inch)}"><span class="unit">in</span></span>
        <span class="irow" id="hcm"${s.hu === 'cm' ? '' : ' hidden'}><input id="cm" name="cm" type="number" inputmode="decimal" min="0" aria-label="Centimetres" value="${esc(s.cm)}"></span>
        <span class="seg">${radio('hu', 'ft', 'ft/in', s.hu !== 'cm')}${radio('hu', 'cm', 'cm', s.hu === 'cm')}</span></div>
        <p class="hint">If height and weight give different codes, the one nearer the top of the chart wins.</p></div>
      <div class="field"><label for="age">Age</label><input id="age" name="age" type="number" inputmode="numeric" min="1" max="110" value="${esc(s.age)}"></div>
      <fieldset class="field"><legend>Release Preference (skier type)</legend><div class="seg five">${PREFS.map(([v]) => radio('pref', v, v, s.pref === v)).join('')}</div><p class="hint" id="pref-hint"></p></fieldset>
      <div class="field"><label for="bsl">Boot sole length (mm)</label><input id="bsl" name="bsl" type="number" inputmode="numeric" min="1" value="${esc(s.bsl)}"><p class="hint">Printed on the side of the boot heel.</p></div>
      <div class="factions"><button type="button" class="btn line small" data-calc-act="example">Manual example</button><button type="button" class="btn line small" data-calc-act="random">Random skier</button><button type="button" class="btn line small" data-calc-act="clear">Clear</button></div>
    </form>
    <div id="cout" class="result" aria-live="polite"></div>
  </div></div>
  <section class="wrap sec" aria-labelledby="chart-h"><h2 id="chart-h">Binding adjustment chart</h2><p class="muted">Manual p.71. Indicator values by skier code (rows) and boot sole length (columns). A hatched box is empty: move across the same row to the nearest value.</p>
    <div class="scroll chart-wrap" id="chart"></div>
    <p class="legend"><span><i class="l-row"></i>Row and column you use</span><span><i class="l-hit"></i>Your indicator value</span><span><i class="l-src"></i>Weight or height you read in step 1</span><span><i class="l-empty"></i>Empty box</span></p>
  </section>`;
}

function readCalc() {
  const f = $('#cf');
  const val = n => (f.elements[n] ? f.elements[n].value : '');
  return { wu: val('wu'), w: val('w'), hu: val('hu'), ft: val('ft'), inch: val('inch'), cm: val('cm'), age: val('age'), pref: val('pref'), bsl: val('bsl') };
}

const lbLabel = ([a, b]) => (b === Infinity ? `≥ ${a}` : `${a}–${b}`);

function chartTable(r) {
  const hits = new Map();
  if (r && r.ok) {
    const add = (code, ind) => hits.set(code, ind);
    if (r.split) { add(r.split.toe.code, r.split.toe.indicator); add(r.split.heel.code, r.split.heel.indicator); }
    else add(r.finalCode, r.indicator);
  }
  const colOn = r && r.ok ? r.col.n : 0;
  const cell = (row, v, n) => {
    const hit = hits.get(row.code);
    const cls = [v == null ? 'empty' : '', n === colOn ? 'col-on' : '', hit && hit.col === n ? 'hit' : '', hit && hit.shifted && hit.wantedCol === n ? 'wanted' : ''].filter(Boolean).join(' ');
    return `<td${cls ? ` class="${cls}"` : ''}>${v == null ? '<span class="sr">empty</span>' : v}</td>`;
  };
  return `<table class="chart"><thead><tr><th rowspan="3" class="code" scope="col">Code</th><th rowspan="3" scope="col">Weight (lb)</th><th rowspan="3" scope="col">Height</th><th colspan="8" scope="colgroup">Boot sole length (mm) / boot on the shop form</th><th colspan="2" scope="colgroup">Torque (Nm)</th></tr>
    <tr>${COLS.map(c => `<th scope="col"${c.n === colOn ? ' class="col-on"' : ''}>${esc(c.label)}</th>`).join('')}<th rowspan="2" scope="col">Twist</th><th rowspan="2" scope="col">Forward lean</th></tr>
    <tr class="shop">${COLS.map(c => `<th scope="col"${c.n === colOn ? ' class="col-on"' : ''}>${esc(c.shop)}</th>`).join('')}</tr></thead>
    <tbody>${ROWS.map(row => {
      const on = hits.has(row.code);
      const wSrc = r && r.ok && r.weightCode === row.code;
      const hSrc = r && r.ok && r.heightCode === row.code;
      return `<tr${on ? ' class="row-on"' : ''}><th scope="row" class="code">${row.code}</th><td${wSrc ? ' class="src"' : ''}>${row.lb ? lbLabel(row.lb) : ''}</td><td${hSrc ? ' class="src"' : ''}>${esc(row.heightLabel || '')}</td>${row.ind.map((v, k) => cell(row, v, k + 1)).join('')}<td>${row.twist}</td><td>${row.fwd}</td></tr>`;
    }).join('')}</tbody></table>`;
}

const scalePct = v => ((v - 0.5) / 12) * 100;
function scale(values) {
  return `<div class="scale" aria-hidden="true"><span class="track"></span>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(v => `<span class="tick" style="left:${scalePct(v)}%">${v}</span>`).join('')}${values.map(v => `<span class="needle" style="left:${scalePct(v)}%"></span>`).join('')}</div>`;
}
// Code A has only one torque row above it: its in-use range is not printed on the chart.
const range = x => (x ? `${x[0]}–${x[1]}` : 'Not printed (p.71)');

function calcOut(r) {
  if (!r.ok) {
    return `<div class="err" role="alert">${icon('warn')}<div><p>${esc(r.error)}</p><p lang="${HL().tag}" class="muted">${esc(H({ pt: r.errorPt, es: r.errorEs }))}</p></div></div>`;
  }
  const twistSrc = r.split ? r.split.toe : r;
  const fwdSrc = r.split ? r.split.heel : r;
  const read = r.split
    ? `<div class="window"><span>Toe piece · code ${r.split.toe.code}</span><b>${r.split.toe.indicator.value}</b><small>twist</small></div><div class="window"><span>Heel piece · code ${r.split.heel.code}</span><b>${r.split.heel.indicator.value}</b><small>forward lean</small></div>`
    : `<div class="window"><span>Skier code</span><b>${r.finalCode}</b><small><span>column ${r.col.n}</span><span>${esc(r.col.label)} mm</span><span>${esc(r.col.shop)}</span></small></div><div class="window"><span>Indicator value</span><b>${r.indicator.value}</b><small>toe and heel</small></div>`;
  const needles = r.split ? [r.split.toe.indicator.value, r.split.heel.indicator.value] : [r.indicator.value];
  return `<div class="readout">${read}</div>${scale(needles)}
    <table class="tq"><thead><tr><th scope="col">Torque (Nm)</th><th scope="col">Reference</th><th scope="col">Inspection</th><th scope="col">In-use</th></tr></thead>
    <tbody><tr><th scope="row">Twist</th><td>${twistSrc.twist}</td><td>${range(twistSrc.inspection.twist)}</td><td>${range(twistSrc.inUse.twist)}</td></tr>
    <tr><th scope="row">Forward lean</th><td>${fwdSrc.fwd}</td><td>${range(fwdSrc.inspection.fwd)}</td><td>${range(fwdSrc.inUse.fwd)}</td></tr></tbody></table>
    <h3>The five steps</h3>
    <ol class="steps">${r.steps.map(s => `<li class="scope"><p>${esc(s.en)}</p>${ptText(s)}<div class="tools">${ptBtn()}</div></li>`).join('')}</ol>
    <figure class="figbox scope">${r.split
      ? FIGS.inspectionRange(r.split.toe.code, `Toe piece (twist): Skier Code ${r.split.toe.code}`) + FIGS.inspectionRange(r.split.heel.code, `Heel piece (forward lean): Skier Code ${r.split.heel.code}`)
      : FIGS.inspectionRange(r.finalCode, `Your skier: Skier Code ${r.finalCode}`)}<figcaption>Inspection range: one row above and below the reference. In-use range: two rows.${ptText({ pt: 'Faixa de inspeção: uma linha acima e abaixo da referência. Faixa em uso: duas linhas.', es: 'Rango de inspección: una fila arriba y una abajo de la referencia. Rango en uso: dos filas.' })}${tools()}</figcaption></figure>`;
}

function updateCalc() {
  if (!$('#cf')) return;
  calcState = readCalc();
  store.set('calc', calcState);
  const r = computeSetting(calcInput(calcState));
  $('#cout').innerHTML = calcOut(r);
  $('#chart').innerHTML = chartTable(r);
  $('#sample').hidden = JSON.stringify(calcState) !== JSON.stringify(EXAMPLE);
  $('#pref-hint').textContent = (PREFS.find(([v]) => v === calcState.pref) || PREFS[1])[1];
}

function setCalc(s) {
  calcState = { ...EXAMPLE, ...s };
  store.set('calc', calcState);
}

const calcFromSkier = c => ({ wu: 'lb', w: String(c.lb), hu: 'ft', ft: c.inches ? String(Math.floor(c.inches / 12)) : '', inch: c.inches ? String(c.inches % 12) : '', cm: '', age: String(c.age), pref: c.pref, bsl: String(c.bsl) });

function convertUnits(name) {
  const f = $('#cf');
  const s = calcState;
  if (name === 'wu' && s.w) {
    const v = Number(s.w);
    if (Number.isFinite(v)) f.elements.w.value = f.elements.wu.value === 'kg' ? String(Math.round(v * 0.4536 * 10) / 10) : String(Math.round(v / 0.4536));
  }
  if (name === 'hu') {
    const cm = f.elements.hu.value === 'cm';
    $('#hft').hidden = cm;
    $('#hcm').hidden = !cm;
    if (cm && s.ft) f.elements.cm.value = String(Math.round((Number(s.ft) * 12 + Number(s.inch || 0)) * 2.54));
    if (!cm && s.cm) {
      const inches = Math.round(Number(s.cm) / 2.54);
      f.elements.ft.value = String(Math.floor(inches / 12));
      f.elements.inch.value = String(inches % 12);
    }
  }
}

// ---------- practice ----------
const NEW_CARDS = 10;
function cardsDue(now = Date.now()) {
  const due = GLOSSARY.filter(g => progress.cards[g.en] && progress.cards[g.en].due <= now);
  const fresh = GLOSSARY.filter(g => !progress.cards[g.en]).slice(0, NEW_CARDS);
  return [...due, ...fresh];
}

const EXAM_BY = id => EXAMS.find(e => e.id === id);
const examLine = id => {
  const b = progress.exams[id]?.best;
  return b ? `Best: ${esc(b.correct)} of ${esc(b.total)}${b.passed ? ', passed' : ''}` : 'Not taken yet';
};

function practice(r) {
  if (r.mode === 'drills') return head('Calculation drills', 'A new skier each time. Read the chart in five steps and choose the indicator value.', { pt: 'Um esquiador novo a cada vez. Leia a tabela em cinco passos e escolha o valor do indicador.', es: 'Un esquiador nuevo cada vez. Lee la tabla en cinco pasos y elige el valor del indicador.' }, '<p class="kicker"><a href="#practice">Practice</a></p>') + '<div class="wrap narrow sec" id="drill"></div>';
  if (r.mode === 'rental' || r.mode === 'retail') {
    const E = EXAM_BY(r.mode);
    return head(E.title.en, '', '', `<p class="kicker"><a href="#practice">Practice</a> · Manual p.${E.page} ${tag(r.mode === 'retail' ? 'retail' : '')}</p>`) + '<div class="wrap narrow sec" id="exam"></div>';
  }
  if (r.mode === 'cards') return head('Flashcards', `English on the front; ${HL().word} and the meaning on the back. Words you know come back later, words you miss come back soon.`, { pt: 'Inglês na frente; português e o significado atrás. As palavras que você sabe voltam mais tarde, as que você erra voltam logo.', es: 'Inglés al frente; español y el significado atrás. Las palabras que sabes vuelven más tarde, las que fallas vuelven pronto.' }, '<p class="kicker"><a href="#practice">Practice</a></p>') + '<div class="wrap narrow sec" id="cards"></div>';
  const modes = [
    ['dial', '#practice-drills', 'Calculation drills', '', 'Random skiers: weight, height, age, type and sole length. Pick the indicator value.', `${progress.drills.right} of ${progress.drills.total} right`],
    ['exam', '#practice-rental', 'Rental mock review', '', '20 questions from p.81. You need 17, and questions 8 to 18 must all be right.', examLine('rental')],
    ['exam', '#practice-retail', 'Retail mock review', 'retail', '23 questions from p.80. You need 20, and questions 12 to 17 must all be right.', examLine('retail')],
    ['cards', '#practice-cards', 'Flashcards', '', `${GLOSSARY.length} words from the glossary, English and ${HL().word}.`, `${cardsDue().length} to review now`],
  ];
  return head('Practice', 'Every wrong answer explains why and gives the manual page.', { pt: 'Cada resposta errada explica o porquê e mostra a página do manual.', es: 'Cada respuesta incorrecta explica el porqué y muestra la página del manual.' })
    + `<div class="wrap sec"><div class="modes">${modes.map(([ic, href, t, tg, d, st]) => `<a class="mode" href="${href}"><span class="mi">${icon(ic)}</span><span><h2>${t} ${tag(tg)}</h2><p>${d}</p><p class="st">${st}</p></span></a>`).join('')}</div></div>`;
}

// exams
let ex = null;
function examState(id) {
  if (!ex || ex.id !== id) {
    const d = store.get(`draft-${id}`, null);
    const E = EXAM_BY(id);
    const answers = {};
    for (const q of E.questions) {
      const a = d && d.answers ? d.answers[q.n] : undefined;
      if (Number.isInteger(a) && a >= 0 && a < q.options.length) answers[q.n] = a;
    }
    const i = d && Number.isInteger(d.i) ? Math.max(0, Math.min(E.questions.length - 1, d.i)) : 0;
    ex = { id, i, answers, started: Boolean(d && d.started), result: d && d.result ? scoreExam(E, answers) : null };
  }
  return ex;
}
const saveExam = () => store.set(`draft-${ex.id}`, ex);

function drawExam() {
  const box = $('#exam');
  if (!box) return;
  const E = EXAM_BY(ex.id);
  box.innerHTML = ex.result ? examResult(E) : ex.started ? examQuestion(E) : examIntro(E);
}

function examIntro(E) {
  const answered = Object.keys(ex.answers).length;
  const crit = `${E.critical[0]} to ${E.critical[E.critical.length - 1]}`;
  return `${para(E.intro.en, E.intro)}
    <ul><li>${E.questions.length} questions; ${E.passMin} right to pass.</li><li>Questions ${crit} must all be right.</li><li>When you finish, every wrong answer shows why and the manual page.</li></ul>
    <div class="navrow"><button type="button" class="btn" data-ex="start">${answered ? `Continue (${answered} answered)` : 'Start the review'}</button>${answered ? '<button type="button" class="btn line" data-ex="restart">Start again</button>' : ''}</div>`;
}

function examQuestion(E) {
  const q = E.questions[ex.i];
  const n = E.questions.length;
  const answered = Object.keys(ex.answers).length;
  const last = ex.i === n - 1;
  return `<div class="qhead"><span>Question ${ex.i + 1} of ${n}</span><span id="ex-count">${answered} answered</span><span class="meter"><i style="width:${((ex.i + 1) / n) * 100}%"></i></span></div>
    <div class="q scope">
      ${E.critical.includes(q.n) ? `<p class="crit">${icon('warn')}Must be right to pass</p>` : ''}
      <p class="qtext">${linked(q.q.en)}</p>${ptText(q.q)}
      <div class="opts">${q.options.map((o, k) => `<button type="button" class="opt" data-pick="${k}" aria-pressed="${ex.answers[q.n] === k}"><span class="ol">${'abcd'[k]}</span><span>${esc(o.en)}<span class="pt opt-pt" lang="${HL().tag}">${esc(H(o))}</span></span></button>`).join('')}</div>
      ${tools(q.q.en)}
    </div>
    <div class="navrow"><button type="button" class="btn line" data-ex="prev"${ex.i === 0 ? ' disabled' : ''}>${icon('prev')}Back</button>${last
      ? `<button type="button" class="btn" data-ex="finish">${answered < n ? `Finish (${n - answered} unanswered)` : 'Finish and score'}</button>`
      : `<button type="button" class="btn" data-ex="next">Next${icon('next')}</button>`}</div>`;
}

function examResult(E) {
  const r = ex.result;
  const pass = (E.passMin / E.questions.length) * 100;
  const reasons = r.passed ? ['You reached the pass mark and got every must-be-right question.']
    : [r.correct < E.passMin ? `You need ${E.passMin} right; you have ${r.correct}.` : '', r.criticalMissed.length ? `Must-be-right questions you missed: ${r.criticalMissed.join(', ')}.` : ''].filter(Boolean);
  const item = q => {
    const mine = ex.answers[q.n];
    const ok = mine === q.answer;
    return `<li class="${ok ? 'r-ok' : 'r-no'}"><details${ok ? '' : ' open'}><summary>${icon(ok ? 'check' : 'cross')}<span><b>${q.n}.</b> ${esc(q.q.en)}${E.critical.includes(q.n) ? ' <span class="crit">Must be right</span>' : ''}<span class="sr">${ok ? ' (right)' : ' (wrong)'}</span></span></summary>
      <div class="body scope">${ptText(q.q)}
        <p class="ans">Your answer: <b>${mine == null ? 'no answer' : esc(q.options[mine]?.en)}</b></p>
        ${ok ? '' : `<p class="ans">Right answer: <b>${esc(q.options[q.answer].en)}</b></p>`}
        <p>${linked(q.why.en)}</p>${ptText(q.why)}<p class="pg">Manual p.${q.page}</p>
        <div class="tools">${ptBtn()}${q.calc ? `<button type="button" class="pt-btn" data-skier="${esc(JSON.stringify(q.calc))}">${icon('calc')}Open in the calculator</button>` : ''}</div></div></details></li>`;
  };
  return `<div class="score ${r.passed ? 'pass' : 'fail'}">
      <p class="big">${r.correct}<small> / ${r.total}</small></p>
      <p class="vd">${icon(r.passed ? 'check' : 'cross')}${r.passed ? 'Passed' : 'Not passed yet'}</p>
      ${reasons.map(t => `<p>${esc(t)}</p>`).join('')}
      <div class="passbar"><span class="meter" role="img" aria-label="${r.correct} of ${r.total} right"><i style="width:${(r.correct / r.total) * 100}%"></i></span><span class="mark" style="left:${pass}%"></span><span class="mlabel" style="left:${pass}%">pass: ${E.passMin}</span></div>
    </div>
    <h2>Review your answers</h2>
    <ol class="review">${E.questions.map(item).join('')}</ol>
    <div class="navrow"><button type="button" class="btn" data-ex="restart">Try again</button><a class="btn line" href="#practice">Back to practice</a></div>`;
}

function examAction(act) {
  const E = EXAM_BY(ex.id);
  if (act === 'start') ex.started = true;
  if (act === 'restart') ex = { id: ex.id, i: 0, answers: {}, started: true, result: null };
  if (act === 'next') ex.i = Math.min(E.questions.length - 1, ex.i + 1);
  if (act === 'prev') ex.i = Math.max(0, ex.i - 1);
  if (act === 'finish') {
    ex.result = scoreExam(E, ex.answers);
    progress = P.recordExam(progress, E.id, ex.result, Date.now());
    save();
  }
  saveExam();
  drawExam();
  $('#exam').scrollIntoView({ block: 'start' });
  if (act === 'finish') announce(`${ex.result.correct} of ${ex.result.total}. ${ex.result.passed ? 'Passed' : 'Not passed yet'}.`);
}

function pickAnswer(btn) {
  const E = EXAM_BY(ex.id);
  const q = E.questions[ex.i];
  ex.answers[q.n] = Number(btn.dataset.pick);
  saveExam();
  $$('.opt', btn.closest('.opts')).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
  const answered = Object.keys(ex.answers).length;
  $('#ex-count').textContent = `${answered} answered`;
  const fin = $('[data-ex="finish"]');
  if (fin) fin.textContent = answered < E.questions.length ? `Finish (${E.questions.length - answered} unanswered)` : 'Finish and score';
}

// drills
let drill = null;
function drawDrill() {
  const box = $('#drill');
  if (!box) return;
  if (!drill) drill = { d: makeDrill(), picked: null };
  const c = drill.d.calc;
  box.innerHTML = `<div class="q scope">
      <p class="qhead"><span>Right so far: ${progress.drills.right} of ${progress.drills.total}</span></p>
      <p class="qtext">Skier: ${c.lb} lb, ${ftIn(c.inches)}, age ${c.age}, Release Preference type ${c.pref}, boot sole length ${c.bsl} mm. What is the indicator value?</p>
      ${ptText({ pt: `Esquiador: ${c.lb} lb (${kg(c.lb)} kg), ${ftIn(c.inches)} (${meters(c.inches)} m), ${c.age} anos, preferência tipo ${c.pref}, sola de ${c.bsl} mm. Qual é o valor do indicador?`, es: `Esquiador: ${c.lb} lb (${kg(c.lb)} kg), ${ftIn(c.inches)} (${meters(c.inches)} m), ${c.age} años, preferencia tipo ${c.pref}, suela de ${c.bsl} mm. ¿Cuál es el valor del indicador?` })}
      <div class="opts">${drill.d.options.map((v, k) => `<button type="button" class="opt" data-drill="${k}"><span class="ol">${'abcd'[k]}</span><span>${v}</span></button>`).join('')}</div>
      <div class="tools">${ptBtn()}</div>
    </div><div id="dres" aria-live="polite"></div>`;
}

function pickDrill(k) {
  if (drill.picked != null) return;
  drill.picked = k;
  const { d } = drill;
  const ok = d.options[k] === d.answer;
  progress = P.recordDrill(progress, ok, Date.now(), DEVICE);
  save();
  $$('#drill .opt').forEach((b, j) => {
    b.disabled = true;
    if (d.options[j] === d.answer) b.classList.add('right');
    else if (j === k) b.classList.add('wrong');
  });
  const r = d.result;
  $('#dres').innerHTML = verdict(ok, `The indicator value is ${d.answer} (skier code ${r.finalCode}, column ${r.col.n}).`, { pt: `O valor do indicador é ${d.answer} (código ${r.finalCode}, coluna ${r.col.n}).`, es: `El valor del indicador es ${d.answer} (código ${r.finalCode}, columna ${r.col.n}).` })
    + `<h3>The five steps</h3><ol class="steps">${r.steps.map(s => `<li class="scope"><p>${esc(s.en)}</p>${ptText(s)}<div class="tools">${ptBtn()}</div></li>`).join('')}</ol>
    <div class="navrow"><button type="button" class="btn" data-drill="next">Next skier${icon('next')}</button><button type="button" class="btn line" data-skier="${esc(JSON.stringify(d.calc))}">${icon('calc')}Open in the calculator</button></div>`;
}

// flashcards
let deck = null;
function drawCards() {
  const box = $('#cards');
  if (!box) return;
  if (!deck) deck = { queue: cardsDue().map(g => g.en), shown: false };
  if (!deck.queue.length) {
    const next = Math.min(...Object.values(progress.cards).map(c => c.due).filter(Number.isFinite));
    const when = Number.isFinite(next) ? new Date(next).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    box.innerHTML = `<p class="done-note">${icon('check')}<span>No cards to review now.${when ? ` The next one comes back on ${esc(when)}.` : ''}</span></p>
      <div class="navrow"><button type="button" class="btn" data-card="more">Study 10 more anyway</button><a class="btn line" href="#glossary">Open the glossary</a></div>`;
    return;
  }
  const g = GLOSSARY.find(x => x.en === deck.queue[0]);
  const st = progress.cards[g.en];
  const boxN = st ? st.box : 0;
  box.innerHTML = `<p class="qhead"><span>${deck.queue.length} card${deck.queue.length === 1 ? '' : 's'} in this round</span><span>${boxN ? `Box ${boxN} of 5` : 'New word'}</span></p>
    <div class="flash" aria-live="polite">
      <p class="f-term">${esc(g.en)}</p>
      ${sayBtn(g.en)}
      ${deck.shown ? `<p class="f-pt" lang="${HL().tag}">${esc(H(g))}</p><p>${esc(g.def.en)}</p><p class="f-defpt" lang="${HL().tag}">${esc(H(g.def))}</p>` : ''}
    </div>
    ${deck.shown
      ? `<div class="grade"><button type="button" class="btn line" data-card="0">${icon('cross')}Again</button><button type="button" class="btn" data-card="1">${icon('check')}Got it</button></div>`
      : '<button type="button" class="btn wide" data-card="show">Show the answer</button>'}
    <div class="boxes" aria-hidden="true">${[1, 2, 3, 4, 5].map(b => `<i${b <= boxN ? ' class="on"' : ''}></i>`).join('')}</div>`;
}

function cardAction(a) {
  if (a === 'show') { deck.shown = true; drawCards(); $('[data-card="1"]')?.focus(); return; }
  if (a === 'more') {
    const now = Date.now();
    const later = GLOSSARY.filter(g => progress.cards[g.en] && progress.cards[g.en].due > now).sort(() => Math.random() - 0.5).slice(0, 10);
    deck = { queue: later.map(g => g.en), shown: false };
    if (!deck.queue.length) deck.queue = GLOSSARY.slice().sort(() => Math.random() - 0.5).slice(0, 10).map(g => g.en);
    drawCards();
    return;
  }
  const id = deck.queue.shift();
  const ok = a === '1';
  const prev = progress.cards[id];
  const card = prev ? { id, box: prev.box, due: prev.due } : newCard(id);
  const now = Date.now();
  progress = P.recordCard(progress, review(card, ok, now), now);
  save();
  if (!ok) deck.queue.push(id);
  deck.shown = false;
  drawCards();
}

// ---------- glossary ----------
function glossary() {
  const sorted = [...GLOSSARY].sort((a, b) => a.en.localeCompare(b.en, 'en', { sensitivity: 'base' }));
  return head('Glossary', `${GLOSSARY.length} words from the manual, in English and ${HL().word}.`, { pt: `${GLOSSARY.length} palavras do manual, em inglês e português.`, es: `${GLOSSARY.length} palabras del manual, en inglés y español.` })
    + `<div class="wrap narrow sec">${langPick()}<div class="search"><label for="gq">Search in English, Portuguese or Spanish</label><input id="gq" type="search" autocomplete="off" spellcheck="false" placeholder="brake, ${helpLang === 'es' ? 'freno' : 'freio'}, torque"></div>
    <p id="gcount" class="muted" aria-live="polite">${GLOSSARY.length} words</p>
    <ul class="gl">${sorted.map(g => `<li class="scope" data-k="${esc(fold(`${g.en} ${g.pt} ${pick(g, 'es')} ${g.def.en} ${g.def.pt} ${pick(g.def, 'es')}`))}"><div class="gh"><b>${esc(g.en)}</b>${helpSpan(g)}</div><p>${esc(g.def.en)}</p>${ptText(g.def)}${tools(g.en)}</li>`).join('')}</ul>
    <p id="gnone" class="muted" hidden>No word found. Try a shorter word, in English, Portuguese or Spanish.</p></div>`;
}

function filterGlossary(q) {
  const k = fold(q.trim());
  let n = 0;
  for (const li of $$('.gl > li')) {
    const show = !k || li.dataset.k.includes(k);
    li.hidden = !show;
    if (show) n++;
  }
  $('#gcount').textContent = `${n} word${n === 1 ? '' : 's'}`;
  $('#gnone').hidden = n > 0;
}

// ---------- router ----------
const VIEWS = { home, learn, lesson, calc, practice, glossary };
const TAB = { home: 'home', learn: 'learn', lesson: 'learn', calc: 'calc', practice: 'practice', glossary: 'glossary' };
const KEEP_SCROLL = new Set(['home', 'learn', 'practice', 'glossary']);
const scrolls = new Map();

function notFound() {
  return head('Lesson not found', 'This link points to a lesson that does not exist. Pick one from the list.', { pt: 'Este link aponta para uma lição que não existe. Escolha uma da lista.', es: 'Este enlace apunta a una lección que no existe. Elige una de la lista.' }) + '<div class="wrap sec"><a class="btn" href="#learn">Go to Learn</a></div>';
}

function render() {
  const r = parseRoute(location.hash);
  const missing = r.view === 'lesson' && !LESSONS.some(l => l.id === r.id);
  main.innerHTML = missing ? notFound() : VIEWS[r.view](r);
  for (const a of $$('.tabs a[data-tab]')) {
    if (a.dataset.tab === TAB[r.view]) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (missing) return r;
  if (r.view === 'lesson') { progress = P.setLastLesson(progress, r.id, Date.now()); save(); }
  if (r.view === 'calc') updateCalc();
  if (r.view === 'practice' && r.mode === 'drills') drawDrill();
  if (r.view === 'practice' && (r.mode === 'rental' || r.mode === 'retail')) { examState(r.mode); drawExam(); }
  if (r.view === 'practice' && r.mode === 'cards') { deck = null; drawCards(); }
  return r;
}

function announce(t) { $('#live').textContent = t; }

// The footer and the word sheet live outside the views, so they follow the help language here.
const FOOT = {
  pt: $('.foot-pt')?.textContent ?? '',
  es: 'Guía de estudio personal, hecha a partir del manual técnico LOOK 2026/27 solo para estudiar. No es un documento oficial de LOOK ni de Rossignol. En el trabajo, sigue siempre el manual impreso y las reglas de tu tienda.',
};
function applyLang() {
  for (const el of [$('#sheet-pt'), $('#sheet-defpt')]) if (el) el.lang = HL().tag;
  const f = $('.foot-pt');
  if (f) { f.lang = HL().tag; f.textContent = H(FOOT); }
}
function setHelpLang(l) {
  if (!isLang(l)) return;
  if (l !== helpLang) {
    helpLang = l;
    store.set('helpLang', l);
    applyLang();
    const q = $('#gq')?.value || '';
    const y = window.scrollY;
    render();
    if (q && $('#gq')) { $('#gq').value = q; filterGlossary(q); }
    window.scrollTo(0, y);
    announce(`Help in ${LANGS[l].word}`);
  }
  $(`[data-help-lang="${l}"]`)?.focus();
}

// ---------- events ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button, a');
  if (!t) return;
  if (t.matches('.pt-btn:not([data-skier])')) {
    const scope = t.closest('.scope');
    if (scope) {
      const on = scope.classList.toggle('show-pt');
      t.setAttribute('aria-expanded', String(on));
    }
    return;
  }
  if (t.dataset.helpLang) { setHelpLang(t.dataset.helpLang); return; }
  if (t.matches('.say')) { say(t); return; }
  if (t.matches('.term')) { openTerm(Number(t.dataset.term), t); return; }
  if (t.id === 'sheet-x') { closeSheet(); return; }
  if (t.id === 'skip') { const h = $('h1', main); (h || main).focus(); return; }
  if (t.dataset.check != null && t.closest('.q')) { answerCheck(t); return; }
  if (t.dataset.retry != null) {
    const box = t.closest('.q');
    const L = LESSONS.find(l => l.id === box.dataset.lesson);
    box.outerHTML = checkBlock(L, Number(box.dataset.i));
    return;
  }
  if (t.dataset.ex) { examAction(t.dataset.ex); return; }
  if (t.dataset.pick != null) { pickAnswer(t); return; }
  if (t.dataset.drill === 'next') { drill = null; drawDrill(); $('#drill').scrollIntoView({ block: 'start' }); return; }
  if (t.dataset.drill != null) { pickDrill(Number(t.dataset.drill)); return; }
  if (t.dataset.card) { cardAction(t.dataset.card); return; }
  if (t.dataset.skier) {
    try { setCalc(calcFromSkier(JSON.parse(t.dataset.skier))); } catch { return; }
    if (location.hash === '#calc') render(); else location.hash = '#calc';
    return;
  }
  if (t.dataset.calcAct) {
    const a = t.dataset.calcAct;
    if (a === 'example') setCalc(EXAMPLE);
    if (a === 'random') setCalc(calcFromSkier(makeDrill().calc));
    if (a === 'clear') setCalc({ w: '', ft: '', inch: '', cm: '', age: '', bsl: '' });
    main.innerHTML = calc();
    updateCalc();
    $(`[data-calc-act="${a}"]`)?.focus();
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'gq') filterGlossary(e.target.value);
  else if (e.target.closest('#cf')) updateCalc();
});
document.addEventListener('change', e => {
  if (!e.target.closest('#cf')) return;
  if (e.target.name === 'wu' || e.target.name === 'hu') convertUnits(e.target.name);
  updateCalc();
});
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('pointerdown', e => {
  if (!$('#sheet').hidden && !e.target.closest('#sheet, .term')) closeSheet();
});

let lastHash = location.hash;
window.addEventListener('hashchange', () => {
  scrolls.set(lastHash, window.scrollY);
  lastHash = location.hash;
  closeSheet();
  const r = render();
  const y = KEEP_SCROLL.has(r.view) ? scrolls.get(location.hash) || 0 : 0;
  window.scrollTo(0, y);
  const h = $('h1', main);
  if (h) h.focus({ preventScroll: true });
});

applyLang();
render();
startTts();
startSync();
