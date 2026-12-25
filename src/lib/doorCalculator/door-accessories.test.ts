import { describe, expect, it } from 'vitest';
import { newOpening, calcDoors } from './calc';
import {
  buildAccessoryDefaults,
  mergeAccessoryDefaults,
  pickDefaultAccessory,
  type DoorAccessoryCatalogItem,
} from './door-accessories';
import type { DoorCatalogModel } from './types';

const model: DoorCatalogModel = {
  id: 'd1',
  name: 'М-36',
  maker: 'Т',
  colors: ['Снежно-белый'],
  coat: 'ЭВО ПЭТ',
  price: 10_000,
  blades: [{ w: 800, from: 851, to: 940 }],
};

const accessories: DoorAccessoryCatalogItem[] = [
  { kind: 'nal', name: 'Наличник телескопический Снежно-белый ЭВО ПЭТ', price: 580 },
  { kind: 'nal', name: 'Наличник телескопический Снежно-белый ЭВО ПЭТ премиум', price: 740 },
  { kind: 'hinge', name: 'Петля врезная TD100', price: 210 },
  { kind: 'hinge', name: 'Петля универсальная U2', price: 180 },
  { kind: 'planka', name: 'Стыковочная планка белая', price: 390 },
  { kind: 'planka', name: 'Стыковочная планка серая', price: 420 },
];

describe('pickDefaultAccessory', () => {
  it('берёт самый дешёвый наличник с цветом и покрытием в названии', () => {
    const picked = pickDefaultAccessory('nal', model, accessories);
    expect(picked?.price).toBe(580);
  });

  it('стыковочная планка — самая дешёвая без проверки цвета', () => {
    expect(pickDefaultAccessory('planka', model, accessories)?.price).toBe(390);
  });

  it('не подбирает погонаж при покрытии без пэт и эмали', () => {
    const enamel = { ...model, coat: 'Шпон дуб' };
    expect(pickDefaultAccessory('nal', enamel, accessories)).toBeNull();
  });

  it('петля — универсальная или врезная, самая дешёвая', () => {
    expect(pickDefaultAccessory('hinge', model, accessories)?.price).toBe(180);
  });
});

describe('buildAccessoryDefaults', () => {
  it('ставит цены только для строк расчёта', () => {
    const openings = [{ ...newOpening(1), w: '900', depth: '250' }];
    const rows = calcDoors(openings, model, true).rows;
    const { prices, picks } = buildAccessoryDefaults(model, accessories, rows);
    expect(prices.nal).toBe(580);
    expect(picks.nal).toContain('Наличник');
    expect(prices.box).toBeUndefined();
  });
});

describe('mergeAccessoryDefaults', () => {
  it('не заполняет позицию с явно очищенной ценой', () => {
    const openings = [{ ...newOpening(1), w: '900', depth: '250' }];
    const rows = calcDoors(openings, model, true).rows;
    const built = buildAccessoryDefaults(model, accessories, rows);
    const touched = new Set(['hinge' as const]);
    const merged = mergeAccessoryDefaults(
      { hinge: '' },
      {},
      built,
      rows,
      touched,
    );
    expect(merged.prices.hinge).toBe('');
  });
});