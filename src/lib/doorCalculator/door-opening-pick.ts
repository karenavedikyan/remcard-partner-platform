import { bladeOf } from './calc';
import {
  doorGroupStepCount,
  doorGroupStepTitle,
  openingsInDoorGroup,
  splitDoorGroupPick,
  type DoorGroupKey,
} from './door-main-picks';
import type { DoorCatalogModel, DoorOpening } from './types';

export const DEFAULT_ENTRY_LEAF_HEIGHT_MM = 2050;
export const DEFAULT_INTER_LEAF_HEIGHT_MM = 2000;

export function doorCatalogLeafHeightMm(model: DoorCatalogModel): number {
  if (model.leafHeightMm != null && model.leafHeightMm > 0) return model.leafHeightMm;
  return (model.section ?? 'inter') === 'entry'
    ? DEFAULT_ENTRY_LEAF_HEIGHT_MM
    : DEFAULT_INTER_LEAF_HEIGHT_MM;
}

export function openingDisplayName(opening: DoorOpening, index: number): string {
  return opening.room.trim() || `Проём ${index + 1}`;
}

export function openingTypeLabel(opening: DoorOpening): string {
  if (opening.type === 'entry') return 'Входная';
  if (opening.type === 'arch') return 'Без двери';
  return 'Межкомнатная';
}

export function openingSizeLine(opening: DoorOpening): string {
  const wh = `${opening.w || '?'} × ${opening.h || '?'}`;
  return opening.depth ? `${wh} · стена ${opening.depth}` : wh;
}

export function openingBladeNeedText(opening: DoorOpening): string {
  if (opening.type === 'entry') {
    return `проём ${opening.w || '?'} × ${opening.h || '?'} мм`;
  }
  if (opening.type === 'inter' && opening.interKind === 'double') {
    const left = parseInt(opening.leftLeafMm, 10);
    const right = parseInt(opening.rightLeafMm, 10);
    if (left && right) return `полотна ${left} и ${right} мм`;
    return 'ширина полотен не задана';
  }
  const b = bladeOf(null, opening);
  return b.w ? `полотно ${b.w} мм` : 'ширина полотна не задана';
}

export function doorPickerTitle(opening: DoorOpening, index: number): string {
  return `Дверь для проёма «${openingDisplayName(opening, index)}»`;
}

export function doorPickerTitleForWizard(
  opening: DoorOpening,
  index: number,
  openings: DoorOpening[],
  pickGroup?: DoorGroupKey | null,
): string {
  if (pickGroup && splitDoorGroupPick(openings)) {
    return doorGroupStepTitle(pickGroup, openings);
  }
  if (openings.length > 1 && !splitDoorGroupPick(openings)) return 'Модель на весь объект';
  return doorPickerTitle(opening, index);
}

function pluralOpenings(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'проём';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'проёма';
  return 'проёмов';
}

export function doorPickerSubtitleForWizard(
  opening: DoorOpening,
  openings: DoorOpening[],
  pickGroup?: DoorGroupKey | null,
): string {
  if (pickGroup && splitDoorGroupPick(openings)) {
    return doorGroupStepCount(openings, pickGroup);
  }
  if (openings.length > 1 && !splitDoorGroupPick(openings)) {
    const n = openings.length;
    return `${n} ${pluralOpenings(n)}`;
  }
  return doorPickerSubtitle(opening);
}

/** Проёмы, по которым оценивается модель в текущем экране выбора. */
export function doorPickerScopeOpenings(
  openings: DoorOpening[],
  pickGroup?: DoorGroupKey | null,
  singleOpeningId?: number | null,
): DoorOpening[] {
  if (singleOpeningId != null) {
    const one = openings.find((o) => o.id === singleOpeningId);
    return one ? [one] : openings;
  }
  if (pickGroup && splitDoorGroupPick(openings)) {
    return openingsInDoorGroup(openings, pickGroup);
  }
  return openings;
}

function catalogSectionForOpening(opening: DoorOpening): 'entry' | 'inter' | null {
  if (opening.type === 'arch') return null;
  return opening.type === 'entry' ? 'entry' : 'inter';
}

function modelSectionOk(model: DoorCatalogModel, opening: DoorOpening): boolean {
  const want = catalogSectionForOpening(opening);
  if (!want) return true;
  return (model.section ?? 'inter') === want;
}

export function filterCatalogForWizard(
  models: DoorCatalogModel[],
  opening: DoorOpening,
  openings: DoorOpening[],
  pickGroup?: DoorGroupKey | null,
  singleOpeningId?: number | null,
): DoorCatalogModel[] {
  const scope = doorPickerScopeOpenings(openings, pickGroup, singleOpeningId);
  if (pickGroup && splitDoorGroupPick(openings)) {
    const section = pickGroup === 'entry' ? 'entry' : 'inter';
    return models.filter((m) => (m.section ?? 'inter') === section);
  }
  if (scope.length > 1 && !splitDoorGroupPick(openings)) {
    return models.filter((m) =>
      scope.every((o) => o.type === 'arch' || modelSectionOk(m, o)),
    );
  }
  return filterCatalogForOpening(models, opening);
}

export function doorPickerSubtitle(opening: DoorOpening): string {
  if (opening.type === 'arch') {
    return 'Проём без двери: добор и наличники подбираются в цвет выбранной модели';
  }
  const type = openingTypeLabel(opening);
  const size = openingSizeLine(opening);
  const need = opening.type === 'entry' ? '' : ` · ${openingBladeNeedText(opening)}`;
  return `${type} · проём ${size}${need}`;
}

export type DoorModelFitStatus = 'ok' | 'unk' | 'size' | 'height' | 'part';

export type DoorModelFitOne = {
  st: DoorModelFitStatus;
  text: string;
};

function openingHeightGapMm(opening: DoorOpening): number {
  return opening.type === 'entry' ? 10 : 50;
}

export function doorOpeningHeightFit(
  model: DoorCatalogModel,
  opening: DoorOpening,
): DoorModelFitOne | null {
  if (opening.type === 'arch') return null;
  const h = parseInt(opening.h, 10);
  if (!h) return null;
  const leafH = doorCatalogLeafHeightMm(model);
  const gap = openingHeightGapMm(opening);
  if (h >= leafH + gap) return null;
  if (opening.type === 'entry') {
    return { st: 'height', text: `Дверь ${leafH} мм выше проёма` };
  }
  return { st: 'height', text: `Полотно ${leafH} мм выше проёма` };
}

export type DoorModelFitAggregate = DoorModelFitOne & {
  rank: 0 | 1 | 2;
  good: number;
  n: number;
  why: string;
  auto: string;
};

function fitStatusOk(st: DoorModelFitStatus): boolean {
  return st === 'ok' || st === 'unk';
}

function lowerFirst(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

function upperFirst(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function pluralOpeningsCount(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'проём';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'проёма';
  return 'проёмов';
}

function uniqTexts(parts: string[]): string {
  return [...new Set(parts.filter(Boolean))].join(', ');
}

/** Подпись пригодности модели для одного проёма (размер из замера). */
export function doorModelFitOpening(
  model: DoorCatalogModel,
  opening: DoorOpening,
): DoorModelFitOne {
  if (opening.type === 'arch') return { st: 'ok', text: '' };
  if (!modelSectionOk(model, opening)) {
    return { st: 'size', text: 'Другой тип двери' };
  }
  if (opening.type === 'entry') {
    if (!model.blades?.length) return { st: 'unk', text: 'Размер уточните в расчёте' };
    const w = parseInt(opening.w, 10);
    if (!w) return { st: 'unk', text: 'Размер уточните в расчёте' };
    const row = model.blades.find((r) => w >= r.from && (!r.to || w <= r.to));
    if (!row) {
      return { st: 'size', text: `Нет размера под проём ${w} мм` };
    }
    const heightFit = doorOpeningHeightFit(model, opening);
    if (heightFit) return heightFit;
    return { st: 'ok', text: `Дверь ${row.w} мм` };
  }
  if (opening.type === 'inter' && opening.interKind === 'double') {
    const left = parseInt(opening.leftLeafMm, 10);
    const right = parseInt(opening.rightLeafMm, 10);
    if (!left || !right) return { st: 'unk', text: 'Ширину полотен уточните в расчёте' };
    if (!model.blades?.length) return { st: 'unk', text: 'Ширину полотен уточните в расчёте' };
    const lw = model.blades.some((b) => b.w === left);
    const rw = model.blades.some((b) => b.w === right);
    if (!lw || !rw) {
      const miss = !lw ? left : right;
      return { st: 'size', text: `Нет полотна ${miss} мм` };
    }
    const heightFit = doorOpeningHeightFit(model, opening);
    if (heightFit) return heightFit;
    return { st: 'ok', text: `Полотна ${left} и ${right} мм` };
  }
  const pick = bladeOf(model, opening);
  if (pick.src === 'nowidth') return { st: 'unk', text: 'Ширину полотна уточните в расчёте' };
  if (pick.src === 'out' || pick.w === null) {
    const need = bladeOf(null, opening);
    return need.w
      ? { st: 'size', text: `Нет полотна ${need.w} мм` }
      : { st: 'size', text: 'Нет нужного размера' };
  }
  const heightFit = doorOpeningHeightFit(model, opening);
  if (heightFit) return heightFit;
  return { st: 'ok', text: `Полотно ${pick.w} мм` };
}

/** Пригодность модели на весь объект: rank 0 — всем проёмам, 1 — части, 2 — никому. */
export function doorModelFitForPick(
  model: DoorCatalogModel,
  openings: DoorOpening[],
): DoorModelFitAggregate {
  const relevant = openings.filter((o) => o.type !== 'arch');
  if (!relevant.length) {
    return { st: 'ok', text: '', rank: 0, good: 0, n: 0, why: '', auto: '' };
  }
  if (relevant.length === 1) {
    const f = doorModelFitOpening(model, relevant[0]!);
    const rank: 0 | 1 | 2 = fitStatusOk(f.st) ? 0 : 2;
    return {
      ...f,
      rank,
      good: fitStatusOk(f.st) ? 1 : 0,
      n: 1,
      why: f.text,
      auto: '',
    };
  }
  const rows = relevant.map((o) => ({ o, f: doorModelFitOpening(model, o) }));
  const n = rows.length;
  const goodRows = rows.filter((r) => fitStatusOk(r.f.st));
  const badRows = rows.filter((r) => !fitStatusOk(r.f.st));
  const autoFromOk = goodRows
    .filter((r) => r.f.st === 'ok')
    .map(({ o, f }) => {
      const idx = openings.indexOf(o);
      const name = openingDisplayName(o, idx >= 0 ? idx : 0);
      return n > 1 ? `«${name}» — ${lowerFirst(f.text)}` : lowerFirst(f.text);
    })
    .join('; ');
  if (!goodRows.length) {
    const why = uniqTexts(badRows.map((r) => lowerFirst(r.f.text)));
    return {
      st: 'size',
      text: 'Нет размера ни для одного проёма',
      rank: 2,
      good: 0,
      n,
      why,
      auto: '',
    };
  }
  if (badRows.length) {
    const names = badRows.map(({ o }) => {
      const idx = openings.indexOf(o);
      return `«${openingDisplayName(o, idx >= 0 ? idx : 0)}»`;
    });
    const text =
      badRows.length > 2
        ? `Нет размера для ${badRows.length} проёмов из ${n}`
        : `Нет размера для ${badRows.length > 1 ? 'проёмов ' : 'проёма '}${names.join(' и ')}`;
    const why = badRows
      .map(({ o, f }) => {
        const idx = openings.indexOf(o);
        return `${lowerFirst(f.text)} для проёма «${openingDisplayName(o, idx >= 0 ? idx : 0)}»`;
      })
      .join('; ');
    return {
      st: 'part',
      text,
      rank: 1,
      good: goodRows.length,
      n,
      why,
      auto: autoFromOk,
    };
  }
  const allUnk = goodRows.every((r) => r.f.st === 'unk');
  return {
    st: allUnk ? 'unk' : 'ok',
    text: allUnk
      ? 'Размеры уточните в расчёте'
      : n === 2
        ? 'Подходит обоим проёмам'
        : `Подходит всем ${n} проёмам`,
    rank: 0,
    good: n,
    n,
    why: '',
    auto: autoFromOk,
  };
}

export type DoorModelPickBoxCopy = {
  auto: string;
  warn: string;
  pickLabel: string;
  canPick: boolean;
};

/** Тексты блока выбора на карточке модели (как pickBox в product-catalog.js). */
export function doorModelPickBoxCopy(
  model: DoorCatalogModel,
  openings: DoorOpening[],
): DoorModelPickBoxCopy {
  const fit = doorModelFitForPick(model, openings);
  const multi = fit.n > 1;
  let auto = '';
  let warn = '';

  if (multi) {
    if (fit.auto) auto = `Размеры из замера: ${fit.auto}.`;
    else if (fit.st === 'unk') auto = `${fit.text}.`;
    if (fit.rank === 1) {
      warn = `${upperFirst(fit.why)}. Модель встанет в ${fit.good} ${pluralOpeningsCount(fit.good)} из ${fit.n}, остальным понадобится другая модель.`;
    } else if (fit.rank === 2) {
      warn = `Нужных размеров нет: ${fit.why}. Выбрать эту модель нельзя: размеры берутся из замера.`;
    }
  } else if (fit.st === 'ok' && fit.text) {
    auto = `Размер из замера: ${lowerFirst(fit.text)}.`;
  } else if (fit.st === 'unk') {
    auto = `${fit.text}.`;
  } else if (fit.rank === 2) {
    warn = `${fit.text}. Выбрать эту модель нельзя: размер берётся из замера.`;
  }

  const canPick = doorModelCanPickFromList(model, openings);
  if (!canPick && !warn) {
    warn =
      'В каталоге нет варианта нужного размера. Выбрать эту модель нельзя: размер берётся из замера.';
  }

  const pickLabel = doorModelDetailPickLabel(model, openings);

  return { auto, warn, pickLabel, canPick };
}

export function doorModelDetailPickLabel(
  _model: DoorCatalogModel,
  openings: DoorOpening[],
): string {
  const fit = doorModelFitForPick(_model, openings);
  if (fit.rank === 2) return 'Нет размера';
  if (fit.rank === 1 && fit.n > 1) return `Выбрать для ${fit.good} из ${fit.n}`;
  if (openings.length > 1) return 'Выбрать на весь объект';
  return 'Выбрать эту дверь';
}

/** Каталожная модель выбрана, но для замера проёма в ней нет нужного размера — полотно без цены. */
export function catalogBladeUnbillable(
  model: DoorCatalogModel | null,
  opening: DoorOpening,
): boolean {
  if (!model || model.manual) return false;
  if (opening.type === 'arch') return false;
  return !doorModelFitsOpening(model, opening);
}

/** Модель объекта для строки входной двери (другой section не подставляется). */
export function entryModelForOpening(
  model: DoorCatalogModel | null,
  opening: DoorOpening,
): DoorCatalogModel | null {
  if (!model || opening.type !== 'entry') return null;
  if (model.manual) return model;
  if ((model.section ?? 'inter') !== 'entry') return null;
  return model;
}

/** Размер входной двери по замеру проёма (ширина полотна из сетки blades). */
export function entryDoorSizeForOpening(
  model: DoorCatalogModel,
  opening: DoorOpening,
): number | null {
  const w = parseInt(opening.w, 10);
  if (!w || !model.blades?.length) return null;
  const row = model.blades.find((r) => w >= r.from && (!r.to || w <= r.to));
  return row?.w ?? null;
}

/** Входная дверь в спецификации без цены: модель выбрана, размера под замер нет. */
export function catalogEntryUnbillable(
  model: DoorCatalogModel | null,
  opening: DoorOpening,
): boolean {
  const em = entryModelForOpening(model, opening);
  if (!em || em.manual) return false;
  return !doorModelFitsOpening(em, opening);
}

/** Модель для проёма в UI (как doorOf в doors.js): без цены — только при catalogBladeUnbillable. */
export function doorModelAppliesToOpening(
  model: DoorCatalogModel | null,
  opening: DoorOpening,
): boolean {
  if (!model) return false;
  if (opening.type === 'arch') return true;
  if (catalogBladeUnbillable(model, opening)) return false;
  return true;
}

export function doorModelPickRank(model: DoorCatalogModel, openings: DoorOpening[]): 0 | 1 | 2 {
  return doorModelFitForPick(model, openings).rank;
}

export function doorModelCanPickFromList(model: DoorCatalogModel, openings: DoorOpening[]): boolean {
  const rank = doorModelPickRank(model, openings);
  return rank === 0 || rank === 1;
}

export function doorModelPickButtonLabel(model: DoorCatalogModel, openings: DoorOpening[]): string {
  const fit = doorModelFitForPick(model, openings);
  if (fit.rank === 2) return 'Нет размера';
  if (fit.rank === 1 && fit.n > 1) return `Выбрать для ${fit.good} из ${fit.n}`;
  return 'Выбрать';
}

export function doorModelFitsOpening(
  model: DoorCatalogModel,
  opening: DoorOpening,
): boolean {
  if (opening.type === 'arch') return true;
  const section = opening.type === 'entry' ? 'entry' : 'inter';
  if ((model.section ?? 'inter') !== section) return false;
  if (opening.type === 'entry') {
    if (!model.blades?.length) return true;
    const w = parseInt(opening.w, 10);
    if (!w) return true;
    if (!model.blades.some((row) => w >= row.from && (!row.to || w <= row.to))) return false;
    return !doorOpeningHeightFit(model, opening);
  }
  if (opening.interKind === 'double') {
    const left = parseInt(opening.leftLeafMm, 10);
    const right = parseInt(opening.rightLeafMm, 10);
    if (!left || !right) return true;
    if (!model.blades?.length) return true;
    const lw = model.blades.some((b) => b.w === left);
    const rw = model.blades.some((b) => b.w === right);
    if (!lw || !rw) return false;
    return !doorOpeningHeightFit(model, opening);
  }
  const pick = bladeOf(model, opening);
  if (pick.src === 'nowidth') return true;
  if (pick.w === null || pick.src === 'out') return false;
  return !doorOpeningHeightFit(model, opening);
}

export function filterCatalogForOpening(
  models: DoorCatalogModel[],
  opening: DoorOpening,
): DoorCatalogModel[] {
  if (opening.type === 'arch') return models;
  const section = catalogSectionForOpening(opening);
  if (!section) return models;
  return models.filter((m) => (m.section ?? 'inter') === section);
}

export function modelColorOptions(model: DoorCatalogModel): string[] {
  const fromList = model.colors?.filter(Boolean) ?? [];
  if (fromList.length) return fromList;
  if (model.color?.trim()) return [model.color];
  return [];
}