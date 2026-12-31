// Persistent key/value store. Web keeps using localStorage. The PC edition writes
// the same keys as files in a per-user folder (Steam Auto-Cloud friendly).
export const isPC = !!(typeof window !== 'undefined' && window.remnantDesktop && window.remnantDesktop.pc);

export function storeGet(key) {
  try {
    if (isPC) {
      const v = window.remnantDesktop.storeGet(key);
      return v == null ? null : String(v);
    }
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

export function storeSet(key, value) {
  try {
    const v = String(value);
    if (isPC) {
      window.remnantDesktop.storeSet(key, v);
      return true;
    }
    localStorage.setItem(key, v);
    return true;
  } catch (e) {
    return false;
  }
}

export function storeRemove(key) {
  try {
    if (isPC) {
      window.remnantDesktop.storeRemove(key);
      return true;
    }
    localStorage.removeItem(key);
    return true;
  } catch (e) {
    return false;
  }
}
