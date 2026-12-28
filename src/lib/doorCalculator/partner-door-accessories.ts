import { remcardFetch } from '@/lib/api-client';
import { resolveCatalogMediaUrl } from '@/lib/partner-1c-catalog/catalog-media-url';
import {
  type DoorAccessoryCatalogItem,
  type DoorAccessoryKind,
} from './door-accessories';

export const PARTNER_DOOR_ACCESSORIES_PATH =
  '/api/pro/organization/partner-products/door-accessories';

const KINDS = new Set<DoorAccessoryKind>([
  'box',
  'nal',
  'd100',
  'd150',
  'd200',
  'planka',
  'hinge',
  'handle',
  'lock',
  'zav',
  'sill',
]);

export type PartnerDoorAccessoriesWireItem = {
  kind: string;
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

export type PartnerDoorAccessoriesResponse = {
  items: PartnerDoorAccessoriesWireItem[];
};

export function parsePartnerDoorAccessoriesResponse(
  payload: PartnerDoorAccessoriesResponse | null | undefined,
): DoorAccessoryCatalogItem[] {
  const rows = payload?.items;
  if (!Array.isArray(rows)) return [];
  const out: DoorAccessoryCatalogItem[] = [];
  for (const row of rows) {
    if (!row || typeof row.name !== 'string' || !row.name.trim()) continue;
    if (!KINDS.has(row.kind as DoorAccessoryKind)) continue;
    if (typeof row.price !== 'number' || !Number.isFinite(row.price)) continue;
    const doorKeys = Array.isArray(row.doorKeys)
      ? row.doorKeys.filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
      : undefined;
    const lengthMm =
      row.lengthMm == null
        ? null
        : typeof row.lengthMm === 'number' && Number.isFinite(row.lengthMm)
          ? row.lengthMm
          : null;
    const photoUrl =
      row.photoUrl == null
        ? null
        : typeof row.photoUrl === 'string' && row.photoUrl.trim()
          ? resolveCatalogMediaUrl(row.photoUrl.trim()) ?? row.photoUrl.trim()
          : null;
    const purchasePrice =
      row.purchasePrice === null || row.purchasePrice === undefined
        ? null
        : typeof row.purchasePrice === 'number' && Number.isFinite(row.purchasePrice)
          ? row.purchasePrice
          : null;
    out.push({
      kind: row.kind as DoorAccessoryKind,
      name: row.name.trim(),
      price: row.price,
      purchasePrice,
      color: typeof row.color === 'string' ? row.color.trim() : undefined,
      coating: typeof row.coating === 'string' ? row.coating.trim() : undefined,
      trimType: typeof row.trimType === 'string' ? row.trimType.trim() : undefined,
      doorKeys: doorKeys?.length ? doorKeys : undefined,
      lengthMm,
      photoUrl,
    });
  }
  return out;
}

export async function fetchPartnerDoorAccessories(): Promise<DoorAccessoryCatalogItem[]> {
  const payload = await remcardFetch<PartnerDoorAccessoriesResponse>(PARTNER_DOOR_ACCESSORIES_PATH);
  return parsePartnerDoorAccessoriesResponse(payload);
}