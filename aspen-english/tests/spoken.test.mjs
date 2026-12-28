import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseUnits } from '../tools/parse.mjs';
import { parseSounds } from '../tools/pron.mjs';
import { STEPS } from '../app/js/core/plan.js';
import { buildStep, extraPractice } from '../app/js/core/steps.js';

const content = new URL('../content/', import.meta.url);
const units = ['green', 'blue', 'black', 'double'].flatMap(run => fs.readdirSync(new URL(`${run}/`, content)).sort().flatMap(f => parseUnits(fs.readFileSync(new URL(`${run}/${f}`, content), 'utf8')).units));
const env = { sounds: parseSounds(fs.readFileSync(new URL('sounds.txt', content), 'utf8')), books: {}, units: {}, review: [], errors: [], mine: {} };

/** Every string that the lessons give to the voice, and where it comes from. */
function* spoken() {
  for (const u of units) for (const { key } of STEPS) {
    const extra = key === 'grammar' ? [1, 2, 3].flatMap(round => extraPractice(u, round)) : [];
    for (const a of [...buildStep(u, key, env), ...extra]) {
      if (a.say) yield [a.id, a.say];
      if (a.text && ['say', 'shadow', 'readaloud'].includes(a.kind)) yield [a.id, a.text];
      for (const [, line] of a.ctx?.audio?.lines ?? []) yield [a.id, line];
    }
  }
}

test('the voice never gets a blank, a sign of the format or half of a choice', () => {
  const lines = [...spoken()];
  assert.ok(lines.length > 9000, `${lines.length}`);
  assert.deepEqual(lines.filter(([, s]) => typeof s !== 'string' || s !== s.trim() || !s || /[_=*{}[\]|]| {2}|\.\.\. \w+ \.\.\.|\(nothing\)|no article,/i.test(s)).slice(0, 8), []);
});
