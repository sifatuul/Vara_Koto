(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function getDeps() {
    const splitModes = VK.splitModes || (typeof require === 'function' ? require('./splitModes') : null);
    const extras = VK.extras || (typeof require === 'function' ? require('./extras') : null);
    const rounding = VK.rounding || (typeof require === 'function' ? require('./rounding') : null);
    const settle = VK.settle || (typeof require === 'function' ? require('./settle') : null);
    return { splitModes, extras, rounding, settle };
  }

  function round2(n) {
    return Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100;
  }

  function calcExpense(expense, peopleMap, roundingStep) {
    const { splitModes, extras, rounding } = getDeps();
    const baseRes = splitModes.computeBaseSplit(expense, peopleMap);
    const extrasRes = extras.applyExtras(baseRes.base, baseRes.subtotal, expense.extras, baseRes.explain);

    // Determine primary payer for remainder tie-breaking
    const payers = Array.isArray(expense.payers) ? expense.payers.filter((p) => p && peopleMap[p.personId]) : [];
    const primaryPayerId = payers.length > 0 ? payers[0].personId : null;

    const roundRes = rounding.reconcileRounding(
      extrasRes.owed,
      extrasRes.breakdown.grandTotal,
      {
        step: roundingStep || 0.01,
        remainderPersonId: expense.remainderPersonId || primaryPayerId
      }
    );

    // Resolve paid amounts per person
    const paid = {};
    const warnings = baseRes.warnings.slice();
    const grandTotal = extrasRes.breakdown.grandTotal;

    if (payers.length === 1 && (payers[0].autoFull || (Number(payers[0].amount) || 0) === 0 && grandTotal > 0)) {
      paid[payers[0].personId] = grandTotal;
    } else if (payers.length > 0) {
      let paidSum = 0;
      payers.forEach((p) => {
        const amt = Math.max(0, Number(p.amount) || 0);
        paid[p.personId] = round2((paid[p.personId] || 0) + amt);
        paidSum += amt;
      });
      paidSum = round2(paidSum);
      // If single payer paid the base subtotal before extras were added, sync automatically if autoSyncPayer is true
      if (payers.length === 1 && expense.autoSyncPayer !== false && Math.abs(paidSum - grandTotal) > 0.01) {
        paid[payers[0].personId] = grandTotal;
      } else if (Math.abs(paidSum - grandTotal) > 0.05 && grandTotal > 0) {
        warnings.push(`Paid total (${paidSum}) differs from expense total (${grandTotal}).`);
      }
    } else if (grandTotal > 0) {
      warnings.push('No payer assigned to this expense.');
    }

    return {
      id: expense.id,
      title: expense.title || 'Untitled Expense',
      category: expense.category || 'general',
      splitMode: expense.splitMode || 'equal',
      paid,
      owed: roundRes.rounded,
      breakdown: extrasRes.breakdown,
      explain: baseRes.explain,
      remainder: roundRes.remainder,
      remainderPersonId: roundRes.remainderPersonId,
      warnings
    };
  }

  function calcSession(session) {
    const { settle } = getDeps();
    const people = Array.isArray(session.people) ? session.people : [];
    const peopleMap = {};
    people.forEach((p) => {
      peopleMap[p.id] = p;
    });

    const roundingStep = Number(session.roundingStep) || 0.01;
    const expenses = Array.isArray(session.expenses) ? session.expenses : [];
    const expenseResults = [];
    const categoryTotals = {};

    const personStats = {};
    people.forEach((p) => {
      personStats[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        paid: 0,
        owed: 0,
        deposits: Math.max(0, Number(p.deposit) || 0),
        net: 0,
        items: []
      };
    });

    let grandTotal = 0;
    let totalDeposits = 0;
    const allWarnings = [];

    people.forEach((p) => {
      const dep = Math.max(0, Number(p.deposit) || 0);
      if (dep > 0) {
        personStats[p.id].paid = round2(personStats[p.id].paid + dep);
        totalDeposits = round2(totalDeposits + dep);
      }
    });

    expenses.forEach((exp) => {
      const res = calcExpense(exp, peopleMap, roundingStep);
      expenseResults.push(res);
      grandTotal = round2(grandTotal + res.breakdown.grandTotal);

      const cat = res.category || 'general';
      categoryTotals[cat] = round2((categoryTotals[cat] || 0) + res.breakdown.grandTotal);

      res.warnings.forEach((w) => {
        allWarnings.push(`${res.title}: ${w}`);
      });

      Object.keys(res.paid).forEach((pid) => {
        if (personStats[pid]) {
          personStats[pid].paid = round2(personStats[pid].paid + res.paid[pid]);
        }
      });

      Object.keys(res.owed).forEach((pid) => {
        if (personStats[pid]) {
          personStats[pid].owed = round2(personStats[pid].owed + res.owed[pid]);
          if (res.owed[pid] > 0 || (res.explain[pid] && res.explain[pid].length > 0)) {
            personStats[pid].items.push({
              expenseId: res.id,
              title: res.title,
              category: res.category,
              owed: res.owed[pid],
              paid: res.paid[pid] || 0,
              steps: res.explain[pid] || []
            });
          }
        }
      });
    });

    // If shared pool deposits exist, refund surplus or handle pool balance cleanly:
    // Note: deposits were added to personStats[pid].paid; if totalDeposits > grandTotal,
    // net = paid - owed naturally shows who gets refunded from the pool holder!
    const netBalances = {};
    people.forEach((p) => {
      const st = personStats[p.id];
      st.net = round2(st.paid - st.owed);
      netBalances[p.id] = st.net;
    });

    const settleRes = settle.computeSettlements(netBalances, {
      mode: session.settlementMode || 'min',
      hubPersonId: session.hubPersonId || (people[0] ? people[0].id : null),
      payments: session.payments || []
    });

    const originalSettleRes = settle.computeSettlements(netBalances, {
      mode: session.settlementMode || 'min',
      hubPersonId: session.hubPersonId || (people[0] ? people[0].id : null),
      payments: []
    });

    return {
      grandTotal,
      totalDeposits,
      poolSurplus: round2(totalDeposits - grandTotal),
      expenseResults,
      personStats,
      categoryTotals,
      netBalances,
      adjustedBalances: settleRes.adjustedBalances,
      transfers: settleRes.transfers,
      originalTransfers: originalSettleRes.transfers,
      warnings: allWarnings
    };
  }

  const api = {
    calcExpense,
    calcSession
  };

  VK.calculator = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
