/**
 * Budget Handler — Transactions Module
 * Handles transaction calculations, filtering/sorting, validation, and CRUD via Storage.
 */
(function (global) {
  'use strict';

  const BH = (global.BudgetHandler = global.BudgetHandler || {});

  /**
   * Validates a YYYY-MM-DD string as a real local calendar date.
   * @param {string} dateStr
   * @returns {boolean}
   */
  function isValidISODate(dateStr) {
    if (typeof dateStr !== 'string') return false;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return false;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (month < 1 || month > 12 || day < 1 || day > 31) return false;

    const parsed = new Date(year, month - 1, day);
    return (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    );
  }

  /**
   * Validates transaction fields and returns { ok, data, error }.
   * @param {object} input
   * @returns {{ ok: boolean, data?: object, error?: string }}
   */
  function validateTransactionInput(input) {
    if (!input || typeof input !== 'object') {
      return { ok: false, error: 'Transaction data is required.' };
    }

    const type = input.type;
    if (type !== 'income' && type !== 'expense') {
      return { ok: false, error: 'Transaction type must be income or expense.' };
    }

    const rawAmount = typeof input.amount === 'string' ? input.amount.trim() : input.amount;
    const amount = Number(rawAmount);
    if (rawAmount === '' || rawAmount === null || rawAmount === undefined || !Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Please enter a valid positive amount.' };
    }

    const category = typeof input.category === 'string' ? input.category.trim() : '';
    if (!category) {
      return { ok: false, error: 'Please select a category.' };
    }

    const date = typeof input.date === 'string' ? input.date.trim() : '';
    if (!isValidISODate(date)) {
      return { ok: false, error: 'Please enter a valid date (YYYY-MM-DD).' };
    }

    const note = typeof input.note === 'string' ? input.note.trim().slice(0, 240) : '';

    return {
      ok: true,
      data: {
        type,
        amount,
        category,
        date,
        note
      }
    };
  }

  /**
   * Safely reads current transactions list from Storage.
   * @returns {Array}
   */
  function getStoredTransactions() {
    if (!BH.Storage || typeof BH.Storage.loadAll !== 'function') {
      return [];
    }
    const state = BH.Storage.loadAll();
    return Array.isArray(state.transactions) ? state.transactions : [];
  }

  /**
   * Calculates all-time and selected-month financial totals.
   * @param {Array} transactions
   * @param {string} [monthKey] - YYYY-MM
   * @returns {{ totalBalance: number, monthlyIncome: number, monthlyExpenses: number, allTimeIncome: number, allTimeExpenses: number }}
   */
  function calculateTotals(transactions, monthKey) {
    const list = Array.isArray(transactions) ? transactions : [];
    const targetMonth =
      typeof monthKey === 'string' && /^\d{4}-\d{2}$/.test(monthKey)
        ? monthKey
        : BH.Utils && typeof BH.Utils.getCurrentMonthKey === 'function'
          ? BH.Utils.getCurrentMonthKey()
          : '';

    let allTimeIncome = 0;
    let allTimeExpenses = 0;
    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    for (let i = 0; i < list.length; i += 1) {
      const tx = list[i];
      if (!tx || typeof tx !== 'object') continue;

      const amt = Number(tx.amount);
      if (!Number.isFinite(amt) || amt <= 0) continue;

      const inMonth =
        targetMonth !== '' &&
        typeof tx.date === 'string' &&
        tx.date.slice(0, 7) === targetMonth;

      if (tx.type === 'income') {
        allTimeIncome += amt;
        if (inMonth) monthlyIncome += amt;
      } else if (tx.type === 'expense') {
        allTimeExpenses += amt;
        if (inMonth) monthlyExpenses += amt;
      }
    }

    const totalBalance = allTimeIncome - allTimeExpenses;

    return {
      totalBalance: Number.isFinite(totalBalance) ? totalBalance : 0,
      monthlyIncome: Number.isFinite(monthlyIncome) ? monthlyIncome : 0,
      monthlyExpenses: Number.isFinite(monthlyExpenses) ? monthlyExpenses : 0,
      allTimeIncome: Number.isFinite(allTimeIncome) ? allTimeIncome : 0,
      allTimeExpenses: Number.isFinite(allTimeExpenses) ? allTimeExpenses : 0
    };
  }

  /**
   * Filters and sorts transactions without mutating the original array.
   * @param {Array} transactions
   * @param {object} [options]
   * @returns {Array}
   */
  function filterAndSort(transactions, options) {
    const list = Array.isArray(transactions) ? transactions : [];
    const opts = options && typeof options === 'object' ? options : {};

    const search = typeof opts.search === 'string' ? opts.search.trim().toLowerCase() : '';
    const type = opts.type || 'all';
    const category = opts.category || 'all';
    const sort = opts.sort || 'date-desc';

    const filtered = list.filter(function (tx) {
      if (!tx || typeof tx !== 'object') return false;

      if (type !== 'all' && tx.type !== type) {
        return false;
      }

      if (category !== 'all' && tx.category !== category) {
        return false;
      }

      if (search !== '') {
        const noteText = typeof tx.note === 'string' ? tx.note.toLowerCase() : '';
        const catText = typeof tx.category === 'string' ? tx.category.toLowerCase() : '';
        if (!noteText.includes(search) && !catText.includes(search)) {
          return false;
        }
      }

      return true;
    });

    filtered.sort(function (a, b) {
      const dateA = typeof a.date === 'string' ? a.date : '';
      const dateB = typeof b.date === 'string' ? b.date : '';
      const amtA = Number.isFinite(Number(a.amount)) ? Number(a.amount) : 0;
      const amtB = Number.isFinite(Number(b.amount)) ? Number(b.amount) : 0;
      const createdA = typeof a.createdAt === 'string' ? a.createdAt : '';
      const createdB = typeof b.createdAt === 'string' ? b.createdAt : '';

      switch (sort) {
        case 'date-asc':
          if (dateA !== dateB) return dateA.localeCompare(dateB);
          return createdA.localeCompare(createdB);
        case 'amount-desc':
          if (amtB !== amtA) return amtB - amtA;
          return dateB.localeCompare(dateA);
        case 'amount-asc':
          if (amtA !== amtB) return amtA - amtB;
          return dateB.localeCompare(dateA);
        case 'date-desc':
        default:
          if (dateB !== dateA) return dateB.localeCompare(dateA);
          return createdB.localeCompare(createdA);
      }
    });

    return filtered;
  }

  /**
   * Validates and adds a new transaction, persisting via Storage.
   * @param {object} input
   * @returns {{ ok: boolean, transaction?: object, transactions?: Array, error?: string }}
   */
  async function addTransaction(input) {
    const check = validateTransactionInput(input);
    if (!check.ok) {
      return { ok: false, error: check.error };
    }

    const nowISO = new Date().toISOString();
    const id =
      BH.Utils && typeof BH.Utils.generateId === 'function'
        ? BH.Utils.generateId('tx')
        : 'tx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

    const newTx = {
      id: id,
      type: check.data.type,
      amount: check.data.amount,
      category: check.data.category,
      date: check.data.date,
      note: check.data.note,
      createdAt: nowISO,
      updatedAt: nowISO
    };

    const current = getStoredTransactions();
    const next = [newTx].concat(current);

    if (BH.Storage && typeof BH.Storage.saveTransactions === 'function') {
      const saved = await BH.Storage.saveTransactions(next);
      if (!saved || saved.ok === false) {
        return { ok: false, error: (saved && saved.error) || 'Failed to save transaction to SQLite.' };
      }
    }

    return { ok: true, transaction: newTx, transactions: next };
  }

  /**
   * Validates and updates an existing transaction by ID.
   * @param {string} id
   * @param {object} updates
   * @returns {{ ok: boolean, transaction?: object, transactions?: Array, error?: string }}
   */
  async function updateTransaction(id, updates) {
    if (!id) {
      return { ok: false, error: 'Transaction ID is required.' };
    }

    const current = getStoredTransactions();
    const idx = current.findIndex(function (tx) {
      return tx && tx.id === id;
    });

    if (idx === -1) {
      return { ok: false, error: 'Transaction not found.' };
    }

    const existing = current[idx];
    const merged = {
      type: updates && updates.type !== undefined ? updates.type : existing.type,
      amount: updates && updates.amount !== undefined ? updates.amount : existing.amount,
      category: updates && updates.category !== undefined ? updates.category : existing.category,
      date: updates && updates.date !== undefined ? updates.date : existing.date,
      note: updates && updates.note !== undefined ? updates.note : existing.note
    };

    const check = validateTransactionInput(merged);
    if (!check.ok) {
      return { ok: false, error: check.error };
    }

    const updatedTx = Object.assign({}, existing, {
      type: check.data.type,
      amount: check.data.amount,
      category: check.data.category,
      date: check.data.date,
      note: check.data.note,
      updatedAt: new Date().toISOString()
    });

    const next = current.slice();
    next[idx] = updatedTx;

    if (BH.Storage && typeof BH.Storage.saveTransactions === 'function') {
      const saved = await BH.Storage.saveTransactions(next);
      if (!saved || saved.ok === false) {
        return { ok: false, error: (saved && saved.error) || 'Failed to save updated transaction.' };
      }
    }

    return { ok: true, transaction: updatedTx, transactions: next };
  }

  /**
   * Deletes a transaction by ID and saves via Storage.
   * @param {string} id
   * @returns {{ ok: boolean, transactions?: Array, error?: string }}
   */
  async function deleteTransaction(id) {
    if (!id) {
      return { ok: false, error: 'Transaction ID is required.' };
    }

    const current = getStoredTransactions();
    const next = current.filter(function (tx) {
      return tx && tx.id !== id;
    });

    if (next.length === current.length) {
      return { ok: false, error: 'Transaction not found.' };
    }

    if (BH.Storage && typeof BH.Storage.saveTransactions === 'function') {
      const saved = await BH.Storage.saveTransactions(next);
      if (!saved || saved.ok === false) {
        return { ok: false, error: (saved && saved.error) || 'Failed to delete transaction from storage.' };
      }
    }

    return { ok: true, transactions: next };
  }

  BH.Transactions = {
    isValidISODate: isValidISODate,
    validateTransactionInput: validateTransactionInput,
    calculateTotals: calculateTotals,
    filterAndSort: filterAndSort,
    addTransaction: addTransaction,
    updateTransaction: updateTransaction,
    deleteTransaction: deleteTransaction
  };
})(window);
