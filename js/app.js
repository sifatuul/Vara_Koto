/* Vara Koto: views, routing and wiring. */
(function () {
  'use strict';
  var VK = window.VK;
  var ui = VK.ui, h = ui.h, clear = ui.clear, toast = ui.toast, avatar = ui.avatar, openSheet = ui.openSheet;
  var I = VK.i18n, t = I.t, E = VK.engine, S = VK.store, SC = VK.scenarios, X = VK.exporter;
  var root = document.getElementById('app');

  /* ---------- preferences ---------- */
  var prefs = S.getPrefs();
  I.setLang(prefs.lang || ((navigator.language || '').toLowerCase().indexOf('bn') === 0 ? 'bn' : 'en'));
  function applyTheme() {
    if (prefs.theme) document.documentElement.setAttribute('data-theme', prefs.theme);
    else document.documentElement.removeAttribute('data-theme');
  }
  applyTheme();
  function isDark() {
    return prefs.theme ? prefs.theme === 'dark' : window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  }

  /* ---------- routing ---------- */
  var TABS = ['expenses', 'people', 'settle'];
  function parseHash() {
    var m = location.hash.replace(/^#\/?/, '').split('/');
    if (m[0] === 's' && m[1]) return { view: 'session', id: m[1], tab: TABS.indexOf(m[2]) >= 0 ? m[2] : 'expenses' };
    return { view: 'home' };
  }
  function go(path) { location.hash = path; }
  function setTab(id, tab) { history.replaceState(null, '', '#/s/' + id + '/' + tab); render(); window.scrollTo(0, 0); }

  var lastKey = '';
  function render(keepScroll) {
    var r = parseHash();
    var key = r.view + (r.id || '') + (r.tab || '');
    var y = window.scrollY;
    clear(root);
    root.appendChild(topbar());
    if (r.view === 'session') {
      var s = S.getSession(r.id);
      if (!s) { go('#/'); return; }
      document.title = s.title + ' · Vara Koto';
      root.appendChild(sessionView(s, r.tab));
    } else {
      document.title = 'Vara Koto 😁';
      root.appendChild(homeView());
    }
    if (keepScroll === true && key === lastKey) window.scrollTo(0, y);
    lastKey = key;
  }
  function update(s, fn) { fn(s); S.saveSession(s); render(true); }
  VK.app = { update: update, render: render };
  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });

  var money = function (s, n) { return I.fmtMoney(n, s.currency); };
  function signed(s, net) { return net > 0.004 ? '+\u2009' + money(s, net) : net < -0.004 ? '−\u2009' + money(s, Math.abs(net)) : t('tk.settled'); }
  function nameOf(s, id) { var p = s.people.filter(function (x) { return x.id === id; })[0]; return p ? p.name : '?'; }

  /* ---------- top bar ---------- */
  function topbar() {
    return h('header', { class: 'topbar no-print' },
      h('a', { class: 'brand', href: '#/', 'aria-label': t('top.home') },
        h('img', { src: 'logo.png', alt: '', width: 32, height: 32 }),
        h('span', { class: 'brand-name' }, 'Vara Koto'),
        h('span', { class: 'brand-bn', lang: 'bn' }, 'ভাড়া কত')),
      h('div', { class: 'top-actions' },
        h('button', { class: 'pill', type: 'button', lang: I.getLang() === 'en' ? 'bn' : 'en', title: t('top.lang'), onclick: function () {
          var next = I.getLang() === 'en' ? 'bn' : 'en'; I.setLang(next); S.setPref('lang', next); prefs.lang = next; render(true);
        } }, I.getLang() === 'en' ? 'বাংলা' : 'English'),
        h('button', { class: 'pill', type: 'button', 'aria-label': t('top.theme'), onclick: function () {
          var next = isDark() ? 'light' : 'dark'; prefs.theme = next; S.setPref('theme', next); applyTheme(); render(true);
        } }, isDark() ? '☀' : '☾')));
  }

  /* ---------- home ---------- */
  function homeView() {
    var sessions = S.listSessions();
    var fileIn = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', tabindex: '-1', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try { S.importAll(String(rd.result)); toast(t('toast.restored')); render(); }
        catch (err) { toast(t('toast.restoreFail')); }
      };
      rd.readAsText(f); e.target.value = '';
    } });
    return h('main', { class: 'wrap' },
      h('section', { class: 'hero' }, h('h1', null, t('home.title')), h('p', { class: 'lede' }, t('home.sub'))),
      h('section', { class: 'cases', 'aria-label': t('home.title') }, SC.list.map(function (sc) {
        return h('button', { class: 'case', type: 'button', onclick: function () { newSplitDialog(sc); } },
          h('span', { class: 'case-icon', 'aria-hidden': 'true' }, sc.icon),
          h('span', { class: 'case-name' }, t('sc.' + sc.id + '.name')),
          h('span', { class: 'case-desc' }, t('sc.' + sc.id + '.desc')));
      })),
      h('section', { class: 'recent' },
        h('h2', null, t('home.recent')),
        sessions.length ? h('ul', { class: 'recent-list' }, sessions.map(recentRow)) : h('p', { class: 'empty' }, t('home.empty'))),
      h('section', { class: 'tools' },
        h('button', { class: 'btn small', type: 'button', onclick: addSamples }, t('home.sample')),
        h('button', { class: 'btn small', type: 'button', onclick: function () {
          ui.download('vara-koto-backup.json', 'application/json', S.exportAll()); toast(t('toast.backupSaved'));
        } }, t('home.backup')),
        h('button', { class: 'btn small', type: 'button', onclick: function () { fileIn.click(); } }, t('home.restore')),
        fileIn));
  }
  function recentRow(s) {
    var calc = E.computeSession(s), sc = SC.get(s.scenario);
    return h('li', { class: 'recent-row' },
      h('button', { class: 'recent-open', type: 'button', 'aria-label': t('home.openSplit', { title: s.title }), onclick: function () { go('#/s/' + s.id + '/expenses'); } },
        h('span', { class: 'case-icon sm', 'aria-hidden': 'true' }, sc.icon),
        h('span', { class: 'recent-main' }, h('span', { class: 'recent-title' }, s.title),
          h('span', { class: 'recent-meta' }, I.fmtDate(s.updatedAt) + ', ' + t('home.people', { n: I.fmtNum(s.people.length) }))),
        h('span', { class: 'recent-amt' }, money(s, calc.grand))),
      h('button', { class: 'mini', type: 'button', onclick: function () {
        var c = S.duplicateSession(s.id, t('common.copySuffix')); if (c) render();
      } }, t('common.duplicate')),
      h('button', { class: 'mini danger', type: 'button', onclick: function () {
        if (window.confirm(t('home.confirmDelete', { title: s.title }))) { S.deleteSession(s.id); render(true); }
      } }, t('common.delete')));
  }

  function newSplitDialog(sc) {
    var sheet = openSheet(t('new.title'));
    var chosen = new Set(S.getFriends());
    var defTitle = t('new.defaultTitle', { scenario: t('sc.' + sc.id + '.name'), date: I.fmtDate(Date.now()) });
    var nameIn = h('input', { type: 'text', value: defTitle, maxlength: 60 });
    var chipsBox = h('div', { class: 'chips' });
    var addIn = h('input', { type: 'text', placeholder: t('new.addName'), maxlength: 30, onkeydown: function (e) { if (e.key === 'Enter') { e.preventDefault(); addName(); } } });
    var startBtn = h('button', { class: 'btn primary', type: 'button', onclick: start }, t('new.start'));
    var hint = h('p', { class: 'hint bad-text', role: 'status' });
    function drawChips() {
      clear(chipsBox);
      S.getFriends().forEach(function (name) {
        chipsBox.appendChild(h('span', { class: 'chip-wrap' },
          h('button', { class: 'chip', type: 'button', 'aria-pressed': String(chosen.has(name)), onclick: function () {
            if (chosen.has(name)) chosen.delete(name); else chosen.add(name); drawChips();
          } }, name),
          h('button', { class: 'chip-x', type: 'button', 'aria-label': t('new.removeSaved', { name: name }), onclick: function () {
            S.removeFriend(name); chosen.delete(name); drawChips();
          } }, '×')));
      });
      var ok = chosen.size >= 2;
      startBtn.disabled = !ok; hint.textContent = ok ? '' : t('new.min');
    }
    function addName() {
      var n = S.addFriend(addIn.value);
      if (n) { chosen.add(n); addIn.value = ''; drawChips(); }
    }
    function start() {
      var names = S.getFriends().filter(function (n) { return chosen.has(n); });
      if (names.length < 2) return;
      var s = S.createSession({ scenario: sc.id, title: nameIn.value.trim() || defTitle, people: names });
      sheet.close(); go('#/s/' + s.id + '/expenses');
    }
    sheet.body.append(
      h('label', { class: 'field' }, h('span', { class: 'label' }, t('new.name')), nameIn),
      h('div', { class: 'field' }, h('span', { class: 'label' }, t('new.who')), chipsBox,
        h('div', { class: 'combo' }, addIn, h('button', { class: 'btn', type: 'button', onclick: addName }, t('common.add'))), hint));
    sheet.foot.append(h('span', { class: 'grow' }), h('button', { class: 'btn', type: 'button', onclick: sheet.close }, t('common.cancel')), startBtn);
    drawChips();
  }

  /* ---------- sample data ---------- */
  function addSamples() {
    var names = ['Sifat', 'Kawsar', 'Rakib', 'Abir'];
    var d = S.createSession({ scenario: 'restaurant', title: 'Dinner at Star Kabab', people: names });
    var id = function (n) { return d.people.filter(function (p) { return p.name === n; })[0].id; };
    var all = d.people.map(function (p) { return p.id; });
    d.expenses.push({
      id: S.uid(), title: 'Dinner', category: 'food', amount: '', payers: [{ personId: id('Rakib'), amount: '' }], multiPayer: false,
      participants: all, splitMode: 'items', shares: {}, percents: {}, exacts: {}, adjustments: [],
      items: [
        { id: S.uid(), name: 'Beef burger', price: '400', assignees: [id('Sifat')] },
        { id: S.uid(), name: 'Pasta', price: '500', assignees: [id('Kawsar')] },
        { id: S.uid(), name: 'Salad', price: '300', assignees: [id('Rakib')] },
        { id: S.uid(), name: 'Pizza (shared)', price: '600', assignees: [id('Sifat'), id('Kawsar'), id('Rakib')] },
        { id: S.uid(), name: 'Cold drinks', price: '200', assignees: [id('Abir')] }
      ],
      extras: { servicePct: '10', vatPct: '15', discountType: 'flat', discountValue: '100', tip: '', fee: '', shareMode: 'proportional' }
    });
    S.saveSession(d);

    var trip = S.createSession({ scenario: 'travel', title: 'Cox’s Bazar trip', people: ['Sifat', 'Kawsar', 'Jonaid', 'Rakib', 'Abir'] });
    var tid = function (n) { return trip.people.filter(function (p) { return p.name === n; })[0].id; };
    var tall = trip.people.map(function (p) { return p.id; });
    var mk = function (title, amount, payer, parts) {
      return { id: S.uid(), title: title, category: 'transport', amount: String(amount), payers: [{ personId: tid(payer), amount: '' }], multiPayer: false,
        participants: parts, splitMode: 'equal', shares: {}, percents: {}, exacts: {}, items: [], adjustments: [],
        extras: { servicePct: '', vatPct: '', discountType: 'flat', discountValue: '', tip: '', fee: '', shareMode: 'proportional' } };
    };
    trip.expenses.push(mk('Bus, going', 1200, 'Sifat', tall));
    trip.expenses.push(mk('Bus, return (Jonaid stayed)', 900, 'Rakib', tall.filter(function (x) { return x !== tid('Jonaid'); })));
    trip.expenses.push(mk('Toll', 150, 'Abir', tall));
    S.saveSession(trip);
    toast(t('toast.sample')); go('#/s/' + d.id + '/settle');
  }

  /* ---------- session ---------- */
  function sessionView(s, tab) {
    var calc = E.computeSession(s), sc = SC.get(s.scenario), n = s.people.length;
    var titleIn = h('input', { class: 'title-input', type: 'text', value: s.title, maxlength: 60, 'aria-label': t('new.name'), onchange: function (e) {
      var v = e.target.value.trim(); if (v) { s.title = v; S.saveSession(s); document.title = v + ' · Vara Koto'; } else e.target.value = s.title;
    } });
    var tabsBar = h('div', { class: 'tabs no-print', role: 'tablist' }, TABS.map(function (k) {
      return h('button', { class: 'tab', type: 'button', role: 'tab', 'aria-selected': String(tab === k), onclick: function () { setTab(s.id, k); } },
        t('tab.' + k), k === 'expenses' && s.expenses.length ? h('span', { class: 'count' }, I.fmtNum(s.expenses.length)) : null,
        k === 'people' ? h('span', { class: 'count' }, I.fmtNum(n)) : null);
    }));
    var body = tab === 'people' ? peopleTab(s) : tab === 'settle' ? settleTab(s, calc) : expensesTab(s, calc, sc);
    return h('main', { class: 'wrap session' },
      h('div', { class: 'session-head no-print' },
        h('a', { class: 'back', href: '#/', 'aria-label': t('top.home') }, '←'),
        h('span', { class: 'case-icon sm', 'aria-hidden': 'true' }, sc.icon), titleIn),
      h('div', { class: 'stats no-print' },
        stat(t('stat.total'), money(s, calc.grand)),
        stat(t('stat.avg'), money(s, n ? calc.grand / n : 0)),
        stat(t('stat.expenses'), I.fmtNum(s.expenses.length))),
      tabsBar, h('div', { class: 'tabpanel', role: 'tabpanel' }, body));
  }
  function stat(label, value) { return h('div', { class: 'stat' }, h('span', { class: 'stat-label' }, label), h('strong', { class: 'stat-value' }, value)); }

  /* ----- expenses tab ----- */
  function expensesTab(s, calc, sc) {
    var presets = sc.presets.length ? h('div', { class: 'quick' },
      h('span', { class: 'label' }, t('exp.quick')),
      h('div', { class: 'chips' }, sc.presets.map(function (p) {
        return h('button', { class: 'chip', type: 'button', onclick: function () { VK.editor.open(s, null, p); } },
          SC.catIcon(p.cat) + ' ' + t('preset.' + p.k));
      }))) : null;
    return h('div', null, presets,
      s.expenses.length
        ? h('ul', { class: 'exp-list' }, s.expenses.map(function (e) { return expenseRow(s, e, calc.results[e.id]); }))
        : h('p', { class: 'empty' }, t('exp.empty')),
      h('div', { class: 'addbar no-print' },
        h('button', { class: 'btn accent big', type: 'button', onclick: function () { VK.editor.open(s, null, null); } }, '+ ' + t('exp.add'))));
  }
  function expenseRow(s, e, r) {
    var payers = e.multiPayer ? e.payers.filter(function (p) { return E.num(p.amount) > 0; }) : e.payers;
    var meta = r.ok
      ? (payers.length > 1
        ? t('exp.metaMulti', { a: I.fmtNum(payers.length), n: I.fmtNum(r.participants.length) })
        : t('exp.meta', { payer: nameOf(s, payers[0] && payers[0].personId), n: I.fmtNum(r.participants.length) }))
      : t('exp.attention');
    return h('li', null, h('button', { class: 'exp-row' + (r.ok ? '' : ' bad'), type: 'button', onclick: function () { VK.editor.open(s, e.id); } },
      h('span', { class: 'exp-ico', 'aria-hidden': 'true' }, SC.catIcon(e.category)),
      h('span', { class: 'exp-main' }, h('span', { class: 'exp-title' }, e.title), h('span', { class: 'exp-meta' }, meta)),
      h('span', { class: 'exp-amt' }, money(s, r.total))));
  }

  /* ----- people tab ----- */
  function paysFor(e, id) {
    return e.multiPayer ? e.payers.some(function (p) { return p.personId === id && E.num(p.amount) > 0; })
      : !!(e.payers[0] && e.payers[0].personId === id);
  }
  function removePerson(s, p) {
    if (s.people.length <= 2) { toast(t('ppl.min')); return; }
    if (s.expenses.some(function (e) { return paysFor(e, p.id); })) { toast(t('ppl.cantRemove', { name: p.name })); return; }
    if (!window.confirm(t('ppl.confirmRemove', { name: p.name }))) return;
    update(s, function (ss) {
      ss.people = ss.people.filter(function (x) { return x.id !== p.id; });
      ss.expenses.forEach(function (e) {
        e.participants = e.participants.filter(function (x) { return x !== p.id; });
        (e.items || []).forEach(function (it) { it.assignees = (it.assignees || []).filter(function (x) { return x !== p.id; }); });
        ['shares', 'percents', 'exacts'].forEach(function (f) { if (e[f]) delete e[f][p.id]; });
        e.adjustments = (e.adjustments || []).filter(function (a) { return a.personId !== p.id; });
        e.payers = e.payers.filter(function (x) { return x.personId !== p.id; });
        if (!e.payers.length) e.payers = [{ personId: null, amount: '' }];
      });
      if (ss.settings.hub === p.id) ss.settings.hub = null;
      if (ss.lastPayer === p.id) ss.lastPayer = null;
    });
  }
  function peopleTab(s) {
    var addIn = h('input', { type: 'text', placeholder: t('ppl.addPh'), maxlength: 30, 'aria-label': t('ppl.addPh'), onkeydown: function (e) { if (e.key === 'Enter') { e.preventDefault(); add(addIn.value); } } });
    function add(name) {
      name = String(name || '').trim(); if (!name) return;
      if (s.people.some(function (p) { return p.name.toLowerCase() === name.toLowerCase(); })) { toast(t('ppl.exists')); return; }
      S.addFriend(name);
      update(s, function (ss) { S.addPerson(ss, name); });
    }
    var inSession = s.people.map(function (p) { return p.name.toLowerCase(); });
    var saved = S.getFriends().filter(function (f) { return inSession.indexOf(f.toLowerCase()) < 0; });
    return h('div', null,
      h('ul', { class: 'people-list' }, s.people.map(function (p) {
        return h('li', { class: 'person-row' }, avatar(p, 34),
          h('input', { type: 'text', value: p.name, maxlength: 30, 'aria-label': t('ppl.rename'), onchange: function (e) {
            var v = e.target.value.trim();
            var dup = s.people.some(function (o) { return o.id !== p.id && o.name.toLowerCase() === v.toLowerCase(); });
            if (!v || dup) { if (dup) toast(t('ppl.exists')); e.target.value = p.name; return; }
            update(s, function () { p.name = v; });
          } }),
          h('button', { class: 'mini danger', type: 'button', onclick: function () { removePerson(s, p); } }, t('common.remove')));
      })),
      h('div', { class: 'combo add-person' }, addIn, h('button', { class: 'btn', type: 'button', onclick: function () { add(addIn.value); } }, t('common.add'))),
      h('p', { class: 'hint' }, t('ppl.hint')),
      saved.length ? h('div', { class: 'field' }, h('span', { class: 'label' }, t('ppl.saved')),
        h('div', { class: 'chips' }, saved.map(function (f) { return h('button', { class: 'chip', type: 'button', onclick: function () { add(f); } }, '+ ' + f); }))) : null,
      h('div', { class: 'card settings' },
        h('h3', null, t('set.title')),
        h('div', { class: 'grid2' },
          h('label', { class: 'field' }, h('span', { class: 'label' }, t('set.currency')),
            h('input', { type: 'text', value: s.currency, maxlength: 3, onchange: function (e) { update(s, function (ss) { ss.currency = e.target.value.trim() || '৳'; }); } })),
          h('div', { class: 'field' }, h('span', { class: 'label' }, t('set.rounding')),
            h('div', { class: 'seg', role: 'group', 'aria-label': t('set.rounding') }, [['unit', t('set.roundUnit')], ['exact', t('set.roundExact')]].map(function (o) {
              return h('button', { type: 'button', 'aria-pressed': String(s.settings.rounding === o[0]), onclick: function () { update(s, function (ss) { ss.settings.rounding = o[0]; }); } }, o[1]);
            }))))));
  }

  /* ----- settle tab ----- */
  function getSettlements(s, calc) {
    if (s.settings.settleMode === 'hub') {
      var hub = s.people.some(function (p) { return p.id === s.settings.hub; }) ? s.settings.hub : s.people[0].id;
      return E.settle.hub(calc.net, hub);
    }
    return E.settle.fewest(calc.net);
  }
  function payKey(x) { return x.from + '>' + x.to + ':' + x.amount; }

  function settleTab(s, calc) {
    if (!s.expenses.length) return h('p', { class: 'empty' }, t('st.noExpenses'));
    var pays = getSettlements(s, calc);
    var done = pays.filter(function (x) { return s.paid[payKey(x)]; }).length;
    var hub = s.settings.settleMode === 'hub';
    var hubId = s.people.some(function (p) { return p.id === s.settings.hub; }) ? s.settings.hub : s.people[0].id;

    var ticket = h('section', { class: 'ticket', 'aria-label': t('tab.settle') },
      h('div', { class: 'ticket-head' },
        h('div', null, h('h2', null, s.title), h('p', null, I.fmtDate(s.createdAt))),
        h('div', { class: 'ticket-total' }, h('span', null, t('tk.total')), h('strong', null, money(s, calc.grand)))),
      h('div', { class: 'ticket-body' },
        calc.invalid.length ? h('p', { class: 'msgs warn solo' }, t('st.invalid', { n: I.fmtNum(calc.invalid.length) })) : null,
        h('div', { class: 'scroll-x' }, h('table', { class: 'ledger' },
          h('thead', null, h('tr', null, h('th', { scope: 'col' }, t('csv.person')), h('th', { scope: 'col', class: 'num' }, t('tk.paid')), h('th', { scope: 'col', class: 'num' }, t('tk.share')), h('th', { scope: 'col', class: 'num' }, t('tk.balance')))),
          h('tbody', null, s.people.map(function (p) {
            var net = calc.net[p.id];
            var cls = net > 0.004 ? 'get' : net < -0.004 ? 'owe' : 'even';
            var txt = signed(s, net);
            return h('tr', null,
              h('th', { scope: 'row' }, h('span', { class: 'who' }, avatar(p, 24), p.name)),
              h('td', { class: 'num' }, money(s, calc.paid[p.id])),
              h('td', { class: 'num' }, money(s, calc.owed[p.id])),
              h('td', { class: 'num bal ' + cls }, h('span', { class: 'sr-only' }, net > 0.004 ? t('tk.gets') + ' ' : net < -0.004 ? t('tk.owes') + ' ' : ''), txt));
          })))),
        h('div', { class: 'tear', 'aria-hidden': 'true' }),
        h('h3', null, t('st.who')),
        h('div', { class: 'no-print' },
          h('div', { class: 'seg', role: 'group', 'aria-label': t('st.who') },
            h('button', { type: 'button', 'aria-pressed': String(!hub), onclick: function () { update(s, function (ss) { ss.settings.settleMode = 'fewest'; }); } }, t('st.fewest')),
            h('button', { type: 'button', 'aria-pressed': String(hub), onclick: function () { update(s, function (ss) { ss.settings.settleMode = 'hub'; }); } }, t('st.hub'))),
          h('p', { class: 'hint' }, hub ? t('st.hubHint') : t('st.fewestHint')),
          hub ? h('label', { class: 'field inline-field' }, h('span', { class: 'label' }, t('st.collector')),
            h('select', { value: hubId, onchange: function (e) { update(s, function (ss) { ss.settings.hub = e.target.value; }); } },
              s.people.map(function (p) { return h('option', { value: p.id }, p.name); }))) : null),
        pays.length ? h('div', null,
          h('ul', { class: 'pay-list' }, pays.map(function (x) {
            var key = payKey(x), isDone = !!s.paid[key];
            return h('li', { class: isDone ? 'done' : '' }, h('label', null,
              h('input', { type: 'checkbox', checked: isDone, 'aria-label': t('st.paidBox', { from: nameOf(s, x.from), to: nameOf(s, x.to) }), onchange: function (e) {
                update(s, function (ss) { if (e.target.checked) ss.paid[key] = true; else delete ss.paid[key]; });
              } }),
              h('span', { class: 'pay-text' }, t('st.pays', { from: nameOf(s, x.from), to: nameOf(s, x.to) })),
              h('strong', { class: 'pay-amt' }, money(s, x.amount))));
          })),
          h('p', { class: 'hint progress' }, t('st.done', { done: I.fmtNum(done), all: I.fmtNum(pays.length) })))
          : h('p', { class: 'empty small' }, t('st.none'))));

    var text = X.text(s, calc, pays);
    var share = h('section', { class: 'card no-print' }, h('h3', null, t('st.share')),
      h('div', { class: 'share-row' },
        h('button', { class: 'btn', type: 'button', onclick: function () {
          Promise.resolve(X.copyText(text)).then(function (ok) { toast(ok ? t('toast.copied') : t('toast.copyFail')); });
        } }, t('sh.copy')),
        h('button', { class: 'btn', type: 'button', onclick: function () { X.whatsapp(text); } }, t('sh.whatsapp')),
        h('button', { class: 'btn', type: 'button', onclick: function () {
          X.shareOrDownloadImage(s, calc, pays).then(function (r) { if (r === 'saved') toast(t('toast.imageSaved')); });
        } }, t('sh.image')),
        h('button', { class: 'btn', type: 'button', onclick: function () { window.print(); } }, t('sh.print')),
        h('button', { class: 'btn', type: 'button', onclick: function () {
          ui.download('vara-koto-' + s.id + '.csv', 'text/csv;charset=utf-8', X.csv(s, calc)); toast(t('toast.csvSaved'));
        } }, t('sh.csv'))));

    return h('div', null, ticket, share, categoryBars(s, calc), detailList(s, calc));
  }

  function categoryBars(s, calc) {
    var keys = Object.keys(calc.cats).sort(function (a, b) { return calc.cats[b] - calc.cats[a]; });
    if (keys.length < 2) return null;
    var max = calc.cats[keys[0]] || 1;
    return h('section', { class: 'card no-print' }, h('h3', null, t('st.categories')),
      h('ul', { class: 'bars' }, keys.map(function (k) {
        return h('li', null, h('span', { class: 'bar-label' }, SC.catIcon(k) + ' ' + t('cat.' + k)),
          h('span', { class: 'bar-track' }, h('span', { class: 'bar-fill', style: 'width:' + Math.max(3, Math.round(calc.cats[k] / max * 100)) + '%' })),
          h('span', { class: 'bar-val' }, money(s, calc.cats[k])));
      })));
  }

  var DETAIL_KEYS = [['base', 'dl.base'], ['service', 'dl.service'], ['vat', 'dl.vat'], ['discount', 'dl.discount'], ['tip', 'dl.tip'], ['fee', 'dl.fee'], ['rounding', 'dl.rounding']];
  function detailList(s, calc) {
    return h('section', { class: 'details-block' }, h('h3', null, t('st.details')),
      s.people.map(function (p) {
        var lines = calc.lines[p.id], net = calc.net[p.id];
        return h('details', { class: 'person-detail' },
          h('summary', null, h('span', { class: 'who' }, avatar(p, 26), p.name), h('strong', null, money(s, calc.owed[p.id]))),
          lines.length ? h('ul', { class: 'lines' }, lines.map(function (ln) {
            var parts = DETAIL_KEYS.filter(function (k) { return Math.abs(ln.detail[k[0]]) >= 0.005; }).map(function (k) {
              var v = ln.detail[k[0]];
              return t(k[1]) + ' ' + (v < 0 ? '−' : '') + money(s, Math.abs(v));
            });
            return h('li', null, h('span', { class: 'line-title' }, SC.catIcon(ln.category) + ' ' + ln.title, parts.length > 1 ? h('small', null, parts.join(', ')) : null),
              h('strong', null, money(s, ln.owed)));
          })) : null,
          h('p', { class: 'line-total' }, h('span', null, t('dl.total')), h('strong', null, money(s, calc.owed[p.id]))),
          h('p', { class: 'line-total muted' }, h('span', null, t('tk.paid')), h('strong', null, money(s, calc.paid[p.id]))),
          h('p', { class: 'line-total bal ' + (net > 0.004 ? 'get' : net < -0.004 ? 'owe' : 'even') }, h('span', null, t('tk.balance')),
            h('strong', null, signed(s, net))));
      }));
  }

  window.addEventListener('beforeprint', function () {
    Array.prototype.forEach.call(document.querySelectorAll('details.person-detail'), function (d) { d.open = true; });
  });

  /* ---------- start ---------- */
  render();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
