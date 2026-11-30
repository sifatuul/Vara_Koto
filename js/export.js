/* Sharing: plain text (WhatsApp), CSV, PNG receipt (drawn on a canvas, works offline). */
(function () {
  'use strict';
  var VK = window.VK = window.VK || {};
  var I = VK.i18n, t = I.t, ui = VK.ui;

  function nameOf(s, id) {
    var p = s.people.filter(function (x) { return x.id === id; })[0];
    return p ? p.name : '?';
  }
  function money(s, n) { return I.fmtMoney(n, s.currency); }

  function stateText(s, net) {
    if (net > 0.004) return t('tx.gets', { amt: money(s, net) });
    if (net < -0.004) return t('tx.owes', { amt: money(s, -net) });
    return t('tx.even');
  }

  function text(s, calc, pays) {
    var sc = VK.scenarios.get(s.scenario);
    var lines = [];
    lines.push(sc.icon + ' ' + s.title);
    lines.push(t('tx.total', { amt: money(s, calc.grand), people: I.fmtNum(s.people.length) }));
    lines.push('');
    lines.push(t('tx.each'));
    s.people.forEach(function (p) {
      lines.push('• ' + t('tx.line', {
        name: p.name, paid: money(s, calc.paid[p.id]), share: money(s, calc.owed[p.id]), state: stateText(s, calc.net[p.id])
      }));
    });
    lines.push('');
    lines.push(t('tx.heading'));
    if (!pays.length) lines.push(t('st.none'));
    pays.forEach(function (x) {
      lines.push('→ ' + t('tx.pays', { from: nameOf(s, x.from), to: nameOf(s, x.to), amt: money(s, x.amount) }));
    });
    lines.push('');
    lines.push(t('tx.made'));
    return lines.join('\n');
  }

  function csvCell(v) {
    v = String(v === undefined || v === null ? '' : v);
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function csv(s, calc) {
    var rows = [[t('csv.expense'), t('csv.category'), t('csv.total'), t('csv.person'), t('csv.owes'), t('csv.paid')]];
    s.expenses.forEach(function (e) {
      var r = calc.results[e.id];
      if (!r || !r.ok) return;
      s.people.forEach(function (p) {
        var owed = r.owed[p.id] || 0, paid = r.paid[p.id] || 0;
        if (!owed && !paid) return;
        rows.push([e.title, t('cat.' + (e.category || 'other')), r.total, p.name, owed, paid]);
      });
    });
    rows.push([]);
    rows.push([t('csv.person'), t('csv.paid'), t('csv.owes'), t('csv.balance')]);
    s.people.forEach(function (p) { rows.push([p.name, calc.paid[p.id], calc.owed[p.id], calc.net[p.id]]); });
    return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }

  function copyText(str) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(str).then(function () { return true; }, function () { return fallbackCopy(str); });
    }
    return Promise.resolve(fallbackCopy(str));
  }
  function fallbackCopy(str) {
    var ta = ui.h('textarea', { 'aria-hidden': 'true', style: 'position:fixed;left:-999px;top:0;opacity:0' });
    ta.value = str; document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function whatsapp(str) {
    window.open('https://wa.me/?text=' + encodeURIComponent(str), '_blank', 'noopener');
  }

  /* Draw the receipt as a PNG. Always light colours so it reads well in any chat. */
  function image(s, calc, pays) {
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return fontsReady.then(function () {
      var W = 760, pad = 40, rowH = 46;
      var people = s.people, nPay = Math.max(pays.length, 1);
      var H = 24 + 150 + 56 + people.length * rowH + 40 + 56 + nPay * 44 + 88;
      var scale = 2, cv = document.createElement('canvas');
      cv.width = W * scale; cv.height = H * scale;
      var c = cv.getContext('2d'); c.scale(scale, scale);
      var FONT = '"Hind Siliguri","Noto Sans Bengali","Segoe UI",system-ui,sans-serif';
      var DISPLAY = '"Bricolage Grotesque","Hind Siliguri","Segoe UI",system-ui,sans-serif';
      var ink = '#13211B', muted = '#56655D', brand = '#0B6A4D', gold = '#F4B400', get = '#0B7A52', owe = '#B42318', line = '#CBD5CC';

      c.fillStyle = '#EDF1EC'; c.fillRect(0, 0, W, H);
      var x0 = 20, y0 = 24, pw = W - 40, ph = H - 48;
      c.fillStyle = '#FAFBF8'; c.fillRect(x0, y0, pw, ph);
      c.fillStyle = brand; c.fillRect(x0, y0, pw, 150);

      c.textBaseline = 'alphabetic';
      c.fillStyle = '#fff'; c.font = '700 30px ' + DISPLAY; c.textAlign = 'left';
      c.fillText(clip(c, s.title, pw - pad * 2 + 20), x0 + 28, y0 + 56);
      c.font = '400 18px ' + FONT; c.fillStyle = 'rgba(255,255,255,.85)';
      c.fillText(I.fmtDate(s.createdAt), x0 + 28, y0 + 86);
      c.fillStyle = gold; c.font = '800 40px ' + DISPLAY;
      c.fillText(money(s, calc.grand), x0 + 28, y0 + 132);

      var y = y0 + 150 + 40;
      c.fillStyle = muted; c.font = '600 16px ' + FONT;
      c.textAlign = 'left'; c.fillText(t('csv.person'), x0 + 28, y);
      c.textAlign = 'right';
      c.fillText(t('tk.paid'), x0 + pw - 290, y); c.fillText(t('tk.share'), x0 + pw - 170, y); c.fillText(t('tk.balance'), x0 + pw - 28, y);
      y += 14;
      people.forEach(function (p) {
        y += rowH;
        c.strokeStyle = line; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + 28, y - rowH + 14); c.lineTo(x0 + pw - 28, y - rowH + 14); c.stroke();
        c.fillStyle = ink; c.font = '600 20px ' + FONT; c.textAlign = 'left';
        c.fillText(clip(c, p.name, 230), x0 + 28, y - 8);
        c.font = '400 19px ' + FONT; c.textAlign = 'right';
        c.fillText(money(s, calc.paid[p.id]), x0 + pw - 290, y - 8);
        c.fillText(money(s, calc.owed[p.id]), x0 + pw - 170, y - 8);
        var net = calc.net[p.id];
        c.fillStyle = net > 0.004 ? get : net < -0.004 ? owe : muted; c.font = '700 19px ' + FONT;
        c.fillText(net > 0.004 ? '+\u2009' + money(s, net) : net < -0.004 ? '−\u2009' + money(s, Math.abs(net)) : t('tk.settled'), x0 + pw - 28, y - 8);
      });

      y += 34;
      c.setLineDash([8, 6]); c.strokeStyle = line; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x0 + 10, y); c.lineTo(x0 + pw - 10, y); c.stroke(); c.setLineDash([]);
      y += 38;
      c.fillStyle = ink; c.font = '700 22px ' + DISPLAY; c.textAlign = 'left';
      c.fillText(t('tx.heading'), x0 + 28, y);
      y += 12;
      if (!pays.length) {
        y += 36; c.fillStyle = muted; c.font = '400 19px ' + FONT; c.fillText(t('st.none'), x0 + 28, y - 6);
      }
      pays.forEach(function (x) {
        y += 44;
        c.fillStyle = ink; c.font = '400 20px ' + FONT; c.textAlign = 'left';
        c.fillText(clip(c, t('st.pays', { from: nameOf(s, x.from), to: nameOf(s, x.to) }), pw - 230), x0 + 28, y - 10);
        c.font = '700 20px ' + FONT; c.textAlign = 'right';
        c.fillText(money(s, x.amount), x0 + pw - 28, y - 10);
      });
      c.fillStyle = muted; c.font = '400 15px ' + FONT; c.textAlign = 'center';
      c.fillText(t('tx.made'), W / 2, H - 38);

      return new Promise(function (res) { cv.toBlob(res, 'image/png'); });
    });
  }
  function clip(c, str, maxW) {
    if (c.measureText(str).width <= maxW) return str;
    var chars = Array.from(str);
    while (chars.length > 1 && c.measureText(chars.join('') + '…').width > maxW) chars.pop();
    return chars.join('') + '…';
  }

  function shareOrDownloadImage(s, calc, pays) {
    return image(s, calc, pays).then(function (blob) {
      var file = null;
      try { file = new File([blob], 'vara-koto.png', { type: 'image/png' }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        return navigator.share({ files: [file], title: s.title }).then(function () { return 'shared'; }, function () { return 'cancelled'; });
      }
      ui.download('vara-koto-' + s.id + '.png', 'image/png', blob);
      return 'saved';
    });
  }

  VK.exporter = { text: text, csv: csv, copyText: copyText, whatsapp: whatsapp, image: image, shareOrDownloadImage: shareOrDownloadImage };
})();
