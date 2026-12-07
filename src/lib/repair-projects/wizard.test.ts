import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { levelDeltaLabel } from "@/lib/repair-projects/format";
import {
  buildCreatePayload,
  buildEstimateRequest,
  freshWizardState,
  presetWorks,
  shouldAutoAdvanceQuestion,
  visibleWizardQuestions,
  WIZARD_QUESTIONS,
} from "@/lib/repair-projects/wizard-mapper";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

const calcStub: RepairCalculatorRef = {
  cities: [{ id: "krasnodar", label: "Краснодар", cost: 1 }],
  objectTypes: [],
  stages: [],
  segments: [],
  styles: [],
  options: [],
  furniture: [],
  appliances: [],
  rooms: [],
  reservePercent: 10,
  exclusions: [],
  priceConditions: [],
  kinds: {
    foreman: { label: "Прораб", whole: true, works: [] },
    electric: { label: "Электрик", works: ["electric", "light"] },
  },
  limits: { areaMin: 10, areaMax: 500, roomsMin: 1, roomsMax: 20 },
  locality: {
    otherCityId: "other",
    nameMax: 100,
    regionMax: 100,
    pricingCity: "krasnodar",
    caveat: "Тест",
  },
};

const navigatorStub: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [
        { id: "electric", name: "Электрика", calc: ["electrical"] },
        { id: "plumbing", name: "Сантехника", calc: [] },
      ],
    },
  ],
};

describe("repair wizard mapper", () => {
  it("keeps calculator question order from contract", () => {
    expect(WIZARD_QUESTIONS.map((q) => q.id)).toEqual([
      "type",
      "scope",
      "room",
      "city",
      "area",
      "rooms",
      "stage",
      "segment",
      "style",
      "options",
      "furn",
      "appl",
    ]);
  });

  it("hides room question for full-object scope", () => {
    const state = freshWizardState();
    state.obj.scope = "full";
    const ids = visibleWizardQuestions(state.obj).map((q) => q.id);
    expect(ids).not.toContain("room");
    expect(ids).toContain("rooms");
  });

  it("auto-advances preset city but not custom locality draft", () => {
    const state = freshWizardState();
    state.obj.city = "krasnodar";
    const cityQ = visibleWizardQuestions(state.obj).find((q) => q.id === "city")!;
    expect(shouldAutoAdvanceQuestion(cityQ, state.obj, calcStub.cities, false)).toBe(true);
    state.obj.city = "__custom__";
    expect(shouldAutoAdvanceQuestion(cityQ, state.obj, calcStub.cities, false)).toBe(false);
  });

  it("builds estimate request and create payload for existing client", () => {
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.obj.area = 64;
    state.clientAppealId = "appeal-42";
    state.works = presetWorks(state, navigatorStub, calcStub);
    state.name = "Тестовый проект";
    state.nameTouched = true;

    const estimateBody = buildEstimateRequest(state, calcStub);
    expect(estimateBody.calculatorAnswers.objectType).toBe("apartment-new");

    const createBody = buildCreatePayload(state, calcStub, "Заявка · Иван");
    expect(createBody.customer).toEqual({
      mode: "existing",
      kind: "person",
      title: "Заявка · Иван",
      members: [{ name: "Заявка · Иван", main: true }],
    });
    expect(createBody.workIds).toContain("electric");
    expect(createBody.workIds).toContain("plumbing");
    expect(createBody.name).toBe("Тестовый проект");
    expect(createBody.scope).toBe("whole");
  });

  it("levelDeltaLabel is the only permitted client-side percent comparison", () => {
    expect(levelDeltaLabel(1_000_000, 1_100_000, false)).toBe("дороже на 10 %");
    expect(levelDeltaLabel(1_000_000, 900_000, false)).toBe("дешевле на 10 %");
    expect(levelDeltaLabel(1_000_000, 1_000_000, true)).toBe("выбран");
  });

  it("does not embed estimate formulas in wizard-mapper", () => {
    const src = readFileSync(path.join(__dirname, "wizard-mapper.ts"), "utf8");
    expect(src).not.toMatch(/\bestimate\s*\(/);
    expect(src).not.toMatch(/estFor/);
    expect(src).not.toMatch(/basePerM2\s*\*/);
  });
});