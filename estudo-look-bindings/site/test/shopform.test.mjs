// The Cascade Mountain rental form (fotos/foto-86-formulario-cascade.jpg), typed from the photo.
// Rows have no letters on the form; they are the chart rows A to P. Columns: CJ 10-12 … WHT.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLS, ROWS } from '../src/content/chart.js';

const _ = null;
const FORM = [
  [0.75, 0.75, 0.75, _, _, _, _, _],
  [1, 0.75, 0.75, 0.75, _, _, _, _],
  [1.5, 1.25, 1.25, 1, _, _, _, _],
  [2, 1.75, 1.5, 1.5, 1.25, _, _, _],
  [2.5, 2.25, 2, 1.75, 1.5, 1.5, _, _],
  [3, 2.75, 2.5, 2.25, 2, 1.75, 1.75, _],
  [_, 3.5, 3, 2.75, 2.5, 2.25, 2, _],
  [_, _, 3.5, 3, 3, 2.75, 2.5, _],
  [_, _, 4.5, 4, 3.5, 3.5, 3, _],
  [_, _, 5.5, 5, 4.5, 4, 3.5, 3],
  [_, _, 6.5, 6, 5.5, 5, 4.5, 4],
  [_, _, 7.5, 7, 6.5, 6, 5.5, 5],
  [_, _, _, 8.5, 8, 7, 6.5, 6],
  [_, _, _, 10, 9.5, 8.5, 8, 7.5],
  [_, _, _, 11.5, 11, 10, 9.5, 9],
  [_, _, _, _, _, 12, 11, 10.5],
];
const FORM_LB = ['22-29', '30-38', '39-47', '48-56', '57-66', '67-78', '79-91', '92-107', '108-125', '126-147', '148-174', '175-209', '210+'];

test('the shop form chart is the manual chart, box by box', () => {
  assert.equal(ROWS.length, FORM.length);
  ROWS.forEach((r, i) => assert.deepEqual(r.ind, FORM[i], `row ${r.code}`));
  FORM_LB.forEach((w, i) => {
    const [a, b] = ROWS[i].lb;
    assert.equal(b === Infinity ? `${a}+` : `${a}-${b}`, w, `weight of row ${ROWS[i].code}`);
  });
});

test('every chart column knows its boot group on the shop form', () => {
  assert.deepEqual(COLS.map(c => c.shop), ['CJ 10-12', 'CJ 13-2', 'CJ 3-4', 'PINK CJ 5-6', 'CJ 7-8', 'RED', 'BLK', 'WHT']);
});
