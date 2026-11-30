(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function renderInvoiceTab(session, calc, state, names) {
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;
    const filterId = state.invoiceFilterPerson || 'all';
    const sc = VK.templates.getScenario(session.scenario);

    const personFilterOpts = [
      `<option value="all" ${filterId === 'all' ? 'selected' : ''}>${esc(t('allPeople'))}</option>`,
      ...session.people.map((p) => `<option value="${esc(p.id)}" ${filterId === p.id ? 'selected' : ''}>${esc(names[p.id])}</option>`)
    ].join('');

    const hubOpts = session.people.map((p) =>
      `<option value="${esc(p.id)}" ${session.hubPersonId === p.id ? 'selected' : ''}>${esc(names[p.id])}</option>`
    ).join('');

    // Body of invoice: either full group table or single-person itemized receipt
    let invoiceBodyHtml = '';
    if (filterId === 'all') {
      const rows = session.people.map((p) => {
        const st = calc.personStats[p.id];
        const bal = calc.adjustedBalances[p.id];
        const cls = bal > 0.01 ? 'text-pos' : (bal < -0.01 ? 'text-neg' : 'muted');
        return `
          <tr>
            <td>
              <span class="dot" style="background:${esc(p.color)}"></span>
              <strong>${esc(names[p.id])}</strong>
            </td>
            <td class="num">${esc(VK.store.fmt(st.paid))}</td>
            <td class="num">${esc(VK.store.fmt(st.owed))}</td>
            <td class="num bold ${cls}">${esc(VK.store.fmt(bal, { showPlus: true }))}</td>
          </tr>
        `;
      }).join('');

      invoiceBodyHtml = `
        <div class="table-scroll">
          <table class="invoice-table">
            <thead>
              <tr>
                <th>${esc(t('peopleTitle'))}</th>
                <th class="num">${esc(t('paid'))}</th>
                <th class="num">${esc(t('owed'))}</th>
                <th class="num">${esc(t('balance'))}</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    } else {
      const st = calc.personStats[filterId];
      const bal = calc.adjustedBalances[filterId];
      const itemsHtml = st && st.items.length > 0
        ? st.items.map((it) => `
            <tr>
              <td>
                <div class="bold">${esc(it.title)}</div>
                <div class="muted small">${it.steps.map((s) => esc(s)).join(' • ')}</div>
              </td>
              <td class="num bold">${esc(VK.store.fmt(it.owed))}</td>
            </tr>
          `).join('')
        : `<tr><td colspan="2" class="muted center">—</td></tr>`;

      invoiceBodyHtml = `
        <div class="single-receipt-head">
          <h4>${esc(names[filterId])}</h4>
          <div class="receipt-kpis">
            <span>${esc(t('paid'))}: <strong>${esc(VK.store.fmt(st ? st.paid : 0))}</strong></span>
            <span>${esc(t('owed'))}: <strong>${esc(VK.store.fmt(st ? st.owed : 0))}</strong></span>
            <span>${esc(t('balance'))}: <strong class="${bal > 0.01 ? 'text-pos' : (bal < -0.01 ? 'text-neg' : '')}">${esc(VK.store.fmt(bal, { showPlus: true }))}</strong></span>
          </div>
        </div>
        <table class="invoice-table">
          <thead><tr><th>${esc(t('expensesTitle'))}</th><th class="num">${esc(t('owed'))}</th></tr></thead>
          <tbody>${itemsHtml}</tbody>
        </table>
      `;
    }

    // Settlement transfers
    const transfersHtml = calc.transfers.length === 0
      ? `<div class="settled-banner">✅ ${esc(t('allSettled'))}</div>`
      : calc.transfers.map((tr) => {
          const toPerson = session.people.find((p) => p.id === tr.to);
          const walletBtn = toPerson && toPerson.walletNumber
            ? `<button class="btn btn-light xs" data-action="copy-wallet" data-num="${esc(toPerson.walletNumber)}" title="${esc(toPerson.walletProvider || '')}">📱 ${esc(toPerson.walletProvider || 'Wallet')}: ${esc(toPerson.walletNumber)}</button>`
            : '';

          return `
            <div class="transfer-row">
              <div class="transfer-text">
                <strong>${esc(names[tr.from])}</strong>
                <span class="arrow">→</span>
                <strong>${esc(names[tr.to])}</strong>
                <span class="transfer-amt">${esc(VK.store.fmt(tr.amount))}</span>
              </div>
              <div class="transfer-actions">
                ${walletBtn}
                <button class="btn btn-success xs" data-action="mark-paid" data-from="${esc(tr.from)}" data-to="${esc(tr.to)}" data-amt="${tr.amount}">✓ ${esc(t('markPaid'))}</button>
              </div>
            </div>
          `;
        }).join('');

    const recordedPaymentsHtml = (session.payments && session.payments.length > 0)
      ? `
        <div class="recorded-payments">
          <h4>✓ ${esc(t('paymentsRecorded'))}</h4>
          ${session.payments.map((pmt) => `
            <div class="recorded-row">
              <span>${esc(names[pmt.from] || '?')} → ${esc(names[pmt.to] || '?')}: <strong>${esc(VK.store.fmt(pmt.amount))}</strong></span>
              <button class="btn btn-ghost xs" data-action="undo-payment" data-id="${esc(pmt.id)}">${esc(t('undoPayment'))}</button>
            </div>
          `).join('')}
        </div>
      `
      : '';

    return `
      <div class="invoice-wrap">
        <div class="invoice-controls card no-print">
          <div class="control-row">
            <label class="mini-field">
              <span>${esc(t('filterPerson'))}</span>
              <select class="input sm" id="invoiceFilterSelect">${personFilterOpts}</select>
            </label>
            <div class="share-buttons">
              <button class="btn btn-primary sm" data-action="share-copy">📋 ${esc(t('shareText'))}</button>
              <button class="btn btn-success sm" data-action="share-whatsapp">💬 ${esc(t('shareWhatsApp'))}</button>
              <button class="btn btn-secondary sm" data-action="export-png">🖼️ ${esc(t('exportImage'))}</button>
              <button class="btn btn-ghost sm" data-action="print-pdf">🖨️ ${esc(t('printPdf'))}</button>
              <button class="btn btn-ghost sm" data-action="export-csv">📊 ${esc(t('exportCsv'))}</button>
              <button class="btn btn-ghost sm" data-action="export-json">💾 ${esc(t('exportJson'))}</button>
            </div>
          </div>
        </div>

        <article class="invoice-card" id="printableInvoice">
          <header class="invoice-header">
            <div>
              <div class="invoice-kicker">${sc.icon} ${esc(t('invoiceTitle'))}</div>
              <h2>${esc(session.title)}</h2>
              <p>${esc(t('sessionDate'))}: ${esc(session.createdAt || '')} • ${session.people.length} ${esc(t('totalPeople'))} • ${session.expenses.length} ${esc(t('expensesTitle'))}</p>
            </div>
            <div class="invoice-grand">
              <span>${esc(t('totalExpense'))}</span>
              <strong>${esc(VK.store.fmt(calc.grandTotal))}</strong>
            </div>
          </header>

          <div class="invoice-body">
            ${invoiceBodyHtml}
          </div>

          <footer class="invoice-footer">
            <div class="settle-header no-print">
              <h3>💸 ${esc(t('settlementTitle'))}</h3>
              <div class="settle-mode-toggle">
                <button class="chip-btn ${session.settlementMode !== 'hub' ? 'active' : ''}" data-action="set-settle-mode" data-mode="min">${esc(t('settleMin'))}</button>
                <button class="chip-btn ${session.settlementMode === 'hub' ? 'active' : ''}" data-action="set-settle-mode" data-mode="hub">${esc(t('settleHub'))}</button>
                ${session.settlementMode === 'hub' ? `<select class="input sm" id="hubPersonSelect">${hubOpts}</select>` : ''}
              </div>
            </div>
            <div class="settlement-box">
              ${transfersHtml}
            </div>
            ${recordedPaymentsHtml}
          </footer>
        </article>
      </div>
    `;
  }

  VK.uiInvoice = { renderInvoiceTab };
})(typeof window !== 'undefined' ? window : globalThis);
