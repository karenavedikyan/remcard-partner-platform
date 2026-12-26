import { describe, expect, it } from 'vitest';
import { newOpening, calcDoors } from './calc';
import {
  buildAccessoryDefaults,
  colorsMatch,
  coatingsMatch,
  isManualOnlyPogonageBox,
  itemsForPriceKey,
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
  trimType: 'Телескопический погонаж',
  price: 10_000,
  blades: [{ w: 800, from: 851, to: 940 }],
};

const accessories: DoorAccessoryCatalogItem[] = [
  {
    kind: 'nal',
    name: 'Наличник телескопический Снежно-белый ЭВО ПЭТ',
    price: 580,
    color: 'Снежно-белый',
    coating: 'ЭВО ПЭТ',
    trimType: 'Телескопический погонаж',
  },
  {
    kind: 'nal',
    name: 'Наличник телескопический Снежно-белый ЭВО ПЭТ премиум',
    price: 740,
    color: 'Снежно-белый',
    coating: 'ЭВО ПЭТ',
    trimType: 'Обычный погонаж',
  },
  { kind: 'hinge', name: 'Петля врезная TD100', price: 210 },
  { kind: 'hinge', name: 'Петля универсальная U2', price: 180 },
  { kind: 'planka', name: 'Стыковочная планка белая', price: 390 },
  { kind: 'planka', name: 'Стыковочная планка серая', price: 420 },
];

describe('colorsMatch / coatingsMatch', () => {
  it('нормализует регистр и ё', () => {
    expect(colorsMatch('Белый', 'белый')).toBe(true);
    expect(colorsMatch('чёрный', 'черный')).toBe(true);
  });

  it('нормализует pvc и vinyl в покрытии', () => {
    expect(coatingsMatch('ПВХ матовый', 'pvc матовый')).toBe(true);
    expect(coatingsMatch('Винил', 'VINYL')).toBe(true);
  });
});

describe('pickDefaultAccessory', () => {
  it('берёт наличник того же trimType и цвета/покрытия', () => {
    const picked = pickDefaultAccessory('nal', model, accessories);
    expect(picked?.price).toBe(580);
  });

  it('стыковочная планка — самая дешёвая без проверки цвета', () => {
    expect(pickDefaultAccessory('planka', model, accessories)?.price).toBe(390);
  });

  it('не подбирает погонаж без color/coating у позиции', () => {
    const noFields: DoorAccessoryCatalogItem[] = [
      { kind: 'nal', name: 'Наличник', price: 100 },
    ];
    expect(pickDefaultAccessory('nal', model, noFields)).toBeNull();
  });

  it('не подбирает погонаж при несовпадении покрытия', () => {
    const wrongCoat = accessories.map((a) =>
      a.kind === 'nal' ? { ...a, coating: 'Шпон дуб' } : a,
    );
    expect(pickDefaultAccessory('nal', model, wrongCoat)).toBeNull();
  });

  it('петля — универсальная или врезная, самая дешёвая', () => {
    expect(pickDefaultAccessory('hinge', model, accessories)?.price).toBe(180);
  });

  it('скрытый короб не подставляется автоматически', () => {
    const hidden: DoorAccessoryCatalogItem[] = [
      {
        kind: 'box',
        name: 'Короб скрытого монтажа белый',
        price: 1200,
        color: 'Снежно-белый',
        coating: 'ЭВО ПЭТ',
      },
    ];
    expect(isManualOnlyPogonageBox(hidden[0]!)).toBe(true);
    expect(pickDefaultAccessory('box', model, hidden)).toBeNull();
  });
});

describe('itemsForPriceKey — порядок в списке', () => {
  it('для погонажа сначала позиции цвета двери', () => {
    const items: DoorAccessoryCatalogItem[] = [
      {
        kind: 'nal',
        name: 'Серый',
        price: 100,
        color: 'Серый',
        coating: 'ПЭТ',
      },
      {
        kind: 'nal',
        name: 'Белый',
        price: 200,
        color: 'Снежно-белый',
        coating: 'ПЭТ',
      },
    ];
    const sorted = itemsForPriceKey('nal', items, model);
    expect(sorted[0]?.name).toBe('Белый');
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