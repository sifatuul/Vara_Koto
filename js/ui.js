/*
 * Small DOM helpers. Everything is built with createElement + textContent,
 * so names typed by users can never inject HTML.
 */
(function () {
  'use strict';
  var VK = window.VK = window.VK || {};

  function append(el, kids) {
    kids.forEach(function (k) {
      if (k === null || k === undefined || k === false) return;
      if (Array.isArray(k)) append(el, k);
      else el.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
    });
  }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    var kids = Array.prototype.slice.call(arguments, 2);
    var late = {};
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === undefined || v === null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected' || k === 'open') late[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    append(el, kids);
    Object.keys(late).forEach(function (k) { el[k] = late[k]; });
    return el;
  }

  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  var toastTimer;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  function initials(name) {
    var parts = String(name || '?').trim().split(/\s+/);
    var a = Array.from(parts[0] || '?')[0] || '?';
    var b = parts.length > 1 ? (Array.from(parts[1])[0] || '') : '';
    return (a + b).toUpperCase();
  }
  function avatar(person, size) {
    var s = size || 28;
    return h('span', {
      class: 'avatar', 'aria-hidden': 'true',
      style: 'width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.4) + 'px;background:' + person.color
    }, initials(person.name));
  }

  /* Bottom sheet on phones, centred dialog on larger screens. */
  function openSheet(title) {
    var t = VK.i18n.t;
    var dlg = h('dialog', { class: 'sheet' });
    var heading = h('h2', null, title);
    var closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('common.close'), onclick: close }, '×');
    var body = h('div', { class: 'sheet-body' });
    var foot = h('div', { class: 'sheet-foot' });
    dlg.appendChild(h('div', { class: 'sheet-head' }, heading, closeBtn));
    dlg.appendChild(body); dlg.appendChild(foot);
    document.body.appendChild(dlg);
    var downOnBackdrop = false;
    dlg.addEventListener('mousedown', function (e) { downOnBackdrop = e.target === dlg; });
    dlg.addEventListener('click', function (e) { if (e.target === dlg && downOnBackdrop) close(); });
    dlg.addEventListener('close', function () { if (dlg.parentNode) dlg.parentNode.removeChild(dlg); });
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    function close() {
      if (typeof dlg.close === 'function') dlg.close();
      else if (dlg.parentNode) dlg.parentNode.removeChild(dlg);
    }
    return { el: dlg, body: body, foot: foot, close: close };
  }

  /* Number input that keeps the value as a string in the caller's draft. */
  function numInput(value, onInput, extra) {
    var attrs = Object.assign({
      type: 'number', inputmode: 'decimal', step: 'any', min: '0', value: value === undefined || value === null ? '' : value,
      oninput: function (e) { onInput(e.target.value); }
    }, extra || {});
    return h('input', attrs);
  }

  function download(filename, mime, content) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = h('a', { href: url, download: filename });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 800);
  }

  VK.ui = { h: h, clear: clear, toast: toast, avatar: avatar, openSheet: openSheet, numInput: numInput, download: download, initials: initials };
})();
