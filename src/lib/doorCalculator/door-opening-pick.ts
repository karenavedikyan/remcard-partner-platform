import { bladeOf } from './calc';
import type { DoorCatalogModel, DoorOpening } from './types';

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
): string {
  if (openings.length > 1) return 'Модель на весь объект';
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
): string {
  if (openings.length > 1) {
    const n = openings.length;
    return `${n} ${pluralOpenings(n)}`;
  }
  return doorPickerSubtitle(opening);
}

export function filterCatalogForWizard(
  models: DoorCatalogModel[],
  opening: DoorOpening,
  openings: DoorOpening[],
): DoorCatalogModel[] {
  if (openings.length > 1) {
    return models.filter((m) =>
      openings.every((o) => o.type === 'arch' || doorModelFitsOpening(m, o)),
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

/** Модель показываем в списке выбора: без отдельного блока «нет размера» (Э-4). */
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
    return model.blades.some((row) => w >= row.from && (!row.to || w <= row.to));
  }
  if (opening.interKind === 'double') {
    const left = parseInt(opening.leftLeafMm, 10);
    const right = parseInt(opening.rightLeafMm, 10);
    if (!left || !right) return true;
    if (!model.blades?.length) return true;
    const lw = model.blades.some((b) => b.w === left);
    const rw = model.blades.some((b) => b.w === right);
    return lw && rw;
  }
  const pick = bladeOf(model, opening);
  if (pick.src === 'nowidth') return true;
  return pick.w !== null && pick.src !== 'out';
}

export function filterCatalogForOpening(
  models: DoorCatalogModel[],
  opening: DoorOpening,
): DoorCatalogModel[] {
  return models.filter((m) => doorModelFitsOpening(m, opening));
}

export function modelColorOptions(model: DoorCatalogModel): string[] {
  const fromList = model.colors?.filter(Boolean) ?? [];
  if (fromList.length) return fromList;
  if (model.color?.trim()) return [model.color];
  return [];
}