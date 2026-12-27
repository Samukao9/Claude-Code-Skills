// Pieces shared by the activities: hearing, speaking, corrections, word cards.
import { h, icon, button, toast, copyText } from './dom.js';
import { speak, stop, isPlaying, voiceSource, explainVoice, explainSilence, canListen, listen, explainListen, canRecord, record, playBack } from '../voice.js';
import { annotate } from '../core/phonetics.js';
import { lookup, ipaOf, aloud } from '../data.js';
import { diffWords } from '../core/check.js';
import { marks } from '../core/marks.js';
import { rich } from '../core/rich.js';
import { tonguesIn, sentenceAt } from '../core/markup.js';
import { POS } from '../core/plan.js';

export const en = (text, tag = 'span', cls = '') => h(tag, { class: `en ${cls}`.trim(), lang: 'en' }, text);

/** An explanation in Portuguese with its English set apart: the letter of the English, and its language for who listens to the page.
 *  It is always one piece, so that a row or a grid around it does not take the sentence apart, and its class is not the one of a line in English. */
export function mixed(text) {
  const parts = text ? tonguesIn(text).map(p => (Array.isArray(p) ? h('span', { class: 'amid', lang: 'en' }, p[0]) : p)) : [];
  return parts.length > 1 ? h('span', {}, parts) : parts[0] ?? text;
}

/** Text with **no** markup inside, as lines for the voice. */
const toLines = what => (typeof what === 'string' ? what : what.map(([who, text]) => ({ who, text })));

/** On a phone the reading only begins at the platform's own button. */
export const soundWaits = () => toast('Para ouvir, toque no botão de som que apareceu no canto da tela.');

/** What a sound button does: it speaks, or it stops when it is the one that is speaking. `show` paints it. */
function player(what, show, { rate = 1, onLine, onDone } = {}) {
  let mine = false;
  const set = on => { mine = on; show(on); };
  return async () => {
    if (mine && isPlaying()) { stop(); set(false); return; }
    const p = speak(toLines(what), { rate, onLine, onWait: soundWaits });
    set(true);
    try { await p; onDone?.(); } catch (e) { toast(explainVoice(e)); } finally { set(false); onLine?.(-1); }
  };
}

/**
 * A button that speaks. Clicking the one that is playing stops it. `only` leaves just the icon, for long lists.
 * @param {string | [string, string][]} what
 */
export function hear(what, { label = 'Ouvir', icon: name = 'play', kind = '', only = false, ...how } = {}) {
  const text = only ? null : h('span', {}, label), calling = `Ouvir: ${typeof what === 'string' ? what : what.map(l => l[1]).join(' ')}`;
  const show = on => { b.classList.toggle('live', on); b.firstChild.replaceWith(icon(on ? 'stop' : name)); if (only) b.setAttribute('aria-label', on ? 'Parar' : calling); else text.textContent = on ? 'Parar' : label; };
  const b = h('button', { type: 'button', class: `btn ${only ? 'only' : ''} ${kind}`.replace(/\s+/g, ' ').trim(), 'aria-label': only ? calling : null, on: { click: player(what, show, how) } }, icon(name), text);
  return b;
}
export const hearSlow = (what, opts = {}) => hear(what, { label: 'Devagar', rate: 0.75, icon: 'slow', ...opts });
/** The sound button of a row in a list, or nothing where there is no voice. */
export const hearRow = text => !noVoice() && hear(text, { only: true, kind: 'quiet' });
export const noVoice = () => voiceSource() === 'none' || voiceSource() === 'denied';
/** English in the middle of a message: a touch says it. */
function sayIt(text) {
  if (noVoice()) return en(text);
  const b = h('button', { type: 'button', class: 'say-it en', lang: 'en', 'aria-label': `Ouvir: ${text}`, on: { click: player(text, on => b.classList.toggle('live', on)) } }, text);
  return b;
}
const drawn = spans => spans.map(x => (typeof x === 'string' ? x : x.b ? h('strong', {}, x.b) : sayIt(x.en)));
/** A message of Claude as paragraphs and lists, without its marks. */
export const message = text => rich(text).map(b => (b.k === 'p' ? h('p', {}, drawn(b.of)) : h(b.k, {}, b.items.map(i => h('li', {}, drawn(i))))));

/** The note that takes the place of the sound buttons, with what to do instead. */
export const silent = instead => h('p', { class: 'muted small' }, `${explainSilence()} ${instead}`);

/**
 * Speech to text into `onText`. Null when the browser cannot do it.
 * `close()` ends what is being heard, with its last words, and returns a promise for them, or null when nothing was on. `drop()` ends it without them.
 */
export function micButton({ onStart, onText, onEnd, label = 'Falar', kind = '' }) {
  if (!canListen()) return null;
  let session = null;
  const text = h('span', {}, label);
  const b = h('button', { type: 'button', class: `btn ${kind}`.trim(), on: { click: toggle } }, icon('mic'), text);
  const show = on => { b.classList.toggle('live', on); text.textContent = on ? 'Parar de ouvir' : label; b.setAttribute('aria-pressed', on); };
  function toggle() {
    if (session) { session.stop(); return; }
    let heard = '', over = false;
    onStart?.();
    const mine = listen({
      onText: t => { heard = t; onText(t); },
      onEnd: code => { over = true; session = null; show(false); if (code) toast(explainListen(code)); if (!canListen()) b.hidden = true; onEnd?.(heard, code); },
    });
    // A browser may refuse before it even begins.
    if (over) return;
    session = mine;
    show(true);
  }
  return Object.assign(b, { close() { const s = session; s?.stop(); return s ? s.ended : null; }, drop() { session?.drop(); } });
}

/** The microphone of a text field. What is said goes after what was written, and whoever types over it has finished speaking. */
export function dictate(field, { onText, onEnd } = {}) {
  let before = '';
  const mic = micButton({ onStart() { before = field.value; }, onText: t => { onText?.(); field.put(`${before} ${t}`.trim()); }, onEnd });
  field.addEventListener('input', () => mic?.drop());
  return mic;
}

/** Records the learner and plays the model and the recording one after the other. */
export function compare(text, { onRefused } = {}) {
  if (!canRecord()) return null;
  const box = h('div', { class: 'row' });
  const idle = url => box.replaceChildren(button(url ? 'Gravar de novo' : 'Gravar e comparar', { icon: 'record', on: begin }),
    ...(url ? [hear(text, { label: 'Modelo' }), button('Minha gravação', { icon: 'play', on: () => playBack(url) })] : []));
  async function begin() {
    let live;
    try { live = await record(); } catch (e) { if (e?.code !== 'cancelled') { toast(explainListen(e?.code)); box.replaceChildren(); onRefused?.(); } return; }
    const end = button('Terminar gravação', { icon: 'stop', kind: 'live', on: live.stop });
    box.replaceChildren(end);
    end.focus();
    idle(await live.done);
  }
  idle(null);
  return box;
}

/** The learner's text with the wrong words underlined, or the corrected one with the new words marked. `from`: as in core/check.js. */
export function marked(text, other, side, from) {
  const diff = side === 'a' ? diffWords(text, other, { from }) : diffWords(other, text);
  return h('span', { class: side === 'a' ? 'mine' : 'en', lang: 'en', style: 'white-space:pre-wrap' },
    marks(text, diff, side).map(m => (m.hole ? h('span', { class: 'hole', role: 'img', 'aria-label': 'falta uma palavra' }) : m.off ? h(side === 'a' ? 'u' : 'ins', {}, m.text) : m.text)));
}

const VERDICT = { right: ['check', 'Certo'], near: ['near', 'Quase'], miss: ['cross', 'Ainda não'] };
export function verdict(kind, title, ...body) {
  const [name, word] = VERDICT[kind] ?? ['hint', ''];
  return h('div', { class: `fb ${VERDICT[kind] ? kind : ''}`.trim() }, h('p', { class: 'verdict' }, icon(name), h('span', {}, title ?? word)), body);
}
export const hintLine = text => h('p', { class: 'hint' }, icon('hint'), h('span', { class: /_/.test(text) ? 'mask' : '' }, mixed(text)));

export function fixList(rows) {
  return h('dl', { class: 'fix' }, rows.filter(r => r && r[1]).map(([label, value, pt]) => [h('dt', {}, label), h('dd', { class: pt ? 'pt' : '', lang: pt ? null : 'en' }, value)]));
}

/** Mine, correction, natural, why. Style suggestions stay apart from real errors. */
export function correctionCard(c, text) {
  const same = c.ok;
  const card = verdict(same ? 'right' : c.errors.length > 1 ? 'miss' : 'near', same ? 'Está correto' : !c.errors.length ? 'Veja o que mudou' : c.errors.length === 1 ? 'Um ponto para acertar' : `${c.errors.length} pontos para acertar`,
    c.praise && h('p', {}, mixed(c.praise)),
    fixList([
      ['Seu texto', same ? text : marked(text, c.corrected, 'a')],
      !same && ['Correção', marked(c.corrected, text, 'b')],
      ['Mais natural', c.natural && c.natural !== c.corrected ? c.natural : ''],
    ]),
    c.errors.length > 0 && h('ul', { class: 'lines-why' }, c.errors.map(e => h('li', {}, en(e.mine, 'del'), ' ', en(e.fix, 'strong'), h('p', {}, mixed(e.why))))),
    c.style.length > 0 && h('div', { class: 'style-note' }, h('p', { class: 'small' }, h('strong', {}, 'Sugestão de estilo, não é erro')), h('ul', { class: 'lines-why' }, c.style.map(e => h('li', {}, en(e.fix, 'strong'), h('p', {}, mixed(e.why)))))));
  card.classList.add('sheet');
  return card;
}

const fit = wrap => { wrap.classList.remove('stacked'); wrap.classList.toggle('stacked', wrap.scrollWidth > wrap.clientWidth + 1); };
/** The width of the place says whether a table fits. The table itself changes height when it turns into blocks, so what is watched is a ruler. */
const rulers = new ResizeObserver(seen => seen.forEach(({ target }) => fit(target.parentNode)));
/**
 * Forms in columns. Where they do not fit, each row becomes a block, with the name of the column beside each form.
 * @param {(cell: any) => [object, ...any]} draw the attributes of a cell, then what is in it
 */
export function formTable(head, rows, draw, headLang = null) {
  const ruler = h('span', { class: 'ruler' });
  const wrap = h('div', { class: 'tablewrap' }, ruler, h('table', { class: 'forms', role: 'table' },
    h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, head.map(x => h('th', { scope: 'col', role: 'columnheader', lang: headLang }, x)))),
    h('tbody', { role: 'rowgroup' }, rows.map(r => h('tr', { role: 'row' }, r.map((c, i) => { const [attrs, ...kids] = draw(c); return h('td', { role: 'cell', 'data-head': head[i], ...attrs }, h('span', {}, kids)); }))))));
  rulers.observe(ruler);
  document.fonts.ready.then(() => { if (wrap.isConnected) fit(wrap); });
  return wrap;
}

/** The other reading of a word, and when it is used. */
export const alsoSaid = entry => entry?.other && h('p', { class: 'small muted' }, `Também /${entry.other}/, ${entry.note}.`);

/** The words that carry a sound, one button for each. */
export const soundWords = words => h('ul', { class: 'soundwords' }, words.map(w => h('li', {}, hear(aloud(w), { label: w }), h('span', { class: 'ipa' }, ipaOf(w) && `/${ipaOf(w)}/`))));

export function wordCard(w, { hearIt = true } = {}) {
  const entry = w.w.includes(' ') ? null : lookup(w.w, w.pos), ipa = entry?.ipa ?? ipaOf(w.w);
  const example = w.ex.replace(/[{}]/g, '');
  return h('div', { class: 'card' },
    h('div', { class: 'word' }, en(w.w, 'b'), ipa && h('span', { class: 'ipa' }, `/${ipa}/`), h('span', { class: 'muted small' }, POS[w.pos] ?? w.pos)),
    entry?.syl > 1 && h('p', { class: 'small muted' }, `${entry.syl} sílabas, a forte é a ${entry.strong}ª.`),
    alsoSaid(entry),
    en(w.def, 'p'), h('p', {}, w.pt),
    en(example, 'p'),
    w.more && h('p', { class: 'small muted' }, mixed(w.more)),
    hearIt && h('div', { class: 'row' }, hear(aloud(w.w, w.pos), { label: 'Ouvir a palavra' }), hear(example, { label: 'Ouvir o exemplo' })));
}

/** Strong words in bold, linked words joined, and the sound of each word under it. */
export function sounded(text, { ipa = true } = {}) {
  const { words } = annotate(text, lookup);
  return h('p', { class: 'sounded en', lang: 'en' }, words.map(x => h('span', { class: 'sw' },
    h('span', {}, x.pre, x.strong ? h('b', {}, x.w) : x.w, x.post, x.link && h('span', { class: 'link', 'aria-hidden': 'true' }, '‿')),
    ipa && x.ipa && h('span', { class: 'ipa', 'aria-hidden': 'true' }, x.ipa))));
}

const KIND = { reduction: 'na fala rápida', palatal: 'os sons se juntam em', flap: 'o *T* vira um toque', 'h-drop': 'o *H* some' };
export function speechNotes(text) {
  const { notes } = annotate(text, lookup);
  const seen = notes.filter((n, i) => notes.findIndex(x => x.span.toLowerCase() === n.span.toLowerCase()) === i).slice(0, 5);
  return seen.length ? h('ul', { class: 'notes' }, seen.map(n => h('li', {}, en(n.span, 'b'), ' ', mixed(KIND[n.kind]), ': ', en(n.kind === 'reduction' ? `"${n.says}"` : `/${n.says}/`)))) : null;
}

/** Ready text for any conversation with Claude, when the page itself cannot ask. */
export const copyForClaude = (make, label = 'Copiar para o Claude') => button(label, {
  icon: 'copy',
  on: async () => toast((await copyText(make())) ? 'Copiado. Cole em uma conversa com o Claude.' : 'O navegador bloqueou a cópia.'),
});

export const more = (label, ...body) => h('details', { class: 'more' }, h('summary', {}, icon('down'), label), body);

/** Runs a slow request with a visible wait and a way out. */
export function waiting(text, onCancel) {
  return h('div', { class: 'fb', role: 'status' }, h('p', { class: 'verdict' }, h('span', { class: 'pulse', 'aria-hidden': 'true' }), text), onCancel && button('Cancelar', { on: onCancel }));
}

/** Taps on a word inside `box` open its pronunciation. `onWord` gets the word, the event and the sentence around it. */
export function tapWords(box, onWord) {
  box.classList.add('look');
  box.addEventListener('click', e => {
    if (e.target.closest('button, a, input, textarea, summary') || String(getSelection())) return;
    const at = document.caretPositionFromPoint?.(e.clientX, e.clientY) ?? (r => r && { offsetNode: r.startContainer, offset: r.startOffset })(document.caretRangeFromPoint?.(e.clientX, e.clientY));
    if (at?.offsetNode?.nodeType !== 3) return;
    const t = at.offsetNode.data, isPart = c => /[\p{L}'\u2019]/u.test(c ?? '');
    let a = at.offset, b = at.offset;
    while (a > 0 && isPart(t[a - 1])) a--;
    while (b < t.length && isPart(t[b])) b++;
    const word = t.slice(a, b).replace(/^['\u2019]+|['\u2019]+$/g, '');
    if (word) onWord(word, e, sentenceAt(t, a));
  });
  return box;
}
