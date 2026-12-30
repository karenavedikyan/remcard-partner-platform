import { doorModelFitsOpening, doorModelFitOpening } from './door-opening-pick';
import {
  doorGroupForOpening,
  groupHasPick,
  groupPick,
  openingsInDoorGroup,
  resolveCatalogModelForGroupPick,
  splitDoorGroupPick,
  type DoorGroupKey,
  type DoorGroupPick,
  type DoorMainPicks,
} from './door-main-picks';
import type { DoorCatalogModel, DoorOpening } from './types';

/** Отдельная модель для проёма (o.door в doors.js). */
export type DoorOpeningPicks = Partial<Record<number, DoorGroupPick>>;

export function doorGroupHasMultiple(openings: DoorOpening[], group: DoorGroupKey): boolean {
  return openingsInDoorGroup(openings, group).length > 1;
}

export function doorGroupsWithMultipleOpenings(openings: DoorOpening[]): DoorGroupKey[] {
  const out: DoorGroupKey[] = [];
  for (const g of ['inter', 'entry'] as const) {
    if (doorGroupHasMultiple(openings, g)) out.push(g);
  }
  return out;
}

export function openingHasOwnModelPick(
  openingId: number,
  openingPicks: DoorOpeningPicks,
): boolean {
  const pick = openingPicks[openingId];
  return groupHasPick(pick ?? null);
}

export function shouldUsePerOpeningModelResolver(
  openings: DoorOpening[],
  openingPicks: DoorOpeningPicks,
): boolean {
  if (splitDoorGroupPick(openings)) return true;
  if (Object.keys(openingPicks).some((id) => openingHasOwnModelPick(+id, openingPicks))) {
    return true;
  }
  return doorGroupsWithMultipleOpenings(openings).length > 0;
}

export function resolveCatalogModelForOpening(
  opening: DoorOpening,
  openings: DoorOpening[],
  catalog: DoorCatalogModel[],
  main: DoorMainPicks,
  legacySingle: DoorCatalogModel | null,
  openingPicks: DoorOpeningPicks = {},
): DoorCatalogModel | null {
  const own = openingPicks[opening.id];
  if (groupHasPick(own ?? null)) {
    const g = doorGroupForOpening(opening);
    return resolveCatalogModelForGroupPick(own ?? null, catalog, g);
  }

  const group = doorGroupForOpening(opening);
  const mainModel = splitDoorGroupPick(openings)
    ? resolveCatalogModelForGroupPick(groupPick(main, group), catalog, group)
    : legacySingle;

  if (!mainModel) return null;
  if (opening.type === 'arch' || mainModel.manual) return mainModel;
  if (doorModelFitsOpening(mainModel, opening)) return mainModel;
  return null;
}

/** Предупреждение о несовпадении замера (размер или высота) для выбранной модели проёма. */
export function openingDoorFitWarning(
  model: DoorCatalogModel | null,
  opening: DoorOpening,
): string {
  if (!model || model.manual || opening.type === 'arch') return '';
  const f = doorModelFitOpening(model, opening);
  if (f.st === 'ok' || f.st === 'unk') return '';
  return f.text;
}

/** Сколько проёмов группы считаются по модели объекта (без своей модели и где модель объекта подходит). */
export function doorMainModelUseCount(
  openings: DoorOpening[],
  group: DoorGroupKey,
  model: DoorCatalogModel | null,
  openingPicks: DoorOpeningPicks = {},
): { use: number; total: number } | null {
  if (!model) return null;
  const ops = openingsInDoorGroup(openings, group);
  if (!ops.length) return null;
  const use = ops.filter((o) => {
    if (openingHasOwnModelPick(o.id, openingPicks)) return false;
    return doorModelFitsOpening(model, o);
  }).length;
  return { use, total: ops.length };
}