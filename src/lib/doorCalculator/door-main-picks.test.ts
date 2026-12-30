import { describe, expect, it } from 'vitest';
import { calcDoors, newOpening } from './calc';
import type { DoorCatalogModel } from './types';
import {
  allDoorGroupsChosen,
  emptyMainPicks,
  normalizeMainPicks,
  doorMainModelUseCount,
  doorMainUseLine,
  pendingDoorGroup,
  pricesForSignaturesEquivalent,
  resolveCatalogModelForOpening,
  splitDoorGroupPick,
} from './door-main-picks';

const inter: DoorCatalogModel = {
  id: 'inter-m',
  name: 'Межкомнатная',
  maker: 'A',
  price: 10_000,
  blades: [{ w: 800, from: 700, to: 900 }],
  section: 'inter',
};

const entry: DoorCatalogModel = {
  id: 'entry-m',
  name: 'Входная',
  maker: 'B',
  price: 20_000,
  blades: [{ w: 900, from: 850, to: 950 }],
  section: 'entry',
};

describe('door main picks per group', () => {
  it('считает полотно и входную дверь по разным моделям групп', () => {
    const openings = [
      { ...newOpening(1, 'Кухня'), type: 'inter' as const, w: '800', h: '2000' },
      { ...newOpening(2, 'Холл'), type: 'entry' as const, w: '900', h: '2100' },
    ];
    expect(splitDoorGroupPick(openings)).toBe(true);
    const main = {
      ...emptyMainPicks(),
      inter: {
        modelId: 'inter-m',
        catalogColor: null,
        manual: { on: false, name: '', maker: '' },
      },
      entry: {
        modelId: 'entry-m',
        catalogColor: null,
        manual: { on: false, name: '', maker: '' },
      },
    };
    expect(allDoorGroupsChosen(openings, main)).toBe(true);
    expect(pendingDoorGroup(openings, { ...main, entry: null })).toBe('entry');

    const resolve = (o: (typeof openings)[0]) =>
      resolveCatalogModelForOpening(o, openings, [inter, entry], main, null);

    const res = calcDoors(openings, null, false, false, true, resolve);
    const interInfo = res.per.find((p) => p.o.type === 'inter')!;
    const entryInfo = res.per.find((p) => p.o.type === 'entry')!;
    expect(interInfo.lines.some((l) => l.includes('800'))).toBe(true);
    expect(entryInfo.lines.some((l) => /Входная|900/.test(l))).toBe(true);
    expect(res.rows.some((r) => r.pk === 'blade')).toBe(true);
    expect(res.rows.some((r) => r.pk === 'entry')).toBe(true);
  });

  it('normalizeMainPicks: ручная модель при смешанных проёмах попадает в обе группы', () => {
    const openings = [
      { ...newOpening(1, 'Кухня'), type: 'inter' as const },
      { ...newOpening(2, 'Холл'), type: 'entry' as const },
    ];
    const main = normalizeMainPicks(
      null,
      {
        modelId: null,
        manual: { on: true, name: 'Своя', maker: 'Мастер' },
      },
      openings,
      [],
    );
    expect(main.inter?.manual.on).toBe(true);
    expect(main.inter?.manual.name).toBe('Своя');
    expect(main.entry?.manual.on).toBe(true);
    expect(main.entry?.manual.name).toBe('Своя');
  });

  it('normalizeMainPicks: без каталога входная модель не уходит в inter', () => {
    const openings = [
      { ...newOpening(1, 'Кухня'), type: 'inter' as const },
      { ...newOpening(2, 'Холл'), type: 'entry' as const },
    ];
    const empty = normalizeMainPicks(
      null,
      { modelId: 'entry-m', manual: { on: false, name: '', maker: '' } },
      openings,
      [],
    );
    expect(empty.inter).toBeNull();
    expect(empty.entry).toBeNull();

    const withCatalog = normalizeMainPicks(
      null,
      { modelId: 'entry-m', manual: { on: false, name: '', maker: '' } },
      openings,
      [entry],
    );
    expect(withCatalog.inter).toBeNull();
    expect(withCatalog.entry?.modelId).toBe('entry-m');
  });

  it('pricesForSignaturesEquivalent: старый pricesFor не считается сменой модели', () => {
    const openings = [
      { ...newOpening(1, 'Кухня'), type: 'inter' as const },
      { ...newOpening(2, 'Холл'), type: 'entry' as const },
    ];
    expect(
      pricesForSignaturesEquivalent('entry-m', 'inter:inter-m|entry:entry-m', openings),
    ).toBe(true);
    expect(
      pricesForSignaturesEquivalent('inter-m', 'inter:inter-m|entry:entry-m', openings),
    ).toBe(true);
    expect(pricesForSignaturesEquivalent('other', 'inter:inter-m|entry:entry-m', openings)).toBe(
      false,
    );
  });

  it('doorMainUseLine: во всех проёмах и частично', () => {
    expect(doorMainUseLine({ use: 3, total: 3 })).toBe('Стоит во всех проёмах');
    expect(doorMainUseLine({ use: 1, total: 2 })).toBe('Стоит в 1 из 2 проёмов');
    expect(doorMainUseLine({ use: 2, total: 5 })).toBe('Стоит в 2 из 5 проёмов');
  });

  it('doorMainModelUseCount: считает проёмы группы, где модель подходит', () => {
    const openings = [
      { ...newOpening(1, 'А'), type: 'inter' as const, w: '800', h: '2000' },
      { ...newOpening(2, 'Б'), type: 'inter' as const, w: '950', h: '2100' },
      { ...newOpening(3, 'В'), type: 'entry' as const, w: '900', h: '2100' },
    ];
    const all = doorMainModelUseCount(openings, 'inter', inter);
    expect(all).toEqual({ use: 1, total: 2 });
    expect(doorMainUseLine(all!)).toBe('Стоит в 1 из 2 проёмов');

    const bothFit = doorMainModelUseCount(
      [
        { ...newOpening(1), type: 'inter' as const, w: '800', h: '2000' },
        { ...newOpening(2), type: 'inter' as const, w: '820', h: '2000' },
      ],
      'inter',
      inter,
    );
    expect(bothFit).toEqual({ use: 2, total: 2 });
    expect(doorMainUseLine(bothFit!)).toBe('Стоит во всех проёмах');
  });
});