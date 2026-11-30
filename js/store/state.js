(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  const MAX_HISTORY = 35;

  const state = {
    prefs: { lang: 'en', banglaDigits: false, theme: 'light' },
    view: 'home', // 'home' | 'session'
    activeTab: 'expenses', // 'setup' | 'expenses' | 'summary' | 'invoice'
    sessions: [],
    customTemplates: [],
    currentSession: null,
    undoStack: [],
    redoStack: [],
    searchQuery: '',
    filterScenario: 'all',
    invoiceFilterPerson: 'all',
    lastSavedAt: null
  };

  const listeners = [];

  function subscribe(fn) {
    listeners.push(fn);
  }

  function notify() {
    listeners.forEach((fn) => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  function init() {
    state.prefs = VK.storage.loadPrefs();
    state.sessions = VK.storage.loadSessions();
    state.customTemplates = VK.storage.loadCustomTemplates();
    applyTheme(state.prefs.theme);
    notify();
  }

  function applyTheme(theme) {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    }
  }

  function setPrefs(patch) {
    state.prefs = Object.assign({}, state.prefs, patch);
    VK.storage.savePrefs(state.prefs);
    applyTheme(state.prefs.theme);
    notify();
  }

  function t(key) {
    const dict = (VK.i18nData && VK.i18nData[state.prefs.lang]) || (VK.i18nData && VK.i18nData.en) || {};
    return dict[key] !== undefined ? dict[key] : key;
  }

  function fmt(amount, options) {
    const cur = state.currentSession ? state.currentSession.currency : 'BDT';
    return VK.currency.formatMoney(amount, cur, Object.assign({
      banglaDigits: state.prefs.banglaDigits
    }, options || {}));
  }

  function fmtNum(amount, options) {
    return VK.currency.formatNumber(amount, Object.assign({
      banglaDigits: state.prefs.banglaDigits
    }, options || {}));
  }

  function openSession(session, initialTab) {
    state.currentSession = VK.sanitize.deepClone(session);
    state.undoStack = [];
    state.redoStack = [];
    state.view = 'session';
    state.activeTab = initialTab || 'expenses';
    state.invoiceFilterPerson = 'all';
    persistCurrent();
    notify();
  }

  function goHome() {
    state.view = 'home';
    state.sessions = VK.storage.loadSessions();
    state.customTemplates = VK.storage.loadCustomTemplates();
    notify();
  }

  function setTab(tab) {
    state.activeTab = tab;
    notify();
  }

  function mutateSession(mutatorFn, skipHistory) {
    if (!state.currentSession) return;
    if (!skipHistory) {
      state.undoStack.push(VK.sanitize.deepClone(state.currentSession));
      if (state.undoStack.length > MAX_HISTORY) state.undoStack.shift();
      state.redoStack = [];
    }
    mutatorFn(state.currentSession);
    persistCurrent();
    notify();
  }

  function persistCurrent() {
    if (!state.currentSession) return;
    state.sessions = VK.storage.upsertSession(state.currentSession);
    state.lastSavedAt = Date.now();
  }

  function undo() {
    if (state.undoStack.length === 0 || !state.currentSession) return;
    state.redoStack.push(VK.sanitize.deepClone(state.currentSession));
    state.currentSession = state.undoStack.pop();
    persistCurrent();
    notify();
  }

  function redo() {
    if (state.redoStack.length === 0 || !state.currentSession) return;
    state.undoStack.push(VK.sanitize.deepClone(state.currentSession));
    state.currentSession = state.redoStack.pop();
    persistCurrent();
    notify();
  }

  function deleteSavedSession(sessionId) {
    state.sessions = VK.storage.deleteSession(sessionId);
    if (state.currentSession && state.currentSession.id === sessionId) {
      state.currentSession = null;
      state.view = 'home';
    }
    notify();
  }

  function duplicateSavedSession(sessionId) {
    const found = state.sessions.find((s) => s.id === sessionId);
    if (!found) return;
    const copy = VK.sanitize.deepClone(found);
    copy.id = VK.sanitize.generateId('sess');
    copy.title = `${copy.title} (Copy)`;
    copy.createdAt = VK.sanitize.todayISO();
    copy.payments = [];
    state.sessions = VK.storage.upsertSession(copy);
    notify();
  }

  function saveCurrentAsTemplate() {
    if (!state.currentSession) return;
    state.customTemplates = VK.storage.saveCustomTemplate(state.currentSession);
    notify();
  }

  function deleteTemplate(tplId) {
    state.customTemplates = VK.storage.deleteCustomTemplate(tplId);
    notify();
  }

  const api = {
    state,
    subscribe,
    notify,
    init,
    setPrefs,
    t,
    fmt,
    fmtNum,
    openSession,
    goHome,
    setTab,
    mutateSession,
    undo,
    redo,
    deleteSavedSession,
    duplicateSavedSession,
    saveCurrentAsTemplate,
    deleteTemplate
  };

  VK.store = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
