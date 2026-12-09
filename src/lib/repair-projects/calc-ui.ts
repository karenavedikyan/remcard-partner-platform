import type { RepairProjectCustomer, RepairProjectRoute } from "@/lib/repair-projects/detail-types";
import type {
  CalcInputFieldDto,
  RepairCalcLine,
  RepairCalcLineKind,
  RepairCalcSource,
  RepairCalcStatus,
  RepairProjectCalcDto,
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

/** Справочная строка калькулятора (не входит в итог) — в DTO отдельного флага нет, см. API.md. */
export function isReferenceCalcLine(line: RepairCalcLine, manual: boolean): boolean {
  if (manual) return false;
  return line.price === 0 && line.basePrice === 0;
}

export function calcInputFieldDisplayLabel(field: Pick<CalcInputFieldDto, "label" | "unit" | "kind">): string {
  const { label, unit, kind } = field;
  if (!unit?.trim() || kind !== "number") return label;
  const u = unit.trim();
  if (label.includes(u)) return label;
  return `${label}, ${u}`;
}

export function calcGroupMeta(
  lines: RepairCalcLine[],
  kind: RepairCalcLineKind,
  own: boolean,
  manual: boolean,
  hasWorks = true,
): string {
  const rows = lines.filter((x) => x.k === kind && !isReferenceCalcLine(x, manual));
  if (!rows.length) {
    if (kind === "w" && hasWorks === false) return "";
    return "строк пока нет";
  }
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
  return r.members.find((m) => m.role === "lead")?.displayName ?? null;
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
  if (calc.inputFields?.length) return calc.inputFields.map((f) => f.key);
  return Object.keys(calc.inputs);
}

export function calcInputFieldsForForm(calc: RepairProjectCalcDto): CalcInputFieldDto[] {
  if (calc.inputFields?.length) return calc.inputFields;
  return Object.keys(calc.inputs).map((key) => {
    const [label, unit] = calcInputFieldLabel(key);
    const raw = calc.inputs[key];
    if (key === "level") {
      return {
        key,
        label,
        kind: "select" as const,
        default: String(raw ?? "std"),
        options: [
          { value: "eco", label: levelOptionLabel("eco") },
          { value: "std", label: levelOptionLabel("std") },
          { value: "lux", label: levelOptionLabel("lux") },
        ],
      };
    }
    return {
      key,
      label,
      kind: "number" as const,
      unit,
      default: raw ?? "",
    };
  });
}

export function sayAfterCalcVersion(savedVersion: number, nextVersion: number): string {
  return `Сохранена версия ${savedVersion}. Сейчас вы работаете с версией ${nextVersion}.`;
}

export function sayAfterCalcSend(isLead: boolean, hasCustomer: boolean, leadName: string | null): string {
  if (!isLead) {
    const dat = leadName ? `${leadName.split(" ")[0]}у` : "ведущему";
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
    const dat = leadName ? `${leadName.split(" ")[0]}у` : "ведущему";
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

export const SAY_CALC_RESTORE = "Вернули расчёт калькулятора.";
export const SAY_CALC_RESET = "Вернули значения калькулятора.";
export const SAY_CALC_REPLACE = "Расчёт калькулятора убран. Внесите свои материалы и работы.";

export function sayAfterCalcApplyRates(hit: number): string {
  return hit
    ? `Подставили ваши расценки: ${hit} ${pluralRu(hit, "строка", "строки", "строк")}.`
    : "Совпадений с «Моими расценками» нет. Добавьте расценки на эти работы.";
}

export function formatVersionHistoryDate(iso: string): string {
  return formatIsoDateRu(iso.slice(0, 10)) ?? iso.slice(0, 10);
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
  ref: { works: Array<{ id: string; name: string; stageL1Id: string; calc: string[] }> },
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