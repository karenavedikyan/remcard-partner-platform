import type { RepairProjectMemberSees } from "@/lib/repair-projects/team-types";

/** Calculator answers — same shape as «Весь ремонт» on remcard.ru (see prototype routes.js freshObj). */
export type CalculatorCustomLineMode = "m2" | "sum";

export type CalculatorCustomLine = {
  id: string;
  label: string;
  /** Эффективная сумма в расчёте (для mode m2 — округление perM2 × площадь). */
  sum: number;
  on: boolean;
  mode?: CalculatorCustomLineMode;
  perM2?: number;
};

export type CalculatorCustomDraft = {
  label: string;
  sum: string;
  mode: CalculatorCustomLineMode;
  perM2: string;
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
  daysLabel?: string;
  popular?: boolean;
};

export type RepairPlanBar = {
  id: string;
  name: string;
  icon: string;
  days: number;
  calcTotal: number;
  work: number;
  material: number;
  own: boolean;
  base: number;
  items: RepairPlanItem[];
  add: number;
  total: number;
  percent: number;
};

export type RepairExclRow = {
  text: string;
  on: boolean;
  own?: boolean;
};

export type RepairEstimateSummary = {
  reserve: number;
  perM2: number;
  turnkey: number;
  durationLabel: string;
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
  planTouched: boolean;
  plan: RepairPlanEdits;
  planBars: RepairPlanBar[];
  condRows: RepairPlanConditionView[];
  exclRows: RepairExclRow[];
  summary: RepairEstimateSummary;
  defaultName: string;
  objectSummary: string;
  placeLabel: string;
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
  kinds: Record<string, { label: string; whole?: boolean; works: string[] }>;
  limits: { areaMin: number; areaMax: number; roomsMin: number; roomsMax: number };
  locality: {
    otherCityId: string;
    nameMax: number;
    regionMax: number;
    pricingCity: string;
    caveat: string;
  };
};

export type RepairNavigatorWork = {
  id: string;
  name: string;
  calc: string[];
};

export type RepairNavigatorStep = {
  id: string;
  title: string;
  description?: string;
  duration?: string | null;
};

export type RepairNavigatorStage = {
  id: string;
  title: string;
  icon: string;
  house?: boolean;
  works: RepairNavigatorWork[];
  steps?: RepairNavigatorStep[];
};

export type RepairNavigatorRef = {
  objectType: string;
  roomType: string | null;
  stages: RepairNavigatorStage[];
};

export type RepairEstimateRequest = {
  calculatorAnswers: Record<string, unknown>;
  plan?: Record<string, unknown>;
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
  /** Черновик на сервере после «Сформировать КП» или resume из списка. */
  draftProjectId: string | null;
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
  condDraft: { label: string; value: string; kind: string; err: string };
  exclDraft: { text: string; err: string };
  workAssignees: Record<string, WizardWorkAssignee>;
  assigneeSees: Record<string, RepairProjectMemberSees>;
  /** personKey → выданная ссылка мастера (черновик до создания проекта). */
  linkMembers: Record<string, { memberId: string; workerUrl: string }>;
};

export type WizardWorkAssignee =
  | { kind: "partner"; partnerPublicId: string; name: string; city?: string | null }
  | { kind: "employee"; employeePublicId: string; name: string; roleLabel?: string | null }
  | { kind: "link"; displayName: string };

export type CreateRepairProjectAssignment = {
  workIds: string[];
  partnerPublicId?: string;
  employeePublicId?: string;
  memberId?: string;
  linkMaster?: { displayName: string; roleLabel?: string };
  sees: RepairProjectMemberSees;
};

export type RepairProjectCreateHandoutRow = {
  memberId: string;
  name: string;
  kind: "partner" | "link";
  parts: Array<{ stageL1Id: string; workIds: string[] }>;
  workerUrl: string | null;
};

export type RepairProjectCustomerPayload = {
  mode: "existing" | "new" | "later";
  kind?: WizardCustomerKind;
  title?: string;
  members?: Array<{ name: string; main?: boolean }>;
};

export type CreateRepairProjectBody = {
  calculatorAnswers: Record<string, unknown>;
  plan?: Record<string, unknown>;
  workIds: string[];
  name?: string;
  scope: RepairProjectScope;
  specializationKind: string;
  address?: string;
  workStartDate?: string;
  workFinishDate?: string;
  customer?: RepairProjectCustomerPayload;
  /** Завершение черновика мастера — тот же проект, ответ 200. */
  draftProjectId?: string;
  assignments?: CreateRepairProjectAssignment[];
};

/** PATCH /api/pro/repair-projects/:id — заказчик, адрес и сроки (nav-m1). */
export type PatchRepairProjectBody = {
  address?: string;
  workStartDate?: string;
  workFinishDate?: string;
  customer?: RepairProjectCustomerPayload;
};

export type CreateRepairProjectResponse = {
  id: string;
  name: string;
  handout?: RepairProjectCreateHandoutRow[];
};