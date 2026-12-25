// The pane beside the lesson: a question to Aspen, or a page of the book.
import { h, icon, button, textbox, coarse, toast } from './dom.js';
import { en, copyForClaude, message as drawn, noVoice } from './parts.js';
import { rootView } from './root.js';
import { dropzone, sheet } from './bookstep.js';
import { isOpen, stateOf, onBooks } from '../book.js';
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
  const view = h('div', { class: 'side-body' });
  // The pane follows its book: the page comes when it opens, and the pane goes with it when it is taken away.
  let here = stateOf(key);
  const off = onBooks(() => {
    const before = here, gone = !view.isConnected;
    here = stateOf(key);
    if (gone || (here !== before && [here, before].includes('open'))) off();
    if (gone || here === before) return;
    if (here === 'open') openBook(books, key, page, y);
    else if (before === 'open') closeSide();
    else view.replaceChildren(dropzone(books, key));
  });
  if (!isOpen(key)) { view.append(dropzone(books, key)); openPane(b.name, null, view); return; }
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
  let left = 0;
  /** The end of the talk is in sight, up to the beginning of what was said last. Who moves the pane while an answer arrives stays where they went. */
  const follow = el => { if (Math.abs(log.scrollTop - left) > 2) return; log.scrollTop = el.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - 14; left = log.scrollTop; };
  const put = el => { left = log.scrollTop; log.append(el); follow(el); return el; };
  const bubble = (who, text) => put(h('div', { class: `bubble chat ${who === 'you' ? 'me' : ''}`.trim() }, who === 'you' ? text : drawn(text)));
  const note = (...kids) => put(h('div', { class: 'fb' }, kids));
  /** The bubble that waits. While the answer comes, what is there of it is drawn again. */
  const waitingFor = text => { const b = bubble('they', text); return { note, drop: () => b.remove(), show: t => { b.replaceChildren(...drawn(t)); follow(b); } }; };
  if (!turns.length) log.append(h('p', { class: 'muted' }, `Pergunte qualquer coisa sobre o que está na tela. A atividade espera por você no mesmo ponto.${noVoice() ? '' : ' Toque no inglês de uma resposta para ouvir.'}`));
  openPane('Aspen', null, h('div', { class: 'talkbox' }, log, form));
  turns.forEach(([who, text]) => bubble(who, text));
  if (asking) Object.assign(asking, waitingFor(asking.text));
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
    asking = { text: '…', ...waitingFor('…') };
    try {
      const reply = await ask(prompt(), { onText: t => asking.show(asking.text = t) });
      asking.show(reply);
      turns.push(['they', reply]);
    } catch (e) {
      asking.drop();
      turns.pop();
      asking.note(h('p', {}, explainAi(e)), button('Tentar de novo', { icon: 'again', on: ev => { ev.currentTarget.closest('.fb').remove(); mine.remove(); send(text); } }));
    } finally { asking = null; }
  }
  if (message) send(message);
}
