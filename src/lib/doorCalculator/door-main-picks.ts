import type { DoorCatalogModel, DoorOpening } from './types';
import {
  doorMainModelUseCount as doorMainModelUseCountWithPicks,
  resolveCatalogModelForOpening as resolveOpeningModel,
  type DoorOpeningPicks,
} from './door-opening-models';

export type { DoorOpeningPicks } from './door-opening-models';

export type DoorGroupKey = 'inter' | 'entry';

export type DoorGroupPick = {
  modelId: string | null;
  catalogColor: string | null;
  manual: { on: boolean; name: string; maker: string };
};

export type DoorMainPicks = {
  inter: DoorGroupPick | null;
  entry: DoorGroupPick | null;
};

export function emptyGroupPick(): DoorGroupPick {
  return { modelId: null, catalogColor: null, manual: { on: false, name: '', maker: '' } };
}

export function emptyMainPicks(): DoorMainPicks {
  return { inter: null, entry: null };
}

/** Группа проёма: входные — entry, межкомнатные и без двери — inter (как doors.js). */
export function doorGroupForOpening(opening: DoorOpening): DoorGroupKey {
  return opening.type === 'entry' ? 'entry' : 'inter';
}

export function openingsInDoorGroup(openings: DoorOpening[], group: DoorGroupKey): DoorOpening[] {
  return openings.filter((o) => doorGroupForOpening(o) === group);
}

/** Нужны отдельные модели по группам: есть и входные, и межкомнатные/арх. */
export function splitDoorGroupPick(openings: DoorOpening[]): boolean {
  const hasEntry = openings.some((o) => o.type === 'entry');
  const hasInter = openings.some((o) => o.type !== 'entry');
  return hasEntry && hasInter;
}

export function activeDoorGroups(openings: DoorOpening[]): DoorGroupKey[] {
  const out: DoorGroupKey[] = [];
  if (openings.some((o) => o.type !== 'entry')) out.push('inter');
  if (openings.some((o) => o.type === 'entry')) out.push('entry');
  return out;
}

export function groupPick(main: DoorMainPicks, group: DoorGroupKey): DoorGroupPick | null {
  return main[group];
}

export function resolveCatalogModelForGroupPick(
  pick: DoorGroupPick | null,
  catalog: DoorCatalogModel[],
  group?: DoorGroupKey,
): DoorCatalogModel | null {
  if (!pick) return null;
  if (pick.manual.on) {
    return {
      id: 'manual',
      manual: true,
      name: pick.manual.name || 'Модель вне каталога',
      maker: pick.manual.maker || 'Производитель не указан',
      price: 0,
      blades: null,
      section: group === 'entry' ? 'entry' : 'inter',
    };
  }
  const base = pick.modelId ? catalog.find((x) => x.id === pick.modelId) ?? null : null;
  if (!base) return null;
  if (pick.catalogColor?.trim()) return { ...base, color: pick.catalogColor.trim() };
  return base;
}

export function resolveCatalogModelForOpening(
  opening: DoorOpening,
  openings: DoorOpening[],
  catalog: DoorCatalogModel[],
  main: DoorMainPicks,
  legacySingle: DoorCatalogModel | null,
  openingPicks?: DoorOpeningPicks,
): DoorCatalogModel | null {
  return resolveOpeningModel(
    opening,
    openings,
    catalog,
    main,
    legacySingle,
    openingPicks ?? {},
  );
}

export function normalizeMainPicks(
  main: DoorMainPicks | undefined | null,
  legacy: {
    modelId: string | null;
    catalogColor?: string | null;
    manual: { on: boolean; name: string; maker: string };
  },
  openings: DoorOpening[],
  catalog: DoorCatalogModel[],
): DoorMainPicks {
  const base = main ?? emptyMainPicks();
  if (base.inter || base.entry) return base;

  const pick: DoorGroupPick = {
    modelId: legacy.manual.on ? null : legacy.modelId,
    catalogColor: legacy.catalogColor ?? null,
    manual: { ...legacy.manual },
  };
  const hasLegacy = pick.manual.on || Boolean(pick.modelId);
  if (!hasLegacy) return base;

  const out = emptyMainPicks();
  const groups = activeDoorGroups(openings);
  if (!groups.length) return out;

  if (legacy.manual.on) {
    if (splitDoorGroupPick(openings)) {
      for (const g of groups) out[g] = { ...pick, manual: { ...pick.manual } };
    } else {
      out[groups[0]!] = pick;
    }
    return out;
  }

  if (groups.length === 1 || !splitDoorGroupPick(openings)) {
    const g = groups[0]!;
    if (legacy.modelId && !legacy.manual.on && catalog.length) {
      const m = catalog.find((x) => x.id === legacy.modelId);
      if (m) {
        const modelGroup = m.section === 'entry' ? 'entry' : 'inter';
        if (modelGroup !== g) return base;
      }
    }
    out[g] = pick;
    return out;
  }

  if (legacy.modelId) {
    const m = catalog.find((x) => x.id === legacy.modelId);
    if (!m) return base;
    const section = m.section === 'entry' ? 'entry' : 'inter';
    out[section] = pick;
  }
  return out;
}

/** Старый pricesFor (id модели) и новый (inter:id|entry:id) — один и тот же выбор. */
export function pricesForSignaturesEquivalent(
  stored: string | null | undefined,
  next: string,
  openings: DoorOpening[],
): boolean {
  if (stored == null || stored === '' || stored === next) return true;
  if (!splitDoorGroupPick(openings)) return false;
  if (stored.includes('|')) return false;
  if (stored === 'manual') {
    return next
      .split('|')
      .every((part) => part === 'inter:manual' || part === 'entry:manual');
  }
  if (stored === 'none') return false;
  return next.split('|').some((part) => {
    const colon = part.indexOf(':');
    if (colon < 0) return false;
    return part.slice(colon + 1) === stored;
  });
}

export function pendingDoorGroup(openings: DoorOpening[], main: DoorMainPicks): DoorGroupKey | null {
  if (!splitDoorGroupPick(openings)) return null;
  for (const g of activeDoorGroups(openings)) {
    const pick = main[g];
    const ok =
      pick && (pick.manual.on || Boolean(pick.modelId && pick.modelId.length > 0));
    if (!ok) return g;
  }
  return null;
}

export function allDoorGroupsChosen(openings: DoorOpening[], main: DoorMainPicks): boolean {
  if (!splitDoorGroupPick(openings)) return true;
  return pendingDoorGroup(openings, main) === null;
}

export function groupHasPick(pick: DoorGroupPick | null): boolean {
  if (!pick) return false;
  return pick.manual.on || Boolean(pick.modelId && pick.modelId.length > 0);
}

export function pricesForSignature(main: DoorMainPicks, openings: DoorOpening[]): string {
  if (!splitDoorGroupPick(openings)) {
    const g = activeDoorGroups(openings)[0];
    const pick = g ? main[g] : main.inter ?? main.entry;
    if (pick?.manual.on) return 'manual';
    return pick?.modelId ?? 'none';
  }
  return activeDoorGroups(openings)
    .map((g) => {
      const pick = main[g];
      if (!pick) return `${g}:none`;
      if (pick.manual.on) return `${g}:manual`;
      return `${g}:${pick.modelId ?? 'none'}`;
    })
    .join('|');
}

export function doorGroupStepTitle(group: DoorGroupKey, openings: DoorOpening[]): string {
  const ops = openingsInDoorGroup(openings, group);
  const doors = ops.filter((o) => o.type !== 'arch').length;
  if (group === 'entry') return 'Входные двери';
  if (doors) return 'Межкомнатные двери';
  return 'Проёмы без двери';
}

function pluralRu(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/** Сколько проёмов группы используют модель объекта (как use в doors.js mainHtml). */
export function doorMainModelUseCount(
  openings: DoorOpening[],
  group: DoorGroupKey,
  model: DoorCatalogModel | null,
  openingPicks?: DoorOpeningPicks,
): { use: number; total: number } | null {
  return doorMainModelUseCountWithPicks(openings, group, model, openingPicks ?? {});
}

export function doorMainUseLine(stats: { use: number; total: number }): string {
  if (stats.use === stats.total) return 'Стоит во всех проёмах';
  return `Стоит в ${stats.use} из ${stats.total} проёмов`;
}

export function doorMainModelSubtitle(
  pick: DoorGroupPick | null,
  model: DoorCatalogModel,
): string {
  if (pick?.manual.on || model.manual) {
    const maker = pick?.manual.maker?.trim() || model.maker?.trim();
    return maker ? `Вне каталога · ${maker}` : 'Вне каталога';
  }
  return pick?.catalogColor?.trim() || model.color || model.maker || '';
}

export function doorGroupStepCount(openings: DoorOpening[], group: DoorGroupKey): string {
  const ops = openingsInDoorGroup(openings, group);
  const doors = ops.filter((o) => o.type !== 'arch').length;
  const arch = ops.length - doors;
  if (doors) {
    const w = pluralRu(doors, 'проём', 'проёма', 'проёмов');
    return arch ? `${doors} ${w} и ${arch} без двери` : `${doors} ${w}`;
  }
  return `${arch} ${pluralRu(arch, 'проём', 'проёма', 'проёмов')}`;
}

/** Сводная модель для совместимости (первая выбранная группа или единственная). */
export function primaryLegacyModelFromMain(
  main: DoorMainPicks,
  openings: DoorOpening[],
  catalog: DoorCatalogModel[],
): { modelId: string | null; catalogColor: string | null; manual: DoorGroupPick['manual'] } {
  if (splitDoorGroupPick(openings)) {
    const pending = pendingDoorGroup(openings, main);
    const order = activeDoorGroups(openings);
    const g = order.find((x) => x !== pending) ?? order[0];
    const pick = g ? main[g] : null;
    return {
      modelId: pick?.modelId ?? null,
      catalogColor: pick?.catalogColor ?? null,
      manual: pick?.manual ?? emptyGroupPick().manual,
    };
  }
  const g = activeDoorGroups(openings)[0];
  const pick = (g ? main[g] : null) ?? main.inter ?? main.entry;
  return {
    modelId: pick?.modelId ?? null,
    catalogColor: pick?.catalogColor ?? null,
    manual: pick?.manual ?? emptyGroupPick().manual,
  };
}