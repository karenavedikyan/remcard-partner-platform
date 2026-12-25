import type { DoorServiceAddons, DoorServiceRow } from './services';

export function pluralRu(n: number, one: string, few: string, many: string): string {
  const m10 = Math.abs(n) % 10;
  const m100 = Math.abs(n) % 100;
  const w =
    m10 === 1 && m100 !== 11
      ? one
      : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)
        ? few
        : many;
  return `${n} ${w}`;
}

const INSTALL_CODES = new Set([
  'inst_swing',
  'inst_double',
  'inst_slide',
  'inst_hidden',
  'inst_entry',
  'portal',
  'dobor',
  'sill',
  'demont',
  'widen',
  'narrow',
  'trim',
]);

export function serviceRowQtyLabel(
  row: DoorServiceRow,
  addons?: DoorServiceAddons,
): string {
  const q =
    row.code === 'lift' ? Math.max(1, addons?.liftFloors ?? row.qty) : row.qty;
  const code = row.code;
  if (code === 'measure' || code === 'trip') {
    return pluralRu(q, 'выезд', 'выезда', 'выездов');
  }
  if (code === 'lift') {
    return pluralRu(q, 'этаж', 'этажа', 'этажей');
  }
  if (code === 'nal') {
    return pluralRu(q, 'сторона', 'стороны', 'сторон');
  }
  if (code === 'hinge' || code === 'handle' || code === 'lock') {
    return pluralRu(q, 'дверь', 'двери', 'дверей');
  }
  if (INSTALL_CODES.has(code)) {
    return pluralRu(q, 'проём', 'проёма', 'проёмов');
  }
  if (row.kind === 'custom') {
    return pluralRu(q, 'шт', 'шт', 'шт');
  }
  return pluralRu(q, 'шт', 'шт', 'шт');
}