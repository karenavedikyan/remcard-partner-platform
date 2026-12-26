import { num, plural } from "@/lib/partner-1c-catalog/text";
import type {
  TrimCatalogDoorWire,
  TrimKitOnecDoorWire,
  TrimKitSource,
  TrimKitStatus,
  TrimKitWire,
  TrimKitsOnecWire,
} from "./types";

export function oneCTrimDoorKeys(oneC: TrimKitsOnecWire | undefined): Set<string> {
  return new Set(oneC?.doors.map((d) => d.key) ?? []);
}

export function trimOnecDoorTitle(door: TrimKitOnecDoorWire): string {
  return `${door.name}, ${door.color.toLocaleLowerCase("ru")}`;
}

export function formatTrimOnecPrice(price: number): string {
  return `${num(price)} ₽`;
}

export function trimOnecDoorItemCountLabel(count: number): string {
  return trimKitPositionCountLabel(count);
}

export function trimKitPathLabel(path: string[]): string {
  return path.filter(Boolean).join(" › ");
}

export function trimKitSourceLabel(source: TrimKitSource): string {
  if (source === "1c") return "1С";
  if (source === "file") return "файл";
  return "ручной ввод";
}

export function trimKitPositionCountLabel(count: number): string {
  const word = plural(count, "позиция", "позиции", "позиций");
  return `${count} ${word}`;
}

export type TrimKitStatusPresentation = {
  text: string;
  tone: "" | "good" | "accent";
};

export function trimKitStatusPresentation(kit: TrimKitWire): TrimKitStatusPresentation {
  if (kit.status === "check") {
    return { text: "Проверьте", tone: "accent" };
  }
  if (kit.status === "confirmed" && !kit.doorKeys.length) {
    return { text: "Без дверей", tone: "" };
  }
  if (kit.status === "auto") {
    return { text: "Найдено точно", tone: "good" };
  }
  return { text: "Подтверждено вами", tone: "good" };
}

export function trimDoorLine(d: TrimCatalogDoorWire): string {
  return `${d.name}, ${d.color.toLocaleLowerCase("ru")}`;
}

export function trimKitDoorSummary(
  doorKeys: string[],
  doorsByKey: Map<string, TrimCatalogDoorWire>,
): string {
  if (!doorKeys.length) return "Двери не выбраны";
  return doorKeys
    .map((key) => {
      const d = doorsByKey.get(key);
      return d ? trimDoorLine(d) : key;
    })
    .join("; ");
}

export function trimKitItemsLine(kit: TrimKitWire): string {
  return kit.items.map((it) => it.name).join(" · ");
}

export function sortTrimKitsForList(kits: TrimKitWire[]): TrimKitWire[] {
  const check = kits.filter((k) => k.status === "check");
  const rest = kits.filter((k) => k.status !== "check");
  return [...check, ...rest];
}

export function linkedTrimDoorKeys(kits: TrimKitWire[]): Set<string> {
  const out = new Set<string>();
  for (const k of kits) {
    if (k.status === "check") continue;
    for (const key of k.doorKeys) out.add(key);
  }
  return out;
}

export function doorsWithoutOnecTrim(
  doors: TrimCatalogDoorWire[],
  oneCKeys: Set<string>,
): TrimCatalogDoorWire[] {
  return doors.filter((d) => !oneCKeys.has(d.key));
}

export function initialTrimKitDoorSelection(kit: TrimKitWire): string[] {
  if (kit.status === "check" && kit.suggestedDoorKeys.length) {
    return [...kit.suggestedDoorKeys];
  }
  return [...kit.doorKeys];
}

export function sortDoorsForKitEditor(
  doors: TrimCatalogDoorWire[],
  selected: Set<string>,
): TrimCatalogDoorWire[] {
  return [...doors].sort((a, b) => {
    const aSel = selected.has(a.key) ? 1 : 0;
    const bSel = selected.has(b.key) ? 1 : 0;
    return bSel - aSel;
  });
}