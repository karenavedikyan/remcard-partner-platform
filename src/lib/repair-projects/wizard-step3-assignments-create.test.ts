// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import { buildCreatePayload } from "@/lib/repair-projects/wizard-mapper";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { runWizardCreateFlow } from "@/lib/repair-projects/wizard-create-flow";

const createRepairProject = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  postWizardOfferFromMaster: vi.fn(),
  fetchRepairProjectWizardDraft: vi.fn(),
  deleteRepairProjectWizardDraft: vi.fn(),
  DRAFT_API: { wizardOffer: "", draft: () => "" },
}));

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return { ...orig, createRepairProject: (...args: unknown[]) => createRepairProject(...args) };
});

const calc = {
  kinds: { foreman: { label: "Прораб", whole: true, works: ["electric", "paint"] } },
} as unknown as RepairCalculatorRef;

const navigator: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [{ id: "electric", name: "Электрика", calc: [] }],
    },
    {
      id: "L1-8",
      title: "Отделка",
      icon: "paint",
      works: [{ id: "paint", name: "Покраска", calc: [] }],
    },
  ],
};

describe("wizard create with assignments", () => {
  beforeEach(() => {
    createRepairProject.mockReset();
  });

  it("omits assignments without distribution", () => {
    const state = freshWizardState();
    state.works = new Set(["electric"]);
    const body = buildCreatePayload(state, calc, navigator, "");
    expect(body.assignments).toBeUndefined();
  });

  it("sends full create body with two assignment rows", async () => {
    createRepairProject.mockResolvedValue({
      id: "pr-1",
      name: "Тест",
      handout: [
        {
          memberId: "m-link",
          name: "Сергей",
          kind: "link",
          parts: [{ stageL1Id: "L1-8", workIds: ["paint"] }],
          workerUrl: "https://remcard.ru/w/TOKEN",
        },
      ],
    });
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.clientAppealId = "a1";
    state.custMode = "existing";
    state.works = new Set(["electric", "paint"]);
    state.workAssignees = {
      electric: { kind: "partner", partnerPublicId: "pp-9", name: "Партнёр" },
      paint: { kind: "link", displayName: "Сергей" },
    };
    state.assigneeSees = {
      "p:pp-9": { customer: true, amount: true },
      "l:сергей": { customer: false, amount: false },
    };
    const result = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [{ appealId: "a1", label: "Клиент" }],
      "project",
    );
    expect(result.ok).toBe(true);
    expect(createRepairProject).toHaveBeenCalledTimes(1);
    expect(createRepairProject.mock.calls[0]?.[0]).toEqual({
      calculatorAnswers: expect.any(Object),
      plan: expect.any(Object),
      scope: state.scope,
      specializationKind: state.kind,
      workIds: ["electric", "paint"],
      customer: expect.objectContaining({ mode: "existing" }),
      assignments: [
        {
          workIds: ["electric"],
          partnerPublicId: "pp-9",
          sees: { customer: true, amount: true },
        },
        {
          workIds: ["paint"],
          linkMaster: { displayName: "Сергей" },
          sees: { customer: false, amount: false },
        },
      ],
    });
    if (!result.ok) return;
    expect(result.handout).toHaveLength(1);
  });

  it("sends memberId instead of linkMaster when link was issued in draft", async () => {
    createRepairProject.mockResolvedValue({ id: "pr-1", name: "Тест", handout: [] });
    const state = freshWizardState();
    state.clientAppealId = "a1";
    state.works = new Set(["paint"]);
    const sergeyKey = "l:сергей";
    state.workAssignees = {
      paint: { kind: "link", displayName: "Сергей" },
    };
    state.linkMembers = {
      [sergeyKey]: {
        memberId: "mem-pre",
        workerUrl: "/api/public/repair-projects/worker/tok",
      },
    };
    const result = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [{ appealId: "a1", label: "Клиент" }],
      "project",
    );
    expect(result.ok).toBe(true);
    expect(createRepairProject.mock.calls[0]?.[0].assignments).toEqual([
      {
        workIds: ["paint"],
        memberId: "mem-pre",
        sees: { customer: false, amount: false },
      },
    ]);
  });

  it("surfaces API 400 for assignments with focus step 3", async () => {
    createRepairProject.mockRejectedValue(new RemcardApiError(400, "Некорректные workIds"));
    const state = freshWizardState();
    state.clientAppealId = "a1";
    state.works = new Set(["electric"]);
    state.workAssignees = {
      electric: { kind: "link", displayName: "Сергей" },
    };
    const result = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [{ appealId: "a1", label: "Клиент" }],
      "project",
    );
    expect(result).toEqual({
      ok: false,
      message: "Некорректные workIds",
      focusStep3: true,
    });
  });
});