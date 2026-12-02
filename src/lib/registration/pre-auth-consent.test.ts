import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { clearPersistedMemoryForTests } from "./browser-persistence.ts";
import { QA_PRE_AUTH_CONSENTS } from "./pre-auth-consent-fixtures.ts";
import {
  bindPreAuthSnapshotToVerifiedUser,
  clearAllPreAuthConsentAcks,
  clearPreAuthConsentSnapshot,
  clearPreAuthSnapshotForDifferentUser,
  createPreAuthAttemptId,
  isPreAuthMessengerGateReady,
  loadPreAuthConsentAck,
  loadPreAuthConsentSnapshot,
  preAuthDocumentHref,
  savePreAuthConsentSnapshot,
  PRE_AUTH_CONSENT_TTL_MS,
} from "./pre-auth-consent.ts";
import {
  clearAllRegistrationDrafts,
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

describe("registration pre-auth consent snapshot", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: globalThis,
    });
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      value: new MemoryStorage(),
    });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: new MemoryStorage(),
    });
    clearPersistedMemoryForTests();
    clearAllPreAuthConsentAcks();
  });

  it("rejects legacy boolean acknowledgement", () => {
    sessionStorage.setItem("remcard.registration.preAuthConsent.v1:agent", "1");
    assert.equal(loadPreAuthConsentAck("agent"), false);
    assert.equal(sessionStorage.getItem("remcard.registration.preAuthConsent.v1:agent"), null);
    assert.equal(localStorage.getItem("remcard.registration.preAuthConsent.v1:agent"), null);
  });

  it("persists versioned snapshot in localStorage", () => {
    const attempt = createPreAuthAttemptId();
    assert.equal(
      savePreAuthConsentSnapshot("agent", QA_PRE_AUTH_CONSENTS.requirements, attempt),
      true,
    );
    assert.ok(localStorage.getItem("remcard.registration.preAuthConsent.snapshot.v2:agent"));
    assert.equal(isPreAuthMessengerGateReady("agent", QA_PRE_AUTH_CONSENTS), true);
    assert.equal(isPreAuthMessengerGateReady("specialist", QA_PRE_AUTH_CONSENTS), false);
    clearPreAuthConsentSnapshot("agent");
    assert.equal(loadPreAuthConsentSnapshot("agent"), null);
  });

  it("survives a new tab for consent gate without re-asking", () => {
    const attempt = createPreAuthAttemptId();
    savePreAuthConsentSnapshot("agent", QA_PRE_AUTH_CONSENTS.requirements, attempt);
    sessionStorage.clear();
    assert.equal(isPreAuthMessengerGateReady("agent", QA_PRE_AUTH_CONSENTS), true);
  });

  it("uses requirement document URLs when present", () => {
    const req = QA_PRE_AUTH_CONSENTS.requirements[0];
    assert.equal(preAuthDocumentHref("https://remcard.ru", "PERSONAL_DATA", req), "https://remcard.ru/privacy");
  });

  it("rejects malformed snapshot JSON without authorizing messenger gate", () => {
    const key = "remcard.registration.preAuthConsent.snapshot.v2:agent";
    sessionStorage.setItem(
      key,
      JSON.stringify({
        contractVersion: "2026-11-13.pre-auth-consent.v1",
        registrationKind: "agent",
        acceptedAt: Date.now(),
        expiresAt: Date.now() + 60_000,
        attemptId: "bad",
        requirements: [
          { kind: "PERSONAL_DATA", legalDocumentId: "x", version: "1", documentUrl: "/privacy" },
          null,
          { kind: "PUBLIC_OFFER_PRO", legalDocumentId: "z", version: "1", documentUrl: "/offer" },
        ],
      }),
    );
    assert.equal(loadPreAuthConsentSnapshot("agent"), null);
    assert.equal(isPreAuthMessengerGateReady("agent", QA_PRE_AUTH_CONSENTS), false);
    assert.equal(sessionStorage.getItem(key), null);
    assert.equal(localStorage.getItem(key), null);
  });

  it("rejects duplicate requirement kinds and unknown registration kind", () => {
    const attempt = createPreAuthAttemptId();
    sessionStorage.setItem(
      "remcard.registration.preAuthConsent.snapshot.v2:employee",
      JSON.stringify({
        contractVersion: "2026-11-13.pre-auth-consent.v1",
        registrationKind: "employee",
        acceptedAt: Date.now(),
        expiresAt: Date.now() + 60_000,
        attemptId: attempt,
        requirements: QA_PRE_AUTH_CONSENTS.requirements,
      }),
    );
    assert.equal(loadPreAuthConsentSnapshot("employee"), null);

    sessionStorage.setItem(
      "remcard.registration.preAuthConsent.snapshot.v2:agent",
      JSON.stringify({
        contractVersion: "2026-11-13.pre-auth-consent.v1",
        registrationKind: "agent",
        acceptedAt: Date.now(),
        expiresAt: Date.now() + 60_000,
        attemptId: attempt,
        requirements: [
          QA_PRE_AUTH_CONSENTS.requirements[0],
          QA_PRE_AUTH_CONSENTS.requirements[0],
          QA_PRE_AUTH_CONSENTS.requirements[2],
        ],
      }),
    );
    assert.equal(loadPreAuthConsentSnapshot("agent"), null);
  });

  it("rejects snapshot whose lifetime exceeds advertised TTL", () => {
    const now = Date.now();
    const attempt = createPreAuthAttemptId();
    sessionStorage.setItem(
      "remcard.registration.preAuthConsent.snapshot.v2:agent",
      JSON.stringify({
        contractVersion: "2026-11-13.pre-auth-consent.v1",
        registrationKind: "agent",
        acceptedAt: now,
        expiresAt: now + PRE_AUTH_CONSENT_TTL_MS + 5 * 60_000,
        attemptId: attempt,
        requirements: QA_PRE_AUTH_CONSENTS.requirements,
      }),
    );
    assert.equal(loadPreAuthConsentSnapshot("agent"), null);
  });

  it("rejects stale acceptedAt even when expiresAt is forged forward", () => {
    const now = Date.now();
    const attempt = createPreAuthAttemptId();
    sessionStorage.setItem(
      "remcard.registration.preAuthConsent.snapshot.v2:company",
      JSON.stringify({
        contractVersion: "2026-11-13.pre-auth-consent.v1",
        registrationKind: "company",
        acceptedAt: now - PRE_AUTH_CONSENT_TTL_MS - 5 * 60_000,
        expiresAt: now + PRE_AUTH_CONSENT_TTL_MS,
        attemptId: attempt,
        requirements: QA_PRE_AUTH_CONSENTS.requirements,
      }),
    );
    assert.equal(loadPreAuthConsentSnapshot("company"), null);
  });

  it("clears snapshot for a different resumed user", () => {
    const attempt = createPreAuthAttemptId();
    savePreAuthConsentSnapshot("company", QA_PRE_AUTH_CONSENTS.requirements, attempt);
    bindPreAuthSnapshotToVerifiedUser("company", "user-a");
    clearPreAuthSnapshotForDifferentUser("company", "user-b");
    assert.equal(loadPreAuthConsentSnapshot("company"), null);
  });

  it("clears localStorage after registration draft wipe (finish)", () => {
    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });
    savePreAuthConsentSnapshot("agent", QA_PRE_AUTH_CONSENTS.requirements, createPreAuthAttemptId());
    sessionStorage.clear();
    assert.equal(resolvePendingLoginRegistrationFromStorage().mode, "finish");
    assert.equal(isPreAuthMessengerGateReady("agent", QA_PRE_AUTH_CONSENTS), true);
    clearAllRegistrationDrafts();
    assert.equal(localStorage.getItem("remcard.registration.draft.v1:agent"), null);
    assert.equal(localStorage.getItem("remcard.registration.wizard.v1"), null);
    assert.equal(localStorage.getItem("remcard.registration.preAuthConsent.snapshot.v2:agent"), null);
    assert.equal(loadPreAuthConsentSnapshot("agent"), null);
  });
});
