(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function round2(n) {
    return Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100;
  }

  /**
   * Computes minimum-transaction settlement transfers using greedy matching
   * (largest debtor matched with largest creditor).
   * Optional mode: 'min' (default) or 'hub' (settle to one chosen person).
   */
  function computeSettlements(netBalances, options) {
    const opts = options || {};
    const mode = opts.mode || 'min';
    const hubPersonId = opts.hubPersonId || null;

    // Apply already-recorded paid payments to netBalances if provided
    const adjusted = {};
    Object.keys(netBalances).forEach((id) => {
      adjusted[id] = round2(netBalances[id]);
    });

    const recordedPayments = Array.isArray(opts.payments) ? opts.payments : [];
    recordedPayments.forEach((pmt) => {
      if (!pmt || pmt.status !== 'paid') return;
      const amt = round2(pmt.amount);
      if (amt <= 0) return;
      if (adjusted[pmt.from] !== undefined) adjusted[pmt.from] = round2(adjusted[pmt.from] + amt);
      if (adjusted[pmt.to] !== undefined) adjusted[pmt.to] = round2(adjusted[pmt.to] - amt);
    });

    const transfers = [];

    if (mode === 'hub' && hubPersonId && adjusted[hubPersonId] !== undefined) {
      Object.keys(adjusted).forEach((id) => {
        if (id === hubPersonId) return;
        const bal = adjusted[id];
        if (bal < -0.01) {
          transfers.push({ from: id, to: hubPersonId, amount: round2(-bal) });
        } else if (bal > 0.01) {
          transfers.push({ from: hubPersonId, to: id, amount: round2(bal) });
        }
      });
      return { transfers, adjustedBalances: adjusted };
    }

    const creditors = [];
    const debtors = [];

    Object.keys(adjusted).forEach((id) => {
      const bal = adjusted[id];
      if (bal > 0.01) creditors.push({ id, amt: bal });
      else if (bal < -0.01) debtors.push({ id, amt: -bal });
    });

    // Sort descending for greedy minimum transfers
    creditors.sort((a, b) => b.amt - a.amt);
    debtors.sort((a, b) => b.amt - a.amt);

    while (debtors.length > 0 && creditors.length > 0) {
      debtors.sort((a, b) => b.amt - a.amt);
      creditors.sort((a, b) => b.amt - a.amt);

      const debtor = debtors[0];
      const creditor = creditors[0];
      const transferAmt = round2(Math.min(debtor.amt, creditor.amt));

      if (transferAmt >= 0.01) {
        transfers.push({
          from: debtor.id,
          to: creditor.id,
          amount: transferAmt
        });
      }

      debtor.amt = round2(debtor.amt - transferAmt);
      creditor.amt = round2(creditor.amt - transferAmt);

      if (debtor.amt < 0.01) debtors.shift();
      if (creditor.amt < 0.01) creditors.shift();
    }

    return { transfers, adjustedBalances: adjusted };
  }

  const api = {
    computeSettlements
  };

  VK.settle = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
