import test from 'node:test';
import assert from 'node:assert/strict';
import { keepFile, keptFile, keptKeys, dropFile, PART } from '../app/js/shelf.js';

/**
 * Enough of IndexedDB to keep things. `refuse(value)` plays a browser that does not take some of them: Safari, in a private window,
 * stores bytes but not files. `sync` makes it throw at once instead of failing the request.
 */
function database({ refuse = () => null, sync = false } = {}) {
  const kept = new Map(), later = fn => setTimeout(fn, 0);
  const store = tx => {
    const ask = work => { const req = {}; tx.waiting++; later(() => { try { req.result = work(); req.onsuccess?.(); } catch (e) { req.error = e; tx.error = e; tx.failed = true; } tx.waiting--; }); return req; };
    return {
      put(v, k) { const no = refuse(v, k); if (no && sync) throw no; return ask(() => { if (no) throw no; tx.changes.push(() => kept.set(k, v)); }); },
      get: k => ask(() => kept.get(k)), getAllKeys: () => ask(() => [...kept.keys()].sort()), delete: k => ask(() => { tx.changes.push(() => kept.delete(k)); }),
    };
  };
  globalThis.indexedDB = { open() {
    const req = { result: { close() {}, createObjectStore() {}, transaction() {
      // It ends when nothing is asked any more, however long that takes.
      const tx = { changes: [], waiting: 0, objectStore: () => store(tx) }, end = () => { if (tx.failed) tx.onabort?.(); else if (tx.waiting) later(end); else { tx.changes.forEach(c => c()); tx.oncomplete?.(); } };
      later(end);
      return tx;
    } } };
    later(() => req.onsuccess());
    return req;
  } };
  return kept;
}
const bytes = n => Uint8Array.from({ length: n }, (_, i) => (i * 7 + (i >> 8)) % 251);
const file = n => new File([bytes(n)], 'book.pdf', { type: 'application/pdf' });
const read = async (kept, from, to) => new Uint8Array(await kept.slice(from, to).arrayBuffer());
const noFiles = v => (v instanceof Blob ? new Error('Error preparing Blob/File data to be stored in object store') : null);

test('a browser that takes files keeps the file as it is', async () => {
  const kept = database();
  assert.equal(await keepFile('ess', file(100)), true);
  assert.deepEqual([...kept.keys()], ['ess']);
  const back = await keptFile('ess');
  assert.equal(back.size, 100);
  assert.deepEqual(await read(back, 10, 20), bytes(100).slice(10, 20));
});

for (const sync of [false, true]) test(`a browser that refuses files keeps their bytes, in parts that a phone can hold${sync ? ', even when it refuses at once' : ''}`, async () => {
  const kept = database({ refuse: noFiles, sync }), n = PART * 2 + 1234;
  assert.equal(await keepFile('bas', file(n)), true);
  assert.ok([...kept.values()].every(v => !(v instanceof Blob) && (v.byteLength ?? 0) <= PART));
  assert.deepEqual(await keptKeys(), ['bas'], 'the parts are not books');
  const back = await keptFile('bas'), all = bytes(n);
  assert.equal(back.size, n);
  for (const [from, to] of [[0, 50], [PART - 10, PART + 10], [PART, PART * 2], [PART * 2 + 1200, n], [0, n]]) assert.deepEqual(await read(back, from, to), all.slice(from, to), `${from} to ${to}`);
  assert.equal((await read(back, n - 5, n + 90)).length, 5, 'nothing after the end');
});

test('a browser that keeps nothing says so, and no half of a book stays behind', async () => {
  const full = database({ refuse: (v, k) => noFiles(v) ?? (/1$/.test(String(k)) ? new Error('QuotaExceededError') : null) });
  assert.equal(await keepFile('int', file(PART + 10)), false);
  assert.deepEqual([...full.keys()], []);
  globalThis.indexedDB = undefined;
  assert.equal(await keepFile('int', file(10)), false);
  assert.deepEqual(await keptKeys(), []);
  assert.equal(await keptFile('int'), null);
});

test('taking a book off this device takes all of its parts, and leaves the others', async () => {
  const kept = database({ refuse: noFiles });
  await keepFile('ess', file(PART + 5));
  await keepFile('azar', file(20));
  await dropFile('ess');
  assert.deepEqual(await keptKeys(), ['azar']);
  assert.ok([...kept.keys()].every(k => k.startsWith('azar')));
});

test('the same book opened again takes the place of the first one, whole', async () => {
  let refuse = noFiles;
  const kept = database({ refuse: v => refuse(v) });
  await keepFile('ess', file(PART * 2));
  refuse = () => null;
  await keepFile('ess', file(30));
  assert.deepEqual([...kept.keys()], ['ess']);
  assert.equal((await keptFile('ess')).size, 30);
});
