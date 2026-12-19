import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WizardStepQuestions } from "@/components/repair-projects/wizard/WizardStepQuestions";
import type { RepairCalculatorRef, RepairEstimateResponse } from "@/lib/repair-projects/wizard-types";
import { freshWizardState, visibleWizardQuestions } from "@/lib/repair-projects/wizard-mapper";

const calc: RepairCalculatorRef = {
  cities: [{ id: "krasnodar", label: "Краснодар", cost: 1 }],
  objectTypes: [
    {
      id: "apartment-new",
      label: "Квартира",
      desc: "Новостройка",
      full: "Квартира в новостройке",
      icon: "building",
      cost: 1,
    },
  ],
  stages: [{ id: "bare", label: "Без отделки", desc: "", cost: 1 }],
  segments: [
    { id: "economy", label: "Эконом", desc: "d", popular: false, basePerM2: 1, daysPerM2: 0, min: 0, max: 0, workShare: 0.5 },
    { id: "comfort", label: "Комфорт", desc: "d", popular: true, basePerM2: 1, daysPerM2: 0, min: 0, max: 0, workShare: 0.5 },
    { id: "business", label: "Бизнес", desc: "d", popular: false, basePerM2: 1, daysPerM2: 0, min: 0, max: 0, workShare: 0.5 },
    { id: "premium", label: "Премиум", desc: "d", popular: false, basePerM2: 1, daysPerM2: 0, min: 0, max: 0, workShare: 0.5 },
  ],
  styles: [{ id: "modern", label: "Современный", cost: 1 }],
  options: [],
  furniture: [{ id: "none", label: "Не считаем", perM2: 0 }],
  appliances: [{ id: "none", label: "Не считаем", fixed: 0 }],
  rooms: [],
  reservePercent: 10,
  exclusions: [],
  priceConditions: [],
  kinds: { foreman: { label: "Прораб", whole: true, works: [] } },
  limits: { areaMin: 10, areaMax: 500, roomsMin: 1, roomsMax: 20 },
  locality: { otherCityId: "other", nameMax: 100, regionMax: 100, pricingCity: "krasnodar", caveat: "" },
};

const comparisonEstimate: RepairEstimateResponse = {
  input: freshWizardState().obj,
  total: 1_000_000,
  extra: 0,
  min: 900_000,
  max: 1_100_000,
  works: 500_000,
  materials: 500_000,
  options: 0,
  perM2: 15_000,
  furniture: 0,
  appliance: 0,
  turnkey: 1_000_000,
  reserve: 100_000,
  reservePercent: 10,
  factors: [],
  exclusions: [],
  comparison: [
    { id: "economy", label: "Эконом", total: 736_000, perM2: 11_000, days: 49, daysLabel: "7 недель" },
    { id: "comfort", label: "Комфорт", total: 900_000, perM2: 14_000, days: 70, daysLabel: "10 недель", popular: true },
    { id: "business", label: "Бизнес", total: 1_200_000, perM2: 18_000, days: 84, daysLabel: "12 недель" },
    { id: "premium", label: "Премиум", total: 1_500_000, perM2: 22_000, days: 98, daysLabel: "14 недель" },
  ],
  dmin: 60,
  dmax: 90,
  breakdown: [],
  segment: "Комфорт",
  planDelta: 0,
  stageDelta: 0,
  condSum: 0,
  displayTotal: 1_000_000,
  planChanged: false,
  planTouched: false,
  plan: { own: {}, items: {}, conds: {}, condsOwn: [], exclOff: [], exclOwn: [] },
  planBars: [],
  condRows: [],
  exclRows: [],
  summary: { reserve: 0, perM2: 0, turnkey: 0, durationLabel: "" },
  defaultName: "",
  objectSummary: "",
  placeLabel: "",
};

function renderSegmentQuestion(segmentComparison: RepairEstimateResponse | null) {
  const state = freshWizardState();
  state.obj.objectType = "apartment-new";
  state.obj.scope = "full";
  state.obj.city = "krasnodar";
  state.obj.area = 64;
  state.obj.rooms = 2;
  state.obj.stage = "bare";
  state.obj.segment = null;
  const qIndex = visibleWizardQuestions(state.obj).findIndex((q) => q.id === "segment");

  return render(
    <WizardStepQuestions
      calc={calc}
      obj={state.obj}
      qIndex={qIndex}
      estimatePreview={null}
      segmentComparison={segmentComparison}
      segmentError=""
      wqAutoAfterPick={false}
      onObjChange={vi.fn()}
      onCustomChange={vi.fn()}
      onNext={vi.fn()}
      onPrev={vi.fn()}
      onSkip={vi.fn()}
      onSkipAll={vi.fn()}
    />,
  );
}

describe("WizardStepQuestions object type", () => {
  it("does not show yard in the first question", () => {
    const calcWithYard: RepairCalculatorRef = {
      ...calc,
      objectTypes: [
        {
          id: "apartment-new",
          label: "Новостройка",
          desc: "d",
          full: "f",
          icon: "building",
          cost: 1,
        },
        {
          id: "yard",
          label: "Участок и двор",
          desc: "d",
          full: "f",
          icon: "trees",
          cost: 1,
          yard: true,
        },
      ],
    };
    const state = freshWizardState();
    render(
      <WizardStepQuestions
        calc={calcWithYard}
        obj={state.obj}
        qIndex={0}
        estimatePreview={null}
        segmentComparison={null}
        wqAutoAfterPick={false}
        onObjChange={vi.fn()}
        onCustomChange={vi.fn()}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        onSkip={vi.fn()}
        onSkipAll={vi.fn()}
      />,
    );
    expect(screen.getByText("Новостройка")).toBeTruthy();
    expect(screen.queryByText("Участок и двор")).toBeNull();
  });
});

describe("WizardStepQuestions options custom item", () => {
  it("hides custom validation until add attempt or input", async () => {
    const calcWithOptions: RepairCalculatorRef = {
      ...calc,
      options: [{ id: "balc", label: "Балкон", perM2: 1000 }],
    };
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.scope = "full";
    state.obj.city = "krasnodar";
    state.obj.area = 64;
    state.obj.rooms = 2;
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.obj.customDraft = {
      label: "",
      sum: "",
      perM2: "",
      mode: "sum",
      err: "Укажите сумму в рублях.",
    };
    const qIndex = visibleWizardQuestions(state.obj).findIndex((q) => q.id === "options");
    render(
      <WizardStepQuestions
        calc={calcWithOptions}
        obj={state.obj}
        qIndex={qIndex}
        estimatePreview={null}
        segmentComparison={null}
        wqAutoAfterPick={false}
        onObjChange={vi.fn()}
        onCustomChange={vi.fn()}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        onSkip={vi.fn()}
        onSkipAll={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("rt-custom-err")).toBeNull();
    const user = userEvent.setup();
    await user.click(screen.getByTestId("rt-custom-add"));
    expect(screen.getByTestId("rt-custom-err")).toHaveTextContent("Укажите сумму в рублях.");
  });

  it("shows m2 calc line and prototype footnote tail in both modes", () => {
    const calcWithOptions: RepairCalculatorRef = {
      ...calc,
      options: [{ id: "balc", label: "Балкон", perM2: 1000 }],
    };
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.scope = "full";
    state.obj.city = "krasnodar";
    state.obj.area = 60;
    state.obj.rooms = 2;
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.obj.customDraft.perM2 = "1 500";
    const qIndex = visibleWizardQuestions(state.obj).findIndex((q) => q.id === "options");
    const { rerender } = render(
      <WizardStepQuestions
        calc={calcWithOptions}
        obj={state.obj}
        qIndex={qIndex}
        estimatePreview={null}
        segmentComparison={null}
        wqAutoAfterPick={false}
        onObjChange={vi.fn()}
        onCustomChange={vi.fn()}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        onSkip={vi.fn()}
        onSkipAll={vi.fn()}
      />,
    );
    expect(screen.getByTestId("rt-custom-calc")).toHaveTextContent(
      "1 500 ₽/м² × 60 м² = 90 000 ₽",
    );
    expect(screen.getByText(/Пункт увидите в «Расчёте всего ремонта»/)).toBeTruthy();
    rerender(
      <WizardStepQuestions
        calc={calcWithOptions}
        obj={{
          ...state.obj,
          area: 80,
          customDraft: { ...state.obj.customDraft, perM2: "1 500" },
        }}
        qIndex={qIndex}
        estimatePreview={null}
        segmentComparison={null}
        wqAutoAfterPick={false}
        onObjChange={vi.fn()}
        onCustomChange={vi.fn()}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        onSkip={vi.fn()}
        onSkipAll={vi.fn()}
      />,
    );
    expect(screen.getByTestId("rt-custom-calc")).toHaveTextContent(
      "1 500 ₽/м² × 80 м² = 120 000 ₽",
    );
    rerender(
      <WizardStepQuestions
        calc={calcWithOptions}
        obj={{
          ...state.obj,
          customDraft: { ...state.obj.customDraft, mode: "sum", sum: "200 000", perM2: "" },
        }}
        qIndex={qIndex}
        estimatePreview={null}
        segmentComparison={null}
        wqAutoAfterPick={false}
        onObjChange={vi.fn()}
        onCustomChange={vi.fn()}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        onSkip={vi.fn()}
        onSkipAll={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("rt-custom-calc")).toBeNull();
    expect(screen.getByText(/Пункт увидите в «Расчёте всего ремонта»/)).toBeTruthy();
  });

  it("adds custom line in per-m2 mode with area hint", async () => {
    const calcWithOptions: RepairCalculatorRef = {
      ...calc,
      options: [{ id: "balc", label: "Балкон", perM2: 1000 }],
    };
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.scope = "full";
    state.obj.city = "krasnodar";
    state.obj.area = 60;
    state.obj.rooms = 2;
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.obj.customDraft = {
      label: "Сауна",
      sum: "",
      perM2: "1500",
      mode: "m2",
      err: "",
    };
    const qIndex = visibleWizardQuestions(state.obj).findIndex((q) => q.id === "options");
    const onCustomChange = vi.fn();
    render(
      <WizardStepQuestions
        calc={calcWithOptions}
        obj={state.obj}
        qIndex={qIndex}
        estimatePreview={null}
        segmentComparison={null}
        wqAutoAfterPick={false}
        onObjChange={vi.fn()}
        onCustomChange={onCustomChange}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        onSkip={vi.fn()}
        onSkipAll={vi.fn()}
      />,
    );
    expect(screen.getByTestId("rt-custom-mode-m2")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Пункт увидите в «Расчёте всего ремонта»/)).toBeTruthy();
    const user = userEvent.setup();
    await user.click(screen.getByTestId("rt-custom-add"));
    expect(onCustomChange).toHaveBeenCalledWith([
      expect.objectContaining({
        label: "Сауна",
        mode: "m2",
        perM2: 1500,
        sum: 90_000,
        on: true,
      }),
    ]);
  });

  it("switches to total-sum mode", async () => {
    const calcWithOptions: RepairCalculatorRef = {
      ...calc,
      options: [{ id: "balc", label: "Балкон", perM2: 1000 }],
    };
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.scope = "full";
    state.obj.city = "krasnodar";
    state.obj.area = 60;
    state.obj.rooms = 2;
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    const qIndex = visibleWizardQuestions(state.obj).findIndex((q) => q.id === "options");
    const onObjChange = vi.fn();
    render(
      <WizardStepQuestions
        calc={calcWithOptions}
        obj={state.obj}
        qIndex={qIndex}
        estimatePreview={null}
        segmentComparison={null}
        wqAutoAfterPick={false}
        onObjChange={onObjChange}
        onCustomChange={vi.fn()}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        onSkip={vi.fn()}
        onSkipAll={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByTestId("rt-custom-mode-sum"));
    expect(onObjChange).toHaveBeenCalledWith(
      expect.objectContaining({
        customDraft: expect.objectContaining({ mode: "sum" }),
      }),
    );
  });
});

describe("WizardStepQuestions segment level", () => {
  it("shows four comparison lines and no footer before level is chosen", () => {
    renderSegmentQuestion(comparisonEstimate);
    expect(screen.getAllByText(/≈/).length).toBe(4);
    expect(screen.queryByText("Пока выходит")).toBeNull();
  });

  it("shows footer only after segment is selected", async () => {
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.scope = "full";
    state.obj.city = "krasnodar";
    state.obj.area = 64;
    state.obj.rooms = 2;
    state.obj.stage = "bare";
    state.obj.segment = "comfort";

    render(
      <WizardStepQuestions
        calc={calc}
        obj={state.obj}
        qIndex={0}
        estimatePreview={comparisonEstimate}
        segmentComparison={null}
        wqAutoAfterPick={false}
        onObjChange={vi.fn()}
        onCustomChange={vi.fn()}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        onSkip={vi.fn()}
        onSkipAll={vi.fn()}
      />,
    );
    expect(await screen.findByText("Пока выходит")).toBeTruthy();
  });
});