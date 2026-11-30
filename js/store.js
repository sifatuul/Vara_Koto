/* Storage: sessions, saved friends and preferences, kept in localStorage. */
(function () {
  'use strict';
  var VK = window.VK = window.VK || {};
  var KEY = 'varakoto.v2';
  var COLORS = ['#0E7C66', '#C2410C', '#1D4ED8', '#9333EA', '#BE185D', '#A16207', '#0F766E', '#4D7C0F', '#B91C1C', '#475569'];

  var data = {
    sessions: {},
    friends: ['Sifat', 'Kawsar', 'Jonaid', 'Rakib', 'Abir'],
    prefs: { lang: null, theme: null }
  };
  var timer = null;

  function uid() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          data.sessions = p.sessions || {};
          if (Array.isArray(p.friends)) data.friends = p.friends;
          data.prefs = Object.assign({ lang: null, theme: null }, p.prefs || {});
        }
      }
    } catch (e) { /* storage blocked or corrupt: start fresh in memory */ }
  }
  function flush() {
    clearTimeout(timer); timer = null;
    try { localStorage.setItem(KEY, JSON.stringify(data)); VK.storageError = false; }
    catch (e) { VK.storageError = true; }
  }
  function save() { clearTimeout(timer); timer = setTimeout(flush, 120); }

  function colorFor(i) { return COLORS[i % COLORS.length]; }

  function makePerson(name, index) { return { id: uid(), name: name, color: colorFor(index) }; }

  function createSession(o) {
    var now = Date.now();
    var s = {
      id: uid(), title: o.title, scenario: o.scenario, createdAt: now, updatedAt: now,
      currency: '৳', settings: { rounding: 'unit', settleMode: 'fewest', hub: null },
      people: o.people.map(function (n, i) { return makePerson(n, i); }),
      expenses: [], paid: {}, lastPayer: null
    };
    data.sessions[s.id] = s; save();
    return s;
  }
  function getSession(id) { return data.sessions[id] || null; }
  function saveSession(s) { s.updatedAt = Date.now(); data.sessions[s.id] = s; save(); }
  function deleteSession(id) { delete data.sessions[id]; save(); }
  function listSessions() {
    return Object.keys(data.sessions).map(function (k) { return data.sessions[k]; })
      .sort(function (a, b) { return b.updatedAt - a.updatedAt; });
  }
  function duplicateSession(id, suffix) {
    var src = data.sessions[id]; if (!src) return null;
    var c = JSON.parse(JSON.stringify(src));
    var map = {};
    c.people.forEach(function (p) { var n = uid(); map[p.id] = n; p.id = n; });
    var m = function (x) { return map[x] || x; };
    c.expenses.forEach(function (e) {
      e.id = uid();
      e.participants = e.participants.map(m);
      e.payers.forEach(function (p) { p.personId = m(p.personId); });
      ['shares', 'percents', 'exacts'].forEach(function (f) {
        var o = {}; Object.keys(e[f] || {}).forEach(function (k) { o[m(k)] = e[f][k]; }); e[f] = o;
      });
      (e.items || []).forEach(function (it) { it.id = uid(); it.assignees = (it.assignees || []).map(m); });
      (e.adjustments || []).forEach(function (a) { a.personId = m(a.personId); });
    });
    if (c.lastPayer) c.lastPayer = m(c.lastPayer);
    if (c.settings.hub) c.settings.hub = m(c.settings.hub);
    c.id = uid(); c.title = c.title + suffix; c.paid = {}; c.createdAt = c.updatedAt = Date.now();
    data.sessions[c.id] = c; save();
    return c;
  }

  function getFriends() { return data.friends.slice(); }
  function addFriend(name) {
    name = String(name || '').trim();
    if (!name) return null;
    var low = name.toLowerCase();
    var found = data.friends.filter(function (f) { return f.toLowerCase() === low; })[0];
    if (found) return found;
    data.friends.push(name); save();
    return name;
  }
  function removeFriend(name) {
    data.friends = data.friends.filter(function (f) { return f !== name; }); save();
  }

  function addPerson(s, name) {
    var p = makePerson(name, s.people.length);
    s.people.push(p);
    return p;
  }

  function getPrefs() { return data.prefs; }
  function setPref(k, v) { data.prefs[k] = v; save(); }

  function exportAll() { return JSON.stringify({ app: 'vara-koto', version: 2, exportedAt: new Date().toISOString(), data: data }, null, 2); }
  function importAll(text) {
    var p = JSON.parse(text);
    if (!p || p.app !== 'vara-koto' || !p.data || typeof p.data.sessions !== 'object') throw new Error('bad backup');
    var n = 0;
    Object.keys(p.data.sessions).forEach(function (id) {
      var s = p.data.sessions[id];
      if (!s || !Array.isArray(s.people) || !Array.isArray(s.expenses)) return;
      var mine = data.sessions[id];
      if (!mine || (s.updatedAt || 0) > (mine.updatedAt || 0)) { data.sessions[id] = s; n++; }
    });
    (p.data.friends || []).forEach(addFriend);
    flush();
    return n;
  }

  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  load();

  VK.store = {
    uid: uid, createSession: createSession, getSession: getSession, saveSession: saveSession,
    deleteSession: deleteSession, listSessions: listSessions, duplicateSession: duplicateSession,
    getFriends: getFriends, addFriend: addFriend, removeFriend: removeFriend, addPerson: addPerson,
    getPrefs: getPrefs, setPref: setPref, exportAll: exportAll, importAll: importAll, flush: flush
  };
})();
