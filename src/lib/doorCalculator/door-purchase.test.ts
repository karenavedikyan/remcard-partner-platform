import { describe, expect, it } from 'vitest';
import { newOpening } from './calc';
import type { CalcRow, DoorAccessoryCatalogItem, DoorCatalogModel } from './types';
import {
  buildDoorPurchaseLines,
  catalogPurchaseUnitForCalcRow,
  doorPurchaseTotals,
  formatDoorPurchaseCopyText,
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
  { kind: 'hinge', name: 'Петля Х', price: 210 },
];

const openings = [{ ...newOpening(1), w: '900', h: '2100' }];

describe('door purchase catalog units', () => {
  it('uses model purchasePrice for blade row only when set', () => {
    const row: CalcRow = { k: 'blade800', name: 'Полотно 800', q: 1, pk: 'blade' };
    expect(catalogPurchaseUnitForCalcRow(row, model, accessories, {}, openings)).toBe(6500);
    expect(
      catalogPurchaseUnitForCalcRow(row, { ...model, purchasePrice: null }, accessories, {}, openings),
    ).toBeNull();
  });

  it('does not derive purchase from retail', () => {
    const row: CalcRow = { k: 'hinge', name: 'Петли', q: 2, pk: 'hinge' };
    expect(catalogPurchaseUnitForCalcRow(row, model, accessories, { hinge: 'Петля Х' }, openings)).toBeNull();
  });

  it('reads accessory purchase when catalog has it', () => {
    const row: CalcRow = { k: 'box', name: 'Коробка', q: 2.5, pk: 'box' };
    expect(
      catalogPurchaseUnitForCalcRow(row, model, accessories, { box: 'Короб станд' }, openings),
    ).toBe(800);
  });
});

describe('door purchase totals and draft', () => {
  const rows: CalcRow[] = [
    { k: 'blade800', name: 'Полотно', q: 1, pk: 'blade' },
    { k: 'box', name: 'Коробка', q: 2, pk: 'box' },
    { k: 'hinge', name: 'Петли', q: 4, pk: 'hinge' },
  ];

  it('sums only lines with effective unit; empty draft keeps catalog', () => {
    const lines = buildDoorPurchaseLines(rows, model, accessories, { box: 'Короб станд' }, openings, {});
    expect(doorPurchaseTotals(lines)).toEqual({ total: 6500 + 800 * 2, pricedCount: 2, unpricedCount: 1 });
  });

  it('cleared draft field excludes line even if catalog had price', () => {
    const lines = buildDoorPurchaseLines(rows, model, accessories, { box: 'Короб станд' }, openings, {
      blade800: '' as string,
    });
    const blade = lines.find((l) => l.k === 'blade800')!;
    expect(blade.draftUnit).toBe('');
    expect(blade.effectiveUnit).toBeNull();
    expect(doorPurchaseTotals(lines).pricedCount).toBe(1);
  });

  it('parses draft overrides', () => {
    expect(parsePurchaseUnitDraft('1 234,5')).toBe(1234.5);
    const lines = buildDoorPurchaseLines(rows, model, accessories, {}, openings, { hinge: '150' });
    expect(lines.find((l) => l.k === 'hinge')?.effectiveUnit).toBe(150);
  });
});

describe('formatDoorPurchaseCopyText', () => {
  it('includes header and totals', () => {
    const lines = buildDoorPurchaseLines(
      [{ k: 'box', name: 'Коробка', q: 1, pk: 'box' }],
      model,
      accessories,
      { box: 'Короб станд' },
      openings,
      {},
    );
    const text = formatDoorPurchaseCopyText(lines, (n) => `${n} ₽`);
    expect(text).toContain('Закупка');
    expect(text).toContain('Итого:');
  });
});