// Calculation drills: a random skier, the indicator value from the chart, and 3 likely mistakes.
import { computeSetting } from './release.js';

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (rand, min, max) => min + Math.floor(rand() * (max - min + 1));
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function skier(rand) {
  const kind = rand();
  const kid = kind < 0.25;
  const senior = !kid && kind < 0.4;
  const lb = kid ? int(rand, 40, 100) : int(rand, 100, 250);
  const inches = clamp(Math.round(40 + lb * 0.17) + int(rand, -3, 3), 44, 79);
  const age = kid ? int(rand, 6, 12) : senior ? int(rand, 50, 75) : int(rand, 13, 49);
  const bsl = lb < 100 ? int(rand, 220, 290) : int(rand, 280, 350);
  const pref = ['I', 'II', 'III'][Math.floor(rand() * 3)];
  return { lb, inches, age, pref, bsl };
}

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeDrill(rand = Math.random) {
  const calc = skier(rand);
  const result = computeSetting(calc);
  const answer = result.indicator.value;
  const value = c => {
    const r = computeSetting(c);
    return r.ok ? r.indicator.value : null;
  };
  const mistakes = [
    value({ ...calc, pref: 'I' }),
    value({ ...calc, age: 30 }),
    value({ ...calc, bsl: calc.bsl + 21 }),
    value({ ...calc, bsl: calc.bsl - 21 }),
    value({ ...calc, inches: undefined }),
    answer + 0.5, answer - 0.5, answer + 1, answer - 0.25, answer + 0.25, answer + 1.5,
  ];
  const wrong = [];
  for (const v of mistakes) {
    if (v != null && v > 0 && v !== answer && !wrong.includes(v) && wrong.length < 3) wrong.push(v);
  }
  return { calc, result, answer, options: shuffle([answer, ...wrong], rand) };
}
