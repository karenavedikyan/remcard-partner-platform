import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { saveAuthLoginPending, clearAuthLoginPending } from "../auth-login-pending.ts";
import {
  clearAllRegistrationDrafts,
  saveRegistrationDraft,
  saveRegistrationInviteContext,
  saveRegistrationWizardState,
} from "./draft.ts";
import {
  createPreAuthAttemptId,
  clearPreAuthConsentSnapshot,
  savePreAuthConsentSnapshot,
} from "./pre-auth-consent.ts";
import {
  resolvePendingLoginRegistrationFromStorage,
  shouldInspectLocalRegistrationOnLogin,
} from "./pending-login-registration.ts";

class MemorySession implements Storage {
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

const QA_REQUIREMENTS = [
  {
    kind: "PERSONAL_DATA" as const,
    legalDocumentId: "qa-privacy",
    version: "2026-11-01",
    documentUrl: "/privacy",
  },
  {
    kind: "TERMS" as const,
    legalDocumentId: "qa-terms",
    version: "2026-11-01",
    documentUrl: "/terms",
  },
  {
    kind: "PUBLIC_OFFER_PRO" as const,
    legalDocumentId: "qa-offer",
    version: "2026-11-01",
    documentUrl: "/legal/public-offer-pro",
  },
];

describe("pending login registration", () => {
  beforeEach(() => {
    const session = new MemorySession();
    const local = new MemorySession();
    (globalThis as { window?: unknown }).window = globalThis;
    (globalThis as { sessionStorage?: Storage }).sessionStorage = session;
    (globalThis as { localStorage?: Storage }).localStorage = local;
    clearAllRegistrationDrafts();
    clearAuthLoginPending();
    clearPreAuthConsentSnapshot("agent");
    clearPreAuthConsentSnapshot("specialist");
    clearPreAuthConsentSnapshot("store");
    clearPreAuthConsentSnapshot("company");
  });

  it("inspects storage for loginKey and registration code-wait, not ordinary login", () => {
    assert.equal(
      shouldInspectLocalRegistrationOnLogin({ loginKey: "AbCdEfGhIjKlMnOpQrStUvWx" }),
      true,
    );
    assert.equal(
      shouldInspectLocalRegistrationOnLogin({
        loginKey: "AbCdEfGhIjKlMnOpQrStUvWx",
        registrationFromUrl: true,
      }),
      false,
    );
    assert.equal(shouldInspectLocalRegistrationOnLogin({}), false);

    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveAuthLoginPending("MAX");
    assert.equal(shouldInspectLocalRegistrationOnLogin({}), true);
  });

  it("continues join finish when draft has name and city", () => {
    saveRegistrationWizardState({ step: "auth", kind: "specialist", updatedAt: Date.now() });
    saveRegistrationDraft("specialist", { displayName: "Иван", city: "Казань" });
    const pending = resolvePendingLoginRegistrationFromStorage();
    assert.equal(pending.mode, "finish");
    if (pending.mode === "finish") {
      assert.equal(pending.kind, "specialist");
      assert.match(pending.returnTo, /phase=finish/);
      assert.match(pending.returnTo, /role=specialist/);
    }
  });

  it("restarts the same /join wizard when draft is incomplete", () => {
    saveRegistrationWizardState({ step: "city", kind: "store", updatedAt: Date.now() });
    saveRegistrationDraft("store", { city: "Сочи" });
    const pending = resolvePendingLoginRegistrationFromStorage();
    assert.equal(pending.mode, "join");
    if (pending.mode === "join") {
      assert.equal(pending.kind, "store");
      assert.equal(pending.returnTo, "/join?role=store");
      assert.doesNotMatch(pending.returnTo, /onboarding/);
      assert.doesNotMatch(pending.returnTo, /phase=finish/);
    }
  });

  it("restarts plain /join when there is no local registration state", () => {
    const pending = resolvePendingLoginRegistrationFromStorage();
    assert.equal(pending.mode, "join");
    if (pending.mode === "join") {
      assert.equal(pending.kind, null);
      assert.equal(pending.returnTo, "/join");
    }
  });

  it("can resolve kind from consent snapshot when wizard missing", () => {
    savePreAuthConsentSnapshot("agent", QA_REQUIREMENTS, createPreAuthAttemptId());
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });
    const pending = resolvePendingLoginRegistrationFromStorage();
    assert.equal(pending.mode, "finish");
    if (pending.mode === "finish") {
      assert.equal(pending.kind, "agent");
    }
  });

  it("new tab: empty sessionStorage still resolves finish from localStorage", () => {
    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });
    savePreAuthConsentSnapshot("agent", QA_REQUIREMENTS, createPreAuthAttemptId());
    sessionStorage.clear();
    const pending = resolvePendingLoginRegistrationFromStorage();
    assert.equal(pending.mode, "finish");
    if (pending.mode === "finish") {
      assert.equal(pending.kind, "agent");
      assert.match(pending.returnTo, /phase=finish/);
    }
  });

  it("new tab finish href keeps stored invite without query", () => {
    saveRegistrationWizardState({ step: "auth", kind: "specialist", updatedAt: Date.now() });
    saveRegistrationDraft("specialist", { displayName: "Иван", city: "Казань" });
    saveRegistrationInviteContext({
      invite: "INVITE-TAB",
      returnTo: "/invite/INVITE-TAB",
    });
    sessionStorage.clear();
    const pending = resolvePendingLoginRegistrationFromStorage();
    assert.equal(pending.mode, "finish");
    if (pending.mode === "finish") {
      assert.match(pending.returnTo, /phase=finish/);
      assert.match(pending.returnTo, /role=specialist/);
      assert.match(pending.returnTo, /invite=INVITE-TAB/);
      assert.match(pending.returnTo, /returnTo=%2Finvite%2FINVITE-TAB/);
    }
  });
});
