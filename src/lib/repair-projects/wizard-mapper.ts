import {
  toApiCalculatorAnswers,
  toApiPlan,
} from "@/lib/repair-projects/wizard-api";
import type { RepairProjectRoute } from "@/lib/repair-projects/detail-types";
import {
  buildWizardCreateAssignments,
  hasWizardAssignments,
} from "@/lib/repair-projects/wizard-assignment-logic";
import type {
  CalculatorObjectAnswers,
  CreateRepairProjectBody,
  PatchRepairProjectBody,
  RepairCalculatorRef,
  RepairEstimateRequest,
  RepairEstimateResponse,
  RepairNavigatorRef,
  RepairNavigatorStage,
  RepairPlanBar,
  RepairProjectCustomerPayload,
  RepairWizardState,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";
import { durationRange, fmt } from "@/lib/repair-projects/format";

export const CUSTOM_CITY_ID = "__custom__";
export const LOCALITY_CAVEAT =
  "Для этого населённого пункта расчёт ориентировочный, по базовым ценам Краснодара. Местные цены могут отличаться.";

const strip = (s: string) => String(s || "").replace(/[\s\u00a0]+/g, " ").trim();

export function isLatestEstimateSeq(requestSeq: number, latestSeq: number): boolean {
  return requestSeq === latestSeq;
}

export function isCustomLocality(obj: Pick<CalculatorObjectAnswers, "city">): boolean {
  return obj.city === CUSTOM_CITY_ID;
}

export function validateLocalityName(raw: string): { ok: boolean; msg?: string; value?: string } {
  const value = strip(raw);
  if (value.length < 2) return { ok: false, msg: "Введите название от 2 символов" };
  if (value.length > 100) return { ok: false, msg: "Не больше 100 символов" };
  if (/[<>&]/.test(value)) return { ok: false, msg: "Недопустимые символы" };
  return { ok: true, value };
}

export function validateLocalityRegion(raw: string): { ok: boolean; msg?: string; value?: string } {
  const value = strip(raw);
  if (!value) return { ok: true, value: "" };
  if (value.length > 100) return { ok: false, msg: "Регион — не больше 100 символов" };
  if (/[<>&]/.test(value)) return { ok: false, msg: "Недопустимые символы" };
  return { ok: true, value };
}

export function cityStepValid(
  obj: CalculatorObjectAnswers,
  cities: RepairCalculatorRef["cities"],
): boolean {
  if (!obj.city) return false;
  if (isCustomLocality(obj)) {
    return validateLocalityName(obj.localityName).ok && validateLocalityRegion(obj.localityRegion).ok;
  }
  return cities.some((c) => c.id === obj.city);
}

export function displayCityLabel(
  obj: CalculatorObjectAnswers,
  cities: RepairCalculatorRef["cities"],
): string {
  if (isCustomLocality(obj)) {
    const n = strip(obj.localityName);
    const r = strip(obj.localityRegion);
    if (!n) return "Населённый пункт";
    return r ? `${n}, ${r}` : n;
  }
  return cities.find((x) => x.id === obj.city)?.label ?? "Краснодар";
}

export function freshCalculatorAnswers(): CalculatorObjectAnswers {
  return {
    objectType: null,
    city: "krasnodar",
    scope: "full",
    roomType: null,
    area: 60,
    rooms: 2,
    stage: null,
    segment: null,
    style: null,
    options: [],
    custom: [],
    customDraft: { label: "", sum: "", err: "" },
    furniture: "none",
    appliance: "none",
    localityName: "",
    localityRegion: "",
  };
}

export function workFinishDateForWizard(
  start: string,
  dmax: number,
  finishTouched: boolean,
  currentFinish: string,
): string {
  if (finishTouched) return currentFinish;
  if (!start) return "";
  const d = new Date(`${start}T12:00:00`);
  d.setDate(d.getDate() + Math.max(1, Math.round(dmax)));
  return d.toISOString().slice(0, 10);
}

export function freshWizardState(): RepairWizardState {
  return {
    draftProjectId: null,
    step: 1,
    q: 0,
    obj: freshCalculatorAnswers(),
    plan: { own: {}, items: {}, conds: {}, condsOwn: [], exclOff: [], exclOwn: [] },
    name: "",
    nameTouched: false,
    address: "",
    start: "",
    finish: "",
    finishTouched: false,
    scope: "whole",
    kind: "foreman",
    works: null,
    custMode: "existing",
    custKind: "person",
    clientAppealId: "",
    members: [{ name: "", main: true }],
    org: "",
    error: "",
    estimate: null,
    levelsOpen: false,
    planOpenStageId: null,
    planDraft: { label: "", sum: "", err: "" },
    condOpen: false,
    exclOpen: false,
    condDraft: { label: "", value: "", kind: "add-rub", err: "" },
    exclDraft: { text: "", err: "" },
    workAssignees: {},
    assigneeSees: {},
    linkMembers: {},
  };
}

export function objReady(obj: CalculatorObjectAnswers, cities: RepairCalculatorRef["cities"]): boolean {
  return !!(
    obj.objectType &&
    obj.stage &&
    obj.segment &&
    obj.area >= 10 &&
    cityStepValid(obj, cities) &&
    (obj.scope !== "room" || obj.roomType)
  );
}

/** Ответы готовы для превью comparison на вопросе «уровень» (без выбранного segment). */
export function objReadyForSegmentComparison(
  obj: CalculatorObjectAnswers,
  cities: RepairCalculatorRef["cities"],
): boolean {
  return !!(
    obj.objectType &&
    obj.stage &&
    obj.area >= 10 &&
    cityStepValid(obj, cities) &&
    (obj.scope !== "room" || obj.roomType)
  );
}

export function previewSegmentId(calc: RepairCalculatorRef): string | null {
  return calc.segments.find((s) => s.popular)?.id ?? calc.segments[0]?.id ?? null;
}

export function resolveWizardWorks(
  state: RepairWizardState,
  navigator: RepairNavigatorRef,
  calc: RepairCalculatorRef,
): Set<string> {
  return state.works ?? presetWorks(state, navigator, calc);
}

export const WIZARD_WORKS_EMPTY_ERROR =
  "Отметьте хотя бы одну работу, за которую отвечаете.";

export function validateWizardWorks(
  state: RepairWizardState,
  navigator: RepairNavigatorRef,
  calc: RepairCalculatorRef,
): string | null {
  if (resolveWizardWorks(state, navigator, calc).size === 0) {
    return WIZARD_WORKS_EMPTY_ERROR;
  }
  return null;
}

export type WizardQuestionId =
  | "type"
  | "scope"
  | "room"
  | "city"
  | "area"
  | "rooms"
  | "stage"
  | "segment"
  | "style"
  | "options"
  | "furn"
  | "appl";

export type WizardQuestionDef = {
  id: WizardQuestionId;
  optional?: boolean;
  auto?: boolean | ((obj: CalculatorObjectAnswers) => boolean);
  last?: boolean;
  when?: (obj: CalculatorObjectAnswers) => boolean;
};

export const WIZARD_QUESTIONS: WizardQuestionDef[] = [
  { id: "type", auto: true },
  { id: "scope", auto: true },
  { id: "room", auto: true, when: (o) => o.scope === "room" },
  { id: "city", auto: (o) => !isCustomLocality(o) },
  { id: "area" },
  { id: "rooms", auto: true, when: (o) => o.scope !== "room" },
  { id: "stage", auto: true },
  { id: "segment", auto: true },
  { id: "style", optional: true, auto: true },
  { id: "options", optional: true },
  { id: "furn", optional: true, auto: true },
  { id: "appl", optional: true, auto: true, last: true },
];

export function visibleWizardQuestions(obj: CalculatorObjectAnswers): WizardQuestionDef[] {
  return WIZARD_QUESTIONS.filter((q) => !q.when || q.when(obj));
}

export function questionAuto(q: WizardQuestionDef, obj: CalculatorObjectAnswers): boolean {
  if (typeof q.auto === "function") return q.auto(obj);
  return !!q.auto;
}

export function questionValid(
  q: WizardQuestionDef,
  obj: CalculatorObjectAnswers,
  cities: RepairCalculatorRef["cities"],
): boolean {
  switch (q.id) {
    case "type":
      return !!obj.objectType;
    case "scope":
      return !!obj.scope;
    case "room":
      return !!obj.roomType;
    case "city":
      return cityStepValid(obj, cities);
    case "area":
      return obj.area >= 10;
    case "rooms":
      return obj.rooms >= 1;
    case "stage":
      return !!obj.stage;
    case "segment":
      return !!obj.segment;
    default:
      return true;
  }
}

export function shouldAutoAdvanceQuestion(
  q: WizardQuestionDef,
  obj: CalculatorObjectAnswers,
  cities: RepairCalculatorRef["cities"],
  manualNav: boolean,
): boolean {
  if (manualNav) return false;
  return questionAuto(q, obj) && questionValid(q, obj, cities) && !q.last;
}

/** Кнопка «Далее» — как в прототипе: !auto || last || (ok && !autoAfterPick). */
export function shouldShowWqNextButton(
  q: WizardQuestionDef,
  obj: CalculatorObjectAnswers,
  cities: RepairCalculatorRef["cities"],
  autoAfterPick: boolean,
): boolean {
  const auto = questionAuto(q, obj);
  const ok = questionValid(q, obj, cities);
  const last = !!q.last;
  return !auto || last || (ok && !autoAfterPick);
}

export const WIZARD_NEW_CUSTOMER_ERROR =
  "Укажите имя заказчика или выберите «Добавлю позже».";

export function validateWizardCreate(state: RepairWizardState): string | null {
  if (state.custMode !== "new") return null;
  const hasMember = state.members.some((m) => m.name.trim());
  const hasOrg = state.org.trim().length > 0;
  if (state.custKind === "org") {
    if (!hasMember && !hasOrg) return WIZARD_NEW_CUSTOMER_ERROR;
    return null;
  }
  if (!hasMember) return WIZARD_NEW_CUSTOMER_ERROR;
  return null;
}

export const WIZARD_EXISTING_CLIENT_ERROR = "Выберите клиента из списка.";

/** Шаг «Для какого заказчика КП?» — без молчаливого выбора первого клиента. */
export function validateWizardOfferWho(
  state: RepairWizardState,
  clients: WizardClientOption[],
): string | null {
  if (state.custMode === "later") return null;
  if (state.custMode === "existing") {
    if (!state.clientAppealId || !clients.some((c) => c.appealId === state.clientAppealId)) {
      return WIZARD_EXISTING_CLIENT_ERROR;
    }
    return null;
  }
  if (state.custMode === "new") return validateWizardCreate(state);
  return null;
}

export function wizardStages(
  _obj: CalculatorObjectAnswers,
  navigator: RepairNavigatorRef,
): RepairNavigatorStage[] {
  return navigator.stages;
}

export function presetWorks(
  state: Pick<RepairWizardState, "scope" | "kind" | "obj">,
  navigator: RepairNavigatorRef,
  calc: RepairCalculatorRef,
): Set<string> {
  const kind = calc.kinds[state.kind];
  const allowed = new Set(
    wizardStages(state.obj, navigator).flatMap((st) => st.works.map((w) => w.id)),
  );
  if (state.scope === "whole") return allowed;
  return new Set((kind?.works ?? []).filter((id) => allowed.has(id)));
}

export function defaultSpecializationKind(calc: RepairCalculatorRef): string {
  if (calc.kinds.foreman) return "foreman";
  return Object.keys(calc.kinds)[0] ?? "foreman";
}

export function sumPickedStageTotals(
  planBars: RepairPlanBar[],
  stages: RepairNavigatorStage[],
  works: Set<string>,
): number {
  return stages
    .filter((st) => st.works.some((w) => works.has(w.id)))
    .reduce((acc, st) => acc + (planBars.find((b) => b.id === st.id)?.total ?? 0), 0);
}

export function objName(
  obj: CalculatorObjectAnswers,
  cities: RepairCalculatorRef["cities"],
  rooms?: RepairCalculatorRef["rooms"],
): string {
  const city = displayCityLabel(obj, cities);
  if (obj.scope === "room" && obj.roomType) {
    const roomLabel = rooms?.find((r) => r.id === obj.roomType)?.label ?? obj.roomType;
    return `${roomLabel} · ${city}`;
  }
  const kind = obj.objectType?.startsWith("house")
    ? "Дом"
    : obj.objectType === "commercial"
      ? "Помещение"
      : "Квартира";
  return `${kind} ${fmt(obj.area)} м² · ${city}`;
}

export function buildCalculatorAnswers(state: RepairWizardState): CalculatorObjectAnswers {
  const customOn = state.obj.custom.filter((c) => c.on);
  return {
    ...state.obj,
    options: [...state.obj.options],
    custom: customOn.map((c) => ({ ...c })),
    customDraft: { label: "", sum: "", err: "" },
    localityName: isCustomLocality(state.obj) ? strip(state.obj.localityName) : "",
    localityRegion: isCustomLocality(state.obj) ? strip(state.obj.localityRegion) : "",
  };
}

export type EstimateFetchMode = "none" | "segment-preview" | "full";

export function resolveEstimateRequestMode(
  state: RepairWizardState,
  calc: RepairCalculatorRef,
  step: RepairWizardState["step"],
): EstimateFetchMode {
  if (
    step === 1 &&
    !state.obj.segment &&
    objReadyForSegmentComparison(state.obj, calc.cities)
  ) {
    return "segment-preview";
  }
  if (objReady(state.obj, calc.cities)) return "full";
  return "none";
}

export function buildEstimateDepsKey(
  state: RepairWizardState,
  calc: RepairCalculatorRef,
  step: RepairWizardState["step"],
): string {
  const mode = resolveEstimateRequestMode(state, calc, step);
  if (mode === "none") return "";
  return JSON.stringify({
    mode,
    selectedSegment: state.obj.segment,
    request: buildEstimateRequest(state, calc, {
      segmentFallback: mode === "segment-preview",
    }),
  });
}

export function buildEstimateRequestByMode(
  state: RepairWizardState,
  calc: RepairCalculatorRef,
  mode: EstimateFetchMode,
): RepairEstimateRequest {
  return buildEstimateRequest(state, calc, {
    segmentFallback: mode === "segment-preview",
  });
}

export function buildEstimateRequest(
  state: RepairWizardState,
  calc: RepairCalculatorRef,
  options?: { segmentFallback?: boolean },
): RepairEstimateRequest {
  let answersObj = buildCalculatorAnswers(state);
  if (options?.segmentFallback && !answersObj.segment) {
    const fallback = previewSegmentId(calc);
    if (fallback) answersObj = { ...answersObj, segment: fallback };
  }
  const answers = toApiCalculatorAnswers(
    answersObj,
    calc.locality?.otherCityId ?? "other",
  );
  const hasPlan =
    Object.keys(state.plan.own).length > 0 ||
    Object.keys(state.plan.items).length > 0 ||
    Object.keys(state.plan.conds).length > 0 ||
    state.plan.condsOwn.length > 0 ||
    state.plan.exclOff.length > 0 ||
    state.plan.exclOwn.length > 0;
  return {
    calculatorAnswers: answers,
    ...(hasPlan ? { plan: toApiPlan(state.plan) } : {}),
  };
}

export function buildCustomerPayload(
  fields: Pick<
    RepairWizardState,
    "custMode" | "custKind" | "members" | "org" | "clientAppealId"
  >,
  clientLabel: string,
): RepairProjectCustomerPayload | undefined {
  if (fields.custMode === "later") {
    return { mode: "later" };
  }
  if (fields.custMode === "new") {
    const members = fields.members
      .map((m) => ({ name: m.name.trim(), main: m.main }))
      .filter((m) => m.name);
    if (members.length && !members.some((m) => m.main)) members[0]!.main = true;
    if (fields.custKind === "org" && fields.org.trim()) {
      const title = fields.org.trim();
      return {
        mode: "new",
        kind: "org",
        title,
        members: members.length ? members : [{ name: title, main: true }],
      };
    }
    if (members.length) {
      const title = members.map((m) => m.name).join(", ");
      return {
        mode: "new",
        kind: fields.custKind === "group" && members.length < 2 ? "person" : fields.custKind,
        title,
        members,
      };
    }
    return undefined;
  }
  if (fields.custMode === "existing" && clientLabel.trim()) {
    const title = clientLabel.trim();
    return {
      mode: "existing",
      kind: "person",
      title,
      members: [{ name: title, main: true }],
    };
  }
  return undefined;
}

export function buildPatchProjectCustomerBody(
  fields: Pick<
    RepairWizardState,
    "custMode" | "custKind" | "members" | "org" | "clientAppealId" | "address" | "start" | "finish"
  >,
  clientLabel: string,
): PatchRepairProjectBody {
  const body: PatchRepairProjectBody = {};
  const trimmedAddress = fields.address.trim();
  if (trimmedAddress) body.address = trimmedAddress;
  if (fields.start) body.workStartDate = fields.start;
  if (fields.finish) body.workFinishDate = fields.finish;
  const customer = buildCustomerPayload(fields, clientLabel);
  if (customer) body.customer = customer;
  return body;
}

export function validateAddProjectCustomer(
  fields: Pick<
    RepairWizardState,
    "custMode" | "custKind" | "members" | "org" | "clientAppealId"
  >,
  clientLabel: string,
): string | null {
  if (fields.custMode === "existing") {
    if (!fields.clientAppealId || !clientLabel.trim()) {
      return "Выберите клиента из списка.";
    }
    return null;
  }
  if (fields.custMode === "new") {
    return validateWizardCreate(fields as RepairWizardState);
  }
  return "Выберите заказчика или создайте нового.";
}

export function routeToCalculatorObjectAnswers(route: RepairProjectRoute): CalculatorObjectAnswers {
  const obj = route.obj;
  return {
    objectType: obj.objectType,
    city: obj.city,
    scope: route.roomScope === "room" ? "room" : "full",
    roomType: route.roomType,
    area: route.area,
    rooms: typeof obj.rooms === "number" ? obj.rooms : 2,
    stage: (obj.stage as string | undefined) ?? null,
    segment: obj.segment ?? null,
    style: (obj.style as string | undefined) ?? null,
    options: Array.isArray(obj.options) ? (obj.options as string[]) : [],
    custom: [],
    customDraft: { label: "", sum: "", err: "" },
    furniture: "none",
    appliance: "none",
    localityName: obj.localityName ?? "",
    localityRegion: obj.localityRegion ?? "",
  };
}

const EMPTY_PLAN_EDITS: RepairWizardState["plan"] = {
  own: {},
  items: {},
  conds: {},
  condsOwn: [],
  exclOff: [],
  exclOwn: [],
};

/** Минимальный estimate для WizardStepCustomer на уже созданном проекте. */
export function routeToCustomerWizardEstimate(
  route: RepairProjectRoute,
  calc: RepairCalculatorRef,
): RepairEstimateResponse {
  const input = routeToCalculatorObjectAnswers(route);
  const dmin = route.estimate.dmin;
  const dmax = route.estimate.dmax;
  const placeLabel = displayCityLabel(input, calc.cities);
  return {
    input,
    total: route.estimateTotal,
    extra: 0,
    min: route.estimate.min ?? route.estimateTotal,
    max: route.estimate.max ?? route.estimateTotal,
    works: 0,
    materials: 0,
    options: 0,
    perM2: 0,
    furniture: 0,
    appliance: 0,
    turnkey: route.estimateTotal,
    reserve: 0,
    reservePercent: calc.reservePercent,
    factors: [],
    exclusions: [],
    comparison: [],
    dmin,
    dmax,
    breakdown: [],
    segment: "",
    planDelta: 0,
    stageDelta: 0,
    condSum: 0,
    displayTotal: route.estimateTotal,
    planChanged: false,
    planTouched: false,
    plan: EMPTY_PLAN_EDITS,
    planBars: [],
    condRows: [],
    exclRows: [],
    summary: {
      reserve: 0,
      perM2: 0,
      turnkey: route.estimateTotal,
      durationLabel: durationRange(dmin, dmax),
    },
    defaultName: route.name,
    objectSummary: route.name,
    placeLabel,
  };
}

export function initialAddCustomerFields(route: RepairProjectRoute): Pick<
  RepairWizardState,
  | "custMode"
  | "custKind"
  | "clientAppealId"
  | "members"
  | "org"
  | "address"
  | "start"
  | "finish"
  | "finishTouched"
  | "error"
> {
  return {
    custMode: "existing",
    custKind: "person",
    clientAppealId: "",
    members: [{ name: "", main: true }],
    org: "",
    address: route.address ?? "",
    start: route.start ?? "",
    finish: route.finish ?? "",
    finishTouched: Boolean(route.finish),
    error: "",
  };
}

export function buildCreatePayload(
  state: RepairWizardState,
  calc: RepairCalculatorRef,
  navigator: RepairNavigatorRef,
  clientLabel: string,
): CreateRepairProjectBody {
  const works = [...resolveWizardWorks(state, navigator, calc)];
  const body: CreateRepairProjectBody = {
    calculatorAnswers: buildEstimateRequest(state, calc).calculatorAnswers,
    plan: toApiPlan(state.plan),
    scope: state.scope,
    specializationKind: state.kind,
    workIds: works,
    address: state.address.trim() || undefined,
    workStartDate: state.start || undefined,
    workFinishDate: state.finish || undefined,
  };
  if (state.nameTouched && state.name.trim()) body.name = state.name.trim();

  const customer = buildCustomerPayload(state, clientLabel);
  if (customer) body.customer = customer;

  if (hasWizardAssignments(state.workAssignees)) {
    body.assignments = buildWizardCreateAssignments(
      works,
      state.workAssignees,
      state.assigneeSees,
      state.linkMembers,
    );
  }

  return body;
}

export function wizardClientLabel(row: {
  appealTitle?: string | null;
  clientName?: string | null;
  clientDisplayName?: string | null;
}): string {
  return (
    row.appealTitle?.trim() ||
    row.clientDisplayName?.trim() ||
    row.clientName?.trim() ||
    "Без названия"
  );
}

export function mapAppealsToWizardClients(
  rows: Array<{
    id: string;
    appealTitle?: string | null;
    clientName?: string | null;
    clientDisplayName?: string | null;
  }>,
): WizardClientOption[] {
  return rows.map((row) => ({
    appealId: row.id,
    label: wizardClientLabel(row),
  }));
}