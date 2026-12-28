import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  actionIdsFromFlags,
  flagsFromActionIds,
  normalizePermissionFlags,
  toggleActionInSet,
} from "./prof-i-permissions.ts";

describe("prof-i-permissions (client)", () => {
  it("uses contract version 2026-12-23.1", async () => {
    const { PROF_I_PERMISSIONS_CONTRACT_VERSION } = await import("./prof-i-permissions.ts");
    assert.equal(PROF_I_PERMISSIONS_CONTRACT_VERSION, "2026-12-23.1");
  });

  it("maps five new action ids to flags", () => {
    const flags = flagsFromActionIds([
      "requests",
      "orders",
      "quotes",
      "projects",
      "projectsAll",
    ]);
    assert.equal(flags.canManageRequests, true);
    assert.equal(flags.canManageOrders, true);
    assert.equal(flags.canViewQuotes, true);
    assert.equal(flags.canCreateProjects, true);
    assert.equal(flags.canViewAllProjects, true);
  });

  it("enables ledger when cash is toggled on", () => {
    const flags = flagsFromActionIds(toggleActionInSet([], "cash", true));
    assert.equal(flags.canPayBonusCash, true);
    assert.equal(flags.canViewWallet, true);
  });

  it("clears payout flags when ledger is toggled off", () => {
    const ids = toggleActionInSet(["ledger", "cash", "transfer"], "ledger", false);
    const flags = flagsFromActionIds(ids);
    assert.equal(flags.canPayBonusCash, false);
    assert.equal(flags.canPayBonusTransfer, false);
    assert.equal(flags.canViewWallet, false);
  });

  it("enables quotes when orders is toggled on and clears orders when quotes is toggled off", () => {
    const on = flagsFromActionIds(toggleActionInSet([], "orders", true));
    assert.equal(on.canManageOrders, true);
    assert.equal(on.canViewQuotes, true);
    const off = flagsFromActionIds(toggleActionInSet(["orders", "quotes"], "quotes", false));
    assert.equal(off.canManageOrders, false);
    assert.equal(off.canViewQuotes, false);
  });

  it("round-trips action ids", () => {
    const ids = ["clients", "scan", "sale", "own"] as const;
    const back = actionIdsFromFlags(flagsFromActionIds([...ids]));
    assert.deepEqual(back, ids);
  });

  it("round-trips canChangeAppealBranch via appeal-branch action", () => {
    const flags = flagsFromActionIds(["appeal-branch"]);
    assert.equal(flags.canChangeAppealBranch, true);
    assert.deepEqual(actionIdsFromFlags(flags), ["appeal-branch"]);
    assert.equal(normalizePermissionFlags({ canChangeAppealBranch: true }).canChangeAppealBranch, true);
    assert.equal(normalizePermissionFlags({}).canChangeAppealBranch, false);
  });
});
