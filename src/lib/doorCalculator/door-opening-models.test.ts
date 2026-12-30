import { describe, expect, it } from 'vitest';
import { calcDoors, newOpening } from './calc';
import { emptyMainPicks } from './door-main-picks';
import {
  resolveCatalogModelForOpening,
  type DoorOpeningPicks,
} from './door-opening-models';
import {
  catalogBladeUnbillable,
  doorModelFitOpening,
  doorModelFitsOpening,
} from './door-opening-pick';
import { totals, priceOfRow } from './calc';
import type { DoorCatalogModel, DoorOpening } from './types';

const modelA: DoorCatalogModel = {
  id: 'a',
  name: 'Скандинавия A',
  maker: 'M',
  price: 1000,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

const modelB: DoorCatalogModel = {
  id: 'b',
  name: 'Скандинавия B',
  maker: 'M',
  price: 2000,
  blades: [{ w: 700, from: 751, to: 850 }],
  section: 'inter',
};

describe('per-opening model picks', () => {
  it('two openings with different models yield both names in calc lines', () => {
    const o1: DoorOpening = { ...newOpening(1), type: 'inter', w: '900', h: '2100', room: 'Зал' };
    const o2: DoorOpening = { ...newOpening(2), type: 'inter', w: '800', h: '2100', room: 'Спальня' };
    const openings = [o1, o2];
    const main = {
      ...emptyMainPicks(),
      inter: {
        modelId: 'a',
        catalogColor: null,
        manual: { on: false, name: '', maker: '' },
      },
    };
    const openingPicks: DoorOpeningPicks = {
      [o2.id]: {
        modelId: 'b',
        catalogColor: null,
        manual: { on: false, name: '', maker: '' },
      },
    };
    const legacy = modelA;
    const resolve = (o: DoorOpening) =>
      resolveCatalogModelForOpening(o, openings, [modelA, modelB], main, legacy, openingPicks);

    expect(resolve(o1)?.id).toBe('a');
    expect(resolve(o2)?.id).toBe('b');

    const res = calcDoors(openings, legacy, false, true, true, resolve);
    const lines1 = res.per[0]!.lines.join(' ');
    const lines2 = res.per[1]!.lines.join(' ');
    expect(lines1).toContain('Скандинавия A');
    expect(lines2).toContain('Скандинавия B');
  });
});

describe('door height fit warnings', () => {
  it('warns when door leaf is taller than opening', () => {
    const o: DoorOpening = { ...newOpening(1), type: 'inter', w: '900', h: '2030' };
    const fit = doorModelFitOpening(modelA, o);
    expect(fit.st).toBe('height');
    expect(fit.text).toBe('Полотно 2000 мм выше проёма');
  });

  it('low opening height: width still fits, blade billable, warning in lines', () => {
    const o: DoorOpening = { ...newOpening(1), type: 'inter', w: '900', h: '2000' };
    expect(doorModelFitsOpening(modelA, o)).toBe(true);
    expect(catalogBladeUnbillable(modelA, o)).toBe(false);
    const res = calcDoors([o], modelA, false, true, true);
    const bladeRow = res.rows.find((r) => r.pk === 'blade');
    expect(bladeRow?.billable).not.toBe(false);
    expect(res.per[0]!.lines.some((l) => l.includes('выше проёма'))).toBe(true);
    const t = totals(res.rows, { blade: 10_000 }, 0);
    expect(priceOfRow({ blade: 10_000 }, 'blade')).toBe(10_000);
    expect(t.sum).toBeGreaterThan(0);
  });
});