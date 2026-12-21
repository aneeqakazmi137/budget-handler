/**
 * Budget Handler — Main Application Controller
 * Handles state initialization, SPA navigation, mobile drawer, view rendering, modals, and toasts.
 */
(function (global) {
  'use strict';

  const BH = (global.BudgetHandler = global.BudgetHandler || {});

  const VIEW_TITLES = {
    dashboard: 'Dashboard',
    transactions: 'Transactions',
    budget: 'Monthly Budget',
    analytics: 'Analytics',
    savings: 'Savings Goals',
    settings: 'Settings'
  };

  const state = {
    currentUser: null,
    transactions: [],
    budget: null,
    savings: [],
    preferences: { currency: 'PKR', compactNumbers: false },
    currentView: 'dashboard',
    analyticsPeriod: '',
    filters: {
      search: '',
      type: 'all',
      category: 'all',
      sort: 'date-desc'
    },
    uiVersion: '1.1-enhanced'
  };

  let lastFocusedEl = null;
  let confirmCallback = null;
  let applicationInitialized = false;

  /* ========================================================================
     Helpers
     ======================================================================== */

  function byId(id) {
    return document.getElementById(id);
  }

  function clearChildren(el) {
    if (!el) return;
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function formatMoney(amount) {
    const currency = (state.preferences && state.preferences.currency) || 'PKR';
    const compact = Boolean(state.preferences && state.preferences.compactNumbers);
    if (BH.Utils && typeof BH.Utils.formatCurrency === 'function') {
      return BH.Utils.formatCurrency(amount, currency, compact);
    }
    const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
    return currency + ' ' + safe.toFixed(2);
  }

  function formatDateDisplay(isoDate) {
    if (BH.Utils && typeof BH.Utils.formatDate === 'function') {
      return BH.Utils.formatDate(isoDate);
    }
    return isoDate || '';
  }

  function getCurrentMonth() {
    if (BH.Utils && typeof BH.Utils.getCurrentMonthKey === 'function') {
      return BH.Utils.getCurrentMonthKey();
    }
    const now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  }

  function getTodayISO() {
    if (BH.Utils && typeof BH.Utils.getTodayLocalISO === 'function') {
      return BH.Utils.getTodayLocalISO();
    }
    const now = new Date();
    return (
      now.getFullYear() +
      '-' +
      String(now.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(now.getDate()).padStart(2, '0')
    );
  }

  function formatMonthName(monthKey) {
    if (typeof monthKey !== 'string' || !/^\d{4}-\d{2}$/.test(monthKey)) {
      return String(monthKey || '');
    }
    const parts = monthKey.split('-');
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }

  function syncStateFromStorage() {
    if (!BH.Storage || typeof BH.Storage.loadAll !== 'function') {
      return { hadCorruption: false, storageAvailable: false };
    }
    const loaded = BH.Storage.loadAll();
    state.transactions = Array.isArray(loaded.transactions) ? loaded.transactions : [];
    state.budget = loaded.budget || null;
    state.savings = Array.isArray(loaded.savings) ? loaded.savings : [];
    state.preferences = loaded.preferences || { currency: 'PKR', compactNumbers: false };
    return {
      hadCorruption: Boolean(loaded.hadCorruption),
      storageAvailable: loaded.storageAvailable !== false,
      legacyStorageUnavailable: Boolean(loaded.legacyStorageUnavailable),
      legacyCleanupFailed: Boolean(loaded.legacyCleanupFailed)
    };
  }

  /* ========================================================================
     Toasts
     ======================================================================== */

  function showToast(message, type) {
    const container = byId('toast-container');
    if (!container || !message) return;

    const variant = type === 'success' || type === 'error' || type === 'warning' ? type : 'info';
    const toast = document.createElement('div');
    toast.className = 'toast toast--' + variant;
    toast.setAttribute('role', 'status');
    toast.textContent = message;

    container.appendChild(toast);

    global.setTimeout(function () {
      if (toast.parentNode === container) {
        container.removeChild(toast);
      }
    }, 3600);
  }

  /* ========================================================================
     Navigation & Mobile Drawer
     ======================================================================== */

  function closeMobileDrawer() {
    const sidebar = byId('sidebar');
    const backdrop = byId('sidebar-backdrop');
    const menuBtn = byId('menu-toggle-btn');

    if (sidebar) sidebar.classList.remove('is-open');
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  function openMobileDrawer() {
    const sidebar = byId('sidebar');
    const backdrop = byId('sidebar-backdrop');
    const menuBtn = byId('menu-toggle-btn');
    const closeBtn = byId('sidebar-close-btn');

    if (sidebar) sidebar.classList.add('is-open');
    if (backdrop) {
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    if (closeBtn) closeBtn.focus();
  }

  function switchView(viewName) {
    if (!VIEW_TITLES[viewName]) return;
    state.currentView = viewName;

    const views = document.querySelectorAll('.view');
    for (let i = 0; i < views.length; i += 1) {
      const el = views[i];
      const isTarget = el.id === 'view-' + viewName;
      el.classList.toggle('is-active', isTarget);
    }

    const navItems = document.querySelectorAll('.nav-item');
    for (let i = 0; i < navItems.length; i += 1) {
      const btn = navItems[i];
      const active = btn.getAttribute('data-view') === viewName;
      btn.classList.toggle('is-active', active);
      if (active) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    }

    const titleEl = byId('page-title');
    if (titleEl) titleEl.textContent = VIEW_TITLES[viewName];

    closeMobileDrawer();

    // Re-render active view so charts resize cleanly when becoming visible
    if (viewName === 'dashboard') {
      renderDashboard();
    } else if (viewName === 'analytics') {
      renderAnalytics();
    }
  }

  /* ========================================================================
     Shared UI Builders (Safe DOM Creation)
     ======================================================================== */

  function createTransactionRow(tx) {
    const row = document.createElement('div');
    row.className = 'tx-row';
    row.setAttribute('data-tx-id', tx.id);

    const isIncome = tx.type === 'income';
    const badge = document.createElement('span');
    badge.className = 'tx-type-badge ' + (isIncome ? 'is-income' : 'is-expense');
    badge.textContent = isIncome ? '+ Income' : '- Expense';

    const main = document.createElement('div');
    main.className = 'tx-main';

    const catEl = document.createElement('span');
    catEl.className = 'tx-category';
    catEl.textContent = tx.category || 'Other';
    main.appendChild(catEl);

    if (tx.note) {
      const noteEl = document.createElement('span');
      noteEl.className = 'tx-note';
      noteEl.textContent = tx.note;
      main.appendChild(noteEl);
    }

    const dateEl = document.createElement('span');
    dateEl.className = 'tx-date';
    dateEl.textContent = formatDateDisplay(tx.date);
    main.appendChild(dateEl);

    const amountEl = document.createElement('span');
    amountEl.className = 'tx-amount ' + (isIncome ? 'is-income' : 'is-expense');
    amountEl.textContent = (isIncome ? '+' : '-') + formatMoney(tx.amount);

    const actions = document.createElement('div');
    actions.className = 'tx-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary btn-sm';
    editBtn.textContent = 'Edit';
    editBtn.setAttribute('aria-label', 'Edit ' + (tx.category || 'transaction'));
    editBtn.addEventListener('click', function () {
      openTransactionModal(tx);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.setAttribute('aria-label', 'Delete ' + (tx.category || 'transaction'));
    delBtn.addEventListener('click', function () {
      openConfirmModal(
        'Delete Transaction',
        'Are you sure you want to delete this ' + tx.type + ' record (' + formatMoney(tx.amount) + ')?',
        async function () {
          const res = await BH.Transactions.deleteTransaction(tx.id);
          if (res.ok) {
            syncStateFromStorage();
            renderAll();
            showToast('Transaction deleted.', 'info');
          } else {
            showToast(res.error || 'Could not delete transaction.', 'error');
          }
        }
      );
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    row.appendChild(badge);
    row.appendChild(main);
    row.appendChild(amountEl);
    row.appendChild(actions);

    return row;
  }

  function updateDemoBadge() {
    const badge = byId('demo-data-badge');
    if (!badge) return;

    const hasDemoTx = state.transactions.some(function (t) { return Boolean(t && t.isDemo); });
    const hasDemoBudget = Boolean(state.budget && state.budget.isDemo);
    const hasDemoGoals = state.savings.some(function (g) { return Boolean(g && g.isDemo); });

    badge.hidden = !(hasDemoTx || hasDemoBudget || hasDemoGoals);
  }

  /* ========================================================================
     View Renderers
     ======================================================================== */

  function renderDashboard() {
    const monthKey = getCurrentMonth();
    const totals = BH.Transactions.calculateTotals(state.transactions, monthKey);
    const budgetSummary = BH.Budget.getBudgetSummary(state.transactions, state.budget, monthKey);

    const balanceEl = byId('card-balance-value');
    const incomeEl = byId('card-income-value');
    const expenseEl = byId('card-expense-value');
    const budgetValEl = byId('card-budget-value');
    const budgetMetaEl = byId('card-budget-meta');
    const budgetStatusEl = byId('card-budget-status');

    if (balanceEl) balanceEl.textContent = formatMoney(totals.totalBalance);
    if (incomeEl) incomeEl.textContent = formatMoney(totals.monthlyIncome);
    if (expenseEl) expenseEl.textContent = formatMoney(totals.monthlyExpenses);

    if (budgetStatusEl) {
      budgetStatusEl.className = 'status-badge is-' + budgetSummary.status;
      budgetStatusEl.textContent = budgetSummary.statusLabel;
    }

    if (budgetValEl) {
      budgetValEl.textContent = budgetSummary.hasBudget ? formatMoney(budgetSummary.remaining) : '—';
    }
    if (budgetMetaEl) {
      budgetMetaEl.textContent = budgetSummary.hasBudget
        ? Math.round(budgetSummary.percentage) + '% of ' + formatMoney(budgetSummary.limit) + ' used'
        : 'No monthly limit set';
    }

    // Safe to spend today
    const safeSpend = BH.Budget.getSafeToSpend(state.transactions, state.budget, monthKey);
    const safeValueEl = byId('safe-spend-value');
    const safeMetaEl = byId('safe-spend-meta');
    const safeDaysEl = byId('safe-spend-days');
    if (safeValueEl) {
      safeValueEl.textContent = safeSpend.hasBudget ? formatMoney(safeSpend.amount) : '—';
    }
    if (safeDaysEl) {
      safeDaysEl.textContent = safeSpend.hasBudget ? String(safeSpend.daysLeft) : '—';
    }
    if (safeMetaEl) {
      if (!safeSpend.hasBudget) {
        safeMetaEl.textContent = 'Set a monthly limit to see your daily allowance.';
      } else if (safeSpend.overspent > 0) {
        safeMetaEl.textContent =
          'Budget used up — over by ' + formatMoney(safeSpend.overspent) + ' this month.';
      } else {
        safeMetaEl.textContent =
          formatMoney(safeSpend.remaining) + ' left ÷ ' + safeSpend.daysLeft + ' days left this month';
      }
    }

    // Charts
    if (BH.Analytics && typeof BH.Analytics.renderDashboardCharts === 'function') {
      BH.Analytics.renderDashboardCharts(state.transactions, monthKey, state.preferences);
    }

    // Recent transactions (top 5)
    const recentList = byId('dash-recent-list');
    const recentEmpty = byId('dash-recent-empty');
    if (recentList && recentEmpty) {
      clearChildren(recentList);
      const recent = BH.Transactions.filterAndSort(state.transactions, { sort: 'date-desc' }).slice(0, 5);
      if (recent.length === 0) {
        recentList.hidden = true;
        recentEmpty.hidden = false;
      } else {
        recentList.hidden = false;
        recentEmpty.hidden = true;
        for (let i = 0; i < recent.length; i += 1) {
          recentList.appendChild(createTransactionRow(recent[i]));
        }
      }
    }

    // Savings overview (up to 4)
    const savingsList = byId('dash-savings-list');
    const savingsEmpty = byId('dash-savings-empty');
    if (savingsList && savingsEmpty) {
      clearChildren(savingsList);
      const preview = state.savings.slice(0, 4);
      if (preview.length === 0) {
        savingsList.hidden = true;
        savingsEmpty.hidden = false;
      } else {
        savingsList.hidden = false;
        savingsEmpty.hidden = true;
        for (let i = 0; i < preview.length; i += 1) {
          const goal = preview[i];
          const progress = BH.Savings.getGoalProgress(goal);

          const item = document.createElement('div');
          item.className = 'savings-preview-item';

          const header = document.createElement('div');
          header.className = 'goal-card__amounts';

          const nameSpan = document.createElement('strong');
          nameSpan.textContent = goal.name;

          const pctSpan = document.createElement('span');
          pctSpan.textContent = Math.round(progress.percentage) + '%';

          header.appendChild(nameSpan);
          header.appendChild(pctSpan);

          const track = document.createElement('div');
          track.className = 'progress-track';
          const fill = document.createElement('div');
          fill.className = 'progress-fill is-normal';
          fill.style.width = progress.percentage + '%';
          track.appendChild(fill);

          const sub = document.createElement('span');
          sub.className = 'summary-meta';
          sub.textContent = formatMoney(progress.saved) + ' of ' + formatMoney(progress.target);

          item.appendChild(header);
          item.appendChild(track);
          item.appendChild(sub);
          savingsList.appendChild(item);
        }
      }
    }
  }

  function populateTransactionFilterCategories() {
    const select = byId('tx-filter-category');
    if (!select) return;

    const currentVal = state.filters.category || 'all';
    const seen = {};
    const categories = [];

    const defaults = (BH.CATEGORIES && BH.CATEGORIES.expense ? BH.CATEGORIES.expense : []).concat(
      BH.CATEGORIES && BH.CATEGORIES.income ? BH.CATEGORIES.income : []
    );

    for (let i = 0; i < defaults.length; i += 1) {
      if (!seen[defaults[i]]) {
        seen[defaults[i]] = true;
        categories.push(defaults[i]);
      }
    }
    for (let i = 0; i < state.transactions.length; i += 1) {
      const cat = state.transactions[i] && state.transactions[i].category;
      if (cat && !seen[cat]) {
        seen[cat] = true;
        categories.push(cat);
      }
    }

    clearChildren(select);
    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'All Categories';
    select.appendChild(allOpt);

    for (let i = 0; i < categories.length; i += 1) {
      const opt = document.createElement('option');
      opt.value = categories[i];
      opt.textContent = categories[i];
      select.appendChild(opt);
    }

    select.value = seen[currentVal] ? currentVal : 'all';
    state.filters.category = select.value;
  }

  function renderTransactions() {
    populateTransactionFilterCategories();

    const listEl = byId('tx-list');
    const emptyEl = byId('tx-empty-state');
    const summaryEl = byId('tx-filter-summary');

    const filtered = BH.Transactions.filterAndSort(state.transactions, state.filters);

    if (summaryEl) {
      let net = 0;
      for (let i = 0; i < filtered.length; i += 1) {
        const t = filtered[i];
        net += t.type === 'income' ? Number(t.amount) : -Number(t.amount);
      }
      summaryEl.textContent =
        'Showing ' + filtered.length + ' of ' + state.transactions.length + ' transactions • Net: ' + formatMoney(net);
    }

    if (listEl && emptyEl) {
      clearChildren(listEl);
      if (filtered.length === 0) {
        listEl.hidden = true;
        emptyEl.hidden = false;
      } else {
        listEl.hidden = false;
        emptyEl.hidden = true;
        for (let i = 0; i < filtered.length; i += 1) {
          listEl.appendChild(createTransactionRow(filtered[i]));
        }
      }
    }
  }

  function renderBudget() {
    const monthKey = getCurrentMonth();
    const summary = BH.Budget.getBudgetSummary(state.transactions, state.budget, monthKey);

    const monthLabel = byId('budget-month-label');
    const limitInput = byId('budget-limit-input');
    const badgeEl = byId('budget-status-badge');
    const spentEl = byId('budget-spent-value');
    const limitEl = byId('budget-limit-value');
    const remainingEl = byId('budget-remaining-value');
    const percentEl = byId('budget-percent-value');
    const progressEl = byId('budget-progress-bar');
    const warningEl = byId('budget-warning-banner');
    const emptyEl = byId('budget-empty-state');

    if (monthLabel) {
      monthLabel.textContent = 'Active Month: ' + formatMonthName(monthKey) + ' (' + monthKey + ')';
    }
    if (limitInput && document.activeElement !== limitInput) {
      limitInput.value = summary.hasBudget ? String(summary.limit) : '';
    }

    if (badgeEl) {
      badgeEl.className = 'status-badge is-' + summary.status;
      badgeEl.textContent = summary.statusLabel;
    }

    if (spentEl) spentEl.textContent = formatMoney(summary.spent);
    if (limitEl) limitEl.textContent = summary.hasBudget ? formatMoney(summary.limit) : '—';
    if (remainingEl) remainingEl.textContent = summary.hasBudget ? formatMoney(summary.remaining) : '—';
    if (percentEl) percentEl.textContent = summary.hasBudget ? Math.round(summary.percentage) + '%' : '0%';

    if (progressEl) {
      const clamped = Math.min(100, Math.max(0, summary.percentage));
      progressEl.style.width = clamped + '%';
      progressEl.className = 'progress-fill is-' + (summary.status === 'unset' ? 'normal' : summary.status);
    }

    if (warningEl) {
      if (summary.status === 'warning') {
        warningEl.hidden = false;
        warningEl.className = 'warning-banner is-warning';
        warningEl.textContent =
          'Approaching limit: You have used ' +
          Math.round(summary.percentage) +
          '% of your monthly budget (' +
          formatMoney(summary.remaining) +
          ' remaining).';
      } else if (summary.status === 'exceeded') {
        warningEl.hidden = false;
        warningEl.className = 'warning-banner is-exceeded';
        const overBy = Math.max(0, summary.spent - summary.limit);
        warningEl.textContent =
          'Budget exceeded: Monthly spending is over your limit by ' + formatMoney(overBy) + '.';
      } else {
        warningEl.hidden = true;
        warningEl.textContent = '';
      }
    }

    if (emptyEl) {
      emptyEl.hidden = summary.hasBudget;
    }
  }

  function populateAnalyticsPeriodSelect() {
    const select = byId('analytics-month-select');
    if (!select) return;

    const currentMonth = getCurrentMonth();
    const monthsMap = {};
    monthsMap[currentMonth] = true;

    for (let i = 0; i < state.transactions.length; i += 1) {
      const tx = state.transactions[i];
      if (tx && typeof tx.date === 'string' && /^\d{4}-\d{2}/.test(tx.date)) {
        monthsMap[tx.date.slice(0, 7)] = true;
      }
    }

    const months = Object.keys(monthsMap).sort(function (a, b) {
      return b.localeCompare(a);
    });

    const prevVal = state.analyticsPeriod || currentMonth;
    clearChildren(select);

    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'All Time';
    select.appendChild(allOpt);

    for (let i = 0; i < months.length; i += 1) {
      const opt = document.createElement('option');
      opt.value = months[i];
      opt.textContent = formatMonthName(months[i]);
      select.appendChild(opt);
    }

    if (prevVal === 'all' || monthsMap[prevVal]) {
      select.value = prevVal;
    } else {
      select.value = currentMonth;
    }
    state.analyticsPeriod = select.value;
  }

  function renderAnalytics() {
    populateAnalyticsPeriodSelect();
    const period = state.analyticsPeriod || getCurrentMonth();

    const catData = BH.Analytics.getExpenseByCategory(state.transactions, period);
    const ieData = BH.Analytics.getIncomeVsExpense(state.transactions, period);

    let expenseCount = 0;
    for (let i = 0; i < state.transactions.length; i += 1) {
      const tx = state.transactions[i];
      if (!tx || tx.type !== 'expense') continue;
      if (period === 'all' || (typeof tx.date === 'string' && tx.date.slice(0, 7) === period)) {
        expenseCount += 1;
      }
    }

    const avgExpense = expenseCount > 0 ? ieData.expense / expenseCount : 0;
    const savingsRate = ieData.income > 0 ? ((ieData.income - ieData.expense) / ieData.income) * 100 : 0;

    const topCatEl = byId('analytics-top-category');
    const avgExpEl = byId('analytics-avg-expense');
    const savRateEl = byId('analytics-savings-rate');

    if (topCatEl) {
      topCatEl.textContent =
        catData.items.length > 0
          ? catData.items[0].category + ' (' + Math.round(catData.items[0].percentage) + '%)'
          : '—';
    }
    if (avgExpEl) avgExpEl.textContent = formatMoney(avgExpense);
    if (savRateEl) savRateEl.textContent = Math.round(savingsRate) + '%';

    if (BH.Analytics && typeof BH.Analytics.renderAnalyticsCharts === 'function') {
      BH.Analytics.renderAnalyticsCharts(state.transactions, period, state.preferences);
    }
  }

  function renderSavings() {
    const grid = byId('savings-grid');
    const emptyEl = byId('savings-empty-state');
    if (!grid || !emptyEl) return;

    clearChildren(grid);

    if (state.savings.length === 0) {
      grid.hidden = true;
      emptyEl.hidden = false;
      return;
    }

    grid.hidden = false;
    emptyEl.hidden = true;

    for (let i = 0; i < state.savings.length; i += 1) {
      const goal = state.savings[i];
      const progress = BH.Savings.getGoalProgress(goal);

      const card = document.createElement('article');
      card.className = 'goal-card glass-panel';

      const header = document.createElement('div');
      header.className = 'goal-card__header';

      const nameEl = document.createElement('h2');
      nameEl.className = 'goal-card__name';
      nameEl.textContent = goal.name;

      const badge = document.createElement('span');
      badge.className = 'status-badge ' + (progress.isReached ? 'is-normal' : 'is-unset');
      badge.textContent = progress.isReached ? 'Reached' : Math.round(progress.percentage) + '%';

      header.appendChild(nameEl);
      header.appendChild(badge);

      const amounts = document.createElement('div');
      amounts.className = 'goal-card__amounts';

      const savedSpan = document.createElement('span');
      savedSpan.textContent = 'Saved: ' + formatMoney(progress.saved);

      const targetSpan = document.createElement('span');
      targetSpan.textContent = 'Target: ' + formatMoney(progress.target);

      amounts.appendChild(savedSpan);
      amounts.appendChild(targetSpan);

      const track = document.createElement('div');
      track.className = 'progress-track';
      const fill = document.createElement('div');
      fill.className = 'progress-fill is-normal';
      fill.style.width = progress.percentage + '%';
      track.appendChild(fill);

      const remainingEl = document.createElement('p');
      remainingEl.className = 'summary-meta';
      remainingEl.textContent = progress.isReached
        ? 'Goal target reached!'
        : formatMoney(progress.remaining) + ' remaining to reach target';

      const actions = document.createElement('div');
      actions.className = 'goal-card__actions';

      const contribBtn = document.createElement('button');
      contribBtn.type = 'button';
      contribBtn.className = 'btn btn-primary btn-sm';
      contribBtn.textContent = '+ Contribute';
      contribBtn.addEventListener('click', function () {
        openContribModal(goal);
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-secondary btn-sm';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', function () {
        openGoalModal(goal);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger btn-sm';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', function () {
        openConfirmModal(
          'Delete Savings Goal',
          'Are you sure you want to delete "' + goal.name + '"?',
          async function () {
              const res = await BH.Savings.deleteGoal(goal.id);
            if (res.ok) {
              syncStateFromStorage();
              renderAll();
              showToast('Savings goal deleted.', 'info');
            } else {
              showToast(res.error || 'Could not delete goal.', 'error');
            }
          }
        );
      });

      actions.appendChild(contribBtn);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      card.appendChild(header);
      card.appendChild(amounts);
      card.appendChild(track);
      card.appendChild(remainingEl);
      card.appendChild(actions);

      grid.appendChild(card);
    }
  }

  function renderSettings() {
    const currencySelect = byId('pref-currency');
    const compactCheckbox = byId('pref-compact-numbers');

    if (currencySelect) {
      currencySelect.value = (state.preferences && state.preferences.currency) || 'PKR';
    }
    if (compactCheckbox) {
      compactCheckbox.checked = Boolean(state.preferences && state.preferences.compactNumbers);
    }
  }

  function renderAll() {
    updateDemoBadge();
    renderDashboard();
    renderTransactions();
    renderBudget();
    renderAnalytics();
    renderSavings();
    renderSettings();
  }

  /* ========================================================================
     Modals & Focus Management
     ======================================================================== */

  function openModalElement(modalEl, focusEl) {
    if (!modalEl) return;
    lastFocusedEl = document.activeElement;
    modalEl.hidden = false;
    if (focusEl && typeof focusEl.focus === 'function') {
      focusEl.focus();
    }
  }

  function closeModalElement(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function closeAllModals() {
    const modals = document.querySelectorAll('.modal-backdrop');
    for (let i = 0; i < modals.length; i += 1) {
      if (!modals[i].hidden) {
        closeModalElement(modals[i]);
      }
    }
    confirmCallback = null;
  }

  function populateTxModalCategories(type, selectedCategory) {
    const select = byId('tx-category');
    if (!select) return;
    const list =
      (BH.CATEGORIES && BH.CATEGORIES[type]) ||
      (type === 'income'
        ? ['Salary', 'Allowance', 'Freelance', 'Gift', 'Other']
        : ['Food', 'Transport', 'Bills', 'Shopping', 'Education', 'Health', 'Entertainment', 'Other']);

    clearChildren(select);
    for (let i = 0; i < list.length; i += 1) {
      const opt = document.createElement('option');
      opt.value = list[i];
      opt.textContent = list[i];
      select.appendChild(opt);
    }

    if (selectedCategory && list.indexOf(selectedCategory) !== -1) {
      select.value = selectedCategory;
    } else if (list.length > 0) {
      select.value = list[0];
    }
  }

  function openTransactionModal(tx) {
    const modal = byId('tx-modal');
    const titleEl = byId('tx-modal-title');
    const idEl = byId('tx-id');
    const expRadio = byId('tx-type-expense');
    const incRadio = byId('tx-type-income');
    const amountEl = byId('tx-amount');
    const dateEl = byId('tx-date');
    const noteEl = byId('tx-note');
    const errEl = byId('tx-form-error');

    if (errEl) {
      errEl.hidden = true;
      errEl.textContent = '';
    }

    if (tx) {
      if (titleEl) titleEl.textContent = 'Edit Transaction';
      if (idEl) idEl.value = tx.id;
      const type = tx.type === 'income' ? 'income' : 'expense';
      if (expRadio) expRadio.checked = type === 'expense';
      if (incRadio) incRadio.checked = type === 'income';
      populateTxModalCategories(type, tx.category);
      if (amountEl) amountEl.value = String(tx.amount);
      if (dateEl) dateEl.value = tx.date || getTodayISO();
      if (noteEl) noteEl.value = tx.note || '';
    } else {
      if (titleEl) titleEl.textContent = 'Add Transaction';
      if (idEl) idEl.value = '';
      if (expRadio) expRadio.checked = true;
      if (incRadio) incRadio.checked = false;
      populateTxModalCategories('expense');
      if (amountEl) amountEl.value = '';
      if (dateEl) dateEl.value = getTodayISO();
      if (noteEl) noteEl.value = '';
    }

    openModalElement(modal, amountEl);
  }

  function openGoalModal(goal) {
    const modal = byId('goal-modal');
    const titleEl = byId('goal-modal-title');
    const idEl = byId('goal-id');
    const nameEl = byId('goal-name');
    const targetEl = byId('goal-target');
    const savedEl = byId('goal-saved');
    const errEl = byId('goal-form-error');

    if (errEl) {
      errEl.hidden = true;
      errEl.textContent = '';
    }

    if (goal) {
      if (titleEl) titleEl.textContent = 'Edit Savings Goal';
      if (idEl) idEl.value = goal.id;
      if (nameEl) nameEl.value = goal.name || '';
      if (targetEl) targetEl.value = String(goal.targetAmount || '');
      if (savedEl) savedEl.value = String(goal.savedAmount || 0);
    } else {
      if (titleEl) titleEl.textContent = 'New Savings Goal';
      if (idEl) idEl.value = '';
      if (nameEl) nameEl.value = '';
      if (targetEl) targetEl.value = '';
      if (savedEl) savedEl.value = '0';
    }

    openModalElement(modal, nameEl);
  }

  function openContribModal(goal) {
    const modal = byId('contrib-modal');
    const idEl = byId('contrib-goal-id');
    const nameEl = byId('contrib-goal-name');
    const amountEl = byId('contrib-amount');
    const errEl = byId('contrib-form-error');

    if (errEl) {
      errEl.hidden = true;
      errEl.textContent = '';
    }

    if (idEl) idEl.value = goal.id;
    if (nameEl) nameEl.textContent = 'Goal: ' + goal.name;
    if (amountEl) amountEl.value = '';

    openModalElement(modal, amountEl);
  }

  function openConfirmModal(title, message, onConfirm) {
    const modal = byId('confirm-modal');
    const titleEl = byId('confirm-modal-title');
    const msgEl = byId('confirm-modal-message');
    const cancelBtn = byId('confirm-cancel-btn');

    if (titleEl) titleEl.textContent = title || 'Confirm Action';
    if (msgEl) msgEl.textContent = message || 'Are you sure?';
    confirmCallback = typeof onConfirm === 'function' ? onConfirm : null;

    openModalElement(modal, cancelBtn);
  }

  /* ========================================================================
     Event Wiring
     ======================================================================== */

  function bindEvents() {
    const logoutBtn = byId('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        const result = BH.Storage.signOut();
        if (!result.ok) {
          showToast(result.error || 'Could not sign out.', 'error');
          return;
        }
        state.currentUser = null;
        state.transactions = [];
        state.budget = null;
        state.savings = [];
        state.preferences = { currency: 'PKR', compactNumbers: false };
        byId('auth-screen').hidden = false;
        document.body.classList.add('is-unauthenticated', 'is-landing');
        setAuthMode('login');
        const loginUsername = byId('auth-login-username');
        if (loginUsername) loginUsername.focus();
      });
    }

    // Sidebar navigation
    const navItems = document.querySelectorAll('.nav-item[data-view]');
    for (let i = 0; i < navItems.length; i += 1) {
      navItems[i].addEventListener('click', function () {
        const view = this.getAttribute('data-view');
        switchView(view);
      });
    }

    // Cross-view navigation buttons ([data-nav-target])
    document.addEventListener('click', function (e) {
      const navTargetBtn = e.target.closest('[data-nav-target]');
      if (navTargetBtn) {
        switchView(navTargetBtn.getAttribute('data-nav-target'));
        return;
      }
      const openTxBtn = e.target.closest('[data-open-tx-modal="true"]');
      if (openTxBtn) {
        openTransactionModal(null);
      }
    });

    // Mobile drawer
    const menuBtn = byId('menu-toggle-btn');
    const closeSidebarBtn = byId('sidebar-close-btn');
    const backdrop = byId('sidebar-backdrop');
    if (menuBtn) menuBtn.addEventListener('click', openMobileDrawer);
    if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeMobileDrawer);
    if (backdrop) backdrop.addEventListener('click', closeMobileDrawer);

    // Header Add Transaction
    const headerAddBtn = byId('header-add-btn');
    if (headerAddBtn) {
      headerAddBtn.addEventListener('click', function () {
        openTransactionModal(null);
      });
    }

    // Transaction filters
    const searchInput = byId('tx-search');
    const typeSelect = byId('tx-filter-type');
    const catSelect = byId('tx-filter-category');
    const sortSelect = byId('tx-sort');
    const clearFiltersBtn = byId('tx-clear-filters');

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.filters.search = this.value;
        renderTransactions();
      });
    }
    if (typeSelect) {
      typeSelect.addEventListener('change', function () {
        state.filters.type = this.value;
        renderTransactions();
      });
    }
    if (catSelect) {
      catSelect.addEventListener('change', function () {
        state.filters.category = this.value;
        renderTransactions();
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        state.filters.sort = this.value;
        renderTransactions();
      });
    }
    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener('click', function () {
        state.filters = { search: '', type: 'all', category: 'all', sort: 'date-desc' };
        if (searchInput) searchInput.value = '';
        if (typeSelect) typeSelect.value = 'all';
        if (catSelect) catSelect.value = 'all';
        if (sortSelect) sortSelect.value = 'date-desc';
        renderTransactions();
      });
    }

    // Budget form
    const budgetForm = byId('budget-form');
    if (budgetForm) {
      budgetForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const input = byId('budget-limit-input');
        const errEl = byId('budget-limit-error');
        const res = await BH.Budget.setMonthlyBudget(
          input ? input.value : '',
          getCurrentMonth(),
          state.preferences.currency
        );

        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error || 'Please enter a valid positive limit.';
            errEl.hidden = false;
          }
          return;
        }

        if (errEl) {
          errEl.hidden = true;
          errEl.textContent = '';
        }
        syncStateFromStorage();
        renderAll();
        showToast('Monthly budget saved.', 'success');
      });
    }

    // Analytics period selector
    const analyticsPeriodSelect = byId('analytics-month-select');
    if (analyticsPeriodSelect) {
      analyticsPeriodSelect.addEventListener('change', function () {
        state.analyticsPeriod = this.value;
        renderAnalytics();
      });
    }

    // Savings Add Goal button
    const addGoalBtn = byId('add-goal-btn');
    if (addGoalBtn) {
      addGoalBtn.addEventListener('click', function () {
        openGoalModal(null);
      });
    }

    // Settings
    const prefCurrency = byId('pref-currency');
    const prefCompact = byId('pref-compact-numbers');
    const loadDemoBtn = byId('load-demo-btn');
    const clearDemoBtn = byId('clear-demo-btn');
    const clearAllBtn = byId('clear-all-btn');

    if (prefCurrency) {
      prefCurrency.addEventListener('change', async function () {
        const nextPrefs = Object.assign({}, state.preferences, { currency: this.value });
        const res = await BH.Storage.savePreferences(nextPrefs);
        if (res && res.ok !== false) {
          state.preferences = nextPrefs;
          renderAll();
          showToast('Display currency updated to ' + this.value + ' (formatting only).', 'info');
        } else {
          showToast((res && res.error) || 'Failed to save preferences.', 'error');
        }
      });
    }

    if (prefCompact) {
      prefCompact.addEventListener('change', async function () {
        const nextPrefs = Object.assign({}, state.preferences, { compactNumbers: this.checked });
        const res = await BH.Storage.savePreferences(nextPrefs);
        if (res && res.ok !== false) {
          state.preferences = nextPrefs;
          renderAll();
          showToast('Number formatting preference updated.', 'info');
        } else {
          showToast((res && res.error) || 'Failed to save preferences.', 'error');
        }
      });
    }

    if (loadDemoBtn) {
      loadDemoBtn.addEventListener('click', async function () {
        const result = await BH.Storage.loadDemoData();
        if (result && result.ok === false) {
          showToast(result.error || 'Failed to load demo data.', 'error');
          return;
        }
        syncStateFromStorage();
        renderAll();
        showToast('Demo data loaded.', 'success');
      });
    }

    if (clearDemoBtn) {
      clearDemoBtn.addEventListener('click', async function () {
        const result = await BH.Storage.clearDemoData();
        if (result && result.ok === false) {
          showToast(result.error || 'Failed to remove demo data.', 'error');
          return;
        }
        syncStateFromStorage();
        renderAll();
        showToast('Demo data removed.', 'info');
      });
    }

    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', function () {
        openConfirmModal(
          'Clear All Browser Data',
          'This will permanently delete all transactions, monthly budgets, savings goals, and preferences from this browser.',
          async function () {
            const res = await BH.Storage.clearAllData();
            if (res && res.ok !== false) {
              const status = syncStateFromStorage();
              state.analyticsPeriod = getCurrentMonth();
              renderAll();
              showToast(
                (res.warning || (status.legacyCleanupFailed
                  ? 'SQLite data was cleared, but old browser storage could not be removed.'
                  : 'All local data cleared.')),
                res.warning || status.legacyCleanupFailed ? 'warning' : 'success'
              );
            } else {
              showToast((res && res.error) || 'Failed to clear local data.', 'error');
            }
          }
        );
      });
    }

    // Transaction Modal form & type toggle
    const txTypeExp = byId('tx-type-expense');
    const txTypeInc = byId('tx-type-income');
    if (txTypeExp) {
      txTypeExp.addEventListener('change', function () {
        if (this.checked) populateTxModalCategories('expense');
      });
    }
    if (txTypeInc) {
      txTypeInc.addEventListener('change', function () {
        if (this.checked) populateTxModalCategories('income');
      });
    }

    const txForm = byId('tx-form');
    if (txForm) {
      txForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const id = byId('tx-id').value;
        const type = byId('tx-type-income').checked ? 'income' : 'expense';
        const amount = byId('tx-amount').value;
        const category = byId('tx-category').value;
        const date = byId('tx-date').value;
        const note = byId('tx-note').value;
        const errEl = byId('tx-form-error');

        const res = id
          ? await BH.Transactions.updateTransaction(id, { type: type, amount: amount, category: category, date: date, note: note })
          : await BH.Transactions.addTransaction({ type: type, amount: amount, category: category, date: date, note: note });

        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error || 'Please check the transaction fields.';
            errEl.hidden = false;
          }
          return;
        }

        syncStateFromStorage();
        closeModalElement(byId('tx-modal'));
        renderAll();
        showToast(id ? 'Transaction updated.' : 'Transaction added.', 'success');
      });
    }

    // Goal Modal form
    const goalForm = byId('goal-form');
    if (goalForm) {
      goalForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const id = byId('goal-id').value;
        const name = byId('goal-name').value;
        const targetAmount = byId('goal-target').value;
        const savedAmount = byId('goal-saved').value;
        const errEl = byId('goal-form-error');

        const res = id
          ? await BH.Savings.updateGoal(id, { name: name, targetAmount: targetAmount, savedAmount: savedAmount })
          : await BH.Savings.createGoal({ name: name, targetAmount: targetAmount, savedAmount: savedAmount });

        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error || 'Please check the savings goal fields.';
            errEl.hidden = false;
          }
          return;
        }

        syncStateFromStorage();
        closeModalElement(byId('goal-modal'));
        renderAll();
        showToast(id ? 'Savings goal updated.' : 'Savings goal created.', 'success');
      });
    }

    // Contribution Modal form
    const contribForm = byId('contrib-form');
    if (contribForm) {
      contribForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const id = byId('contrib-goal-id').value;
        const amount = byId('contrib-amount').value;
        const errEl = byId('contrib-form-error');

        const res = await BH.Savings.addContribution(id, amount);
        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error || 'Please enter a valid positive contribution.';
            errEl.hidden = false;
          }
          return;
        }

        syncStateFromStorage();
        closeModalElement(byId('contrib-modal'));
        renderAll();
        showToast('Contribution added to goal.', 'success');
      });
    }

    // Confirm Modal OK button
    const confirmOkBtn = byId('confirm-ok-btn');
    if (confirmOkBtn) {
      confirmOkBtn.addEventListener('click', function () {
        const cb = confirmCallback;
        closeModalElement(byId('confirm-modal'));
        confirmCallback = null;
        if (cb) {
          Promise.resolve(cb()).catch(function (err) {
            showToast(err && err.message ? err.message : 'The requested action failed.', 'error');
          });
        }
      });
    }

    // Modal close/cancel buttons and backdrop click
    const modalPairs = [
      ['tx-modal', 'tx-modal-close', 'tx-cancel-btn'],
      ['goal-modal', 'goal-modal-close', 'goal-cancel-btn'],
      ['contrib-modal', 'contrib-modal-close', 'contrib-cancel-btn'],
      ['confirm-modal', 'confirm-modal-close', 'confirm-cancel-btn']
    ];

    for (let i = 0; i < modalPairs.length; i += 1) {
      (function (pair) {
        const modal = byId(pair[0]);
        const closeBtn = byId(pair[1]);
        const cancelBtn = byId(pair[2]);
        if (closeBtn) {
          closeBtn.addEventListener('click', function () { closeModalElement(modal); });
        }
        if (cancelBtn) {
          cancelBtn.addEventListener('click', function () { closeModalElement(modal); });
        }
        if (modal) {
          modal.addEventListener('click', function (e) {
            if (e.target === modal) {
              closeModalElement(modal);
            }
          });
        }
      })(modalPairs[i]);
    }

    // Escape key closes modals and mobile drawer
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAllModals();
        closeMobileDrawer();
      }
    });
  }

  /* ========================================================================
     Local profile authentication and initialization
     ======================================================================== */

  function setAuthMode(mode) {
    const registering = mode === 'register';
    const loginForm = byId('auth-login-form');
    const registerForm = byId('auth-register-form');
    const title = byId('auth-title');
    const subtitle = byId('auth-subtitle');
    const message = byId('auth-message');
    if (loginForm) loginForm.hidden = registering;
    if (registerForm) registerForm.hidden = !registering;
    if (title) title.textContent = registering ? 'Create your profile' : 'Welcome back';
    if (subtitle) {
      subtitle.textContent = registering
        ? 'Create a local profile to keep your budget data separate.'
        : 'Sign in to open your local budget profile.';
    }
    if (message) {
      message.textContent = '';
      message.hidden = true;
    }
  }

  function showAuthMessage(message, isSuccess) {
    const messageEl = byId('auth-message');
    if (!messageEl) return;
    messageEl.textContent = message || 'Unable to continue.';
    messageEl.classList.toggle('is-success', Boolean(isSuccess));
    messageEl.hidden = false;
  }

  // The page cannot send email itself, so it opens the user's mail app
  // with the entered address, a subject, and a short confirmation body.
  function openConfirmationEmail(user) {
    if (!user || !user.email) return false;
    const subject = 'My Budget Handler profile is ready';
    const body =
      'Hi,\n\n' +
      'My Budget Handler profile "' + user.username + '" was created in my browser on this device.\n\n' +
      'Note: Budget Handler keeps profiles and budget data only in this browser. ' +
      'This message was opened from the site, not sent by a server.';
    window.location.href =
      'mailto:' + user.email +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
    return true;
  }

  function bindAuthenticationEvents() {
    const modeButtons = document.querySelectorAll('[data-auth-mode]');
    for (let i = 0; i < modeButtons.length; i += 1) {
      modeButtons[i].addEventListener('click', function () {
        setAuthMode(this.getAttribute('data-auth-mode'));
      });
    }

    const loginForm = byId('auth-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        const submit = loginForm.querySelector('button[type="submit"]');
        if (submit) submit.disabled = true;
        try {
          const result = await BH.Storage.signIn(
            byId('auth-login-username').value,
            byId('auth-login-password').value
          );
          if (!result.ok) {
            showAuthMessage(result.error);
            return;
          }
          loginForm.reset();
          startAuthenticatedApp(result.user);
        } catch (err) {
          showAuthMessage(err && err.message ? err.message : 'Unable to sign in.');
        } finally {
          if (submit) submit.disabled = false;
        }
      });
    }

    const registerForm = byId('auth-register-form');
    if (registerForm) {
      registerForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        const password = byId('auth-register-password').value;
        if (password !== byId('auth-confirm-password').value) {
          showAuthMessage('The passwords do not match.');
          return;
        }
        const submit = registerForm.querySelector('button[type="submit"]');
        if (submit) submit.disabled = true;
        try {
          const result = await BH.Storage.signUp(
            byId('auth-register-username').value,
            password,
            byId('auth-register-email').value
          );
          if (!result.ok) {
            showAuthMessage(result.error);
            return;
          }
          registerForm.reset();
          const emailOpened = openConfirmationEmail(result.user);
          startAuthenticatedApp(result.user);
          if (emailOpened) {
            showToast('Opening your email app to message ' + result.user.email + '.', 'info');
          }
        } catch (err) {
          showAuthMessage(err && err.message ? err.message : 'Unable to create account.');
        } finally {
          if (submit) submit.disabled = false;
        }
      });
    }
    const magicForm = byId('auth-magic-form');
    if (magicForm) {
      magicForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        if (!BH.MagicLink) {
          showAuthMessage('Email login could not be loaded.');
          return;
        }
        const submit = magicForm.querySelector('button[type="submit"]');
        if (submit) submit.disabled = true;
        try {
          const email = byId('auth-magic-email').value;
          const result = await BH.MagicLink.requestLoginLink(email);
          if (!result.ok) {
            showAuthMessage(result.error);
            return;
          }
          showAuthMessage(
            'Check your inbox at ' + email + ' - the login link expires in 15 minutes.',
            true
          );
        } catch (err) {
          showAuthMessage(err && err.message ? err.message : 'Unable to request a login link.');
        } finally {
          if (submit) submit.disabled = false;
        }
      });
    }
  }

  function startAuthenticatedApp(user) {
    state.currentUser = user;
    const authScreen = byId('auth-screen');
    if (authScreen) authScreen.hidden = true;
    document.body.classList.remove('is-unauthenticated');
    document.body.classList.add('is-landing');

    const avatar = byId('user-avatar');
    if (avatar) {
      avatar.textContent = user.username.slice(0, 2).toUpperCase();
      avatar.title = 'Signed in as ' + user.username;
      avatar.setAttribute('aria-label', 'Signed in as ' + user.username);
    }

    const headerDate = byId('header-date');
    if (headerDate) {
      headerDate.textContent = new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }

    state.analyticsPeriod = getCurrentMonth();
    const status = syncStateFromStorage();
    if (!applicationInitialized) {
      bindEvents();
      applicationInitialized = true;
    }
    renderAll();

    if (status.hadCorruption) {
      showToast(
        'Some stored data was malformed and could not be loaded. Existing raw data was preserved.',
        'warning'
      );
    }
    if (status.legacyStorageUnavailable || status.legacyCleanupFailed) {
      showToast(
        'Older browser data could not be accessed or removed during SQLite migration.',
        'warning'
      );
    }
  }

  async function init() {
    try {
      await BH.Storage.ready;
      bindAuthenticationEvents();

      // Email login link: verify the token, then open the matching local profile.
      const magicToken = BH.MagicLink ? BH.MagicLink.takeTokenFromUrl() : '';
      if (magicToken) {
        const verified = await BH.MagicLink.verifyLoginToken(magicToken);
        if (!verified.ok) {
          showAuthMessage(verified.error);
        } else {
          const emailLogin = await BH.Storage.signInWithEmail(verified.email);
          if (emailLogin.ok) {
            startAuthenticatedApp(emailLogin.user);
            return;
          }
          showAuthMessage(emailLogin.error);
        }
      }

      const session = await BH.Storage.restoreSession();
      if (!session.ok) {
        showAuthMessage(session.error);
        return;
      }
      if (session.user) {
        startAuthenticatedApp(session.user);
      } else {
        document.body.classList.add('is-unauthenticated');
        setAuthMode('login');
        const username = byId('auth-login-username');
        if (username) username.focus();
      }
    } catch (err) {
      showAuthMessage(
        'Local database could not be initialized: ' +
          (err && err.message ? err.message : 'Unknown storage error.')
      );
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
