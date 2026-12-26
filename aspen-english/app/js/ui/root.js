// The root of a unit: the idea behind its forms, when each one is used, and the answers to "why?".
import { h, icon } from './dom.js';
import { en, mixed, hearRow } from './parts.js';
import { timeline } from './timeline.js';
import { placeList } from './places.js';
import { gapsIn, bare } from '../core/markup.js';
import { helpersOf } from '../core/helpers.js';

/** "{I'm} ready." with the form standing out, loose or as a line of its own. */
export const lit = text => gapsIn(text).map(p => (Array.isArray(p) ? h('mark', {}, p[0]) : p));
export const formed = text => h('p', { class: 'en formed', lang: 'en' }, lit(text));
export const asked = ({ q, a }, open = false) => h('details', { class: 'ask', open }, h('summary', {}, h('span', {}, mixed(q)), icon('down')), h('p', {}, mixed(a)));

/** The helper verbs that a unit puts to work, each with the way to its page. */
export function helperLinks(helpers, unit) {
  const mine = helpersOf(helpers, unit);
  return mine.length > 0 && h('nav', { class: 'helper-links', 'aria-label': 'Verbos auxiliares desta unidade' }, h('span', { class: 'muted' }, 'Quem ajuda nestas frases:'), mine.map(w => h('a', { class: 'btn', href: `#guia/auxiliares/${w.key}` }, en(w.name))));
}

/**
 * @param {{core: string[], draw?: object[], places?: string[], uses: object[], asks: object[], tip: string}} why
 * @param {{native?: boolean, links?: Element | false}} opts `native`: what is explained has a name in Portuguese
 */
export function rootView(why, { native, links } = {}) {
  return h('div', { class: 'root' },
    h('div', { class: 'core' }, why.core.map(t => h('p', {}, mixed(t)))),
    why.draw?.length > 0 && h('div', { class: 'tls' }, why.draw.map(timeline)),
    why.places && placeList(why.places),
    h('ul', { class: 'branches' }, why.uses.map(u => h('li', {}, h('p', { class: `form ${native ? 'pt' : 'en'}`, lang: native ? null : 'en' }, u.form),
      h('div', { class: 'why-body' }, h('p', { class: 'when' }, mixed(`Uso quando ${u.when}.`)), h('p', {}, mixed(u.why)),
        h('div', { class: 'ex' }, hearRow(bare(u.ex)), h('div', {}, formed(u.ex), h('p', { class: 'muted small' }, u.pt))))))),
    h('div', { class: 'asks' }, why.asks.map(x => asked(x))),
    h('p', { class: 'tip wood' }, icon('hint'), h('span', {}, h('strong', {}, 'Na hora de falar, pergunte: '), mixed(why.tip))), links);
}
