import type {
  CalcRow,
  DoorAccessoryPicks,
  DoorCatalogModel,
  DoorPrices,
  PriceKey,
} from './types';

export type DoorAccessoryKind =
  | 'box'
  | 'nal'
  | 'd100'
  | 'd150'
  | 'd200'
  | 'planka'
  | 'hinge'
  | 'handle'
  | 'lock'
  | 'zav'
  | 'sill';

export type DoorAccessoryCatalogItem = {
  kind: DoorAccessoryKind;
  name: string;
  price: number;
};

const POGONAGE_KINDS = new Set<DoorAccessoryKind>(['box', 'nal', 'd100', 'd150', 'd200']);

export function normalizeMatchText(s: string): string {
  return s.toLowerCase().replace(/ё/g, 'е');
}

export function doorColorName(model: DoorCatalogModel | null): string {
  if (!model) return '';
  const fromList = model.colors?.find((c) => c.trim());
  if (fromList) return fromList.trim();
  return '';
}

function coatRequiresInName(coat: string): boolean {
  const n = normalizeMatchText(coat);
  return n.includes('пэт') || n.includes('эмаль');
}

function coatNameTokens(coat: string): string[] {
  const n = normalizeMatchText(coat);
  const tokens: string[] = [];
  if (n.includes('пэт')) tokens.push('пэт');
  if (n.includes('эмаль')) tokens.push('эмаль');
  return tokens;
}

function matchesPogonageItem(item: DoorAccessoryCatalogItem, model: DoorCatalogModel): boolean {
  const color = doorColorName(model);
  if (!color) return false;
  const nameN = normalizeMatchText(item.name);
  if (!nameN.includes(normalizeMatchText(color))) return false;
  const coat = model.coat?.trim() ?? '';
  if (!coatRequiresInName(coat)) return false;
  const tokens = coatNameTokens(coat);
  return tokens.every((t) => nameN.includes(t));
}

function matchesHardwareDefault(item: DoorAccessoryCatalogItem): boolean {
  const n = normalizeMatchText(item.name);
  switch (item.kind) {
    case 'hinge':
      return n.includes('петл') && (n.includes('универсальн') || n.includes('врезн'));
    case 'handle':
      return n.includes('ручк') && n.includes('дверн');
    case 'lock':
      return n.includes('замок') && n.includes('цилиндр');
    case 'zav':
      return n.includes('завертк') || n.includes('завёртк');
    case 'sill':
      return n.includes('порог');
    default:
      return false;
  }
}

function cheapest(items: DoorAccessoryCatalogItem[]): DoorAccessoryCatalogItem | null {
  let best: DoorAccessoryCatalogItem | null = null;
  for (const it of items) {
    if (!Number.isFinite(it.price)) continue;
    if (!best || it.price < best.price) best = it;
  }
  return best;
}

export function pickDefaultAccessory(
  kind: DoorAccessoryKind,
  model: DoorCatalogModel | null,
  items: DoorAccessoryCatalogItem[],
): DoorAccessoryCatalogItem | null {
  const ofKind = items.filter((x) => x.kind === kind);
  if (!ofKind.length) return null;
  if (kind === 'planka') return cheapest(ofKind);
  if (!model || model.manual) return null;
  if (POGONAGE_KINDS.has(kind)) {
    const matched = ofKind.filter((it) => matchesPogonageItem(it, model));
    return cheapest(matched);
  }
  const matched = ofKind.filter((it) => matchesHardwareDefault(it));
  return cheapest(matched);
}

export function itemsForPriceKey(
  pk: PriceKey,
  items: DoorAccessoryCatalogItem[],
): DoorAccessoryCatalogItem[] {
  if (pk === 'blade') return [];
  return items.filter((x) => x.kind === pk);
}

export function buildAccessoryDefaults(
  model: DoorCatalogModel | null,
  accessories: DoorAccessoryCatalogItem[],
  rows: CalcRow[],
): { prices: DoorPrices; picks: DoorAccessoryPicks } {
  const prices: DoorPrices = {};
  const picks: DoorAccessoryPicks = {};
  if (model && !model.manual) {
    prices.blade = model.price;
  }
  const seen = new Set<PriceKey>();
  rows.forEach((r) => {
    if (r.pk === 'blade' || seen.has(r.pk)) return;
    seen.add(r.pk);
    const item = pickDefaultAccessory(r.pk as DoorAccessoryKind, model, accessories);
    if (item) {
      picks[r.pk as Exclude<PriceKey, 'blade'>] = item.name;
      prices[r.pk] = item.price;
    }
  });
  return { prices, picks };
}

export function applyAccessoryRowNames(rows: CalcRow[], picks: DoorAccessoryPicks): CalcRow[] {
  return rows.map((r) => {
    if (r.pk === 'blade') return r;
    const name = picks[r.pk as Exclude<PriceKey, 'blade'>];
    return name ? { ...r, name } : r;
  });
}

export function initBladePrice(model: DoorCatalogModel | null): DoorPrices {
  const prices: DoorPrices = {};
  if (model && !model.manual) prices.blade = model.price;
  return prices;
}

export function accessoriesCatalogSignature(items: DoorAccessoryCatalogItem[]): string {
  return items.map((i) => `${i.kind}\u001f${i.name}\u001f${i.price}`).join('\u001e');
}

export function calcRowPriceKeys(rows: CalcRow[]): Exclude<PriceKey, 'blade'>[] {
  const keys = new Set<Exclude<PriceKey, 'blade'>>();
  rows.forEach((r) => {
    if (r.pk !== 'blade') keys.add(r.pk as Exclude<PriceKey, 'blade'>);
  });
  return [...keys].sort();
}

export function calcRowPriceKeysSignature(rows: CalcRow[]): string {
  return calcRowPriceKeys(rows).join('\u001f');
}

function canApplyAccessoryDefault(
  pk: Exclude<PriceKey, 'blade'>,
  prices: DoorPrices,
  picks: DoorAccessoryPicks,
  touched?: ReadonlySet<Exclude<PriceKey, 'blade'>>,
): boolean {
  if (touched?.has(pk)) return false;
  if (Object.prototype.hasOwnProperty.call(prices, pk) && prices[pk] === '') return false;
  if (prices[pk] != null && prices[pk] !== '') return false;
  if (picks[pk]) return false;
  return true;
}

export function mergeAccessoryDefaults(
  prevPrices: DoorPrices,
  prevPicks: DoorAccessoryPicks,
  built: { prices: DoorPrices; picks: DoorAccessoryPicks },
  rows: CalcRow[],
  touched?: ReadonlySet<Exclude<PriceKey, 'blade'>>,
): { prices: DoorPrices; picks: DoorAccessoryPicks } {
  const prices: DoorPrices = { ...prevPrices };
  const picks: DoorAccessoryPicks = { ...prevPicks };
  if (
    (prices.blade == null || prices.blade === '') &&
    built.prices.blade != null &&
    !Object.prototype.hasOwnProperty.call(prices, 'blade')
  ) {
    prices.blade = built.prices.blade;
  }
  const seen = new Set<PriceKey>();
  rows.forEach((r) => {
    if (r.pk === 'blade' || seen.has(r.pk)) return;
    seen.add(r.pk);
    const pk = r.pk as Exclude<PriceKey, 'blade'>;
    if (!canApplyAccessoryDefault(pk, prices, picks, touched)) return;
    if (built.prices[pk] != null) prices[pk] = built.prices[pk];
    if (built.picks[pk]) picks[pk] = built.picks[pk];
  });
  return { prices, picks };
}