// What can be read in the style sheets themselves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../app/css/', import.meta.url);
const sheets = readdirSync(dir).filter(f => f.endsWith('.css')).map(f => [f, readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')]);

/** Every rule of a sheet, with the at-rules it sits in. */
function rules(css) {
  const out = [], inside = [];
  let from = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') { inside.push(css.slice(from, i).split(';').at(-1).trim()); from = i + 1; }
    else if (css[i] === '}') { out.push({ rule: inside.at(-1), body: css.slice(from, i).trim(), within: inside.slice(0, -1) }); inside.pop(); from = i + 1; }
  }
  return out;
}

test('a style for a pointer that hovers is only for a pointer that hovers: on a phone it would stay after the touch', () => {
  const loose = sheets.flatMap(([file, css]) => rules(css).filter(r => r.rule.includes(':hover') && !r.within.some(w => w === '@media (hover: hover)')).map(r => `${file}: ${r.rule}`));
  assert.deepEqual(loose, []);
});

test('what can be touched says so while the finger is on it', () => {
  const base = rules(sheets.find(([f]) => f === 'base.css')[1]);
  assert.ok(base.some(r => /-webkit-tap-highlight-color:\s*transparent/.test(r.body)), 'the grey flash of the browser is off');
  assert.ok(base.some(r => /:where\(a, button, summary\).*:active/.test(r.rule)), 'and every link, button and summary has a pressed look');
  assert.match(readFileSync(new URL('../app/js/main.js', import.meta.url), 'utf8'), /addEventListener\('touchstart', \(\) => \{\}, \{ passive: true \}\)/, 'which Safari only shows when the page listens to touches');
});

test('the state of a tag is no component of its own: a list with the same name would lay the tag out like itself', () => {
  const states = ['solid', 'weak', 'none', 'begun'];
  const alone = sheets.flatMap(([file, css]) => rules(css).flatMap(r => r.rule.split(',').map(x => x.trim().split(/[\s>+~]/)[0]).filter(first => states.some(s => first === `.${s}`)).map(first => `${file}: ${first} in ${r.rule}`)));
  assert.deepEqual(alone, []);
});
