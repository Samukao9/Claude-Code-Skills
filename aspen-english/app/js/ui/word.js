// The card with the pronunciation of a word the learner touched.
import { h, button, toast, bring } from './dom.js';
import { en, hear, alsoSaid, noVoice } from './parts.js';
import { lookup, ipaOf, aloud } from '../data.js';

let card = null;
export const closeWord = () => { card?.remove(); card = null; };

/** `sentence` is where the word was, and stays as its example. `helpers` are the words with a page of their own in the guide. */
export function showWord(word, event, sentence, { helpers, onKeep, onAsk }) {
  closeWord();
  const entry = lookup(word), said = word.toLowerCase().replace('\u2019', "'"), pages = helpers.filter(x => x.forms.some(f => f.toLowerCase() === said));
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
  // Under the word, or over it when the bar at the foot of the page would cover the card.
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(document.documentElement);
  const over = event.clientY + 18 + box.height > innerHeight - (parseFloat(scrollPaddingBottom) || 0) && event.clientY - 18 - box.height > (parseFloat(scrollPaddingTop) || 0);
  card.style.top = `${event.pageY + (over ? -18 - box.height : 18)}px`;
  bring(card);
}
document.addEventListener('pointerdown', e => { if (card && !card.contains(e.target)) closeWord(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && card) { e.preventDefault(); closeWord(); } });
