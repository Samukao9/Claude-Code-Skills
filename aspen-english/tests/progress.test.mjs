import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, record, amend, amended, mastery, unitReport, addError, settleError, registerText, parseRegister, mergeStates, pending, dropPending, write, skillReport, passOf } from '../app/js/core/progress.js';

const INDEX = { g001: { id: 'g001', n: 1, title: 'am, is, are', book: 'Essential, unidade 1, PDF p. 9 e 10' }, g002: { id: 'g002', n: 2, title: 'Questions with be' } };
const answer = (s, id, code, extra = {}) => record(s, { unit: 'g001', step: 'grammar', id, code, ...extra });

test('needs at least three answers before judging a step', () => {
  assert.equal(mastery(['1', '1']), 'none');
  assert.equal(mastery(['1', '1', '1']), 'solid');
  assert.equal(mastery(['0', '0', '2']), 'weak');
  assert.equal(mastery([]), 'none');
});

test('recent answers weigh more than an old stumble', () => {
  assert.equal(mastery([...'000', ...'1111111111']), 'solid');
  assert.equal(mastery([...'1111111111', ...'00000']), 'weak');
});

test('an answer that was refused and turned out to be right gives its mark back', () => {
  const s = ['1', '0', '2', '0', '1'].reduce((s, c, i) => answer(s, `g001:q${i}`, c), newState());
  const fixed = amend(s, { unit: 'g001', step: 'grammar', id: 'g001:q3', answer: 'She sat by me.', code: 's' });
  assert.equal(fixed.units.g001.steps.grammar.ev, '102s1');
  assert.deepEqual(fixed.units.g001.steps.grammar.done, s.units.g001.steps.grammar.done);
  assert.equal(fixed.clock, s.clock);
  assert.equal(amended(fixed, 'g001:q3', 'She sat by me.'), 's');
  assert.equal(amended(fixed, 'g001:q3', 'She sat in my side.'), undefined, 'the test was taken again, with another answer');
  assert.equal(amended(fixed, 'g001:q1', 'x'), undefined);
  const gone = amend(answer(newState(), 'g001:q0', '1'), { unit: 'g001', step: 'grammar', id: 'g001:q0', answer: ['is', 'am'], code: '1' });
  assert.equal(gone.units.g001.steps.grammar.ev, '1', 'with no miss left to give back, the marks stay');
  assert.equal(amended(gone, 'g001:q0', ['is', 'am']), '1');
});

test('recording an answer moves the clock, stores the evidence and feeds the review', () => {
  const s = answer(newState(), 'g001:t0.0', '1', { mem: 'g001:t0.0' });
  assert.equal(s.clock, 1);
  assert.deepEqual(s.units.g001.steps.grammar, { done: ['g001:t0.0'], ev: '1' });
  assert.equal(s.mem['g001:t0.0'].s, 1);
});

test('skipping an activity leaves a pending item and no evidence', () => {
  const s = answer(newState(), 'g001:say1', 'k', { why: 'sem microfone' });
  assert.equal(s.clock, 0);
  assert.equal(s.units.g001.steps.grammar.ev, '');
  assert.deepEqual(s.pend, [{ unit: 'g001', step: 'grammar', id: 'g001:say1', why: 'sem microfone', at: 0 }]);
  assert.deepEqual(answer(s, 'g001:say1', '1').pend, []);
});

test('the report says what is solid, what needs work and what was never assessed', () => {
  let s = newState();
  for (const id of ['a', 'b', 'c']) s = answer(s, id, '1');
  for (const id of ['d', 'e', 'f']) s = record(s, { unit: 'g001', step: 'vocab', id, code: '0' });
  const r = Object.fromEntries(unitReport(s, 'g001').map(x => [x.step, x.status]));
  assert.equal(r.grammar, 'solid');
  assert.equal(r.vocab, 'weak');
  assert.equal(r.speaking, 'none');
  assert.equal(Object.keys(r).length, 13);
});

test('the same mistake is counted, not repeated', () => {
  let s = newState();
  const e = { unit: 'g001', mine: 'I have 22 years', fix: "I'm 22", why: 'Idade usa be.', tag: 'age-be' };
  s = addError(addError(s, e), { ...e, mine: 'She have 30 years', fix: "She's 30" });
  assert.equal(s.errors.length, 1);
  assert.equal(s.errors[0].n, 2);
  assert.equal(s.errors[0].mine, 'She have 30 years');
});

test('a mistake leaves the list after being fixed twice in review', () => {
  let s = addError(newState(), { unit: 'g001', mine: 'a', fix: 'b', why: 'c', tag: 'x' });
  s = settleError(s, 'x', true);
  assert.equal(s.errors[0].open, true);
  s = settleError(s, 'x', true);
  assert.equal(s.errors[0].open, false);
});

test('the register carries everything needed to resume, and reads back', () => {
  let s = newState();
  for (const id of ['a', 'b', 'c']) s = answer(s, id, '1');
  s = addError(s, { unit: 'g001', mine: 'I have 22 years', fix: "I'm 22", why: 'x', tag: 'age-be' });
  s = { ...s, pos: { unit: 'g001', step: 'book', i: 1 }, closed: ['g000'], words: ['boot', 'helmet'] };
  const text = registerText(s, INDEX, { next: 'PDF Exercises, exercício 1.2, itens 5 a 8' });
  for (const part of ['am, is, are', 'PDF p. 9 e 10', '3 de 13', 'exercício 1.2', 'I have 22 years', "I'm 22", 'boot, helmet', 'g000']) assert.ok(text.includes(part), part);
  const back = parseRegister(text, INDEX);
  assert.deepEqual(back.pos, { unit: 'g001', step: 'book', i: 0 });
  assert.deepEqual(back.closed, ['g000']);
  assert.deepEqual(back.errors.map(e => [e.mine, e.fix]), [['I have 22 years', "I'm 22"]]);
  assert.equal(parseRegister('qualquer outra coisa', INDEX), null);
});

test('a mistake that ran over two lines takes one line of the register, and is read back whole', () => {
  const s = { ...addError(newState(), { unit: 'g001', mine: 'Hi Ana,\n\nI have 22 years', fix: "Hi Ana,\nI'm 22", why: 'x', tag: 'age-be' }), pos: { unit: 'g001', step: 'grammar', i: 0 } };
  assert.deepEqual(parseRegister(registerText(s, INDEX), INDEX).errors, [{ mine: 'Hi Ana, I have 22 years', fix: "Hi Ana, I'm 22", n: 1 }]);
});

test('hundreds of closed units still fit in a short register, and come back one by one', () => {
  const ids = Array.from({ length: 116 }, (_, i) => `g${String(i + 1).padStart(3, '0')}`);
  const index = Object.fromEntries([...ids, 'b001', 'b002', 'b007'].map(id => [id, { id, title: 'x' }]));
  const closed = [...ids, 'b001', 'b002', 'b007'];
  const text = registerText({ ...newState(), closed: [...closed].reverse(), pos: { unit: 'b007', step: 'grammar', i: 0 } }, index);
  assert.match(text, /^Unidades encerradas: g001 a g116, b001, b002, b007$/m);
  assert.deepEqual(parseRegister(text, index).closed, closed);
});

test('two devices merge without losing progress', () => {
  const base = answer(newState(), 'a', '1');
  const phone = answer(base, 'b', '1', { mem: 'm1' });
  const laptop = record(answer(base, 'c', '0', { mem: 'm2' }), { unit: 'g002', step: 'grammar', id: 'z', code: '1' });
  const m = mergeStates(phone, laptop);
  assert.deepEqual(m.units.g001.steps.grammar.done.sort(), ['a', 'b', 'c']);
  assert.ok(m.units.g002 && m.mem.m1 && m.mem.m2);
  assert.equal(m.clock, 3);
});

test('a pending item solved on one device does not come back from the other', () => {
  const laptop = { ...answer(newState(), 'say1', 'k', { why: 'sem microfone' }), saved: 1 };
  const phone = { ...answer(laptop, 'say1', '1'), saved: 2 };
  assert.deepEqual(mergeStates(laptop, phone).pend, []);
  assert.deepEqual(mergeStates(phone, laptop).pend, []);
  const fresh = { ...answer(newState(), 'other', '1'), saved: 3 };
  assert.equal(mergeStates(laptop, fresh).pend.length, 1);
});

test('reading an explanation marks it as seen without counting as evidence or as an answered activity', () => {
  const s = record(newState(), { unit: 'g001', step: 'grammar', id: 'g001:grammar:usuk', code: '-' });
  assert.deepEqual(s.units.g001.steps.grammar, { done: ['g001:grammar:usuk'], ev: '' });
  assert.equal(s.clock, 0);
  assert.deepEqual(s.pend, []);
});

test('extra practice counts as evidence but does not fill the list of lesson activities', () => {
  const s = record(newState(), { unit: 'g001', step: 'grammar', id: null, code: '1', mem: 'g001:s1' });
  assert.deepEqual(s.units.g001.steps.grammar, { done: [], ev: '1' });
  assert.equal(s.mem['g001:s1'].n, 1);
});

test('the same device synced twice keeps one copy of each pending item, and both sets of preferences', () => {
  const s = record(newState(), { unit: 'g001', step: 'book', id: 'g001:book:ess:1.1:1', code: 'k', why: 'Exercício 1.1' });
  assert.equal(mergeStates({ ...s, saved: 2 }, { ...s, saved: 1 }).pend.length, 1);
  assert.deepEqual(mergeStates({ ...s, saved: 2, prefs: { rate: 0.85 } }, { ...s, saved: 1, prefs: { book: 'bas', rate: 1 } }).prefs, { book: 'bas', rate: 0.85 });
});

test('a device where no lesson was opened yet does not take away the resume point of the other', () => {
  const laptop = { ...answer(newState(), 'a', '1'), pos: { unit: 'g007', step: 'vocab', i: 2 }, saved: 1 }, fresh = { ...newState(), prefs: { look: 'dark' }, saved: 2 };
  for (const joined of [mergeStates(laptop, fresh), mergeStates(fresh, laptop)]) {
    assert.deepEqual(joined.pos, laptop.pos);
    assert.deepEqual(joined.prefs, { look: 'dark' });
  }
});

test('what the learner told about themselves goes to every device, and the version saved last counts', () => {
  const having = (learner, saved) => ({ ...newState(), learner, saved });
  const both = (a, b) => [mergeStates(a, b), mergeStates(b, a)].map(x => x.learner);
  assert.deepEqual(both(having({ about: 'antes', at: 1 }, 9), having({ about: 'depois', at: 2 }, 5)).map(x => x.about), ['depois', 'depois']);
  assert.deepEqual(both(having({ about: 'antes', at: 1 }, 1), having({ about: '', at: 2 }, 5)).map(x => x.about), ['', ''], 'erasing it is a version too');
  assert.deepEqual(both(having({ about: 'sem data' }, 1), having(null, 5)).map(x => x.about), ['sem data', 'sem data'], 'the first versions of the app kept no time');
  assert.deepEqual(both(having(null, 1), having(null, 2)), [null, null]);
});

test('after joining two devices the latest mistakes still come first', () => {
  const e = tag => ({ unit: 'g001', mine: 'a', fix: 'b', why: '', tag });
  const base = { ...answer(newState(), 'a', '1'), saved: 1 };
  const one = { ...addError(base, e('one')), saved: 2 };
  const two = { ...addError(answer(base, 'b', '1'), e('two')), saved: 1 };
  assert.deepEqual(mergeStates(one, two).errors.map(x => x.tag), ['two', 'one']);
  assert.deepEqual(mergeStates(two, one).errors.map(x => x.tag), ['two', 'one']);
});

test('a register with a step that does not exist still opens the unit', () => {
  const text = registerText({ ...newState(), pos: { unit: 'g001', step: 'book', i: 0 } }, INDEX).replace('3 de 13', '31 de 13');
  assert.equal(parseRegister(text, INDEX).pos.step, 'grammar');
});

test('what the learner takes away stays away, whichever device sees it next', () => {
  const both = { ...write(answer(newState(), 'say1', 'k', { why: 'sem microfone' }), 'w:boot', { w: 'boot' }), saved: 1 };
  assert.equal(pending(both).length, 1);
  const phone = { ...write(dropPending(both, 'say1'), 'w:boot', ''), saved: 2 };
  assert.deepEqual(pending(phone), []);
  for (const joined of [mergeStates(both, phone), mergeStates(phone, both)]) {
    assert.deepEqual(pending(joined), []);
    assert.equal(joined.mine['w:boot'], null);
  }
  const again = answer(phone, 'say1', 'k', { why: 'sem microfone' });
  assert.equal(pending(again).length, 1, 'skipping it once more brings it back');
});

test('skills add up the same step of every unit', () => {
  let s = newState();
  for (const [unit, step, code] of [['g001', 'listening', '1'], ['g001', 'listening', '1'], ['g002', 'listening', '0'], ['g002', 'listening', '2'], ['g001', 'writing', 's']]) s = record(s, { unit, step, id: null, code });
  const of = k => skillReport(s).find(x => x.step === k);
  assert.deepEqual(of('listening'), { step: 'listening', n: 4, share: 0.65 });
  assert.deepEqual(of('writing'), { step: 'writing', n: 1, share: 0.8 });
  assert.deepEqual(of('final'), { step: 'final', n: 0, share: 0 });
});

test('the pass has one stamp for each stretch, and it is full when all its units are closed', () => {
  const s = { ...newState(), closed: ['g001', 'g002', 'b001'] };
  assert.deepEqual(passOf(s, [{ key: 'green-01', run: 'green', units: ['g001', 'g002'] }, { key: 'blue-01', run: 'blue', units: ['b001', 'b002'] }]).map(x => [x.key, x.done, x.full]), [['green-01', 2, true], ['blue-01', 1, false]]);
});
