(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  let modalRoot = null;

  function ensureModalRoot() {
    if (!modalRoot) {
      modalRoot = document.getElementById('modalRoot');
    }
    return modalRoot;
  }

  function closeModal() {
    const el = ensureModalRoot();
    if (el) el.innerHTML = '';
  }

  function showToast(msg) {
    let container = document.getElementById('toastRoot');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade');
      setTimeout(() => toast.remove(), 300);
    }, 2200);
  }

  function openPersonModal(person) {
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;
    const rootEl = ensureModalRoot();
    if (!rootEl) return;

    const colorsHtml = VK.templates.AVATAR_COLORS.map((c) => `
      <label class="color-swatch">
        <input type="radio" name="pColor" value="${esc(c)}" ${person.color === c ? 'checked' : ''} />
        <span style="background:${esc(c)}"></span>
      </label>
    `).join('');

    const providers = ['', 'bKash', 'Nagad', 'Rocket', 'Upay', 'Bank'];

    rootEl.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3>✏️ ${esc(t('editPerson'))}</h3>
            <button class="icon-btn" data-action="close-modal">×</button>
          </div>
          <form id="personModalForm" data-id="${esc(person.id)}" class="modal-body">
            <label class="field">
              <span>Name</span>
              <input type="text" class="input" name="name" value="${esc(person.name)}" required />
            </label>
            <div class="field">
              <span>Avatar Color</span>
              <div class="swatch-row">${colorsHtml}</div>
            </div>
            <div class="form-grid">
              <label class="field">
                <span>${esc(t('defaultWeight'))}</span>
                <input type="number" class="input" name="weight" min="0.1" step="0.1" value="${person.weight || 1}" />
              </label>
              <label class="field">
                <span>${esc(t('poolDeposit'))}</span>
                <input type="number" class="input" name="deposit" min="0" step="any" value="${person.deposit || 0}" />
              </label>
            </div>
            <div class="form-grid">
              <label class="field">
                <span>${esc(t('walletProvider'))}</span>
                <select class="input" name="walletProvider">
                  ${providers.map((pr) => `<option value="${esc(pr)}" ${person.walletProvider === pr ? 'selected' : ''}>${esc(pr || 'None')}</option>`).join('')}
                </select>
              </label>
              <label class="field">
                <span>${esc(t('walletNumber'))}</span>
                <input type="text" class="input" name="walletNumber" value="${esc(person.walletNumber || '')}" placeholder="017XX-XXXXXX" />
              </label>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('cancel'))}</button>
              <button type="submit" class="btn btn-primary">${esc(t('saveExpense'))}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    document.getElementById('personModalForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = VK.sanitize.sanitizeText(fd.get('name'), 60);
      if (!name) return;
      VK.store.mutateSession((sess) => {
        const target = sess.people.find((p) => p.id === person.id);
        if (!target) return;
        target.name = name;
        target.color = fd.get('pColor') || target.color;
        target.weight = Math.max(0.1, VK.sanitize.toNumber(fd.get('weight'), 1));
        target.deposit = VK.sanitize.toNonNegative(fd.get('deposit'), 0);
        target.walletProvider = VK.sanitize.sanitizeText(fd.get('walletProvider'), 20);
        target.walletNumber = VK.sanitize.sanitizeText(fd.get('walletNumber'), 30);
      });
      closeModal();
    });
  }

  function openExpenseModal(existingExpense) {
    const session = VK.store.state.currentSession;
    if (!session) return;
    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;
    const sc = VK.templates.getScenario(session.scenario);
    const names = VK.sanitize.disambiguatePeople(session.people);
    const rootEl = ensureModalRoot();
    if (!rootEl) return;

    const allIds = session.people.map((p) => p.id);
    const isNew = !existingExpense;
    const draft = existingExpense
      ? VK.sanitize.deepClone(existingExpense)
      : {
          id: VK.sanitize.generateId('e'),
          title: '',
          category: sc.defaultCategory || 'general',
          amount: 0,
          payers: allIds[0] ? [{ personId: allIds[0], amount: 0, autoFull: true }] : [],
          participants: allIds.slice(),
          splitMode: sc.defaultSplitMode || 'equal',
          unitRate: 0,
          usePoolRate: true,
          weights: {},
          percents: {},
          exact: {},
          units: {},
          days: {},
          distances: {},
          adjustments: [],
          extras: { servicePct: 0, vatPct: 0, vatOnService: true, discountType: 'flat', discount: 0, tip: 0, tipMode: 'proportional', deliveryFee: 0, deliveryMode: 'equal' },
          items: [{ id: VK.sanitize.generateId('it'), name: '', price: 0, qty: 1, assignees: allIds.slice() }]
        };

    let multiPayer = draft.payers && draft.payers.length > 1;

    const CATEGORIES = ['transport', 'food', 'hotel', 'tickets', 'rent', 'utilities', 'bazar', 'gift', 'loan', 'general'];
    const MODES = ['equal', 'shares', 'percent', 'exact', 'items', 'consumption', 'days', 'distance'];

    function renderModalContent() {
      const ex = draft.extras || {};
      const singlePayerId = (draft.payers && draft.payers[0]) ? draft.payers[0].personId : (allIds[0] || '');

      const payersHtml = multiPayer
        ? `
          <div class="sub-list">
            ${session.people.map((p) => {
              const found = (draft.payers || []).find((x) => x.personId === p.id);
              return `
                <div class="split-row">
                  <span><i class="dot" style="background:${esc(p.color)}"></i>${esc(names[p.id])}</span>
                  <input type="number" min="0" step="any" class="input sm mp-input" data-person="${esc(p.id)}" value="${found ? found.amount : 0}" />
                </div>
              `;
            }).join('')}
          </div>
        `
        : `
          <select class="input" id="expSinglePayer">
            ${session.people.map((p) => `<option value="${esc(p.id)}" ${p.id === singlePayerId ? 'selected' : ''}>${esc(names[p.id])}</option>`).join('')}
          </select>
        `;

      const modeSection = renderModeSpecificFields(draft, session, names);

      const adjRows = (draft.adjustments || []).map((a, idx) => `
        <div class="adj-row">
          <select class="input sm adj-person" data-idx="${idx}">
            ${session.people.map((p) => `<option value="${esc(p.id)}" ${p.id === a.personId ? 'selected' : ''}>${esc(names[p.id])}</option>`).join('')}
          </select>
          <input type="number" step="any" class="input sm adj-amt" data-idx="${idx}" value="${a.amount || 0}" placeholder="+/-" />
          <input type="text" class="input sm adj-note" data-idx="${idx}" value="${esc(a.note || '')}" placeholder="Note" />
          <button type="button" class="icon-btn danger adj-del" data-idx="${idx}">×</button>
        </div>
      `).join('');

      rootEl.innerHTML = `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-card lg" onclick="event.stopPropagation()">
            <div class="modal-head">
              <h3>${isNew ? '➕ ' + esc(t('addExpense')) : '✏️ ' + esc(t('edit'))}</h3>
              <button class="icon-btn" data-action="close-modal">×</button>
            </div>
            <form id="expenseModalForm" class="modal-body">
              <div class="form-grid">
                <label class="field">
                  <span>${esc(t('expenseTitle'))}</span>
                  <input type="text" class="input" id="expTitle" value="${esc(draft.title)}" placeholder="e.g. Bus Fare, Dinner, Rent" required />
                </label>
                <label class="field">
                  <span>${esc(t('category'))}</span>
                  <select class="input" id="expCategory">
                    ${CATEGORIES.map((c) => `<option value="${c}" ${draft.category === c ? 'selected' : ''}>${esc(t('cat_' + c))}</option>`).join('')}
                  </select>
                </label>
              </div>

              <div class="form-grid">
                <label class="field">
                  <span>${esc(t('amount'))} ${draft.splitMode === 'items' ? '(auto from items)' : ''}</span>
                  <input type="number" min="0" step="any" class="input" id="expAmount" value="${draft.amount || ''}" ${draft.splitMode === 'items' ? 'readonly' : ''} placeholder="0" />
                </label>
                <label class="field">
                  <span>${esc(t('splitMode'))}</span>
                  <select class="input" id="expSplitMode">
                    ${MODES.map((m) => `<option value="${m}" ${draft.splitMode === m ? 'selected' : ''}>${esc(t('mode_' + m))}</option>`).join('')}
                  </select>
                </label>
              </div>

              <div class="field">
                <div class="field-head">
                  <span>${esc(t('paidBy'))}</span>
                  <button type="button" class="link-btn" id="toggleMultiPayerBtn">${multiPayer ? esc(t('singlePayer')) : esc(t('multiPayer'))}</button>
                </div>
                ${payersHtml}
              </div>

              <div class="field mode-box">
                ${modeSection}
              </div>

              <details class="collapse-box" ${(ex.servicePct || ex.vatPct || ex.discount || ex.tip || ex.deliveryFee) ? 'open' : ''}>
                <summary>🧾 ${esc(t('extrasTitle'))}</summary>
                <div class="form-grid" style="margin-top:10px">
                  <label class="field"><span>${esc(t('servicePct'))}</span><input type="number" min="0" step="any" class="input sm" id="exService" value="${ex.servicePct || 0}" /></label>
                  <label class="field"><span>${esc(t('vatPct'))}</span><input type="number" min="0" step="any" class="input sm" id="exVat" value="${ex.vatPct || 0}" /></label>
                  <label class="field">
                    <span>${esc(t('discount'))}</span>
                    <div class="inline-pair">
                      <input type="number" min="0" step="any" class="input sm" id="exDiscount" value="${ex.discount || 0}" />
                      <select class="input sm" id="exDiscountType" style="width:82px">
                        <option value="flat" ${ex.discountType !== 'percent' ? 'selected' : ''}>${esc(t('discountFlat'))}</option>
                        <option value="percent" ${ex.discountType === 'percent' ? 'selected' : ''}>${esc(t('discountPct'))}</option>
                      </select>
                    </div>
                  </label>
                  <label class="field">
                    <span>${esc(t('tip'))}</span>
                    <div class="inline-pair">
                      <input type="number" min="0" step="any" class="input sm" id="exTip" value="${ex.tip || 0}" />
                      <select class="input sm" id="exTipMode" style="width:110px">
                        <option value="proportional" ${ex.tipMode === 'proportional' ? 'selected' : ''}>${esc(t('tipProportional'))}</option>
                        <option value="equal" ${ex.tipMode === 'equal' ? 'selected' : ''}>${esc(t('tipEqual'))}</option>
                      </select>
                    </div>
                  </label>
                  <label class="field"><span>${esc(t('deliveryFee'))}</span><input type="number" min="0" step="any" class="input sm" id="exDelivery" value="${ex.deliveryFee || 0}" /></label>
                  <label class="checkbox-inline"><input type="checkbox" id="exVatOnService" ${ex.vatOnService !== false ? 'checked' : ''} /> <span>${esc(t('vatOnService'))}</span></label>
                </div>
              </details>

              <details class="collapse-box" ${(draft.adjustments && draft.adjustments.length > 0) ? 'open' : ''}>
                <summary>⚖️ ${esc(t('adjustmentsTitle'))}</summary>
                <div class="adj-list" style="margin-top:10px">
                  ${adjRows}
                  <button type="button" class="btn btn-ghost sm" id="addAdjBtn">${esc(t('addAdjustment'))}</button>
                </div>
              </details>

              <div class="modal-foot">
                <button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('cancel'))}</button>
                <button type="submit" class="btn btn-primary">${esc(t('saveExpense'))}</button>
              </div>
            </form>
          </div>
        </div>
      `;

      bindModalEvents();
    }

    function renderModeSpecificFields(d, sess, nameMap) {
      const m = d.splitMode || 'equal';
      if (m === 'items') {
        const rows = (d.items || []).map((it, idx) => `
          <div class="modal-item-row">
            <input type="text" class="input sm m-it-name" data-idx="${idx}" value="${esc(it.name)}" placeholder="${esc(t('itemName'))}" />
            <input type="number" min="0" step="any" class="input sm m-it-price" data-idx="${idx}" value="${it.price || ''}" placeholder="${esc(t('itemPrice'))}" style="width:95px" />
            <div class="avatar-toggle-group">
              ${sess.people.map((p) => {
                const on = (it.assignees || []).includes(p.id);
                return `<button type="button" class="avatar-toggle ${on ? 'active' : ''}" style="--c:${esc(p.color)}" data-m-it-toggle="${idx}" data-person="${esc(p.id)}" title="${esc(nameMap[p.id])}">${esc(VK.sanitize.getInitials(p.name))}</button>`;
              }).join('')}
            </div>
            <button type="button" class="icon-btn danger m-it-del" data-idx="${idx}">×</button>
          </div>
        `).join('');
        return `
          <div class="field-head">
            <span>🍽️ ${esc(t('mode_items'))}</span>
            <button type="button" class="btn btn-ghost xs" id="modalAddItemBtn">${esc(t('addItem'))}</button>
          </div>
          <div class="sub-list">${rows}</div>
        `;
      }

      const partHeader = `
        <div class="field-head">
          <span>${esc(t('participants'))}</span>
          <div>
            <button type="button" class="link-btn" id="partAllBtn">${esc(t('selectAll'))}</button> ·
            <button type="button" class="link-btn" id="partNoneBtn">${esc(t('selectNone'))}</button>
          </div>
        </div>
      `;

      if (m === 'equal') {
        return partHeader + `<div class="part-chips">
          ${sess.people.map((p) => {
            const on = (d.participants || []).includes(p.id);
            return `<button type="button" class="part-chip ${on ? 'active' : ''}" style="--c:${esc(p.color)}" data-part-toggle="${esc(p.id)}">${on ? '✔ ' : ''}${esc(nameMap[p.id])}</button>`;
          }).join('')}
        </div>`;
      }

      const mapKey = m === 'shares' ? 'weights' : (m === 'percent' ? 'percents' : (m === 'exact' ? 'exact' : (m === 'consumption' ? 'units' : (m === 'days' ? 'days' : 'distances'))));
      const unitLabel = m === 'shares' ? 'Weight' : (m === 'percent' ? '%' : (m === 'exact' ? 'Amt' : (m === 'consumption' ? 'Units/Meals' : (m === 'days' ? 'Days' : 'km'))));

      const extraConsumptionBar = m === 'consumption'
        ? `<div class="form-grid" style="margin-bottom:8px">
            <label class="checkbox-inline"><input type="checkbox" id="usePoolRateChk" ${d.usePoolRate !== false ? 'checked' : ''} /> <span>Auto rate (Total ÷ Units, e.g. Mess Meal Rate)</span></label>
            <label class="field"><span>Or Fixed Rate / Unit</span><input type="number" min="0" step="any" class="input sm" id="unitRateInput" value="${d.unitRate || 0}" ${d.usePoolRate !== false ? 'disabled' : ''} /></label>
          </div>`
        : '';

      const rows = sess.people.map((p) => {
        const on = (d.participants || []).includes(p.id);
        const defaultVal = m === 'shares' ? (p.weight || 1) : (m === 'days' ? 1 : 0);
        const val = (d[mapKey] && d[mapKey][p.id] !== undefined) ? d[mapKey][p.id] : defaultVal;
        return `
          <div class="split-row">
            <label class="checkbox-inline">
              <input type="checkbox" class="part-chk" data-person="${esc(p.id)}" ${on ? 'checked' : ''} />
              <i class="dot" style="background:${esc(p.color)}"></i>
              <span>${esc(nameMap[p.id])}</span>
            </label>
            <div class="inline-pair">
              <input type="number" min="0" step="any" class="input sm mode-val-input" data-map="${mapKey}" data-person="${esc(p.id)}" value="${val}" ${on ? '' : 'disabled'} style="width:96px" />
              <span class="muted small">${unitLabel}</span>
            </div>
          </div>
        `;
      }).join('');

      return partHeader + extraConsumptionBar + `<div class="sub-list">${rows}</div>`;
    }

    function syncFormToDraft() {
      const titleEl = document.getElementById('expTitle');
      if (titleEl) draft.title = titleEl.value;
      const catEl = document.getElementById('expCategory');
      if (catEl) draft.category = catEl.value;
      const amtEl = document.getElementById('expAmount');
      if (amtEl && draft.splitMode !== 'items') draft.amount = VK.sanitize.toNonNegative(amtEl.value, 0);

      if (multiPayer) {
        const payers = [];
        rootEl.querySelectorAll('.mp-input').forEach((inp) => {
          const v = VK.sanitize.toNonNegative(inp.value, 0);
          if (v > 0) payers.push({ personId: inp.dataset.person, amount: v, autoFull: false });
        });
        draft.payers = payers;
      } else {
        const sp = document.getElementById('expSinglePayer');
        if (sp && sp.value) {
          draft.payers = [{ personId: sp.value, amount: draft.amount, autoFull: true }];
        }
      }

      if (draft.splitMode === 'items') {
        rootEl.querySelectorAll('.m-it-name').forEach((el) => {
          const i = Number(el.dataset.idx);
          if (draft.items[i]) draft.items[i].name = el.value;
        });
        rootEl.querySelectorAll('.m-it-price').forEach((el) => {
          const i = Number(el.dataset.idx);
          if (draft.items[i]) draft.items[i].price = VK.sanitize.toNonNegative(el.value, 0);
        });
        draft.amount = draft.items.reduce((s, it) => s + (VK.sanitize.toNonNegative(it.price, 0) * Math.max(1, it.qty || 1)), 0);
      } else {
        rootEl.querySelectorAll('.mode-val-input').forEach((el) => {
          const mk = el.dataset.map;
          const pid = el.dataset.person;
          draft[mk] = draft[mk] || {};
          draft[mk][pid] = VK.sanitize.toNonNegative(el.value, 0);
        });
        const upr = document.getElementById('usePoolRateChk');
        if (upr) draft.usePoolRate = upr.checked;
        const ur = document.getElementById('unitRateInput');
        if (ur) draft.unitRate = VK.sanitize.toNonNegative(ur.value, 0);
      }

      draft.extras = {
        servicePct: VK.sanitize.toNonNegative(document.getElementById('exService')?.value, 0),
        vatPct: VK.sanitize.toNonNegative(document.getElementById('exVat')?.value, 0),
        vatOnService: document.getElementById('exVatOnService')?.checked !== false,
        discountType: document.getElementById('exDiscountType')?.value || 'flat',
        discount: VK.sanitize.toNonNegative(document.getElementById('exDiscount')?.value, 0),
        tip: VK.sanitize.toNonNegative(document.getElementById('exTip')?.value, 0),
        tipMode: document.getElementById('exTipMode')?.value || 'proportional',
        deliveryFee: VK.sanitize.toNonNegative(document.getElementById('exDelivery')?.value, 0),
        deliveryMode: 'equal'
      };

      rootEl.querySelectorAll('.adj-person').forEach((el) => {
        const i = Number(el.dataset.idx);
        if (draft.adjustments[i]) draft.adjustments[i].personId = el.value;
      });
      rootEl.querySelectorAll('.adj-amt').forEach((el) => {
        const i = Number(el.dataset.idx);
        if (draft.adjustments[i]) draft.adjustments[i].amount = VK.sanitize.toNumber(el.value, 0);
      });
      rootEl.querySelectorAll('.adj-note').forEach((el) => {
        const i = Number(el.dataset.idx);
        if (draft.adjustments[i]) draft.adjustments[i].note = el.value;
      });
    }

    function bindModalEvents() {
      document.getElementById('expSplitMode')?.addEventListener('change', (e) => {
        syncFormToDraft();
        draft.splitMode = e.target.value;
        if (draft.splitMode === 'items' && (!draft.items || draft.items.length === 0)) {
          draft.items = [{ id: VK.sanitize.generateId('it'), name: '', price: 0, qty: 1, assignees: allIds.slice() }];
        }
        renderModalContent();
      });

      document.getElementById('toggleMultiPayerBtn')?.addEventListener('click', () => {
        syncFormToDraft();
        multiPayer = !multiPayer;
        renderModalContent();
      });

      document.getElementById('partAllBtn')?.addEventListener('click', () => {
        syncFormToDraft();
        draft.participants = allIds.slice();
        renderModalContent();
      });

      document.getElementById('partNoneBtn')?.addEventListener('click', () => {
        syncFormToDraft();
        draft.participants = [];
        renderModalContent();
      });

      rootEl.querySelectorAll('[data-part-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          syncFormToDraft();
          const pid = btn.dataset.partToggle;
          const idx = draft.participants.indexOf(pid);
          if (idx >= 0) draft.participants.splice(idx, 1);
          else draft.participants.push(pid);
          renderModalContent();
        });
      });

      rootEl.querySelectorAll('.part-chk').forEach((chk) => {
        chk.addEventListener('change', () => {
          syncFormToDraft();
          const pid = chk.dataset.person;
          const idx = draft.participants.indexOf(pid);
          if (chk.checked && idx < 0) draft.participants.push(pid);
          if (!chk.checked && idx >= 0) draft.participants.splice(idx, 1);
          renderModalContent();
        });
      });

      document.getElementById('usePoolRateChk')?.addEventListener('change', () => {
        syncFormToDraft();
        renderModalContent();
      });

      document.getElementById('modalAddItemBtn')?.addEventListener('click', () => {
        syncFormToDraft();
        draft.items.push({ id: VK.sanitize.generateId('it'), name: '', price: 0, qty: 1, assignees: allIds.slice() });
        renderModalContent();
      });

      rootEl.querySelectorAll('[data-m-it-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          syncFormToDraft();
          const idx = Number(btn.dataset.mItToggle);
          const pid = btn.dataset.person;
          const list = draft.items[idx].assignees || [];
          const pos = list.indexOf(pid);
          if (pos >= 0) list.splice(pos, 1);
          else list.push(pid);
          draft.items[idx].assignees = list;
          renderModalContent();
        });
      });

      rootEl.querySelectorAll('.m-it-del').forEach((btn) => {
        btn.addEventListener('click', () => {
          syncFormToDraft();
          draft.items.splice(Number(btn.dataset.idx), 1);
          renderModalContent();
        });
      });

      document.getElementById('addAdjBtn')?.addEventListener('click', () => {
        syncFormToDraft();
        draft.adjustments = draft.adjustments || [];
        draft.adjustments.push({ personId: allIds[0] || '', amount: 0, note: '' });
        renderModalContent();
      });

      rootEl.querySelectorAll('.adj-del').forEach((btn) => {
        btn.addEventListener('click', () => {
          syncFormToDraft();
          draft.adjustments.splice(Number(btn.dataset.idx), 1);
          renderModalContent();
        });
      });

      document.getElementById('expenseModalForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        syncFormToDraft();
        draft.title = VK.sanitize.sanitizeText(draft.title, 80) || 'Expense';
        VK.store.mutateSession((sess) => {
          const idx = sess.expenses.findIndex((x) => x.id === draft.id);
          if (idx >= 0) sess.expenses[idx] = draft;
          else sess.expenses.push(draft);
        });
        closeModal();
      });
    }

    renderModalContent();
  }

  VK.uiModals = {
    openPersonModal,
    openExpenseModal,
    closeModal,
    showToast
  };
})(typeof window !== 'undefined' ? window : globalThis);
