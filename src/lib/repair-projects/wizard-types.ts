/** Calculator answers — same shape as «Весь ремонт» on remcard.ru (see prototype routes.js freshObj). */
export type CalculatorCustomLine = {
  id: string;
  label: string;
  sum: number;
  on: boolean;
};

export type CalculatorCustomDraft = {
  label: string;
  sum: string;
  err: string;
};

export type CalculatorObjectAnswers = {
  objectType: string | null;
  city: string;
  /** full = весь объект, room = одну комнату */
  scope: "full" | "room";
  roomType: string | null;
  area: number;
  rooms: number;
  stage: string | null;
  segment: string | null;
  style: string | null;
  options: string[];
  custom: CalculatorCustomLine[];
  customDraft: CalculatorCustomDraft;
  furniture: string;
  appliance: string;
  localityName: string;
  localityRegion: string;
};

export type RepairPlanItem = {
  id: string;
  label: string;
  sum: number;
};

export type RepairPlanCondition = {
  id: string;
  on: boolean;
  value: number;
  unit: "rub" | "pct";
  off?: boolean;
  own?: boolean;
  label?: string;
};

export type RepairPlanEdits = {
  own: Record<string, number>;
  items: Record<string, RepairPlanItem[]>;
  conds: Record<string, RepairPlanCondition>;
  condsOwn: RepairPlanCondition[];
  exclOff: string[];
  exclOwn: string[];
};

export type RepairEstimateBreakdownRow = {
  id: string;
  title: string;
  total: number;
  work: number;
  material: number;
  percent: number;
  days: number;
};

export type RepairEstimateComparisonRow = {
  id: string;
  label: string;
  total: number;
  perM2: number;
  days: number;
  popular?: boolean;
};

export type RepairEstimateResponse = {
  input: CalculatorObjectAnswers;
  total: number;
  extra: number;
  min: number;
  max: number;
  works: number;
  materials: number;
  options: number;
  perM2: number;
  furniture: number;
  appliance: number;
  turnkey: number;
  reserve: number;
  reservePercent: number;
  factors: string[];
  exclusions: string[];
  comparison: RepairEstimateComparisonRow[];
  dmin: number;
  dmax: number;
  breakdown: RepairEstimateBreakdownRow[];
  segment: string;
  /** Totals after plan edits — server-computed only. */
  planDelta: number;
  stageDelta: number;
  condSum: number;
  displayTotal: number;
  /** Sum of selected stages (server-computed for step 3 summary). */
  mineStagesTotal?: number;
  planChanged: boolean;
  condRows?: RepairPlanConditionView[];
};

export type RepairPlanConditionView = RepairPlanCondition & {
  hint?: string;
  sum: number;
  would: number;
};

export type RepairCalculatorRef = {
  cities: Array<{ id: string; label: string; cost: number; time?: number }>;
  objectTypes: Array<{ id: string; label: string; desc: string; full: string; icon: string; cost: number; time?: number; yard?: boolean }>;
  stages: Array<{ id: string; label: string; desc: string; cost: number; time?: number }>;
  segments: Array<{ id: string; label: string; desc: string; popular?: boolean; basePerM2: number; daysPerM2: number; min: number; max: number; workShare: number }>;
  styles: Array<{ id: string; label: string; cost: number }>;
  options: Array<{ id: string; label: string; perM2: number; days?: number }>;
  furniture: Array<{ id: string; label: string; perM2: number }>;
  appliances: Array<{ id: string; label: string; fixed: number }>;
  rooms: Array<{ id: string; label: string; factor: number }>;
  reservePercent: number;
  exclusions: string[];
  priceConditions: Array<{
    id: string;
    label: string;
    hint: string;
    unit: "rub" | "pct";
    value: number;
    off?: boolean;
  }>;
};

export type RepairNavigatorWork = {
  id: string;
  name: string;
  calc: string[];
};

export type RepairNavigatorStage = {
  id: string;
  title: string;
  icon: string;
  house?: boolean;
  works: RepairNavigatorWork[];
};

export type RepairNavigatorRef = {
  stagesL1: Array<{ id: string; title: string; applicableTo: string[] }>;
  stageEstimates: Array<{
    stageId: string;
    workPricePerM2: Record<string, number>;
    materialPricePerM2: Record<string, number>;
    durationDays: Record<string, number>;
  }>;
  roomStages: Record<string, string[]>;
  stages: RepairNavigatorStage[];
  kinds: Record<
    string,
    {
      label: string;
      whole?: boolean;
      works: string[];
      default?: boolean;
    }
  >;
};

export type RepairEstimateRequest = {
  answers: CalculatorObjectAnswers;
  plan: RepairPlanEdits;
};

export type RepairProjectScope = "whole" | "part";

export type WizardCustomerMode = "existing" | "new" | "later";

export type WizardCustomerKind = "person" | "group" | "org";

export type WizardMember = {
  name: string;
  main: boolean;
};

export type WizardClientOption = {
  appealId: string;
  label: string;
};

export type RepairWizardState = {
  step: 1 | 2 | 3 | 4;
  q: number;
  obj: CalculatorObjectAnswers;
  plan: RepairPlanEdits;
  name: string;
  nameTouched: boolean;
  address: string;
  start: string;
  finish: string;
  finishTouched: boolean;
  scope: RepairProjectScope;
  kind: string;
  works: Set<string> | null;
  custMode: WizardCustomerMode;
  custKind: WizardCustomerKind;
  clientAppealId: string;
  members: WizardMember[];
  org: string;
  error: string;
  estimate: RepairEstimateResponse | null;
  levelsOpen: boolean;
  planOpenStageId: string | null;
  planDraft: { label: string; sum: string; err: string };
  condOpen: boolean;
  exclOpen: boolean;
};

export type CreateRepairProjectBody = {
  name: string;
  calculatorAnswers: CalculatorObjectAnswers;
  plan: RepairPlanEdits;
  projectScope: RepairProjectScope;
  specializationKind: string;
  workIds: string[];
  customer:
    | { mode: "later" }
    | { mode: "existing"; appealId: string }
    | {
        mode: "new";
        kind: WizardCustomerKind;
        title: string;
        members: Array<{ name: string; main: boolean }>;
      };
  address?: string;
  startDate?: string;
  finishDate?: string;
};

export type CreateRepairProjectResponse = {
  id: string;
  name: string;
};