import { describe, expect, it } from 'vitest';
import { calcDoors, newOpening, totals } from './calc';
import type { DoorCatalogModel, DoorOpening } from './types';

const model422: DoorCatalogModel = {
  id: '422',
  name: 'Модель 422',
  maker: 'Тест',
  price: 8420,
  blades: [
    { w: 700, from: 691, to: 750 },
    { w: 800, from: 851, to: 940 },
  ],
  section: 'inter',
};

const BLADE_PRICE = 8420;

function opening(id: number, w: string): DoorOpening {
  return {
    ...newOpening(id),
    type: 'inter',
    w,
    h: '2050',
    depth: '',
    nalF: false,
    nalB: false,
    hinge: false,
    handle: false,
    lock: false,
    dobor: false,
  };
}

function bladeGoodsTotal(rows: ReturnType<typeof calcDoors>['rows'], prices: { blade: number }) {
  return rows.reduce((sum, r) => {
    if (r.pk !== 'blade' || r.billable === false) return sum;
    return sum + prices.blade * r.q;
  }, 0);
}

describe('calcDoors — модель на объект без размера на части проёмов', () => {
  it('считает цену полотен только там, где модель подходит по размеру', () => {
    const openings = [opening(1, '900'), opening(2, '700'), opening(3, '1600')];
    const prices = { blade: BLADE_PRICE };

    const res = calcDoors(openings, model422, false);
    const pricedBlades = res.rows.filter((r) => r.pk === 'blade' && r.billable !== false);
    const unpricedBlades = res.rows.filter((r) => r.pk === 'blade' && r.billable === false);

    expect(pricedBlades.reduce((a, r) => a + r.q, 0)).toBe(2);
    expect(unpricedBlades.length).toBeGreaterThan(0);
    expect(bladeGoodsTotal(res.rows, prices)).toBe(2 * BLADE_PRICE);

    const allThree = totals(res.rows, prices, 0);
    const ifAllPriced = totals(
      res.rows.map((r) => ({ ...r, billable: undefined })),
      prices,
      0,
    );
    expect(allThree.total).toBe(ifAllPriced.total - BLADE_PRICE);

    openings[2] = opening(3, '900');
    const res2 = calcDoors(openings, model422, false);
    expect(res2.rows.filter((r) => r.pk === 'blade' && r.billable !== false).reduce((a, r) => a + r.q, 0)).toBe(
      3,
    );
    expect(bladeGoodsTotal(res2.rows, prices)).toBe(3 * BLADE_PRICE);
  });
});