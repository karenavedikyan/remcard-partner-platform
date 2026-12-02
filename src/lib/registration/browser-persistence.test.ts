import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  clearPersistedMemoryForTests,
  readPersisted,
  removePersisted,
  writePersisted,
} from "./browser-persistence.ts";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key() {
    return null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
}

describe("registration browser persistence", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = globalThis;
    (globalThis as { sessionStorage?: Storage }).sessionStorage = new MemoryStorage();
    (globalThis as { localStorage?: Storage }).localStorage = new MemoryStorage();
    clearPersistedMemoryForTests();
  });

  it("prefers localStorage and clears session sibling on write", () => {
    sessionStorage.setItem("k", "old-session");
    writePersisted("k", "from-local");
    assert.equal(localStorage.getItem("k"), "from-local");
    assert.equal(sessionStorage.getItem("k"), null);
    assert.equal(readPersisted("k"), "from-local");
  });

  it("reads session and migrates into local", () => {
    sessionStorage.setItem("migrate", "session-value");
    assert.equal(readPersisted("migrate"), "session-value");
    assert.equal(localStorage.getItem("migrate"), "session-value");
    assert.equal(sessionStorage.getItem("migrate"), null);
  });

  it("removePersisted clears both stores", () => {
    writePersisted("gone", "1");
    sessionStorage.setItem("gone", "stale");
    removePersisted("gone");
    assert.equal(localStorage.getItem("gone"), null);
    assert.equal(sessionStorage.getItem("gone"), null);
    assert.equal(readPersisted("gone"), null);
  });

  it("memory-only write returns false (not durable)", () => {
    (globalThis as { localStorage?: Storage }).localStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
      clear: () => undefined,
      key: () => null,
      length: 0,
    };
    (globalThis as { sessionStorage?: Storage }).sessionStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
      clear: () => undefined,
      key: () => null,
      length: 0,
    };
    assert.equal(writePersisted("mem-only", "v"), false);
    assert.equal(readPersisted("mem-only"), "v");
  });
});
