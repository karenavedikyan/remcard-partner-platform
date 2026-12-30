import type { DoorAccessoryCatalogItem, DoorAccessoryKind } from './door-accessories';
import type { CalcRow, DoorAccessoryPicks, DoorCatalogModel, PriceKey } from './types';

export type DoorPurchaseLine = {
  k: string;
  draftKey: string;
  name: string;
  qty: number;
  catalogUnit: number | null;
  draftUnit: string;
  effectiveUnit: number | null;
  lineSum: number | null;
};

export function formatDoorPurchaseQty(qty: number): string {
  const raw = Number.isInteger(qty) ? String(qty) : String(qty).replace('.', ',');
  return `${raw} шт`;
}

export function parsePurchaseUnitDraft(raw: string): number | null {
  const t = raw.trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export function doorPurchaseDraftKey(
  row: CalcRow,
  picks: DoorAccessoryPicks,
  model: DoorCatalogModel | null,
  catalogModelId?: string | null,
): string {
  if (row.pk === 'blade' || row.pk === 'entry') {
    const prefix = row.pk;
    if (model?.id) return `${prefix}:${model.id}`;
    const pendingId = catalogModelId?.trim();
    if (pendingId) return `${prefix}:${pendingId}`;
    return `${prefix}:manual`;
  }
  const pk = row.pk as Exclude<PriceKey, 'blade'>;
  const pick = picks[pk] ?? '';
  return `${row.k}\u0001${pick}`;
}

function accessoryItemForRow(
  row: CalcRow,
  accessories: DoorAccessoryCatalogItem[],
  picks: DoorAccessoryPicks,
): DoorAccessoryCatalogItem | null {
  if (row.pk === 'blade' || row.pk === 'entry' || row.pk === 'coupe') return null;
  const pk = row.pk as DoorAccessoryKind;
  const pickName = picks[pk];
  if (!pickName) return null;
  return accessories.find((it) => it.kind === pk && it.name === pickName) ?? null;
}

export function catalogPurchaseUnitForCalcRow(
  row: CalcRow,
  model: DoorCatalogModel | null,
  accessories: DoorAccessoryCatalogItem[],
  picks: DoorAccessoryPicks,
): number | null {
  if (row.pk === 'blade' || row.pk === 'entry') {
    if (!model || model.manual) return null;
    const p = model.purchasePrice;
    return typeof p === 'number' && Number.isFinite(p) ? p : null;
  }
  if (row.pk === 'coupe') return null;
  const item = accessoryItemForRow(row, accessories, picks);
  if (!item) return null;
  const p = item.purchasePrice;
  return typeof p === 'number' && Number.isFinite(p) ? p : null;
}

export function buildDoorPurchaseLines(
  rows: CalcRow[],
  model: DoorCatalogModel | null,
  accessories: DoorAccessoryCatalogItem[],
  picks: DoorAccessoryPicks,
  draftByKey: Record<string, string>,
  catalogModelId?: string | null,
): DoorPurchaseLine[] {
  return rows.map((row) => {
    const draftKey = doorPurchaseDraftKey(row, picks, model, catalogModelId);
    const catalogUnit = catalogPurchaseUnitForCalcRow(row, model, accessories, picks);
    const hasDraft = Object.prototype.hasOwnProperty.call(draftByKey, draftKey);
    const draftUnit = hasDraft ? String(draftByKey[draftKey] ?? '') : '';
    const fromDraft = draftUnit.trim() ? parsePurchaseUnitDraft(draftUnit) : null;
    const effectiveUnit = hasDraft
      ? draftUnit.trim() === ''
        ? null
        : fromDraft
      : catalogUnit;
    const lineSum = effectiveUnit == null ? null : row.q * effectiveUnit;
    return {
      k: row.k,
      draftKey,
      name: row.name,
      qty: row.q,
      catalogUnit,
      draftUnit,
      effectiveUnit,
      lineSum,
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
  const header = 'Материал\tКол-во\tЗакупка за ед.\tСумма';
  const body = lines.map((line) => {
    const unit =
      line.effectiveUnit == null ? '' : formatRub(line.effectiveUnit).replace(/\u00a0/g, ' ');
    const sum =
      line.lineSum == null ? '' : formatRub(line.lineSum).replace(/\u00a0/g, ' ');
    return `${line.name}\t${formatDoorPurchaseQty(line.qty)}\t${unit}\t${sum}`;
  });
  const { total, unpricedCount } = doorPurchaseTotals(lines);
  const footer = [
    '',
    `Итого: ${formatRub(total).replace(/\u00a0/g, ' ')}`,
    unpricedCount ? `Без цены: ${unpricedCount}` : '',
  ].filter(Boolean);
  return [header, ...body, ...footer].join('\n');
}