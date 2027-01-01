import test from 'node:test'; import assert from 'node:assert/strict'; import * as R from '../rag.js';
const ix = R.index([{ id: 'a', title: 'Refunds', text: 'Refunds take 7 working days.' }, { id: 'b', title: 'Delivery', text: 'Orders arrive in 3 days. Delhi is faster.' }], [['refund', 'money']]);
test('answers from the right passage and shows it', () => { const a = R.ask(ix, 'How many days for a refund?'); assert.ok(a.found); assert.equal(a.source.id, 'a'); });
test('says it does not know', () => { assert.equal(R.ask(ix, 'Who is the prime minister?').found, false); assert.equal(R.ask(ix, '???').found, false); });
test('small spelling mistakes still work', () => assert.equal(R.ask(ix, 'delivary').source?.id, 'b'));
test('a written answer needs real sources and real numbers', () => { const h = [{ title: 'Refunds', text: 'Refunds take 7 working days.' }]; assert.ok(R.checked('Refunds take 7 working days [1].', h)); assert.ok(!R.checked('Refunds take 3 days [1].', h)); assert.ok(!R.checked('Refunds take 7 days.', h)); assert.ok(!R.checked('Refunds take 7 days [2].', h)); });
test('a bad model answer is replaced by the plain one', async () => { const a = await R.write(ix, 'How many days for a refund?', async () => 'Two hours, 100% sure [1]'); assert.equal(a.by, 'search'); assert.ok(a.blocked); assert.match(a.text, /7 working days/); });
test('no question reaches the model when nothing was found', async () => { let n = 0; const a = await R.write(ix, 'Who won the cricket?', async () => { n++; return 'India [1]'; }); assert.equal(a.found, false); assert.equal(n, 0); });
