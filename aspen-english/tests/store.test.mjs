import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, split, join } from '../app/js/core/store.js';
import { newState, record, registerText, addError } from '../app/js/core/progress.js';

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

test('what belongs to no unit has its own documents, so the one of the learner stays small', () => {
  const m = { s: 1, at: 1, n: 1, x: 0 };
  let s = { ...newState(), words: ['boot'], mem: { 'list:plurais:foot, feet': m, 'verb:go': m, 'aux:be.0': m, 'g001:s0': m }, mine: { 'livre:texto:4': 'A long letter.', 'w:boot': { w: 'boot' } } };
  s = addError({ ...addError(s, { unit: 'livre', mine: 'I have 22 years.', fix: 'I am 22.', why: '', tag: 'idade' }), clock: 1 }, { unit: 'guia', mine: 'foots', fix: 'feet', why: '', tag: 'plural' });
  const parts = split(s);
  assert.deepEqual(Object.keys(parts).sort(), ['aux', 'g001', 'guia', 'list', 'livre', 'main', 'verb']);
  assert.deepEqual([parts.main.mem, Object.keys(parts.main.mine)], [{}, ['w:boot']]);
  assert.deepEqual([parts.livre.errors[0].tag, Object.keys(parts.livre.mine)], ['idade', ['livre:texto:4']]);
  assert.deepEqual(join(parts), s);
});

test('what was answered survives closing the page, and one answer is saved once however many things it changes', async () => {
  const storage = memoryStorage();
  let writes = 0;
  const a = createStore({ storage: { ...storage, setItem(k, v) { writes += k === 'teresa:parts'; storage.setItem(k, v); } }, now: () => 5 });
  a.update(s => answer(s, 'g001', 's0'));
  a.update(s => ({ ...s, words: ['boot'] }));
  a.update(s => ({ ...s, words: ['boot', 'bib'] }));
  await null;
  assert.equal(writes, 1);
  const b = createStore({ storage, now: () => 9 });
  assert.equal(b.get().pos.id, 's0');
  assert.deepEqual(b.get().units.g001.steps.grammar.done, ['g001:grammar:s0']);
  assert.equal(b.get().saved, 5);
});

test('works when the browser gives no storage, or a broken one', async () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); }, removeItem() {} };
  for (const storage of [null, broken]) {
    const s = createStore({ storage });
    s.update(x => answer(x, 'g001', 's0'));
    await null;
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

test('what could not be saved goes out by itself, without waiting for another answer', async () => {
  const r = remote({}, { fail: 3 });
  const s = createStore({ storage: memoryStorage(), wait: 0, retry: 4 });
  await s.connect(r);
  s.update(x => answer(x, 'g001', 's0'));
  await s.flush();
  assert.equal(s.status(), 'offline');
  await new Promise(ok => setTimeout(ok, 120));
  assert.equal(s.status(), 'synced');
  assert.ok(r.docs.g001 && r.docs.main);
  const { length } = r.writes;
  await new Promise(ok => setTimeout(ok, 60));
  assert.equal(r.writes.length, length, 'nothing is sent again after it worked');
});

test('a database that does not answer when the app opens is asked again, less and less often', async () => {
  const r = remote(), load = r.load, asked = [];
  let down = true;
  r.load = async () => { asked.push(Date.now()); if (down) throw Object.assign(new Error('no'), { code: 'unavailable' }); return load(); };
  const s = createStore({ storage: memoryStorage(), wait: 0, retry: 15 });
  await s.connect(r);
  s.update(x => answer(x, 'g001', 's0'));
  await new Promise(ok => setTimeout(ok, 160));
  const gaps = asked.slice(1).map((t, i) => t - asked[i]);
  assert.ok(asked.length >= 3 && asked.length <= 6, `asked ${asked.length} times`);
  assert.ok(gaps.at(-1) > gaps[1], `the pauses grow: ${gaps}`);
  down = false;
  await s.sync();
  await new Promise(ok => setTimeout(ok, 20));
  assert.equal(s.status(), 'synced');
  assert.ok(r.docs.g001);
});

test('a learner who finishes the course still fits in the database, one document at a time', () => {
  const run = (letter, n) => Array.from({ length: n }, (_, i) => `${letter}${String(i + 1).padStart(3, '0')}`);
  const ids = [...run('g', 116), ...run('b', 142), ...run('k', 40), ...run('d', 32)];
  const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const s = {
    ...newState(), closed: ids, words: ids.flatMap(id => many(22, i => `expression ${id} ${i}`)),
    errors: ids.flatMap(id => many(12, i => ({ unit: id, mine: 'He go to the shop every day because he like it.', fix: 'He goes to the shop every day because he likes it.', natural: "He's at the shop every day.", why: 'Na terceira pessoa do singular, o verbo leva -s no presente. É a mesma regra nos dois verbos.', tag: `${id}:s${i}`, n: 1, fixed: 0, open: true, at: i }))),
    mem: Object.fromEntries(ids.flatMap(id => many(50, i => [`${id}:w:word ${i}`, { s: 3, at: 9000, n: 4, x: 1 }]).concat(many(12, i => [`e:${id}:s${i}`, { s: 3, at: 9000, n: 4, x: 1 }])))),
  };
  s.pend = ids.flatMap(id => many(14, i => ({ unit: id, step: 'listening', id: `${id}:listening:q${i}`, why: 'Ouça a conversa: qual é a ideia geral?', at: 9000 })));
  for (const [name, doc] of Object.entries(split(s))) {
    const bytes = Buffer.byteLength(JSON.stringify({ json: JSON.stringify(doc) }));
    assert.ok(bytes < 200_000, `${name} has ${bytes} bytes and the limit is 262144`);
  }
  const back = join(split(s));
  assert.equal(back.errors.length, s.errors.length);
  assert.deepEqual(back.pend, s.pend);
});

test('mistakes come back from the documents with the latest one first, old copies included', () => {
  const e = (tag, unit, at) => ({ unit, mine: 'a', fix: 'b', why: '', tag, n: 1, fixed: 0, open: true, at });
  const s = { ...newState(), errors: [e('third', 'g001', 3), e('second', 'g002', 2), e('first', 'g001', 1)] };
  assert.deepEqual(join(split(s)).errors.map(x => x.tag), ['third', 'second', 'first']);
  const { errors, pend, ...rest } = split(s).main;
  assert.deepEqual([errors, pend], [undefined, undefined]);
  assert.deepEqual(join({ main: { ...rest, errors: [e('old', 'g001', undefined)] }, g002: split(s).g002 }).errors.map(x => x.tag), ['second', 'old']);
});

test('opening the lesson on another device does not take the resume point from the one in use; choosing a unit does', async () => {
  const docs = Object.fromEntries(Object.entries(split({ ...answer(newState(), 'g002', 's4'), saved: 1 })).map(([k, v]) => [k, JSON.stringify(v)]));
  const s = createStore({ storage: memoryStorage(), now: () => 2, wait: 0 });
  const first = { unit: 'g001', step: 'grammar', i: 0 };
  s.update(x => ({ ...x, pos: first }), { quiet: true });
  assert.equal(s.deeds, 0);
  await s.connect(remote(docs));
  assert.equal(s.get().pos.unit, 'g002');
  s.update(x => ({ ...x, pos: first }));
  assert.equal(s.deeds, 1);
  await s.sync();
  assert.equal(s.get().pos.unit, 'g001');
});

test('without an answer from the database at first, the next activity tries again', async () => {
  const r = remote({}, { fresh: false });
  const s = createStore({ storage: memoryStorage(), wait: 0 });
  await s.connect(r);
  r.fresh = true;
  s.update(x => answer(x, 'g001', 's0'));
  await new Promise(ok => setTimeout(ok, 30));
  assert.ok(r.docs.g001 && r.docs.main);
  assert.equal(s.status(), 'synced');
});

test('one document the database refuses does not hold back the others', async () => {
  const r = remote();
  const save = r.save;
  r.save = async (name, json) => { if (name === 'main') throw Object.assign(new Error('too big'), { code: 'invalid_argument' }); await save(name, json); };
  const s = createStore({ storage: memoryStorage(), wait: 0 });
  await s.connect(r);
  s.update(x => answer(answer(x, 'g001', 's0'), 'g002', 's0'));
  await s.flush();
  assert.ok(r.docs.g001 && r.docs.g002);
  assert.equal(s.status(), 'offline');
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

test('a damaged document leaves this device working by itself, and is not written over', async () => {
  const s = createStore({ storage: memoryStorage(), wait: 1 }), r = remote({ main: '{"errors":5}' });
  s.update(x => answer(x, 'g001', 's0'));
  await s.connect(r);
  s.update(x => answer(x, 'g001', 's1'));
  await new Promise(ok => setTimeout(ok, 20));
  assert.equal(s.status(), 'offline');
  assert.deepEqual(r.writes, []);
  assert.deepEqual(Object.keys(s.get().mem), ['g001:s0', 'g001:s1']);
});

test('what the first version of the app saved still opens', () => {
  const index = { g001: { id: 'g001' }, g002: { id: 'g002' } };
  const old = createStore({ storage: memoryStorage() });
  assert.equal(old.importText(JSON.stringify({ teresa: 1, state: { closed: ['g001'], pos: { unit: 'g002', step: 'vocab', i: 1 } } }), index), 'backup');
  assert.deepEqual(old.get().closed, ['g001']);
  assert.equal(old.get().pos.unit, 'g002');
  const reg = createStore({ storage: memoryStorage() });
  assert.equal(reg.importText('REGISTRO DA TERESA\nUnidade: g002, am, is, are\nEtapa: 4 de 13, Listening\nUnidades encerradas: g001', index), 'register');
  assert.deepEqual(reg.get().pos, { unit: 'g002', step: 'listening', i: 0 });
});

test('a backup made now opens again', () => {
  const a = createStore({ storage: memoryStorage() }), b = createStore({ storage: memoryStorage() });
  a.update(s => ({ ...s, closed: ['g001'] }));
  assert.equal(JSON.parse(a.exportText()).aspen, 1);
  assert.equal(b.importText(a.exportText(), {}), 'backup');
  assert.deepEqual(b.get().closed, ['g001']);
});

test('a backup brings back everything, what the learner told about themselves included', () => {
  const a = createStore({ storage: memoryStorage(), now: () => 1 }), b = createStore({ storage: memoryStorage(), now: () => 2 });
  a.update(s => ({ ...s, learner: { name: 'Bia', about: 'cozinheira', at: 5 }, pos: { unit: 'g002', step: 'vocab', i: 1 } }));
  b.update(s => ({ ...s, prefs: { look: 'dark' } }));
  assert.equal(b.importText(a.exportText(), {}), 'backup');
  assert.deepEqual(b.get().learner, { name: 'Bia', about: 'cozinheira', at: 5 });
  assert.deepEqual(b.get().pos, { unit: 'g002', step: 'vocab', i: 1 }, 'a device that only changed its colors has no point to go back to');
});
