import { describe, expect, it } from 'vitest';
import { buildDoorCrewLines } from '@/lib/doorCalculator/door-crew';
import { buildDoorPurchaseLines, doorPurchaseDraftKey } from '@/lib/doorCalculator/door-purchase';
import { doorProfitReadiness } from '@/lib/doorCalculator/door-profit';
import type { DoorServiceRow } from '@/lib/doorCalculator/services';
import type { CalcRow } from '@/lib/doorCalculator/types';

const row: CalcRow = {
  k: 'box',
  pk: 'box',
  name: 'Короб',
  q: 2,
};

const svc: DoorServiceRow = {
  id: 'inst_swing',
  kind: 'rate',
  code: 'inst_swing',
  name: 'Установка',
  unit: 'шт',
  qty: 1,
  removable: false,
  qtyEditable: false,
};

describe('doorProfitReadiness', () => {
  it('shows profit when purchase and crew pays are filled', () => {
    const draftKey = doorPurchaseDraftKey(row, {}, null, null);
    const purchase = buildDoorPurchaseLines([row], null, [], {}, { [draftKey]: '1000' }, null);
    const crew = buildDoorCrewLines([svc], { inst_swing: '2500' });
    const res = doorProfitReadiness(10_000, purchase, crew, true);
    expect(res.ready).toBe(true);
    if (!res.ready) return;
    expect(res.snapshot.buyTotal).toBe(2000);
    expect(res.snapshot.crewTotal).toBe(2500);
    expect(res.snapshot.profit).toBe(5500);
    expect(res.snapshot.pct).toBe(55);
  });

  it('lists missing crew pays', () => {
    const draftKey = doorPurchaseDraftKey(row, {}, null, null);
    const purchase = buildDoorPurchaseLines([row], null, [], {}, { [draftKey]: '500' }, null);
    const crew = buildDoorCrewLines([svc], {});
    const res = doorProfitReadiness(5000, purchase, crew, true);
    expect(res.ready).toBe(false);
    if (res.ready) return;
    expect(res.missing.join(' ')).toMatch(/оплата/);
  });
});