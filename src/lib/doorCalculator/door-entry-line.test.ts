import { describe, expect, it } from 'vitest';
import { calcDoors, newOpening, priceOfRow, totals } from './calc';
import { DEMO_DOOR_MODELS } from './modelSource';
import type { DoorCatalogModel } from './types';

const skand = DEMO_DOOR_MODELS[0];

const entryModel: DoorCatalogModel = {
  id: 'entry-test',
  name: 'Страж',
  maker: 'Тандор',
  color: 'Антрацит',
  colors: ['Антрацит'],
  price: 42_000,
  section: 'entry',
  blades: [{ w: 900, from: 851, to: 960 }],
};

describe('calcDoors — входная дверь в расчёте (Э-7)', () => {
  it('один входной и один межкомнатный проём: обе двери в спецификации, входная в итоге', () => {
    const openings = [
      { ...newOpening(1), type: 'entry' as const, w: '900', h: '2100', depth: '200' },
      { ...newOpening(2), type: 'inter' as const, w: '900', h: '2050', depth: '250' },
    ];
    const res = calcDoors(openings, skand, true);
    expect(res.rows.some((r) => r.pk === 'blade' && r.k === 'blade800')).toBe(true);
    const entryRow = res.rows.find((r) => r.pk === 'entry');
    expect(entryRow?.k).toBe('entry|none');
    expect(entryRow?.specSub).toBe('не выбрана');

    const prices = { blade: 9_800, entry: 42_000 };
    let doorSum = 0;
    for (const r of res.rows.filter((x) => x.pk === 'blade' || x.pk === 'entry')) {
      expect(r.billable).not.toBe(false);
      const p = priceOfRow(prices, r.pk);
      expect(p).toBeGreaterThan(0);
      doorSum += p! * r.q;
    }
    expect(doorSum).toBe(9_800 + 42_000);
  });

  it('входная из каталога по размеру замера — цена из модели', () => {
    const openings = [
      { ...newOpening(1), type: 'entry' as const, w: '900', h: '2100', depth: '200' },
    ];
    const res = calcDoors(openings, entryModel, false);
    const entryRow = res.rows.find((r) => r.pk === 'entry');
    expect(entryRow?.billable).not.toBe(false);
    expect(entryRow?.specTitle).toBe('Входная дверь Страж');
    expect(entryRow?.specSub).toBe('Антрацит · 900');
    const t = totals(res.rows, { entry: entryModel.price }, 0);
    expect(t.total).toBe(42_000);
  });

  it('без строки входной двери в режиме «только установка»', () => {
    const openings = [
      { ...newOpening(1), type: 'entry' as const, w: '900', h: '2100', depth: '200' },
    ];
    const res = calcDoors(openings, entryModel, false, false, false);
    expect(res.rows.some((r) => r.pk === 'entry')).toBe(false);
  });
});