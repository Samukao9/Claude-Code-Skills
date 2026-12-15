import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, routeHash, PRACTICE_MODES } from '../src/lib/route.js';

test('empty, unknown or path-style hash opens home', () => {
  for (const h of ['', '#', '#home', '#nonsense', '#/learn', '#learn/anatomy']) {
    assert.deepEqual(parseRoute(h), { view: 'home' }, h);
  }
});

test('top-level views', () => {
  for (const v of ['learn', 'calc', 'practice', 'glossary']) assert.deepEqual(parseRoute('#' + v), { view: v });
  assert.deepEqual(parseRoute('#learn-'), { view: 'learn' });
});

test('lesson route carries the lesson id', () => {
  assert.deepEqual(parseRoute('#learn-anatomy'), { view: 'lesson', id: 'anatomy' });
  assert.deepEqual(parseRoute('#learn-boot-inspection'), { view: 'lesson', id: 'boot-inspection' });
});

test('practice modes', () => {
  assert.deepEqual(PRACTICE_MODES, ['drills', 'rental', 'retail', 'cards']);
  for (const m of PRACTICE_MODES) assert.deepEqual(parseRoute('#practice-' + m), { view: 'practice', mode: m });
  assert.deepEqual(parseRoute('#practice-xyz'), { view: 'practice' });
});

test('routeHash is the inverse of parseRoute and uses only plain #name hashes', () => {
  const routes = [
    { view: 'home' }, { view: 'learn' }, { view: 'lesson', id: 'release-chart' }, { view: 'calc' },
    { view: 'practice' }, { view: 'practice', mode: 'cards' }, { view: 'glossary' },
  ];
  for (const r of routes) {
    const h = routeHash(r);
    assert.match(h, /^#[a-z0-9-]+$/);
    assert.doesNotMatch(h, /^#(settings|sidebar|customize|upgrade|downloads|comment-)/);
    assert.deepEqual(parseRoute(h), r);
  }
});
