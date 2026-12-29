import { describe, expect, it } from 'vitest';
import type { DoorCatalogModel, DoorOpening } from './types';
import { doorModelFitsOpening, filterCatalogForOpening } from './door-opening-pick';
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

describe('doorModelFitsOpening', () => {
  it('matches blade width from opening measure', () => {
    const o: DoorOpening = { ...newOpening(1), type: 'inter', w: '900', h: '2100' };
    expect(doorModelFitsOpening(interBladed, o)).toBe(true);
    expect(doorModelFitsOpening(interOther, o)).toBe(false);
  });

  it('filters catalog for opening', () => {
    const o: DoorOpening = { ...newOpening(1), type: 'inter', w: '900' };
    expect(filterCatalogForOpening([interBladed, interOther], o).map((m) => m.id)).toEqual(['a']);
  });

  it('shows models while width is not set on the opening', () => {
    const o: DoorOpening = { ...newOpening(1), type: 'inter', w: '' };
    expect(filterCatalogForOpening([interBladed, interOther], o)).toHaveLength(2);
  });
});