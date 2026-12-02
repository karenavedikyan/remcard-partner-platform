import type { AuthLoginProvider } from "@/lib/auth-flow";

/** How long the «waiting for code» step is restored after leaving for the messenger. */
export const AUTH_LOGIN_PENDING_TTL_MS = 15 * 60 * 1000;

export const AUTH_LOGIN_PENDING_STORAGE_KEY = "remcard.auth.loginPending.v1";

export type AuthLoginPending = {
  provider: AuthLoginProvider;
  savedAt: number;
  expiresAt: number;
};

function isProvider(value: unknown): value is AuthLoginProvider {
  return value === "MAX" || value === "TELEGRAM";
}

function storageSafe(kind: "session" | "local"): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    const storage = kind === "session" ? window.sessionStorage : window.localStorage;
    const probe = `${AUTH_LOGIN_PENDING_STORAGE_KEY}.probe`;
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

function parsePending(raw: string | null, now = Date.now()): AuthLoginPending | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const row = parsed as Record<string, unknown>;
    if (!isProvider(row.provider)) return null;
    const savedAt = row.savedAt;
    const expiresAt = row.expiresAt;
    if (typeof savedAt !== "number" || !Number.isFinite(savedAt)) return null;
    if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt)) return null;
    if (expiresAt <= savedAt) return null;
    if (expiresAt - savedAt > AUTH_LOGIN_PENDING_TTL_MS + 60_000) return null;
    if (now >= expiresAt) return null;
    if (now - savedAt > AUTH_LOGIN_PENDING_TTL_MS + 60_000) return null;
    return { provider: row.provider, savedAt, expiresAt };
  } catch {
    return null;
  }
}

function readFrom(kind: "session" | "local", now = Date.now()): AuthLoginPending | null {
  const storage = storageSafe(kind);
  if (!storage) return null;
  const pending = parsePending(storage.getItem(AUTH_LOGIN_PENDING_STORAGE_KEY), now);
  if (!pending) {
    try {
      storage.removeItem(AUTH_LOGIN_PENDING_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return pending;
}

/** Persist «waiting for messenger code» so the code step survives a return to /login. */
export function saveAuthLoginPending(
  provider: AuthLoginProvider,
  now = Date.now(),
): AuthLoginPending {
  const pending: AuthLoginPending = {
    provider,
    savedAt: now,
    expiresAt: now + AUTH_LOGIN_PENDING_TTL_MS,
  };
  const serialized = JSON.stringify(pending);
  for (const kind of ["session", "local"] as const) {
    const storage = storageSafe(kind);
    if (!storage) continue;
    try {
      storage.setItem(AUTH_LOGIN_PENDING_STORAGE_KEY, serialized);
    } catch {
      // ignore quota / private mode
    }
  }
  return pending;
}

export function loadAuthLoginPending(now = Date.now()): AuthLoginPending | null {
  return readFrom("session", now) ?? readFrom("local", now);
}

export function clearAuthLoginPending(): void {
  for (const kind of ["session", "local"] as const) {
    const storage = storageSafe(kind);
    if (!storage) continue;
    try {
      storage.removeItem(AUTH_LOGIN_PENDING_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}
