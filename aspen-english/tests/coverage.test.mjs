import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseUnits } from '../tools/parse.mjs';
import { buildStep } from '../app/js/core/steps.js';

const content = new URL('../content/', import.meta.url);
const units = ['green', 'blue', 'black', 'double'].flatMap(run => fs.readdirSync(new URL(`${run}/`, content)).sort().flatMap(f => parseUnits(fs.readFileSync(new URL(`${run}/${f}`, content), 'utf8')).units));
const books = Object.fromEntries(['ess', 'bas', 'int', 'azar'].map(k => [k, JSON.parse(fs.readFileSync(new URL(`books/${k}.json`, content), 'utf8'))]));

/** The last item of each exercise that the lessons bring from a book, and the appendices they open. */
function brought(book) {
  const last = {};
  for (const u of units) for (const a of buildStep(u, 'book', { books, bookPref: book, sounds: {}, units: {}, review: [], errors: [], mine: {} })) {
    if (a.kind !== 'book' || a.ctx.book !== book) continue;
    const key = a.id.split(':')[3];
    last[key] = Math.max(last[key] ?? 0, a.ctx.to ?? 0);
  }
  return last;
}

for (const [k, b] of Object.entries(books)) test(`every exercise and appendix of ${b.short} is in a lesson, to its last item`, () => {
  const got = brought(k), all = [
    ...Object.entries(b.units ?? {}).flatMap(([n, u]) => (u.ex ?? []).map(e => [`${n}.${e.n}`, e.items])),
    ...(b.ex ?? []).map(e => [`${e.c}.${e.n}${e.part ?? ''}`, e.items]),
    ...(b.extra ?? []).map(e => [`+${e.n}`, e.items]),
    ...(b.appendix ?? []).map(a => [`a${a.pages[0]}`, 0]),
  ];
  assert.ok(all.length > 400);
  assert.deepEqual(all.filter(([key, items]) => got[key] === undefined || got[key] < (items || 0)), []);
});
