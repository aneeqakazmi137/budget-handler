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

  const DATABASE_NAME = 'budgetHandler.sqlite';
  const DATABASE_STORE = 'database';
  let sqlite = null;
  let database = null;
  let migrationHadCorruption = false;
  let legacyStorageUnavailable = false;
  let legacyCleanupFailed = false;
  let activeUserId = null;
  let activeUser = null;
  let writeQueue = Promise.resolve();

  function openPersistence() {
    return new Promise(function (resolve, reject) {
      const request = window.indexedDB.open(DATABASE_NAME, 1);
      request.onupgradeneeded = function () {
        request.result.createObjectStore(DATABASE_STORE);
      };
      request.onsuccess = function () {
        resolve(request.result);
      };
      request.onerror = function () {
        reject(request.error || new Error('Unable to open browser database storage.'));
      };
      request.onblocked = function () {
        reject(new Error('Browser database storage is blocked by another tab.'));
      };
    });
  }

  function readPersistedDatabase(idb) {
    return new Promise(function (resolve, reject) {
      const transaction = idb.transaction(DATABASE_STORE, 'readonly');
      const request = transaction.objectStore(DATABASE_STORE).get('main');
      request.onsuccess = function () {
        resolve(request.result || null);
      };
      request.onerror = function () {
        reject(request.error || new Error('Unable to read the SQLite database.'));
      };
    });
  }

  function persistDatabase(idb) {
    return new Promise(function (resolve, reject) {
      const bytes = database.export();
      const copy = bytes.slice().buffer;
      const transaction = idb.transaction(DATABASE_STORE, 'readwrite');
      transaction.objectStore(DATABASE_STORE).put(copy, 'main');
      transaction.oncomplete = function () {
        resolve();
      };
      transaction.onerror = function () {
        reject(transaction.error || new Error('Unable to save the SQLite database.'));
      };
      transaction.onabort = function () {
        reject(transaction.error || new Error('Saving the SQLite database was aborted.'));
      };
    });
  }

  function tableExists(name) {
    const statement = database.prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?"
    );
    try {
      statement.bind([name]);
      return statement.step();
    } finally {
      statement.free();
    }
  }

  function tableHasColumn(table, column) {
    const result = database.exec('PRAGMA table_info(' + table + ')');
    return result.length > 0 && result[0].values.some(function (row) {
      return row[1] === column;
    });
  }

  function createOwnedTable(table, definition) {
    if (tableExists(table) && !tableHasColumn(table, 'user_id')) {
      const oldTable = table + '_unscoped';
      database.run('ALTER TABLE ' + table + ' RENAME TO ' + oldTable);
      database.run(
        'CREATE TABLE ' + table + ' (user_id TEXT NOT NULL, ' + definition + ')'
      );
      database.run(
        'INSERT INTO ' + table + ' (user_id, id, payload) SELECT ?, id, payload FROM ' + oldTable,
        ['legacy']
      );
      database.run('DROP TABLE ' + oldTable);
      return;
    }
    database.run(
      'CREATE TABLE IF NOT EXISTS ' + table +
        ' (user_id TEXT NOT NULL, ' + definition + ')'
    );
  }

  function createSchema() {
    database.run('BEGIN IMMEDIATE');
    try {
      database.run(
        'CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);' +
        'CREATE TABLE IF NOT EXISTS legacy_backup (key TEXT PRIMARY KEY, raw TEXT NOT NULL);' +
        'CREATE TABLE IF NOT EXISTS users (' +
          'id TEXT PRIMARY KEY,' +
          'username TEXT NOT NULL COLLATE NOCASE UNIQUE,' +
          'email TEXT,' +
          'password_salt TEXT NOT NULL,' +
          'password_hash TEXT NOT NULL,' +
          'password_iterations INTEGER NOT NULL,' +
          'created_at TEXT NOT NULL' +
        ');'
      );
      // Databases created before the email field existed need the column added.
      if (!tableHasColumn('users', 'email')) {
        database.run('ALTER TABLE users ADD COLUMN email TEXT');
      }
      createOwnedTable(
        'transactions',
        'id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY (user_id, id)'
      );
      createOwnedTable(
        'budgets',
        'id INTEGER NOT NULL CHECK (id = 1), payload TEXT NOT NULL, PRIMARY KEY (user_id, id)'
      );
      createOwnedTable(
        'savings_goals',
        'id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY (user_id, id)'
      );
      createOwnedTable(
        'preferences',
        'id INTEGER NOT NULL CHECK (id = 1), payload TEXT NOT NULL, PRIMARY KEY (user_id, id)'
      );
      database.run('COMMIT');
    } catch (err) {
      database.run('ROLLBACK');
      throw err;
    }
  }

  function getMetadata(key) {
    const statement = database.prepare('SELECT value FROM metadata WHERE key = ?');
    try {
      statement.bind([key]);
      return statement.step() ? statement.getAsObject().value : null;
    } finally {
      statement.free();
    }
  }

  function setMetadata(key, value) {
    database.run(
      'INSERT OR REPLACE INTO metadata (key, value) VALUES (?, ?)',
      [key, String(value)]
    );
  }

  function readLegacyValues() {
    const keys = BudgetHandler.STORAGE_KEYS;
    const values = {};
    let available = true;
    Object.keys(keys).forEach(function (name) {
      try {
        values[name] = window.localStorage.getItem(keys[name]);
      } catch (err) {
        available = false;
      }
    });
    return { available: available, values: values };
  }

  function removeLegacyValues() {
    let removed = true;
    Object.keys(BudgetHandler.STORAGE_KEYS).forEach(function (name) {
      try {
        window.localStorage.removeItem(BudgetHandler.STORAGE_KEYS[name]);
      } catch (err) {
        removed = false;
      }
    });
    return removed;
  }

  function parseLegacyValue(raw) {
    if (raw === null) return { exists: false, valid: true, value: null };
    try {
      return { exists: true, valid: true, value: JSON.parse(raw) };
    } catch (err) {
      return { exists: true, valid: false, value: null };
    }
  }

  function insertRecords(table, records, userId) {
    const ownerId = userId || activeUserId;
    if (!ownerId) throw new Error('Sign in before saving account data.');
    database.run('DELETE FROM ' + table + ' WHERE user_id = ?', [ownerId]);
    const statement = database.prepare(
      'INSERT INTO ' + table + ' (user_id, id, payload) VALUES (?, ?, ?)'
    );
    try {
      records.forEach(function (record) {
        statement.run([ownerId, String(record.id), JSON.stringify(record)]);
      });
    } finally {
      statement.free();
    }
  }

  function insertSingleton(table, record, userId) {
    const ownerId = userId || activeUserId;
    if (!ownerId) throw new Error('Sign in before saving account data.');
    database.run('DELETE FROM ' + table + ' WHERE user_id = ?', [ownerId]);
    if (record !== null) {
      database.run(
        'INSERT INTO ' + table + ' (user_id, id, payload) VALUES (?, 1, ?)',
        [ownerId, JSON.stringify(record)]
      );
    }
  }

  function readTable(table, userId) {
    const ownerId = userId || activeUserId;
    if (!ownerId) throw new Error('Sign in to load account data.');
    const statement = database.prepare(
      'SELECT payload FROM ' + table + ' WHERE user_id = ?'
    );
    const records = [];
    try {
      statement.bind([ownerId]);
      while (statement.step()) {
        try {
          records.push(JSON.parse(statement.getAsObject().payload));
        } catch (err) {
          records.push(null);
        }
      }
    } finally {
      statement.free();
    }
    return records;
  }

  function migrateLegacyData() {
    const legacy = readLegacyValues();
    if (!legacy.available) {
      legacyStorageUnavailable = true;
      return { available: false, hadCorruption: false };
    }

    const keys = BudgetHandler.STORAGE_KEYS;
    let hadCorruption = false;
    const transactionsValue = parseLegacyValue(legacy.values.transactions);
    const budgetValue = parseLegacyValue(legacy.values.budget);
    const savingsValue = parseLegacyValue(legacy.values.savings);
    const preferencesValue = parseLegacyValue(legacy.values.preferences);
    const schemaValue = parseLegacyValue(legacy.values.schema);

    function validList(parsed, validator) {
      if (!parsed.exists) return [];
      if (!parsed.valid || !Array.isArray(parsed.value)) {
        hadCorruption = true;
        return [];
      }
      const valid = parsed.value.filter(validator);
      if (valid.length !== parsed.value.length) hadCorruption = true;
      return valid;
    }

    const transactions = validList(transactionsValue, validateTransaction);
    const savings = validList(savingsValue, validateGoal);
    let budget = null;
    if (budgetValue.exists) {
      if (budgetValue.valid && (budgetValue.value === null || validateBudget(budgetValue.value))) {
        budget = budgetValue.value;
      } else {
        hadCorruption = true;
      }
    }
    let preferences = Object.assign({}, DEFAULT_PREFERENCES);
    if (preferencesValue.exists) {
      if (preferencesValue.valid && validatePreferences(preferencesValue.value)) {
        preferences = {
          currency: preferencesValue.value.currency,
          compactNumbers: Boolean(preferencesValue.value.compactNumbers)
        };
      } else {
        hadCorruption = true;
      }
    }
    if (transactionsValue.exists && !transactionsValue.valid) hadCorruption = true;
    if (savingsValue.exists && !savingsValue.valid) hadCorruption = true;
    if (
      schemaValue.exists &&
      (!schemaValue.valid ||
        !Number.isInteger(Number(schemaValue.value)) ||
        Number(schemaValue.value) < 1)
    ) {
      hadCorruption = true;
    }

    function isCorruptLegacyValue(name, raw) {
      if (raw === null) return false;
      const parsed = parseLegacyValue(raw);
      if (!parsed.valid) return true;
      if (name === 'transactions' || name === 'savings') {
        const validator = name === 'transactions' ? validateTransaction : validateGoal;
        return !Array.isArray(parsed.value) ||
          parsed.value.filter(validator).length !== parsed.value.length;
      }
      if (name === 'budget') {
        return parsed.value !== null && !validateBudget(parsed.value);
      }
      if (name === 'preferences') return !validatePreferences(parsed.value);
      return !Number.isInteger(Number(parsed.value)) || Number(parsed.value) < 1;
    }

    database.run('BEGIN IMMEDIATE');
    try {
      if (readTable('transactions', 'legacy').length === 0) {
        insertRecords('transactions', transactions, 'legacy');
      }
      if (readTable('savings_goals', 'legacy').length === 0) {
        insertRecords('savings_goals', savings, 'legacy');
      }
      if (readTable('budgets', 'legacy').length === 0) {
        insertSingleton('budgets', budget, 'legacy');
      }
      if (readTable('preferences', 'legacy').length === 0) {
        insertSingleton('preferences', preferences, 'legacy');
      }

      Object.keys(keys).forEach(function (name) {
        const raw = legacy.values[name];
        if (isCorruptLegacyValue(name, raw)) {
          database.run(
            'INSERT OR REPLACE INTO legacy_backup (key, raw) VALUES (?, ?)',
            [keys[name], raw]
          );
        }
      });
      setMetadata('schema_version', BudgetHandler.SCHEMA_VERSION);
      setMetadata('legacy_migration_complete', '1');
      database.run('COMMIT');
      migrationHadCorruption = hadCorruption;
      return { available: true, hadCorruption: hadCorruption };
    } catch (err) {
      database.run('ROLLBACK');
      throw err;
    }
  }

  async function initializeStorage() {
    if (!window.indexedDB || typeof window.initSqlJs !== 'function') {
      throw new Error('SQLite or IndexedDB is unavailable in this browser.');
    }

    const idb = await openPersistence();
    try {
      const saved = await readPersistedDatabase(idb);
      sqlite = await window.initSqlJs({
        locateFile: function (file) {
          return 'https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/' + file;
        }
      });
      database = saved ? new sqlite.Database(new Uint8Array(saved)) : new sqlite.Database();
      createSchema();

      let migrated = false;
      if (getMetadata('legacy_migration_complete') !== '1') {
        const result = migrateLegacyData();
        migrationHadCorruption = result.hadCorruption;
        migrated = result.available;
      }
      setMetadata('schema_version', BudgetHandler.SCHEMA_VERSION);
      await persistDatabase(idb);
      if (migrated) legacyCleanupFailed = !removeLegacyValues();
    } finally {
      idb.close();
    }
  }

  function persistMutation(mutate) {
    const task = writeQueue.then(async function () {
      if (!database || !sqlite) {
        return { ok: false, error: 'SQLite storage is not ready.' };
      }
      const backup = database.export();
      try {
        database.run('BEGIN IMMEDIATE');
        mutate();
        setMetadata('schema_version', BudgetHandler.SCHEMA_VERSION);
        database.run('COMMIT');
        const idb = await openPersistence();
        try {
          await persistDatabase(idb);
        } finally {
          idb.close();
        }
        return { ok: true };
      } catch (err) {
        try {
          database.close();
        } catch (closeError) {
          // Replacing the in-memory database below is still required.
        }
        database = new sqlite.Database(backup);
        return {
          ok: false,
          error: err && err.message ? err.message : 'Unable to save SQLite data.'
        };
      }
    });
    writeQueue = task.then(function () {}, function () {});
    return task;
  }

  const PASSWORD_ITERATIONS = 310000;

  function toHex(bytes) {
    return Array.prototype.map.call(bytes, function (byte) {
      return byte.toString(16).padStart(2, '0');
    }).join('');
  }

  function fromHex(value) {
    const bytes = new Uint8Array(value.length / 2);
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = parseInt(value.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
  }

  async function derivePasswordHash(password, salt, iterations) {
    if (!window.crypto || !window.crypto.subtle || typeof window.TextEncoder !== 'function') {
      throw new Error('Secure password hashing requires HTTPS or localhost in a modern browser.');
    }
    const key = await window.crypto.subtle.importKey(
      'raw',
      new window.TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const digest = await window.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: iterations,
        hash: 'SHA-256'
      },
      key,
      256
    );
    return new Uint8Array(digest);
  }

  function findUser(column, value) {
    const statement = database.prepare(
      'SELECT id, username, email, password_salt, password_hash, password_iterations ' +
      'FROM users WHERE ' + column + ' = ?'
    );
    try {
      statement.bind([value]);
      return statement.step() ? statement.getAsObject() : null;
    } finally {
      statement.free();
    }
  }

  function activateUser(user) {
    try {
      window.sessionStorage.setItem('budgetHandler.sessionUserId', user.id);
    } catch (err) {
      return {
        ok: false,
        error: 'Browser session storage is unavailable. Enable it and try again.'
      };
    }
    activeUserId = user.id;
    activeUser = { id: user.id, username: user.username, email: user.email || '' };
    return { ok: true, user: activeUser };
  }

  const Storage = {
    validateTransaction: validateTransaction,
    validateBudget: validateBudget,
    validateGoal: validateGoal,
    validatePreferences: validatePreferences,
    ready: null,

    getCurrentUser() {
      return activeUser ? Object.assign({}, activeUser) : null;
    },

    async restoreSession() {
      if (!database) return { ok: false, error: 'SQLite storage is not ready.' };
      let userId;
      try {
        userId = window.sessionStorage.getItem('budgetHandler.sessionUserId');
      } catch (err) {
        return { ok: false, error: 'Browser session storage is unavailable.' };
      }
      if (!userId) return { ok: true, user: null };
      const user = findUser('id', userId);
      if (!user) {
        try {
          window.sessionStorage.removeItem('budgetHandler.sessionUserId');
        } catch (err) {
          return { ok: false, error: 'Unable to clear an invalid browser session.' };
        }
        return { ok: true, user: null };
      }
      activeUserId = user.id;
      activeUser = { id: user.id, username: user.username, email: user.email || '' };
      return { ok: true, user: activeUser };
    },

    async signUp(username, password, email) {
      const normalizedUsername =
        typeof username === 'string' ? username.trim().toLowerCase() : '';
      if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(normalizedUsername)) {
        return {
          ok: false,
          error: 'Username must be 3–32 characters using letters, numbers, dots, underscores, or hyphens.'
        };
      }
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { ok: false, error: 'Enter a valid email address.' };
      }
      if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        return { ok: false, error: 'Password must be between 8 and 128 characters.' };
      }

      const salt = new Uint8Array(16);
      if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') {
        return { ok: false, error: 'Secure password generation is unavailable in this browser.' };
      }
      window.crypto.getRandomValues(salt);
      let passwordHash;
      try {
        passwordHash = await derivePasswordHash(password, salt, PASSWORD_ITERATIONS);
      } catch (err) {
        return {
          ok: false,
          error: err && err.message ? err.message : 'Unable to protect the password.'
        };
      }

      const user = {
        id: Utils.generateId('user'),
        username: normalizedUsername,
        email: normalizedEmail
      };
      const result = await persistMutation(function () {
        const users = database.exec('SELECT COUNT(*) FROM users');
        const isFirstUser = !users.length || Number(users[0].values[0][0]) === 0;
        database.run(
          'INSERT INTO users ' +
            '(id, username, email, password_salt, password_hash, password_iterations, created_at) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            user.id,
            user.username,
            user.email,
            toHex(salt),
            toHex(passwordHash),
            PASSWORD_ITERATIONS,
            new Date().toISOString()
          ]
        );
        if (isFirstUser) {
          ['transactions', 'budgets', 'savings_goals', 'preferences'].forEach(function (table) {
            database.run(
              'UPDATE ' + table + ' SET user_id = ? WHERE user_id = ?',
              [user.id, 'legacy']
            );
          });
        }
      });
      if (!result.ok) {
        return {
          ok: false,
          error: /UNIQUE constraint failed/i.test(result.error)
            ? 'That username is already registered on this device.'
            : result.error
        };
      }
      const session = activateUser(user);
      if (!session.ok) {
        return {
          ok: false,
          error: 'Account created, but sign-in could not be started. ' + session.error
        };
      }
      return session;
    },

    async signIn(username, password) {
      const normalizedUsername =
        typeof username === 'string' ? username.trim().toLowerCase() : '';
      if (!normalizedUsername || typeof password !== 'string') {
        return { ok: false, error: 'Enter your username and password.' };
      }
      const user = findUser('username', normalizedUsername);
      if (!user) return { ok: false, error: 'Username or password is incorrect.' };

      let candidate;
      try {
        candidate = await derivePasswordHash(
          password,
          fromHex(user.password_salt),
          Number(user.password_iterations)
        );
      } catch (err) {
        return {
          ok: false,
          error: err && err.message ? err.message : 'Unable to verify the password.'
        };
      }
      const expected = fromHex(user.password_hash);
      let difference = candidate.length ^ expected.length;
      for (let i = 0; i < Math.min(candidate.length, expected.length); i += 1) {
        difference |= candidate[i] ^ expected[i];
      }
      if (difference !== 0) {
        return { ok: false, error: 'Username or password is incorrect.' };
      }
      return activateUser(user);
    },

    /**
     * Signs in after email ownership was proven by a magic link.
     * If no local profile uses the email yet, one is created with an
     * unusable random password, so it can only be opened via email links.
     */
    async signInWithEmail(email) {
      const normalizedEmail =
        typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { ok: false, error: 'Enter a valid email address.' };
      }
      if (!database) return { ok: false, error: 'SQLite storage is not ready.' };

      const countStatement = database.prepare('SELECT COUNT(*) FROM users WHERE email = ?');
      let matches = 0;
      try {
        countStatement.bind([normalizedEmail]);
        if (countStatement.step()) {
          matches = Number(countStatement.getAsObject()['COUNT(*)']);
        }
      } finally {
        countStatement.free();
      }
      if (matches > 1) {
        return {
          ok: false,
          error: 'More than one profile uses this email. Sign in with your username and password instead.'
        };
      }
      const existing = findUser('email', normalizedEmail);
      if (existing) return activateUser(existing);

      let username = normalizedEmail.split('@')[0].replace(/[^a-z0-9._-]/g, '-').slice(0, 24);
      if (username.length < 3) username = (username + 'user').slice(0, 32);
      if (!/^[a-z0-9]/.test(username)) username = 'u' + username;
      let suffix = 1;
      while (findUser('username', username)) {
        suffix += 1;
        if (suffix > 50) {
          return { ok: false, error: 'Could not choose a local username for this email.' };
        }
        username = (username.slice(0, 26) + '-' + suffix);
      }

      const randomBytes = new Uint8Array(24);
      if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') {
        return { ok: false, error: 'Secure password generation is unavailable in this browser.' };
      }
      window.crypto.getRandomValues(randomBytes);
      return Storage.signUp(username, toHex(randomBytes), normalizedEmail);
    },

    signOut() {
      try {
        window.sessionStorage.removeItem('budgetHandler.sessionUserId');
      } catch (err) {
        return { ok: false, error: 'Unable to clear the browser login session.' };
      }
      activeUserId = null;
      activeUser = null;
      return { ok: true };
    },

    /**
     * Loads and validates records from the local SQLite database.
     */
    loadAll() {
      if (!database) throw new Error('SQLite storage is not ready.');
      if (!activeUserId) throw new Error('Sign in before loading account data.');
      let hadCorruption = migrationHadCorruption;
      const txRecords = readTable('transactions');
      let transactions = [];
      transactions = txRecords.filter(validateTransaction);
      if (transactions.length !== txRecords.length) hadCorruption = true;

      const budgetRecords = readTable('budgets');
      let budget = null;
      if (budgetRecords.length > 0) {
        if (validateBudget(budgetRecords[0])) {
          budget = budgetRecords[0];
        } else {
          hadCorruption = true;
        }
      }

      const savingsRecords = readTable('savings_goals');
      const savings = savingsRecords.filter(validateGoal);
      if (savings.length !== savingsRecords.length) hadCorruption = true;

      const preferenceRecords = readTable('preferences');
      let preferences = Object.assign({}, DEFAULT_PREFERENCES);
      if (preferenceRecords.length > 0) {
        if (validatePreferences(preferenceRecords[0])) {
          preferences = {
            currency: preferenceRecords[0].currency,
            compactNumbers: Boolean(preferenceRecords[0].compactNumbers)
          };
        } else {
          hadCorruption = true;
        }
      }

      return {
        transactions: transactions,
        budget: budget,
        savings: savings,
        preferences: preferences,
        schemaVersion: Number(getMetadata('schema_version')) || BudgetHandler.SCHEMA_VERSION,
        hadCorruption: hadCorruption,
        storageAvailable: true,
        legacyStorageUnavailable: legacyStorageUnavailable,
        legacyCleanupFailed: legacyCleanupFailed
      };
    },

    async saveTransactions(list) {
      if (!Array.isArray(list)) {
        return { ok: false, error: 'Transactions must be an array.' };
      }
      if (list.filter(validateTransaction).length !== list.length) {
        return { ok: false, error: 'One or more transactions failed validation.' };
      }
      return persistMutation(function () {
        insertRecords('transactions', list);
      });
    },

    async saveBudget(budget) {
      if (budget !== null && !validateBudget(budget)) {
        return { ok: false, error: 'Invalid budget object.' };
      }
      return persistMutation(function () {
        insertSingleton('budgets', budget);
      });
    },

    async saveSavings(goals) {
      if (!Array.isArray(goals)) {
        return { ok: false, error: 'Savings goals must be an array.' };
      }
      if (goals.filter(validateGoal).length !== goals.length) {
        return { ok: false, error: 'One or more savings goals failed validation.' };
      }
      return persistMutation(function () {
        insertRecords('savings_goals', goals);
      });
    },

    async savePreferences(prefs) {
      if (!validatePreferences(prefs)) {
        return { ok: false, error: 'Invalid preferences object.' };
      }
      const normalized = {
        currency: prefs.currency,
        compactNumbers: Boolean(prefs.compactNumbers)
      };
      return persistMutation(function () {
        insertSingleton('preferences', normalized);
      });
    },

    /**
     * Populates clearly labelled demo records (isDemo: true) while preserving
     * any existing non-demo user records. Returns the resulting state.
     */
    async loadDemoData() {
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

      const result = await persistMutation(function () {
        insertRecords('transactions', mergedTransactions);
        insertRecords('savings_goals', mergedGoals);
        insertSingleton('budgets', nextBudget);
      });
      return result.ok ? Storage.loadAll() : result;
    },

    /**
     * Removes only isDemo records and updates storage.
     */
    async clearDemoData() {
      const current = Storage.loadAll();
      const remainingTx = current.transactions.filter(function (tx) {
        return !tx.isDemo;
      });
      const remainingGoals = current.savings.filter(function (g) {
        return !g.isDemo;
      });

      const result = await persistMutation(function () {
        insertRecords('transactions', remainingTx);
        insertRecords('savings_goals', remainingGoals);
        if (current.budget && current.budget.isDemo) {
          insertSingleton('budgets', null);
        }
      });
      return result.ok ? Storage.loadAll() : result;
    },

    /**
     * Clears every user-data table in the local SQLite database.
     */
    async clearAllData() {
      const result = await persistMutation(function () {
        database.run(
          'DELETE FROM transactions WHERE user_id = ?;' +
          'DELETE FROM budgets WHERE user_id = ?;' +
          'DELETE FROM savings_goals WHERE user_id = ?;' +
          'DELETE FROM preferences WHERE user_id = ?;',
          [activeUserId, activeUserId, activeUserId, activeUserId]
        );
      });
      if (result.ok) {
        if (activeUserId) {
          legacyCleanupFailed = !removeLegacyValues();
        }
        if (legacyCleanupFailed) {
          result.warning = 'SQLite data was cleared, but old browser storage could not be removed.';
        }
      }
      return result;
    }
  };

  Storage.ready = initializeStorage();
  BudgetHandler.Utils = Utils;
  BudgetHandler.Storage = Storage;
})(window.BudgetHandler = window.BudgetHandler || {});
