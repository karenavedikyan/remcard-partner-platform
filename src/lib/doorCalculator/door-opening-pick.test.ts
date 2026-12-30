import { describe, expect, it } from 'vitest';
import type { DoorCatalogModel, DoorOpening } from './types';
import {
  doorModelFitForPick,
  doorModelFitsOpening,
  doorModelPickRank,
  filterCatalogForOpening,
} from './door-opening-pick';
import { newOpening } from './calc';

const interBladed: DoorCatalogModel = {
  id: 'a',
  name: 'A',
  maker: 'M',
  price: 1000,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

const interOther: DoorCatalogModel = {
  id: 'b',
  name: 'B',
  maker: 'M',
  price: 2000,
  blades: [{ w: 700, from: 751, to: 850 }],
  section: 'inter',
};

const interBoth: DoorCatalogModel = {
  id: 'c',
  name: 'C',
  maker: 'M',
  price: 3000,
  blades: [
    { w: 800, from: 851, to: 940 },
    { w: 700, from: 751, to: 850 },
  ],
  section: 'inter',
};

describe('doorModelFitsOpening', () => {
  it('matches blade width from opening measure', () => {
    const o: DoorOpening = { ...newOpening(1), type: 'inter', w: '900', h: '2100' };
    expect(doorModelFitsOpening(interBladed, o)).toBe(true);
    expect(doorModelFitsOpening(interOther, o)).toBe(false);
  });

  it('filters catalog for opening by section', () => {
    const o: DoorOpening = { ...newOpening(1), type: 'inter', w: '900' };
    expect(filterCatalogForOpening([interBladed, interOther], o).map((m) => m.id)).toEqual([
      'a',
      'b',
    ]);
  });

  it('shows models while width is not set on the opening', () => {
    const o: DoorOpening = { ...newOpening(1), type: 'inter', w: '' };
    expect(filterCatalogForOpening([interBladed, interOther], o)).toHaveLength(2);
  });
});

describe('doorModelFitForPick on object', () => {
  const oWide: DoorOpening = { ...newOpening(1), type: 'inter', w: '900', room: 'Зал' };
  const oNarrow: DoorOpening = { ...newOpening(2), type: 'inter', w: '800', room: 'Спальня' };

  it('rank 0 when model fits all openings', () => {
    expect(doorModelPickRank(interBoth, [oWide, oNarrow])).toBe(0);
    expect(doorModelFitForPick(interBoth, [oWide, oNarrow]).text).toContain('Подходит');
  });

  it('rank 1 when model fits only part of openings', () => {
    expect(doorModelPickRank(interBladed, [oWide, oNarrow])).toBe(1);
    const fit = doorModelFitForPick(interBladed, [oWide, oNarrow]);
    expect(fit.good).toBe(1);
    expect(fit.n).toBe(2);
    expect(fit.text).toContain('Спальня');
  });

  it('rank 2 when model fits none', () => {
    const oHuge: DoorOpening = { ...newOpening(3), type: 'inter', w: '1200' };
    const oWideToo: DoorOpening = { ...newOpening(4), type: 'inter', w: '950' };
    expect(doorModelPickRank(interOther, [oHuge, oWideToo])).toBe(2);
    expect(doorModelFitForPick(interOther, [oHuge, oWideToo]).text).toContain(
      'ни для одного проёма',
    );
  });
});