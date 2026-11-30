/* Run with:  node tests/engine.test.js */
'use strict';
const assert = require('assert');
const E = require('../js/engine.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1; }
}
const sum = (o) => E.r2(Object.values(o).reduce((a, b) => a + b, 0));
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, (msg || '') + ' expected ' + b + ' got ' + a);
const P = ['a', 'b', 'c', 'd'];
const base = (o) => Object.assign({
  amount: 1000, splitMode: 'equal', participants: P.slice(), payers: [{ personId: 'a' }], multiPayer: false,
  extras: {}, adjustments: [], items: []
}, o);

console.log('Split modes');
test('equal split adds up', () => {
  const r = E.calcExpense(base({}));
  assert.ok(r.ok);
  assert.deepStrictEqual(r.owed, { a: 250, b: 250, c: 250, d: 250 });
  assert.deepStrictEqual(r.paid, { a: 1000 });
});
test('equal split of 100 among 3 keeps every paisa', () => {
  const r = E.calcExpense(base({ amount: 100, participants: ['a', 'b', 'c'] }), { unit: 0.01 });
  near(sum(r.owed), 100);
  assert.deepStrictEqual(Object.values(r.owed).sort(), [33.33, 33.33, 33.34]);
});
test('whole-taka rounding still sums to the total', () => {
  const r = E.calcExpense(base({ amount: 100, participants: ['a', 'b', 'c'] }), { unit: 1 });
  assert.strictEqual(sum(r.owed), 100);
  Object.values(r.owed).forEach((v) => assert.strictEqual(v, Math.round(v)));
});
test('shares: child pays half of an adult', () => {
  const r = E.calcExpense(base({ amount: 1000, splitMode: 'shares', participants: ['a', 'b', 'c'], shares: { a: 1, b: 1, c: 0.5 } }), { unit: 0.01 });
  near(r.owed.a, 400); near(r.owed.b, 400); near(r.owed.c, 200);
});
test('shares: units/days style numbers', () => {
  const r = E.calcExpense(base({ amount: 3000, splitMode: 'shares', participants: ['a', 'b'], shares: { a: 20, b: 10 } }));
  near(r.owed.a, 2000); near(r.owed.b, 1000);
});
test('percent split', () => {
  const r = E.calcExpense(base({ amount: 1000, splitMode: 'percent', participants: ['a', 'b', 'c'], percents: { a: 50, b: 30, c: 20 } }));
  near(r.owed.a, 500); near(r.owed.b, 300); near(r.owed.c, 200);
  assert.strictEqual(r.warnings.length, 0);
});
test('percent not 100 warns and scales', () => {
  const r = E.calcExpense(base({ amount: 1000, splitMode: 'percent', participants: ['a', 'b'], percents: { a: 30, b: 30 } }));
  assert.strictEqual(r.warnings[0].code, 'percentNot100');
  near(r.owed.a, 500); near(r.owed.b, 500);
});
test('exact split must match the amount', () => {
  const ok = E.calcExpense(base({ amount: 1000, splitMode: 'exact', participants: ['a', 'b'], exacts: { a: 700, b: 300 } }));
  assert.ok(ok.ok); near(ok.owed.a, 700);
  const bad = E.calcExpense(base({ amount: 1000, splitMode: 'exact', participants: ['a', 'b'], exacts: { a: 700, b: 200 } }));
  assert.ok(!bad.ok); assert.strictEqual(bad.errors[0].code, 'exactMismatch'); near(bad.errors[0].diff, 100);
});

console.log('Adjustments');
test('"took extra" is part of the amount and charged to that person', () => {
  const r = E.calcExpense(base({ amount: 1000, adjustments: [{ personId: 'b', kind: 'extra', amount: 100 }] }), { unit: 0.01 });
  near(sum(r.owed), 1000);
  near(r.owed.b, 225 + 100); // (1000-100)/4 + 100
  near(r.owed.a, 225);
});
test('"skipped" credits that person and others cover it', () => {
  const r = E.calcExpense(base({ amount: 1000, adjustments: [{ personId: 'd', kind: 'skip', amount: 80 }] }), { unit: 0.01 });
  near(sum(r.owed), 1000);
  near(r.owed.d, (1000 + 80) / 4 - 80);
});

console.log('Restaurant items and extras');
const dinner = () => base({
  splitMode: 'items', amount: '', payers: [{ personId: 'c' }],
  participants: ['a', 'b', 'c', 'd'],
  items: [
    { price: 400, assignees: ['a'] }, { price: 500, assignees: ['b'] }, { price: 300, assignees: ['c'] },
    { price: 600, assignees: ['a', 'b', 'c'] }, { price: 200, assignees: ['d'] }
  ],
  extras: { servicePct: 10, vatPct: 15, discountType: 'flat', discountValue: 100 }
});
test('worked example from the idea document (total 2430)', () => {
  const r = E.calcExpense(dinner(), { unit: 0.01 });
  assert.ok(r.ok);
  near(r.subtotal, 2000); near(r.service, 200); near(r.vat, 330); near(r.discount, 100); near(r.total, 2430);
  near(r.owed.a, 729); near(r.owed.b, 850.5); near(r.owed.c, 607.5); near(r.owed.d, 243);
});
test('whole-taka rounding keeps the bill total', () => {
  const r = E.calcExpense(dinner(), { unit: 1 });
  assert.strictEqual(sum(r.owed), r.total);
  assert.strictEqual(r.total, 2430);
});
test('item with nobody ticked is shared by everyone', () => {
  const r = E.calcExpense(base({ splitMode: 'items', items: [{ price: 400, assignees: [] }] }));
  assert.deepStrictEqual(r.owed, { a: 100, b: 100, c: 100, d: 100 });
});
test('percent discount', () => {
  const r = E.calcExpense(base({ amount: 1000, extras: { discountType: 'percent', discountValue: 10 } }));
  near(r.total, 900); near(sum(r.owed), 900);
});
test('tip and fee shared equally vs proportionally', () => {
  const items = [{ price: 900, assignees: ['a'] }, { price: 100, assignees: ['b'] }];
  const eq = E.calcExpense(base({ splitMode: 'items', participants: ['a', 'b'], items, extras: { fee: 100, shareMode: 'equal' } }), { unit: 0.01 });
  near(eq.owed.a, 950); near(eq.owed.b, 150);
  const pr = E.calcExpense(base({ splitMode: 'items', participants: ['a', 'b'], items, extras: { fee: 100, shareMode: 'proportional' } }), { unit: 0.01 });
  near(pr.owed.a, 990); near(pr.owed.b, 110);
});
test('discount can never push the bill below zero', () => {
  const r = E.calcExpense(base({ amount: 100, extras: { discountType: 'flat', discountValue: 500 } }));
  assert.strictEqual(r.total, 0);
});

console.log('Payers');
test('several payers must match the bill', () => {
  const r = E.calcExpense(base({ multiPayer: true, payers: [{ personId: 'a', amount: 800 }, { personId: 'b', amount: 200 }] }));
  assert.ok(r.ok); assert.deepStrictEqual(r.paid, { a: 800, b: 200 });
  const bad = E.calcExpense(base({ multiPayer: true, payers: [{ personId: 'a', amount: 800 }, { personId: 'b', amount: 100 }] }));
  assert.strictEqual(bad.errors[0].code, 'payersMismatch'); near(bad.errors[0].diff, 100);
});
test('missing payer and missing amount are errors', () => {
  assert.strictEqual(E.calcExpense(base({ payers: [] })).errors[0].code, 'noPayer');
  assert.ok(E.calcExpense(base({ amount: '' })).errors.some((e) => e.code === 'noAmount'));
  assert.ok(E.calcExpense(base({ participants: [] })).errors.some((e) => e.code === 'noParticipants'));
});
test('payer does not have to be in the split', () => {
  const r = E.calcExpense(base({ payers: [{ personId: 'z' }] }));
  assert.ok(r.ok); assert.deepStrictEqual(r.paid, { z: 1000 });
});

console.log('Session totals and settlement');
const people = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id }));
const trip = () => ({
  people, settings: { rounding: 'unit' }, expenses: [
    { id: '1', title: 'Going', category: 'transport', amount: 1200, splitMode: 'equal', participants: ['a', 'b', 'c', 'd', 'e'], payers: [{ personId: 'a' }], extras: {} },
    { id: '2', title: 'Return', category: 'transport', amount: 900, splitMode: 'equal', participants: ['a', 'b', 'd', 'e'], payers: [{ personId: 'd' }], extras: {} },
    { id: '3', title: 'Toll', category: 'transport', amount: 150, splitMode: 'equal', participants: ['a', 'b', 'c', 'd', 'e'], payers: [{ personId: 'e' }], extras: {} }
  ]
});
test('someone who skipped the return leg pays less', () => {
  const c = E.computeSession(trip());
  assert.strictEqual(c.grand, 2250);
  assert.strictEqual(c.owed.c, 240 + 30); // going 1200/5, toll 150/5, no return
  assert.strictEqual(c.owed.a, 240 + 225 + 30);
});
test('balances always add up to zero', () => {
  const c = E.computeSession(trip());
  assert.strictEqual(sum(c.net), 0);
  assert.strictEqual(sum(c.paid), c.grand);
  assert.strictEqual(sum(c.owed), c.grand);
});
function applyPays(net, pays) {
  const n = Object.assign({}, net);
  pays.forEach((p) => { n[p.from] = E.r2(n[p.from] + p.amount); n[p.to] = E.r2(n[p.to] - p.amount); });
  return n;
}
test('settlement clears every balance (fewest, greedy, hub)', () => {
  const c = E.computeSession(trip());
  [E.settle.fewest(c.net), E.settle.greedy(c.net), E.settle.hub(c.net, 'a')].forEach((pays) => {
    Object.values(applyPays(c.net, pays)).forEach((v) => near(v, 0));
  });
});
test('fewest payments beats greedy when groups cancel out', () => {
  // two independent pairs plus a trio: 5 people with balances, but only 3 payments needed
  const net = { a: 100, b: -100, c: 50, d: -50, e: 0 };
  const f = E.settle.fewest(net);
  assert.strictEqual(f.length, 2);
  // greedy would pair biggest debtor with biggest creditor, here also 2; use a harder case
  const hard = { a: 60, b: 40, c: -50, d: -50 };
  const fh = E.settle.fewest(hard), gh = E.settle.greedy(hard);
  assert.ok(fh.length <= gh.length);
  Object.values(applyPays(hard, fh)).forEach((v) => near(v, 0));
});
test('fewest finds the minimum on a tricky case', () => {
  // {+7, +3} vs {-5, -5}: needs 3 payments; {+5,-5} and {+5,-5}: needs 2. Balances: 5,-5,5,-5
  const net = { a: 5, b: -5, c: 5, d: -5 };
  assert.strictEqual(E.settle.fewest(net).length, 2);
  const net2 = { a: 7, b: 3, c: -5, d: -5 };
  assert.strictEqual(E.settle.fewest(net2).length, 3);
});
test('hub mode: everyone deals only with the collector', () => {
  const c = E.computeSession(trip());
  E.settle.hub(c.net, 'b').forEach((p) => assert.ok(p.from === 'b' || p.to === 'b'));
});
test('invalid expenses are left out of totals', () => {
  const s = trip();
  s.expenses.push({ id: '9', title: 'Broken', amount: 100, splitMode: 'equal', participants: [], payers: [{ personId: 'a' }] });
  const c = E.computeSession(s);
  assert.strictEqual(c.grand, 2250);
  assert.deepStrictEqual(c.invalid, ['9']);
});
test('exact rounding mode keeps paisa', () => {
  const s = { people: people.slice(0, 3), settings: { rounding: 'exact' }, expenses: [{ id: '1', title: 'x', amount: 100, splitMode: 'equal', participants: ['a', 'b', 'c'], payers: [{ personId: 'a' }], extras: {} }] };
  const c = E.computeSession(s);
  assert.strictEqual(sum(c.net), 0);
  assert.strictEqual(c.owed.a + c.owed.b + c.owed.c, 100);
});
test('stress: random sessions always reconcile', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 300; k++) {
    const n = 2 + Math.floor(rnd() * 6);
    const ppl = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'p' + i }));
    const ex = [];
    for (let j = 0; j < 1 + Math.floor(rnd() * 5); j++) {
      const parts = ppl.filter(() => rnd() > 0.3).map((p) => p.id);
      if (!parts.length) parts.push('p0');
      ex.push({
        id: 'e' + j, title: 't', amount: Math.round(rnd() * 5000 * 100) / 100 + 1,
        splitMode: ['equal', 'shares', 'percent'][Math.floor(rnd() * 3)],
        shares: Object.fromEntries(parts.map((p) => [p, 1 + Math.floor(rnd() * 3)])),
        percents: Object.fromEntries(parts.map((p) => [p, 100 / parts.length])),
        participants: parts, payers: [{ personId: 'p' + Math.floor(rnd() * n) }],
        extras: { servicePct: rnd() > 0.5 ? 10 : 0, vatPct: rnd() > 0.5 ? 15 : 0, discountType: 'flat', discountValue: rnd() > 0.7 ? 50 : 0, tip: rnd() > 0.8 ? 33 : 0, shareMode: rnd() > 0.5 ? 'equal' : 'proportional' }
      });
    }
    [1, 0.01].forEach((u) => {
      const c = E.computeSession({ people: ppl, settings: { rounding: u === 1 ? 'unit' : 'exact' }, expenses: ex });
      assert.ok(Math.abs(sum(c.net)) < 0.011, 'net sum ' + sum(c.net));
      const pays = E.settle.fewest(c.net);
      Object.values(applyPays(c.net, pays)).forEach((v) => assert.ok(Math.abs(v) < 0.011, 'unsettled ' + v));
      assert.ok(pays.length <= Math.max(0, n - 1));
    });
  }
});

console.log('\n' + passed + ' tests passed' + (process.exitCode ? ' (with failures)' : ''));
