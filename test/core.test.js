import test from 'node:test';
import assert from 'node:assert/strict';
import { review, add, broken, list, score, moon, birth, days } from '../core.js';
const P = { type: 'prediction', id: 'a', client: 'Asha', text: 'Gets a written job offer', proof: 'Offer letter', area: 'Career', from: '2027-01-01', to: '2027-03-31', sure: 70, chance: 30, made: '2027-01-01' };

test('a clear prediction passes', () => assert.deepEqual(review(P), { ok: true, blocked: false, notes: [] }));
test('vague predictions are sent back', () => {
  for (const text of ['Good changes are coming soon', 'There will be positive energy', 'Some opportunities and growth']) assert.equal(review({ ...P, text }).ok, false, text);
});
test('death, health and gambling are never recorded', () => {
  for (const text of ['A death in the family in March', 'She gets pregnant by June', 'Wins the lottery in May']) assert.equal(review({ ...P, text }).blocked, true, text);
});
test('bad windows are refused', () => { assert.equal(review({ ...P, to: '2026-01-01' }).ok, false); assert.equal(review({ ...P, to: '2029-01-01' }).ok, false); });
test('any edit to the record is detected', async () => {
  let log = await add([], P); log = await add(log, { ...P, id: 'b' }); log = await add(log, { type: 'outcome', of: 'a', result: 'no', on: '2027-04-02' });
  assert.equal(await broken(log), -1);
  assert.equal(await broken(log.map((e, i) => i === 0 ? { ...e, sure: 95 } : e)), 0);
  assert.equal(await broken(log.filter((_, i) => i !== 1)), 1);
});
test('a correction is added and the latest one counts', async () => {
  let log = await add([], P); log = await add(log, { type: 'outcome', of: 'a', result: 'no', on: 'x' }); log = await add(log, { type: 'outcome', of: 'a', result: 'yes', on: 'y' });
  assert.equal(list(log, '2027-05-01')[0].result, 'yes'); assert.equal(log.length, 3);
});
test('due, open and ahead use whole days', () => {
  const s = t => list([P], t)[0].state;
  assert.deepEqual([s('2026-12-31'), s('2027-01-01'), s('2027-03-31'), s('2027-04-01')], ['ahead', 'open', 'open', 'due']);
});
test('score rewards beating chance, not easy calls', () => {
  const hit = (sure, chance) => ({ ...P, sure, chance, result: 'yes' });
  assert.ok(score([hit(80, 20)]).skill > 0.9); assert.ok(score([hit(80, 90)]).skill < 0); assert.equal(score([]).n, 0);
});
test('Moon matches a published worked example (Meeus 47.a)', () => assert.ok(Math.abs(moon(2448724.5) - 133.162655) < 0.02));
test('birth chart gives sign, star and current period', () => { const b = birth('1998-07-14', '06:20', '2027-01-01'); assert.deepEqual([b.sign, b.star, b.now.lord], ['Aquarius', 'Purva Bhadrapada', 'Saturn']); assert.equal(birth('x', '1', '2027-01-01'), null); });
test('day counts', () => assert.equal(days('2027-02-28', '2027-03-01'), 1));
