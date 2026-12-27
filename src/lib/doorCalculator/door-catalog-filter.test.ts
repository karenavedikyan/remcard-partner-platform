import { describe, expect, it } from 'vitest';
import type { DoorCatalogModel } from './types';
import {
  emptyDoorCatalogFilters,
  filterDoorCatalogModels,
  matchesDoorCatalogSearch,
} from './door-catalog-filter';

const models: DoorCatalogModel[] = [
  {
    id: '1',
    name: 'Скандинавия Престиж',
    maker: 'Тандор',
    colors: ['Белый снежный'],
    coat: 'Эмаль',
    price: 9800,
    blades: null,
    section: 'inter',
  },
  {
    id: '2',
    name: 'Графит',
    maker: 'Волховец',
    colors: ['Графитовый'],
    coat: 'ПЭТ',
    price: 12500,
    blades: null,
    section: 'inter',
  },
];

describe('door-catalog-filter', () => {
  it('matches search without case and ё/е', () => {
    expect(matchesDoorCatalogSearch(models[0], 'прест')).toBe(true);
    expect(matchesDoorCatalogSearch(models[0], 'тандор')).toBe(true);
    expect(matchesDoorCatalogSearch(models[0], 'снежный')).toBe(true);
    expect(matchesDoorCatalogSearch(models[0], 'снежный')).toBe(
      matchesDoorCatalogSearch(models[0], 'снежный'.replace('е', 'ё')),
    );
    expect(matchesDoorCatalogSearch(models[1], 'волховец')).toBe(true);
  });

  it('combines maker, coat and price filters', () => {
    const f = emptyDoorCatalogFilters();
    f.makers.push('Тандор');
    f.coats.push('Эмаль');
    f.priceFrom = '9000';
    f.priceTo = '10000';
    expect(filterDoorCatalogModels(models, '', f).map((m) => m.id)).toEqual(['1']);
  });

  it('filters by color name in query', () => {
    expect(filterDoorCatalogModels(models, 'графитов', emptyDoorCatalogFilters()).map((m) => m.id)).toEqual([
      '2',
    ]);
  });
});