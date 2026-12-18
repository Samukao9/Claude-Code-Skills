import test from 'node:test';
import assert from 'node:assert/strict';
import { pick, LANGS } from '../src/lib/lang.js';
import { ES } from '../src/content/es.js';
import { GLOSSARY } from '../src/content/glossary.js';
import { LESSONS } from '../src/content/lessons.js';
import { CHAPTERS } from '../src/content/chapters.js';
import * as EXAMS from '../src/content/exams.js';
import * as CHART from '../src/content/chart.js';

test('Portuguese is the default help language and Spanish is the other choice', () => {
  assert.deepEqual(Object.keys(LANGS), ['pt', 'es']);
  assert.equal(pick({ pt: 'freio', es: 'freno' }, 'pt', {}), 'freio');
});

test('Spanish comes from the text, then the dictionary, else stays Portuguese', () => {
  assert.equal(pick({ pt: 'freio', es: 'freno' }, 'es', {}), 'freno');
  assert.equal(pick({ pt: 'freio' }, 'es', { freio: 'freno' }), 'freno');
  assert.equal(pick('freio', 'es', { freio: 'freno' }), 'freno');
  assert.equal(pick({ pt: 'sem par' }, 'es', {}), 'sem par');
  assert.equal(pick(null, 'es', {}), '');
});

test('every Portuguese help text in the content has a Spanish version', () => {
  const missing = [];
  const walk = x => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== 'object') return;
    if (typeof x.pt === 'string' && x.pt.trim() && !x.es && !ES[x.pt]) missing.push(x.pt);
    for (const [k, v] of Object.entries(x)) if (k !== 'pt' && k !== 'es') walk(v);
  };
  walk([GLOSSARY, LESSONS, CHAPTERS, Object.values(EXAMS), Object.values(CHART)]);
  assert.equal(missing.length, 0, `${missing.length} without Spanish, first: ${missing[0]}`);
});

test('the Spanish texts carry no Portuguese-only letters', () => {
  const bad = Object.entries(ES).filter(([, es]) => /[ãõçâêô]/i.test(es));
  assert.equal(bad.length, 0, bad.slice(0, 3).map(([, es]) => es).join(' | '));
});
