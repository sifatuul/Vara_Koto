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
   * Applies Service Charge, VAT, Discount, Tip, and Delivery/Fixed Fee on top of base shares.
   * Matches Bangladesh restaurant standard (VAT on subtotal + service by default, configurable).
   */
  function applyExtras(base, subtotal, extras, explain) {
    const ex = extras || {};
    const ids = Object.keys(base);
    const baseSum = ids.reduce((s, id) => s + (Number(base[id]) || 0), 0);

    const servicePct = nonNeg(ex.servicePct);
    const vatPct = nonNeg(ex.vatPct);
    const vatOnService = ex.vatOnService !== false; // default true
    const discountType = ex.discountType || 'flat'; // 'flat' | 'percent'
    const discountValue = nonNeg(ex.discount);
    const tipValue = nonNeg(ex.tip);
    const tipMode = ex.tipMode || 'proportional'; // 'equal' | 'proportional' | 'custom'
    const customTips = ex.customTips || {};
    const deliveryFee = nonNeg(ex.deliveryFee);
    const deliveryMode = ex.deliveryMode || 'equal'; // 'equal' | 'proportional'

    const serviceTotal = round2(subtotal * (servicePct / 100));
    const vatBase = vatOnService ? (subtotal + serviceTotal) : subtotal;
    const vatTotal = round2(vatBase * (vatPct / 100));
    const discountTotal = discountType === 'percent'
      ? round2(subtotal * (discountValue / 100))
      : round2(discountValue);

    let tipTotal = tipValue;
    if (tipMode === 'custom') {
      tipTotal = round2(ids.reduce((s, id) => s + nonNeg(customTips[id]), 0));
    }

    const grandTotal = round2(Math.max(0, subtotal + serviceTotal + vatTotal - discountTotal + tipTotal + deliveryFee));

    const owed = {};
    const activeIds = ids.filter((id) => (Number(base[id]) || 0) > 0);
    const equalCount = activeIds.length > 0 ? activeIds.length : ids.length;

    ids.forEach((id) => {
      const b = Number(base[id]) || 0;
      const ratio = baseSum > 0 ? (b / baseSum) : (ids.length > 0 ? 1 / ids.length : 0);
      const isActive = activeIds.length > 0 ? b > 0 : true;

      const pService = serviceTotal * ratio;
      const pVat = vatTotal * ratio;
      const pDiscount = discountTotal * ratio;

      let pTip = 0;
      if (tipTotal > 0) {
        if (tipMode === 'custom') {
          pTip = nonNeg(customTips[id]);
        } else if (tipMode === 'equal') {
          pTip = isActive && equalCount > 0 ? (tipTotal / equalCount) : 0;
        } else {
          pTip = tipTotal * ratio;
        }
      }

      let pDelivery = 0;
      if (deliveryFee > 0) {
        if (deliveryMode === 'equal') {
          pDelivery = isActive && equalCount > 0 ? (deliveryFee / equalCount) : 0;
        } else {
          pDelivery = deliveryFee * ratio;
        }
      }

      const totalForPerson = Math.max(0, b + pService + pVat - pDiscount + pTip + pDelivery);
      owed[id] = totalForPerson;

      if (explain && explain[id]) {
        if (serviceTotal > 0) explain[id].push(`Service (${servicePct}%): +${round2(pService)}`);
        if (vatTotal > 0) explain[id].push(`VAT (${vatPct}%): +${round2(pVat)}`);
        if (discountTotal > 0) explain[id].push(`Discount: -${round2(pDiscount)}`);
        if (pTip > 0) explain[id].push(`Tip: +${round2(pTip)}`);
        if (pDelivery > 0) explain[id].push(`Delivery/Fee: +${round2(pDelivery)}`);
      }
    });

    return {
      owed,
      breakdown: {
        subtotal: round2(subtotal),
        serviceTotal,
        vatTotal,
        discountTotal,
        tipTotal: round2(tipTotal),
        deliveryFee: round2(deliveryFee),
        grandTotal
      }
    };
  }

  const api = {
    applyExtras
  };

  VK.extras = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
