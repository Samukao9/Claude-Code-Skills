// Prepositions of place and movement, drawn. The snowball is what the sentence is about.
import { h } from './dom.js';
import { s } from './art.js';

const ball = (x, y) => s('circle', { class: 'ball', cx: x, cy: y, r: 8 });
const box = (x, y, w, t) => s('rect', { class: 'thing', x, y, width: w, height: t, rx: 3 });
const floor = (y = 62) => s('path', { class: 'floor', d: `M6 ${y}H90` });
const arrow = d => s('path', { class: 'move', d, 'marker-end': 'url(#tip)' });
const DRAW = {
  of: () => [s('circle', { class: 'thing hollow', cx: 48, cy: 36, r: 26 }), s('path', { class: 'ball', d: 'M48 36V10A26 26 0 0 1 74 36z' })],
  for: () => [s('path', { class: 'thing', d: 'M68 12h4v50h-4zM72 12l18 9-18 9z' }), arrow('M24 48H58'), ball(12, 48)],
  with: () => [s('ellipse', { class: 'thing hollow', cx: 48, cy: 36, rx: 36, ry: 24 }), s('circle', { class: 'thing', cx: 36, cy: 36, r: 11 }), ball(58, 36)],
  about: () => [s('circle', { class: 'thing', cx: 48, cy: 36, r: 12 }), s('circle', { class: 'gap-line', cx: 48, cy: 36, r: 26 }), ball(66, 17)],
  by: () => [box(20, 26, 34, 36), ball(63, 53), floor()],
  away: () => [box(8, 20, 20, 36), arrow('M46 28H84'), arrow('M84 50H40'), ball(38, 28)],
  in: () => [s('path', { class: 'thing hollow', d: 'M26 24v34h44V24' }), ball(48, 48)],
  on: () => [box(22, 36, 52, 24), ball(48, 27)],
  at: () => [s('circle', { class: 'thing hollow', cx: 48, cy: 36, r: 22 }), s('path', { class: 'floor', d: 'M48 6v10M48 56v10M18 36h10M68 36h10' }), ball(48, 36)],
  under: () => [s('path', { class: 'thing', d: 'M18 22h60v8H18zM22 30h6v32h-6zM68 30h6v32h-6z' }), ball(48, 53), floor()],
  above: () => [box(24, 44, 48, 18), ball(48, 16), s('path', { class: 'gap-line', d: 'M48 27v14' })],
  below: () => [box(24, 10, 48, 18), ball(48, 56), s('path', { class: 'gap-line', d: 'M48 31v14' })],
  over: () => [box(34, 34, 28, 28), arrow('M12 44C22 6 72 6 84 40'), ball(48, 15), floor()],
  behind: () => [ball(60, 34), box(28, 26, 36, 36), floor()],
  'in front of': () => [box(26, 18, 36, 38), ball(58, 53), floor()],
  'next to': () => [box(16, 28, 34, 34), ball(62, 53), floor()],
  between: () => [box(10, 30, 24, 32), box(62, 30, 24, 32), ball(48, 53), floor()],
  among: () => [[14, 20], [74, 18], [22, 50], [66, 52], [44, 12], [84, 38], [10, 38]].map(([x, y]) => s('circle', { class: 'thing', cx: x, cy: y, r: 7 })).concat(ball(47, 36)),
  opposite: () => [box(12, 24, 20, 34), s('path', { class: 'gap-line', d: 'M38 42h20' }), ball(74, 42), s('path', { class: 'floor', d: 'M48 14v50' })],
  into: () => [s('path', { class: 'thing hollow', d: 'M42 24v34h40V24' }), arrow('M12 18C30 4 58 6 61 42'), ball(12, 26)],
  'out of': () => [s('path', { class: 'thing hollow', d: 'M14 24v34h40V24' }), arrow('M34 44C36 6 64 4 82 24'), ball(34, 48)],
  out: () => DRAW['out of'](),
  onto: () => [box(44, 40, 40, 22), arrow('M12 34C24 6 56 4 63 34'), ball(12, 44)],
  off: () => [box(12, 40, 40, 22), arrow('M32 26C46 2 76 12 80 50'), ball(32, 31)],
  through: () => [s('path', { class: 'thing', d: 'M40 8h16v16H40zM40 46h16v18H40z' }), arrow('M8 35H86'), ball(14, 35)],
  across: () => [s('path', { class: 'floor', d: 'M30 6v60M66 6v60' }), arrow('M12 36H84'), ball(12, 36)],
  along: () => [s('path', { class: 'floor', d: 'M6 24H90M6 56H90' }), arrow('M14 40H82'), ball(14, 40)],
  around: () => [box(38, 26, 20, 20), arrow('M20 54C-2 20 40-4 70 12S88 62 40 62'), ball(20, 52)],
  past: () => [box(38, 10, 20, 26), arrow('M8 52H88'), ball(12, 52)],
  to: () => [box(66, 22, 22, 34), arrow('M14 40H60'), ball(12, 40)],
  from: () => [box(8, 22, 22, 34), arrow('M42 40H88'), ball(40, 40)],
  toward: () => [box(74, 22, 14, 34), arrow('M14 40H50'), ball(12, 40)],
  up: () => [s('path', { class: 'floor', d: 'M8 62 86 24' }), arrow('M22 42 68 19'), ball(18, 46)],
  down: () => [s('path', { class: 'floor', d: 'M8 24 86 62' }), arrow('M28 22 74 44'), ball(20, 18)],
};
export const PLACES = Object.keys(DRAW);

/** The drawing of one preposition. */
export const place = name => s('svg', { class: 'place', viewBox: '0 0 96 70', 'aria-hidden': 'true' }, DRAW[name]());
export const placeList = names => h('ul', { class: 'places' }, names.filter(n => DRAW[n]).map(n => h('li', {}, place(n), h('span', { class: 'en', lang: 'en' }, n))));
