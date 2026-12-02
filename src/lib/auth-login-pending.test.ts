import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  AUTH_LOGIN_PENDING_STORAGE_KEY,
  AUTH_LOGIN_PENDING_TTL_MS,
  clearAuthLoginPending,
  loadAuthLoginPending,
  saveAuthLoginPending,
} from "./auth-login-pending";

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

describe("auth-login-pending", () => {
  beforeEach(() => {
    const session = new MemoryStorage();
    const local = new MemoryStorage();
    (globalThis as { window?: unknown }).window = globalThis;
    (globalThis as { sessionStorage?: Storage }).sessionStorage = session as unknown as Storage;
    (globalThis as { localStorage?: Storage }).localStorage = local as unknown as Storage;
  });

  afterEach(() => {
    clearAuthLoginPending();
  });

  it("exposes 15-minute TTL", () => {
    assert.equal(AUTH_LOGIN_PENDING_TTL_MS, 15 * 60 * 1000);
  });

  it("round-trips provider pending state", () => {
    const now = 1_700_000_000_000;
    saveAuthLoginPending("TELEGRAM", now);
    const loaded = loadAuthLoginPending(now + 60_000);
    assert.deepEqual(loaded, {
      provider: "TELEGRAM",
      savedAt: now,
      expiresAt: now + AUTH_LOGIN_PENDING_TTL_MS,
    });
  });

  it("expires after TTL", () => {
    const now = 1_700_000_000_000;
    saveAuthLoginPending("MAX", now);
    assert.equal(loadAuthLoginPending(now + AUTH_LOGIN_PENDING_TTL_MS + 1), null);
    assert.equal(sessionStorage.getItem(AUTH_LOGIN_PENDING_STORAGE_KEY), null);
  });

  it("rejects forged lifetime beyond TTL", () => {
    const now = 1_700_000_000_000;
    sessionStorage.setItem(
      AUTH_LOGIN_PENDING_STORAGE_KEY,
      JSON.stringify({
        provider: "MAX",
        savedAt: now,
        expiresAt: now + AUTH_LOGIN_PENDING_TTL_MS + 5 * 60_000,
      }),
    );
    assert.equal(loadAuthLoginPending(now + 1_000), null);
  });

  it("clears both storages", () => {
    saveAuthLoginPending("MAX");
    assert.ok(sessionStorage.getItem(AUTH_LOGIN_PENDING_STORAGE_KEY));
    assert.ok(localStorage.getItem(AUTH_LOGIN_PENDING_STORAGE_KEY));
    clearAuthLoginPending();
    assert.equal(sessionStorage.getItem(AUTH_LOGIN_PENDING_STORAGE_KEY), null);
    assert.equal(localStorage.getItem(AUTH_LOGIN_PENDING_STORAGE_KEY), null);
  });
});
