// @vitest-environment node
import { describe, expect, it } from "vitest";
import { personKeyFromAssignee } from "@/lib/repair-projects/wizard-assignment-logic";
import {
  restoreWizardStateFromSnapshot,
  wizardSnapshotFromState,
} from "@/lib/repair-projects/wizard-draft-serialize";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import { linkMembersFromWorkerLinksForRestore } from "@/lib/repair-projects/wizard-worker-link-logic";

describe("restoreWizardStateFromSnapshot linkMembers", () => {
  it("merges server workerLinks when snapshot only has first master", () => {
    const masterA = { kind: "link" as const, displayName: "Сергей" };
    const masterB = { kind: "link" as const, displayName: "Борис" };
    const keyA = personKeyFromAssignee(masterA);
    const keyB = personKeyFromAssignee(masterB);
    const snapshot = {
      step: 3 as const,
      answers: {
        obj: { objectType: "apartment-new", area: 60, stage: "bare", segment: "comfort", scope: "full" },
        workAssignees: {
          w1: masterA,
          w2: masterB,
        },
        linkMembers: {
          [keyA]: {
            memberId: "mem-a",
            workerUrl: "/api/public/repair-projects/worker/tok-a",
          },
        },
      },
    };
    const workerLinks = [
      {
        memberId: "mem-a",
        name: "Сергей",
        workerUrl: "/api/public/repair-projects/worker/tok-a-server",
      },
      {
        memberId: "mem-b",
        name: "Борис",
        workerUrl: "/api/public/repair-projects/worker/tok-b",
      },
    ];
    const restored = restoreWizardStateFromSnapshot(snapshot, "dr-two", { workerLinks });
    expect(restored.linkMembers[keyA]).toEqual({
      memberId: "mem-a",
      workerUrl: "/api/public/repair-projects/worker/tok-a-server",
    });
    expect(restored.linkMembers[keyB]).toEqual({
      memberId: "mem-b",
      workerUrl: "/api/public/repair-projects/worker/tok-b",
    });
    expect(
      linkMembersFromWorkerLinksForRestore(
        restored.workAssignees,
        { [keyA]: { memberId: "mem-a", workerUrl: "/api/public/repair-projects/worker/stale" } },
        workerLinks,
      )[keyB],
    ).toBeDefined();
  });

  it("drops snapshot linkMembers absent from workerLinks", () => {
    const ghost = { kind: "link" as const, displayName: "Сергей" };
    const key = personKeyFromAssignee(ghost);
    const snapshot = {
      step: 3 as const,
      answers: {
        obj: { objectType: "apartment-new", area: 60, stage: "bare", segment: "comfort", scope: "full" },
        workAssignees: { w1: ghost },
        linkMembers: {
          [key]: { memberId: "gone", workerUrl: "/api/public/repair-projects/worker/gone" },
        },
      },
    };
    const restored = restoreWizardStateFromSnapshot(snapshot, "dr-1", { workerLinks: [] });
    expect(restored.linkMembers).toEqual({});
  });

  it("filters garbage workAssignees, assigneeSees and linkMembers from snapshot", () => {
    const state = freshWizardState();
    const valid = { kind: "link" as const, displayName: "Сергей" };
    const key = personKeyFromAssignee(valid);
    const snap = wizardSnapshotFromState({
      ...state,
      workAssignees: { w1: valid, bad: { kind: "x" } as never },
      assigneeSees: {
        [key]: { customer: true, amount: false },
        bad: { customer: true, amount: "no" } as never,
      },
      linkMembers: {
        [key]: { memberId: "m1", workerUrl: "/api/public/repair-projects/worker/t1" },
        orphan: { memberId: "x", workerUrl: "not-a-url" } as never,
      },
    });
    const raw = snap.answers as Record<string, unknown>;
    raw.workAssignees = {
      ...(raw.workAssignees as object),
      bad: { kind: "x" },
    };
    raw.linkMembers = {
      ...(raw.linkMembers as object),
      orphan: { memberId: "only-id" },
    };
    const restored = restoreWizardStateFromSnapshot(snap, "dr-parse");
    expect(restored.workAssignees).toEqual({ w1: valid });
    expect(restored.assigneeSees).toEqual({ [key]: { customer: true, amount: false } });
    expect(restored.linkMembers).toEqual({
      [key]: { memberId: "m1", workerUrl: "/api/public/repair-projects/worker/t1" },
    });
  });
});