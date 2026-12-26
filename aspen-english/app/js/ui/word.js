// The card with the pronunciation of a word the learner touched.
import { h, button, toast } from './dom.js';
import { en, hear, alsoSaid, noVoice } from './parts.js';
import { lookup, ipaOf, aloud } from '../data.js';

let card = null;
export const closeWord = () => { card?.remove(); card = null; };

/** `context` is the text around it, where the example comes from. `helpers` are the words with a page of their own in the guide. */
export function showWord(word, event, context, { helpers, onKeep, onAsk }) {
  closeWord();
  const entry = lookup(word), said = word.toLowerCase().replace('\u2019', "'"), pages = helpers.filter(x => x.forms.some(f => f.toLowerCase() === said));
  const sentence = (context.match(/[^.!?]+[.!?]*/g) ?? []).find(s => s.includes(word))?.trim() ?? context.slice(0, 160);
  card = h('div', { class: 'lookup', role: 'dialog', 'aria-label': `Palavra ${word}` },
    h('div', { class: 'word' }, en(word, 'b', 'big'), entry && h('span', { class: 'ipa' }, `/${entry.ipa}/`), entry?.own && h('span', { class: 'small muted' }, entry.own)),
    entry?.syl > 1 && h('p', { class: 'small muted' }, `A sílaba forte é a ${entry.strong}ª de ${entry.syl}.`),
    alsoSaid(entry),
    pages.length > 0 && h('p', { class: 'row small' }, h('span', { class: 'muted' }, 'Ajuda outras palavras:'), pages.map(x => h('a', { href: `#guia/auxiliares/${x.key}`, on: { click: closeWord } }, 'página de ', en(x.name)))),
    h('div', { class: 'row' }, !noVoice() && hear(aloud(word)),
      button('Guardar', { icon: 'notebook', on: () => { onKeep({ w: word, ipa: ipaOf(word), ex: sentence }); toast(`"${word}" está no caderno.`); closeWord(); } }),
      button('Perguntar', { icon: 'chat', on: () => { closeWord(); onAsk(`What does "${word}" mean here? "${sentence}"`); } })));
  document.body.append(card);
  const box = card.getBoundingClientRect();
  card.style.left = `${Math.max(12, Math.min(event.pageX - box.width / 2, scrollX + innerWidth - box.width - 12))}px`;
  card.style.top = `${event.pageY + 18}px`;
}
document.addEventListener('pointerdown', e => { if (card && !card.contains(e.target)) closeWord(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && card) { e.preventDefault(); closeWord(); } });
