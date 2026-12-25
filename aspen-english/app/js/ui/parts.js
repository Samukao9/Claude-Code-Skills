// Pieces shared by the activities: hearing, speaking, corrections, word cards.
import { h, icon, button, toast, copyText } from './dom.js';
import { speak, stop, isPlaying, voiceSource, explainVoice, explainSilence, canListen, listen, explainListen, canRecord, record, playBack } from '../voice.js';
import { annotate } from '../core/phonetics.js';
import { lookup, ipaOf } from '../data.js';
import { diffWords } from '../core/check.js';
import { marks } from '../core/marks.js';
import { POS } from '../core/plan.js';

export const en = (text, tag = 'span', cls = '') => h(tag, { class: `en ${cls}`.trim(), lang: 'en' }, text);

/** Text with **no** markup inside, as lines for the voice. */
const toLines = what => (typeof what === 'string' ? what : what.map(([who, text]) => ({ who, text })));

/** On a phone the reading only begins at the platform's own button. */
export const soundWaits = () => toast('Para ouvir, toque no botão de som que apareceu no canto da tela.');

/**
 * A button that speaks. Clicking the one that is playing stops it. `only` leaves just the icon, for long lists.
 * @param {string | [string, string][]} what
 */
export function hear(what, { label = 'Ouvir', rate = 1, icon: name = 'play', kind = '', only = false, onLine, onDone } = {}) {
  const text = only ? null : h('span', {}, label), calling = `Ouvir: ${typeof what === 'string' ? what : what.map(l => l[1]).join(' ')}`;
  let mine = false;
  const b = h('button', { type: 'button', class: `btn ${only ? 'only' : ''} ${kind}`.replace(/\s+/g, ' ').trim(), 'aria-label': only ? calling : null, on: { click: run } }, icon(name), text);
  const show = on => { mine = on; b.classList.toggle('live', on); b.firstChild.replaceWith(icon(on ? 'stop' : name)); if (only) b.setAttribute('aria-label', on ? 'Parar' : calling); else text.textContent = on ? 'Parar' : label; };
  async function run() {
    if (mine && isPlaying()) { stop(); show(false); return; }
    const p = speak(toLines(what), { rate, onLine, onWait: soundWaits });
    show(true);
    try { await p; onDone?.(); } catch (e) { toast(explainVoice(e)); } finally { show(false); onLine?.(-1); }
  }
  return b;
}
export const hearSlow = (what, opts = {}) => hear(what, { label: 'Devagar', rate: 0.75, icon: 'slow', ...opts });
/** The sound button of a row in a list, or nothing where there is no voice. */
export const hearRow = text => !noVoice() && hear(text, { only: true, kind: 'quiet' });
export const noVoice = () => voiceSource() === 'none' || voiceSource() === 'denied';
/** The note that takes the place of the sound buttons, with what to do instead. */
export const silent = instead => h('p', { class: 'muted small' }, `${explainSilence()} ${instead}`);

/** Speech to text into `onText`. Null when the browser cannot do it. */
export function micButton({ onText, onEnd, label = 'Falar', kind = '' }) {
  if (!canListen()) return null;
  let session = null;
  const text = h('span', {}, label);
  const b = h('button', { type: 'button', class: `btn ${kind}`.trim(), on: { click: toggle } }, icon('mic'), text);
  const show = on => { b.classList.toggle('live', on); text.textContent = on ? 'Parar de ouvir' : label; b.setAttribute('aria-pressed', on); };
  function toggle() {
    if (session) { session.stop(); return; }
    let heard = '';
    session = listen({
      onText: t => { heard = t; onText(t); },
      onEnd: code => { session = null; show(false); if (code) toast(explainListen(code)); if (!canListen()) b.hidden = true; onEnd?.(heard, code); },
    });
    show(true);
  }
  return b;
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

/** The learner's text with the wrong words underlined, or the corrected one with the new words marked. */
export function marked(text, other, side) {
  const diff = side === 'a' ? diffWords(text, other) : diffWords(other, text);
  return h('span', { class: side === 'a' ? 'mine' : 'en', lang: 'en', style: 'white-space:pre-wrap' },
    marks(text, diff, side).map(m => (m.hole ? h('span', { class: 'hole', role: 'img', 'aria-label': 'falta uma palavra' }) : m.off ? h(side === 'a' ? 'u' : 'ins', {}, m.text) : m.text)));
}

const VERDICT = { right: ['check', 'Certo'], near: ['near', 'Quase'], miss: ['cross', 'Ainda não'] };
export function verdict(kind, title, ...body) {
  const [name, word] = VERDICT[kind] ?? ['hint', ''];
  return h('div', { class: `fb ${VERDICT[kind] ? kind : ''}`.trim() }, h('p', { class: 'verdict' }, icon(name), h('span', {}, title ?? word)), body);
}
export const hintLine = text => h('p', { class: 'hint' }, icon('hint'), h('span', { class: /_/.test(text) ? 'mask' : '' }, text));

export function fixList(rows) {
  return h('dl', { class: 'fix' }, rows.filter(r => r && r[1]).map(([label, value, pt]) => [h('dt', {}, label), h('dd', { class: pt ? 'pt' : '', lang: pt ? null : 'en' }, value)]));
}

/** Mine, correction, natural, why. Style suggestions stay apart from real errors. */
export function correctionCard(c, text) {
  const same = c.ok && !c.errors.length;
  const card = verdict(same ? 'right' : c.errors.length > 1 ? 'miss' : 'near', same ? 'Está correto' : c.errors.length === 1 ? 'Um ponto para acertar' : `${c.errors.length} pontos para acertar`,
    c.praise && h('p', {}, c.praise),
    fixList([
      ['Seu texto', same ? text : marked(text, c.corrected, 'a')],
      !same && ['Correção', marked(c.corrected, text, 'b')],
      ['Mais natural', c.natural && c.natural !== c.corrected ? c.natural : ''],
    ]),
    c.errors.length > 0 && h('ul', { class: 'lines-why' }, c.errors.map(e => h('li', {}, en(e.mine, 'del'), ' ', en(e.fix, 'strong'), h('p', {}, e.why)))),
    c.style.length > 0 && h('div', { class: 'style-note' }, h('p', { class: 'small' }, h('strong', {}, 'Sugestão de estilo, não é erro')), h('ul', { class: 'lines-why' }, c.style.map(e => h('li', {}, en(e.fix, 'strong'), h('p', {}, e.why))))));
  card.classList.add('sheet');
  return card;
}

export function wordCard(w, { hearIt = true } = {}) {
  const ipa = ipaOf(w.w), entry = w.w.includes(' ') ? null : lookup(w.w);
  const example = w.ex.replace(/[{}]/g, '');
  return h('div', { class: 'card' },
    h('div', { class: 'word' }, en(w.w, 'b'), ipa && h('span', { class: 'ipa' }, `/${ipa}/`), h('span', { class: 'muted small' }, POS[w.pos] ?? w.pos)),
    entry?.syl > 1 && h('p', { class: 'small muted' }, `${entry.syl} sílabas, a forte é a ${entry.strong}ª.`),
    entry?.other && h('p', { class: 'small muted' }, `Também /${entry.other}/: ${entry.note}.`),
    en(w.def, 'p'), h('p', {}, w.pt),
    en(example, 'p'),
    w.more && h('p', { class: 'small muted' }, w.more),
    hearIt && h('div', { class: 'row' }, hear(w.w, { label: 'Ouvir a palavra' }), hear(example, { label: 'Ouvir o exemplo' })));
}

/** Strong words in bold, linked words joined, and the sound of each word under it. */
export function sounded(text, { ipa = true } = {}) {
  const { words } = annotate(text, lookup);
  return h('p', { class: 'sounded en', lang: 'en' }, words.map(x => h('span', { class: 'sw' },
    h('span', {}, x.pre, x.strong ? h('b', {}, x.w) : x.w, x.post, x.link && h('span', { class: 'link', 'aria-hidden': 'true' }, '‿')),
    ipa && x.ipa && h('span', { class: 'ipa', 'aria-hidden': 'true' }, x.ipa))));
}

const KIND = { reduction: 'na fala rápida', palatal: 'os sons se juntam em', flap: 'o T vira um toque', 'h-drop': 'o H some' };
export function speechNotes(text) {
  const { notes } = annotate(text, lookup);
  const seen = notes.filter((n, i) => notes.findIndex(x => x.span.toLowerCase() === n.span.toLowerCase()) === i).slice(0, 5);
  return seen.length ? h('ul', { class: 'notes' }, seen.map(n => h('li', {}, en(n.span, 'b'), ` ${KIND[n.kind]}: `, en(n.kind === 'reduction' ? `"${n.says}"` : `/${n.says}/`)))) : null;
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

/** Taps on a word inside `box` open its pronunciation. */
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
    if (word) onWord(word, e, box.textContent);
  });
  return box;
}
