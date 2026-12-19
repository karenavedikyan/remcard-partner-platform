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

  it("restores custom line mode and perM2 from draft", () => {
    const state = freshWizardState();
    state.obj.custom = [
      {
        id: "c1",
        label: "Камин",
        mode: "m2",
        perM2: 2000,
        sum: 120_000,
        on: true,
      },
    ];
    state.obj.customDraft = {
      label: "Черновик",
      sum: "",
      perM2: "1800",
      mode: "m2",
      err: "",
    };
    const snap = wizardSnapshotFromState(state);
    const restored = restoreWizardStateFromSnapshot(snap, "dr-custom");
    expect(restored.obj.custom[0]).toMatchObject({ mode: "m2", perM2: 2000 });
    expect(restored.obj.customDraft).toMatchObject({ mode: "m2", perM2: "1800" });
  });

  it("treats legacy custom lines without mode as total sum", () => {
    const full = wizardSnapshotFromState(freshWizardState());
    const partial = {
      step: 1 as const,
      answers: {
        obj: {
          custom: [{ id: "c-old", label: "Парилка", sum: 200_000, on: true }],
        },
      },
    };
    const restored = restoreWizardStateFromSnapshot(partial as typeof full, "dr-legacy");
    expect(restored.obj.custom[0]).toMatchObject({ sum: 200_000, mode: "sum" });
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

  it("round-trips employee workAssignees", () => {
    const state = freshWizardState();
    const employee = {
      kind: "employee" as const,
      employeePublicId: "emp-77",
      name: "Светлана",
      roleLabel: "Прораб",
    };
    state.workAssignees = { w1: employee };
    const snap = wizardSnapshotFromState(state);
    const restored = restoreWizardStateFromSnapshot(snap, "dr-emp");
    expect(restored.workAssignees).toEqual({ w1: employee });
  });
});