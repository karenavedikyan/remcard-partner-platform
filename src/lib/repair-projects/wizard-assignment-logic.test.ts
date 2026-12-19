// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  applyWizardWhoSave,
  buildWizardCreateAssignments,
  personKeyFromAssignee,
  stageWhoButtonMeta,
  WIZARD_LEAD_KEY,
  mapHandoutWorkerPublicUrls,
  wizardWhoSaveFeedback,
  wizWhoKeyForWork,
} from "@/lib/repair-projects/wizard-assignment-logic";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";
import type { RepairNavigatorStage } from "@/lib/repair-projects/wizard-types";

const stages: RepairNavigatorStage[] = [
  {
    id: "L1-7",
    title: "Инженерия",
    icon: "zap",
    works: [
      { id: "w1", name: "Электрика", calc: [] },
      { id: "w2", name: "Сантехника", calc: [] },
    ],
  },
];
const works = new Set(["w1", "w2"]);

describe("wizard-assignment-logic", () => {
  it("builds assignment group with employeePublicId", () => {
    const assignees = {
      w1: {
        kind: "employee" as const,
        employeePublicId: "emp-1",
        name: "Олег",
        roleLabel: "Прораб",
      },
    };
    const rows = buildWizardCreateAssignments(["w1"], assignees);
    expect(rows).toEqual([
      {
        workIds: ["w1"],
        employeePublicId: "emp-1",
        sees: { customer: true, amount: true },
      },
    ]);
  });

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
        {
          workIds: ["w1", "w2"],
          partnerPublicId: "pp-1",
          sees: { customer: true, amount: true },
        },
        {
          workIds: ["w3"],
          linkMaster: { displayName: "Сергей" },
          sees: { customer: false, amount: false },
        },
      ]),
    );
  });

  it("uses memberId for link master when draft link exists", () => {
    const sergey = { kind: "link" as const, displayName: "Сергей" };
    const key = personKeyFromAssignee(sergey);
    const rows = buildWizardCreateAssignments(["w1"], { w1: sergey }, {}, {
      [key]: { memberId: "mem-link-1", workerUrl: "/api/public/repair-projects/worker/tok" },
    });
    expect(rows).toEqual([
      {
        workIds: ["w1"],
        memberId: "mem-link-1",
        sees: { customer: false, amount: false },
      },
    ]);
  });

  it("uses saved assigneeSees in create rows", () => {
    const partner = {
      kind: "partner" as const,
      partnerPublicId: "pp-1",
      name: "A",
    };
    const key = personKeyFromAssignee(partner);
    const rows = buildWizardCreateAssignments(["w1"], { w1: partner }, {
      [key]: { customer: false, amount: true },
    });
    expect(rows[0]?.sees).toEqual({ customer: false, amount: true });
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

  it("link master with parts after save opens link preview only, not say", () => {
    const sergey = { kind: "link" as const, displayName: "Сергей" };
    const next = { w1: sergey };
    const fb = wizardWhoSaveFeedback(sergey, stages, works, next);
    expect(fb).toEqual({
      openLinkPreview: { name: "Сергей", partsLine: "Инженерия · Электрика" },
    });
    expect(fb).not.toHaveProperty("say");
  });

  it("link master with no parts after save shows say only", () => {
    const sergey = { kind: "link" as const, displayName: "Сергей" };
    const fb = wizardWhoSaveFeedback(sergey, stages, works, {});
    expect(fb).toEqual({ say: "Сергей: поручений нет." });
    expect(fb).not.toHaveProperty("openLinkPreview");
  });

  it("unlinking all works from link master yields say, not link window", () => {
    const sergey = { kind: "link" as const, displayName: "Сергей" };
    const before = { w1: sergey, w2: sergey };
    const next = applyWizardWhoSave(before, {
      assignee: sergey,
      checked: new Set<string>(),
      primaryWorkIds: new Set(["w1", "w2"]),
    });
    expect(Object.keys(next)).toHaveLength(0);
    const fb = wizardWhoSaveFeedback(sergey, stages, works, next);
    expect(fb).toEqual({ say: "Сергей: поручений нет." });
  });

  it("maps handout link row to cabinet /w/ URL from member workerLink", () => {
    const mapped = mapHandoutWorkerPublicUrls(
      [
        {
          memberId: "m-link",
          name: "Сергей",
          kind: "link",
          parts: [],
          workerUrl: "/api/public/repair-projects/worker/backend-token",
        },
      ],
      {
        team: {
          members: [
            {
              id: "m-link",
              workerLink: {
                publicToken: "cabinet-public-tok",
                publicUrl: "/api/public/repair-projects/worker/backend-token",
                tokenRevokedAt: null,
                workerLinkSentAt: null,
                readyAt: null,
                comment: null,
              },
            },
          ],
        },
      },
    );
    expect(mapped?.[0]?.workerUrl).toBe(repairProjectWorkerPublicUrl("cabinet-public-tok"));
    expect(mapped?.[0]?.workerUrl).not.toContain("/api/public/");
  });

  it("clears handout workerUrl when link master has no active token", () => {
    const mapped = mapHandoutWorkerPublicUrls(
      [
        {
          memberId: "m-link",
          name: "Сергей",
          kind: "link",
          parts: [],
          workerUrl: "/api/public/repair-projects/worker/x",
        },
      ],
      {
        team: {
          members: [
            {
              id: "m-link",
              workerLink: {
                publicToken: "revoked",
                publicUrl: "/api/public/repair-projects/worker/x",
                tokenRevokedAt: "2026-12-01T00:00:00.000Z",
                workerLinkSentAt: null,
                readyAt: null,
                comment: null,
              },
            },
          ],
        },
      },
    );
    expect(mapped?.[0]?.workerUrl).toBeNull();
  });
});