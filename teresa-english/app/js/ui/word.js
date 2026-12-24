// The card with the pronunciation of a word the learner touched.
import { h, button, toast } from './dom.js';
import { en, hear, noVoice } from './parts.js';
import { lookup, ipaOf } from '../data.js';

let card = null;
export const closeWord = () => { card?.remove(); card = null; };

/** `context` is the text around it, where the example comes from. */
export function showWord(word, event, context, { onKeep, onAsk }) {
  closeWord();
  const entry = lookup(word);
  const sentence = (context.match(/[^.!?]+[.!?]*/g) ?? []).find(s => s.includes(word))?.trim() ?? context.slice(0, 160);
  card = h('div', { class: 'lookup', role: 'dialog', 'aria-label': `Palavra ${word}` },
    h('div', { class: 'word' }, en(word, 'b', 'big'), entry && h('span', { class: 'ipa' }, `/${entry.ipa}/`)),
    entry?.syl > 1 && h('p', { class: 'small muted' }, `A sílaba forte é a ${entry.strong}ª de ${entry.syl}.`),
    h('div', { class: 'row' }, !noVoice() && hear(word),
      button('Guardar', { icon: 'notebook', on: () => { onKeep({ w: word, ipa: ipaOf(word), ex: sentence }); toast(`"${word}" está no caderno.`); closeWord(); } }),
      button('Perguntar', { icon: 'chat', on: () => { closeWord(); onAsk(`What does "${word}" mean here? "${sentence}"`); } })));
  document.body.append(card);
  const box = card.getBoundingClientRect();
  card.style.left = `${Math.max(12, Math.min(event.pageX - box.width / 2, scrollX + innerWidth - box.width - 12))}px`;
  card.style.top = `${event.pageY + 18}px`;
}
document.addEventListener('pointerdown', e => { if (card && !card.contains(e.target)) closeWord(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && card) { e.preventDefault(); closeWord(); } });
