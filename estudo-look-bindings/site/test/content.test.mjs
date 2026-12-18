import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMS } from '../src/content/exams.js';
import { LESSONS } from '../src/content/lessons.js';
import { GLOSSARY } from '../src/content/glossary.js';
import { computeSetting, torqueFor, colForSole } from '../src/lib/release.js';
import { ROWS } from '../src/content/chart.js';
import { CHAPTERS } from '../src/content/chapters.js';

const bilingual = (x, where) => {
  assert.ok(x && typeof x.en === 'string' && x.en.trim(), `${where}: missing en`);
  assert.ok(typeof x.pt === 'string' && x.pt.trim(), `${where}: missing pt`);
};

const checkQuestion = (q, where) => {
  bilingual(q.q, `${where} question`);
  assert.ok(Array.isArray(q.options) && q.options.length >= 2, `${where}: options`);
  q.options.forEach((o, i) => bilingual(o, `${where} option ${i}`));
  assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${where}: answer index`);
  bilingual(q.why, `${where} why`);
};

test('Rental exam: 20 questions, pass with 17, questions 8-18 critical', () => {
  const ex = EXAMS.find(e => e.id === 'rental');
  assert.equal(ex.questions.length, 20);
  assert.equal(ex.passMin, 17);
  assert.deepEqual(ex.critical, [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
});

test('Retail exam: 23 questions, pass with 20, questions 12-17 critical', () => {
  const ex = EXAMS.find(e => e.id === 'retail');
  assert.equal(ex.questions.length, 23);
  assert.equal(ex.passMin, 20);
  assert.deepEqual(ex.critical, [12, 13, 14, 15, 16, 17]);
});

test('every exam question is complete and numbered in order', () => {
  for (const ex of EXAMS) {
    ex.questions.forEach((q, i) => {
      assert.equal(q.n, i + 1);
      checkQuestion(q, `${ex.id} Q${q.n}`);
      assert.ok(Number.isInteger(q.page), `${ex.id} Q${q.n}: page`);
    });
  }
});

test('every calculation answer equals the calculator result', () => {
  for (const ex of EXAMS) {
    for (const q of ex.questions.filter(q => q.calc)) {
      const r = computeSetting(q.calc);
      assert.equal(r.indicator.value, Number(q.options[q.answer].en), `${ex.id} Q${q.n}`);
    }
  }
});

test('every torque-range answer matches the chart', () => {
  const codeFor = (bsl, value) => ROWS.find(r => r.ind[colForSole(bsl).n - 1] === value).code;
  for (const ex of EXAMS) {
    for (const q of ex.questions.filter(q => q.torque)) {
      const t = torqueFor(codeFor(q.torque.bsl, q.torque.indicator));
      const want = q.torque.ask === 'reference' ? `${t[q.torque.kind]} Nm`
        : `${t[q.torque.ask][q.torque.kind][0]}-${t[q.torque.ask][q.torque.kind][1]} Nm`;
      assert.equal(q.options[q.answer].en, want, `${ex.id} Q${q.n}`);
    }
  }
});

test('lessons are complete, bilingual and cite the manual', () => {
  const ids = new Set();
  assert.ok(LESSONS.length >= 16);
  for (const l of LESSONS) {
    assert.ok(!ids.has(l.id), `duplicate lesson id ${l.id}`);
    ids.add(l.id);
    bilingual(l.title, `${l.id} title`);
    bilingual(l.summary, `${l.id} summary`);
    assert.ok(['rental', 'retail', 'both'].includes(l.tag), `${l.id} tag`);
    assert.ok(Array.isArray(l.pages) && l.pages.length >= 1, `${l.id} pages`);
    for (const [i, b] of l.blocks.entries()) {
      const where = `${l.id} block ${i}`;
      if (['p', 'tip', 'warn'].includes(b.type)) bilingual(b, where);
      else if (b.type === 'table') {
        bilingual(b.caption, where);
        b.rows.forEach(r => assert.equal(r.length, b.head.length, `${where}: row width`));
      } else if (b.type === 'figure') {
        assert.ok(typeof b.fig === 'string', `${where}: fig`);
        bilingual(b.caption, where);
      } else assert.fail(`${where}: unknown block type ${b.type}`);
    }
    l.checks.forEach((c, i) => checkQuestion(c, `${l.id} check ${i}`));
  }
});

test('glossary terms are unique and bilingual, and every lesson term exists', () => {
  const seen = new Set();
  for (const t of GLOSSARY) {
    const k = t.en.toLowerCase();
    assert.ok(!seen.has(k), `duplicate term ${t.en}`);
    seen.add(k);
    assert.ok(t.pt && t.pt.trim(), `${t.en}: pt`);
    bilingual(t.def, `${t.en} def`);
  }
  for (const l of LESSONS) for (const term of l.terms || []) assert.ok(seen.has(term.toLowerCase()), `${l.id}: term ${term} not in glossary`);
});

test('every lesson figure exists in FIGS and renders a labelled SVG', async () => {
  const { FIGS } = await import('../src/figures.js');
  const planned = ['bindingOverview', 'toePiece', 'heelPiece', 'brake', 'afd', 'bslMeasure',
    'indicatorWindow', 'forwardPressure', 'soleNorms', 'releaseModes', 'inspectionRange'];
  for (const name of planned) assert.equal(typeof FIGS[name], 'function', `figure ${name} missing`);
  for (const l of LESSONS) for (const b of l.blocks) {
    if (b.type !== 'figure') continue;
    assert.equal(typeof FIGS[b.fig], 'function', `${l.id}: figure ${b.fig} not in FIGS`);
    const svg = FIGS[b.fig]();
    assert.match(svg, /^<svg [^>]*viewBox="0 0 \d+ \d+"/, `${b.fig}: needs a viewBox`);
    assert.match(svg, /role="img"/, `${b.fig}: role=img`);
    assert.match(svg, /<title>[^<]+<\/title>/, `${b.fig}: title`);
    assert.doesNotMatch(svg, /<script|<style|foreignObject/, `${b.fig}: must stay self-contained`);
  }
});

test('every lesson chapter has a bilingual chapter name, in manual order', () => {
  assert.deepEqual(CHAPTERS.map(c => c.n), [...Array(16)].map((_, i) => i + 1));
  CHAPTERS.forEach(c => bilingual(c.title, `chapter ${c.n}`));
  for (const l of LESSONS) assert.ok(CHAPTERS.some(c => c.n === l.chapter), `${l.id}: chapter ${l.chapter}`);
  const order = LESSONS.map(l => l.chapter);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});
