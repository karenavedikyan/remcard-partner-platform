import type { RepairProjectCustomer, RepairProjectRoute } from "@/lib/repair-projects/detail-types";
import type {
  RepairCalcLine,
  RepairCalcLineKind,
  RepairCalcManualLine,
  RepairCalcOver,
  RepairCalcSource,
  RepairCalcStatus,
  RepairProjectCalcDto,
  RepairProjectCalcRefOption,
} from "@/lib/repair-projects/calc-types";
import { fmt, formatIsoDateRu, pluralRu } from "@/lib/repair-projects/format";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

export const CALC_STATUS: Record<
  RepairCalcStatus,
  { label: string; tone: "" | "accent" | "good" }
> = {
  draft: { label: "Черновик", tone: "" },
  sent: { label: "У заказчика", tone: "accent" },
  accepted: { label: "Согласовано", tone: "good" },
  changes: { label: "Нужны правки", tone: "accent" },
};

export const CALC_SOURCE_LABEL: Record<RepairCalcSource, string> = {
  calc: "По калькулятору",
  own: "Свой расчёт",
  manual: "Смета вручную",
};

const FIELD_LABELS: Record<string, [string, string?]> = {
  area: ["Площадь", "м²"],
  rooms: ["Комнат"],
  level: ["Уровень отделки"],
  length: ["Длина", "м"],
  width: ["Ширина", "м"],
  height: ["Высота", "м"],
};

const LEVEL_LABELS: Record<string, string> = {
  eco: "Эконом",
  std: "Стандарт",
  lux: "Комфорт",
};

export function parseCalcDecimal(raw: string): number {
  const v = Number(String(raw).trim().replace(",", "."));
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, v);
}

export function formatCalcNum(n: number): string {
  return fmt(n);
}

export function calcSum(
  lines: Array<Pick<RepairCalcLine | RepairCalcManualLine, "k" | "qty" | "price">>,
  kind?: RepairCalcLineKind,
): number {
  return lines
    .filter((l) => !kind || l.k === kind)
    .reduce((a, l) => a + Math.round(l.qty * l.price), 0);
}

export function calcLineRowSum(qty: number, price: number): number {
  return Math.round(qty * price);
}

export function calcGroupMeta(
  lines: RepairCalcLine[],
  kind: RepairCalcLineKind,
  own: boolean,
  manual: boolean,
): string {
  const rows = lines.filter((x) => x.k === kind);
  if (!rows.length) return "строк пока нет";
  const changed = rows.filter(
    (x) => own && !manual && x.base != null && (x.qty !== x.base || x.price !== x.basePrice),
  ).length;
  const base = `${rows.length} ${pluralRu(rows.length, "позиция", "позиции", "позиций")}`;
  if (!changed) return base;
  return `${base} · ${changed} ${pluralRu(changed, "изменена", "изменены", "изменено")}`;
}

export function stageNameForCalc(
  stageL1Id: string,
  r: RepairProjectRoute,
  navigator: RepairNavigatorRef,
): string {
  const row = r.stages.find((s) => s.stageL1Id === stageL1Id);
  if (row?.name) return row.name;
  return navigator.stages.find((s) => s.id === stageL1Id)?.title ?? stageL1Id;
}

export function projectLeadDisplayName(r: RepairProjectRoute): string | null {
  const lead = r.members.find((m) => m.role === "lead");
  return lead?.displayName ?? null;
}

export function projectHasCustomer(customer: RepairProjectCustomer | null): boolean {
  if (!customer) return false;
  if (customer.title?.trim()) return true;
  return customer.members.length > 0;
}

export function calcInputFieldLabel(key: string): [string, string?] {
  return FIELD_LABELS[key] ?? [key, undefined];
}

export function levelOptionLabel(key: string): string {
  return LEVEL_LABELS[key] ?? key;
}

export function inputKeysForCalc(calc: RepairProjectCalcDto): string[] {
  return Object.keys(calc.inputs);
}

export function calcInputFieldsFromOption(option: RepairProjectCalcRefOption | null): string[] {
  if (!option) return ["area", "rooms", "level"];
  return Object.keys(option.defaultInputs);
}

export function sayAfterCalcVersion(savedVersion: number, nextVersion: number): string {
  return `Сохранена версия ${savedVersion}. Сейчас вы работаете с версией ${nextVersion}.`;
}

export function sayAfterCalcSend(isLead: boolean, hasCustomer: boolean, leadName: string | null): string {
  if (!isLead) {
    const dat = leadName ? leadName.split(" ")[0] + "у" : "ведущему";
    return `Расчёт передан ${dat}. Он включит его в общую смету.`;
  }
  if (hasCustomer) {
    return "Расчёт отправлен заказчику. Он может согласовать его или попросить правки.";
  }
  return "Расчёт готов к отправке. Добавьте заказчика на вкладке «Команда».";
}

export function sayAfterSendEstimate(
  isLead: boolean,
  hasCustomer: boolean,
  leadName: string | null,
): string {
  if (!isLead) {
    const dat = leadName ? leadName.split(" ")[0] + "у" : "ведущему";
    return `Смета передана ${dat}. Передача сохранена как версия.`;
  }
  if (hasCustomer) {
    return "Смета отправлена заказчику. Отправка сохранена как версия.";
  }
  return "Добавьте заказчика, чтобы отправить смету.";
}

export function sayAfterLineAdd(name: string): string {
  return `Добавлено: ${name}.`;
}

export function sayCalcRestore(): string {
  return "Вернули расчёт калькулятора.";
}

export function sayCalcReset(): string {
  return "Вернули значения калькулятора.";
}

export function sayCalcReplace(): string {
  return "Расчёт калькулятора убран. Внесите свои материалы и работы.";
}

export function formatVersionHistoryDate(iso: string): string {
  return formatIsoDateRu(iso.slice(0, 10)) ?? iso.slice(0, 10);
}

export function applyLineFieldPatch(
  calc: RepairProjectCalcDto,
  lineIndex: number,
  field: "qty" | "price",
  value: number,
): PatchCalcState {
  const lines = calc.lines;
  const line = lines[lineIndex];
  if (!line) return { over: calc.over, extra: calc.extra, lines: null };

  if (calc.source === "manual") {
    const next = manualLinesFromDto(calc);
    const row = next[lineIndex];
    if (!row) return { over: calc.over, extra: calc.extra, lines: null };
    next[lineIndex] = { ...row, [field]: value };
    return { over: calc.over, extra: calc.extra, lines: next };
  }

  if (line.n != null) {
    const key = String(line.n);
    const over: RepairCalcOver = { ...calc.over, [key]: { ...(calc.over[key] ?? {}), [field]: value } };
    return { over, extra: calc.extra, lines: null };
  }

  const templateCount = lines.filter((l) => l.n != null).length;
  const extraIndex = lineIndex - templateCount;
  if (extraIndex < 0) return { over: calc.over, extra: calc.extra, lines: null };
  const extra = [...calc.extra];
  const row = extra[extraIndex];
  if (!row) return { over: calc.over, extra: calc.extra, lines: null };
  extra[extraIndex] = { ...row, [field]: value };
  return { over: calc.over, extra, lines: null };
}

export type PatchCalcState = {
  over: RepairCalcOver;
  extra: RepairCalcManualLine[];
  lines: RepairCalcManualLine[] | null;
};

function manualLinesFromDto(calc: RepairProjectCalcDto): RepairCalcManualLine[] {
  return calc.lines.map((l) => ({
    k: l.k,
    name: l.name,
    unit: l.unit,
    qty: l.qty,
    price: l.price,
  }));
}

export function appendManualLine(
  calc: RepairProjectCalcDto,
  kind: RepairCalcLineKind,
  line: RepairCalcManualLine,
): { extra: RepairCalcManualLine[]; lines: RepairCalcManualLine[] | null } {
  if (calc.source === "manual") {
    const lines = [...manualLinesFromDto(calc), line];
    return { extra: calc.extra, lines };
  }
  return { extra: [...calc.extra, line], lines: null };
}

export function removeOwnLine(
  calc: RepairProjectCalcDto,
  lineIndex: number,
): { extra: RepairCalcManualLine[]; lines: RepairCalcManualLine[] | null } | null {
  const line = calc.lines[lineIndex];
  if (!line) return null;
  if (calc.source === "manual") {
    const lines = manualLinesFromDto(calc);
    lines.splice(lineIndex, 1);
    return { extra: calc.extra, lines };
  }
  if (line.n == null) {
    const templateCount = calc.lines.filter((l) => l.n != null).length;
    const extraIndex = lineIndex - templateCount;
    if (extraIndex < 0) return null;
    const extra = calc.extra.filter((_, i) => i !== extraIndex);
    return { extra, lines: null };
  }
  return null;
}

export function isCalcLocked(calc: RepairProjectCalcDto): boolean {
  return calc.status === "accepted";
}

export function calcOwnMode(calc: RepairProjectCalcDto): boolean {
  return calc.source !== "calc";
}

export function pickGroupsForAddDialog(
  r: RepairProjectRoute,
  navigator: RepairNavigatorRef,
  ref: { works: Array<{ id: string; name: string; stageL1Id: string; calc: string[] }>; calcs: Record<string, string> },
): Array<{
  stageL1Id: string;
  stageName: string;
  works: Array<{ id: string; name: string; calcIds: string[] }>;
}> {
  return r.stages.map((st) => {
    const stageName =
      st.name ||
      (navigator.stages.find((s) => s.id === st.stageL1Id)?.title ?? st.stageL1Id);
    const worksOnStage = ref.works.filter((w) => w.stageL1Id === st.stageL1Id);
    const works = worksOnStage.map((w) => ({
      id: w.id,
      name: w.name,
      calcIds: w.calc ?? [],
    }));
    return { stageL1Id: st.stageL1Id, stageName, works };
  });
}