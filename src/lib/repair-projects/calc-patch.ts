import type {
  RepairCalcManualLine,
  RepairCalcOver,
  RepairProjectCalcDto,
} from "@/lib/repair-projects/calc-types";
import type { RepairCalcLineKind } from "@/lib/repair-projects/calc-types";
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
    const over: RepairCalcOver = {
      ...calc.over,
      [key]: { ...(calc.over[key] ?? {}), [field]: value },
    };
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

export function appendManualLine(
  calc: RepairProjectCalcDto,
  kind: RepairCalcLineKind,
  line: RepairCalcManualLine,
): { extra: RepairCalcManualLine[]; lines: RepairCalcManualLine[] | null } {
  if (calc.source === "manual") {
    return { extra: calc.extra, lines: [...manualLinesFromDto(calc), line] };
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
    return { extra: calc.extra.filter((_, i) => i !== extraIndex), lines: null };
  }
  return null;
}