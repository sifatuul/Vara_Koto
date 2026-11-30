(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function buildShareText(session, calc, prefs) {
    const isBn = prefs && prefs.lang === 'bn';
    const bnDigits = prefs && prefs.banglaDigits;
    const fmt = (amt, opts) => VK.currency.formatMoney(amt, session.currency, Object.assign({ banglaDigits: bnDigits }, opts || {}));
    const names = VK.sanitize.disambiguatePeople(session.people);
    const sc = VK.templates.getScenario(session.scenario);

    const lines = [];
    lines.push(`${sc.icon} ${session.title}`);
    lines.push(`${isBn ? 'তারিখ' : 'Date'}: ${session.createdAt || ''} | ${isBn ? 'মোট খরচ' : 'Total'}: ${fmt(calc.grandTotal)}`);
    lines.push('');

    lines.push(isBn ? '📊 সবার হিসাব:' : '📊 Per-Person Summary:');
    session.people.forEach((p) => {
      const st = calc.personStats[p.id];
      if (!st) return;
      const net = calc.adjustedBalances[p.id] !== undefined ? calc.adjustedBalances[p.id] : st.net;
      const status = net > 0.01
        ? (isBn ? `পাবে ${fmt(net)}` : `gets ${fmt(net)}`)
        : (net < -0.01 ? (isBn ? `দিতে হবে ${fmt(-net)}` : `owes ${fmt(-net)}`) : (isBn ? 'পরিশোধিত' : 'settled'));
      lines.push(`• ${names[p.id]}: ${isBn ? 'দিয়েছে' : 'Paid'} ${fmt(st.paid)}, ${isBn ? 'ভাগ' : 'Share'} ${fmt(st.owed)} → ${status}`);
    });

    lines.push('');
    lines.push(isBn ? '💸 লেনদেন নিষ্পত্তি:' : '💸 Settlement Instructions:');
    if (calc.transfers.length === 0) {
      lines.push(isBn ? '✅ সবার হিসাব মিলে গেছে!' : '✅ Everyone is settled up!');
    } else {
      calc.transfers.forEach((tr) => {
        const toPerson = session.people.find((p) => p.id === tr.to);
        const walletInfo = toPerson && toPerson.walletNumber
          ? ` (${toPerson.walletProvider || 'Wallet'}: ${toPerson.walletNumber})`
          : '';
        if (isBn) {
          lines.push(`• ${names[tr.from]} → ${names[tr.to]}: ${fmt(tr.amount)} দিতে হবে${walletInfo}`);
        } else {
          lines.push(`• ${names[tr.from]} → ${names[tr.to]}: ${fmt(tr.amount)}${walletInfo}`);
        }
      });
    }

    lines.push('');
    lines.push(isBn ? '— ভাড়া কত প্রো (Vara Koto Pro)' : '— Calculated with Vara Koto Pro');
    return lines.join('\n');
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch (e) {
      return false;
    }
  }

  function openWhatsApp(text) {
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  function exportCSV(session, calc) {
    const names = VK.sanitize.disambiguatePeople(session.people);
    const csvCell = (v) => `"${String(v === undefined || v === null ? '' : v).replace(/"/g, '""')}"`;
    const rows = [];

    rows.push(['Vara Koto Pro Export', session.title, session.createdAt, session.currency].map(csvCell).join(','));
    rows.push('');
    rows.push(['Person', 'Wallet', 'Paid', 'Share', 'Net Balance', 'Remaining Balance'].map(csvCell).join(','));
    session.people.forEach((p) => {
      const st = calc.personStats[p.id];
      const rem = calc.adjustedBalances[p.id];
      rows.push([
        names[p.id],
        p.walletNumber ? `${p.walletProvider || ''} ${p.walletNumber}`.trim() : '',
        st.paid.toFixed(2),
        st.owed.toFixed(2),
        st.net.toFixed(2),
        rem.toFixed(2)
      ].map(csvCell).join(','));
    });

    rows.push('');
    rows.push(['Expense Title', 'Category', 'Split Mode', 'Subtotal', 'Service', 'VAT', 'Discount', 'Tip', 'Delivery', 'Grand Total'].map(csvCell).join(','));
    calc.expenseResults.forEach((er) => {
      const b = er.breakdown;
      rows.push([
        er.title, er.category, er.splitMode,
        b.subtotal.toFixed(2), b.serviceTotal.toFixed(2), b.vatTotal.toFixed(2),
        b.discountTotal.toFixed(2), b.tipTotal.toFixed(2), b.deliveryFee.toFixed(2),
        b.grandTotal.toFixed(2)
      ].map(csvCell).join(','));
    });

    rows.push('');
    rows.push(['Settlement From', 'Settlement To', 'Amount'].map(csvCell).join(','));
    calc.transfers.forEach((tr) => {
      rows.push([names[tr.from], names[tr.to], tr.amount.toFixed(2)].map(csvCell).join(','));
    });

    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const slug = (session.title || 'vara-koto').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'invoice';
    downloadBlob(blob, `${slug}-invoice.csv`);
  }

  function exportJSON(session) {
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
    const slug = (session.title || 'vara-koto').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'session';
    downloadBlob(blob, `${slug}.varakoto.json`);
  }

  /**
   * 100% offline PNG invoice renderer using HTML5 Canvas (zero CDN dependencies).
   */
  function exportInvoicePNG(session, calc, prefs) {
    const bnDigits = prefs && prefs.banglaDigits;
    const isBn = prefs && prefs.lang === 'bn';
    const fmt = (amt, opts) => VK.currency.formatMoney(amt, session.currency, Object.assign({ banglaDigits: bnDigits }, opts || {}));
    const names = VK.sanitize.disambiguatePeople(session.people);

    const width = 820;
    const rowH = 38;
    const headerH = 110;
    const peopleSectionH = 60 + session.people.length * rowH + 20;
    const settleLines = Math.max(1, calc.transfers.length);
    const settleSectionH = 75 + settleLines * 34 + 30;
    const footerH = 44;
    const height = headerH + peopleSectionH + settleSectionH + footerH + 30;

    const canvas = document.createElement('canvas');
    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Navy Header (preserving classic Vara Koto identity)
    const grad = ctx.createLinearGradient(0, 0, width, headerH);
    grad.addColorStop(0, '#001f3f');
    grad.addColorStop(1, '#1a3a6c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, headerH);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Hind Siliguri", "Roboto", sans-serif';
    ctx.fillText(session.title || 'Vara Koto Pro Invoice', 32, 48);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px "Hind Siliguri", "Roboto", sans-serif';
    ctx.fillText(`${isBn ? 'তারিখ' : 'Date'}: ${session.createdAt || ''}   •   ${session.people.length} ${isBn ? 'জন' : 'People'}   •   ${session.expenses.length} ${isBn ? 'খরচ' : 'Expenses'}`, 32, 78);

    // Total pill on right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 12px "Hind Siliguri", "Roboto", sans-serif';
    ctx.fillText(isBn ? 'মোট খরচ' : 'TOTAL COST', width - 32, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Hind Siliguri", "Roboto", sans-serif';
    ctx.fillText(fmt(calc.grandTotal), width - 32, 76);
    ctx.textAlign = 'left';

    // Table Header
    let y = headerH + 26;
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(28, y, width - 56, 36);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 14px "Hind Siliguri", "Roboto", sans-serif';
    ctx.fillText(isBn ? 'সদস্য' : 'Person', 44, y + 23);
    ctx.textAlign = 'right';
    ctx.fillText(isBn ? 'দিয়েছে' : 'Paid', 440, y + 23);
    ctx.fillText(isBn ? 'ভাগ' : 'Share', 590, y + 23);
    ctx.fillText(isBn ? 'হিসাব' : 'Balance', width - 44, y + 23);
    ctx.textAlign = 'left';

    y += 36;
    session.people.forEach((p, idx) => {
      const st = calc.personStats[p.id];
      const bal = calc.adjustedBalances[p.id];
      if (idx % 2 === 1) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(28, y, width - 56, rowH);
      }
      // Color dot
      ctx.fillStyle = p.color || '#5b7cfa';
      ctx.beginPath();
      ctx.arc(50, y + rowH / 2, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.font = '500 15px "Hind Siliguri", "Roboto", sans-serif';
      ctx.fillText(names[p.id], 66, y + 24);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#475569';
      ctx.fillText(fmt(st.paid), 440, y + 24);
      ctx.fillText(fmt(st.owed), 590, y + 24);

      ctx.fillStyle = bal > 0.01 ? '#059669' : (bal < -0.01 ? '#dc2626' : '#64748b');
      ctx.font = 'bold 15px "Hind Siliguri", "Roboto", sans-serif';
      ctx.fillText(fmt(bal, { showPlus: true }), width - 44, y + 24);
      ctx.textAlign = 'left';

      ctx.strokeStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(28, y + rowH);
      ctx.lineTo(width - 28, y + rowH);
      ctx.stroke();
      y += rowH;
    });

    // Settlement Box
    y += 24;
    ctx.fillStyle = '#001f3f';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(28, y, width - 56, 48 + settleLines * 34 + 14, 12) : ctx.fillRect(28, y, width - 56, 48 + settleLines * 34 + 14);
    ctx.fill();

    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 13px "Hind Siliguri", "Roboto", sans-serif';
    ctx.fillText(isBn ? 'লেনদেন নিষ্পত্তি (SETTLEMENT)' : 'SETTLEMENT INSTRUCTIONS', 48, y + 28);

    let sy = y + 58;
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 16px "Hind Siliguri", "Roboto", sans-serif';
    if (calc.transfers.length === 0) {
      ctx.fillText(isBn ? 'সবার হিসাব মিলে গেছে!' : 'Everyone is settled up already!', 48, sy);
    } else {
      calc.transfers.forEach((tr) => {
        const toP = session.people.find((p) => p.id === tr.to);
        const wallet = toP && toP.walletNumber ? `  [${toP.walletProvider || 'Wallet'}: ${toP.walletNumber}]` : '';
        ctx.fillText(`•  ${names[tr.from]}  →  ${names[tr.to]}:   ${fmt(tr.amount)}${wallet}`, 48, sy);
        sy += 34;
      });
    }

    // Footer
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px "Hind Siliguri", "Roboto", sans-serif';
    ctx.fillText('Generated by Vara Koto Pro (ভাড়া কত প্রো)', 32, height - 18);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const slug = (session.title || 'vara-koto').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'invoice';
      downloadBlob(blob, `${slug}-invoice.png`);
    }, 'image/png');
  }

  const api = {
    buildShareText,
    copyToClipboard,
    openWhatsApp,
    exportCSV,
    exportJSON,
    exportInvoicePNG
  };

  VK.share = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
