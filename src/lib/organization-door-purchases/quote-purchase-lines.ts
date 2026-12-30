import type { DoorPurchaseLine } from "@/lib/doorCalculator/door-purchase";
import { organizationDoorPurchaseLinesFromCalc } from "@/lib/organization-door-purchases/lines";

export type DoorQuoteStatePurchaseLine = {
  k: string;
  name: string;
  unit: string;
  qty: number;
  est: number | null;
  seller: string;
};

export function doorQuoteStatePurchaseLinesFromCalc(
  lines: DoorPurchaseLine[],
  seller = "",
): DoorQuoteStatePurchaseLine[] {
  return organizationDoorPurchaseLinesFromCalc(lines).map((line) => ({
    ...line,
    seller,
  }));
}

function lineRecord(row: unknown): Record<string, unknown> | null {
  if (!row || typeof row !== "object" || Array.isArray(row)) return null;
  return row as Record<string, unknown>;
}

function lineString(o: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = o[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

export function parseDoorQuoteStatePurchaseLines(
  state: Record<string, unknown>,
): DoorQuoteStatePurchaseLine[] {
  const raw = state.purchaseLines;
  if (!Array.isArray(raw)) return [];
  const out: DoorQuoteStatePurchaseLine[] = [];
  raw.forEach((row, index) => {
    const o = lineRecord(row);
    if (!o) return;
    const name = lineString(o, "name", "n");
    const unit = lineString(o, "unit") || "шт";
    const qty = Number(o.qty);
    if (!name || !Number.isFinite(qty) || qty <= 0) return;
    const k = lineString(o, "k") || `l${index + 1}`;
    const seller = lineString(o, "seller", "sel");
    let est: number | null = null;
    if (o.est !== undefined && o.est !== null) {
      const n = Number(o.est);
      if (Number.isFinite(n) && n >= 0) est = n;
    } else {
      const cost = Number(o.cost);
      if (Number.isFinite(cost) && cost >= 0) est = cost;
    }
    out.push({ k, name, unit, qty, seller, est });
  });
  return out;
}