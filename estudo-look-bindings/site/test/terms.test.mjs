import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMatcher, linkTerms } from '../src/lib/terms.js';
import { GLOSSARY } from '../src/content/glossary.js';

const G = [
  { en: 'indicator' }, { en: 'indicator value' }, { en: 'binding' }, { en: 'AFD' }, { en: 'brake' },
  { en: 'clean vs. lubricated test' }, { en: "skier's agent" }, { en: 'demo' }, { en: 'ISO 5355' }, { en: 'box' },
];
const m = makeMatcher(G);
const linked = s => linkTerms(s, m).filter(x => x.term).map(x => [x.text, x.term.en]);

test('longest term wins at the same place', () => {
  assert.deepEqual(linked('Set the indicator value now.'), [['indicator value', 'indicator value']]);
});

test('match ignores case and keeps the original text', () => {
  assert.deepEqual(linked('Binding first.'), [['Binding', 'binding']]);
});

test('plural forms link to the singular term', () => {
  assert.deepEqual(linked('Check the brakes, bindings, AFDs and boxes.'),
    [['brakes', 'brake'], ['bindings', 'binding'], ['AFDs', 'AFD'], ['boxes', 'box']]);
});

test('no match inside a longer word', () => {
  assert.deepEqual(linked('Demonstrate the AFDx unbinding.'), []);
});

test('each term is linked once per text', () => {
  assert.deepEqual(linked('binding, binding, binding'), [['binding', 'binding']]);
});

test('terms with dots, apostrophes and digits', () => {
  assert.deepEqual(linked('Do a clean vs. lubricated test with the skier’s agent on ISO 5355 soles.'), [
    ['clean vs. lubricated test', 'clean vs. lubricated test'], ['skier’s agent', "skier's agent"], ['ISO 5355', 'ISO 5355'],
  ]);
});

test('segments rebuild the original text exactly', () => {
  const s = 'The AFD and the brake; the indicator. Brakes again.';
  assert.equal(linkTerms(s, m).map(x => x.text).join(''), s);
});

test('text without terms is one plain segment', () => {
  assert.deepEqual(linkTerms('Nothing here.', m), [{ text: 'Nothing here.' }]);
});

test('the real glossary builds a working matcher', () => {
  const real = makeMatcher(GLOSSARY);
  const got = linkTerms('Check the forward pressure and the indicator window.', real).filter(x => x.term).map(x => x.term.en);
  assert.deepEqual(got, ['forward pressure', 'indicator window']);
});
