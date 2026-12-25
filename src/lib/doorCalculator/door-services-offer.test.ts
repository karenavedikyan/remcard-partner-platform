// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { newOpening } from './calc';
import { buildOfferPayload } from './offer';
import { doorRatesByCode } from './partner-door-rates';
import {
  serviceRowDisplayUnitPrice,
  buildDoorServiceRows,
  bumpCustomLineUidFromSaved,
  filterPerLinesForInstallOnly,
  perOpeningGoodsLinesForUi,
} from './services';
import type { DoorRateItem } from './partner-door-rates';

const rates = (items: DoorRateItem[]) => doorRatesByCode(items);

describe('service offer helpers', () => {
  it('embeds discount into unit price when separate line off', () => {
    const row = buildDoorServiceRows(
      [newOpening(1)],
      rates([{ code: 'inst_swing', name: 'Установка', unit: 'шт', price: 10_000 }]),
      { measure: false, trip: false, lift: false, liftFloors: 1 },
      [],
    )[0]!;
    const unit = serviceRowDisplayUnitPrice(row, rates([{ code: 'inst_swing', name: 'У', unit: 'шт', price: 10_000 }]), {}, 'discount', 10, false);
    expect(unit).toBe(9000);
  });

  it('custom line uid bump from session', () => {
    expect(bumpCustomLineUidFromSaved(['c1', 'c5', 'x'])).toBe(5);
  });

  it('filters install-only goods lines from per opening', () => {
    expect(
      filterPerLinesForInstallOnly(['Коробка', 'Заметка: test', 'Полотно 800 мм']),
    ).toEqual(['Заметка: test']);
  });

  it('keeps goods lines except double leaf pair line', () => {
    const lines = perOpeningGoodsLinesForUi(['Полотна 700 и 800 мм', 'Коробка']);
    expect(lines).toEqual(['Коробка']);
  });
});

describe('buildOfferPayload services', () => {
  const rateItems: DoorRateItem[] = [
    { code: 'inst_swing', name: 'Установка', unit: 'шт', price: 5000 },
  ];

  it('height row uses qty label and blank price', () => {
    const o = newOpening(1);
    o.h = '2120';
    o.depth = '120';
    const payload = buildOfferPayload(
      [o],
      null,
      {},
      0,
      true,
      { client: '', phone: '', address: '' },
      {},
      false,
      true,
      rateItems,
      {
        addons: { measure: false, trip: false, lift: false, liftFloors: 1 },
        customLines: [],
        overrides: {},
        adjMode: 'discount',
        adjPct: 0,
        adjShowSeparate: true,
      },
    );
    const h = payload.services?.rows.find((r) => r.kind === 'height_surcharge');
    expect(h?.name).toBe('Надбавка за высоту');
    expect(h?.qtyLabel).toMatch(/проём 1: \+5 %/);
    expect(h?.priceOnRequest).toBe(false);
    expect(h?.price).toBeNull();
  });
});