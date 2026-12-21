/**
 * Budget Handler — Monthly Budget Calculations and Persistence
 * Plain ES6+ browser JavaScript attached to window.BudgetHandler.
 */
(function (BudgetHandler) {
  'use strict';

  function roundMoney(num) {
    return Math.round(num * 100) / 100;
  }

  const Budget = {
    /**
     * Sums only type === 'expense' transactions in the given YYYY-MM monthKey.
     */
    getMonthlyExpenses(transactions, monthKey) {
      if (!Array.isArray(transactions)) {
        return 0;
      }
      const targetMonth =
        typeof monthKey === 'string' && monthKey.trim()
          ? monthKey.trim()
          : BudgetHandler.Utils.getCurrentMonthKey();

      let total = 0;
      for (let i = 0; i < transactions.length; i += 1) {
        const tx = transactions[i];
        if (
          tx &&
          tx.type === 'expense' &&
          typeof tx.amount === 'number' &&
          Number.isFinite(tx.amount) &&
          tx.amount > 0 &&
          typeof tx.date === 'string' &&
          tx.date.slice(0, 7) === targetMonth
        ) {
          total += tx.amount;
        }
      }
      return roundMoney(total);
    },

    /**
     * Computes budget progress summary for a given monthKey.
     * Handles limit <= 0 or missing budget safely without division by zero.
     */
    getBudgetSummary(transactions, budget, monthKey) {
      const month =
        typeof monthKey === 'string' && monthKey.trim()
          ? monthKey.trim()
          : BudgetHandler.Utils.getCurrentMonthKey();

      const spent = Budget.getMonthlyExpenses(transactions, month);

      const hasValidLimit =
        budget !== null &&
        typeof budget === 'object' &&
        typeof budget.limit === 'number' &&
        Number.isFinite(budget.limit) &&
        budget.limit > 0;

      if (!hasValidLimit) {
        return {
          month: month,
          limit: 0,
          spent: spent,
          remaining: 0,
          percentage: 0,
          status: 'unset',
          statusLabel: 'No Budget Set',
          hasBudget: false
        };
      }

      const limit = roundMoney(budget.limit);
      const remaining = roundMoney(limit - spent);
      const rawPct = (spent / limit) * 100;
      const percentage = Number.isFinite(rawPct)
        ? Math.round(rawPct * 10) / 10
        : 0;

      const thresholds = BudgetHandler.BUDGET_THRESHOLDS || {
        warning: 80,
        exceeded: 100
      };

      let status = 'normal';
      let statusLabel = 'On Track';
      if (percentage >= thresholds.exceeded) {
        status = 'exceeded';
        statusLabel = 'Budget Exceeded';
      } else if (percentage >= thresholds.warning) {
        status = 'warning';
        statusLabel = 'Approaching Limit';
      }

      return {
        month: month,
        limit: limit,
        spent: spent,
        remaining: remaining,
        percentage: percentage,
        status: status,
        statusLabel: statusLabel,
        hasBudget: true
      };
    },

    /**
     * Days left in the current month, counting today. Always at least 1
     * so later divisions can never produce Infinity.
     */
    getDaysLeftInMonth(date) {
      const today = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
      const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
      return Math.max(1, daysInMonth - today.getDate() + 1);
    },

    /**
     * Daily allowance: remaining monthly budget spread over the days left.
     * Returns hasBudget: false when no valid limit is configured.
     */
    getSafeToSpend(transactions, budget, monthKey, date) {
      const summary = Budget.getBudgetSummary(transactions, budget, monthKey);
      const daysLeft = Budget.getDaysLeftInMonth(date);

      if (!summary.hasBudget) {
        return { hasBudget: false, amount: 0, daysLeft: daysLeft, remaining: 0, overspent: 0 };
      }

      const remaining = summary.remaining;
      const overspent = remaining < 0 ? roundMoney(Math.abs(remaining)) : 0;
      const amount = remaining > 0 ? roundMoney(remaining / daysLeft) : 0;

      return {
        hasBudget: true,
        amount: amount,
        daysLeft: daysLeft,
        remaining: remaining,
        overspent: overspent
      };
    },

    /**
     * Validates and saves the monthly budget limit via BudgetHandler.Storage.
     */
    async setMonthlyBudget(limit, monthKey, currency) {
      const numericLimit =
        typeof limit === 'number'
          ? limit
          : typeof limit === 'string' && limit.trim() !== ''
            ? Number(limit)
            : NaN;

      if (!BudgetHandler.Utils.isValidPositiveAmount(numericLimit)) {
        return {
          ok: false,
          budget: null,
          error: 'Budget limit must be a positive number greater than 0.'
        };
      }

      const targetMonth =
        typeof monthKey === 'string' &&
        BudgetHandler.Utils.isValidMonthKey(monthKey)
          ? monthKey.trim()
          : BudgetHandler.Utils.getCurrentMonthKey();

      const safeCurrency = currency === 'USD' ? 'USD' : 'PKR';

      const budget = {
        month: targetMonth,
        limit: roundMoney(numericLimit),
        currency: safeCurrency,
        updatedAt: new Date().toISOString()
      };

      const saveResult = await BudgetHandler.Storage.saveBudget(budget);
      if (!saveResult.ok) {
        return {
          ok: false,
          budget: null,
          error: saveResult.error || 'Failed to save monthly budget.'
        };
      }

      return {
        ok: true,
        budget: budget,
        error: null
      };
    }
  };

  BudgetHandler.Budget = Budget;
})(window.BudgetHandler = window.BudgetHandler || {});
