// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  applyWizardWhoSave,
  buildWizardCreateAssignments,
  personKeyFromAssignee,
  stageWhoButtonMeta,
  WIZARD_LEAD_KEY,
  wizWhoKeyForWork,
} from "@/lib/repair-projects/wizard-assignment-logic";

describe("wizard-assignment-logic", () => {
  it("builds two assignment groups for partner and link master", () => {
    const assignees = {
      w1: { kind: "partner" as const, partnerPublicId: "pp-1", name: "Партнёр" },
      w2: { kind: "partner" as const, partnerPublicId: "pp-1", name: "Партнёр" },
      w3: { kind: "link" as const, displayName: "Сергей" },
    };
    const rows = buildWizardCreateAssignments(["w1", "w2", "w3", "w4"], assignees);
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(
      expect.arrayContaining([
        { workIds: ["w1", "w2"], partnerPublicId: "pp-1" },
        { workIds: ["w3"], linkMaster: { displayName: "Сергей" } },
      ]),
    );
  });

  it("stage who labels cover three cases from prototype", () => {
    expect(stageWhoButtonMeta(["a"], {}).label).toBe("Я сам");
    const mix = stageWhoButtonMeta(["a", "b"], {
      a: { kind: "link", displayName: "Сергей" },
    });
    expect(mix.label).toBe("Сергей и я");
    expect(mix.avatarKind).toBe("count");
    expect(mix.avatarText).toBe("2");
    expect(
      stageWhoButtonMeta(
        ["a", "b", "c"],
        {
          a: { kind: "link", displayName: "A" },
          b: { kind: "link", displayName: "B" },
        },
      ).label,
    ).toBe("3 исполнителя");
  });

  it("treats unassigned work as lead", () => {
    expect(wizWhoKeyForWork("x", {})).toBe(WIZARD_LEAD_KEY);
  });

  it("unchecking one of two works for same person returns it to lead", () => {
    const sergey = { kind: "link" as const, displayName: "Сергей" };
    const key = personKeyFromAssignee(sergey);
    const before = { w1: sergey, w2: sergey };
    const next = applyWizardWhoSave(before, {
      assignee: sergey,
      checked: new Set(["w1"]),
      primaryWorkIds: new Set(["w1", "w2"]),
    });
    expect(wizWhoKeyForWork("w1", next)).toBe(key);
    expect(wizWhoKeyForWork("w2", next)).toBe(WIZARD_LEAD_KEY);
  });
});