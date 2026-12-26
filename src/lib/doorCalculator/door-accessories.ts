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
  color?: string;
  coating?: string;
  trimType?: string;
};

const POGONAGE_KINDS = new Set<DoorAccessoryKind>(['box', 'nal', 'd100', 'd150', 'd200']);

export function normalizeMatchText(s: string): string {
  return s.toLowerCase().replace(/ё/g, 'е');
}

export function normalizeCoatingKey(s: string): string {
  let n = normalizeMatchText(s.trim());
  n = n.replace(/\bpvc\b/g, 'пвх');
  n = n.replace(/\bvinyl\b/g, 'винил');
  return n;
}

export function coatingsMatch(a: string, b: string): boolean {
  const x = a.trim();
  const y = b.trim();
  if (!x || !y) return false;
  return normalizeCoatingKey(x) === normalizeCoatingKey(y);
}

export function colorsMatch(a: string, b: string): boolean {
  const x = a.trim();
  const y = b.trim();
  if (!x || !y) return false;
  return normalizeMatchText(x) === normalizeMatchText(y);
}

export function trimTypesMatch(a: string, b: string): boolean {
  const x = a.trim();
  const y = b.trim();
  if (!x || !y) return false;
  return normalizeMatchText(x) === normalizeMatchText(y);
}

export function doorColorName(model: DoorCatalogModel | null): string {
  if (!model) return '';
  const fromList = model.colors?.find((c) => c.trim());
  if (fromList) return fromList.trim();
  const c = model.color?.trim();
  if (c && !c.startsWith('#')) return c;
  return '';
}

function doorCoatingName(model: DoorCatalogModel): string {
  return model.coat?.trim() ?? '';
}

function catalogColor(item: DoorAccessoryCatalogItem): string {
  return item.color?.trim() ?? '';
}

function catalogCoating(item: DoorAccessoryCatalogItem): string {
  return item.coating?.trim() ?? '';
}

export function isManualOnlyPogonageBox(item: DoorAccessoryCatalogItem): boolean {
  if (item.kind !== 'box') return false;
  const n = normalizeMatchText(item.name);
  return n.includes('скрыт') || n.includes('алюмин') || n.includes('invisible');
}

function matchesPogonageItem(item: DoorAccessoryCatalogItem, model: DoorCatalogModel): boolean {
  if (isManualOnlyPogonageBox(item)) return false;
  const doorColor = doorColorName(model);
  const doorCoat = doorCoatingName(model);
  if (!doorColor || !doorCoat) return false;
  const itemColor = catalogColor(item);
  const itemCoat = catalogCoating(item);
  if (!itemColor || !itemCoat) return false;
  return colorsMatch(doorColor, itemColor) && coatingsMatch(doorCoat, itemCoat);
}

function pogonagePickScore(
  item: DoorAccessoryCatalogItem,
  model: DoorCatalogModel,
): { trimRank: number; price: number } {
  const doorTrim = model.trimType?.trim() ?? '';
  const itemTrim = item.trimType?.trim() ?? '';
  const trimRank =
    doorTrim && itemTrim && trimTypesMatch(doorTrim, itemTrim) ? 0 : doorTrim ? 1 : 0;
  return { trimRank, price: item.price };
}

function pickBestPogonage(
  matched: DoorAccessoryCatalogItem[],
  model: DoorCatalogModel,
): DoorAccessoryCatalogItem | null {
  let best: DoorAccessoryCatalogItem | null = null;
  let bestScore: { trimRank: number; price: number } | null = null;
  for (const it of matched) {
    if (!Number.isFinite(it.price)) continue;
    const score = pogonagePickScore(it, model);
    if (
      !best ||
      score.trimRank < bestScore!.trimRank ||
      (score.trimRank === bestScore!.trimRank && score.price < bestScore!.price)
    ) {
      best = it;
      bestScore = score;
    }
  }
  return best;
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
    return pickBestPogonage(matched, model);
  }
  const matched = ofKind.filter((it) => matchesHardwareDefault(it));
  return cheapest(matched);
}

function sortPogonageForPicker(
  ofKind: DoorAccessoryCatalogItem[],
  model: DoorCatalogModel,
): DoorAccessoryCatalogItem[] {
  const doorColor = doorColorName(model);
  if (!doorColor) return ofKind;
  const withDoorColor: DoorAccessoryCatalogItem[] = [];
  const rest: DoorAccessoryCatalogItem[] = [];
  for (const it of ofKind) {
    const ic = catalogColor(it);
    if (ic && colorsMatch(doorColor, ic)) withDoorColor.push(it);
    else rest.push(it);
  }
  return [...withDoorColor, ...rest];
}

export function itemsForPriceKey(
  pk: PriceKey,
  items: DoorAccessoryCatalogItem[],
  model?: DoorCatalogModel | null,
): DoorAccessoryCatalogItem[] {
  if (pk === 'blade') return [];
  const ofKind = items.filter((x) => x.kind === pk);
  if (!model || !POGONAGE_KINDS.has(pk as DoorAccessoryKind)) return ofKind;
  return sortPogonageForPicker(ofKind, model);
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
  return items
    .map(
      (i) =>
        `${i.kind}\u001f${i.name}\u001f${i.price}\u001f${i.color ?? ''}\u001f${i.coating ?? ''}\u001f${i.trimType ?? ''}`,
    )
    .join('\u001e');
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