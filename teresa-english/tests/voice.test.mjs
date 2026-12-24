import test from 'node:test';
import assert from 'node:assert/strict';
import { castVoices, pickBrowserVoices } from '../app/js/voice.js';

test('people in one conversation never share a voice, and a character keeps theirs', () => {
  const a = castVoices(['Walt', 'Lucia']);
  assert.notEqual(a.Walt, a.Lucia);
  assert.equal(castVoices(['Maya', 'Walt']).Walt, a.Walt);
  const four = castVoices(['Guest', 'Tyler', 'Clerk', 'Maya']);
  assert.equal(new Set(Object.values(four)).size, 4);
});

test('the browser voice is American first, then any English, never another language', () => {
  const v = (name, lang, local = true) => ({ name, lang, localService: local });
  const list = [v('Luciana', 'pt-BR'), v('Daniel', 'en-GB'), v('Samantha', 'en-US'), v('Google US English', 'en-US', false), v('Fred', 'en-US')];
  const picked = pickBrowserVoices(list);
  assert.ok(picked.every(x => x.lang === 'en-US'));
  assert.notEqual(picked.at(-1), undefined);
  assert.equal(picked[0].name === 'Fred', false);
  assert.deepEqual(pickBrowserVoices([v('Daniel', 'en-GB'), v('Luciana', 'pt-BR')]).map(x => x.name), ['Daniel']);
  assert.deepEqual(pickBrowserVoices([v('Luciana', 'pt-BR')]), []);
});
