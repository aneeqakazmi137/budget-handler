/**
 * Budget Handler — Analytics & Charts Module
 * Computes chart datasets from transactions and renders Chart.js charts with graceful fallbacks.
 */
(function (global) {
  'use strict';

  const BH = (global.BudgetHandler = global.BudgetHandler || {});

  const PALETTE = {
    income: '#8FE0BC',
    expense: '#F2A3BF',
    rose: '#E18FB8',
    lavender: '#C5A4E8',
    pink: '#E8A9C9',
    mauve: '#A77AAB',
    plum: '#7C5A96',
    silver: '#B8ACBC',
    blue: '#7E8FD9',
    info: '#A9C4E8'
  };

  const CATEGORY_COLORS = [
    PALETTE.lavender,
    PALETTE.pink,
    PALETTE.mauve,
    PALETTE.rose,
    PALETTE.info,
    PALETTE.income,
    PALETTE.plum,
    PALETTE.blue
  ];

  const chartInstances = {};

  function formatMoney(amount, prefs) {
    const currency = prefs && prefs.currency ? prefs.currency : 'PKR';
    const compact = Boolean(prefs && prefs.compactNumbers);
    if (BH.Utils && typeof BH.Utils.formatCurrency === 'function') {
      return BH.Utils.formatCurrency(amount, currency, compact);
    }
    const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
    return currency + ' ' + safe.toFixed(2);
  }

  function getMonthLabel(monthKey) {
    if (typeof monthKey !== 'string' || !/^\d{4}-\d{2}$/.test(monthKey)) {
      return String(monthKey || '');
    }
    const parts = monthKey.split('-');
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const date = new Date(year, month, 1);
    if (Number.isNaN(date.getTime())) return monthKey;
    return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  }

  /**
   * Computes expense totals grouped by category for a given monthKey ('YYYY-MM' or 'all').
   * @param {Array} transactions
   * @param {string} [monthKey]
   * @returns {{ labels: string[], values: number[], total: number, items: Array, hasData: boolean }}
   */
  function getExpenseByCategory(transactions, monthKey) {
    const list = Array.isArray(transactions) ? transactions : [];
    const filterAll = monthKey === 'all';
    const targetMonth =
      !filterAll && typeof monthKey === 'string' && /^\d{4}-\d{2}$/.test(monthKey)
        ? monthKey
        : !filterAll && BH.Utils && typeof BH.Utils.getCurrentMonthKey === 'function'
          ? BH.Utils.getCurrentMonthKey()
          : '';

    const totalsMap = {};
    let total = 0;

    for (let i = 0; i < list.length; i += 1) {
      const tx = list[i];
      if (!tx || tx.type !== 'expense') continue;
      const amt = Number(tx.amount);
      if (!Number.isFinite(amt) || amt <= 0) continue;

      if (!filterAll && targetMonth) {
        if (typeof tx.date !== 'string' || tx.date.slice(0, 7) !== targetMonth) continue;
      }

      const cat = typeof tx.category === 'string' && tx.category.trim() ? tx.category.trim() : 'Other';
      totalsMap[cat] = (totalsMap[cat] || 0) + amt;
      total += amt;
    }

    const items = Object.keys(totalsMap)
      .map(function (category) {
        const amount = totalsMap[category];
        const percentage = total > 0 ? (amount / total) * 100 : 0;
        return { category: category, amount: amount, percentage: percentage };
      })
      .sort(function (a, b) {
        return b.amount - a.amount;
      });

    return {
      labels: items.map(function (item) { return item.category; }),
      values: items.map(function (item) { return item.amount; }),
      total: total,
      items: items,
      hasData: items.length > 0 && total > 0
    };
  }

  /**
   * Computes income vs expense totals for a given monthKey ('YYYY-MM' or 'all').
   * @param {Array} transactions
   * @param {string} [monthKey]
   * @returns {{ income: number, expense: number, net: number, hasData: boolean }}
   */
  function getIncomeVsExpense(transactions, monthKey) {
    const list = Array.isArray(transactions) ? transactions : [];
    const filterAll = monthKey === 'all';
    const targetMonth =
      !filterAll && typeof monthKey === 'string' && /^\d{4}-\d{2}$/.test(monthKey)
        ? monthKey
        : !filterAll && BH.Utils && typeof BH.Utils.getCurrentMonthKey === 'function'
          ? BH.Utils.getCurrentMonthKey()
          : '';

    let income = 0;
    let expense = 0;

    for (let i = 0; i < list.length; i += 1) {
      const tx = list[i];
      if (!tx || typeof tx !== 'object') continue;
      const amt = Number(tx.amount);
      if (!Number.isFinite(amt) || amt <= 0) continue;

      if (!filterAll && targetMonth) {
        if (typeof tx.date !== 'string' || tx.date.slice(0, 7) !== targetMonth) continue;
      }

      if (tx.type === 'income') {
        income += amt;
      } else if (tx.type === 'expense') {
        expense += amt;
      }
    }

    return {
      income: income,
      expense: expense,
      net: income - expense,
      hasData: income > 0 || expense > 0
    };
  }

  /**
   * Computes monthly expense trend for the last `monthsCount` local calendar months.
   * @param {Array} transactions
   * @param {number} [monthsCount=6]
   * @returns {{ monthKeys: string[], labels: string[], values: number[], hasData: boolean }}
   */
  function getMonthlyExpenseTrend(transactions, monthsCount) {
    const list = Array.isArray(transactions) ? transactions : [];
    const count = Number.isInteger(monthsCount) && monthsCount > 0 ? monthsCount : 6;

    const now = new Date();
    const monthKeys = [];
    const labels = [];
    const totalsByMonth = {};

    for (let i = count - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const key = y + '-' + m;
      monthKeys.push(key);
      labels.push(getMonthLabel(key));
      totalsByMonth[key] = 0;
    }

    let hasAnyExpense = false;
    for (let i = 0; i < list.length; i += 1) {
      const tx = list[i];
      if (!tx || tx.type !== 'expense' || typeof tx.date !== 'string') continue;
      const amt = Number(tx.amount);
      if (!Number.isFinite(amt) || amt <= 0) continue;

      const key = tx.date.slice(0, 7);
      if (Object.prototype.hasOwnProperty.call(totalsByMonth, key)) {
        totalsByMonth[key] += amt;
        hasAnyExpense = true;
      }
    }

    const values = monthKeys.map(function (key) {
      return totalsByMonth[key];
    });

    return {
      monthKeys: monthKeys,
      labels: labels,
      values: values,
      hasData: hasAnyExpense
    };
  }

  function destroyChart(canvasId) {
    if (chartInstances[canvasId]) {
      try {
        chartInstances[canvasId].destroy();
      } catch (_err) {
        // Ignore destroy errors on detached canvases
      }
      delete chartInstances[canvasId];
    }
  }

  function clearElement(el) {
    if (!el) return;
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function renderFallbackList(summaryEl, rows) {
    if (!summaryEl) return;
    clearElement(summaryEl);
    const list = document.createElement('ul');
    list.className = 'chart-fallback-list';
    for (let i = 0; i < rows.length; i += 1) {
      const item = document.createElement('li');
      item.className = 'chart-fallback-item';

      const labelSpan = document.createElement('span');
      labelSpan.textContent = rows[i].label;

      const valueSpan = document.createElement('strong');
      valueSpan.textContent = rows[i].value;

      item.appendChild(labelSpan);
      item.appendChild(valueSpan);
      list.appendChild(item);
    }
    summaryEl.appendChild(list);
  }

  function setChartState(canvasId, summaryId, emptyId, hasData) {
    const canvas = document.getElementById(canvasId);
    const summaryEl = document.getElementById(summaryId);
    const emptyEl = document.getElementById(emptyId);
    const chartBox = canvas ? canvas.closest('.chart-box') : null;

    if (!hasData) {
      destroyChart(canvasId);
      if (canvas) canvas.hidden = true;
      if (chartBox) chartBox.hidden = true;
      if (summaryEl) {
        clearElement(summaryEl);
        summaryEl.hidden = true;
      }
      if (emptyEl) emptyEl.hidden = false;
      return { canvas: null, summaryEl: null, canRender: false };
    }

    if (emptyEl) emptyEl.hidden = true;

    if (typeof global.Chart === 'undefined') {
      destroyChart(canvasId);
      if (canvas) canvas.hidden = true;
      if (chartBox) chartBox.hidden = true;
      if (summaryEl) summaryEl.hidden = false;
      return { canvas: null, summaryEl: summaryEl, canRender: false, isFallback: true };
    }

    if (canvas) canvas.hidden = false;
    if (chartBox) chartBox.hidden = false;
    if (summaryEl) {
      clearElement(summaryEl);
      summaryEl.hidden = true;
    }
    return { canvas: canvas, summaryEl: summaryEl, canRender: Boolean(canvas), isFallback: false };
  }

  function createVerticalGradient(ctx, topColor, bottomColor) {
    if (!ctx || typeof ctx.createLinearGradient !== 'function') return topColor;
    const height = ctx.canvas && ctx.canvas.clientHeight ? ctx.canvas.clientHeight : 260;
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);
    return grad;
  }

  function baseChartOptions(prefs) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 750,
        easing: 'easeOutQuart'
      },
      plugins: {
        legend: {
          labels: {
            color: '#C9BFD2',
            font: { family: '"DM Sans", Inter, system-ui, sans-serif', size: 12, weight: '500' },
            usePointStyle: true,
            pointStyle: 'circle',
            boxWidth: 9,
            boxHeight: 9,
            padding: 16
          }
        },
        tooltip: {
          backgroundColor: 'rgba(24, 17, 30, 0.95)',
          titleColor: '#F8F4FA',
          bodyColor: '#D5CBDD',
          borderColor: 'rgba(197, 164, 232, 0.32)',
          borderWidth: 1,
          padding: 14,
          cornerRadius: 14,
          displayColors: true,
          boxPadding: 6,
          callbacks: {
            label: function (ctx) {
              const raw = typeof ctx.parsed === 'object' && ctx.parsed !== null
                ? ctx.parsed.y
                : ctx.parsed;
              const label = ctx.label || ctx.dataset.label || '';
              return (label ? label + ': ' : '') + formatMoney(raw, prefs);
            }
          }
        }
      }
    };
  }

  /**
   * Renders Income vs Expense bar chart (or fallback summary / empty state).
   */
  function renderIncomeVsExpenseChart(canvasId, summaryId, emptyId, transactions, monthKey, prefs) {
    const data = getIncomeVsExpense(transactions, monthKey);
    const state = setChartState(canvasId, summaryId, emptyId, data.hasData);

    if (!data.hasData) return;

    if (state.isFallback && state.summaryEl) {
      renderFallbackList(state.summaryEl, [
        { label: 'Income', value: formatMoney(data.income, prefs) },
        { label: 'Expenses', value: formatMoney(data.expense, prefs) },
        { label: 'Net', value: formatMoney(data.net, prefs) }
      ]);
      return;
    }

    if (!state.canRender) return;

    destroyChart(canvasId);
    const ctx = state.canvas.getContext('2d');
    const options = baseChartOptions(prefs);
    options.plugins.legend.display = false;
    options.scales = {
      x: {
        ticks: { color: '#C9BFD2', font: { size: 12, weight: '600' }, padding: 6 },
        grid: { display: false },
        border: { display: false }
      },
      y: {
        beginAtZero: true,
        ticks: {
          color: '#9C93A6',
          font: { size: 11 },
          padding: 8,
          callback: function (val) {
            return formatMoney(val, Object.assign({}, prefs, { compactNumbers: true }));
          }
        },
        grid: { color: 'rgba(255, 255, 255, 0.07)' },
        border: { display: false }
      }
    };

    const incomeFill = createVerticalGradient(ctx, 'rgba(143, 224, 188, 0.95)', 'rgba(143, 224, 188, 0.28)');
    const expenseFill = createVerticalGradient(ctx, 'rgba(232, 169, 201, 0.95)', 'rgba(197, 164, 232, 0.3)');

    chartInstances[canvasId] = new global.Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Income', 'Expenses'],
        datasets: [
          {
            label: 'Amount',
            data: [data.income, data.expense],
            backgroundColor: [incomeFill, expenseFill],
            hoverBackgroundColor: ['rgba(143, 224, 188, 1)', 'rgba(232, 169, 201, 1)'],
            borderColor: [PALETTE.income, PALETTE.pink],
            borderWidth: 1,
            borderRadius: 14,
            borderSkipped: false,
            maxBarThickness: 68
          }
        ]
      },
      options: options
    });
  }

  /**
   * Renders Expense by Category doughnut chart (or fallback summary / empty state).
   */
  function renderCategoryChart(canvasId, summaryId, emptyId, transactions, monthKey, prefs) {
    const data = getExpenseByCategory(transactions, monthKey);
    const state = setChartState(canvasId, summaryId, emptyId, data.hasData);

    if (!data.hasData) return;

    if (state.isFallback && state.summaryEl) {
      renderFallbackList(
        state.summaryEl,
        data.items.map(function (item) {
          return {
            label: item.category + ' (' + Math.round(item.percentage) + '%)',
            value: formatMoney(item.amount, prefs)
          };
        })
      );
      return;
    }

    if (!state.canRender) return;

    destroyChart(canvasId);
    const colors = data.labels.map(function (_label, idx) {
      return CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
    });

    const options = baseChartOptions(prefs);
    options.cutout = '70%';
    options.plugins.legend.position = 'bottom';
    options.plugins.legend.labels.padding = 14;

    chartInstances[canvasId] = new global.Chart(state.canvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: data.labels,
        datasets: [
          {
            data: data.values,
            backgroundColor: colors,
            hoverBackgroundColor: colors,
            borderColor: 'rgba(23, 18, 29, 0.9)',
            borderWidth: 3,
            borderRadius: 6,
            spacing: 3,
            hoverOffset: 8
          }
        ]
      },
      options: options
    });
  }

  /**
   * Renders Monthly Expense Trend line chart (or fallback summary / empty state).
   */
  function renderTrendChart(canvasId, summaryId, emptyId, transactions, monthsCount, prefs) {
    const data = getMonthlyExpenseTrend(transactions, monthsCount || 6);
    const state = setChartState(canvasId, summaryId, emptyId, data.hasData);

    if (!data.hasData) return;

    if (state.isFallback && state.summaryEl) {
      renderFallbackList(
        state.summaryEl,
        data.labels.map(function (label, idx) {
          return {
            label: label,
            value: formatMoney(data.values[idx], prefs)
          };
        })
      );
      return;
    }

    if (!state.canRender) return;

    destroyChart(canvasId);
    const ctx = state.canvas.getContext('2d');
    const options = baseChartOptions(prefs);
    options.plugins.legend.display = false;
    options.interaction = { mode: 'index', intersect: false };
    options.scales = {
      x: {
        ticks: { color: '#C9BFD2', font: { size: 12, weight: '500' }, padding: 6 },
        grid: { display: false },
        border: { display: false }
      },
      y: {
        beginAtZero: true,
        ticks: {
          color: '#9C93A6',
          font: { size: 11 },
          padding: 8,
          callback: function (val) {
            return formatMoney(val, Object.assign({}, prefs, { compactNumbers: true }));
          }
        },
        grid: { color: 'rgba(255, 255, 255, 0.07)' },
        border: { display: false }
      }
    };

    const areaFill = createVerticalGradient(ctx, 'rgba(197, 164, 232, 0.36)', 'rgba(232, 169, 201, 0.0)');
    const stroke = createVerticalGradient(ctx, '#C5A4E8', '#E8A9C9');

    chartInstances[canvasId] = new global.Chart(ctx, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [
          {
            label: 'Monthly Expenses',
            data: data.values,
            borderColor: stroke,
            backgroundColor: areaFill,
            pointBackgroundColor: PALETTE.pink,
            pointBorderColor: '#17121D',
            pointBorderWidth: 2,
            pointRadius: 4.5,
            pointHoverRadius: 7,
            pointHoverBackgroundColor: '#F8F4FA',
            borderWidth: 3,
            tension: 0.38,
            fill: true
          }
        ]
      },
      options: options
    });
  }

  /**
   * Convenience helper to render both Dashboard charts.
   */
  function renderDashboardCharts(transactions, monthKey, prefs) {
    renderIncomeVsExpenseChart(
      'dash-income-expense-chart',
      'dash-income-expense-summary',
      'dash-income-expense-empty',
      transactions,
      monthKey,
      prefs
    );
    renderCategoryChart(
      'dash-category-chart',
      'dash-category-summary',
      'dash-category-empty',
      transactions,
      monthKey,
      prefs
    );
  }

  /**
   * Convenience helper to render all 3 Analytics view charts.
   */
  function renderAnalyticsCharts(transactions, monthKey, prefs) {
    renderCategoryChart(
      'analytics-category-chart',
      'analytics-category-summary',
      'analytics-category-empty',
      transactions,
      monthKey,
      prefs
    );
    renderIncomeVsExpenseChart(
      'analytics-income-expense-chart',
      'analytics-income-expense-summary',
      'analytics-income-expense-empty',
      transactions,
      monthKey,
      prefs
    );
    renderTrendChart(
      'analytics-trend-chart',
      'analytics-trend-summary',
      'analytics-trend-empty',
      transactions,
      6,
      prefs
    );
  }

  BH.Analytics = {
    PALETTE: PALETTE,
    getExpenseByCategory: getExpenseByCategory,
    getIncomeVsExpense: getIncomeVsExpense,
    getMonthlyExpenseTrend: getMonthlyExpenseTrend,
    renderIncomeVsExpenseChart: renderIncomeVsExpenseChart,
    renderCategoryChart: renderCategoryChart,
    renderTrendChart: renderTrendChart,
    renderDashboardCharts: renderDashboardCharts,
    renderAnalyticsCharts: renderAnalyticsCharts,
    destroyChart: destroyChart
  };
})(window);
