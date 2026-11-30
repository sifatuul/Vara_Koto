'use strict';

const assert = require('assert');
const sanitize = require('../js/utils/sanitize');
const currency = require('../js/utils/currency');
const rounding = require('../js/engine/rounding');
const splitModes = require('../js/engine/splitModes');
const extras = require('../js/engine/extras');
const settle = require('../js/engine/settle');
const calculator = require('../js/engine/calculator');

let passed = 0;

function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('Running Vara Koto Pro Engine Tests...\n');

// 1. Restaurant exact sample calculation from Spec Section 6
test('Restaurant Bill (Spec Section 6): items + 10% service + 15% VAT on (sub+service) - 100 discount = 2430', () => {
  const session = {
    currency: 'BDT',
    roundingStep: 0.01,
    people: [
      { id: 'A', name: 'A', weight: 1 },
      { id: 'B', name: 'B', weight: 1 },
      { id: 'C', name: 'C', weight: 1 },
      { id: 'D', name: 'D', weight: 1 }
    ],
    expenses: [
      {
        id: 'e1',
        title: 'Dinner',
        splitMode: 'items',
        payers: [{ personId: 'B', amount: 2430, autoFull: true }],
        participants: ['A', 'B', 'C', 'D'],
        items: [
          { name: 'Burger', price: 400, assignees: ['A'] },
          { name: 'Pasta', price: 500, assignees: ['B'] },
          { name: 'Salad', price: 300, assignees: ['C'] },
          { name: 'Shared Pizza', price: 600, assignees: ['A', 'B', 'C'] },
          { name: 'Drinks', price: 200, assignees: ['D'] }
        ],
        extras: {
          servicePct: 10,
          vatPct: 15,
          vatOnService: true,
          discountType: 'flat',
          discount: 100,
          tip: 0,
          deliveryFee: 0
        }
      }
    ]
  };

  const res = calculator.calcSession(session);
  assert.strictEqual(res.grandTotal, 2430);
  assert.strictEqual(res.personStats.A.owed, 729);
  assert.strictEqual(res.personStats.B.owed, 850.5);
  assert.strictEqual(res.personStats.C.owed, 607.5);
  assert.strictEqual(res.personStats.D.owed, 243);
  assert.strictEqual(res.transfers.length, 3);
});

// 2. Travel leg participation ("Jonaid didn't return")
test('Travel per-leg participation excludes absent rider from return leg', () => {
  const session = {
    roundingStep: 0.01,
    people: [
      { id: 'S', name: 'Sifat' },
      { id: 'K', name: 'Kawsar' },
      { id: 'J', name: 'Jonaid' },
      { id: 'R', name: 'Rakib' }
    ],
    expenses: [
      { id: 'e1', title: 'Going', amount: 400, splitMode: 'equal', payers: [{ personId: 'S', amount: 400 }], participants: ['S', 'K', 'J', 'R'] },
      { id: 'e2', title: 'Return', amount: 300, splitMode: 'equal', payers: [{ personId: 'R', amount: 300 }], participants: ['S', 'K', 'R'] }
    ]
  };
  const res = calculator.calcSession(session);
  assert.strictEqual(res.personStats.J.owed, 100);
  assert.strictEqual(res.personStats.S.owed, 200);
  assert.strictEqual(res.personStats.K.owed, 200);
  assert.strictEqual(res.personStats.R.owed, 200);
});

// 3. Weighted shares (adult=1, child=0.5)
test('Weighted shares (half-fare child)', () => {
  const session = {
    roundingStep: 0.01,
    people: [
      { id: 'p1', name: 'Adult 1', weight: 1 },
      { id: 'p2', name: 'Adult 2', weight: 1 },
      { id: 'p3', name: 'Kid', weight: 0.5 }
    ],
    expenses: [
      { id: 'e1', title: 'Ticket', amount: 500, splitMode: 'shares', payers: [{ personId: 'p1', amount: 500 }], participants: ['p1', 'p2', 'p3'] }
    ]
  };
  const res = calculator.calcSession(session);
  assert.strictEqual(res.personStats.p1.owed, 200);
  assert.strictEqual(res.personStats.p2.owed, 200);
  assert.strictEqual(res.personStats.p3.owed, 100);
});

// 4. Multi-payer & payer not in participants
test('Multi-payer and payer not in participants', () => {
  const session = {
    roundingStep: 0.01,
    people: [
      { id: 'p1', name: 'Host' },
      { id: 'p2', name: 'Guest 1' },
      { id: 'p3', name: 'Guest 2' }
    ],
    expenses: [
      {
        id: 'e1',
        title: 'Snacks',
        amount: 600,
        splitMode: 'equal',
        payers: [{ personId: 'p1', amount: 400 }, { personId: 'p2', amount: 200 }],
        participants: ['p2', 'p3']
      }
    ]
  };
  const res = calculator.calcSession(session);
  assert.strictEqual(res.personStats.p1.owed, 0);
  assert.strictEqual(res.personStats.p1.net, 400);
  assert.strictEqual(res.personStats.p2.net, -100);
  assert.strictEqual(res.personStats.p3.net, -300);
  assert.strictEqual(res.transfers.length, 2);
});

// 5. Mess meal-rate (consumption pool rate)
test('Mess meal-rate consumption split', () => {
  const session = {
    roundingStep: 0.01,
    people: [
      { id: 'p1', name: 'A' },
      { id: 'p2', name: 'B' }
    ],
    expenses: [
      {
        id: 'e1',
        title: 'Monthly Bazar',
        amount: 3000,
        splitMode: 'consumption',
        usePoolRate: true,
        units: { p1: 40, p2: 20 },
        payers: [{ personId: 'p1', amount: 3000 }],
        participants: ['p1', 'p2']
      }
    ]
  };
  const res = calculator.calcSession(session);
  assert.strictEqual(res.personStats.p1.owed, 2000);
  assert.strictEqual(res.personStats.p2.owed, 1000);
});

// 6. Ride share drop-off segment distance split
test('Ride share drop-off distance segment split (A drops at 5km, B drops at 10km, fare 300)', () => {
  // First 5km (150 Tk) shared by A & B -> 75 each; last 5km (150 Tk) solely B -> B pays 225, A pays 75
  const session = {
    roundingStep: 0.01,
    people: [{ id: 'A', name: 'A' }, { id: 'B', name: 'B' }],
    expenses: [
      {
        id: 'e1',
        title: 'CNG',
        amount: 300,
        splitMode: 'distance',
        distances: { A: 5, B: 10 },
        payers: [{ personId: 'B', amount: 300 }],
        participants: ['A', 'B']
      }
    ]
  };
  const res = calculator.calcSession(session);
  assert.strictEqual(res.personStats.A.owed, 75);
  assert.strictEqual(res.personStats.B.owed, 225);
});

// 7. Rounding reconciliation (100 / 3 = 33.33, 33.33, 33.34 => sum == 100.00)
test('Rounding reconciliation guarantees sum(owed) === total with zero missing paisa', () => {
  const r = rounding.reconcileRounding({ a: 33.3333, b: 33.3333, c: 33.3333 }, 100, { step: 0.01, remainderPersonId: 'a' });
  const sum = Number((r.rounded.a + r.rounded.b + r.rounded.c).toFixed(2));
  assert.strictEqual(sum, 100);
  assert.strictEqual(r.rounded.a, 33.34);
});

// 8. Settle-to-one-person hub mode + recorded paid payment
test('Settle to one person (hub mode) and recorded payment reduction', () => {
  const res = settle.computeSettlements({ a: 300, b: -100, c: -200 }, {
    mode: 'hub',
    hubPersonId: 'a',
    payments: [{ from: 'c', to: 'a', amount: 150, status: 'paid' }]
  });
  assert.strictEqual(res.adjustedBalances.c, -50);
  assert.strictEqual(res.adjustedBalances.a, 150);
  assert.strictEqual(res.transfers.length, 2);
});

// 9. XSS sanitization & Bangla digits
test('XSS escapeHtml neutralizes script tags & Bangla digits format cleanly', () => {
  const escaped = sanitize.escapeHtml('<img src=x onerror="alert(1)">');
  assert.ok(!escaped.includes('<img'));
  assert.ok(escaped.includes('&lt;img'));
  assert.strictEqual(currency.formatMoney(1234.5, 'BDT', { banglaDigits: true }), '৳১,২৩৪.৫০');
});

console.log(`\nAll ${passed} tests passed!`);
