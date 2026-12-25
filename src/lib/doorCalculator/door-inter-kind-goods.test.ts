import { describe, expect, it } from 'vitest';
import { applyAccessoryRowNames } from './door-accessories';
import { calcDoors, newOpening, totals } from './calc';
import { buildOfferPayload } from './offer';
import { DEMO_DOOR_MODELS } from './modelSource';
import type { DoorInterKind, DoorOpening, DoorPrices } from './types';

const skand = DEMO_DOOR_MODELS[0];

function interOpening(kind: DoorInterKind, extra: Partial<DoorOpening> = {}): DoorOpening[] {
  return [
    {
      ...newOpening(1),
      w: '900',
      h: '2050',
      depth: '250',
      interKind: kind,
      ...extra,
    },
  ];
}

function rowQty(res: ReturnType<typeof calcDoors>, k: string): number | undefined {
  return res.rows.find((r) => r.k === k)?.q;
}

const fullPrices: DoorPrices = {
  blade: 1000,
  box: 200,
  d100: 50,
  nal: 30,
  hinge: 10,
  handle: 20,
  lock: 40,
  coupe: 500,
};

describe('calcDoors — состав по виду (Двери и установка)', () => {
  it('распашная — как без флага установки', () => {
    const o = interOpening('swing');
    const base = calcDoors(o, skand, false);
    const install = calcDoors(o, skand, false, true);
    expect(install.rows.map((r) => [r.k, r.q])).toEqual(base.rows.map((r) => [r.k, r.q]));
  });

  it('двустворчатая — два полотна, 4 петли, 2 ручки', () => {
    const res = calcDoors(
      interOpening('double', { leftLeafMm: '600', rightLeafMm: '700' }),
      skand,
      false,
      true,
    );
    expect(rowQty(res, 'blade600')).toBe(1);
    expect(rowQty(res, 'blade700')).toBe(1);
    expect(rowQty(res, 'box')).toBe(3);
    expect(rowQty(res, 'hinge')).toBe(4);
    expect(rowQty(res, 'handle')).toBe(2);
    expect(rowQty(res, 'lock')).toBe(1);
    expect(res.per[0]!.lines).toContain('Полотна 600 и 700 мм');
  });

  it('двустворчатая — без ширин полотен', () => {
    const res = calcDoors(interOpening('double'), skand, false, true);
    expect(rowQty(res, 'blade?')).toBe(2);
    expect(res.per[0]!.lines).toContain('Два полотна: ширина не указана');
    expect(rowQty(res, 'hinge')).toBe(4);
  });

  it('скрытая — без коробки, наличника и добора', () => {
    const res = calcDoors(interOpening('hidden'), skand, false, true);
    expect(res.rows.some((r) => r.k === 'box')).toBe(false);
    expect(res.rows.some((r) => r.k.startsWith('d'))).toBe(false);
    expect(res.rows.some((r) => r.k === 'nal')).toBe(false);
    expect(res.per[0]!.lines).toContain('Скрытый короб в комплекте');
    expect(rowQty(res, 'hinge')).toBe(2);
  });

  it('купе — механизм купе, без коробки и петель', () => {
    const res = calcDoors(interOpening('sliding'), skand, false, true);
    expect(res.rows.some((r) => r.k === 'box')).toBe(false);
    expect(res.rows.some((r) => r.k === 'hinge')).toBe(false);
    expect(rowQty(res, 'coupe')).toBe(1);
    expect(res.per[0]!.lines).toContain('Механизм купе');
    expect(rowQty(res, 'nal')).toBe(5);
  });
});

describe('calcDoors — Только двери не меняется при выбранном виде', () => {
  const kinds: DoorInterKind[] = ['double', 'hidden', 'sliding'];

  it.each(kinds)('вид %s — расчёт как у распашной', (kind) => {
    const o = interOpening(kind, {
      leftLeafMm: '600',
      rightLeafMm: '700',
    });
    const swing = calcDoors(interOpening('swing'), skand, true);
    const onlyDoors = calcDoors(o, skand, true, false);
    expect(onlyDoors.rows.map((r) => [r.k, r.q])).toEqual(swing.rows.map((r) => [r.k, r.q]));
  });
});

describe('calcDoors — предложение и экран', () => {
  const kinds: DoorInterKind[] = ['swing', 'double', 'hidden', 'sliding'];

  it.each(kinds)('итог предложения = итогу строк для %s', (kind) => {
    const openings = interOpening(kind, {
      leftLeafMm: '600',
      rightLeafMm: '700',
    });
    const res = calcDoors(openings, skand, true, true);
    const displayRows = applyAccessoryRowNames(res.rows, {});
    const screen = totals(displayRows, fullPrices, 5);
    const payload = buildOfferPayload(
      openings,
      skand,
      fullPrices,
      5,
      true,
      { client: '', phone: '', address: '' },
      {},
      true,
    );
    let offerSum = 0;
    payload.rows.forEach((r) => {
      if (r[2] != null) offerSum += r[1] * r[2];
    });
    const offerDsc = Math.round((offerSum * 5) / 100);
    expect(offerSum - offerDsc).toBe(screen.total);
  });
});