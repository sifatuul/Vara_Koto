(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  const CURRENCIES = {
    BDT: { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', nameBn: 'বাংলাদেশি টাকা' },
    USD: { code: 'USD', symbol: '$', name: 'US Dollar', nameBn: 'মার্কিন ডলার' },
    INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', nameBn: 'ভারতীয় রুপি' },
    THB: { code: 'THB', symbol: '฿', name: 'Thai Baht', nameBn: 'থাই বাহত' },
    EUR: { code: 'EUR', symbol: '€', name: 'Euro', nameBn: 'ইউরো' },
    GBP: { code: 'GBP', symbol: '£', name: 'British Pound', nameBn: 'ব্রিটিশ পাউন্ড' }
  };

  const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

  function toBanglaDigits(str) {
    return String(str).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  }

  function getCurrency(code) {
    return CURRENCIES[code] || CURRENCIES.BDT;
  }

  function formatNumber(amount, options) {
    const opts = options || {};
    const n = Number.isFinite(Number(amount)) ? Number(amount) : 0;
    const abs = Math.abs(n);
    const decimals = typeof opts.decimals === 'number' ? opts.decimals : (Math.abs(abs - Math.round(abs)) < 0.005 ? 0 : 2);
    const fixed = abs.toFixed(decimals);
    const parts = fixed.split('.');
    // Format integer part with standard commas
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let formatted = parts.length > 1 && decimals > 0 ? `${parts[0]}.${parts[1]}` : parts[0];
    if (opts.banglaDigits) {
      formatted = toBanglaDigits(formatted);
    }
    return (n < -0.004 ? '-' : (opts.showPlus && n > 0.004 ? '+' : '')) + formatted;
  }

  function formatMoney(amount, currencyCode, options) {
    const opts = options || {};
    const cur = getCurrency(currencyCode);
    const n = Number.isFinite(Number(amount)) ? Number(amount) : 0;
    const sign = n < -0.004 ? '-' : (opts.showPlus && n > 0.004 ? '+' : '');
    const numStr = formatNumber(Math.abs(n), {
      decimals: opts.decimals,
      banglaDigits: opts.banglaDigits
    });
    return `${sign}${cur.symbol}${numStr}`;
  }

  const api = {
    CURRENCIES,
    toBanglaDigits,
    getCurrency,
    formatNumber,
    formatMoney
  };

  VK.currency = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
