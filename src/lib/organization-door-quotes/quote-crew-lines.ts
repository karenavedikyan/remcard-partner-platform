import type { DoorCrewLine } from '@/lib/doorCalculator/door-crew';

export type DoorQuoteStateCrewLine = {
  k: string;
  name: string;
  unit: string;
  qty: number;
  pay: number | null;
};

export function doorQuoteStateCrewLinesFromCalc(lines: DoorCrewLine[]): DoorQuoteStateCrewLine[] {
  return lines.map((line) => ({
    k: line.k,
    name: line.name,
    unit: line.unit,
    qty: line.qty,
    pay: line.effectivePay,
  }));
}

function lineRecord(row: unknown): Record<string, unknown> | null {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  return row as Record<string, unknown>;
}

function lineString(o: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = o[key];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

export function parseDoorQuoteStateCrewLines(state: Record<string, unknown>): DoorQuoteStateCrewLine[] {
  const raw = state.crewLines;
  if (!Array.isArray(raw)) return [];
  const out: DoorQuoteStateCrewLine[] = [];
  raw.forEach((row, index) => {
    const o = lineRecord(row);
    if (!o) return;
    const name = lineString(o, 'name', 'n');
    const unit = lineString(o, 'unit') || 'шт';
    const qty = Number(o.qty);
    if (!name || !Number.isFinite(qty) || qty <= 0) return;
    const k = lineString(o, 'k') || `w${index + 1}`;
    let pay: number | null = null;
    if (o.pay !== undefined && o.pay !== null) {
      const n = Number(o.pay);
      if (Number.isFinite(n) && n >= 0) pay = n;
    } else {
      const price = Number(o.price);
      if (Number.isFinite(price) && price >= 0) pay = price;
    }
    out.push({ k, name, unit, qty, pay });
  });
  return out;
}

export type DoorQuoteStateCrewTaskRef = {
  id: string;
  executor: string;
};

export function parseDoorQuoteStateCrewTask(
  state: Record<string, unknown>,
): DoorQuoteStateCrewTaskRef | null {
  const raw = state.crewTask;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const id = lineString(o, 'id');
  const executor = lineString(o, 'executor') || lineString(o, 'crew');
  if (!id) return null;
  return { id, executor };
}