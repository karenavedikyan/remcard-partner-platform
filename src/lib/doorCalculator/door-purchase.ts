import {
  accessoryCatalogItemByKey,
  pickDefaultAccessory,
  type DoorAccessoryCatalogItem,
  type DoorAccessoryKind,
} from './door-accessories';
import { bladeHeightMmForOpenings } from './install';
import type { CalcRow, DoorAccessoryPicks, DoorCatalogModel, DoorOpening } from './types';

export type DoorPurchaseLine = {
  k: string;
  name: string;
  qty: number;
  catalogUnit: number | null;
  draftUnit: string;
  effectiveUnit: number | null;
};

export function parsePurchaseUnitDraft(raw: string): number | null {
  const t = raw.trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function accessoryItemForRow(
  row: CalcRow,
  model: DoorCatalogModel | null,
  accessories: DoorAccessoryCatalogItem[],
  picks: DoorAccessoryPicks,
  bladeHeight: number | null,
): DoorAccessoryCatalogItem | null {
  if (row.pk === 'blade' || row.pk === 'coupe') return null;
  const pk = row.pk as DoorAccessoryKind;
  const pickName = picks[pk];
  if (pickName) {
    const byName = accessories.find((it) => it.kind === pk && it.name === pickName);
    if (byName) return byName;
  }
  return pickDefaultAccessory(pk, model, accessories, bladeHeight);
}

export function catalogPurchaseUnitForCalcRow(
  row: CalcRow,
  model: DoorCatalogModel | null,
  accessories: DoorAccessoryCatalogItem[],
  picks: DoorAccessoryPicks,
  openings: DoorOpening[],
): number | null {
  if (row.pk === 'blade') {
    if (!model || model.manual) return null;
    const p = model.purchasePrice;
    return typeof p === 'number' && Number.isFinite(p) ? p : null;
  }
  if (row.pk === 'coupe') return null;
  const bladeHeight = bladeHeightMmForOpenings(openings);
  const item = accessoryItemForRow(row, model, accessories, picks, bladeHeight);
  if (!item) return null;
  const p = item.purchasePrice;
  return typeof p === 'number' && Number.isFinite(p) ? p : null;
}

export function buildDoorPurchaseLines(
  rows: CalcRow[],
  model: DoorCatalogModel | null,
  accessories: DoorAccessoryCatalogItem[],
  picks: DoorAccessoryPicks,
  openings: DoorOpening[],
  draftByKey: Record<string, string>,
): DoorPurchaseLine[] {
  return rows.map((row) => {
    const catalogUnit = catalogPurchaseUnitForCalcRow(row, model, accessories, picks, openings);
    const hasDraft = Object.prototype.hasOwnProperty.call(draftByKey, row.k);
    const draftUnit = hasDraft ? String(draftByKey[row.k] ?? '') : '';
    const fromDraft = draftUnit.trim() ? parsePurchaseUnitDraft(draftUnit) : null;
    const effectiveUnit = hasDraft
      ? draftUnit.trim() === ''
        ? null
        : fromDraft
      : catalogUnit;
    return {
      k: row.k,
      name: row.name,
      qty: row.q,
      catalogUnit,
      draftUnit,
      effectiveUnit,
    };
  });
}

export function doorPurchaseTotals(lines: DoorPurchaseLine[]): {
  total: number;
  pricedCount: number;
  unpricedCount: number;
} {
  let total = 0;
  let pricedCount = 0;
  let unpricedCount = 0;
  for (const line of lines) {
    if (line.effectiveUnit == null) {
      unpricedCount += 1;
      continue;
    }
    pricedCount += 1;
    total += line.qty * line.effectiveUnit;
  }
  return { total, pricedCount, unpricedCount };
}

export function formatDoorPurchaseCopyText(
  lines: DoorPurchaseLine[],
  formatRub: (n: number) => string,
): string {
  const header = 'Закупка\tКол-во\tЦена за ед.';
  const body = lines.map((line) => {
    const price =
      line.effectiveUnit == null ? '' : formatRub(line.effectiveUnit).replace(/\u00a0/g, ' ');
    return `${line.name}\t${line.qty}\t${price}`;
  });
  const { total, unpricedCount } = doorPurchaseTotals(lines);
  const footer = [
    '',
    `Итого: ${formatRub(total).replace(/\u00a0/g, ' ')}`,
    unpricedCount ? `Без цены: ${unpricedCount}` : '',
  ].filter(Boolean);
  return [header, ...body, ...footer].join('\n');
}

/** Покупочная позиция по ключу выбора в каталоге (для тестов и согласованности). */
export function purchasePriceFromAccessoryKey(
  key: string,
  items: DoorAccessoryCatalogItem[],
): number | null {
  const item = accessoryCatalogItemByKey(key, items);
  if (!item) return null;
  const p = item.purchasePrice;
  return typeof p === 'number' && Number.isFinite(p) ? p : null;
}
