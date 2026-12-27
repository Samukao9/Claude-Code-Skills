import test from 'node:test';
import assert from 'node:assert/strict';
import { begins, acts, happened, crosses } from '../app/js/core/clause.js';

/** The words from "|" on: does somebody or something that does something begin there? */
const at = s => { const list = s.split(' '), i = list.indexOf('|'); return begins(list.filter(w => w !== '|'), i); };
const all = (want, rows) => assert.deepEqual(rows.filter(s => at(s) !== want), []);

test('a clause begins at its subject, when a verb of its own comes after', () => {
  all(true, [
    'i think that | people like it', 'i think that | the man in the shop is nice', 'she said that | everybody already left', 'i hope that | the kids sing',
    'the book that | i bought is boring', 'so cold that | the river froze', 'so that | i can understand', 'i know that | the key to the door is gone',
    'they say that | nobody won', 'glad that | you are here', 'i think that | this is a mistake', 'i think that | the boys probably like it', 'tell her that | i called',
    'she knew that | he would open it', 'the soup that | my mother makes', 'the noise that | the dog made', 'the movie that | everybody loves',
    'i think that | everybody i know likes it', 'i think that | the man who lives here is nice', 'i think that | the book you bought is boring', 'i think that | this town needs snow',
    'i think that | that is good', 'i know that | there is time', 'they say that | cats are proud', 'i think that | dogs dream', 'he said that | money can not swim', 'i think that | rafael in the shop knows', 'i think that | mrs pratt left', 'i suggest that | he go', 'it is important that | she be here', 'and | she never complains',
  ]);
  all(false, [
    'i told that | you', 'i suggest you try that | the fish', 'he told that | the dog to stay', 'he asked that | everybody to stay', 'i sold that | the car last week',
    'did i see that | the statue breathing', 'she told that | everybody i snore', 'inform that | you your flight was canceled', 'and | she her car stolen once', 'and | i people help me',
    'and | it ugly', 'i want that | you to go', 'let that | it go', 'let that | the kids go', 'i sold that | my old skis', 'i sold that | the car and he left', 'i bought that | the red boots yesterday',
    'she wants that | the kids to help', 'i want that | rafael to help', 'i saw that | rafael yesterday',
  ]);
});

test('another clause inside a stretch of words', () => {
  const cross = rows => rows.filter(s => crosses(s));
  assert.deepEqual(cross(['had packed her bags', 'has eaten the whole cake', 'gave you money', 'told it to you', 'know where it is', 'saw him at the party']), []);
  const crossing = ['was not my fault the door was open', 'got there the store had closed', 'you do not see is the one you have taken', 'was burning the guests were leaving'];
  assert.deepEqual(cross(crossing), crossing);
});

test('the words that are what somebody does, in the present or in the past', () => {
  assert.deepEqual('came left taught changed'.split(' ').filter(w => !happened(w)), []);
  assert.deepEqual('put offers lights is keys tired'.split(' ').filter(happened), []);
  assert.deepEqual('is wasn\'t can\'t won\'t will left taught changed costs looks had'.split(' ').filter(w => !acts(w)), []);
  assert.deepEqual('bring put the my tired boots hundred nice to going gone i'.split(' ').filter(acts), []);
});
