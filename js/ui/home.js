(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function renderHome(state) {
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;
    const isBn = state.prefs.lang === 'bn';

    const scenarioCards = VK.templates.SCENARIOS.map((sc) => {
      const name = isBn ? sc.nameBn : sc.name;
      const desc = isBn ? sc.descBn : sc.desc;
      return `
        <button class="scenario-card" data-action="new-scenario" data-scenario="${esc(sc.id)}" style="--accent:${esc(sc.accent)}">
          <div class="scenario-icon">${sc.icon}</div>
          <div class="scenario-info">
            <div class="scenario-name">${esc(name)}</div>
            <div class="scenario-desc">${esc(desc)}</div>
          </div>
        </button>
      `;
    }).join('');

    const q = (state.searchQuery || '').trim().toLowerCase();
    const fSc = state.filterScenario || 'all';
    const filteredSessions = state.sessions.filter((s) => {
      if (fSc !== 'all' && s.scenario !== fSc) return false;
      if (q && !(s.title || '').toLowerCase().includes(q)) return false;
      return true;
    });

    const sessionsHtml = filteredSessions.length === 0
      ? `<div class="empty-state">${esc(t('noSessions'))}</div>`
      : filteredSessions.map((s) => {
          const sc = VK.templates.getScenario(s.scenario);
          const calc = VK.calculator.calcSession(s);
          const totalStr = VK.currency.formatMoney(calc.grandTotal, s.currency, { banglaDigits: state.prefs.banglaDigits });
          const settled = calc.transfers.length === 0 && calc.grandTotal > 0;
          return `
            <div class="session-row" data-session-id="${esc(s.id)}">
              <div class="session-main" data-action="open-session" data-id="${esc(s.id)}">
                <div class="session-badge" style="background:${esc(sc.accent)}20;color:${esc(sc.accent)}">${sc.icon}</div>
                <div class="session-meta">
                  <div class="session-title">${esc(s.title)} ${settled ? `<span class="pill pill-success">${esc(t('settled'))}</span>` : ''}</div>
                  <div class="session-sub">
                    <span>${esc(s.createdAt || '')}</span>
                    <span>•</span>
                    <span>${s.people.length} ${esc(t('totalPeople'))}</span>
                    <span>•</span>
                    <span>${s.expenses.length} ${esc(t('expensesTitle'))}</span>
                  </div>
                </div>
                <div class="session-total">${esc(totalStr)}</div>
              </div>
              <div class="session-actions">
                <button class="icon-btn" title="${esc(t('duplicate'))}" data-action="dup-session" data-id="${esc(s.id)}">📋</button>
                <button class="icon-btn danger" title="${esc(t('delete'))}" data-action="del-session" data-id="${esc(s.id)}">🗑️</button>
              </div>
            </div>
          `;
        }).join('');

    const customTemplatesHtml = state.customTemplates.length > 0
      ? `
        <section class="card section-block">
          <div class="section-head">
            <h2>⭐ ${esc(t('customTemplates'))}</h2>
          </div>
          <div class="template-chips">
            ${state.customTemplates.map((tpl) => {
              const sc = VK.templates.getScenario(tpl.scenario);
              return `
                <div class="tpl-chip">
                  <button class="tpl-chip-main" data-action="use-template" data-id="${esc(tpl.id)}">
                    <span>${sc.icon}</span>
                    <span>${esc(tpl.title)}</span>
                  </button>
                  <button class="tpl-chip-del" data-action="del-template" data-id="${esc(tpl.id)}" title="${esc(t('delete'))}">×</button>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `
      : '';

    const scenarioOptions = VK.templates.SCENARIOS.map((sc) =>
      `<option value="${esc(sc.id)}" ${fSc === sc.id ? 'selected' : ''}>${sc.icon} ${esc(isBn ? sc.nameBn : sc.name)}</option>`
    ).join('');

    return `
      <div class="home-view">
        <section class="hero-banner">
          <div class="hero-text">
            <h1>${esc(t('appName'))}</h1>
            <p>${esc(t('appTagline'))}</p>
          </div>
          <div class="hero-demos">
            <button class="btn btn-light" data-action="demo-restaurant">🍽️ ${esc(t('demoRestaurant'))}</button>
            <button class="btn btn-light" data-action="demo-travel">🚌 ${esc(t('demoTravel'))}</button>
            <label class="btn btn-outline-light file-btn">
              📂 ${esc(t('importJson'))}
              <input type="file" accept=".json,application/json" id="importJsonInput" hidden />
            </label>
          </div>
        </section>

        <section class="card section-block">
          <div class="section-head">
            <div>
              <h2>${esc(t('scenariosTitle'))}</h2>
              <p class="muted">${esc(t('scenariosSubtitle'))}</p>
            </div>
          </div>
          <div class="scenario-grid">${scenarioCards}</div>
        </section>

        ${customTemplatesHtml}

        <section class="card section-block">
          <div class="section-head wrap">
            <h2>🕒 ${esc(t('recentSessions'))}</h2>
            <div class="filter-bar">
              <input type="search" id="sessionSearchInput" class="input sm" placeholder="${esc(t('searchSessions'))}" value="${esc(state.searchQuery || '')}" />
              <select id="sessionScenarioFilter" class="input sm">
                <option value="all">${esc(t('allScenarios'))}</option>
                ${scenarioOptions}
              </select>
            </div>
          </div>
          <div class="sessions-list">${sessionsHtml}</div>
        </section>
      </div>
    `;
  }

  VK.uiHome = { renderHome };
})(typeof window !== 'undefined' ? window : globalThis);
