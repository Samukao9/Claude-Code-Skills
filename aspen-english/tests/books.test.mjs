import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { printed, pageOf, refPages, span, whereIn, imagesOf, sectionAt, recognise, frameOf, lengths, exercisesOf } from '../app/js/core/books.js';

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

/** The Intermediate as it was measured, on A4, and printed again on letter paper, where the margins cut the scan. */
const inter = { pages: 387, page: [595.28, 841.89], copies: [{ pages: 387, page: [612, 792], image: [8, -14, 595.28, 841.81], wide: [1147, 1150], tall: 1600 }] };
const basic = { pages: 319, page: [595.28, 841.89], copies: [{ pages: 306, page: [612, 792], image: [23.44, 0, 468.86, 663.4], wide: 1272, tall: 1800, at: [[1, 83.6], [1, -580]] }] };

test('a PDF is known by its pages and by their shape, and the other copies of a book count too', () => {
  const books = { bas: basic, int: inter }, of = (pages, width, height) => recognise(books, { pages, width, height });
  assert.deepEqual(of(387, 595.28, 841.89), { key: 'int', copy: null });
  assert.equal(of(387, 612, 792).copy, inter.copies[0]);
  assert.equal(of(306, 612, 792).key, 'bas');
  assert.deepEqual(of(319, 612, 792), { key: 'bas', copy: null, shape: false }, 'the right number of pages on another paper: every cut would be wrong');
  assert.equal(of(300, 595.28, 841.89), null);
  assert.deepEqual(lengths(basic), [319, 306]);
  assert.deepEqual(lengths(inter), [387]);
});

test('a cut measured on one copy falls on the same part of the scan in another', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} is not ${b}`);
  // On A4 the scan of page 1 (1147 x 1600) is as wide as the page and stops 5.757 points before its top and its bottom.
  const f = frameOf(inter, inter.copies[0], 1);
  assert.equal(f.page, 1);
  near(f.top + (5.757 / 841.89) * f.height, 792 - (841.81 - 14)); // the top of the scan, above the letter page
  near(f.top + (1 - 5.757 / 841.89) * f.height, 792 + 14); // and its foot, below it
  near(f.left, 8);
  near(f.width, 595.28);
  near(f.stretch, 830.376 / 841.81); // the letter copy is a little taller
  // On the copy printed from the browser, two scans share a page.
  const g = frameOf(basic, basic.copies[0], 2);
  assert.equal(g.page, 1);
  near(g.top, 792 - (663.4 - 580));
  near(g.height, 663.4);
  assert.deepEqual(frameOf(inter, null, 40), { page: 40, left: 0, top: 0, width: 595.28, height: 841.89, stretch: 1 });
});

test('every page of a book has its place in each copy of it', () => {
  for (const k of ['ess', 'bas', 'int', 'azar']) {
    const b = JSON.parse(fs.readFileSync(new URL(`../content/books/${k}.json`, import.meta.url), 'utf8'));
    assert.equal(b.page.length, 2, k);
    for (const c of b.copies ?? []) for (let n = 1; n <= b.pages; n++) {
      const f = frameOf(b, c, n);
      assert.ok(f.page >= 1 && f.page <= c.pages && Math.abs(f.stretch - 1) < 0.04 && f.width > 400, `${k}, copy with ${c.pages} pages, page ${n}: ${JSON.stringify(f)}`);
      if (n > 1) assert.ok(f.page >= frameOf(b, c, n - 1).page, `${k}: page ${n} comes before the one ahead of it`);
    }
  }
});

test('the answers of the exercises follow one another in the key, and no two exercises take the same lines', () => {
  for (const k of ['ess', 'bas', 'int', 'azar']) {
    const b = JSON.parse(fs.readFileSync(new URL(`../content/books/${k}.json`, import.meta.url), 'utf8'));
    const all = [...Object.entries(b.units).flatMap(([u, x]) => x.ex.map(e => [`${u}.${e.n}`, e.key])), ...(b.ex ?? []).map(e => [`${e.c}.${e.n}`, e.key])];
    const lists = [all, (b.extra ?? []).map(e => [`+${e.n}`, e.key])];
    for (const list of lists) {
      const alone = list.filter(([, key], i) => JSON.stringify(key) !== JSON.stringify(list[i - 1]?.[1])); // one answer can serve a group of exercises
      const pieces = alone.flatMap(([name, key]) => key.map(([page, x0, y0, x1, y1]) => ({ name, page, x0, y0, x1, y1 })));
      for (const p of pieces) assert.ok(p.x0 < p.x1 && p.y0 < p.y1 && p.x0 >= 0 && p.x1 <= 1 && p.y1 <= 1, `${k} ${p.name}: ${JSON.stringify(p)}`);
      for (let i = 1; i < pieces.length; i++) {
        const [a, z] = [pieces[i - 1], pieces[i]], column = p => p.page * 10 + Math.round(p.x0 * 3);
        assert.ok(column(z) > column(a) || (column(z) === column(a) && z.y0 > a.y1 - 0.008), `${k}: ${z.name} (page ${z.page}, ${z.x0}, ${z.y0}) starts before the end of ${a.name} (page ${a.page}, ${a.x0}, ${a.y1})`);
      }
    }
  }
});

test('the exercises of a page come one under the other, from its top to its foot, with nothing between them', () => {
  for (const k of ['ess', 'bas', 'int']) {
    const b = JSON.parse(fs.readFileSync(new URL(`../content/books/${k}.json`, import.meta.url), 'utf8'));
    for (const [u, x] of Object.entries(b.units)) x.ex.forEach((e, i) => {
      assert.equal(e.n, i + 1, `${k} ${u}`);
      assert.ok(e.y0 < e.y1 && e.items > 0, `${k} ${u}.${e.n}`);
      if (i) assert.ok(Math.abs(e.y0 - x.ex[i - 1].y1) <= 0.006, `${k} ${u}.${e.n} starts at ${e.y0} and the one before it ends at ${x.ex[i - 1].y1}`);
      else assert.ok(e.y0 < 0.13, `${k} ${u}.1 starts at ${e.y0}`);
    });
  }
});

const mapOf = k => JSON.parse(fs.readFileSync(new URL(`../content/books/${k}.json`, import.meta.url), 'utf8'));

test('the exercises of a book are counted by their numbers: one in two parts is still one', () => {
  assert.deepEqual(['ess', 'bas', 'int', 'azar'].map(k => exercisesOf(mapOf(k))), [451, 444, 551, 528]);
});

test('no page of the key is left out: each one has the answers of some exercise', () => {
  for (const k of ['ess', 'bas', 'int', 'azar']) {
    const b = mapOf(k), all = [...Object.values(b.units).flatMap(x => x.ex), ...(b.ex ?? []), ...(b.extra ?? [])], used = new Set(all.flatMap(e => e.key.map(([page]) => page)));
    b.sections.forEach((s, i) => {
      if (!['Gabarito', 'Gabarito dos adicionais'].includes(s.name)) return;
      for (let page = s.from; page < b.sections[i + 1].from; page++) assert.ok(used.has(page), `${k}: the answers of page ${page} belong to no exercise`);
    });
  }
});

test('a book by chapters shows every page of exercises: the ones no exercise takes are charts', () => {
  const b = mapOf('azar'), taken = new Set(b.ex.flatMap(e => e.crop.map(([page]) => page))), charts = new Set(b.charts.map(([, page]) => page));
  for (let page = b.ex[0].crop[0][0]; page < b.sections.find(s => s.name === 'Gabarito').from; page++) assert.ok(taken.has(page) || charts.has(page) || charts.has(page - 1), `page ${page} is in no exercise and has no chart`);
});

test('when the map says where the items are, it says it for each one, in order and inside the exercise', () => {
  for (const e of mapOf('azar').ex.filter(x => x.at)) {
    const name = `${e.c}.${e.n}`, down = ([page, y]) => page + y;
    assert.equal(e.at.length, e.items, name);
    e.at.forEach((at, i) => {
      assert.ok(e.crop.some(([page, y0, y1]) => page === at[0] && at[1] >= y0 && at[1] <= y1), `${name}, item ${i + 1} is outside the exercise`);
      assert.ok(!i || down(at) >= down(e.at[i - 1]), `${name}, item ${i + 1} comes before the one ahead of it`);
    });
  }
});
