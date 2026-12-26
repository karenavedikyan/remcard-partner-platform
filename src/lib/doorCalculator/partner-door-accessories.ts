import { remcardFetch } from '@/lib/api-client';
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
  color?: string;
  coating?: string;
  trimType?: string;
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
    out.push({
      kind: row.kind as DoorAccessoryKind,
      name: row.name.trim(),
      price: row.price,
      color: typeof row.color === 'string' ? row.color.trim() : undefined,
      coating: typeof row.coating === 'string' ? row.coating.trim() : undefined,
      trimType: typeof row.trimType === 'string' ? row.trimType.trim() : undefined,
    });
  }
  return out;
}

export async function fetchPartnerDoorAccessories(): Promise<DoorAccessoryCatalogItem[]> {
  const payload = await remcardFetch<PartnerDoorAccessoriesResponse>(PARTNER_DOOR_ACCESSORIES_PATH);
  return parsePartnerDoorAccessoriesResponse(payload);
}