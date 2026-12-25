import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { printed, pageOf, refPages, span, whereIn, imagesOf, sectionAt } from '../app/js/core/books.js';

const ess = { offset: -1, pages: 299, shift: [{ from: 237, offset: -2 }] };
const azar = { offset: 14, pages: 567, shift: [{ from: 452, offset: 451, prefix: 'A' }, { from: 482, offset: 481, prefix: 'AK' }, { from: 559, offset: 567 }] };

test('the number printed on the page follows the scan, even where it skips a page', () => {
  assert.equal(printed(ess, 9), '10');
  assert.equal(printed(ess, 236), '237');
  assert.equal(printed(ess, 246), '248');
});

test('an appendix with its own numbering keeps its letter', () => {
  assert.equal(printed(azar, 28), '14');
  assert.equal(printed(azar, 452), 'A1');
  assert.equal(printed(azar, 483), 'AK2');
  assert.equal(printed(azar, 560), '');
  assert.equal(pageOf(azar, 'AK2'), 483);
});

test('what the learner types finds the page again', () => {
  for (const [b, p] of [[ess, 9], [ess, 236], [ess, 246], [azar, 28], [azar, 452], [azar, 460]]) assert.equal(pageOf(b, printed(b, p)), p);
  assert.equal(pageOf(azar, ' a3 '), 454);
});

test('a page the scan does not have is said to be missing', () => {
  assert.equal(pageOf(ess, '238'), null);
  assert.equal(pageOf(ess, '999'), null);
  assert.equal(pageOf(ess, 'x'), null);
});

test('a reference to a unit or to a chapter becomes pages of the PDF', () => {
  assert.deepEqual(refPages({ ...ess, units: { 1: { p: [9, 10], ex: [] } } }, { unit: 1 }), [9, 10]);
  assert.deepEqual(refPages(azar, { chapter: 2, pages: [12, 20] }), [26, 34]);
  assert.deepEqual(refPages(azar, { chapter: 21, pages: ['A18', 'A20'] }), [469, 471]);
});

test('pages before the first number have none', () => {
  assert.equal(printed(azar, 3), '');
  assert.equal(pageOf(azar, ''), null);
});

test('pages are named in words', () => {
  assert.equal(span(3, 3), 'página 3');
  assert.equal(span(3, 4), 'páginas 3 e 4');
  assert.equal(span(469, 471, p => printed(azar, p)), 'páginas A18 a A20');
});

test('a unit that takes two stretches of a book names both, printed and in the PDF', () => {
  const two = [{ chapter: 1, pages: [1, 11] }, { chapter: 21, pages: ['A1', 'A8'] }];
  assert.equal(whereIn(azar, two), 'páginas 1 a 11 e A1 a A8');
  assert.equal(whereIn(azar, two, p => p), 'páginas 15 a 25 e 452 a 459');
  assert.equal(whereIn(azar, [{ chapter: 2, pages: [12, 13] }]), 'páginas 12 e 13');
  assert.equal(whereIn(azar, [{ chapter: 2, pages: [12, 12] }]), 'página 12');
});

test('images for checking stay about a page tall and within the limit', () => {
  const half = p => [p, 0, 0, 1, 0.5], full = p => [p, 0, 0, 1, 0.95];
  assert.deepEqual(imagesOf([half(1), half(2), full(3)], 5).map(g => g.length), [2, 1]);
  assert.deepEqual(imagesOf([full(1), full(2), full(3)], 5).map(g => g.length), [1, 1, 1]);
  assert.deepEqual(imagesOf([full(1), full(2), full(3)], 2).map(g => g.length), [1, 2]);
});

test('the name of a section leads to its place on the page', () => {
  const books = { ess: { short: 'Essential', offset: -1, pages: 299, units: { 7: { p: [21, 22], ex: [], s: [0.1, 0.4] } } }, azar: { short: 'Azar', offset: 14, pages: 567, charts: [['1-1', 16, 0.547], ['A-5', 457, 0.1]] } };
  assert.deepEqual(sectionAt(books, 'ess 7B'), { book: 'ess', page: 21, y: 0.4, name: 'Essential, 7B' });
  assert.deepEqual(sectionAt(books, 'azar A-5'), { book: 'azar', page: 457, y: 0.1, name: 'Azar, quadro A-5' });
  assert.equal(sectionAt(books, 'ess 7C'), null);
  assert.equal(sectionAt(books, 'bas 7A'), null);
});

test('each part of a study guide of the books has a page and leads to a subject of the course', () => {
  const read = f => fs.readFileSync(new URL(`../content/${f}`, import.meta.url), 'utf8');
  const subjects = read('topics.txt').split('\n').map(l => l.split(' | ')[0]).filter(k => /^[a-z]+$/.test(k));
  for (const key of ['bas', 'int']) {
    const book = JSON.parse(read(`books/${key}.json`)), [from, to] = ['Guia de estudo', 'Gabarito'].map(name => book.sections.find(s => s.name === name).from);
    assert.ok(book.study.length > 10);
    for (const x of book.study) { assert.ok(x.page >= from && x.page < to && x.y > 0 && x.y < 1, x.name); for (const k of x.of) assert.ok(subjects.includes(k), `${x.name}: ${k}`); }
  }
});
