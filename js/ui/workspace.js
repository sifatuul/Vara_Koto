(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function renderWorkspace(state) {
    const session = state.currentSession;
    if (!session) return '';

    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;
    const sc = VK.templates.getScenario(session.scenario);
    const calc = VK.calculator.calcSession(session);
    const names = VK.sanitize.disambiguatePeople(session.people);

    let tabContent = '';
    if (state.activeTab === 'setup') {
      tabContent = renderSetupTab(session, state, names);
    } else if (state.activeTab === 'expenses') {
      tabContent = renderExpensesTab(session, calc, state, sc, names);
    } else if (state.activeTab === 'summary') {
      tabContent = renderSummaryTab(session, calc, state, names);
    } else if (state.activeTab === 'invoice') {
      tabContent = VK.uiInvoice.renderInvoiceTab(session, calc, state, names);
    }

    const warningsHtml = calc.warnings.length > 0
      ? `
        <div class="alert-box warn">
          <strong>⚠️ ${esc(t('warningsTitle'))}</strong>
          <ul>${calc.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
        </div>
      `
      : '';

    return `
      <div class="workspace-view">
        <div class="session-topbar">
          <div class="topbar-left">
            <button class="btn btn-ghost sm" data-action="go-home">← ${esc(t('backHome'))}</button>
            <div class="topbar-title-wrap">
              <span class="topbar-icon">${sc.icon}</span>
              <input type="text" class="inline-title-input" id="sessionTitleQuick" value="${esc(session.title)}" aria-label="${esc(t('sessionTitle'))}" />
            </div>
          </div>
          <div class="topbar-right">
            <span class="saved-indicator">✓ ${esc(t('saved'))}</span>
            <button class="btn btn-ghost sm" data-action="undo" ${state.undoStack.length === 0 ? 'disabled' : ''} title="${esc(t('undo'))}">↩️</button>
            <button class="btn btn-ghost sm" data-action="redo" ${state.redoStack.length === 0 ? 'disabled' : ''} title="${esc(t('redo'))}">↪️</button>
            <button class="btn btn-ghost sm" data-action="save-template" title="${esc(t('saveTemplate'))}">⭐</button>
          </div>
        </div>

        <div class="live-strip">
          <div class="live-stat">
            <span class="live-label">${esc(t('totalExpense'))}</span>
            <strong class="live-val">${esc(VK.store.fmt(calc.grandTotal))}</strong>
          </div>
          <div class="live-stat">
            <span class="live-label">${esc(t('totalPeople'))}</span>
            <strong class="live-val">${esc(VK.store.fmtNum(session.people.length, { decimals: 0 }))}</strong>
          </div>
          <div class="live-stat">
            <span class="live-label">${esc(t('perPersonAvg'))}</span>
            <strong class="live-val">${esc(VK.store.fmt(session.people.length ? calc.grandTotal / session.people.length : 0))}</strong>
          </div>
          ${calc.totalDeposits > 0 ? `
            <div class="live-stat">
              <span class="live-label">${esc(t('poolSurplus'))}</span>
              <strong class="live-val ${calc.poolSurplus >= 0 ? 'text-pos' : 'text-neg'}">${esc(VK.store.fmt(calc.poolSurplus, { showPlus: true }))}</strong>
            </div>
          ` : ''}
        </div>

        <div class="tab-bar" role="tablist">
          <button class="tab-btn ${state.activeTab === 'setup' ? 'active' : ''}" data-action="set-tab" data-tab="setup">👥 ${esc(t('tabSetup'))}</button>
          <button class="tab-btn ${state.activeTab === 'expenses' ? 'active' : ''}" data-action="set-tab" data-tab="expenses">🧾 ${esc(t('tabExpenses'))} <span class="badge">${session.expenses.length}</span></button>
          <button class="tab-btn ${state.activeTab === 'summary' ? 'active' : ''}" data-action="set-tab" data-tab="summary">📊 ${esc(t('tabSummary'))}</button>
          <button class="tab-btn ${state.activeTab === 'invoice' ? 'active' : ''}" data-action="set-tab" data-tab="invoice">💸 ${esc(t('tabInvoice'))}</button>
        </div>

        ${warningsHtml}
        <div class="tab-panel">${tabContent}</div>
      </div>
    `;
  }

  function renderSetupTab(session, state, names) {
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;
    const lastGroup = VK.storage.loadLastGroup();
    const curOpts = Object.keys(VK.currency.CURRENCIES).map((code) => {
      const c = VK.currency.CURRENCIES[code];
      return `<option value="${esc(code)}" ${session.currency === code ? 'selected' : ''}>${esc(c.symbol)} ${esc(code)} — ${esc(state.prefs.lang === 'bn' ? c.nameBn : c.name)}</option>`;
    }).join('');

    const peopleHtml = session.people.map((p) => {
      const walletBadge = p.walletNumber
        ? `<span class="mini-tag">${esc(p.walletProvider || 'Wallet')}: ${esc(p.walletNumber)}</span>`
        : '';
      const weightBadge = p.weight && p.weight !== 1
        ? `<span class="mini-tag">×${esc(p.weight)}</span>`
        : '';
      const depBadge = p.deposit > 0
        ? `<span class="mini-tag success">+${esc(VK.store.fmt(p.deposit))}</span>`
        : '';

      return `
        <div class="person-chip-card">
          <div class="avatar" style="background:${esc(p.color)}">${esc(VK.sanitize.getInitials(p.name))}</div>
          <div class="person-chip-info">
            <div class="person-chip-name">${esc(names[p.id])}</div>
            <div class="person-chip-tags">${weightBadge}${walletBadge}${depBadge}</div>
          </div>
          <div class="person-chip-actions">
            <button class="icon-btn" data-action="edit-person" data-id="${esc(p.id)}" title="${esc(t('editPerson'))}">✏️</button>
            <button class="icon-btn danger" data-action="remove-person" data-id="${esc(p.id)}" title="${esc(t('deletePerson'))}">×</button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="setup-grid">
        <section class="card">
          <h3>⚙️ ${esc(t('tabSetup'))}</h3>
          <div class="form-grid">
            <label class="field">
              <span>${esc(t('sessionTitle'))}</span>
              <input type="text" class="input" id="setupTitle" value="${esc(session.title)}" />
            </label>
            <label class="field">
              <span>${esc(t('sessionDate'))}</span>
              <input type="date" class="input" id="setupDate" value="${esc(session.createdAt || '')}" />
            </label>
            <label class="field">
              <span>${esc(t('currency'))}</span>
              <select class="input" id="setupCurrency">${curOpts}</select>
            </label>
            <label class="field">
              <span>${esc(t('rounding'))}</span>
              <select class="input" id="setupRounding">
                <option value="0.01" ${Number(session.roundingStep) === 0.01 ? 'selected' : ''}>${esc(t('roundExact'))}</option>
                <option value="1" ${Number(session.roundingStep) === 1 ? 'selected' : ''}>${esc(t('round1'))}</option>
                <option value="5" ${Number(session.roundingStep) === 5 ? 'selected' : ''}>${esc(t('round5'))}</option>
                <option value="10" ${Number(session.roundingStep) === 10 ? 'selected' : ''}>${esc(t('round10'))}</option>
              </select>
            </label>
          </div>
        </section>

        <section class="card">
          <div class="section-head wrap">
            <h3>👥 ${esc(t('peopleTitle'))} (${session.people.length})</h3>
            ${lastGroup.length > 0 ? `<button class="btn btn-ghost sm" data-action="load-last-group">🔄 ${esc(t('loadLastGroup'))}</button>` : ''}
          </div>
          <form class="add-person-bar" id="quickAddPersonForm">
            <input type="text" class="input" id="quickPersonName" placeholder="${esc(t('personNamePlaceholder'))}" required />
            <button type="submit" class="btn btn-primary">${esc(t('addPerson'))}</button>
          </form>
          <div class="people-list">${peopleHtml}</div>
        </section>
      </div>
    `;
  }

  function renderExpensesTab(session, calc, state, sc, names) {
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;

    let quickWidget = '';

    // Dedicated inline Restaurant / Item-wise quick grid
    const primaryItemExp = session.expenses.find((e) => e.splitMode === 'items');
    if (sc.showRestaurantGrid && primaryItemExp) {
      quickWidget += renderQuickRestaurantGrid(session, primaryItemExp, calc, names);
    }

    // Dedicated inline Attendance / Participation checkbox grid for Travel / Tour
    if (sc.showAttendanceGrid && session.expenses.length > 0 && session.people.length > 0) {
      quickWidget += renderAttendanceGrid(session, names);
    }

    const expCards = session.expenses.length === 0
      ? `<div class="empty-state">${esc(t('noExpenses'))}</div>`
      : session.expenses.map((exp, idx) => {
          const res = calc.expenseResults[idx];
          const b = res.breakdown;
          const payerNames = Object.keys(res.paid)
            .filter((id) => res.paid[id] > 0)
            .map((id) => `${names[id] || '?'} (${VK.store.fmt(res.paid[id])})`)
            .join(', ');

          const extrasTags = [];
          if (b.serviceTotal > 0) extrasTags.push(`Service ${exp.extras.servicePct}%`);
          if (b.vatTotal > 0) extrasTags.push(`VAT ${exp.extras.vatPct}%`);
          if (b.discountTotal > 0) extrasTags.push(`-${VK.store.fmt(b.discountTotal)}`);
          if (b.tipTotal > 0) extrasTags.push(`Tip +${VK.store.fmt(b.tipTotal)}`);
          if (b.deliveryFee > 0) extrasTags.push(`Fee +${VK.store.fmt(b.deliveryFee)}`);

          return `
            <div class="expense-card">
              <div class="expense-card-top">
                <div>
                  <div class="expense-title">${esc(exp.title || 'Untitled')}</div>
                  <div class="expense-pills">
                    <span class="pill">${esc(t('cat_' + (exp.category || 'general')))}</span>
                    <span class="pill pill-accent">${esc(t('mode_' + (exp.splitMode || 'equal')))}</span>
                    ${extrasTags.map((x) => `<span class="pill pill-muted">${esc(x)}</span>`).join('')}
                  </div>
                </div>
                <div class="expense-amount">${esc(VK.store.fmt(b.grandTotal))}</div>
              </div>
              <div class="expense-card-meta">
                <div><strong>${esc(t('paidBy'))}:</strong> ${esc(payerNames || '—')}</div>
                <div><strong>${esc(t('participants'))}:</strong> ${Object.keys(res.owed).filter((id) => res.owed[id] > 0).map((id) => esc(names[id])).join(', ') || '—'}</div>
              </div>
              <div class="expense-card-actions">
                <button class="btn btn-ghost sm" data-action="edit-expense" data-id="${esc(exp.id)}">✏️ ${esc(t('edit'))}</button>
                <button class="btn btn-ghost sm" data-action="dup-expense" data-id="${esc(exp.id)}">📋 ${esc(t('duplicate'))}</button>
                <button class="btn btn-ghost sm danger" data-action="del-expense" data-id="${esc(exp.id)}">🗑️ ${esc(t('delete'))}</button>
              </div>
            </div>
          `;
        }).join('');

    return `
      <div class="expenses-wrap">
        ${quickWidget}
        <section class="card">
          <div class="section-head wrap">
            <h3>🧾 ${esc(t('expensesTitle'))}</h3>
            <button class="btn btn-primary" data-action="add-expense">${esc(t('addExpense'))}</button>
          </div>
          <div class="expense-list">${expCards}</div>
        </section>
      </div>
    `;
  }

  function renderQuickRestaurantGrid(session, exp, calc, names) {
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;
    const res = calc.expenseResults.find((r) => r.id === exp.id);
    const items = exp.items || [];
    const ex = exp.extras || {};

    const rows = items.map((item) => {
      const avatars = session.people.map((p) => {
        const active = (item.assignees || []).includes(p.id);
        return `
          <button type="button" class="avatar-toggle ${active ? 'active' : ''}"
            style="--c:${esc(p.color)}"
            data-action="toggle-item-assignee"
            data-exp="${esc(exp.id)}"
            data-item="${esc(item.id)}"
            data-person="${esc(p.id)}"
            title="${esc(names[p.id])}">
            ${esc(VK.sanitize.getInitials(p.name))}
          </button>
        `;
      }).join('');

      return `
        <tr>
          <td><input type="text" class="input sm quick-item-name" data-exp="${esc(exp.id)}" data-item="${esc(item.id)}" value="${esc(item.name)}" placeholder="${esc(t('itemName'))}" /></td>
          <td style="width:110px"><input type="number" min="0" step="any" class="input sm quick-item-price" data-exp="${esc(exp.id)}" data-item="${esc(item.id)}" value="${item.price || ''}" placeholder="0" /></td>
          <td><div class="avatar-toggle-group">${avatars}</div></td>
          <td style="width:36px"><button class="icon-btn danger" data-action="del-quick-item" data-exp="${esc(exp.id)}" data-item="${esc(item.id)}">×</button></td>
        </tr>
      `;
    }).join('');

    const payerId = (exp.payers && exp.payers[0]) ? exp.payers[0].personId : '';
    const payerOpts = session.people.map((p) =>
      `<option value="${esc(p.id)}" ${p.id === payerId ? 'selected' : ''}>${esc(names[p.id])}</option>`
    ).join('');

    return `
      <section class="card quick-restaurant-card">
        <div class="section-head wrap">
          <h3>🍽️ ${esc(t('restaurantQuickGrid'))} — <span class="muted">${esc(exp.title)}</span></h3>
          <button class="btn btn-primary sm" data-action="add-quick-item" data-exp="${esc(exp.id)}">${esc(t('addItem'))}</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>${esc(t('itemName'))}</th>
                <th>${esc(t('itemPrice'))}</th>
                <th>${esc(t('whoAte'))}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div class="quick-extras-bar">
          <label class="mini-field"><span>${esc(t('servicePct'))}</span><input type="number" min="0" step="any" class="input sm quick-extra" data-exp="${esc(exp.id)}" data-field="servicePct" value="${ex.servicePct || 0}" /></label>
          <label class="mini-field"><span>${esc(t('vatPct'))}</span><input type="number" min="0" step="any" class="input sm quick-extra" data-exp="${esc(exp.id)}" data-field="vatPct" value="${ex.vatPct || 0}" /></label>
          <label class="mini-field"><span>${esc(t('discount'))}</span><input type="number" min="0" step="any" class="input sm quick-extra" data-exp="${esc(exp.id)}" data-field="discount" value="${ex.discount || 0}" /></label>
          <label class="mini-field"><span>${esc(t('tip'))}</span><input type="number" min="0" step="any" class="input sm quick-extra" data-exp="${esc(exp.id)}" data-field="tip" value="${ex.tip || 0}" /></label>
          <label class="mini-field"><span>${esc(t('paidBy'))}</span><select class="input sm quick-payer" data-exp="${esc(exp.id)}">${payerOpts}</select></label>
        </div>
        ${res ? `
          <div class="live-per-person-bar">
            ${session.people.map((p) => `
              <span class="mini-person-total">
                <i class="dot" style="background:${esc(p.color)}"></i>
                ${esc(names[p.id])}: <strong>${esc(VK.store.fmt(res.owed[p.id] || 0))}</strong>
              </span>
            `).join('')}
          </div>
        ` : ''}
      </section>
    `;
  }

  function renderAttendanceGrid(session, names) {
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;

    const headCols = session.people.map((p) =>
      `<th class="center"><span class="avatar sm" style="background:${esc(p.color)}" title="${esc(names[p.id])}">${esc(VK.sanitize.getInitials(p.name))}</span><div class="tiny-name">${esc(names[p.id])}</div></th>`
    ).join('');

    const rows = session.expenses.map((exp) => {
      const cells = session.people.map((p) => {
        const checked = (exp.participants || []).includes(p.id);
        return `
          <td class="center">
            <button type="button" class="check-cell ${checked ? 'on' : 'off'}"
              data-action="toggle-attendance"
              data-exp="${esc(exp.id)}"
              data-person="${esc(p.id)}"
              aria-pressed="${checked}">
              ${checked ? '✔' : '✕'}
            </button>
          </td>
        `;
      }).join('');
      return `
        <tr>
          <td>
            <div class="bold">${esc(exp.title)}</div>
            <div class="muted small">
              <input type="number" min="0" step="any" class="inline-amt-input" data-exp="${esc(exp.id)}" value="${exp.amount || ''}" placeholder="0" />
            </div>
          </td>
          ${cells}
        </tr>
      `;
    }).join('');

    return `
      <section class="card">
        <div class="section-head">
          <h3>✅ ${esc(t('attendanceMatrix'))}</h3>
        </div>
        <div class="table-scroll">
          <table class="data-table attendance-table">
            <thead>
              <tr><th>${esc(t('expenseTitle'))} / ${esc(t('amount'))}</th>${headCols}</tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderSummaryTab(session, calc, state, names) {
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;

    const cards = session.people.map((p) => {
      const st = calc.personStats[p.id];
      const rem = calc.adjustedBalances[p.id];
      const statusClass = rem > 0.01 ? 'pos' : (rem < -0.01 ? 'neg' : 'zero');
      const statusText = rem > 0.01
        ? `${t('getsBack')} ${VK.store.fmt(rem)}`
        : (rem < -0.01 ? `${t('owes')} ${VK.store.fmt(-rem)}` : t('settled'));

      const explainRows = st.items.length === 0
        ? `<div class="muted small">—</div>`
        : st.items.map((it) => `
            <div class="explain-item">
              <div class="explain-head">
                <strong>${esc(it.title)}</strong>
                <span>${esc(VK.store.fmt(it.owed))}</span>
              </div>
              <ul class="explain-steps">
                ${it.steps.map((s) => `<li>${esc(s)}</li>`).join('')}
              </ul>
            </div>
          `).join('');

      return `
        <div class="summary-person-card">
          <div class="summary-person-head">
            <div class="avatar" style="background:${esc(p.color)}">${esc(VK.sanitize.getInitials(p.name))}</div>
            <div class="summary-person-title">
              <div class="bold">${esc(names[p.id])}</div>
              <div class="balance-pill ${statusClass}">${esc(statusText)}</div>
            </div>
          </div>
          <div class="summary-metrics">
            <div><span class="muted">${esc(t('paid'))}</span><strong>${esc(VK.store.fmt(st.paid))}</strong></div>
            <div><span class="muted">${esc(t('owed'))}</span><strong>${esc(VK.store.fmt(st.owed))}</strong></div>
            <div><span class="muted">${esc(t('balance'))}</span><strong class="text-${statusClass}">${esc(VK.store.fmt(rem, { showPlus: true }))}</strong></div>
          </div>
          <details class="explain-box">
            <summary>🔍 ${esc(t('howCalculated'))}</summary>
            <div class="explain-body">${explainRows}</div>
          </details>
        </div>
      `;
    }).join('');

    // Category SVG Chart
    const cats = Object.keys(calc.categoryTotals)
      .map((k) => ({ key: k, total: calc.categoryTotals[k] }))
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);

    const chartHtml = cats.length === 0
      ? ''
      : `
        <section class="card">
          <h3>📈 ${esc(t('categoryBreakdown'))}</h3>
          <div class="cat-bars">
            ${cats.map((c, i) => {
              const pct = calc.grandTotal > 0 ? Math.round((c.total / calc.grandTotal) * 100) : 0;
              const col = VK.templates.AVATAR_COLORS[i % VK.templates.AVATAR_COLORS.length];
              return `
                <div class="cat-bar-row">
                  <div class="cat-bar-label">
                    <span>${esc(t('cat_' + c.key))}</span>
                    <span><strong>${esc(VK.store.fmt(c.total))}</strong> (${pct}%)</span>
                  </div>
                  <div class="cat-bar-track">
                    <div class="cat-bar-fill" style="width:${pct}%;background:${esc(col)}"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `;

    return `
      <div class="summary-wrap">
        <div class="summary-grid">${cards}</div>
        ${chartHtml}
      </div>
    `;
  }

  VK.uiWorkspace = { renderWorkspace };
})(typeof window !== 'undefined' ? window : globalThis);
