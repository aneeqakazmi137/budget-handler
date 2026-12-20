/**
 * Budget Handler — Savings Goals Calculations and Persistence
 * Plain ES6+ browser JavaScript attached to window.BudgetHandler.
 */
(function (BudgetHandler) {
  'use strict';

  function roundMoney(num) {
    return Math.round(num * 100) / 100;
  }

  function toNumber(val) {
    if (typeof val === 'number') {
      return val;
    }
    if (typeof val === 'string' && val.trim() !== '') {
      return Number(val);
    }
    return NaN;
  }

  const Savings = {
    /**
     * Computes progress metrics for a savings goal.
     * Handles target <= 0 safely without division by zero.
     */
    getGoalProgress(goal) {
      const saved =
        goal &&
        typeof goal.savedAmount === 'number' &&
        Number.isFinite(goal.savedAmount) &&
        goal.savedAmount >= 0
          ? roundMoney(goal.savedAmount)
          : 0;

      const target =
        goal &&
        typeof goal.targetAmount === 'number' &&
        Number.isFinite(goal.targetAmount) &&
        goal.targetAmount > 0
          ? roundMoney(goal.targetAmount)
          : 0;

      if (target <= 0) {
        return {
          saved: saved,
          target: 0,
          percentage: 0,
          rawPercentage: 0,
          isReached: false,
          remaining: 0
        };
      }

      const rawPct = Math.round(((saved / target) * 100) * 10) / 10;
      const cappedPct = Math.min(100, Math.max(0, rawPct));
      const isReached = saved >= target;
      const remaining = roundMoney(Math.max(0, target - saved));

      return {
        saved: saved,
        target: target,
        percentage: cappedPct,
        rawPercentage: rawPct,
        isReached: isReached,
        remaining: remaining
      };
    },

    /**
     * Creates and saves a new savings goal.
     */
    async createGoal(input) {
      const payload = input && typeof input === 'object' ? input : {};
      const name = typeof payload.name === 'string' ? payload.name.trim() : '';
      if (!name) {
        return { ok: false, error: 'Goal name is required.' };
      }

      const targetAmount = toNumber(payload.targetAmount);
      if (!BudgetHandler.Utils.isValidPositiveAmount(targetAmount)) {
        return {
          ok: false,
          error: 'Target amount must be a positive number greater than 0.'
        };
      }

      const hasSaved =
        payload.savedAmount !== undefined &&
        payload.savedAmount !== null &&
        payload.savedAmount !== '';
      const savedAmount = hasSaved ? toNumber(payload.savedAmount) : 0;
      if (!BudgetHandler.Utils.isValidNonNegativeAmount(savedAmount)) {
        return {
          ok: false,
          error: 'Saved amount must be 0 or a positive number.'
        };
      }

      const now = new Date().toISOString();
      const goal = {
        id: BudgetHandler.Utils.generateId('goal'),
        name: name,
        targetAmount: roundMoney(targetAmount),
        savedAmount: roundMoney(savedAmount),
        createdAt: now,
        updatedAt: now
      };

      const state = BudgetHandler.Storage.loadAll();
      const nextGoals = state.savings.concat([goal]);
      const saveResult = await BudgetHandler.Storage.saveSavings(nextGoals);
      if (!saveResult.ok) {
        return {
          ok: false,
          error: saveResult.error || 'Failed to save savings goal.'
        };
      }

      return {
        ok: true,
        goal: goal,
        goals: nextGoals,
        error: null
      };
    },

    /**
     * Updates an existing savings goal by id and saves to SQLite.
     */
    async updateGoal(id, updates) {
      if (typeof id !== 'string' || !id.trim()) {
        return { ok: false, error: 'Invalid goal ID.' };
      }
      const patch = updates && typeof updates === 'object' ? updates : {};
      const state = BudgetHandler.Storage.loadAll();
      const idx = state.savings.findIndex(function (g) {
        return g.id === id;
      });
      if (idx === -1) {
        return { ok: false, error: 'Savings goal not found.' };
      }

      const existing = state.savings[idx];
      const nextName =
        patch.name !== undefined
          ? typeof patch.name === 'string'
            ? patch.name.trim()
            : ''
          : existing.name;

      if (!nextName) {
        return { ok: false, error: 'Goal name cannot be empty.' };
      }

      const nextTarget =
        patch.targetAmount !== undefined
          ? toNumber(patch.targetAmount)
          : existing.targetAmount;
      if (!BudgetHandler.Utils.isValidPositiveAmount(nextTarget)) {
        return {
          ok: false,
          error: 'Target amount must be a positive number greater than 0.'
        };
      }

      const nextSaved =
        patch.savedAmount !== undefined
          ? toNumber(patch.savedAmount)
          : existing.savedAmount;
      if (!BudgetHandler.Utils.isValidNonNegativeAmount(nextSaved)) {
        return {
          ok: false,
          error: 'Saved amount must be 0 or a positive number.'
        };
      }

      const updatedGoal = Object.assign({}, existing, {
        name: nextName,
        targetAmount: roundMoney(nextTarget),
        savedAmount: roundMoney(nextSaved),
        updatedAt: new Date().toISOString()
      });

      const nextGoals = state.savings.slice();
      nextGoals[idx] = updatedGoal;

      const saveResult = await BudgetHandler.Storage.saveSavings(nextGoals);
      if (!saveResult.ok) {
        return {
          ok: false,
          error: saveResult.error || 'Failed to update savings goal.'
        };
      }

      return {
        ok: true,
        goal: updatedGoal,
        goals: nextGoals,
        error: null
      };
    },

    /**
     * Adds a positive contribution to an existing savings goal.
     */
    async addContribution(id, amount) {
      if (typeof id !== 'string' || !id.trim()) {
        return { ok: false, error: 'Invalid goal ID.' };
      }
      const numericAmount = toNumber(amount);
      if (!BudgetHandler.Utils.isValidPositiveAmount(numericAmount)) {
        return {
          ok: false,
          error: 'Contribution amount must be a positive number greater than 0.'
        };
      }

      const state = BudgetHandler.Storage.loadAll();
      const idx = state.savings.findIndex(function (g) {
        return g.id === id;
      });
      if (idx === -1) {
        return { ok: false, error: 'Savings goal not found.' };
      }

      const existing = state.savings[idx];
      const updatedGoal = Object.assign({}, existing, {
        savedAmount: roundMoney(existing.savedAmount + numericAmount),
        updatedAt: new Date().toISOString()
      });

      const nextGoals = state.savings.slice();
      nextGoals[idx] = updatedGoal;

      const saveResult = await BudgetHandler.Storage.saveSavings(nextGoals);
      if (!saveResult.ok) {
        return {
          ok: false,
          error: saveResult.error || 'Failed to save contribution.'
        };
      }

      return {
        ok: true,
        goal: updatedGoal,
        goals: nextGoals,
        error: null
      };
    },

    /**
     * Deletes a savings goal by id and saves to SQLite.
     */
    async deleteGoal(id) {
      if (typeof id !== 'string' || !id.trim()) {
        return { ok: false, error: 'Invalid goal ID.' };
      }
      const state = BudgetHandler.Storage.loadAll();
      const nextGoals = state.savings.filter(function (g) {
        return g.id !== id;
      });

      if (nextGoals.length === state.savings.length) {
        return { ok: false, error: 'Savings goal not found.' };
      }

      const saveResult = await BudgetHandler.Storage.saveSavings(nextGoals);
      if (!saveResult.ok) {
        return {
          ok: false,
          error: saveResult.error || 'Failed to delete savings goal.'
        };
      }

      return {
        ok: true,
        goals: nextGoals,
        error: null
      };
    }
  };

  BudgetHandler.Savings = Savings;
})(window.BudgetHandler = window.BudgetHandler || {});
