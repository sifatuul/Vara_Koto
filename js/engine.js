/*
 * Vara Koto engine: pure calculation, no DOM.
 * Works in the browser (window.VK.engine) and in Node (module.exports) so it can be unit tested.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.VK = root.VK || {}; root.VK.engine = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function num(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (v === undefined || v === null) return 0;
    var n = parseFloat(String(v).replace(/,/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  function r2(v) { return Math.round((v + Number.EPSILON) * 100) / 100; }

  /*
   * Round a map {id: value} to multiples of `unit` so that the rounded values add up
   * to exactly `target` (largest remainder method). No paisa ever goes missing.
   */
  function distribute(values, unit, target) {
    var ids = Object.keys(values), out = {};
    if (!ids.length) return out;
    var f = Math.round(1 / unit);
    var targetUnits = Math.round(target * f);
    var floors = {}, fr = [], sum = 0;
    ids.forEach(function (id) {
      var x = values[id] * f;
      var fl = Math.floor(x + 1e-9);
      floors[id] = fl; sum += fl;
      fr.push({ id: id, frac: x - fl });
    });
    var left = targetUnits - sum, n = fr.length, i;
    fr.sort(function (a, b) { return b.frac - a.frac; });
    for (i = 0; left > 0; i++, left--) floors[fr[i % n].id]++;
    for (i = n - 1; left < 0; i--, left++) floors[fr[((i % n) + n) % n].id]--;
    ids.forEach(function (id) { out[id] = r2(floors[id] / f); });
    return out;
  }

  /*
   * Work out one expense.
   * exp: { amount, splitMode, participants[], shares{}, percents{}, exacts{}, items[],
   *        adjustments[{personId,kind,amount}], extras{}, payers[{personId,amount}], multiPayer }
   * Returns owed / paid per person, a per-person breakdown, and errors / warnings.
   */
  function calcExpense(exp, opts) {
    var unit = (opts && opts.unit) || 1;
    var errors = [], warnings = [];
    var parts = Array.from(new Set(exp.participants || []));
    var n = parts.length;
    var mode = exp.splitMode || 'equal';
    var base = {}, subtotal = 0;
    parts.forEach(function (p) { base[p] = 0; });
    var has = function (p) { return Object.prototype.hasOwnProperty.call(base, p); };

    if (!n) errors.push({ code: 'noParticipants' });
    else if (mode === 'items') {
      (exp.items || []).forEach(function (it) {
        var price = num(it.price);
        if (!price) return;
        var who = (it.assignees || []).filter(has);
        if (!who.length) who = parts; // nobody ticked = shared by everyone
        who.forEach(function (p) { base[p] += price / who.length; });
        subtotal += price;
      });
    } else if (mode === 'exact') {
      var amt = num(exp.amount);
      if (amt > 0) {
        parts.forEach(function (p) {
          var v = num((exp.exacts || {})[p]);
          base[p] = v; subtotal += v;
        });
        if (Math.abs(amt - subtotal) > 0.01) errors.push({ code: 'exactMismatch', diff: r2(amt - subtotal) });
      }
    } else {
      subtotal = num(exp.amount);
      var adj = {}, adjSum = 0;
      (exp.adjustments || []).forEach(function (a) {
        if (!has(a.personId)) return;
        var v = Math.abs(num(a.amount));
        if (a.kind === 'skip') v = -v;
        adj[a.personId] = (adj[a.personId] || 0) + v;
        adjSum += v;
      });
      var rem = subtotal - adjSum, w = {}, W = 0;
      parts.forEach(function (p) {
        var x = 1;
        if (mode === 'shares') {
          var raw = exp.shares ? exp.shares[p] : undefined;
          x = (raw === undefined || raw === '') ? 1 : Math.max(0, num(raw));
        } else if (mode === 'percent') {
          x = Math.max(0, num((exp.percents || {})[p]));
        }
        w[p] = x; W += x;
      });
      if (W <= 0) {
        errors.push({ code: mode === 'percent' ? 'percentZero' : 'sharesZero' });
        parts.forEach(function (p) { w[p] = 1; }); W = n;
      } else if (mode === 'percent' && Math.abs(W - 100) > 0.01) {
        warnings.push({ code: 'percentNot100', sum: r2(W) });
      }
      parts.forEach(function (p) { base[p] = rem * w[p] / W + (adj[p] || 0); });
    }

    if (n && !(subtotal > 0)) errors.push({ code: 'noAmount' });

    // Extras: service charge, VAT, discount, tip, fee
    var ex = exp.extras || {};
    var service = subtotal * Math.max(0, num(ex.servicePct)) / 100;
    var vat = (subtotal + service) * Math.max(0, num(ex.vatPct)) / 100;
    var discount = ex.discountType === 'percent' ? subtotal * num(ex.discountValue) / 100 : num(ex.discountValue);
    discount = Math.min(Math.max(discount, 0), Math.max(0, subtotal + service + vat));
    var tip = Math.max(0, num(ex.tip)), fee = Math.max(0, num(ex.fee));
    var total = r2(subtotal + service + vat - discount + tip + fee);

    var even = n ? 1 / n : 0, owedRaw = {}, detail = {};
    parts.forEach(function (p) {
      var ratio = Math.abs(subtotal) > 1e-9 ? base[p] / subtotal : even;
      var flat = ex.shareMode === 'equal' ? even : ratio;
      var d = {
        base: base[p], service: service * ratio, vat: vat * ratio,
        discount: -discount * ratio, tip: tip * flat, fee: fee * flat
      };
      owedRaw[p] = d.base + d.service + d.vat + d.discount + d.tip + d.fee;
      detail[p] = d;
    });

    var totalR = r2(Math.round(total / unit - 1e-9) * unit);
    var owed = n ? distribute(owedRaw, unit, totalR) : {};
    parts.forEach(function (p) {
      var d = detail[p];
      d.rounding = owed[p] - (d.base + d.service + d.vat + d.discount + d.tip + d.fee);
      d.total = owed[p];
    });

    // Who paid
    var paid = {};
    if (!exp.multiPayer) {
      var pid = exp.payers && exp.payers[0] && exp.payers[0].personId;
      if (!pid) errors.push({ code: 'noPayer' }); else paid[pid] = totalR;
    } else {
      var sum = 0;
      (exp.payers || []).forEach(function (py) {
        var v = num(py.amount);
        if (v > 0 && py.personId) { paid[py.personId] = (paid[py.personId] || 0) + v; sum += v; }
      });
      if (sum <= 0) errors.push({ code: 'noPayer' });
      else {
        var diff = r2(totalR - sum), tol = Math.max(0.01, unit / 2) + 0.005;
        if (Math.abs(diff) > tol) errors.push({ code: 'payersMismatch', diff: diff, paid: r2(sum), total: totalR });
        else if (diff !== 0) {
          var big = Object.keys(paid).sort(function (a, b) { return paid[b] - paid[a]; })[0];
          paid[big] = r2(paid[big] + diff);
        }
      }
    }
    Object.keys(paid).forEach(function (k) { paid[k] = r2(paid[k]); });

    return {
      ok: errors.length === 0, errors: errors, warnings: warnings,
      subtotal: r2(subtotal), service: r2(service), vat: r2(vat), discount: r2(discount),
      tip: r2(tip), fee: r2(fee), total: totalR, rawTotal: total,
      owed: owed, paid: paid, detail: detail, participants: parts
    };
  }

  /* Add up every expense in a session. */
  function computeSession(s) {
    var unit = s.settings && s.settings.rounding === 'exact' ? 0.01 : 1;
    var paid = {}, owed = {}, lines = {}, cats = {}, results = {}, invalid = [], grand = 0, counted = 0;
    (s.people || []).forEach(function (p) { paid[p.id] = 0; owed[p.id] = 0; lines[p.id] = []; });
    (s.expenses || []).forEach(function (e) {
      var r = calcExpense(e, { unit: unit });
      results[e.id] = r;
      if (!r.ok) { invalid.push(e.id); return; }
      counted++; grand += r.total;
      var c = e.category || 'other';
      cats[c] = (cats[c] || 0) + r.total;
      Object.keys(r.owed).forEach(function (p) {
        if (owed[p] === undefined) return;
        owed[p] += r.owed[p];
        lines[p].push({ expenseId: e.id, title: e.title, category: e.category, owed: r.owed[p], detail: r.detail[p] });
      });
      Object.keys(r.paid).forEach(function (p) { if (paid[p] !== undefined) paid[p] += r.paid[p]; });
    });
    var net = {};
    Object.keys(paid).forEach(function (p) { paid[p] = r2(paid[p]); owed[p] = r2(owed[p]); net[p] = r2(paid[p] - owed[p]); });
    return { unit: unit, paid: paid, owed: owed, net: net, grand: r2(grand), counted: counted, invalid: invalid, results: results, lines: lines, cats: cats };
  }

  /* Settlement: greedy matching (largest debtor pays largest creditor). */
  function settleGreedy(net) {
    var cr = [], de = [], out = [], i = 0, j = 0;
    Object.keys(net).forEach(function (id) {
      var v = r2(net[id]);
      if (v > 0.004) cr.push({ id: id, amt: v });
      else if (v < -0.004) de.push({ id: id, amt: -v });
    });
    cr.sort(function (a, b) { return b.amt - a.amt; });
    de.sort(function (a, b) { return b.amt - a.amt; });
    while (i < de.length && j < cr.length) {
      var t = r2(Math.min(de[i].amt, cr[j].amt));
      if (t > 0) out.push({ from: de[i].id, to: cr[j].id, amount: t });
      de[i].amt = r2(de[i].amt - t); cr[j].amt = r2(cr[j].amt - t);
      if (de[i].amt < 0.005) i++;
      if (cr[j].amt < 0.005) j++;
    }
    return out;
  }

  /*
   * Fewest payments. Finds the largest number of sub-groups whose balances cancel out
   * (bitmask DP, up to 15 people with a balance) and settles each group separately.
   * A group of k people needs k-1 payments, so more groups = fewer payments.
   */
  function settleFewest(net) {
    var ids = Object.keys(net).filter(function (id) { return Math.abs(net[id]) > 0.004; });
    var n = ids.length;
    if (!n) return [];
    if (n > 15) return settleGreedy(net);
    var vals = ids.map(function (id) { return Math.round(net[id] * 100); });
    var size = 1 << n, sum = new Float64Array(size), dp = new Int8Array(size), choice = new Int8Array(size);
    var mask, i;
    for (mask = 1; mask < size; mask++) {
      var low = mask & -mask, idx = 31 - Math.clz32(low);
      sum[mask] = sum[mask ^ low] + vals[idx];
      var best = -1, ch = 0;
      for (i = 0; i < n; i++) {
        if (!(mask & (1 << i))) continue;
        var prev = dp[mask ^ (1 << i)];
        if (prev > best) { best = prev; ch = i; }
      }
      dp[mask] = best + (sum[mask] === 0 ? 1 : 0);
      choice[mask] = ch;
    }
    var order = [];
    mask = size - 1;
    while (mask) { var c = choice[mask]; order.push(c); mask ^= 1 << c; }
    order.reverse();
    var groups = [], cur = [], run = 0;
    order.forEach(function (k) {
      cur.push(k); run += vals[k];
      if (run === 0) { groups.push(cur); cur = []; }
    });
    if (cur.length) groups.push(cur);
    var out = [];
    groups.forEach(function (g) {
      var sub = {};
      g.forEach(function (k) { sub[ids[k]] = vals[k] / 100; });
      settleGreedy(sub).forEach(function (x) { out.push(x); });
    });
    return out;
  }

  /* Settlement through one collector: everyone pays them or is paid by them. */
  function settleHub(net, hub) {
    var out = [];
    Object.keys(net).forEach(function (id) {
      if (id === hub) return;
      var v = r2(net[id]);
      if (v < -0.004) out.push({ from: id, to: hub, amount: -v });
      else if (v > 0.004) out.push({ from: hub, to: id, amount: v });
    });
    return out;
  }

  return {
    num: num, r2: r2, distribute: distribute,
    calcExpense: calcExpense, computeSession: computeSession,
    settle: { greedy: settleGreedy, fewest: settleFewest, hub: settleHub }
  };
});
