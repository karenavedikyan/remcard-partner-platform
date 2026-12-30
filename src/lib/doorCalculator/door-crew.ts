import type { DoorServiceRow } from '@/lib/doorCalculator/services';
import { parsePurchaseUnitDraft } from '@/lib/doorCalculator/door-purchase';

export type DoorCrewLine = {
  k: string;
  draftKey: string;
  name: string;
  qty: number;
  unit: string;
  draftPay: string;
  effectivePay: number | null;
  lineSum: number | null;
};

export function formatDoorCrewQty(qty: number, unit: string): string {
  const raw = Number.isInteger(qty) ? String(qty) : String(qty).replace('.', ',');
  const u = unit.trim();
  return u ? `${raw} ${u}` : raw;
}

export function buildDoorCrewLines(
  rows: DoorServiceRow[],
  draftByKey: Record<string, string>,
): DoorCrewLine[] {
  return rows.map((row) => {
    const draftKey = row.id;
    const hasDraft = Object.prototype.hasOwnProperty.call(draftByKey, draftKey);
    const draftPay = hasDraft ? String(draftByKey[draftKey] ?? '') : '';
    const fromDraft = draftPay.trim() ? parsePurchaseUnitDraft(draftPay) : null;
    const effectivePay = hasDraft ? (draftPay.trim() === '' ? null : fromDraft) : null;
    const lineSum = effectivePay == null ? null : row.qty * effectivePay;
    return {
      k: row.id,
      draftKey,
      name: row.name,
      qty: row.qty,
      unit: row.unit,
      draftPay,
      effectivePay,
      lineSum,
    };
  });
}

export function doorCrewTotals(lines: DoorCrewLine[]): {
  total: number;
  pricedCount: number;
  unpricedCount: number;
} {
  let total = 0;
  let pricedCount = 0;
  let unpricedCount = 0;
  for (const line of lines) {
    if (line.effectivePay == null) {
      unpricedCount += 1;
      continue;
    }
    pricedCount += 1;
    total += line.lineSum ?? line.qty * line.effectivePay;
  }
  return { total: Math.round(total), pricedCount, unpricedCount };
}

export function crewTaskCopyText(lines: DoorCrewLine[]): string {
  if (!lines.length) return '';
  const body = lines
    .map((line) => {
      const vol = formatDoorCrewQty(line.qty, line.unit);
      const pay =
        line.effectivePay == null
          ? '—'
          : `${Math.round(line.effectivePay).toLocaleString('ru-RU')} ₽`;
      return `${line.name}\t${vol}\t${pay}`;
    })
    .join('\n');
  const { total } = doorCrewTotals(lines);
  return `Задание монтажникам\n${body}\nИтого: ${total.toLocaleString('ru-RU')} ₽`;
}