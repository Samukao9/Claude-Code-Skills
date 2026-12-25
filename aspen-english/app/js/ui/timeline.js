// A line of time drawn from the marks of the content: -6 is long ago, 0 is now, 6 is far ahead.
import { h } from './dom.js';
import { s } from './art.js';
import { mixed } from './parts.js';
import { unmarked } from '../core/markup.js';

const at = x => ((x + 6) / 12) * 100;
const TALL = 64, MID = 34;

/** Each kind of mark, in percent of the width. Curves live in small boxes of their own, so they stretch without getting thicker. */
const DRAW = {
  dot: m => s('circle', { cx: `${at(m.a)}%`, cy: MID, r: 8 }),
  dots: m => m.at.map(x => s('circle', { cx: `${at(x)}%`, cy: MID, r: 6 })),
  bar: m => s('rect', { x: `${at(m.a)}%`, width: `${at(m.b) - at(m.a)}%`, y: MID - 6, height: 12, rx: 6 }),
  box: m => s('rect', { class: 'hollow', x: `${at(m.a)}%`, width: `${at(m.b) - at(m.a)}%`, y: MID - 14, height: 28, rx: 5 }),
  wave: m => s('svg', { x: `${at(m.a)}%`, width: `${at(m.b) - at(m.a)}%`, y: MID - 10, height: 20, viewBox: '0 0 120 20', preserveAspectRatio: 'none', overflow: 'visible' }, s('path', { class: 'line', d: 'M0 10q7.500-14 15 0t15 0 15 0 15 0 15 0 15 0 15 0 15 0' })),
  link: m => s('svg', { x: `${at(Math.min(m.a, m.b))}%`, width: `${Math.abs(at(m.b) - at(m.a))}%`, y: 4, height: MID - 12, viewBox: '0 0 100 22', preserveAspectRatio: 'none', overflow: 'visible' }, s('path', { class: 'line thin', d: 'M0 22C12-6 88-6 100 22' })),
  aim: m => [s('circle', { class: 'hollow', cx: `${at(m.a)}%`, cy: MID, r: 10 }), s('circle', { cx: `${at(m.a)}%`, cy: MID, r: 4 })],
};
const middle = m => (m.k === 'dots' ? (Math.min(...m.at) + Math.max(...m.at)) / 2 : m.b === undefined ? m.a : (m.a + m.b) / 2);

/** Labels of one side, each one centered on its mark when there is room. The grid has 48 columns. */
function labels(marks) {
  const list = marks.map(m => ({ m, x: (at(middle(m)) / 100) * 48 })).sort((a, b) => a.x - b.x);
  return h('div', { class: 'tl-row' }, list.map(({ m, x }, i) => {
    const left = i ? (list[i - 1].x + x) / 2 : 0, right = i < list.length - 1 ? (x + list[i + 1].x) / 2 : 48, half = Math.min(x - left, right - x);
    const [a, b, side] = half >= 7 ? [x - half, x + half, 'center'] : x - left < right - x ? [Math.max(left, x - half), right, 'left'] : [left, Math.min(right, x + half), 'right'];
    return h('p', { class: `en c${m.c}`, lang: 'en', style: `grid-column:${Math.round(a) + 1}/${Math.max(Math.round(b), Math.round(a) + 2) + 1};text-align:${side}` }, m.text);
  }));
}

/** @param {{cap: string, items: {k: string, a?: number, b?: number, at?: number[], text?: string}[]}} drawing */
export function timeline({ cap, items }) {
  const marks = items.filter(m => m.k !== 'now').map((m, i) => ({ ...m, c: i % 3 })), told = marks.filter(m => m.text);
  const up = told.length > 2 ? told.filter((_, i) => i % 2 === 0) : told, down = told.filter(m => !up.includes(m));
  const say = `Linha do tempo. ${unmarked(cap)}. ${told.map(m => `${m.text}: ${m.k === 'dots' ? 'vezes separadas' : m.b === undefined ? (m.a < 0 ? 'antes de agora' : m.a > 0 ? 'depois de agora' : 'agora') : `de ${m.a < 0 ? 'antes de agora' : 'agora em diante'} até ${m.b < 0 ? 'antes de agora' : m.b > 0 ? 'depois de agora' : 'agora'}`}`).join('; ')}`;
  return h('figure', { class: 'tl' }, h('figcaption', {}, mixed(cap)),
    h('div', { role: 'img', 'aria-label': say }, labels(up),
      s('svg', { class: 'tl-track', width: '100%', height: TALL }, s('line', { class: 'axis', x1: 0, x2: '100%', y1: MID, y2: MID }), s('line', { class: 'now', x1: '50%', x2: '50%', y1: 10, y2: TALL - 6 }),
        marks.map(m => s('g', { class: `mark c${m.c}` }, DRAW[m.k](m)))),
      h('div', { class: 'tl-names' }, h('span', {}, 'antes'), h('b', {}, 'agora'), h('span', {}, 'depois')), down.length > 0 && labels(down)));
}
