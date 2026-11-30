(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  function renderApp(state) {
    const appEl = document.getElementById('app');
    if (!appEl) return;

    const t = VK.store.t;
    const esc = VK.sanitize.escapeHtml;
    const isDark = state.prefs.theme === 'dark';
    const isBn = state.prefs.lang === 'bn';
    const bnNum = state.prefs.banglaDigits;

    const mainHtml = state.view === 'session' && state.currentSession
      ? VK.uiWorkspace.renderWorkspace(state)
      : VK.uiHome.renderHome(state);

    appEl.innerHTML = `
      <header class="navbar no-print">
        <div class="nav-brand" data-action="go-home" role="button" tabindex="0">
          <img src="logo.png" alt="Vara Koto" class="nav-logo" />
          <div>
            <div class="nav-title">${esc(t('appName'))}</div>
          </div>
        </div>
        <div class="nav-controls">
          <button class="pill-toggle ${isBn ? 'active' : ''}" data-action="toggle-lang" title="English / বাংলা">
            ${isBn ? 'EN' : 'বাংলা'}
          </button>
          <button class="pill-toggle ${bnNum ? 'active' : ''}" data-action="toggle-digits" title="Bangla Numerals (০-৯)">
            ${bnNum ? '123' : '১২৩'}
          </button>
          <button class="pill-toggle" data-action="toggle-theme" title="Dark / Light Mode">
            ${isDark ? '☀️' : '🌙'}
          </button>
        </div>
      </header>
      <main class="page-container">${mainHtml}</main>
      <footer class="site-footer no-print">
        <span>Vara Koto Pro • 100% Offline &amp; Client-Side</span>
      </footer>
    `;

    bindDynamicInputs(state);
  }

  function bindDynamicInputs(state) {
    // Home search & filter
    const searchEl = document.getElementById('sessionSearchInput');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        VK.store.notify();
        const fresh = document.getElementById('sessionSearchInput');
        if (fresh) { fresh.focus(); fresh.setSelectionRange(fresh.value.length, fresh.value.length); }
      });
    }

    const filterEl = document.getElementById('sessionScenarioFilter');
    if (filterEl) {
      filterEl.addEventListener('change', (e) => {
        state.filterScenario = e.target.value;
        VK.store.notify();
      });
    }

    const importInput = document.getElementById('importJsonInput');
    if (importInput) {
      importInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.expenses)) {
              throw new Error('Invalid file');
            }
            parsed.id = VK.sanitize.generateId('sess');
            VK.store.openSession(parsed);
            VK.uiModals.showToast('Session imported!');
          } catch (err) {
            VK.uiModals.showToast('Invalid JSON backup file.');
          }
        };
        reader.readAsText(file);
      });
    }

    // Session inline title
    const titleQuick = document.getElementById('sessionTitleQuick');
    if (titleQuick) {
      titleQuick.addEventListener('change', (e) => {
        const val = VK.sanitize.sanitizeText(e.target.value, 80);
        if (val) VK.store.mutateSession((s) => { s.title = val; });
      });
    }

    // Setup tab fields
    document.getElementById('setupTitle')?.addEventListener('change', (e) => {
      const val = VK.sanitize.sanitizeText(e.target.value, 80);
      if (val) VK.store.mutateSession((s) => { s.title = val; });
    });
    document.getElementById('setupDate')?.addEventListener('change', (e) => {
      VK.store.mutateSession((s) => { s.createdAt = e.target.value; });
    });
    document.getElementById('setupCurrency')?.addEventListener('change', (e) => {
      VK.store.mutateSession((s) => { s.currency = e.target.value; });
    });
    document.getElementById('setupRounding')?.addEventListener('change', (e) => {
      VK.store.mutateSession((s) => { s.roundingStep = Number(e.target.value) || 0.01; });
    });

    // Quick add person
    document.getElementById('quickAddPersonForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('quickPersonName');
      const name = VK.sanitize.sanitizeText(inp?.value, 60);
      if (!name) return;
      VK.store.mutateSession((s) => {
        const newP = VK.templates.makePerson(name, s.people.length);
        s.people.push(newP);
      });
    });

    // Quick restaurant grid inputs
    document.querySelectorAll('.quick-item-name').forEach((inp) => {
      inp.addEventListener('change', () => {
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === inp.dataset.exp);
          const item = exp && exp.items.find((it) => it.id === inp.dataset.item);
          if (item) item.name = VK.sanitize.sanitizeText(inp.value, 80);
        });
      });
    });

    document.querySelectorAll('.quick-item-price').forEach((inp) => {
      inp.addEventListener('change', () => {
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === inp.dataset.exp);
          const item = exp && exp.items.find((it) => it.id === inp.dataset.item);
          if (item) item.price = VK.sanitize.toNonNegative(inp.value, 0);
        });
      });
    });

    document.querySelectorAll('.quick-extra').forEach((inp) => {
      inp.addEventListener('change', () => {
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === inp.dataset.exp);
          if (exp) {
            exp.extras = exp.extras || {};
            exp.extras[inp.dataset.field] = VK.sanitize.toNonNegative(inp.value, 0);
          }
        });
      });
    });

    document.querySelectorAll('.quick-payer').forEach((sel) => {
      sel.addEventListener('change', () => {
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === sel.dataset.exp);
          if (exp) exp.payers = [{ personId: sel.value, amount: exp.amount || 0, autoFull: true }];
        });
      });
    });

    // Attendance grid inline amount edit
    document.querySelectorAll('.inline-amt-input').forEach((inp) => {
      inp.addEventListener('change', () => {
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === inp.dataset.exp);
          if (exp) exp.amount = VK.sanitize.toNonNegative(inp.value, 0);
        });
      });
    });

    // Invoice person filter & hub select
    document.getElementById('invoiceFilterSelect')?.addEventListener('change', (e) => {
      state.invoiceFilterPerson = e.target.value;
      VK.store.notify();
    });
    document.getElementById('hubPersonSelect')?.addEventListener('change', (e) => {
      VK.store.mutateSession((s) => { s.hubPersonId = e.target.value; });
    });
  }

  function handleGlobalClick(e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    const state = VK.store.state;
    const t = VK.store.t;

    switch (action) {
      case 'toggle-lang':
        VK.store.setPrefs({ lang: state.prefs.lang === 'bn' ? 'en' : 'bn' });
        break;
      case 'toggle-digits':
        VK.store.setPrefs({ banglaDigits: !state.prefs.banglaDigits });
        break;
      case 'toggle-theme':
        VK.store.setPrefs({ theme: state.prefs.theme === 'dark' ? 'light' : 'dark' });
        break;
      case 'go-home':
        VK.store.goHome();
        break;
      case 'new-scenario': {
        const sess = VK.templates.createSessionFromScenario(target.dataset.scenario);
        VK.store.openSession(sess, 'expenses');
        break;
      }
      case 'demo-restaurant':
        VK.store.openSession(VK.templates.createDemoRestaurantSession(), 'expenses');
        break;
      case 'demo-travel':
        VK.store.openSession(VK.templates.createDemoTravelSession(), 'expenses');
        break;
      case 'open-session': {
        const found = state.sessions.find((s) => s.id === target.dataset.id);
        if (found) VK.store.openSession(found, 'expenses');
        break;
      }
      case 'dup-session':
        VK.store.duplicateSavedSession(target.dataset.id);
        break;
      case 'del-session':
        if (confirm(t('confirmDeleteSession'))) {
          VK.store.deleteSavedSession(target.dataset.id);
        }
        break;
      case 'use-template': {
        const tpl = state.customTemplates.find((x) => x.id === target.dataset.id);
        if (tpl) {
          const copy = VK.sanitize.deepClone(tpl);
          copy.id = VK.sanitize.generateId('sess');
          copy.createdAt = VK.sanitize.todayISO();
          copy.payments = [];
          VK.store.openSession(copy, 'expenses');
        }
        break;
      }
      case 'del-template':
        VK.store.deleteTemplate(target.dataset.id);
        break;
      case 'set-tab':
        VK.store.setTab(target.dataset.tab);
        break;
      case 'undo':
        VK.store.undo();
        break;
      case 'redo':
        VK.store.redo();
        break;
      case 'save-template':
        VK.store.saveCurrentAsTemplate();
        VK.uiModals.showToast('⭐ ' + t('saveTemplate'));
        break;
      case 'load-last-group': {
        const grp = VK.storage.loadLastGroup();
        if (grp.length > 0) {
          VK.store.mutateSession((s) => {
            s.people = grp.map((g, i) => VK.templates.makePerson(g.name, i, g));
            const allIds = s.people.map((p) => p.id);
            s.expenses.forEach((ex) => {
              ex.participants = allIds.slice();
              if (allIds[0]) ex.payers = [{ personId: allIds[0], amount: ex.amount || 0, autoFull: true }];
            });
          });
        }
        break;
      }
      case 'edit-person': {
        const p = state.currentSession?.people.find((x) => x.id === target.dataset.id);
        if (p) VK.uiModals.openPersonModal(p);
        break;
      }
      case 'remove-person': {
        const pid = target.dataset.id;
        const sess = state.currentSession;
        if (!sess) return;
        const used = sess.expenses.some((ex) =>
          (ex.participants || []).includes(pid) ||
          (ex.payers || []).some((py) => py.personId === pid) ||
          (ex.items || []).some((it) => (it.assignees || []).includes(pid))
        );
        if (used && !confirm(t('confirmRemovePersonUsed'))) return;
        VK.store.mutateSession((s) => {
          s.people = s.people.filter((x) => x.id !== pid);
          s.expenses.forEach((ex) => {
            ex.participants = (ex.participants || []).filter((id) => id !== pid);
            ex.payers = (ex.payers || []).filter((py) => py.personId !== pid);
            if (ex.payers.length === 0 && s.people[0]) {
              ex.payers = [{ personId: s.people[0].id, amount: ex.amount || 0, autoFull: true }];
            }
            (ex.items || []).forEach((it) => {
              it.assignees = (it.assignees || []).filter((id) => id !== pid);
            });
            ex.adjustments = (ex.adjustments || []).filter((a) => a.personId !== pid);
          });
        });
        break;
      }
      case 'add-expense':
        VK.uiModals.openExpenseModal(null);
        break;
      case 'edit-expense': {
        const exp = state.currentSession?.expenses.find((x) => x.id === target.dataset.id);
        if (exp) VK.uiModals.openExpenseModal(exp);
        break;
      }
      case 'dup-expense': {
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === target.dataset.id);
          if (!exp) return;
          const copy = VK.sanitize.deepClone(exp);
          copy.id = VK.sanitize.generateId('e');
          copy.title = `${copy.title} (Copy)`;
          s.expenses.push(copy);
        });
        break;
      }
      case 'del-expense':
        VK.store.mutateSession((s) => {
          s.expenses = s.expenses.filter((x) => x.id !== target.dataset.id);
        });
        break;
      case 'add-quick-item':
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === target.dataset.exp);
          if (exp) {
            exp.items = exp.items || [];
            exp.items.push({
              id: VK.sanitize.generateId('it'),
              name: '',
              price: 0,
              qty: 1,
              assignees: s.people.map((p) => p.id)
            });
          }
        });
        break;
      case 'del-quick-item':
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === target.dataset.exp);
          if (exp) exp.items = (exp.items || []).filter((it) => it.id !== target.dataset.item);
        });
        break;
      case 'toggle-item-assignee':
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === target.dataset.exp);
          const item = exp && exp.items.find((it) => it.id === target.dataset.item);
          if (!item) return;
          const pid = target.dataset.person;
          item.assignees = item.assignees || [];
          const idx = item.assignees.indexOf(pid);
          if (idx >= 0) item.assignees.splice(idx, 1);
          else item.assignees.push(pid);
        });
        break;
      case 'toggle-attendance':
        VK.store.mutateSession((s) => {
          const exp = s.expenses.find((x) => x.id === target.dataset.exp);
          if (!exp) return;
          const pid = target.dataset.person;
          exp.participants = exp.participants || [];
          const idx = exp.participants.indexOf(pid);
          if (idx >= 0) exp.participants.splice(idx, 1);
          else exp.participants.push(pid);
        });
        break;
      case 'set-settle-mode':
        VK.store.mutateSession((s) => {
          s.settlementMode = target.dataset.mode;
          if (!s.hubPersonId && s.people[0]) s.hubPersonId = s.people[0].id;
        });
        break;
      case 'mark-paid':
        VK.store.mutateSession((s) => {
          s.payments = s.payments || [];
          s.payments.push({
            id: VK.sanitize.generateId('pmt'),
            from: target.dataset.from,
            to: target.dataset.to,
            amount: Number(target.dataset.amt) || 0,
            status: 'paid',
            paidAt: new Date().toISOString()
          });
        });
        break;
      case 'undo-payment':
        VK.store.mutateSession((s) => {
          s.payments = (s.payments || []).filter((p) => p.id !== target.dataset.id);
        });
        break;
      case 'copy-wallet':
        VK.share.copyToClipboard(target.dataset.num || '').then(() => {
          VK.uiModals.showToast(t('copied') + ' ' + (target.dataset.num || ''));
        });
        break;
      case 'share-copy': {
        const calc = VK.calculator.calcSession(state.currentSession);
        const text = VK.share.buildShareText(state.currentSession, calc, state.prefs);
        VK.share.copyToClipboard(text).then(() => VK.uiModals.showToast(t('copied')));
        break;
      }
      case 'share-whatsapp': {
        const calc = VK.calculator.calcSession(state.currentSession);
        const text = VK.share.buildShareText(state.currentSession, calc, state.prefs);
        VK.share.openWhatsApp(text);
        break;
      }
      case 'export-png': {
        const calc = VK.calculator.calcSession(state.currentSession);
        VK.share.exportInvoicePNG(state.currentSession, calc, state.prefs);
        break;
      }
      case 'print-pdf':
        window.print();
        break;
      case 'export-csv': {
        const calc = VK.calculator.calcSession(state.currentSession);
        VK.share.exportCSV(state.currentSession, calc);
        break;
      }
      case 'export-json':
        VK.share.exportJSON(state.currentSession);
        break;
      case 'close-modal':
        VK.uiModals.closeModal();
        break;
    }
  }

  function bootstrap() {
    document.addEventListener('click', handleGlobalClick);
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && VK.store.state.view === 'session') {
        if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
        e.preventDefault();
        if (e.shiftKey) VK.store.redo();
        else VK.store.undo();
      }
      if (e.key === 'Escape') VK.uiModals.closeModal();
    });

    VK.store.subscribe(renderApp);
    VK.store.init();

    // Register Service Worker only on http/https (avoids file:// errors)
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(typeof window !== 'undefined' ? window : globalThis);
