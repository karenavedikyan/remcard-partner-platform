import type { OfferSheetEstimate, OfferSheetPlan } from "@/lib/repair-projects/offer-types";

/** Условия объекта из прототипа partner/routes.js (id без изменений). */
const PRICE_CONDS = [
  { id: "lift", label: "Нет грузового лифта", unit: "rub" as const, value: 25000, off: false },
  { id: "lived", label: "В квартире живут во время ремонта", unit: "pct" as const, value: 10, off: false },
  { id: "hours", label: "Ограничения по времени и шуму", unit: "pct" as const, value: 5, off: false },
  { id: "urgent", label: "Сжатые сроки", unit: "pct" as const, value: 15, off: false },
  { id: "height", label: "Потолки выше 3 м", unit: "pct" as const, value: 8, off: false },
  { id: "far", label: "Объект за городом", unit: "rub" as const, value: 30000, off: false },
  { id: "discount", label: "Скидка заказчику", unit: "pct" as const, value: 5, off: true },
];

export type OfferCondRow = {
  id: string;
  label: string;
  unit: "rub" | "pct";
  value: number;
  off: boolean;
  on: boolean;
  own?: boolean;
  sum: number;
};

export function planRow(
  p: OfferSheetPlan,
  b: OfferSheetEstimate["breakdown"][number],
): { own: boolean; base: number; items: Array<{ label: string; sum: number }>; add: number; total: number } {
  const items = p.items[b.id] || [];
  const o = p.own[b.id];
  const own = o != null && o !== b.total;
  const base = own ? o : b.total;
  const add = items.reduce((a, x) => a + x.sum, 0);
  return { own, base, items, add, total: base + add };
}

function stageDelta(p: OfferSheetPlan, e: OfferSheetEstimate): number {
  return e.breakdown.reduce((a, b) => a + planRow(p, b).total - b.total, 0);
}

function calcCond(
  c: { id: string; label: string; unit: "rub" | "pct"; value: number; off: boolean; on: boolean; own?: boolean },
  base: number,
  works: number,
): OfferCondRow {
  const v = Math.max(0, +c.value || 0);
  const raw = c.unit === "pct" ? Math.round(((c.off ? base : works) * v) / 100) : Math.round(v);
  return {
    ...c,
    value: v,
    sum: c.on ? (c.off ? -raw : raw) : 0,
  };
}

export function offerCondRows(p: OfferSheetPlan, e: OfferSheetEstimate): OfferCondRow[] {
  const base = e.total + stageDelta(p, e);
  return [
    ...PRICE_CONDS.map((c) => {
      const patch = p.conds[c.id] || {};
      return calcCond(
        { ...c, on: !!patch.on, value: patch.value ?? c.value },
        base,
        e.works,
      );
    }),
    ...p.condsOwn.map((c) =>
      calcCond({ ...c, on: true, own: true, off: !!c.off }, base, e.works),
    ),
  ];
}

export function offerPlanDelta(p: OfferSheetPlan, e: OfferSheetEstimate): number {
  const condSum = offerCondRows(p, e).reduce((a, c) => a + c.sum, 0);
  return stageDelta(p, e) + condSum;
}

export function offerCondSum(p: OfferSheetPlan, e: OfferSheetEstimate): number {
  return offerCondRows(p, e).reduce((a, c) => a + c.sum, 0);
}

/** Пункты «Не входит в стоимость» — как `exclList` в прототипе partner/routes.js */
export function offerExclusionLines(p: OfferSheetPlan, e: OfferSheetEstimate): string[] {
  const fromEstimate = (e.exclusions ?? []).map((t) => ({
    text: t,
    on: !(p.exclOff ?? []).includes(t),
  }));
  const own = (p.exclOwn ?? []).map((t) => ({ text: t, on: true }));
  return [...fromEstimate, ...own].filter((x) => x.on).map((x) => x.text);
}