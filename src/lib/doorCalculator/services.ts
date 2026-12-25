import { dobEff } from './calc';
import { openingHeightInstallSurchargePct } from './install';
import type { DoorInstallWork, DoorOpening } from './types';
import type { DoorRateItem } from './partner-door-rates';
import { serviceRowQtyLabel } from './service-labels';

export const HEIGHT_SURCHARGE_ROW_ID = 'height_surcharge';

export type DoorServiceAddons = {
  measure: boolean;
  trip: boolean;
  lift: boolean;
  liftFloors: number;
};

export type DoorCustomServiceLine = {
  id: string;
  name: string;
  qty: number;
};

export type DoorServiceRowKind =
  | 'rate'
  | 'height_surcharge'
  | 'custom'
  | 'measure'
  | 'trip'
  | 'lift';

export type DoorServiceRow = {
  id: string;
  kind: DoorServiceRowKind;
  code: string;
  name: string;
  unit: string;
  qty: number;
  /** Подпись в колонке цены (надбавка за высоту) */
  priceHint?: string;
  /** Текст под названием (проёмы с % для высоты) */
  detail?: string;
  removable: boolean;
  qtyEditable: boolean;
};

export type DoorServicePriceOverrides = Record<string, number | null | ''>;

export type DoorServiceAdjMode = 'discount' | 'surcharge';

export type DoorServicesTotals = {
  sum: number;
  none: number;
  adjPct: number;
  adjAmount: number;
  total: number;
};

const INSTALL_WORK_CODE: Record<DoorInstallWork, string> = {
  demount_old: 'demont',
  widen: 'widen',
  narrow: 'narrow',
  trim_blade: 'trim',
};

function installCode(o: DoorOpening): string {
  if (o.type === 'arch') return 'portal';
  if (o.type === 'entry') return 'inst_entry';
  if (o.type === 'inter') {
    switch (o.interKind) {
      case 'double':
        return 'inst_double';
      case 'sliding':
        return 'inst_slide';
      case 'hidden':
        return 'inst_hidden';
      default:
        return 'inst_swing';
    }
  }
  return 'inst_swing';
}

function nalSides(o: DoorOpening): number {
  if (o.type === 'inter' && o.interKind === 'hidden') return 0;
  return (o.nalF ? 1 : 0) + (o.nalB ? 1 : 0);
}

function hingeDoorCount(o: DoorOpening): number {
  if (o.type !== 'inter' || !o.hinge || o.interKind === 'sliding') return 0;
  return o.interKind === 'double' ? 2 : 1;
}

function handleDoorCount(o: DoorOpening): number {
  if (o.type !== 'inter' || !o.handle) return 0;
  return o.interKind === 'double' ? 2 : 1;
}

function lockDoorCount(o: DoorOpening): number {
  if (o.type !== 'inter' || !o.lock) return 0;
  return 1;
}

function rateMeta(
  rates: Map<string, DoorRateItem>,
  code: string,
  fallbackName: string,
  fallbackUnit = 'шт',
): { name: string; unit: string } {
  const r = rates.get(code);
  return {
    name: r?.name ?? fallbackName,
    unit: r?.unit ?? fallbackUnit,
  };
}

function pushQty(map: Map<string, number>, code: string, q: number) {
  if (q <= 0) return;
  map.set(code, (map.get(code) ?? 0) + q);
}

export function buildDoorServiceRows(
  openings: DoorOpening[],
  rates: Map<string, DoorRateItem>,
  addons: DoorServiceAddons,
  customLines: DoorCustomServiceLine[],
): DoorServiceRow[] {
  const qtyByCode = new Map<string, number>();

  if (addons.measure) pushQty(qtyByCode, 'measure', 1);
  if (addons.trip) pushQty(qtyByCode, 'trip', 1);
  if (addons.lift) pushQty(qtyByCode, 'lift', Math.max(1, addons.liftFloors));

  openings.forEach((o) => {
    pushQty(qtyByCode, installCode(o), 1);

   const hidden = o.type === 'inter' && o.interKind === 'hidden';
    if (!hidden && dobEff(o)) pushQty(qtyByCode, 'dobor', 1);

    const nal = nalSides(o);
    if (nal) pushQty(qtyByCode, 'nal', nal);

    if (o.type === 'inter') {
      pushQty(qtyByCode, 'hinge', hingeDoorCount(o));
      pushQty(qtyByCode, 'lock', lockDoorCount(o));
      pushQty(qtyByCode, 'handle', handleDoorCount(o));
    }

    if (o.sill) pushQty(qtyByCode, 'sill', 1);

    for (const w of o.installWorks ?? []) {
      const code = INSTALL_WORK_CODE[w];
      if (code) pushQty(qtyByCode, code, 1);
    }
  });

  const orderedCodes: string[] = [];
  const order = [
    'measure',
    'inst_swing',
    'inst_double',
    'inst_slide',
    'inst_hidden',
    'inst_entry',
    'portal',
    'dobor',
    'nal',
    'hinge',
    'lock',
    'handle',
    'sill',
    'demont',
    'widen',
    'narrow',
    'trim',
    'trip',
    'lift',
  ];
  const INSTALL_CODES = new Set([
    'inst_swing',
    'inst_double',
    'inst_slide',
    'inst_hidden',
    'inst_entry',
    'portal',
  ]);
  for (const code of order) {
    if (qtyByCode.has(code)) orderedCodes.push(code);
  }
  for (const code of qtyByCode.keys()) {
    if (!orderedCodes.includes(code)) orderedCodes.push(code);
  }

  const rows: DoorServiceRow[] = [];
  for (const code of orderedCodes) {
    const qty = qtyByCode.get(code)!;
    const meta = rateMeta(rates, code, code);
    rows.push({
      id: code,
      kind: code === 'measure' ? 'measure' : code === 'trip' ? 'trip' : code === 'lift' ? 'lift' : 'rate',
      code,
      name: meta.name,
      unit: meta.unit,
      qty,
      removable: code === 'measure' || code === 'trip' || code === 'lift',
      qtyEditable: code === 'lift',
    });
  }

  const heightRow = buildHeightSurchargeRow(openings, rates);
  if (heightRow) {
    let insertAfter = -1;
    rows.forEach((r, i) => {
      if (INSTALL_CODES.has(r.code)) insertAfter = i;
    });
    rows.splice(insertAfter + 1, 0, heightRow);
  }

  for (const c of customLines) {
    rows.push({
      id: `custom:${c.id}`,
      kind: 'custom',
      code: 'custom',
      name: c.name.trim() || 'Своя строка',
      unit: 'шт',
      qty: Math.max(1, c.qty),
      removable: true,
      qtyEditable: true,
    });
  }

  return rows;
}

function effectiveUnitPrice(
  row: DoorServiceRow,
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
): number | null {
  if (row.kind === 'height_surcharge') return null;
  const o = overrides[row.id];
  if (o === '') return null;
  if (typeof o === 'number' && Number.isFinite(o)) return o;
  if (o === null) return null;
  const fromRate = rates.get(row.code)?.price;
  return fromRate != null && Number.isFinite(fromRate) ? fromRate : null;
}

/** Сумма надбавки за высоту по проёмам (округление по каждому проёму). */
export function heightSurchargeSum(
  openings: DoorOpening[],
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
): { sum: number; parts: Array<{ opening: number; pct: number; amount: number }> } {
  let sum = 0;
  const parts: Array<{ opening: number; pct: number; amount: number }> = [];
  openings.forEach((o, idx) => {
    const pct = openingHeightInstallSurchargePct(o.h);
    if (pct == null) return;
    const code = installCode(o);
    const installPrice = effectiveUnitPrice(
      {
        id: code,
        kind: 'rate',
        code,
        name: '',
        unit: '',
        qty: 1,
        removable: false,
        qtyEditable: false,
      },
      rates,
      overrides,
    );
    if (installPrice == null) return;
    const amount = Math.round((installPrice * pct) / 100);
    if (amount > 0) {
      sum += amount;
      parts.push({ opening: idx + 1, pct, amount });
    }
  });
  return { sum, parts };
}

export function buildHeightSurchargeDetail(
  openings: DoorOpening[],
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
): string {
  const tall = openings
    .map((o, i) => ({ o, i, pct: openingHeightInstallSurchargePct(o.h) }))
    .filter((x) => x.pct != null);
  if (!tall.length) return '';
  const parts: string[] = [];
  for (const { o, i, pct } of tall) {
    const code = installCode(o);
    const price = effectiveUnitPrice(
      {
        id: code,
        kind: 'rate',
        code,
        name: '',
        unit: '',
        qty: 1,
        removable: false,
        qtyEditable: false,
      },
      rates,
      overrides,
    );
    parts.push(
      price != null
        ? `проём ${i + 1}: +${pct} %`
        : `проём ${i + 1}: +${pct} % (нет цены)`,
    );
  }
  const { parts: withAmount } = heightSurchargeSum(openings, rates, overrides);
  if (!withAmount.length && tall.length) return 'нет цены';
  return parts.join(', ');
}

function buildHeightSurchargeRow(
  openings: DoorOpening[],
  rates: Map<string, DoorRateItem>,
): DoorServiceRow | null {
  const hasTall = openings.some((o) => openingHeightInstallSurchargePct(o.h) != null);
  if (!hasTall) return null;

  const detail = buildHeightSurchargeDetail(openings, rates, {});

  return {
    id: HEIGHT_SURCHARGE_ROW_ID,
    kind: 'height_surcharge',
    code: HEIGHT_SURCHARGE_ROW_ID,
    name: 'Надбавка за высоту',
    unit: '—',
    qty: 1,
    priceHint: '1 % за 1 см',
    detail,
    removable: false,
    qtyEditable: false,
  };
}

export function serviceRowBaseSum(
  row: DoorServiceRow,
  openings: DoorOpening[],
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
): number | null {
  if (row.kind === 'height_surcharge') {
    const { sum, parts } = heightSurchargeSum(openings, rates, overrides);
    const anyTall = openings.some((o) => openingHeightInstallSurchargePct(o.h) != null);
    if (anyTall && !parts.length) return null;
    return sum;
  }
  const price = effectiveUnitPrice(row, rates, overrides);
  if (price == null) return null;
  return price * row.qty;
}

export function doorServiceUnitPrice(
  row: DoorServiceRow,
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
): number | null {
  if (row.kind === 'height_surcharge') return null;
  return effectiveUnitPrice(row, rates, overrides);
}

export function doorServicesTotals(
  rows: DoorServiceRow[],
  openings: DoorOpening[],
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
  adjMode: DoorServiceAdjMode,
  adjPctInput: string | number,
  showSeparate: boolean,
): DoorServicesTotals {
  let sum = 0;
  let none = 0;

  for (const row of rows) {
    const line = serviceRowBaseSum(row, openings, rates, overrides);
    if (line == null) none++;
    else sum += line;
  }

  const adjPct = Math.min(Math.max(parseFloat(String(adjPctInput).replace(',', '.')) || 0, 0), 100);
  const rawAdj = Math.round((sum * adjPct) / 100);
  const signedAdj = adjMode === 'discount' ? -rawAdj : rawAdj;

  let total = sum;
  if (adjPct > 0) {
    if (showSeparate) total = sum + signedAdj;
    else total = sum + signedAdj;
  }

  return {
    sum,
    none,
    adjPct,
    adjAmount: adjPct > 0 ? (showSeparate ? signedAdj : signedAdj) : 0,
    total,
  };
}

function adjFactor(adjMode: DoorServiceAdjMode, adjPct: number, showSeparate: boolean): number {
  if (showSeparate || adjPct <= 0) return 1;
  return adjMode === 'discount' ? 1 - adjPct / 100 : 1 + adjPct / 100;
}

export function serviceRowDisplayUnitPrice(
  row: DoorServiceRow,
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
  adjMode: DoorServiceAdjMode,
  adjPct: number,
  showSeparate: boolean,
): number | null {
  if (row.kind === 'height_surcharge') return null;
  const unit = doorServiceUnitPrice(row, rates, overrides);
  if (unit == null) return null;
  const factor = adjFactor(adjMode, adjPct, showSeparate);
  return Math.round(unit * factor);
}

export function serviceRowDisplaySum(
  row: DoorServiceRow,
  openings: DoorOpening[],
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
  adjMode: DoorServiceAdjMode,
  adjPct: number,
  showSeparate: boolean,
): number | null {
  const base = serviceRowBaseSum(row, openings, rates, overrides);
  if (base == null) return null;
  const factor = adjFactor(adjMode, adjPct, showSeparate);
  return Math.round(base * factor);
}

const DOUBLE_LEAF_LINE = /^Полотна \d+ и \d+ мм$/;

export function perOpeningGoodsLinesForUi(lines: string[]): string[] {
  return lines.filter((l) => !DOUBLE_LEAF_LINE.test(l));
}

const INSTALL_ONLY_GOODS_LINE =
  /^(Дверь|Погонаж|Полотно|Полотна |Два полотна|Коробка)/;

export function filterPerLinesForInstallOnly(lines: string[]): string[] {
  return lines.filter((l) => !INSTALL_ONLY_GOODS_LINE.test(l));
}

export function offerOpeningTypeLabel(
  o: DoorOpening,
  withInterKindSuffix: boolean,
): string {
  if (o.type === 'entry') return 'Входная';
  if (o.type === 'arch') return 'Без двери (облагораживание)';
  if (o.type === 'inter' && withInterKindSuffix) {
    switch (o.interKind) {
      case 'double':
        return 'Межкомнатная, двустворчатая';
      case 'sliding':
        return 'Межкомнатная, купе';
      case 'hidden':
        return 'Межкомнатная, скрытая';
      default:
        return 'Межкомнатная';
    }
  }
  return 'Межкомнатная';
}

export function bumpCustomLineUidFromSaved(ids: string[]) {
  return ids.reduce((max, id) => {
    const m = /^c(\d+)$/.exec(id);
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0);
}

export type OpeningMeasureGap = {
  openingId: number;
  openingIndex: number;
  room: string;
  missing: string[];
};

export function openingMeasureGaps(openings: DoorOpening[]): OpeningMeasureGap[] {
  const out: OpeningMeasureGap[] = [];
  openings.forEach((o, i) => {
    const missing: string[] = [];
    if (!o.w?.trim()) missing.push('ширина');
    if (!o.h?.trim()) missing.push('высота');
    if (!o.depth?.trim()) missing.push('глубина стены');
    if (o.type === 'inter' && o.interKind === 'double') {
      if (!o.leftLeafMm?.trim() || !o.rightLeafMm?.trim()) {
        missing.push('ширина полотен');
      }
    }
    if (missing.length) {
      out.push({
        openingId: o.id,
        openingIndex: i,
        room: o.room || `Проём ${i + 1}`,
        missing,
      });
    }
  });
  return out;
}

export function applyRatesToOverrides(
  rows: DoorServiceRow[],
  rates: Map<string, DoorRateItem>,
  overrides: DoorServicePriceOverrides,
  touched: ReadonlySet<string>,
): DoorServicePriceOverrides {
  const next = { ...overrides };
  for (const row of rows) {
    if (row.kind === 'height_surcharge') continue;
    if (touched.has(row.id)) continue;
    const p = rates.get(row.code)?.price;
    if (p == null) delete next[row.id];
    else next[row.id] = p;
  }
  return next;
}