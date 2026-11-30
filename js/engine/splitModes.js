(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function round2(n) {
    return Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100;
  }

  function nonNeg(n) {
    const v = Number(n);
    return Number.isFinite(v) && v > 0 ? v : 0;
  }

  /**
   * Computes base shares (before extras like service charge / VAT / discount / tip)
   * for a single expense across all 8 primary split modes + per-person adjustments.
   *
   * Returns { base: { [personId]: number }, subtotal: number, warnings: string[], explain: { [personId]: string[] } }
   */
  function computeBaseSplit(expense, peopleMap) {
    const warnings = [];
    const base = {};
    const explain = {};
    const mode = expense.splitMode || 'equal';
    const participants = Array.isArray(expense.participants) ? expense.participants.filter((id) => peopleMap[id]) : [];

    const ensurePerson = (id) => {
      if (base[id] === undefined) base[id] = 0;
      if (!explain[id]) explain[id] = [];
    };

    participants.forEach(ensurePerson);

    let effectiveSubtotal = nonNeg(expense.amount);

    if (mode === 'items') {
      const items = Array.isArray(expense.items) ? expense.items : [];
      let itemTotal = 0;
      items.forEach((item) => {
        const price = nonNeg(item.price) * Math.max(1, nonNeg(item.qty || 1));
        const assignees = Array.isArray(item.assignees) ? item.assignees.filter((id) => peopleMap[id]) : [];
        if (price <= 0) return;
        if (assignees.length === 0) {
          warnings.push(`Item "${item.name || 'Unnamed'}" has no assigned people.`);
          return;
        }
        itemTotal += price;
        const share = price / assignees.length;
        assignees.forEach((id) => {
          ensurePerson(id);
          base[id] += share;
          const label = assignees.length > 1
            ? `${item.name || 'Item'} (1/${assignees.length} of ${round2(price)} = ${round2(share)})`
            : `${item.name || 'Item'} (${round2(price)})`;
          explain[id].push(label);
        });
      });
      effectiveSubtotal = round2(itemTotal);
    } else if (mode === 'consumption') {
      // Supports either units * fixed unitRate OR total amount distributed by units (e.g., Mess meal rate: totalBazar / totalMeals * myMeals)
      const unitsMap = expense.units || {};
      const unitRate = nonNeg(expense.unitRate);
      let totalUnits = 0;
      participants.forEach((id) => {
        totalUnits += nonNeg(unitsMap[id]);
      });

      if (totalUnits <= 0) {
        if (effectiveSubtotal > 0) {
          warnings.push('Total consumption units is 0; cannot distribute by consumption.');
        }
      } else if (unitRate > 0 && (!expense.usePoolRate)) {
        let computedTotal = 0;
        participants.forEach((id) => {
          const u = nonNeg(unitsMap[id]);
          const amt = u * unitRate;
          base[id] = amt;
          computedTotal += amt;
          if (u > 0) {
            explain[id].push(`${u} units × ${round2(unitRate)} = ${round2(amt)}`);
          }
        });
        effectiveSubtotal = round2(computedTotal);
      } else {
        const derivedRate = effectiveSubtotal / totalUnits;
        participants.forEach((id) => {
          const u = nonNeg(unitsMap[id]);
          const amt = u * derivedRate;
          base[id] = amt;
          if (u > 0) {
            explain[id].push(`${u} units × ${round2(derivedRate)}/unit (${round2(effectiveSubtotal)} ÷ ${round2(totalUnits)}) = ${round2(amt)}`);
          }
        });
      }
    } else if (participants.length === 0) {
      if (effectiveSubtotal > 0) {
        warnings.push('No participants selected for this expense.');
      }
    } else if (mode === 'equal') {
      const share = effectiveSubtotal / participants.length;
      participants.forEach((id) => {
        base[id] = share;
        explain[id].push(`Equal split: ${round2(effectiveSubtotal)} ÷ ${participants.length} = ${round2(share)}`);
      });
    } else if (mode === 'shares') {
      const weights = expense.weights || {};
      let totalW = 0;
      participants.forEach((id) => {
        const defaultW = peopleMap[id] && nonNeg(peopleMap[id].weight) > 0 ? nonNeg(peopleMap[id].weight) : 1;
        const w = weights[id] !== undefined ? nonNeg(weights[id]) : defaultW;
        totalW += w;
      });
      if (totalW <= 0) {
        warnings.push('Total shares/weights is 0.');
      } else {
        participants.forEach((id) => {
          const defaultW = peopleMap[id] && nonNeg(peopleMap[id].weight) > 0 ? nonNeg(peopleMap[id].weight) : 1;
          const w = weights[id] !== undefined ? nonNeg(weights[id]) : defaultW;
          const amt = effectiveSubtotal * (w / totalW);
          base[id] = amt;
          explain[id].push(`Weighted share: ${w}/${round2(totalW)} of ${round2(effectiveSubtotal)} = ${round2(amt)}`);
        });
      }
    } else if (mode === 'percent') {
      const percents = expense.percents || {};
      let sumPct = 0;
      participants.forEach((id) => {
        sumPct += nonNeg(percents[id]);
      });
      if (Math.abs(sumPct - 100) > 0.05) {
        warnings.push(`Percentages sum to ${round2(sumPct)}% (expected 100%).`);
      }
      participants.forEach((id) => {
        const pct = nonNeg(percents[id]);
        const amt = effectiveSubtotal * (pct / 100);
        base[id] = amt;
        explain[id].push(`${pct}% of ${round2(effectiveSubtotal)} = ${round2(amt)}`);
      });
    } else if (mode === 'exact') {
      const exact = expense.exact || {};
      let sumExact = 0;
      participants.forEach((id) => {
        const amt = nonNeg(exact[id]);
        base[id] = amt;
        sumExact += amt;
        explain[id].push(`Exact amount: ${round2(amt)}`);
      });
      if (Math.abs(sumExact - effectiveSubtotal) > 0.01) {
        warnings.push(`Exact amounts sum to ${round2(sumExact)} vs expense total ${round2(effectiveSubtotal)}.`);
      }
    } else if (mode === 'days') {
      const daysMap = expense.days || {};
      let totalDays = 0;
      participants.forEach((id) => {
        totalDays += nonNeg(daysMap[id]);
      });
      if (totalDays <= 0) {
        warnings.push('Total days/attendance is 0.');
      } else {
        participants.forEach((id) => {
          const d = nonNeg(daysMap[id]);
          const amt = effectiveSubtotal * (d / totalDays);
          base[id] = amt;
          explain[id].push(`${d} days of ${round2(totalDays)} total (${round2(amt)})`);
        });
      }
    } else if (mode === 'distance') {
      // Fair drop-off segment split for rides (CNG/Uber/Pathao):
      // Each segment between consecutive drop-off distances is split equally among riders still onboard.
      const distMap = expense.distances || {};
      const riders = participants
        .map((id) => ({ id, dist: nonNeg(distMap[id]) }))
        .filter((r) => r.dist > 0)
        .sort((a, b) => a.dist - b.dist);

      if (riders.length === 0) {
        warnings.push('Total ride distance is 0.');
      } else {
        const maxDist = riders[riders.length - 1].dist;
        let prevDist = 0;
        for (let i = 0; i < riders.length; i++) {
          const curDist = riders[i].dist;
          const segLen = curDist - prevDist;
          if (segLen > 0) {
            const onboard = riders.slice(i);
            const segCost = effectiveSubtotal * (segLen / maxDist);
            const perRider = segCost / onboard.length;
            onboard.forEach((r) => {
              base[r.id] += perRider;
            });
          }
          prevDist = curDist;
        }
        riders.forEach((r) => {
          explain[r.id].push(`Ride drop-off at ${r.dist} km (shared segment cost = ${round2(base[r.id])})`);
        });
      }
    }

    // Apply adjustments (+/- fixed amount per person on top of any mode)
    const adjustments = Array.isArray(expense.adjustments) ? expense.adjustments : [];
    let adjustmentNet = 0;
    adjustments.forEach((adj) => {
      if (!adj || !peopleMap[adj.personId]) return;
      const amt = Number(adj.amount) || 0;
      if (amt === 0) return;
      ensurePerson(adj.personId);
      const before = base[adj.personId];
      const after = before + amt;
      if (after < -0.001) {
        warnings.push(`Adjustment for ${peopleMap[adj.personId].name} (${amt}) exceeds base share (${round2(before)}). Clamped to 0.`);
        adjustmentNet += -before;
        base[adj.personId] = 0;
      } else {
        base[adj.personId] = after;
        adjustmentNet += amt;
      }
      const sign = amt > 0 ? '+' : '';
      explain[adj.personId].push(`Adjustment${adj.note ? ` (${adj.note})` : ''}: ${sign}${round2(amt)}`);
    });

    // Recompute subtotal from base if adjustments or items/consumption shifted it
    const baseSum = Object.values(base).reduce((s, v) => s + v, 0);
    const finalSubtotal = (mode === 'items' || (mode === 'consumption' && nonNeg(expense.unitRate) > 0 && !expense.usePoolRate))
      ? round2(baseSum)
      : round2(effectiveSubtotal + adjustmentNet);

    return {
      base,
      subtotal: finalSubtotal,
      baseSum: round2(baseSum),
      warnings,
      explain
    };
  }

  const api = {
    computeBaseSplit
  };

  VK.splitModes = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
