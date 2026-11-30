/* Expense editor: a bottom sheet with live validation and a per-person preview. */
(function () {
  'use strict';
  var VK = window.VK = window.VK || {};
  var ui = VK.ui, h = ui.h, clear = ui.clear, avatar = ui.avatar, numInput = ui.numInput;
  var I = VK.i18n, t = I.t, E = VK.engine, SC = VK.scenarios, S = VK.store;

  var MODES = ['equal', 'shares', 'percent', 'exact', 'items'];
  var ADJ_MODES = ['equal', 'shares', 'percent'];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function newItem() { return { id: S.uid(), name: '', price: '', assignees: [] }; }

  function blank(s, sc, preset) {
    var ids = s.people.map(function (p) { return p.id; });
    var extras = Object.assign(
      { servicePct: '', vatPct: '', discountType: 'flat', discountValue: '', tip: '', fee: '', shareMode: 'proportional' },
      sc.extras || {}, (preset && preset.extras) || {}
    );
    var mode = (preset && preset.mode) || sc.mode || 'equal';
    return {
      id: S.uid(), title: preset ? t('preset.' + preset.k) : '', category: (preset && preset.cat) || sc.cat || 'other',
      amount: '', payers: [{ personId: (s.lastPayer && ids.indexOf(s.lastPayer) >= 0) ? s.lastPayer : ids[0], amount: '' }],
      multiPayer: false, participants: ids.slice(), splitMode: mode,
      shares: {}, percents: {}, exacts: {}, items: mode === 'items' ? [newItem()] : [], adjustments: [], extras: extras
    };
  }
  function normalize(d) {
    d.shares = d.shares || {}; d.percents = d.percents || {}; d.exacts = d.exacts || {};
    d.items = d.items || []; d.adjustments = d.adjustments || [];
    d.extras = Object.assign({ servicePct: '', vatPct: '', discountType: 'flat', discountValue: '', tip: '', fee: '', shareMode: 'proportional' }, d.extras || {});
    d.payers = d.payers && d.payers.length ? d.payers : [{ personId: null, amount: '' }];
    d.items.forEach(function (it) { it.assignees = it.assignees || []; });
  }

  function open(s, expenseId, preset) {
    var existing = expenseId ? s.expenses.filter(function (e) { return e.id === expenseId; })[0] : null;
    var sc = SC.get(s.scenario);
    var unit = s.settings.rounding === 'exact' ? 0.01 : 1;
    var d = existing ? clone(existing) : blank(s, sc, preset);
    normalize(d);
    var people = s.people;
    var byId = function (id) { return people.filter(function (p) { return p.id === id; })[0]; };
    var money = function (n) { return I.fmtMoney(n, s.currency); };

    var sheet = ui.openSheet(existing ? t('ed.editTitle') : t('ed.newTitle'));
    sheet.el.classList.add('editor');
    var sBasic = h('section', { class: 'sec' }), sPay = h('section', { class: 'sec' }),
        sSplit = h('section', { class: 'sec' }), sExtras = h('section', { class: 'sec' }),
        sPrev = h('section', { class: 'sec preview', 'aria-live': 'polite' });
    sheet.body.append(sBasic, sPay, sSplit, sExtras, sPrev);
    var hints = {}, saveBtn;

    function field(label, control, cls) {
      return h('label', { class: 'field' + (cls ? ' ' + cls : '') }, h('span', { class: 'label' }, label), control);
    }
    function miniBtn(label, fn) { return h('button', { class: 'mini', type: 'button', onclick: fn }, label); }
    function selectOf(options, value, onChange, label) {
      return h('select', { value: value, 'aria-label': label || null, onchange: function (e) { onChange(e.target.value); } },
        options.map(function (o) { return h('option', { value: o[0] }, o[1]); }));
    }

    /* ---------- live preview ---------- */
    function refresh() {
      var r = E.calcExpense(d, { unit: unit });
      drawPreview(r);
      updateHints(r);
      if (saveBtn) saveBtn.disabled = !r.ok;
      return r;
    }
    function updateHints(r) {
      if (hints.pct) {
        var sum = d.participants.reduce(function (a, id) { return a + E.num(d.percents[id]); }, 0);
        hints.pct.textContent = t('ed.percentSum', { sum: I.fmtNum(E.r2(sum)) });
        hints.pct.classList.toggle('bad', Math.abs(sum - 100) > 0.01);
      }
      if (hints.exact) {
        var tot = d.participants.reduce(function (a, id) { return a + E.num(d.exacts[id]); }, 0);
        var left = E.r2(E.num(d.amount) - tot);
        hints.exact.textContent = t('ed.exactLeft', { amt: money(left) });
        hints.exact.classList.toggle('bad', Math.abs(left) > 0.01);
      }
      if (hints.payers) {
        var paid = d.payers.reduce(function (a, p) { return a + E.num(p.amount); }, 0);
        hints.payers.textContent = t('ed.paidOf', { paid: money(E.r2(paid)), total: money(r.total) });
        hints.payers.classList.toggle('bad', Math.abs(paid - r.total) > (unit >= 1 ? 0.51 : 0.02));
      }
    }
    function errText(er) {
      return t('err.' + er.code, {
        paid: money(er.paid), total: money(er.total), diff: money(Math.abs(er.diff || 0))
      });
    }
    function drawPreview(r) {
      clear(sPrev);
      sPrev.appendChild(h('h3', null, t('pv.title')));
      if (r.errors.length) {
        sPrev.appendChild(h('ul', { class: 'msgs err', role: 'alert' }, r.errors.map(function (er) { return h('li', null, errText(er)); })));
      }
      if (r.warnings.length) {
        sPrev.appendChild(h('ul', { class: 'msgs warn' }, r.warnings.map(function (w) {
          return h('li', null, t('warn.' + w.code, { sum: I.fmtNum(w.sum) }));
        })));
      }
      if (!r.participants.length) return;
      var parts = [t('pv.breakdown', { sub: money(r.subtotal) })];
      if (r.service) parts.push(t('pv.service', { amt: money(r.service) }));
      if (r.vat) parts.push(t('pv.vat', { amt: money(r.vat) }));
      if (r.discount) parts.push(t('pv.discount', { amt: money(r.discount) }));
      if (r.tip) parts.push(t('pv.tip', { amt: money(r.tip) }));
      if (r.fee) parts.push(t('pv.fee', { amt: money(r.fee) }));
      sPrev.appendChild(h('div', { class: 'pv-total' },
        h('span', null, t('pv.total')), h('strong', null, money(r.total)),
        parts.length > 1 ? h('small', null, parts.join(', ')) : null));
      var hasExtras = r.service || r.vat || r.discount || r.tip || r.fee;
      sPrev.appendChild(h('ul', { class: 'pv-list' }, r.participants.map(function (id) {
        var p = byId(id);
        return h('li', null, avatar(p, 24), h('span', { class: 'pv-name' }, p.name),
          hasExtras ? h('small', null, t('pv.base', { amt: money(r.detail[id].base) })) : null,
          h('strong', null, money(r.owed[id])));
      })));
    }

    /* ---------- basic fields ---------- */
    function renderBasic() {
      clear(sBasic);
      var catSel = selectOf(SC.categories.map(function (c) { return [c.id, c.icon + ' ' + t('cat.' + c.id)]; }), d.category,
        function (v) { d.category = v; });
      sBasic.append(
        field(t('ed.title'), h('input', {
          type: 'text', value: d.title, placeholder: t('ed.titlePh'), maxlength: 60,
          oninput: function (e) { d.title = e.target.value; }
        })),
        h('div', { class: 'row2' },
          field(t('ed.category'), catSel),
          d.splitMode === 'items'
            ? h('div', { class: 'field' }, h('span', { class: 'label' }, t('ed.amount')), h('p', { class: 'hint tight' }, t('ed.amountItems')))
            : field(t('ed.amount'), numInput(d.amount, function (v) { d.amount = v; refresh(); }, { placeholder: '0', 'data-role': 'amount' })))
      );
    }

    /* ---------- who paid ---------- */
    function setPayer(id, v) {
      var cur = d.payers.filter(function (p) { return p.personId === id; })[0];
      if (cur) cur.amount = v; else d.payers.push({ personId: id, amount: v });
    }
    function toggleMulti(on) {
      var r = E.calcExpense(d, { unit: unit });
      if (on) {
        var cur = d.payers[0] && d.payers[0].personId;
        d.payers = people.map(function (p) { return { personId: p.id, amount: p.id === cur && r.total > 0 ? String(r.total) : '' }; });
        d.multiPayer = true;
      } else {
        var best = d.payers.filter(function (x) { return E.num(x.amount) > 0; })
          .sort(function (a, b) { return E.num(b.amount) - E.num(a.amount); })[0];
        d.payers = [{ personId: best ? best.personId : people[0].id, amount: '' }];
        d.multiPayer = false;
      }
      renderPay(); refresh();
    }
    function renderPay() {
      clear(sPay); hints.payers = null;
      var label = t('ed.paidBy');
      if (!d.multiPayer) {
        sPay.appendChild(field(label, selectOf(people.map(function (p) { return [p.id, p.name]; }), d.payers[0].personId,
          function (v) { d.payers = [{ personId: v, amount: '' }]; refresh(); })));
      } else {
        hints.payers = h('p', { class: 'hint strong' });
        sPay.appendChild(h('div', { class: 'field' }, h('span', { class: 'label' }, label),
          h('div', { class: 'amt-list' }, people.map(function (p) {
            var cur = d.payers.filter(function (x) { return x.personId === p.id; })[0];
            return h('label', { class: 'amt-row' }, avatar(p, 24), h('span', { class: 'amt-name' }, p.name),
              numInput(cur ? cur.amount : '', function (v) { setPayer(p.id, v); refresh(); }, { placeholder: '0', 'aria-label': p.name }));
          })), hints.payers));
      }
      sPay.appendChild(h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: d.multiPayer, onchange: function (e) { toggleMulti(e.target.checked); } }),
        t('ed.several')));
    }

    /* ---------- split ---------- */
    function ordered(ids) { return people.map(function (p) { return p.id; }).filter(function (x) { return ids.indexOf(x) >= 0; }); }
    function evenly(map, total, ids) {
      if (!ids.length) return;
      var each = Math.floor(total / ids.length * 100) / 100, left = E.r2(total - each * ids.length);
      ids.forEach(function (id, i) { map[id] = String(E.r2(each + (i === 0 ? left : 0))); });
    }
    function evenPercents() { d.percents = {}; evenly(d.percents, 100, d.participants); }
    function setParts(ids) {
      d.participants = ordered(ids);
      d.items.forEach(function (it) { it.assignees = it.assignees.filter(function (x) { return d.participants.indexOf(x) >= 0; }); });
      d.adjustments = d.adjustments.filter(function (a) { return d.participants.indexOf(a.personId) >= 0; });
      if (d.splitMode === 'percent') evenPercents();
      renderSplit(); refresh();
    }
    function toggleParticipant(id) {
      var ids = d.participants.slice(), i = ids.indexOf(id);
      if (i >= 0) ids.splice(i, 1); else ids.push(id);
      setParts(ids);
    }
    function setMode(m) {
      if (m === d.splitMode) return;
      var prev = d.splitMode;
      if (prev === 'items' && !E.num(d.amount)) {
        var tot = d.items.reduce(function (a, it) { return a + E.num(it.price); }, 0);
        if (tot > 0) d.amount = String(E.r2(tot));
      }
      d.splitMode = m;
      if (m === 'percent') evenPercents();
      if (m === 'exact' && !Object.keys(d.exacts).length) evenly(d.exacts, E.num(d.amount), d.participants);
      if (m === 'items' && !d.items.length) d.items.push(newItem());
      renderBasic(); renderSplit(); refresh();
    }

    function personChips(selected, onToggle, small) {
      return h('div', { class: 'chips' + (small ? ' small' : '') }, people.map(function (p) {
        return h('button', {
          type: 'button', class: 'chip' + (small ? ' sm' : ''), 'aria-pressed': String(selected.indexOf(p.id) >= 0),
          onclick: function (e) { onToggle(p.id, e.currentTarget); }
        }, avatar(p, small ? 18 : 22), p.name);
      }));
    }
    function amtList(ids, get, set, suffix, ph) {
      return h('div', { class: 'amt-list' }, ids.map(function (id) {
        var p = byId(id);
        return h('label', { class: 'amt-row' }, avatar(p, 24), h('span', { class: 'amt-name' }, p.name),
          numInput(get(id), function (v) { set(id, v); refresh(); }, { placeholder: ph || '0', 'aria-label': p.name }),
          suffix ? h('span', { class: 'suffix' }, suffix) : null);
      }));
    }

    function itemsPanel() {
      var wrap = h('div', { class: 'items' });
      d.items.forEach(function (it, idx) {
        var cap = h('span', { class: 'item-cap' });
        var setCap = function () { cap.textContent = it.assignees.length ? t('item.some', { n: I.fmtNum(it.assignees.length) }) : t('item.everyone'); };
        setCap();
        var chips = personChips(it.assignees, function (id, btn) {
          var i = it.assignees.indexOf(id);
          if (i >= 0) it.assignees.splice(i, 1); else it.assignees.push(id);
          btn.setAttribute('aria-pressed', String(it.assignees.indexOf(id) >= 0));
          setCap(); refresh();
        }, true);
        // only the people in this expense can be tapped
        Array.prototype.forEach.call(chips.children, function (btn, i) {
          if (d.participants.indexOf(people[i].id) < 0) btn.style.display = 'none';
        });
        wrap.appendChild(h('div', { class: 'item' },
          h('div', { class: 'item-row' },
            h('input', { type: 'text', value: it.name, placeholder: t('item.name'), 'aria-label': t('item.name'), maxlength: 50, oninput: function (e) { it.name = e.target.value; } }),
            numInput(it.price, function (v) { it.price = v; refresh(); }, { placeholder: t('item.price'), 'aria-label': t('item.price') }),
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('item.remove'), onclick: function () { d.items.splice(idx, 1); renderSplit(); refresh(); } }, '×')),
          chips, cap));
      });
      wrap.appendChild(h('button', {
        class: 'btn small', type: 'button', onclick: function () {
          d.items.push(newItem()); renderSplit(); refresh();
          var inputs = sSplit.querySelectorAll('.item-row input[type=text]');
          if (inputs.length) inputs[inputs.length - 1].focus();
        }
      }, '+ ' + t('item.add')));
      return wrap;
    }

    function adjPanel() {
      if (ADJ_MODES.indexOf(d.splitMode) < 0) return null;
      var wrap = h('div', { class: 'adj' },
        h('span', { class: 'label' }, t('adj.title')), h('p', { class: 'hint' }, t('adj.hint')));
      d.adjustments.forEach(function (a, idx) {
        wrap.appendChild(h('div', { class: 'adj-row' },
          selectOf(d.participants.map(function (id) { return [id, byId(id).name]; }), a.personId, function (v) { a.personId = v; refresh(); }, t('adj.person')),
          selectOf([['extra', t('adj.extra')], ['skip', t('adj.skip')]], a.kind, function (v) { a.kind = v; refresh(); }),
          numInput(a.amount, function (v) { a.amount = v; refresh(); }, { placeholder: t('adj.amount'), 'aria-label': t('adj.amount') }),
          h('input', { type: 'text', value: a.note || '', placeholder: t('adj.note'), 'aria-label': t('adj.note'), maxlength: 40, oninput: function (e) { a.note = e.target.value; } }),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('adj.remove'), onclick: function () { d.adjustments.splice(idx, 1); renderSplit(); refresh(); } }, '×')));
      });
      wrap.appendChild(h('button', {
        class: 'btn small', type: 'button', onclick: function () {
          if (!d.participants.length) return;
          d.adjustments.push({ personId: d.participants[0], kind: 'extra', amount: '', note: '' });
          renderSplit(); refresh();
        }
      }, '+ ' + t('adj.add')));
      return wrap;
    }

    function renderSplit() {
      clear(sSplit); hints.pct = null; hints.exact = null;
      var panel = null;
      if (d.splitMode === 'shares') {
        panel = amtList(d.participants, function (id) { return d.shares[id] !== undefined ? d.shares[id] : '1'; }, function (id, v) { d.shares[id] = v; }, t('ed.unitHint'), '1');
      } else if (d.splitMode === 'percent') {
        hints.pct = h('span', { class: 'hint strong' });
        panel = h('div', null, amtList(d.participants, function (id) { return d.percents[id]; }, function (id, v) { d.percents[id] = v; }, '%'),
          h('div', { class: 'inline' }, hints.pct, miniBtn(t('ed.evenly'), function () { evenPercents(); renderSplit(); refresh(); })));
      } else if (d.splitMode === 'exact') {
        hints.exact = h('span', { class: 'hint strong' });
        panel = h('div', null, amtList(d.participants, function (id) { return d.exacts[id]; }, function (id, v) { d.exacts[id] = v; }, s.currency),
          h('div', { class: 'inline' }, hints.exact, miniBtn(t('ed.evenly'), function () { d.exacts = {}; evenly(d.exacts, E.num(d.amount), d.participants); renderSplit(); refresh(); })));
      } else if (d.splitMode === 'items') {
        panel = itemsPanel();
      }
      sSplit.append(
        h('div', { class: 'field' },
          h('div', { class: 'label-row' }, h('span', { class: 'label' }, t('ed.splitBetween')),
            h('span', { class: 'mini-actions' },
              miniBtn(t('common.all'), function () { setParts(people.map(function (p) { return p.id; })); }),
              miniBtn(t('common.none'), function () { setParts([]); }))),
          personChips(d.participants, function (id) { toggleParticipant(id); })),
        h('div', { class: 'field' }, h('span', { class: 'label' }, t('ed.mode')),
          h('div', { class: 'seg', role: 'group', 'aria-label': t('ed.mode') }, MODES.map(function (m) {
            return h('button', { type: 'button', 'aria-pressed': String(d.splitMode === m), onclick: function () { setMode(m); } }, t('mode.' + m));
          }))),
        h('p', { class: 'hint' }, t('mode.' + d.splitMode + 'Hint')),
        panel, adjPanel()
      );
    }

    /* ---------- extras ---------- */
    function renderExtras() {
      clear(sExtras);
      var x = d.extras;
      var any = E.num(x.servicePct) || E.num(x.vatPct) || E.num(x.discountValue) || E.num(x.tip) || E.num(x.fee);
      var details = h('details', { class: 'extras', open: !!(any || sc.id === 'restaurant' || sc.id === 'office') },
        h('summary', null, t('ext.title')),
        h('div', { class: 'grid2' },
          field(t('ext.service'), numInput(x.servicePct, function (v) { x.servicePct = v; refresh(); }, { placeholder: '0' })),
          field(t('ext.vat'), numInput(x.vatPct, function (v) { x.vatPct = v; refresh(); }, { placeholder: '0' })),
          h('div', { class: 'field' }, h('span', { class: 'label' }, t('ext.discount')),
            h('div', { class: 'combo' },
              numInput(x.discountValue, function (v) { x.discountValue = v; refresh(); }, { placeholder: '0', 'aria-label': t('ext.discount') }),
              selectOf([['flat', s.currency || '৳'], ['percent', '%']], x.discountType, function (v) { x.discountType = v; refresh(); }, t('ext.percent')))),
          field(t('ext.tip'), numInput(x.tip, function (v) { x.tip = v; refresh(); }, { placeholder: '0' })),
          field(t('ext.fee'), numInput(x.fee, function (v) { x.fee = v; refresh(); }, { placeholder: '0' })),
          field(t('ext.shareMode'), selectOf([['proportional', t('ext.proportional')], ['equal', t('ext.equal')]], x.shareMode, function (v) { x.shareMode = v; refresh(); }))),
        h('p', { class: 'hint' }, t('ext.hint')));
      sExtras.appendChild(details);
    }

    /* ---------- footer actions ---------- */
    function cleanForSave() {
      var out = clone(d);
      out.title = String(out.title || '').trim() || t('cat.' + out.category);
      ['shares', 'percents', 'exacts'].forEach(function (f) {
        Object.keys(out[f]).forEach(function (k) { if (out.participants.indexOf(k) < 0) delete out[f][k]; });
      });
      out.items = out.items.filter(function (it) { return E.num(it.price) || String(it.name || '').trim(); });
      out.items.forEach(function (it) { it.name = String(it.name || '').trim() || t('item.name'); });
      if (!out.multiPayer) out.payers = [{ personId: out.payers[0].personId, amount: '' }];
      else out.payers = out.payers.filter(function (p) { return E.num(p.amount) > 0; });
      return out;
    }
    function persist(fn) { VK.app.update(s, fn); }

    saveBtn = h('button', { class: 'btn primary save', type: 'button', onclick: function () {
      if (!refresh().ok) return;
      var out = cleanForSave();
      persist(function (ss) {
        if (!out.multiPayer && out.payers[0]) ss.lastPayer = out.payers[0].personId;
        var i = ss.expenses.findIndex(function (e) { return e.id === out.id; });
        if (i >= 0) ss.expenses[i] = out; else ss.expenses.push(out);
      });
      sheet.close(); ui.toast(t('toast.saved'));
    } }, t('ed.save'));

    if (existing) {
      sheet.foot.appendChild(h('button', { class: 'btn danger', type: 'button', onclick: function () {
        if (!window.confirm(t('ed.confirmDelete'))) return;
        persist(function (ss) { ss.expenses = ss.expenses.filter(function (e) { return e.id !== existing.id; }); });
        sheet.close(); ui.toast(t('toast.deleted'));
      } }, t('common.delete')));
      sheet.foot.appendChild(h('button', { class: 'btn', type: 'button', onclick: function () {
        var c = clone(existing); c.id = S.uid(); c.title = c.title + t('common.copySuffix');
        (c.items || []).forEach(function (it) { it.id = S.uid(); });
        persist(function (ss) { ss.expenses.push(c); });
        sheet.close(); ui.toast(t('toast.saved'));
      } }, t('common.duplicate')));
    }
    sheet.foot.appendChild(h('span', { class: 'grow' }));
    sheet.foot.appendChild(h('button', { class: 'btn', type: 'button', onclick: sheet.close }, t('common.cancel')));
    sheet.foot.appendChild(saveBtn);

    renderBasic(); renderPay(); renderSplit(); renderExtras(); refresh();
    var amt = sheet.body.querySelector('[data-role=amount]');
    if (amt && !existing) amt.focus();
  }

  VK.editor = { open: open };
})();
