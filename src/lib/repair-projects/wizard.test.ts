import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { levelDeltaLabel, pluralCustomItems, pluralLevels } from "@/lib/repair-projects/format";
import {
  buildCreatePayload,
  buildPatchProjectCustomerBody,
  buildEstimateDepsKey,
  isLatestEstimateSeq,
  buildEstimateRequest,
  freshWizardState,
  previewSegmentId,
  presetWorks,
  resolveWizardWorks,
  shouldAutoAdvanceQuestion,
  shouldShowWqNextButton,
  validateWizardCreate,
  visibleWizardQuestions,
  WIZARD_NEW_CUSTOMER_ERROR,
  WIZARD_QUESTIONS,
  workFinishDateForWizard,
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

  it("builds PATCH customer body for existing client on a project", () => {
    const state = freshWizardState();
    state.clientAppealId = "appeal-42";
    state.address = "ул. Мира, 10";
    state.start = "2027-01-01";
    state.finish = "2027-06-01";
    expect(buildPatchProjectCustomerBody(state, "Заявка · Иван")).toEqual({
      address: "ул. Мира, 10",
      workStartDate: "2027-01-01",
      workFinishDate: "2027-06-01",
      customer: {
        mode: "existing",
        kind: "person",
        title: "Заявка · Иван",
        members: [{ name: "Заявка · Иван", main: true }],
      },
    });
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

    const createBody = buildCreatePayload(state, calcStub, navigatorStub, "Заявка · Иван");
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

  it("shows «Далее» only when prototype rule allows", () => {
    const state = freshWizardState();
    const typeQ = visibleWizardQuestions(state.obj).find((q) => q.id === "type")!;
    expect(shouldShowWqNextButton(typeQ, state.obj, calcStub.cities, false)).toBe(false);
    state.obj.objectType = "apartment-new";
    expect(shouldShowWqNextButton(typeQ, state.obj, calcStub.cities, true)).toBe(false);
    const areaQ = visibleWizardQuestions(state.obj).find((q) => q.id === "area")!;
    expect(shouldShowWqNextButton(areaQ, state.obj, calcStub.cities, false)).toBe(true);
  });

  it("rejects new customer without names", () => {
    const state = freshWizardState();
    state.custMode = "new";
    state.custKind = "person";
    expect(validateWizardCreate(state)).toBe(WIZARD_NEW_CUSTOMER_ERROR);
    state.members = [{ name: "Иван", main: true }];
    expect(validateWizardCreate(state)).toBeNull();
    expect(buildCreatePayload(state, calcStub, navigatorStub, "").customer?.title).toBe("Иван");
  });

  it("uses preset works in create payload when step 3 was not touched", () => {
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.obj.area = 64;
    state.works = null;
    state.scope = "whole";
    const body = buildCreatePayload(state, calcStub, navigatorStub, "");
    expect(body.workIds).toEqual(expect.arrayContaining(["electric", "plumbing"]));
    expect(resolveWizardWorks(state, navigatorStub, calcStub).size).toBe(2);
  });

  it("ignores stale estimate responses by sequence", () => {
    expect(isLatestEstimateSeq(1, 2)).toBe(false);
    expect(isLatestEstimateSeq(2, 2)).toBe(true);
  });

  it("builds estimate deps for segment comparison before level is picked", () => {
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.stage = "bare";
    state.obj.segment = null;
    state.obj.area = 64;
    const calcLocal = {
      ...calcStub,
      segments: [
        {
          id: "comfort",
          label: "Комфорт",
          desc: "",
          popular: true,
          basePerM2: 1,
          daysPerM2: 0,
          min: 0,
          max: 0,
          workShare: 0.5,
        },
      ],
    };
    expect(previewSegmentId(calcLocal)).toBe("comfort");
    const previewKey = buildEstimateDepsKey(state, calcLocal, 1);
    expect(previewKey).not.toBe("");
    expect(JSON.parse(previewKey).mode).toBe("segment-preview");
    state.obj.segment = "comfort";
    const fullKey = buildEstimateDepsKey(state, calcLocal, 1);
    expect(JSON.parse(fullKey).mode).toBe("full");
    expect(previewKey).not.toBe(fullKey);
    const req = buildEstimateRequest(state, calcLocal, { segmentFallback: true });
    expect(req.calculatorAnswers?.segment).toBe("comfort");
  });

  it("computes work finish date only after start unless touched", () => {
    expect(workFinishDateForWizard("", 90, false, "")).toBe("");
    const auto = workFinishDateForWizard("2026-01-01", 90, false, "");
    expect(auto).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(workFinishDateForWizard("2026-01-01", 90, true, "2027-05-01")).toBe("2027-05-01");
  });

  it("pluralizes levels and custom items", () => {
    expect(pluralLevels(1)).toBe("уровень");
    expect(pluralLevels(4)).toBe("уровня");
    expect(pluralLevels(5)).toBe("уровней");
    expect(pluralCustomItems(2)).toBe("своих пункта");
  });

  it("does not embed estimate formulas in wizard-mapper", () => {
    const src = readFileSync(path.join(__dirname, "wizard-mapper.ts"), "utf8");
    expect(src).not.toMatch(/\bestimate\s*\(/);
    expect(src).not.toMatch(/estFor/);
    expect(src).not.toMatch(/basePerM2\s*\*/);
  });
});