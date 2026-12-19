/**
 * Budget Handler — Storage, Constants, Validation, and Utility Helpers
 * Plain ES6+ browser JavaScript attached to window.BudgetHandler.
 */
(function (BudgetHandler) {
  'use strict';

  BudgetHandler.SCHEMA_VERSION = 1;

  BudgetHandler.STORAGE_KEYS = {
    transactions: 'budgetHandler.transactions',
    budget: 'budgetHandler.budget',
    savings: 'budgetHandler.savings',
    preferences: 'budgetHandler.preferences',
    schema: 'budgetHandler.schemaVersion'
  };

  BudgetHandler.CATEGORIES = {
    expense: [
      'Food',
      'Transport',
      'Bills',
      'Shopping',
      'Education',
      'Health',
      'Entertainment',
      'Other'
    ],
    income: [
      'Salary',
      'Allowance',
      'Freelance',
      'Gift',
      'Other'
    ]
  };

  BudgetHandler.BUDGET_THRESHOLDS = {
    warning: 80,
    exceeded: 100
  };

  const DEFAULT_PREFERENCES = {
    currency: 'PKR',
    compactNumbers: false
  };

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function isPlainObject(val) {
    return val !== null && typeof val === 'object' && !Array.isArray(val);
  }

  function isValidDateISO(dateStr) {
    if (typeof dateStr !== 'string') {
      return false;
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) {
      return false;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      return false;
    }
    // Verify calendar rollover (e.g. Feb 30 -> Mar 2) using local Date
    const date = new Date(year, month - 1, day);
    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  }

  function isValidMonthKey(monthKey) {
    return typeof monthKey === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey.trim());
  }

  function roundMoney(num) {
    return Math.round(num * 100) / 100;
  }

  const Utils = {
    /**
     * Returns YYYY-MM-DD in local calendar time (never UTC shift).
     */
    getTodayLocalISO() {
      const now = new Date();
      return (
        now.getFullYear() +
        '-' +
        pad2(now.getMonth() + 1) +
        '-' +
        pad2(now.getDate())
      );
    },

    /**
     * Returns YYYY-MM in local calendar time.
     */
    getCurrentMonthKey() {
      const now = new Date();
      return now.getFullYear() + '-' + pad2(now.getMonth() + 1);
    },

    /**
     * Formats a YYYY-MM-DD (or ISO timestamp) into a readable local date string.
     * Handles invalid dates safely.
     */
    formatDate(isoDate) {
      if (typeof isoDate !== 'string' || !isoDate.trim()) {
        return 'Invalid date';
      }
      const trimmed = isoDate.trim();
      let date;
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        if (!isValidDateISO(trimmed)) {
          return 'Invalid date';
        }
        const parts = trimmed.split('-');
        date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      } else {
        date = new Date(trimmed);
      }
      if (Number.isNaN(date.getTime())) {
        return 'Invalid date';
      }
      try {
        return new Intl.DateTimeFormat('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        }).format(date);
      } catch (err) {
        return date.toDateString();
      }
    },

    /**
     * Formats a finite number in PKR or USD without converting values.
     * Guards against NaN and Infinity.
     */
    formatCurrency(amount, currency, compact) {
      const safeAmount =
        typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;
      const curr = currency === 'USD' ? 'USD' : 'PKR';
      const isNegative = safeAmount < 0;
      const absVal = Math.abs(safeAmount);
      const sign = isNegative ? '-' : '';

      if (compact) {
        let compactStr;
        try {
          compactStr = new Intl.NumberFormat('en-US', {
            notation: 'compact',
            maximumFractionDigits: 1
          }).format(absVal);
        } catch (err) {
          if (absVal >= 1e6) {
            compactStr = (absVal / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
          } else if (absVal >= 1e3) {
            compactStr = (absVal / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
          } else {
            compactStr = String(roundMoney(absVal));
          }
        }
        return curr === 'USD'
          ? sign + '$' + compactStr
          : sign + 'Rs ' + compactStr;
      }

      if (curr === 'USD') {
        const formatted = absVal.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        return sign + '$' + formatted;
      }

      const hasDecimals = Math.abs(absVal - Math.round(absVal)) > 0.0001;
      const formatted = absVal.toLocaleString('en-US', {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2
      });
      return sign + 'Rs ' + formatted;
    },

    /**
     * Generates a stable unique ID with an optional prefix.
     */
    generateId(prefix) {
      const safePrefix =
        typeof prefix === 'string' && prefix.trim() ? prefix.trim() : 'id';
      const timePart = Date.now().toString(36);
      const randPart = Math.random().toString(36).slice(2, 8);
      return safePrefix + '_' + timePart + '_' + randPart;
    },

    /**
     * Returns true if val is a finite number strictly greater than 0.
     */
    isValidPositiveAmount(val) {
      return typeof val === 'number' && Number.isFinite(val) && val > 0;
    },

    isValidNonNegativeAmount(val) {
      return typeof val === 'number' && Number.isFinite(val) && val >= 0;
    },

    isValidDateISO: isValidDateISO,
    isValidMonthKey: isValidMonthKey
  };

  function validateTransaction(tx) {
    if (!isPlainObject(tx)) {
      return false;
    }
    if (typeof tx.id !== 'string' || !tx.id.trim()) {
      return false;
    }
    if (tx.type !== 'income' && tx.type !== 'expense') {
      return false;
    }
    if (!Utils.isValidPositiveAmount(tx.amount)) {
      return false;
    }
    if (typeof tx.category !== 'string' || !tx.category.trim()) {
      return false;
    }
    if (!isValidDateISO(tx.date)) {
      return false;
    }
    if (tx.note !== undefined && typeof tx.note !== 'string') {
      return false;
    }
    return true;
  }

  function validateBudget(b) {
    if (!isPlainObject(b)) {
      return false;
    }
    if (!isValidMonthKey(b.month)) {
      return false;
    }
    if (!Utils.isValidPositiveAmount(b.limit)) {
      return false;
    }
    if (b.currency !== undefined && b.currency !== 'PKR' && b.currency !== 'USD') {
      return false;
    }
    return true;
  }

  function validateGoal(g) {
    if (!isPlainObject(g)) {
      return false;
    }
    if (typeof g.id !== 'string' || !g.id.trim()) {
      return false;
    }
    if (typeof g.name !== 'string' || !g.name.trim()) {
      return false;
    }
    if (!Utils.isValidPositiveAmount(g.targetAmount)) {
      return false;
    }
    if (!Utils.isValidNonNegativeAmount(g.savedAmount)) {
      return false;
    }
    return true;
  }

  function validatePreferences(p) {
    if (!isPlainObject(p)) {
      return false;
    }
    if (p.currency !== 'PKR' && p.currency !== 'USD') {
      return false;
    }
    if (p.compactNumbers !== undefined && typeof p.compactNumbers !== 'boolean') {
      return false;
    }
    return true;
  }

  function safeReadRaw(key) {
    try {
      return { ok: true, raw: window.localStorage.getItem(key) };
    } catch (err) {
      return { ok: false, raw: null, error: err };
    }
  }

  function safeWriteRaw(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : 'Unable to write to LocalStorage.'
      };
    }
  }

  function safeRemoveRaw(key) {
    try {
      window.localStorage.removeItem(key);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : 'Unable to remove key from LocalStorage.'
      };
    }
  }

  function writeSchemaVersion() {
    safeWriteRaw(
      BudgetHandler.STORAGE_KEYS.schema,
      String(BudgetHandler.SCHEMA_VERSION)
    );
  }

  function parseJsonKey(key) {
    const read = safeReadRaw(key);
    if (!read.ok) {
      return { storageAvailable: false, exists: false, corrupted: false, data: null };
    }
    if (read.raw === null) {
      return { storageAvailable: true, exists: false, corrupted: false, data: null };
    }
    try {
      const parsed = JSON.parse(read.raw);
      return { storageAvailable: true, exists: true, corrupted: false, data: parsed };
    } catch (err) {
      return { storageAvailable: true, exists: true, corrupted: true, data: null };
    }
  }

  const Storage = {
    validateTransaction: validateTransaction,
    validateBudget: validateBudget,
    validateGoal: validateGoal,
    validatePreferences: validatePreferences,

    /**
     * Defensively loads and validates all stored data from LocalStorage.
     * Tracks hadCorruption if any key contains malformed JSON or wrong root type,
     * and never overwrites recoverable malformed data.
     */
    loadAll() {
      const keys = BudgetHandler.STORAGE_KEYS;
      let hadCorruption = false;
      let storageAvailable = true;

      // Transactions
      const txRes = parseJsonKey(keys.transactions);
      if (!txRes.storageAvailable) {
        storageAvailable = false;
      }
      let transactions = [];
      if (txRes.corrupted) {
        hadCorruption = true;
      } else if (txRes.exists) {
        if (Array.isArray(txRes.data)) {
          transactions = txRes.data.filter(validateTransaction);
          if (transactions.length !== txRes.data.length) {
            hadCorruption = true;
          }
        } else {
          hadCorruption = true;
        }
      }

      // Budget
      const budgetRes = parseJsonKey(keys.budget);
      if (!budgetRes.storageAvailable) {
        storageAvailable = false;
      }
      let budget = null;
      if (budgetRes.corrupted) {
        hadCorruption = true;
      } else if (budgetRes.exists && budgetRes.data !== null) {
        if (validateBudget(budgetRes.data)) {
          budget = budgetRes.data;
        } else {
          hadCorruption = true;
        }
      }

      // Savings goals
      const savingsRes = parseJsonKey(keys.savings);
      if (!savingsRes.storageAvailable) {
        storageAvailable = false;
      }
      let savings = [];
      if (savingsRes.corrupted) {
        hadCorruption = true;
      } else if (savingsRes.exists) {
        if (Array.isArray(savingsRes.data)) {
          savings = savingsRes.data.filter(validateGoal);
          if (savings.length !== savingsRes.data.length) {
            hadCorruption = true;
          }
        } else {
          hadCorruption = true;
        }
      }

      // Preferences
      const prefsRes = parseJsonKey(keys.preferences);
      if (!prefsRes.storageAvailable) {
        storageAvailable = false;
      }
      let preferences = Object.assign({}, DEFAULT_PREFERENCES);
      if (prefsRes.corrupted) {
        hadCorruption = true;
      } else if (prefsRes.exists && prefsRes.data !== null) {
        if (validatePreferences(prefsRes.data)) {
          preferences = {
            currency: prefsRes.data.currency,
            compactNumbers: Boolean(prefsRes.data.compactNumbers)
          };
        } else {
          hadCorruption = true;
        }
      }

      // Schema version
      let schemaVersion = BudgetHandler.SCHEMA_VERSION;
      const schemaRead = safeReadRaw(keys.schema);
      if (schemaRead.ok && schemaRead.raw !== null) {
        const parsedVersion = Number(schemaRead.raw);
        if (Number.isInteger(parsedVersion) && parsedVersion > 0) {
          schemaVersion = parsedVersion;
        }
      }

      return {
        transactions: transactions,
        budget: budget,
        savings: savings,
        preferences: preferences,
        schemaVersion: schemaVersion,
        hadCorruption: hadCorruption,
        storageAvailable: storageAvailable
      };
    },

    saveTransactions(list) {
      if (!Array.isArray(list)) {
        return { ok: false, error: 'Transactions must be an array.' };
      }
      const validList = list.filter(validateTransaction);
      if (validList.length !== list.length) {
        return { ok: false, error: 'One or more transactions failed validation.' };
      }
      const res = safeWriteRaw(
        BudgetHandler.STORAGE_KEYS.transactions,
        JSON.stringify(validList)
      );
      if (res.ok) {
        writeSchemaVersion();
      }
      return res;
    },

    saveBudget(budget) {
      if (budget === null) {
        return safeRemoveRaw(BudgetHandler.STORAGE_KEYS.budget);
      }
      if (!validateBudget(budget)) {
        return { ok: false, error: 'Invalid budget object.' };
      }
      const res = safeWriteRaw(
        BudgetHandler.STORAGE_KEYS.budget,
        JSON.stringify(budget)
      );
      if (res.ok) {
        writeSchemaVersion();
      }
      return res;
    },

    saveSavings(goals) {
      if (!Array.isArray(goals)) {
        return { ok: false, error: 'Savings goals must be an array.' };
      }
      const validGoals = goals.filter(validateGoal);
      if (validGoals.length !== goals.length) {
        return { ok: false, error: 'One or more savings goals failed validation.' };
      }
      const res = safeWriteRaw(
        BudgetHandler.STORAGE_KEYS.savings,
        JSON.stringify(validGoals)
      );
      if (res.ok) {
        writeSchemaVersion();
      }
      return res;
    },

    savePreferences(prefs) {
      if (!validatePreferences(prefs)) {
        return { ok: false, error: 'Invalid preferences object.' };
      }
      const normalized = {
        currency: prefs.currency,
        compactNumbers: Boolean(prefs.compactNumbers)
      };
      const res = safeWriteRaw(
        BudgetHandler.STORAGE_KEYS.preferences,
        JSON.stringify(normalized)
      );
      if (res.ok) {
        writeSchemaVersion();
      }
      return res;
    },

    /**
     * Populates clearly labelled demo records (isDemo: true) while preserving
     * any existing non-demo user records. Returns the resulting state.
     */
    loadDemoData() {
      const current = Storage.loadAll();
      const now = new Date();
      const monthKey = Utils.getCurrentMonthKey();
      const year = now.getFullYear();
      const monthIndex = now.getMonth();
      const todayDay = now.getDate();

      function demoDate(dayOffset) {
        const day = Math.max(1, Math.min(todayDay, dayOffset));
        return year + '-' + pad2(monthIndex + 1) + '-' + pad2(day);
      }

      const prevMonthDateObj = new Date(year, monthIndex - 1, 15);
      const prevMonthDate =
        prevMonthDateObj.getFullYear() +
        '-' +
        pad2(prevMonthDateObj.getMonth() + 1) +
        '-15';
      const twoMonthsAgoObj = new Date(year, monthIndex - 2, 18);
      const twoMonthsAgoDate =
        twoMonthsAgoObj.getFullYear() +
        '-' +
        pad2(twoMonthsAgoObj.getMonth() + 1) +
        '-18';

      const stamp = now.toISOString();

      const demoTransactions = [
        {
          id: 'demo_tx_1',
          type: 'income',
          amount: 85000,
          category: 'Salary',
          date: monthKey + '-01',
          note: 'Monthly salary (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_2',
          type: 'income',
          amount: 15000,
          category: 'Freelance',
          date: demoDate(6),
          note: 'UI design milestone (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_3',
          type: 'expense',
          amount: 18500,
          category: 'Bills',
          date: demoDate(3),
          note: 'Electricity and internet bills (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_4',
          type: 'expense',
          amount: 12400,
          category: 'Food',
          date: demoDate(8),
          note: 'Weekly groceries and dining (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_5',
          type: 'expense',
          amount: 6200,
          category: 'Transport',
          date: demoDate(11),
          note: 'Fuel and commute pass (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_6',
          type: 'expense',
          amount: 5500,
          category: 'Education',
          date: demoDate(14),
          note: 'Course textbooks (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_7',
          type: 'expense',
          amount: 4800,
          category: 'Entertainment',
          date: demoDate(16),
          note: 'Weekend cinema & dinner (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_8',
          type: 'income',
          amount: 80000,
          category: 'Salary',
          date: prevMonthDate,
          note: 'Previous month salary (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_9',
          type: 'expense',
          amount: 41000,
          category: 'Shopping',
          date: prevMonthDate,
          note: 'Seasonal clothing & home items (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_tx_10',
          type: 'expense',
          amount: 34500,
          category: 'Bills',
          date: twoMonthsAgoDate,
          note: 'Utilities & maintenance (Demo)',
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        }
      ];

      const demoGoals = [
        {
          id: 'demo_goal_1',
          name: 'Emergency Fund (Demo)',
          targetAmount: 150000,
          savedAmount: 90000,
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        },
        {
          id: 'demo_goal_2',
          name: 'Study Laptop (Demo)',
          targetAmount: 120000,
          savedAmount: 48000,
          isDemo: true,
          createdAt: stamp,
          updatedAt: stamp
        }
      ];

      const userTransactions = current.transactions.filter(function (tx) {
        return !tx.isDemo;
      });
      const mergedTransactions = userTransactions.concat(demoTransactions);

      const userGoals = current.savings.filter(function (g) {
        return !g.isDemo;
      });
      const mergedGoals = userGoals.concat(demoGoals);

      const currency = current.preferences.currency || 'PKR';
      const nextBudget =
        current.budget && !current.budget.isDemo
          ? current.budget
          : {
              month: monthKey,
              limit: 55000,
              currency: currency,
              isDemo: true,
              updatedAt: stamp
            };

      Storage.saveTransactions(mergedTransactions);
      Storage.saveSavings(mergedGoals);
      Storage.saveBudget(nextBudget);

      return Storage.loadAll();
    },

    /**
     * Removes only isDemo records and updates storage.
     */
    clearDemoData() {
      const current = Storage.loadAll();
      const remainingTx = current.transactions.filter(function (tx) {
        return !tx.isDemo;
      });
      const remainingGoals = current.savings.filter(function (g) {
        return !g.isDemo;
      });

      Storage.saveTransactions(remainingTx);
      Storage.saveSavings(remainingGoals);
      if (current.budget && current.budget.isDemo) {
        Storage.saveBudget(null);
      }

      return Storage.loadAll();
    },

    /**
     * Clears all budgetHandler.* keys from LocalStorage.
     */
    clearAllData() {
      const keys = BudgetHandler.STORAGE_KEYS;
      const results = [
        safeRemoveRaw(keys.transactions),
        safeRemoveRaw(keys.budget),
        safeRemoveRaw(keys.savings),
        safeRemoveRaw(keys.preferences),
        safeRemoveRaw(keys.schema)
      ];
      const failed = results.find(function (r) {
        return !r.ok;
      });
      return failed ? failed : { ok: true };
    }
  };

  BudgetHandler.Utils = Utils;
  BudgetHandler.Storage = Storage;
})(window.BudgetHandler = window.BudgetHandler || {});
