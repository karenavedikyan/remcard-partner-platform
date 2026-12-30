import type { BladeGridRow, PriceKey } from './types';

/** Коробка: вычет из глубины стены, мм */
export const BOX_DEPTH_MM = 65;

export const STANDARD_BLADE_GRID: BladeGridRow[] = [
  { w: 600, from: 700, to: 790 },
  { w: 700, from: 791, to: 850 },
  { w: 800, from: 851, to: 940 },
  { w: 900, from: 941, to: 1040 },
];

export const DEFAULT_DOBOR_SIZES = [100, 150, 200] as const;

export const PRICE_LABELS: [PriceKey | 'blade', string][] = [
  ['blade', 'Полотно'],
  ['entry', 'Входная дверь'],
  ['box', 'Коробка'],
  ['d100', 'Добор 100'],
  ['d150', 'Добор 150'],
  ['d200', 'Добор 200'],
  ['planka', 'Стыковочная планка'],
  ['nal', 'Наличник'],
  ['sill', 'Порог'],
  ['hinge', 'Петля'],
  ['handle', 'Ручка'],
  ['lock', 'Замок'],
  ['zav', 'Завёртка'],
  ['coupe', 'Механизм купе'],
];

export const COMPARE_ROW_GROUPS: [string, RegExp][] = [
  ['Полотна', /^blade/],
  ['Входная дверь', /^entry/],
  ['Коробка', /^box$/],
  ['Добор', /^d\d/],
  ['Стыковочная планка', /^planka$/],
  ['Наличник', /^nal$/],
  ['Петли', /^hinge$/],
  ['Ручки', /^handle$/],
  ['Замки', /^lock$/],
  ['Завёртки', /^zav$/],
  ['Порог', /^sill$/],
  ['Механизм купе', /^coupe$/],
];

export const MAX_COMPARE_VARIANTS = 4;