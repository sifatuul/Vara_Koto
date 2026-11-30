(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '`': '&#96;'
  };

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch]);
  }

  function sanitizeText(value, maxLen) {
    if (value === null || value === undefined) return '';
    let s = String(value).replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (maxLen && s.length > maxLen) {
      s = s.slice(0, maxLen);
    }
    return s;
  }

  function toNumber(value, fallback) {
    const def = typeof fallback === 'number' ? fallback : 0;
    if (value === null || value === undefined || value === '') return def;
    const cleaned = typeof value === 'string' ? value.replace(/,/g, '').trim() : value;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : def;
  }

  function toNonNegative(value, fallback) {
    const n = toNumber(value, fallback || 0);
    return n < 0 ? 0 : n;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function round2(value) {
    return Math.round((toNumber(value, 0) + Number.EPSILON) * 100) / 100;
  }

  function generateId(prefix) {
    const p = prefix || 'id';
    const rand = Math.random().toString(36).slice(2, 8);
    const ts = Date.now().toString(36).slice(-5);
    return `${p}_${ts}_${rand}`;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getInitials(name) {
    const clean = sanitizeText(name);
    if (!clean) return '?';
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function disambiguatePeople(people) {
    const counts = {};
    const seen = {};
    (people || []).forEach((p) => {
      const key = sanitizeText(p.name).toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
    });
    const labels = {};
    (people || []).forEach((p) => {
      const base = sanitizeText(p.name) || 'Unnamed';
      const key = base.toLowerCase();
      if (counts[key] > 1) {
        seen[key] = (seen[key] || 0) + 1;
        labels[p.id] = `${base} #${seen[key]}`;
      } else {
        labels[p.id] = base;
      }
    });
    return labels;
  }

  const api = {
    escapeHtml,
    sanitizeText,
    toNumber,
    toNonNegative,
    clamp,
    round2,
    generateId,
    deepClone,
    todayISO,
    getInitials,
    disambiguatePeople
  };

  VK.sanitize = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
