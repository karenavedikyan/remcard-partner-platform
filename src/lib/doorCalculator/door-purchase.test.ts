import { describe, expect, it } from 'vitest';
import type { CalcRow, DoorAccessoryCatalogItem, DoorCatalogModel } from './types';
import {
  buildDoorPurchaseLines,
  catalogPurchaseUnitForCalcRow,
  doorPurchaseDraftKey,
  doorPurchaseTotals,
  formatDoorPurchaseCopyText,
  formatDoorPurchaseQty,
  parsePurchaseUnitDraft,
} from './door-purchase';

const model: DoorCatalogModel = {
  id: 'm1',
  name: 'Эра',
  maker: 'Т',
  price: 10_000,
  purchasePrice: 6500,
  blades: null,
};

const accessories: DoorAccessoryCatalogItem[] = [
  { kind: 'box', name: 'Короб станд', price: 1200, purchasePrice: 800 },
  { kind: 'hinge', name: 'Петля Х', price: 210, purchasePrice: 120 },
];

describe('door purchase catalog units', () => {
  it('uses model purchasePrice for blade row only when set', () => {
    const row: CalcRow = { k: 'blade800', name: 'Полотно 800', q: 1, pk: 'blade' };
    expect(catalogPurchaseUnitForCalcRow(row, model, accessories, {})).toBe(6500);
    expect(
      catalogPurchaseUnitForCalcRow(row, { ...model, purchasePrice: null }, accessories, {}),
    ).toBeNull();
  });

  it('does not use default accessory when position not selected', () => {
    const row: CalcRow = { k: 'box', name: 'Коробка', q: 2, pk: 'box' };
    expect(catalogPurchaseUnitForCalcRow(row, model, accessories, {})).toBeNull();
  });

  it('reads accessory purchase only for selected catalog item', () => {
    const row: CalcRow = { k: 'box', name: 'Коробка', q: 2, pk: 'box' };
    expect(
      catalogPurchaseUnitForCalcRow(row, model, accessories, { box: 'Короб станд' }),
    ).toBe(800);
    expect(
      catalogPurchaseUnitForCalcRow(row, model, accessories, { box: 'Другой короб' }),
    ).toBeNull();
  });
});

describe('door purchase totals and draft keys', () => {
  const rows: CalcRow[] = [
    { k: 'blade800', name: 'Полотно', q: 1, pk: 'blade' },
    { k: 'box', name: 'Коробка', q: 2, pk: 'box' },
    { k: 'hinge', name: 'Петли', q: 4, pk: 'hinge' },
  ];

  it('sums line sums only for priced rows', () => {
    const lines = buildDoorPurchaseLines(rows, model, accessories, { box: 'Короб станд' }, {});
    expect(lines.find((l) => l.k === 'box')?.lineSum).toBe(1600);
    expect(doorPurchaseTotals(lines)).toEqual({ total: 6500 + 1600, pricedCount: 2, unpricedCount: 1 });
  });

  it('manual draft does not follow another pick after key change', () => {
    const hinge = rows[2]!;
    const keyA = doorPurchaseDraftKey(hinge, { hinge: 'Петля Х' }, model);
    const keyB = doorPurchaseDraftKey(hinge, { hinge: 'Петля Y' }, model);
    expect(keyA).not.toBe(keyB);
    const linesA = buildDoorPurchaseLines(
      rows,
      model,
      accessories,
      { hinge: 'Петля Х', box: 'Короб станд' },
      { [keyA]: '999' },
    );
    const linesB = buildDoorPurchaseLines(
      rows,
      model,
      accessories,
      { hinge: 'Петля Y', box: 'Короб станд' },
      { [keyA]: '999' },
    );
    expect(linesA.find((l) => l.k === 'hinge')?.effectiveUnit).toBe(999);
    expect(linesB.find((l) => l.k === 'hinge')?.effectiveUnit).toBeNull();
  });

  it('parses draft overrides', () => {
    expect(parsePurchaseUnitDraft('1 234,5')).toBe(1234.5);
    const hinge = rows[2]!;
    const key = doorPurchaseDraftKey(hinge, {}, model);
    const lines = buildDoorPurchaseLines(rows, model, accessories, {}, { [key]: '150' });
    expect(lines.find((l) => l.k === 'hinge')?.effectiveUnit).toBe(150);
  });

  it('blade draft key uses catalog model id before catalog row is loaded', () => {
    const blade = rows[0]!;
    expect(doorPurchaseDraftKey(blade, {}, null, 'm1')).toBe('blade:m1');
    const lines = buildDoorPurchaseLines(rows, null, accessories, {}, { 'blade:m1': '1000' }, 'm1');
    expect(lines.find((l) => l.k === 'blade800')?.effectiveUnit).toBe(1000);
  });
});

describe('formatDoorPurchaseCopyText', () => {
  it('includes qty with unit and line sum', () => {
    expect(formatDoorPurchaseQty(2)).toBe('2 шт');
    const lines = buildDoorPurchaseLines(
      [{ k: 'box', name: 'Коробка', q: 2, pk: 'box' }],
      model,
      accessories,
      { box: 'Короб станд' },
      {},
    );
    const text = formatDoorPurchaseCopyText(lines, (n) => `${n} ₽`);
    expect(text).toContain('Материал');
    expect(text).toContain('2 шт');
    expect(text).toContain('1600');
  });
});