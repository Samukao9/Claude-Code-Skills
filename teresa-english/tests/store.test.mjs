import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, split, join } from '../app/js/core/store.js';
import { newState, record, registerText } from '../app/js/core/progress.js';

const index = { g001: { id: 'g001', title: 'am, is, are' }, g002: { id: 'g002', title: 'Questions' } };
const memoryStorage = (data = {}) => ({ data, getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, removeItem: k => { delete data[k]; } });
const answer = (s, unit, id, code = '1') => record({ ...s, pos: { unit, step: 'grammar', id } }, { unit, step: 'grammar', id: `${unit}:grammar:${id}`, code, mem: `${unit}:${id}` });
const remote = (docs = {}, { fresh = true, fail = 0 } = {}) => {
  const r = { docs, writes: [], busy: 0, overlap: false, fail, fresh,
    load: async () => ({ fresh: r.fresh, parts: { ...r.docs } }),
    save: async (name, json) => {
      if (r.busy) r.overlap = true;
      r.busy++; await new Promise(ok => setTimeout(ok, 1)); r.busy--;
      if (r.fail > 0) { r.fail--; throw Object.assign(new Error('no'), { code: 'unavailable' }); }
      r.docs[name] = json; r.writes.push(name);
    } };
  return r;
};

test('split keeps one small document per unit and join puts it back', () => {
  let s = answer(answer(newState(), 'g001', 's0'), 'g002', 's1', '0');
  s = { ...s, mine: { 'g001:pt3': 'minha frase' } };
  const parts = split(s);
  assert.deepEqual(Object.keys(parts).sort(), ['g001', 'g002', 'main']);
  assert.deepEqual(Object.keys(parts.g001.mem), ['g001:s0']);
  assert.equal(parts.g001.mine['g001:pt3'], 'minha frase');
  assert.deepEqual(join(parts), s);
});

test('what was answered survives closing the page', () => {
  const storage = memoryStorage();
  const a = createStore({ storage, now: () => 5 });
  a.update(s => answer(s, 'g001', 's0'));
  const b = createStore({ storage, now: () => 9 });
  assert.equal(b.get().pos.id, 's0');
  assert.deepEqual(b.get().units.g001.steps.grammar.done, ['g001:grammar:s0']);
  assert.equal(b.get().saved, 5);
});

test('works when the browser gives no storage, or a broken one', () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); }, removeItem() {} };
  for (const storage of [null, broken]) {
    const s = createStore({ storage });
    s.update(x => answer(x, 'g001', 's0'));
    assert.equal(s.get().clock, 1);
  }
  assert.equal(createStore({ storage: broken }).local, false);
  assert.equal(createStore({ storage: memoryStorage() }).local, true);
});

test('a damaged saved copy starts clean instead of breaking the page', () => {
  const s = createStore({ storage: memoryStorage({ 'teresa:main': '{oops' }) });
  assert.equal(s.get().clock, 0);
});

test('connecting joins the progress of two devices and loses nothing', async () => {
  const other = split({ ...answer(newState(), 'g002', 's4'), closed: ['g001'], saved: 1 });
  const r = remote(Object.fromEntries(Object.entries(other).map(([k, v]) => [k, JSON.stringify(v)])));
  const s = createStore({ storage: memoryStorage(), now: () => 2, wait: 0 });
  s.update(x => answer(x, 'g001', 's0'));
  await s.connect(r);
  await s.flush();
  assert.deepEqual(Object.keys(s.get().units).sort(), ['g001', 'g002']);
  assert.deepEqual(s.get().closed, ['g001']);
  assert.ok(r.docs.g001 && r.docs.g002);
  assert.equal(r.overlap, false);
  assert.ok(!r.writes.includes('g002'), 'unchanged documents are not written again');
});

test('nothing is written before the first real read answers', async () => {
  const r = remote({}, { fresh: false });
  const s = createStore({ storage: memoryStorage(), wait: 0 });
  s.update(x => answer(x, 'g001', 's0'));
  await s.connect(r);
  await s.flush();
  assert.deepEqual(r.writes, []);
  r.fresh = true;
  await s.sync();
  await s.flush();
  assert.ok(r.writes.includes('main'));
});

test('a failed save is kept and sent again', async () => {
  const r = remote({}, { fail: 1 });
  const s = createStore({ storage: memoryStorage(), wait: 0 });
  await s.connect(r);
  s.update(x => answer(x, 'g001', 's0'));
  await s.flush();
  assert.equal(s.status(), 'offline');
  await s.flush();
  assert.equal(s.status(), 'synced');
  assert.ok(r.docs.g001 && r.docs.main);
});

test('import accepts a full backup and also the short register', () => {
  const a = createStore({ storage: memoryStorage() });
  a.update(x => answer(x, 'g002', 's0'));
  const b = createStore({ storage: memoryStorage() });
  assert.equal(b.importText(a.exportText(), index), 'backup');
  assert.equal(b.get().units.g002.steps.grammar.done.length, 1);

  const c = createStore({ storage: memoryStorage() });
  const text = registerText({ ...a.get(), closed: ['g001'], pos: { unit: 'g002', step: 'listening', id: 'x' }, errors: [{ mine: 'I have 22', fix: "I'm 22", n: 2, tag: 't', open: true }] }, index);
  assert.equal(c.importText(text, index), 'register');
  assert.equal(c.get().pos.unit, 'g002');
  assert.equal(c.get().pos.step, 'listening');
  assert.deepEqual(c.get().closed, ['g001']);
  assert.equal(c.get().errors[0].fix, "I'm 22");
  assert.equal(c.importText('hello', index), null);
});
