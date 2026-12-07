import type {
  CalculatorObjectAnswers,
  CreateRepairProjectBody,
  RepairCalculatorRef,
  RepairEstimateRequest,
  RepairNavigatorRef,
  RepairNavigatorStage,
  RepairWizardState,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";
import { fmt } from "@/lib/repair-projects/format";

export const CUSTOM_CITY_ID = "__custom__";
export const LOCALITY_CAVEAT =
  "Для этого населённого пункта расчёт ориентировочный, по базовым ценам Краснодара. Местные цены могут отличаться.";

const strip = (s: string) => String(s || "").replace(/[\s\u00a0]+/g, " ").trim();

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

export function freshWizardState(): RepairWizardState {
  return {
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

export function objStageIds(
  obj: CalculatorObjectAnswers,
  navigator: RepairNavigatorRef,
): Set<string> {
  const roomList =
    obj.scope === "room" && obj.roomType ? navigator.roomStages[obj.roomType] ?? [] : null;
  return new Set(
    navigator.stagesL1
      .filter(
        (s) =>
          obj.objectType &&
          s.applicableTo.includes(obj.objectType) &&
          (obj.scope !== "room" || !obj.roomType || roomList?.includes(s.id)),
      )
      .map((s) => s.id),
  );
}

export function wizardStages(
  obj: CalculatorObjectAnswers,
  navigator: RepairNavigatorRef,
): RepairNavigatorStage[] {
  const ids = objStageIds(obj, navigator);
  return navigator.stages.filter((st) => ids.has(st.id));
}

export function presetWorks(
  state: Pick<RepairWizardState, "scope" | "kind" | "obj">,
  navigator: RepairNavigatorRef,
): Set<string> {
  const kind = navigator.kinds[state.kind];
  const allowed = new Set(
    wizardStages(state.obj, navigator).flatMap((st) => st.works.map((w) => w.id)),
  );
  if (state.scope === "whole") return allowed;
  return new Set((kind?.works ?? []).filter((id) => allowed.has(id)));
}

export function defaultSpecializationKind(navigator: RepairNavigatorRef): string {
  const entry = Object.entries(navigator.kinds).find(([, v]) => v.default);
  return entry?.[0] ?? "foreman";
}

export function objName(obj: CalculatorObjectAnswers, cities: RepairCalculatorRef["cities"]): string {
  const city = displayCityLabel(obj, cities);
  const kind =
    obj.scope === "room" && obj.roomType
      ? "Комната"
      : obj.objectType?.startsWith("house")
        ? "Дом"
        : obj.objectType === "commercial"
          ? "Помещение"
          : "Квартира";
  if (obj.scope === "room") return `${kind} · ${city}`;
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

export function buildEstimateRequest(state: RepairWizardState): RepairEstimateRequest {
  return {
    answers: buildCalculatorAnswers(state),
    plan: {
      own: { ...state.plan.own },
      items: Object.fromEntries(
        Object.entries(state.plan.items).map(([k, v]) => [k, v.map((x) => ({ ...x }))]),
      ),
      conds: { ...state.plan.conds },
      condsOwn: state.plan.condsOwn.map((c) => ({ ...c })),
      exclOff: [...state.plan.exclOff],
      exclOwn: [...state.plan.exclOwn],
    },
  };
}

export function buildCreatePayload(state: RepairWizardState): CreateRepairProjectBody {
  const name = state.nameTouched && state.name.trim() ? state.name.trim() : "";
  const works = state.works ? [...state.works] : [];
  let customer: CreateRepairProjectBody["customer"];
  if (state.custMode === "later") {
    customer = { mode: "later" };
  } else if (state.custMode === "existing") {
    customer = { mode: "existing", appealId: state.clientAppealId };
  } else {
    const members = state.members
      .map((m) => ({ name: m.name.trim(), main: m.main }))
      .filter((m) => m.name);
    if (members.length && !members.some((m) => m.main)) members[0]!.main = true;
    const title =
      state.custKind === "org"
        ? state.org.trim() || "Организация"
        : members.map((m) => m.name).join(", ") || "Заказчик";
    customer = {
      mode: "new",
      kind: state.custKind === "group" && members.length < 2 ? "person" : state.custKind,
      title,
      members: members.length ? members : [{ name: title, main: true }],
    };
  }

  return {
    name,
    calculatorAnswers: buildCalculatorAnswers(state),
    plan: buildEstimateRequest(state).plan,
    projectScope: state.scope,
    specializationKind: state.kind,
    workIds: works,
    customer,
    address: state.address.trim() || undefined,
    startDate: state.start || undefined,
    finishDate: state.finish || undefined,
  };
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