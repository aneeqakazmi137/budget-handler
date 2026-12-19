/**
 * Budget Handler — Landing Page Controller
 * Shows the landing page first, then reveals the existing app shell.
 * It only toggles a body class and triggers existing app controls.
 * It never changes app state or stored data.
 */
(function (global) {
  'use strict';

  var FLAG = 'budgetHandler.landingEntered';
  var VIEWS = ['dashboard', 'transactions', 'budget', 'analytics', 'savings', 'settings'];

  function setFlag(value) {
    try {
      if (value) {
        global.sessionStorage.setItem(FLAG, '1');
      } else {
        global.sessionStorage.removeItem(FLAG);
      }
    } catch (e) {
      /* sessionStorage can be blocked; the page still works */
    }
  }

  function closeDrawerIfOpen() {
    var sidebar = document.getElementById('sidebar');
    var backdrop = document.getElementById('sidebar-backdrop');
    var menuBtn = document.getElementById('menu-toggle-btn');
    if (sidebar) sidebar.classList.remove('is-open');
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  function enterApp(options) {
    var opts = options || {};
    var view = VIEWS.indexOf(opts.view) !== -1 ? opts.view : 'dashboard';

    closeDrawerIfOpen();
    document.body.classList.remove('is-landing');
    setFlag(true);
    global.scrollTo(0, 0);

    // Wait two frames so the app shell is laid out before charts are built.
    global.requestAnimationFrame(function () {
      global.requestAnimationFrame(function () {
        // Trigger the app's own navigation and modal controls.
        var navBtn = document.querySelector('.nav-item[data-view="' + view + '"]');
        if (navBtn) navBtn.click();
        global.dispatchEvent(new Event('resize'));

        if (opts.openTx) {
          var addTxBtn = document.getElementById('header-add-btn');
          if (addTxBtn) addTxBtn.click();
        }
        if (opts.openGoal) {
          var addGoalBtn = document.getElementById('add-goal-btn');
          if (addGoalBtn) addGoalBtn.click();
        }

        global.setTimeout(function () {
          global.dispatchEvent(new Event('resize'));
        }, 200);
      });
    });
  }

  function goHome() {
    closeDrawerIfOpen();
    document.body.classList.add('is-landing');
    setFlag(false);
    refreshLandingStats();
    global.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------------------
     Live preview numbers (read-only)
     Mirrors the saved data in the hero chip and the feature tile.
     ------------------------------------------------------------------------ */

  function formatMoney(amount, prefs) {
    var BH = global.BudgetHandler;
    var currency = (prefs && prefs.currency) || 'PKR';
    var compact = Boolean(prefs && prefs.compactNumbers);
    if (BH && BH.Utils && typeof BH.Utils.formatCurrency === 'function') {
      try {
        return BH.Utils.formatCurrency(amount, currency, compact);
      } catch (e) {
        /* fall through to the simple formatter */
      }
    }
    var safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
    return (currency === 'USD' ? '$' : 'Rs ') + Math.abs(safe).toLocaleString('en-US');
  }

  function currentMonthKey() {
    var BH = global.BudgetHandler;
    if (BH && BH.Utils && typeof BH.Utils.getCurrentMonthKey === 'function') {
      return BH.Utils.getCurrentMonthKey();
    }
    var now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el && typeof text === 'string') el.textContent = text;
  }

  function refreshLandingStats() {
    var BH = global.BudgetHandler;
    if (!BH || !BH.Storage || typeof BH.Storage.loadAll !== 'function') return;

    var data;
    try {
      data = BH.Storage.loadAll();
    } catch (e) {
      return;
    }
    if (!data) return;

    var transactions = Array.isArray(data.transactions) ? data.transactions : [];
    var savings = Array.isArray(data.savings) ? data.savings : [];
    var prefs = data.preferences || null;
    var month = currentMonthKey();

    var income = 0;
    var expenses = 0;
    var monthIncome = 0;
    var monthExpenses = 0;

    for (var i = 0; i < transactions.length; i += 1) {
      var tx = transactions[i];
      if (!tx) continue;
      var amount = Math.abs(Number(tx.amount) || 0);
      var isIncome = tx.type === 'income';
      var inMonth = typeof tx.date === 'string' && tx.date.indexOf(month) === 0;

      if (isIncome) {
        income += amount;
        if (inMonth) monthIncome += amount;
      } else {
        expenses += amount;
        if (inMonth) monthExpenses += amount;
      }
    }

    setText('lp-stat-balance', formatMoney(income - expenses, prefs));
    setText('lp-stat-income', formatMoney(monthIncome, prefs));
    setText('lp-stat-expense', formatMoney(monthExpenses, prefs));
    setText('lp-chip-income', formatMoney(monthIncome, prefs));

    var goal = savings.length > 0 ? savings[0] : null;
    var bar = document.getElementById('lp-chip-goal-bar');
    if (goal) {
      var target = Number(goal.targetAmount) || 0;
      var saved = Number(goal.savedAmount) || 0;
      var pct = target > 0 ? Math.min(100, Math.max(0, Math.round((saved / target) * 100))) : 0;
      setText('lp-chip-goal-name', goal.name || 'Savings goal');
      if (bar) bar.style.width = pct + '%';
    } else {
      setText('lp-chip-goal-name', 'Start your first goal');
      if (bar) bar.style.width = '0%';
    }
  }

  function init() {
    var landing = document.getElementById('landing');
    if (!landing) return;

    setFlagOnInit();

    landing.addEventListener('click', function (e) {
      var enterBtn = e.target.closest('[data-enter-app]');
      if (!enterBtn) return;
      e.preventDefault();
      enterApp({
        view: enterBtn.getAttribute('data-enter-app'),
        openTx: enterBtn.getAttribute('data-open-tx') === 'true',
        openGoal: enterBtn.getAttribute('data-open-goal') === 'true'
      });
    });

    var homeBtn = document.getElementById('landing-home-btn');
    if (homeBtn) homeBtn.addEventListener('click', goHome);

    refreshLandingStats();
  }

  function setFlagOnInit() {
    try {
      if (global.sessionStorage.getItem(FLAG) === '1') {
        document.body.classList.remove('is-landing');
      }
    } catch (e) {
      /* ignore */
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
