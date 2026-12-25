// The pane beside the lesson: a question to Aspen, or a page of the book.
import { h, icon, button, textbox, coarse, toast } from './dom.js';
import { en, copyForClaude } from './parts.js';
import { rootView } from './root.js';
import { dropzone, sheet } from './bookstep.js';
import { isOpen } from '../book.js';
import { printed, pageOf } from '../core/books.js';
import { chatPrompt } from '../core/prompts.js';
import { aiReady, aiStatus, ask, explainAi } from '../ai.js';

let pane = null, back = null;

/** Below this width the pane covers the page, and what it covers must not take the focus. */
const beside = matchMedia('(min-width: 1240px)');
const cover = () => { for (const el of document.querySelectorAll('.top, #main')) el.inert = !!pane && !beside.matches; };
beside.addEventListener('change', cover);
// An Escape left alone stops Claude's voice, so the one that closes something is marked as used. The word card, on top, goes first.
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing && !e.defaultPrevented && pane && !document.querySelector('dialog[open], .lookup')) { e.preventDefault(); closeSide(); } });

function openPane(title, tools, ...body) {
  back ??= document.activeElement;
  pane?.remove();
  const head = h('h2', { tabindex: '-1' }, title);
  pane = h('aside', { class: 'side', 'aria-label': title }, h('div', { class: 'side-head' }, head, tools, button('Fechar', { icon: 'cross', kind: 'quiet', on: closeSide })), body);
  document.body.append(pane);
  document.body.classList.add('has-side');
  cover();
  if (!beside.matches) head.focus();
}
export function closeSide() {
  if (!pane) return;
  pane.remove();
  pane = null;
  document.body.classList.remove('has-side');
  cover();
  back?.isConnected && back.focus();
  back = null;
}

/** Why the forms of a unit are the way they are. */
export const openRoot = unit => openPane('A raiz', null, h('div', { class: 'side-body' }, en(unit.title, 'p', 'stem'), rootView(unit.why)));

/** Any page of an open book. `y` is how far down the page to begin, from 0 to 1. */
export function openBook(books, key, page, y) {
  const b = books[key];
  if (!isOpen(key)) { openPane(b.name, null, h('div', { class: 'side-body' }, dropzone(books, { only: key, onOpen: () => openBook(books, key, page, y) }))); return; }
  const view = h('div', { class: 'side-body' });
  const input = h('input', { class: 'field pageno', type: 'text', inputmode: b.shift?.some(s => s.prefix) ? 'text' : 'numeric', placeholder: 'sem nº', 'aria-label': 'Página do livro', on: { change: () => {
    const typed = input.value.trim(), p = pageOf(b, typed);
    if (typed && !p) toast(`Este PDF não tem a página ${typed}.`);
    go(p ?? page);
  } } });
  const go = p => {
    page = Math.max(1, Math.min(b.pages, p || 1));
    input.value = printed(b, page);
    const jumps = (b.sections ?? []).map(s => button(s.name, { kind: 'quiet', on: () => go(s.from) }));
    const spot = y;
    y = undefined; // only the page that was asked for has a place to show
    view.replaceChildren(sheet(key, [[page, 0, 0, 1, 1]], `Página ${printed(b, page)} do ${b.name}`, { spot, onDraw: c => { if (spot) view.scrollTop = c.clientHeight * spot - 24; } }), h('div', { class: 'row' }, jumps));
    view.scrollTop = 0;
  };
  openPane(b.short, h('div', { class: 'row pager' }, button('', { icon: 'back', kind: 'quiet', label: 'Página anterior', on: () => go(page - 1) }), input, button('', { icon: 'next', kind: 'quiet', label: 'Próxima página', on: () => go(page + 1) })), view);
  go(page);
}

const turns = [];
/** The question on its way to Claude, and the bubble that waits for the answer. It outlives the pane: closing it loses nothing. */
let asking = null;
/**
 * A side question. The activity on screen stays where it is.
 * @param {() => {unit: object, step: string, activity: string, open: boolean, learner: object}} where
 */
export function openChat(where, message) {
  const log = h('div', { class: 'side-body scene-chat', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversa com a Aspen' });
  const field = textbox({ 'aria-label': 'Sua pergunta para a Aspen', placeholder: 'Em português ou em inglês' });
  const form = h('form', { on: { submit: e => { e.preventDefault(); send(field.value.trim()); } } }, field, h('button', { type: 'submit', class: 'btn main', 'aria-label': 'Enviar' }, icon('send')));
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  const bubble = (who, text) => { const b = h('div', { class: `bubble chat ${who === 'you' ? 'me' : ''}`.trim() }, text); log.append(b); b.scrollIntoView({ block: 'end' }); return b; };
  const note = (...kids) => { const n = h('div', { class: 'fb' }, kids); log.append(n); n.scrollIntoView({ block: 'end' }); return n; };
  if (!turns.length) log.append(h('p', { class: 'muted' }, 'Pergunte qualquer coisa sobre o que está na tela. A atividade espera por você no mesmo ponto.'));
  openPane('Aspen', null, h('div', { class: 'talkbox' }, log, form));
  turns.forEach(([who, text]) => bubble(who, text));
  if (asking) Object.assign(asking, { bubble: bubble('they', asking.text), note });
  if (!coarse() && !(message && beside.matches)) field.focus();
  const prompt = () => chatPrompt({ ...where(), turns });

  async function send(text) {
    if (!text) return;
    if (asking) { field.put(text); toast('A Aspen ainda está respondendo. Sua pergunta espera no campo.'); return; }
    field.put('');
    turns.push(['you', text]);
    if (turns.length > 24) turns.splice(0, 2);
    const mine = bubble('you', text);
    if (!aiReady()) {
      const ready = prompt().map(m => m.content).join('\n\n');
      turns.pop();
      if (aiStatus() === 'checking') toast('Ainda estou procurando o Claude nesta página. Tente de novo em instantes.');
      note(h('p', {}, 'O Claude não está disponível nesta página. Leve a pergunta com o contexto da aula para uma conversa.'), copyForClaude(() => ready));
      return;
    }
    asking = { text: '…', bubble: bubble('they', '…'), note };
    try {
      const reply = await ask(prompt(), { onText: t => { const { bubble: b } = asking; b.textContent = asking.text = t; b.parentNode.scrollTop = b.parentNode.scrollHeight; } });
      asking.bubble.textContent = reply;
      turns.push(['they', reply]);
    } catch (e) {
      asking.bubble.remove();
      turns.pop();
      asking.note(h('p', {}, explainAi(e)), button('Tentar de novo', { icon: 'again', on: ev => { ev.currentTarget.closest('.fb').remove(); mine.remove(); send(text); } }));
    } finally { asking = null; }
  }
  if (message) send(message);
}
