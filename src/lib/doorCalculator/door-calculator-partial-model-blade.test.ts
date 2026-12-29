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

function interOpening(id: number, w: string): DoorOpening {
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

function bladeTotal(rows: ReturnType<typeof calcDoors>['rows'], prices: { blade: number }) {
  return totals(rows, prices, 0).total;
}

describe('calcDoors — цена полотна и catalogBladeUnbillable', () => {
  it('неподходящий размер каталожной модели — полотно без цены', () => {
    const openings = [interOpening(1, '900'), interOpening(2, '700'), interOpening(3, '1600')];
    const prices = { blade: BLADE_PRICE };
    const res = calcDoors(openings, model422, false);

    expect(res.rows.some((r) => r.k === 'blade|none|1600' && r.billable === false)).toBe(true);
    expect(bladeTotal(res.rows, prices)).toBe(2 * BLADE_PRICE);
  });

  it('модели нет — вписанная цена полотна входит в итог', () => {
    const o = interOpening(1, '900');
    const prices = { blade: 5000 };
    const res = calcDoors([o], null, false);
    const blade = res.rows.find((r) => r.pk === 'blade');

    expect(blade?.billable).not.toBe(false);
    expect(blade?.k).toBe('blade800');
    expect(bladeTotal(res.rows, prices)).toBe(5000);
  });

  it('модель есть, ширина проёма не заполнена — цена полотна входит в итог', () => {
    const o = { ...interOpening(1, ''), w: '' };
    const prices = { blade: 6000 };
    const res = calcDoors([o], model422, false);
    const blade = res.rows.find((r) => r.pk === 'blade');

    expect(blade?.k).toBe('blade?');
    expect(blade?.name).toBe('Полотно (ширина не определена)');
    expect(blade?.billable).not.toBe(false);
    expect(bladeTotal(res.rows, prices)).toBe(6000);
  });
});