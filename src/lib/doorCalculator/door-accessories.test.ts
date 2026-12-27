import { describe, expect, it } from 'vitest';
import { newOpening, calcDoors } from './calc';
import {
  bladeHeightMmForOpenings,
  buildAccessoryDefaults,
  colorsMatch,
  coatingsMatch,
  isManualOnlyPogonageBox,
  itemsForPriceKey,
  mergeAccessoryDefaults,
  pickDefaultAccessory,
  accessoryPickerFitsDoorLook,
  type DoorAccessoryCatalogItem,
} from './door-accessories';
import type { DoorCatalogModel } from './types';

const doorKey = 'test-door-w';

const model: DoorCatalogModel = {
  id: 'd1',
  doorKey,
  name: 'М-36',
  maker: 'Т',
  colors: ['Снежно-белый'],
  coat: 'ЭВО ПЭТ',
  trimType: 'Телескопический погонаж',
  price: 10_000,
  blades: [{ w: 800, from: 851, to: 940 }],
};

const openings = [{ ...newOpening(1), w: '900', depth: '250', h: '2050' }];

const accessories: DoorAccessoryCatalogItem[] = [
  {
    kind: 'nal',
    name: 'Наличник телескопический',
    price: 580,
    doorKeys: [doorKey],
    lengthMm: 2100,
    trimType: 'Телескопический погонаж',
  },
  {
    kind: 'nal',
    name: 'Наличник телескопический премиум',
    price: 740,
    doorKeys: [doorKey],
    lengthMm: 2300,
    trimType: 'Обычный погонаж',
  },
  {
    kind: 'box',
    name: 'Короб по doorKey',
    price: 800,
    doorKeys: [doorKey],
    lengthMm: 2100,
    trimType: 'Телескопический погонаж',
  },
  { kind: 'hinge', name: 'Петля врезная TD100', price: 210 },
  { kind: 'hinge', name: 'Петля универсальная U2', price: 180 },
  { kind: 'planka', name: 'Стыковочная планка белая', price: 390 },
  { kind: 'planka', name: 'Стыковочная планка серая', price: 420 },
];

describe('accessoryPickerFitsDoorLook', () => {
  it('без цвета двери позиция не «похожа по цвету»', () => {
    const noColor = { ...model, colors: [] as string[], color: undefined };
    expect(accessoryPickerFitsDoorLook(noColor, accessories[0]!)).toBe(false);
  });

  it('с цветом двери совпадение по названию', () => {
    const whiteNal: DoorAccessoryCatalogItem = {
      kind: 'nal',
      name: 'Наличник Снежно-белый',
      price: 100,
    };
    expect(accessoryPickerFitsDoorLook(model, whiteNal)).toBe(true);
  });
});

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

describe('bladeHeightMmForOpenings', () => {
  it('сравнивает lengthMm с высотой полотна, не проёма', () => {
    expect(
      bladeHeightMmForOpenings([
        { ...newOpening(1), h: '2050' },
        { ...newOpening(2), h: '2100' },
      ]),
    ).toBe(2030);
  });
});

describe('pickDefaultAccessory', () => {
  it('берёт наличник по doorKey, короче по lengthMm', () => {
    const picked = pickDefaultAccessory('nal', model, accessories, 2000);
    expect(picked?.price).toBe(580);
  });

  it('стыковочная планка — самая дешёвая без doorKey', () => {
    expect(pickDefaultAccessory('planka', model, accessories)?.price).toBe(390);
  });

  it('не подбирает погонаж без doorKey у позиции', () => {
    const noKeys: DoorAccessoryCatalogItem[] = [{ kind: 'nal', name: 'Наличник', price: 100 }];
    expect(pickDefaultAccessory('nal', model, noKeys, 2000)).toBeNull();
  });

  it('не подбирает погонаж без doorKey у двери', () => {
    const noDoorKey = { ...model, doorKey: undefined };
    expect(pickDefaultAccessory('nal', noDoorKey, accessories, 2000)).toBeNull();
  });

  it('не подбирает позицию с lengthMm меньше высоты полотна', () => {
    const short: DoorAccessoryCatalogItem[] = [
      {
        kind: 'box',
        name: 'Короткий',
        price: 100,
        doorKeys: [doorKey],
        lengthMm: 2000,
      },
    ];
    expect(pickDefaultAccessory('box', model, short, 2030)).toBeNull();
  });

  it('проём 2100 — полотно 2030, годится короб 2070', () => {
    const boxes: DoorAccessoryCatalogItem[] = [
      { kind: 'box', name: 'Короб 2070', price: 100, doorKeys: [doorKey], lengthMm: 2070 },
      { kind: 'box', name: 'Короб 2020', price: 90, doorKeys: [doorKey], lengthMm: 2020 },
    ];
    expect(pickDefaultAccessory('box', model, boxes, 2030)?.lengthMm).toBe(2070);
  });

  it('проём 2050 — полотно 2000, годится короб 2000', () => {
    const boxes: DoorAccessoryCatalogItem[] = [
      { kind: 'box', name: 'Короб 2000', price: 100, doorKeys: [doorKey], lengthMm: 2000 },
      { kind: 'box', name: 'Короб 1990', price: 90, doorKeys: [doorKey], lengthMm: 1990 },
    ];
    expect(pickDefaultAccessory('box', model, boxes, 2000)?.lengthMm).toBe(2000);
  });

  it('позиция без lengthMm подходит при известной высоте', () => {
    const noLen: DoorAccessoryCatalogItem[] = [
      {
        kind: 'box',
        name: 'Без длины',
        price: 900,
        doorKeys: [doorKey],
        lengthMm: null,
      },
    ];
    expect(pickDefaultAccessory('box', model, noLen, 2000)?.price).toBe(900);
  });

  it('петля — универсальная или врезная, самая дешёвая', () => {
    expect(pickDefaultAccessory('hinge', model, accessories)?.price).toBe(180);
  });

  it('скрытый короб не подставляется автоматически', () => {
    const hidden: DoorAccessoryCatalogItem[] = [
      {
        kind: 'box',
        name: 'Короб скрытого монтажа',
        price: 1200,
        doorKeys: [doorKey],
      },
    ];
    expect(isManualOnlyPogonageBox(hidden[0]!)).toBe(true);
    expect(pickDefaultAccessory('box', model, hidden, 2000)).toBeNull();
  });
});

describe('itemsForPriceKey — порядок в списке', () => {
  it('для погонажа сначала позиции с тем же doorKey', () => {
    const items: DoorAccessoryCatalogItem[] = [
      { kind: 'nal', name: 'Чужой', price: 100, doorKeys: ['other'] },
      { kind: 'nal', name: 'Свой', price: 200, doorKeys: [doorKey] },
    ];
    const sorted = itemsForPriceKey('nal', items, model);
    expect(sorted[0]?.name).toBe('Свой');
  });
});

describe('buildAccessoryDefaults', () => {
  it('ставит цены только для строк расчёта', () => {
    const rows = calcDoors(openings, model, true).rows;
    const { prices, picks } = buildAccessoryDefaults(model, accessories, rows, openings);
    expect(prices.nal).toBe(580);
    expect(picks.nal).toContain('Наличник');
    expect(prices.box).toBe(800);
  });
});

describe('mergeAccessoryDefaults', () => {
  it('не заполняет позицию с явно очищенной ценой', () => {
    const rows = calcDoors(openings, model, true).rows;
    const built = buildAccessoryDefaults(model, accessories, rows, openings);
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