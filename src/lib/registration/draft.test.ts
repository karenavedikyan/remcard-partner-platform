import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { clearPersistedMemoryForTests } from "./browser-persistence.ts";
import {
  clearAllRegistrationDrafts,
  loadRegistrationDraft,
  loadRegistrationWizardState,
  mergeRegistrationDraftFields,
  REGISTRATION_DRAFT_TTL_MS,
  saveRegistrationDraft,
  saveRegistrationWizardState,
} from "./draft.ts";
import { resolvePendingLoginRegistrationFromStorage } from "./pending-login-registration.ts";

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

describe("registration draft", () => {
  beforeEach(() => {
    const session = new MemoryStorage();
    const local = new MemoryStorage();
    (globalThis as { window?: unknown }).window = globalThis;
    (globalThis as { sessionStorage?: Storage }).sessionStorage = session;
    (globalThis as { localStorage?: Storage }).localStorage = local;
    clearPersistedMemoryForTests();
    clearAllRegistrationDrafts();
  });

  it("exposes TTL", () => {
    assert.ok(REGISTRATION_DRAFT_TTL_MS > 0);
  });

  it("round-trips in localStorage", () => {
    mergeRegistrationDraftFields("agent", { displayName: "Алекс", city: "Москва" });
    const loaded = loadRegistrationDraft("agent");
    assert.equal(loaded?.fields.displayName, "Алекс");
    assert.equal(loaded?.fields.city, "Москва");
    assert.ok(localStorage.getItem("remcard.registration.draft.v1:agent"));
    clearAllRegistrationDrafts();
    assert.equal(loadRegistrationDraft("agent"), null);
  });

  it("persists working directions with the draft", () => {
    mergeRegistrationDraftFields("company", {
      displayName: "Анна",
      city: "Краснодар",
      productCategoryIds: ["doors"],
      serviceSpecializationIds: ["install"],
    });
    const loaded = loadRegistrationDraft("company");
    assert.deepEqual(loaded?.fields.productCategoryIds, ["doors"]);
    assert.deepEqual(loaded?.fields.serviceSpecializationIds, ["install"]);
  });

  it("does not apply draft to a different bound owner", () => {
    saveRegistrationDraft("agent", { displayName: "A" }, "user-1");
    assert.equal(loadRegistrationDraft("agent", "user-2"), null);
    assert.equal(loadRegistrationDraft("agent", "user-1")?.fields.displayName, "A");
  });

  it("survives a new tab: empty sessionStorage, populated localStorage", () => {
    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });
    sessionStorage.clear();
    assert.equal(sessionStorage.getItem("remcard.registration.draft.v1:agent"), null);
    assert.ok(localStorage.getItem("remcard.registration.draft.v1:agent"));
    assert.equal(loadRegistrationDraft("agent")?.fields.city, "Москва");
    assert.equal(loadRegistrationWizardState()?.step, "auth");
    const pending = resolvePendingLoginRegistrationFromStorage();
    assert.equal(pending.mode, "finish");
  });

  it("migrates a session-only draft into localStorage on read", () => {
    const raw = JSON.stringify({
      kind: "store",
      fields: { displayName: "Магазин", city: "Сочи" },
      updatedAt: Date.now(),
    });
    sessionStorage.setItem("remcard.registration.draft.v1:store", raw);
    assert.equal(localStorage.getItem("remcard.registration.draft.v1:store"), null);
    assert.equal(loadRegistrationDraft("store")?.fields.displayName, "Магазин");
    assert.ok(localStorage.getItem("remcard.registration.draft.v1:store"));
    assert.equal(sessionStorage.getItem("remcard.registration.draft.v1:store"), null);
  });
});
