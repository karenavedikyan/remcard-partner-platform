/**
 * Cross-tab registration persistence: prefer localStorage so a bot «Войти в кабинет»
 * deep link in a new tab still sees drafts/consent snapshots. Fall back to
 * sessionStorage (and migrate), then in-memory.
 */

type StorageBackend = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const memoryStore = new Map<string, string>();

function probeStorage(storage: Storage): boolean {
  try {
    const probe = "__remcard_reg_persist_probe__";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function getLocalStorageBackend(): StorageBackend | null {
  if (typeof window === "undefined") return null;
  try {
    if (!probeStorage(window.localStorage)) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getSessionStorageBackend(): StorageBackend | null {
  if (typeof window === "undefined") return null;
  try {
    if (!probeStorage(window.sessionStorage)) return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** True when neither local nor session storage is usable. */
export function registrationBrowserStorageDegraded(): boolean {
  return (
    typeof window !== "undefined" &&
    getLocalStorageBackend() == null &&
    getSessionStorageBackend() == null
  );
}

/**
 * Read localStorage first, then sessionStorage (migrating into local when possible),
 * then memory.
 */
export function readPersisted(key: string): string | null {
  const local = getLocalStorageBackend();
  if (local) {
    try {
      const fromLocal = local.getItem(key);
      if (fromLocal != null) return fromLocal;
    } catch {
      // fall through
    }
  }

  const session = getSessionStorageBackend();
  if (session) {
    try {
      const fromSession = session.getItem(key);
      if (fromSession != null) {
        if (local) {
          try {
            local.setItem(key, fromSession);
            session.removeItem(key);
          } catch {
            // keep reading from session if migration fails
          }
        }
        return fromSession;
      }
    } catch {
      // fall through
    }
  }

  return memoryStore.get(key) ?? null;
}

/**
 * Prefer localStorage; else sessionStorage; else memory.
 * Clears the sibling browser store so stale copies do not diverge.
 * Returns true only when local or session accepted the write (not memory-only).
 */
export function writePersisted(key: string, value: string): boolean {
  const local = getLocalStorageBackend();
  if (local) {
    try {
      local.setItem(key, value);
      const session = getSessionStorageBackend();
      if (session) {
        try {
          session.removeItem(key);
        } catch {
          // ignore
        }
      }
      memoryStore.delete(key);
      return true;
    } catch {
      // fall through to session
    }
  }

  const session = getSessionStorageBackend();
  if (session) {
    try {
      session.setItem(key, value);
      memoryStore.delete(key);
      return true;
    } catch {
      // fall through to memory
    }
  }

  memoryStore.set(key, value);
  return false;
}

/** Remove from localStorage, sessionStorage, and memory. */
export function removePersisted(key: string): void {
  const local = getLocalStorageBackend();
  if (local) {
    try {
      local.removeItem(key);
    } catch {
      // ignore
    }
  }
  const session = getSessionStorageBackend();
  if (session) {
    try {
      session.removeItem(key);
    } catch {
      // ignore
    }
  }
  memoryStore.delete(key);
}

/** Test helper: drop in-memory fallback entries. */
export function clearPersistedMemoryForTests(): void {
  memoryStore.clear();
}
