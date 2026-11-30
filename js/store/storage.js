(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  const KEYS = {
    SESSIONS: 'varakoto_pro_sessions_v1',
    TEMPLATES: 'varakoto_pro_templates_v1',
    PREFS: 'varakoto_pro_prefs_v1',
    LAST_GROUP: 'varakoto_pro_last_group_v1'
  };

  function safeRead(key, fallback) {
    try {
      const raw = root.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      root.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadPrefs() {
    return Object.assign(
      { lang: 'en', banglaDigits: false, theme: 'light' },
      safeRead(KEYS.PREFS, {})
    );
  }

  function savePrefs(prefs) {
    return safeWrite(KEYS.PREFS, prefs);
  }

  function loadSessions() {
    const list = safeRead(KEYS.SESSIONS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveSessions(sessions) {
    return safeWrite(KEYS.SESSIONS, sessions);
  }

  function upsertSession(session) {
    const sessions = loadSessions();
    const copy = VK.sanitize.deepClone(session);
    copy.updatedAt = new Date().toISOString();
    const idx = sessions.findIndex((s) => s.id === copy.id);
    if (idx >= 0) {
      sessions[idx] = copy;
    } else {
      sessions.unshift(copy);
    }
    // Keep most recent first
    sessions.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    saveSessions(sessions);
    if (copy.people && copy.people.length > 0) {
      saveLastGroup(copy.people);
    }
    return sessions;
  }

  function deleteSession(sessionId) {
    const sessions = loadSessions().filter((s) => s.id !== sessionId);
    saveSessions(sessions);
    return sessions;
  }

  function loadLastGroup() {
    const g = safeRead(KEYS.LAST_GROUP, []);
    return Array.isArray(g) ? g : [];
  }

  function saveLastGroup(people) {
    const clean = (people || []).map((p) => ({
      name: p.name,
      color: p.color,
      weight: p.weight || 1,
      walletProvider: p.walletProvider || '',
      walletNumber: p.walletNumber || ''
    }));
    return safeWrite(KEYS.LAST_GROUP, clean);
  }

  function loadCustomTemplates() {
    const t = safeRead(KEYS.TEMPLATES, []);
    return Array.isArray(t) ? t : [];
  }

  function saveCustomTemplate(session) {
    const list = loadCustomTemplates();
    const tpl = VK.sanitize.deepClone(session);
    tpl.id = VK.sanitize.generateId('tpl');
    tpl.savedAt = new Date().toISOString();
    list.unshift(tpl);
    safeWrite(KEYS.TEMPLATES, list.slice(0, 20));
    return list;
  }

  function deleteCustomTemplate(tplId) {
    const list = loadCustomTemplates().filter((t) => t.id !== tplId);
    safeWrite(KEYS.TEMPLATES, list);
    return list;
  }

  const api = {
    loadPrefs,
    savePrefs,
    loadSessions,
    saveSessions,
    upsertSession,
    deleteSession,
    loadLastGroup,
    saveLastGroup,
    loadCustomTemplates,
    saveCustomTemplate,
    deleteCustomTemplate
  };

  VK.storage = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
