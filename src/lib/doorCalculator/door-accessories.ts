import { PRICE_LABELS } from './constants';
import { bladeHeightMmForOpenings } from './install';
import type {
  CalcRow,
  DoorAccessoryPicks,
  DoorCatalogModel,
  DoorOpening,
  DoorPrices,
  PriceKey,
} from './types';

export { bladeHeightMmForOpenings } from './install';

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
  purchasePrice?: number | null;
  color?: string;
  coating?: string;
  trimType?: string;
  doorKeys?: string[];
  lengthMm?: number | null;
  photoUrl?: string | null;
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

function itemDoorKeys(item: DoorAccessoryCatalogItem): string[] {
  return item.doorKeys?.filter((k) => k.trim()) ?? [];
}

function matchesPogonageByDoorKey(item: DoorAccessoryCatalogItem, doorKey: string): boolean {
  if (isManualOnlyPogonageBox(item)) return false;
  if (!doorKey) return false;
  return itemDoorKeys(item).includes(doorKey);
}

function lengthFitsItem(item: DoorAccessoryCatalogItem, bladeHeight: number | null): boolean {
  if (item.lengthMm == null || !Number.isFinite(item.lengthMm)) return true;
  if (bladeHeight == null) return false;
  return item.lengthMm >= bladeHeight;
}

type PogonagePickScore = {
  lengthRank: number;
  trimRank: number;
  price: number;
};

function pogonagePickScore(
  item: DoorAccessoryCatalogItem,
  model: DoorCatalogModel,
  bladeHeight: number | null,
): PogonagePickScore {
  const doorTrim = model.trimType?.trim() ?? '';
  const itemTrim = item.trimType?.trim() ?? '';
  const trimRank =
    doorTrim && itemTrim && trimTypesMatch(doorTrim, itemTrim) ? 0 : doorTrim ? 1 : 0;
  const hasLen = item.lengthMm != null && Number.isFinite(item.lengthMm);
  const lengthRank = hasLen
    ? Math.max(0, item.lengthMm! - (bladeHeight ?? item.lengthMm!))
    : Number.MAX_SAFE_INTEGER;
  return { lengthRank, trimRank, price: item.price };
}

function pickBestPogonage(
  matched: DoorAccessoryCatalogItem[],
  model: DoorCatalogModel,
  bladeHeight: number | null,
): DoorAccessoryCatalogItem | null {
  let best: DoorAccessoryCatalogItem | null = null;
  let bestScore: PogonagePickScore | null = null;
  for (const it of matched) {
    if (!Number.isFinite(it.price)) continue;
    const score = pogonagePickScore(it, model, bladeHeight);
    if (
      !best ||
      score.lengthRank < bestScore!.lengthRank ||
      (score.lengthRank === bestScore!.lengthRank && score.trimRank < bestScore!.trimRank) ||
      (score.lengthRank === bestScore!.lengthRank &&
        score.trimRank === bestScore!.trimRank &&
        score.price < bestScore!.price)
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
  bladeHeight: number | null = null,
): DoorAccessoryCatalogItem | null {
  const ofKind = items.filter((x) => x.kind === kind);
  if (!ofKind.length) return null;
  if (kind === 'planka') return cheapest(ofKind);
  if (!model || model.manual) return null;
  if (POGONAGE_KINDS.has(kind)) {
    const doorKey = model.doorKey?.trim() ?? '';
    if (!doorKey) return null;
    const matched = ofKind.filter(
      (it) => matchesPogonageByDoorKey(it, doorKey) && lengthFitsItem(it, bladeHeight),
    );
    return pickBestPogonage(matched, model, bladeHeight);
  }
  const matched = ofKind.filter((it) => matchesHardwareDefault(it));
  return cheapest(matched);
}

/** Ключ позиции каталога (как в выпадающем списке раньше). */
export function accessoryCatalogItemKey(item: DoorAccessoryCatalogItem): string {
  return `${item.kind}\u001f${item.name}`;
}

export function accessoryCatalogItemByKey(
  key: string,
  items: DoorAccessoryCatalogItem[],
): DoorAccessoryCatalogItem | undefined {
  return items.find((it) => accessoryCatalogItemKey(it) === key);
}

export function accessoryKindHasCatalog(
  kind: DoorAccessoryKind,
  items: DoorAccessoryCatalogItem[],
): boolean {
  return items.some((x) => x.kind === kind);
}

export function accessoryKindLabel(kind: DoorAccessoryKind): string {
  const row = PRICE_LABELS.find(([k]) => k === kind);
  return row ? row[1] : kind;
}

/** Подходит ли позиция по цвету и покрытию двери (как в прототипе accFits). */
export function accessoryPickerFitsDoorLook(
  model: DoorCatalogModel | null,
  item: DoorAccessoryCatalogItem,
): boolean {
  if (!model || model.manual) return false;
  const color = doorColorName(model);
  if (!color) return false;
  const coat = doorCoatingName(model);
  const n = normalizeMatchText(item.name);
  const itemColor = catalogColor(item);
  const colorOk =
    n.includes(normalizeMatchText(color)) ||
    (itemColor ? colorsMatch(color, itemColor) : false);
  if (!colorOk) return false;
  const itemCoat = catalogCoating(item);
  if (coat && (itemCoat || n.includes(normalizeMatchText(coat)))) {
    if (itemCoat) return coatingsMatch(coat, itemCoat);
    return n.includes(normalizeMatchText(coat));
  }
  return true;
}

export function accessoryPickerSearchMatch(
  query: string,
  item: DoorAccessoryCatalogItem,
  kindLabel?: string,
): boolean {
  const words = normalizeMatchText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const label = kindLabel ?? accessoryKindLabel(item.kind);
  const hay = normalizeMatchText(`${item.name} ${label}`);
  return words.every((w) => hay.includes(w));
}

function sortPogonageForPicker(
  ofKind: DoorAccessoryCatalogItem[],
  model: DoorCatalogModel,
): DoorAccessoryCatalogItem[] {
  const doorKey = model.doorKey?.trim() ?? '';
  if (!doorKey) return ofKind;
  const withKey: DoorAccessoryCatalogItem[] = [];
  const rest: DoorAccessoryCatalogItem[] = [];
  for (const it of ofKind) {
    if (itemDoorKeys(it).includes(doorKey)) withKey.push(it);
    else rest.push(it);
  }
  return [...withKey, ...rest];
}

export function itemsForPriceKey(
  pk: PriceKey,
  items: DoorAccessoryCatalogItem[],
  model?: DoorCatalogModel | null,
): DoorAccessoryCatalogItem[] {
  if (pk === 'blade' || pk === 'entry') return [];
  const ofKind = items.filter((x) => x.kind === pk);
  if (!model || !POGONAGE_KINDS.has(pk as DoorAccessoryKind)) return ofKind;
  return sortPogonageForPicker(ofKind, model);
}

export function buildAccessoryDefaults(
  model: DoorCatalogModel | null,
  accessories: DoorAccessoryCatalogItem[],
  rows: CalcRow[],
  openings: DoorOpening[] = [],
): { prices: DoorPrices; picks: DoorAccessoryPicks } {
  const bladeHeight = bladeHeightMmForOpenings(openings);
  const prices: DoorPrices = {};
  const picks: DoorAccessoryPicks = {};
  if (model && !model.manual) {
    const section = model.section ?? 'inter';
    const hasBillableBlade = rows.some((r) => r.pk === 'blade' && r.billable !== false);
    const hasBillableEntry = rows.some((r) => r.pk === 'entry' && r.billable !== false);
    if (section !== 'entry' && hasBillableBlade) prices.blade = model.price;
    if (section === 'entry' && hasBillableEntry) prices.entry = model.price;
  }
  const seen = new Set<PriceKey>();
  rows.forEach((r) => {
    if (r.pk === 'blade' || r.pk === 'entry' || seen.has(r.pk)) return;
    seen.add(r.pk);
    const item = pickDefaultAccessory(r.pk as DoorAccessoryKind, model, accessories, bladeHeight);
    if (item) {
      picks[r.pk as Exclude<PriceKey, 'blade'>] = item.name;
      prices[r.pk] = item.price;
    }
  });
  return { prices, picks };
}

export function applyAccessoryRowNames(rows: CalcRow[], picks: DoorAccessoryPicks): CalcRow[] {
  return rows.map((r) => {
    if (r.pk === 'blade' || r.pk === 'entry') return r;
    const name = picks[r.pk as Exclude<PriceKey, 'blade'>];
    return name ? { ...r, name } : r;
  });
}

export function initBladePrice(model: DoorCatalogModel | null): DoorPrices {
  const prices: DoorPrices = {};
  if (model && !model.manual) {
    const section = model.section ?? 'inter';
    if (section === 'entry') prices.entry = model.price;
    else prices.blade = model.price;
  }
  return prices;
}

export function accessoriesCatalogSignature(items: DoorAccessoryCatalogItem[]): string {
  return items
    .map(
      (i) =>
        `${i.kind}\u001f${i.name}\u001f${i.price}\u001f${i.color ?? ''}\u001f${i.coating ?? ''}\u001f${i.trimType ?? ''}\u001f${(i.doorKeys ?? []).join(',')}\u001f${i.lengthMm ?? ''}\u001f${i.photoUrl ?? ''}`,
    )
    .join('\u001e');
}

export function calcRowPriceKeys(rows: CalcRow[]): Exclude<PriceKey, 'blade' | 'entry'>[] {
  const keys = new Set<Exclude<PriceKey, 'blade' | 'entry'>>();
  rows.forEach((r) => {
    if (r.pk === 'blade' || r.pk === 'entry') return;
    keys.add(r.pk as Exclude<PriceKey, 'blade' | 'entry'>);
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
  if (
    (prices.entry == null || prices.entry === '') &&
    built.prices.entry != null &&
    !Object.prototype.hasOwnProperty.call(prices, 'entry')
  ) {
    prices.entry = built.prices.entry;
  }
  const seen = new Set<PriceKey>();
  rows.forEach((r) => {
    if (r.pk === 'blade' || r.pk === 'entry' || seen.has(r.pk)) return;
    seen.add(r.pk);
    const pk = r.pk as Exclude<PriceKey, 'blade'>;
    if (!canApplyAccessoryDefault(pk, prices, picks, touched)) return;
    if (built.prices[pk] != null) prices[pk] = built.prices[pk];
    if (built.picks[pk]) picks[pk] = built.picks[pk];
  });
  return { prices, picks };
}