// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  restoreWizardStateFromSnapshot,
  wizardSnapshotFromState,
} from "@/lib/repair-projects/wizard-draft-serialize";
import { personKeyFromAssignee } from "@/lib/repair-projects/wizard-assignment-logic";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";

describe("restoreWizardStateFromSnapshot", () => {
  it("tolerates missing plan, obj.custom and members", () => {
    const full = wizardSnapshotFromState(freshWizardState());
    const partial = {
      step: 2 as const,
      answers: {
        name: "Частичный черновик",
        obj: { objectType: "apartment-new", area: 55 },
      },
    };
    expect(() =>
      restoreWizardStateFromSnapshot(partial as typeof full, "dr-partial"),
    ).not.toThrow();
    const restored = restoreWizardStateFromSnapshot(partial as typeof full, "dr-partial");
    expect(restored.draftProjectId).toBe("dr-partial");
    expect(restored.name).toBe("Частичный черновик");
    expect(restored.obj.custom).toEqual(expect.any(Array));
    expect(restored.plan.items).toEqual(expect.any(Object));
    expect(restored.members.length).toBeGreaterThan(0);
  });

  it("round-trips workAssignees, assigneeSees and linkMembers", () => {
    const state = freshWizardState();
    const partner = { kind: "partner" as const, partnerPublicId: "pp-1", name: "A" };
    const sergey = { kind: "link" as const, displayName: "Сергей" };
    state.workAssignees = { w1: sergey, w2: partner };
    state.assigneeSees = {
      [personKeyFromAssignee(sergey)]: { customer: false, amount: false },
    };
    state.linkMembers = {
      [personKeyFromAssignee(sergey)]: {
        memberId: "m1",
        workerUrl: "/api/public/repair-projects/worker/tok",
      },
    };
    const snap = wizardSnapshotFromState(state);
    const restored = restoreWizardStateFromSnapshot(snap, "dr-1");
    expect(restored.workAssignees).toEqual({
      w1: sergey,
      w2: { ...partner, city: null },
    });
    expect(restored.assigneeSees).toEqual(state.assigneeSees);
    expect(restored.linkMembers).toEqual(state.linkMembers);
  });
});