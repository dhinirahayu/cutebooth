/**
 * CuteBooth Per-Email Local Auth & Photo History Storage (localStorage + IndexedDB backing)
 * Accounts and photo histories are strictly isolated by normalized user email.
 */
window.BoothStorage = (() => {
  'use strict';

  const ACTIVE_EMAIL_KEY = 'cute_booth_active_email_v1';
  const ACCOUNT_PREFIX = 'cute_booth_account_';
  const HISTORY_PREFIX = 'cute_booth_history_';
  const DB_NAME = 'CuteBoothDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'sessions';

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
  }

  function deriveNameFromEmail(email) {
    const clean = normalizeEmail(email);
    const local = clean.split('@')[0] || 'Bestie';
    return local.charAt(0).toUpperCase() + local.slice(1);
  }

  function accountKey(email) {
    return `${ACCOUNT_PREFIX}${normalizeEmail(email)}`;
  }

  function historyKey(email) {
    return `${HISTORY_PREFIX}${normalizeEmail(email)}`;
  }

  function getSavedAccount(email) {
    const clean = normalizeEmail(email);
    if (!clean) return null;
    try {
      const raw = localStorage.getItem(accountKey(clean));
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  // --- Auth Helpers ---
  function getUser() {
    try {
      const activeEmail = normalizeEmail(localStorage.getItem(ACTIVE_EMAIL_KEY));
      if (!activeEmail) return null;
      return getSavedAccount(activeEmail);
    } catch (_) {
      return null;
    }
  }

  function loginUser({ name, email, avatarColor }) {
    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      throw new Error('Format email tidak valid.');
    }

    const existing = getSavedAccount(cleanEmail);
    const typedName = String(name || '').trim();
    const resolvedName =
      typedName || (existing && existing.name) || deriveNameFromEmail(cleanEmail);
    const resolvedAvatar =
      avatarColor || (existing && existing.avatarColor) || '#ff85b3';

    const user = {
      name: resolvedName,
      email: cleanEmail,
      avatarColor: resolvedAvatar,
      loggedInAt: new Date().toISOString(),
    };

    localStorage.setItem(accountKey(cleanEmail), JSON.stringify(user));
    localStorage.setItem(ACTIVE_EMAIL_KEY, cleanEmail);
    return user;
  }

  function logoutUser() {
    localStorage.removeItem(ACTIVE_EMAIL_KEY);
  }

  // --- LocalStorage Per-Email History Helpers ---
  function readLocalHistory(email) {
    try {
      const raw = localStorage.getItem(historyKey(email));
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalHistory(email, items) {
    try {
      localStorage.setItem(historyKey(email), JSON.stringify(items));
      return true;
    } catch (_) {
      return false;
    }
  }

  // --- IndexedDB Large-Blob Backing (scoped by userEmail) ---
  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('userEmail', 'userEmail', { unique: false });
          store.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveSession(record) {
    const cleanEmail = normalizeEmail(record.userEmail);
    if (!cleanEmail) return false;

    const scopedRecord = { ...record, userEmail: cleanEmail };

    const existing = readLocalHistory(cleanEmail).filter((x) => x.id !== scopedRecord.id);
    let nextList = [scopedRecord, ...existing];
    while (nextList.length > 0 && !writeLocalHistory(cleanEmail, nextList)) {
      if (nextList[0].gifDataUrl) {
        nextList[0] = { ...nextList[0], gifDataUrl: '' };
      } else {
        nextList = nextList.slice(0, -1);
      }
    }

    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(scopedRecord);
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      });
    } catch (_) {
      // IndexedDB optional; localStorage already saved
    }
    return true;
  }

  async function listSessions(userEmail) {
    const cleanEmail = normalizeEmail(userEmail);
    if (!cleanEmail) return [];

    const localItems = readLocalHistory(cleanEmail);
    let idbItems = [];
    try {
      const db = await openDb();
      idbItems = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const index = tx.objectStore(STORE_NAME).index('userEmail');
        const req = index.getAll(cleanEmail);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      db.close();
    } catch (_) {
      idbItems = [];
    }

    const byId = new Map();
    localItems.forEach((item) => {
      if (normalizeEmail(item.userEmail) === cleanEmail) {
        byId.set(item.id, item);
      }
    });
    idbItems.forEach((item) => {
      if (normalizeEmail(item.userEmail) === cleanEmail) {
        byId.set(item.id, item);
      }
    });

    return Array.from(byId.values()).sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );
  }

  async function deleteSession(id, userEmail) {
    const cleanEmail = normalizeEmail(userEmail);
    if (cleanEmail) {
      const filtered = readLocalHistory(cleanEmail).filter((item) => item.id !== id);
      writeLocalHistory(cleanEmail, filtered);
    }

    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      });
    } catch (_) {
      // Ignore
    }
  }

  return {
    isValidEmail,
    deriveNameFromEmail,
    getSavedAccount,
    getUser,
    loginUser,
    logoutUser,
    saveSession,
    listSessions,
    deleteSession,
  };
})();
