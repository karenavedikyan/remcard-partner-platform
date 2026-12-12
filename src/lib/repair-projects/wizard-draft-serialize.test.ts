// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  restoreWizardStateFromSnapshot,
  wizardSnapshotFromState,
} from "@/lib/repair-projects/wizard-draft-serialize";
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
});