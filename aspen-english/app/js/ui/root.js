// The root of a unit: the idea behind its forms, when each one is used, and the answers to "why?".
import { h, icon } from './dom.js';
import { hear, noVoice } from './parts.js';
import { timeline } from './timeline.js';
import { placeList } from './places.js';
import { gapsIn, bare } from '../core/markup.js';

/** "{I'm} ready." with the form standing out. */
export const formed = text => h('p', { class: 'en formed', lang: 'en' }, gapsIn(text).map(p => (Array.isArray(p) ? h('mark', {}, p[0]) : p)));
export const asked = ({ q, a }, open = false) => h('details', { class: 'ask', open }, h('summary', {}, h('span', {}, q), icon('down')), h('p', {}, a));

/** @param {{core: string[], draw?: object[], places?: string[], uses: object[], asks: object[], tip: string}} why */
export function rootView(why) {
  return h('div', { class: 'root' },
    h('div', { class: 'core' }, why.core.map(t => h('p', {}, t))),
    why.draw?.length > 0 && h('div', { class: 'tls' }, why.draw.map(timeline)),
    why.places && placeList(why.places),
    h('ul', { class: 'branches' }, why.uses.map(u => h('li', {}, h('p', { class: 'form en', lang: 'en' }, u.form),
      h('div', { class: 'why-body' }, h('p', { class: 'when' }, `Uso quando ${u.when}.`), h('p', {}, u.why),
        h('div', { class: 'ex' }, !noVoice() && Object.assign(hear(bare(u.ex), { label: '', kind: 'quiet' }), { ariaLabel: `Ouvir: ${bare(u.ex)}` }), h('div', {}, formed(u.ex), h('p', { class: 'muted small' }, u.pt))))))),
    h('div', { class: 'asks' }, why.asks.map(x => asked(x))),
    h('p', { class: 'tip' }, icon('hint'), h('span', {}, h('strong', {}, 'Na hora de falar, pergunte: '), why.tip)));
}
