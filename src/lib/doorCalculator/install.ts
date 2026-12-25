import type { DoorInterKind, DoorInstallWork, DoorOpening, DoorOpeningType } from './types';

export const DOOR_CALC_MODE_LABELS = {
  doors_and_install: 'Двери и установка',
  doors_only: 'Только двери',
  install_only: 'Только установка',
} as const;

export const DOOR_INTER_KIND_LABELS: Record<DoorInterKind, string> = {
  swing: 'Распашная',
  double: 'Двустворчатая',
  sliding: 'Купе',
  hidden: 'Скрытая',
};

export const DOOR_INSTALL_WORK_LABELS: Record<DoorInstallWork, string> = {
  demount_old: 'Демонтаж старой двери',
  widen: 'Расширение проёма',
  narrow: 'Сужение проёма',
  trim_blade: 'Подрезка полотна',
};

/** 1 % за каждый начатый сантиметр выше 2070 мм — только для предупреждения в UI. */
export function openingHeightInstallSurchargePct(heightMm: string): number | null {
  const n = parseInt(heightMm, 10);
  if (!Number.isFinite(n) || n <= 2070) return null;
  return Math.ceil((n - 2070) / 10);
}

export function installWorksForOpening(type: DoorOpeningType): DoorInstallWork[] {
  const base: DoorInstallWork[] = ['demount_old', 'widen', 'narrow'];
  if (type !== 'arch') base.push('trim_blade');
  return base;
}

export function formatInstallMeasureSummary(o: DoorOpening): string[] {
  const lines: string[] = [];
  if (o.type === 'inter' && o.interKind) {
    lines.push(DOOR_INTER_KIND_LABELS[o.interKind]);
  }
  if (showInstallOpening(o) && o.installOpening) {
    lines.push(o.installOpening === 'normal' ? 'Обычная' : 'Реверс');
  }
  if (o.type === 'inter' && o.interKind === 'hidden' && o.hiddenSwing) {
    lines.push(o.hiddenSwing === 'toward' ? 'На себя' : 'От себя');
  }
  if (o.type === 'inter' && o.interKind === 'double') {
    if (o.leftLeafMm) lines.push(`Левое полотно: ${o.leftLeafMm} мм`);
    if (o.rightLeafMm) lines.push(`Правое полотно: ${o.rightLeafMm} мм`);
    if (o.mainLeaf) lines.push(`Главное полотно: ${o.mainLeaf === 'left' ? 'Левое' : 'Правое'}`);
    if (o.withQuarter) lines.push('С четвертью');
  }
  if (o.floorType) {
    lines.push(o.floorType === 'finish' ? 'Пол: чистовой' : 'Пол: стяжка');
  }
  for (const w of o.installWorks ?? []) {
    lines.push(DOOR_INSTALL_WORK_LABELS[w]);
  }
  const pct = openingHeightInstallSurchargePct(o.h);
  if (pct != null) {
    lines.push(`Надбавка к установке: ${pct} % (проём выше 2070 мм)`);
  }
  if (o.note?.trim()) lines.push(`Заметка: ${o.note.trim()}`);
  return lines;
}

export function showInstallOpening(o: Pick<DoorOpening, 'type' | 'interKind'>): boolean {
  if (o.type === 'arch') return false;
  if (o.type === 'inter' && o.interKind === 'sliding') return false;
  return true;
}

export function normalizeDoorOpening(o: DoorOpening): DoorOpening {
  const defs = defaultInstallFields();
  return {
    ...o,
    interKind: o.interKind ?? defs.interKind,
    installOpening: o.installOpening ?? defs.installOpening,
    hiddenSwing: o.hiddenSwing ?? defs.hiddenSwing,
    leftLeafMm: o.leftLeafMm ?? defs.leftLeafMm,
    rightLeafMm: o.rightLeafMm ?? defs.rightLeafMm,
    mainLeaf: o.mainLeaf ?? defs.mainLeaf,
    withQuarter: o.withQuarter ?? defs.withQuarter,
    floorType: o.floorType ?? defs.floorType,
    installWorks: Array.isArray(o.installWorks) ? [...o.installWorks] : [],
  };
}

export function defaultInstallFields(): Pick<
  DoorOpening,
  | 'interKind'
  | 'installOpening'
  | 'hiddenSwing'
  | 'leftLeafMm'
  | 'rightLeafMm'
  | 'mainLeaf'
  | 'withQuarter'
  | 'floorType'
  | 'installWorks'
> {
  return {
    interKind: 'swing',
    installOpening: 'normal',
    hiddenSwing: 'toward',
    leftLeafMm: '',
    rightLeafMm: '',
    mainLeaf: 'left',
    withQuarter: false,
    floorType: 'finish',
    installWorks: [],
  };
}