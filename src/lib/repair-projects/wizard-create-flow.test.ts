// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import {
  runWizardCreateFlow,
  validateWizardProjectCreate,
  wizardCreateHref,
} from "@/lib/repair-projects/wizard-create-flow";

const createRepairProject = vi.fn();
const postWizardOfferFromMaster = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  postWizardOfferFromMaster: (...args: unknown[]) => postWizardOfferFromMaster(...args),
  fetchRepairProjectWizardDraft: vi.fn(),
  deleteRepairProjectWizardDraft: vi.fn(),
  DRAFT_API: {
    wizardOffer: "/api/pro/repair-projects/wizard/offer",
    draft: (id: string) => `/api/pro/repair-projects/drafts/${id}`,
  },
}));

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...orig,
    createRepairProject: (...args: unknown[]) => createRepairProject(...args),
  };
});

const calc = {
  kinds: { foreman: { label: "Прораб", whole: true, works: ["electric"] } },
} as unknown as RepairCalculatorRef;

const navigator = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [{ id: "electric", name: "Электрика", calc: [] }],
    },
  ],
} as RepairNavigatorRef;

describe("wizard-create-flow", () => {
  beforeEach(() => {
    createRepairProject.mockReset();
    postWizardOfferFromMaster.mockReset();
  });

  it("builds offer href after create", async () => {
    createRepairProject.mockResolvedValue({ id: "pr-kp", name: "Тест" });
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.clientAppealId = "a1";
    state.custMode = "existing";
    const result = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [{ appealId: "a1", label: "Клиент" }],
      "offer",
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.href).toBe("/projects/pr-kp/offer");
    expect(wizardCreateHref("pr-kp", "offer", "Тест")).toBe("/projects/pr-kp/offer");
  });

  it("surfaces duplicate-name style API errors", async () => {
    createRepairProject.mockRejectedValue(new RemcardApiError(400, "Некорректные workIds"));
    const state = freshWizardState();
    state.clientAppealId = "a1";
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
      focusStep3: false,
    });
  });

  it("requires navigator for validation", () => {
    expect(validateWizardProjectCreate(freshWizardState(), null, calc)).toMatch(/мастера/);
  });

  it("completes draft via POST /api/pro/repair-projects with draftProjectId", async () => {
    createRepairProject.mockResolvedValue({ id: "dr-1", name: "Готово" });
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.draftProjectId = "dr-1";
    state.clientAppealId = "a1";
    state.custMode = "existing";
    state.works = new Set(["electric"]);
    const result = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [{ appealId: "a1", label: "Клиент" }],
      "project",
    );
    expect(result.ok).toBe(true);
    expect(createRepairProject).toHaveBeenCalledWith(
      expect.objectContaining({ draftProjectId: "dr-1", workIds: ["electric"] }),
    );
  });

  it("offer-who validates explicit client and allows later", async () => {
    postWizardOfferFromMaster.mockResolvedValue({
      projectId: "pr-later",
      offer: { id: "off-1" },
      wizard: { step: 2, answers: {} },
    });
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.custMode = "later";
    const result = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [{ appealId: "a1", label: "Клиент" }],
      "offer",
      { fromOfferWho: true },
    );
    expect(result.ok).toBe(true);

    state.custMode = "existing";
    state.clientAppealId = "";
    const blocked = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [{ appealId: "a1", label: "Клиент" }],
      "offer",
      { fromOfferWho: true },
    );
    expect(blocked).toEqual({ ok: false, message: "Выберите клиента из списка." });
  });
});