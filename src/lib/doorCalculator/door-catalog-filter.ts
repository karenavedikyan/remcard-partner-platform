import { doorColorName, normalizeMatchText } from './door-accessories';
import type { DoorCatalogModel } from './types';

export type DoorCatalogFilters = {
  makers: string[];
  coats: string[];
  priceFrom: string;
  priceTo: string;
};

export const emptyDoorCatalogFilters = (): DoorCatalogFilters => ({
  makers: [],
  coats: [],
  priceFrom: '',
  priceTo: '',
});

function modelColorTokens(model: DoorCatalogModel): string[] {
  const out: string[] = [];
  for (const c of model.colors ?? []) {
    const t = c.trim();
    if (t) out.push(t);
  }
  const single = doorColorName(model);
  if (single && !out.includes(single)) out.push(single);
  return out;
}

export function doorCatalogSearchHaystack(model: DoorCatalogModel): string {
  const parts = [model.name, model.maker, ...modelColorTokens(model)];
  return normalizeMatchText(parts.filter(Boolean).join('\n'));
}

export function matchesDoorCatalogSearch(model: DoorCatalogModel, query: string): boolean {
  const q = normalizeMatchText(query.trim());
  if (!q) return true;
  return doorCatalogSearchHaystack(model).includes(q);
}

function parseFilterPrice(raw: string): number | null {
  const t = raw.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function modelCoat(model: DoorCatalogModel): string {
  return model.coat?.trim() ?? '';
}

export function countActiveDoorCatalogFilters(filters: DoorCatalogFilters): number {
  let n = filters.makers.length + filters.coats.length;
  if (filters.priceFrom.trim()) n += 1;
  if (filters.priceTo.trim()) n += 1;
  return n;
}

export function uniqueDoorCatalogMakers(models: DoorCatalogModel[]): string[] {
  const set = new Set<string>();
  for (const m of models) {
    const maker = m.maker.trim();
    if (maker) set.add(maker);
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'ru'));
}

export function uniqueDoorCatalogCoats(models: DoorCatalogModel[]): string[] {
  const set = new Set<string>();
  for (const m of models) {
    const coat = modelCoat(m);
    if (coat) set.add(coat);
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'ru'));
}

export function filterDoorCatalogModels(
  models: DoorCatalogModel[],
  query: string,
  filters: DoorCatalogFilters,
): DoorCatalogModel[] {
  const min = parseFilterPrice(filters.priceFrom);
  const max = parseFilterPrice(filters.priceTo);
  const makers = new Set(filters.makers);
  const coats = new Set(filters.coats);

  return models.filter((m) => {
    if (!matchesDoorCatalogSearch(m, query)) return false;
    if (makers.size && !makers.has(m.maker.trim())) return false;
    if (coats.size) {
      const coat = modelCoat(m);
      if (!coat || !coats.has(coat)) return false;
    }
    if (min != null && m.price < min) return false;
    if (max != null && m.price > max) return false;
    return true;
  });
}