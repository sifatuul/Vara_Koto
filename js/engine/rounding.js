(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function roundToStep(value, step) {
    if (!step || step <= 0.01) {
      return Math.round((value + Number.EPSILON) * 100) / 100;
    }
    return Math.round(value / step) * step;
  }

  /**
   * Rounds a map of personId -> owed amount to the target step (0.01, 1, 5, 10)
   * and deterministically reconciles any leftover difference so sum(owed) === targetTotal.
   */
  function reconcileRounding(owedMap, targetTotal, options) {
    const opts = options || {};
    const step = Number(opts.step) || 0.01;
    const ids = Object.keys(owedMap);
    if (ids.length === 0) return { rounded: {}, remainder: 0, remainderPersonId: null };

    const target = Math.round((Number(targetTotal) + Number.EPSILON) * 100) / 100;
    const rounded = {};
    let sumRounded = 0;

    ids.forEach((id) => {
      const raw = Number(owedMap[id]) || 0;
      const r = roundToStep(raw, step);
      rounded[id] = Math.round((r + Number.EPSILON) * 100) / 100;
      sumRounded += rounded[id];
    });

    sumRounded = Math.round((sumRounded + Number.EPSILON) * 100) / 100;
    let diff = Math.round(((target - sumRounded) + Number.EPSILON) * 100) / 100;

    let remainderPersonId = null;
    if (Math.abs(diff) >= 0.005) {
      // Pick chosen person if valid, otherwise person with largest raw share (or first payer)
      if (opts.remainderPersonId && Object.prototype.hasOwnProperty.call(rounded, opts.remainderPersonId)) {
        remainderPersonId = opts.remainderPersonId;
      } else {
        remainderPersonId = ids.reduce((best, id) => {
          return (Number(owedMap[id]) || 0) > (Number(owedMap[best]) || 0) ? id : best;
        }, ids[0]);
      }

      rounded[remainderPersonId] = Math.round(((rounded[remainderPersonId] + diff) + Number.EPSILON) * 100) / 100;
    }

    return {
      rounded,
      remainder: diff,
      remainderPersonId
    };
  }

  const api = {
    roundToStep,
    reconcileRounding
  };

  VK.rounding = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
