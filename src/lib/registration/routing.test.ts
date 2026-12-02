import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { clearPersistedMemoryForTests } from "./browser-persistence.ts";
import {
  clearAllRegistrationDrafts,
  saveRegistrationInviteContext,
} from "./draft.ts";
import {
  buildEmployeeLegacyJoinHref,
  buildEmployeeLoginHref,
  buildJoinFinishHref,
  resolveAgentRegistrationCompleteHref,
} from "./routing.ts";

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

describe("registration routing", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = globalThis;
    (globalThis as { sessionStorage?: Storage }).sessionStorage = new MemoryStorage();
    (globalThis as { localStorage?: Storage }).localStorage = new MemoryStorage();
    clearPersistedMemoryForTests();
    clearAllRegistrationDrafts();
  });

  it("preserves employee invite context in legacy join", () => {
    assert.match(
      buildEmployeeLegacyJoinHref({ invite: "INVITE-QA", returnTo: "/invite/INVITE-QA" }),
      /invite=INVITE-QA/,
    );
    assert.match(
      buildEmployeeLegacyJoinHref({ invite: "INVITE-QA", returnTo: "/invite/INVITE-QA" }),
      /returnTo=%2Finvite%2FINVITE-QA/,
    );
  });

  it("routes employee login to invite when present", () => {
    assert.match(buildEmployeeLoginHref({ invite: "INVITE-QA" }), /invite%2FINVITE-QA/);
  });

  it("prefers invite continuation after agent registration", () => {
    assert.equal(
      resolveAgentRegistrationCompleteHref({ invite: "INVITE-QA", returnTo: "/partners" }),
      "/invite/INVITE-QA",
    );
  });

  it("uses stored invite when finish has no query", () => {
    saveRegistrationInviteContext({ invite: "STORED-1", returnTo: "/invite/STORED-1" });
    assert.equal(resolveAgentRegistrationCompleteHref({}), "/invite/STORED-1");
  });

  it("without invite goes to partners", () => {
    assert.equal(resolveAgentRegistrationCompleteHref({}), "/partners");
  });

  it("includes registration kind on finish href when provided", () => {
    assert.match(buildJoinFinishHref({ kind: "specialist" }), /phase=finish/);
    assert.match(buildJoinFinishHref({ kind: "specialist" }), /role=specialist/);
  });
});
