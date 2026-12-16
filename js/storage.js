/**
 * Local Auth (localStorage) + Persistent Gallery History (IndexedDB with localStorage fallback)
 */
window.BoothStorage = (() => {
  'use strict';

  const USER_KEY = 'dini_booth_user_v1';
  const FALLBACK_HISTORY_KEY = 'dini_booth_history_fallback_v1';
  const DB_NAME = 'DiniPhotoboothDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'sessions';

  // --- Auth Helpers ---
  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function loginUser({ name, email, avatarColor }) {
    const cleanName = (name || '').trim() || 'Bestie';
    const cleanEmail = (email || '').trim().toLowerCase() || 'guest@photobooth.local';
    const user = {
      name: cleanName,
      email: cleanEmail,
      avatarColor: avatarColor || '#ff85b3',
      loggedInAt: new Date().toISOString(),
    };
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return user;
  }

  function logoutUser() {
    localStorage.removeItem(USER_KEY);
  }

  // --- IndexedDB History Store ---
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
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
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
      // Fallback to localStorage (trimmed to latest 5 entries)
      try {
        const list = JSON.parse(localStorage.getItem(FALLBACK_HISTORY_KEY) || '[]');
        const next = [record, ...list.filter((item) => item.id !== record.id)].slice(0, 5);
        localStorage.setItem(FALLBACK_HISTORY_KEY, JSON.stringify(next));
      } catch (__) {
        // Quota exceeded; ignore silently
      }
      return false;
    }
  }

  async function listSessions(userEmail) {
    try {
      const db = await openDb();
      const items = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const index = store.index('userEmail');
        const req = index.getAll(userEmail);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (_) {
      try {
        const list = JSON.parse(localStorage.getItem(FALLBACK_HISTORY_KEY) || '[]');
        return list.filter((item) => item.userEmail === userEmail);
      } catch (__) {
        return [];
      }
    }
  }

  async function deleteSession(id) {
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
      try {
        const list = JSON.parse(localStorage.getItem(FALLBACK_HISTORY_KEY) || '[]');
        localStorage.setItem(
          FALLBACK_HISTORY_KEY,
          JSON.stringify(list.filter((item) => item.id !== id))
        );
      } catch (__) {
        // Ignore
      }
    }
  }

  return {
    getUser,
    loginUser,
    logoutUser,
    saveSession,
    listSessions,
    deleteSession,
  };
})();

