// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { newOpening } from './calc';
import { doorRatesByCode, type DoorRateItem } from './partner-door-rates';
import {
  buildDoorServiceRows,
  doorServicesTotals,
  heightSurchargeSum,
  openingMeasureGaps,
} from './services';

function rates(codes: Array<[string, number]>): Map<string, DoorRateItem> {
  const items: DoorRateItem[] = codes.map(([code, price]) => ({
    code,
    name: code,
    unit: 'шт',
    price,
  }));
  return doorRatesByCode(items);
}

describe('buildDoorServiceRows', () => {
  it('orders install codes and merges qty', () => {
    const o1 = newOpening(1);
    o1.type = 'entry';
    o1.w = '900';
    o1.h = '2000';
    o1.depth = '120';
    const o2 = { ...newOpening(2), type: 'arch' as const, w: '800', h: '2000', depth: '100' };
    const rows = buildDoorServiceRows(
      [o1, o2],
      rates([
        ['inst_entry', 5000],
        ['portal', 3000],
      ]),
      { measure: false, trip: false, lift: false, liftFloors: 1 },
      [],
    );
    expect(rows.map((r) => r.code)).toEqual([
      'inst_entry',
      'portal',
      'dobor',
      'nal',
    ]);
    expect(rows.find((r) => r.code === 'inst_entry')?.qty).toBe(1);
  });

  it('maps four inter kinds', () => {
    const kinds = ['swing', 'double', 'sliding', 'hidden'] as const;
    const codes = ['inst_swing', 'inst_double', 'inst_slide', 'inst_hidden'];
    kinds.forEach((kind, i) => {
      const o = newOpening(1);
      o.interKind = kind;
      o.depth = '200';
      const rows = buildDoorServiceRows([o], rates([[codes[i], 1000]]), {
        measure: false,
        trip: false,
        lift: false,
        liftFloors: 1,
      }, []);
      expect(rows[0]?.code).toBe(codes[i]);
    });
  });

  it('height surcharge sums per opening', () => {
    const o = newOpening(1);
    o.h = '2120';
    o.depth = '150';
    const map = rates([['inst_swing', 10000]]);
    const { sum } = heightSurchargeSum([o], map, {});
    expect(sum).toBe(Math.round((10000 * 5) / 100));
  });
});

describe('openingMeasureGaps', () => {
  it('flags double leaf widths', () => {
    const o = newOpening(1);
    o.interKind = 'double';
    o.w = '1400';
    o.h = '2000';
    o.depth = '120';
    const gaps = openingMeasureGaps([o]);
    expect(gaps[0]?.missing).toContain('ширина полотен');
  });
});

describe('doorServicesTotals', () => {
  it('applies separate discount on total', () => {
    const o = newOpening(1);
    o.depth = '150';
    const map = rates([['inst_swing', 1000]]);
    const rows = buildDoorServiceRows([o], map, {
      measure: false,
      trip: false,
      lift: false,
      liftFloors: 1,
    }, []);
    const t = doorServicesTotals(rows, [o], map, {}, 'discount', 10, true);
    expect(t.sum).toBe(1000);
    expect(t.adjAmount).toBe(-100);
    expect(t.total).toBe(900);
  });
});