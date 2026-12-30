import { COMPARE_ROW_GROUPS } from './constants';
import { calcDoors, priceOfRow, totals } from './calc';
import { buildAccessoryDefaults, mergeAccessoryDefaults } from './door-accessories';
import {
  normalizeMainPicks,
  resolveCatalogModelForOpening,
  splitDoorGroupPick,
} from './door-main-picks';
import {
  shouldUsePerOpeningModelResolver,
  type DoorOpeningPicks,
} from './door-opening-models';
import type { DoorAccessoryCatalogItem } from './door-accessories';
import type {
  CalcResult,
  DoorCatalogModel,
  DoorOpening,
  DoorPrices,
  ModelVariantSnapshot,
  Totals,
} from './types';

export type CompareGroupCell = {
  n: number;
  q: number;
  sum: number;
  none: number;
  det: string[];
};

export type CompareVariantRow = {
  i: number;
  m: DoorCatalogModel | { name: string; maker: string; manual?: boolean };
  t: Totals;
  g: CompareGroupCell[];
};

export function resolveModel(
  snapshot: ModelVariantSnapshot,
  catalog: DoorCatalogModel[]
): DoorCatalogModel | null {
  if (snapshot.manual.on) {
    return {
      id: 'manual',
      manual: true,
      name: snapshot.manual.name || 'Модель вне каталога',
      maker: snapshot.manual.maker || 'Производитель не указан',
      price: 0,
      blades: null,
    };
  }
  return catalog.find((x) => x.id === snapshot.modelId) ?? null;
}

export function applyVariantToOpenings(
  openings: DoorOpening[],
  snapshot: ModelVariantSnapshot
): DoorOpening[] {
  return openings.map((o) => ({
    ...o,
    blade: snapshot.bl[o.id] || '',
  }));
}

export function enrichVariantSnapshotPricing(
  snapshot: ModelVariantSnapshot,
  openings: DoorOpening[],
  catalog: DoorCatalogModel[],
  accessories: DoorAccessoryCatalogItem[],
  shareDobor: boolean,
  doorsAndInstallGoods = false,
): ModelVariantSnapshot {
  const m = resolveModel(snapshot, catalog);
  const ops = applyVariantToOpenings(openings, snapshot);
  const main = normalizeMainPicks(
    snapshot.main,
    {
      modelId: snapshot.modelId,
      catalogColor: snapshot.catalogColor,
      manual: snapshot.manual,
    },
    ops,
    catalog,
  );
  const openingPicks: DoorOpeningPicks = snapshot.openingPicks ?? {};
  const perOpening = shouldUsePerOpeningModelResolver(ops, openingPicks);
  const rows = calcDoors(
    ops,
    m,
    shareDobor,
    doorsAndInstallGoods,
    true,
    perOpening
      ? (o) =>
          resolveCatalogModelForOpening(o, ops, catalog, main, m, openingPicks)
      : undefined,
  ).rows;
  const built = buildAccessoryDefaults(m, accessories, rows, ops);
  const merged = mergeAccessoryDefaults(
    snapshot.prices,
    snapshot.accessoryPicks ?? {},
    built,
    rows,
  );
  return { ...snapshot, prices: merged.prices, accessoryPicks: merged.picks };
}

export function compareVariants(
  openings: DoorOpening[],
  variants: ModelVariantSnapshot[],
  catalog: DoorCatalogModel[],
  discount: string | number,
  shareDobor: boolean,
  accessories: DoorAccessoryCatalogItem[] = [],
  doorsAndInstallGoods = false,
): CompareVariantRow[] {
  return variants.map((v, i) => {
    const priced = enrichVariantSnapshotPricing(
      v,
      openings,
      catalog,
      accessories,
      shareDobor,
      doorsAndInstallGoods,
    );
    const m = resolveModel(priced, catalog);
    const mDisplay =
      m && priced.catalogColor
        ? { ...m, color: priced.catalogColor }
        : m;
    const ops = applyVariantToOpenings(openings, priced);
    const main = normalizeMainPicks(
      priced.main,
      {
        modelId: priced.modelId,
        catalogColor: priced.catalogColor,
        manual: priced.manual,
      },
      ops,
      catalog,
    );
    const openingPicks: DoorOpeningPicks = priced.openingPicks ?? {};
    const perOpening = shouldUsePerOpeningModelResolver(ops, openingPicks);
    const res = calcDoors(
      ops,
      m,
      shareDobor,
      doorsAndInstallGoods,
      true,
      perOpening
        ? (o) =>
            resolveCatalogModelForOpening(o, ops, catalog, main, m, openingPicks)
        : undefined,
    );
    const t = totals(res.rows, priced.prices, discount);
    const g = COMPARE_ROW_GROUPS.map((c) => groupCell(res, priced.prices, c[1]));
    return { i, m: mDisplay || { name: 'Модель не выбрана', maker: '' }, t, g };
  });
}

function groupCell(res: CalcResult, prices: DoorPrices, re: RegExp): CompareGroupCell {
  const rs = res.rows.filter((r) => re.test(r.k));
  let q = 0;
  let sum = 0;
  let none = 0;
  const det: string[] = [];
  rs.forEach((r) => {
    const pr = r.billable === false ? null : priceOfRow(prices, r.pk);
    q += r.q;
    if (pr == null) none++;
    else sum += pr * r.q;
    const z = /(\d+) мм/.exec(r.name);
    if (z) det.push(z[1]);
  });
  return { n: rs.length, q, sum, none, det };
}