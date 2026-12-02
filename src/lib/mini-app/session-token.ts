/**
 * Cookie-independent mini-app session token for cross-site iframes (e.g. MAX in Yandex Browser).
 * In-memory + sessionStorage only — never put in URL or logs.
 */

export const MINI_APP_SESSION_TOKEN_HEADER = "x-remcard-mini-app-token";
export const MINI_APP_SESSION_TOKEN_STORAGE_KEY = "remcard.mini-app.sessionToken.v1";

type StoredSessionToken = {
  token: string;
  expiresAt: string;
};

let memoryToken: StoredSessionToken | null = null;

function sessionStorageSafe(): Storage | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    void sessionStorage.length;
    return sessionStorage;
  } catch {
    return null;
  }
}

function parseStored(raw: string | null): StoredSessionToken | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSessionToken>;
    if (
      typeof parsed.token === "string" &&
      parsed.token.trim() &&
      typeof parsed.expiresAt === "string" &&
      parsed.expiresAt.trim()
    ) {
      return { token: parsed.token.trim(), expiresAt: parsed.expiresAt.trim() };
    }
  } catch {
    /* ignore */
  }
  return null;
}

function isExpired(expiresAt: string, nowMs = Date.now()): boolean {
  const ms = Date.parse(expiresAt);
  if (!Number.isFinite(ms)) return true;
  return ms <= nowMs;
}

function readFromStorage(): StoredSessionToken | null {
  const storage = sessionStorageSafe();
  if (!storage) return null;
  return parseStored(storage.getItem(MINI_APP_SESSION_TOKEN_STORAGE_KEY));
}

function writeToStorage(value: StoredSessionToken | null): void {
  const storage = sessionStorageSafe();
  if (!storage) return;
  try {
    if (!value) {
      storage.removeItem(MINI_APP_SESSION_TOKEN_STORAGE_KEY);
      return;
    }
    storage.setItem(MINI_APP_SESSION_TOKEN_STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* private mode / quota */
  }
}

/** Persist after successful POST /session or /auth/verify-code. */
export function setMiniAppSessionToken(token: string, expiresAt: string): void {
  const trimmed = token.trim();
  const exp = expiresAt.trim();
  if (!trimmed || !exp || isExpired(exp)) {
    clearMiniAppSessionToken();
    return;
  }
  memoryToken = { token: trimmed, expiresAt: exp };
  writeToStorage(memoryToken);
}

/** Valid (non-expired) token for the request header, or null. */
export function getMiniAppSessionToken(nowMs = Date.now()): string | null {
  const candidate = memoryToken ?? readFromStorage();
  if (!candidate) return null;
  if (isExpired(candidate.expiresAt, nowMs)) {
    clearMiniAppSessionToken();
    return null;
  }
  if (!memoryToken) {
    memoryToken = candidate;
  }
  return candidate.token;
}

export function clearMiniAppSessionToken(): void {
  memoryToken = null;
  writeToStorage(null);
}

/** Capture sessionToken fields from auth JSON without logging the value. */
export function rememberMiniAppSessionTokenFromBody(body: Record<string, unknown> | null | undefined): void {
  if (!body) return;
  const token = body.sessionToken;
  const expiresAt = body.sessionTokenExpiresAt;
  if (typeof token === "string" && typeof expiresAt === "string") {
    setMiniAppSessionToken(token, expiresAt);
  }
}
