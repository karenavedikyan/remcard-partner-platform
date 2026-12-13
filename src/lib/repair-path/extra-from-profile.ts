import { isOwnDirectionCategoryId } from "@/lib/own-directions";
import type { RepairPathExtraItem } from "@/lib/repair-path/selection";
import { createRepairPathIndex } from "@/lib/repair-path/selection";
import type { OwnDirection, PartnerTaxonomyItem, PartnerTaxonomyResponse } from "@/lib/types";

function stripEmojiPrefix(label: string): string {
  return label.replace(/^[\p{Extended_Pictographic}\s]+/u, "").trim() || label.trim();
}

function labelForItem(item: PartnerTaxonomyItem | undefined, id: string): string {
  if (!item) return id;
  return stripEmojiPrefix(item.label) || id;
}

function shouldSurfaceAsExtra(
  item: PartnerTaxonomyItem | undefined,
  id: string,
  inPathIndex: boolean,
): boolean {
  if (!item) return true;
  if (item.offered === false) return true;
  if (!inPathIndex) return true;
  return false;
}

/**
 * Splits persisted profile direction ids into picker-visible ids and legacy/extra tags
 * (taxonomy rows with `offered: false` or ids absent from the repair-path index).
 */
function ownDirectionIdSet(ownDirections: OwnDirection[] | undefined): Set<string> {
  return new Set(
    (ownDirections ?? [])
      .map((d) => d.id?.trim())
      .filter((id): id is string => Boolean(id)),
  );
}

export function repairPathExtraFromProfile(
  taxonomy: PartnerTaxonomyResponse,
  input: {
    productCategoryIds: string[];
    serviceSpecializationIds: string[];
    ownDirections?: OwnDirection[];
  },
): {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  extra: RepairPathExtraItem[];
} {
  const index = createRepairPathIndex(taxonomy);
  const productById = new Map(taxonomy.products.map((p) => [p.id, p]));
  const serviceById = new Map(taxonomy.services.map((s) => [s.id, s]));

  const extra: RepairPathExtraItem[] = [];
  const productCategoryIds: string[] = [];
  const serviceSpecializationIds: string[] = [];
  const ownIds = ownDirectionIdSet(input.ownDirections);

  for (const id of input.productCategoryIds) {
    const item = productById.get(id);
    const inPath = Boolean(index.items.get(`products:${id}`));
    if (ownIds.has(id) && isOwnDirectionCategoryId(id)) {
      if (!shouldSurfaceAsExtra(item, id, inPath)) {
        productCategoryIds.push(id);
      }
      continue;
    }
    if (shouldSurfaceAsExtra(item, id, inPath)) {
      extra.push({ id: `product:${id}`, label: labelForItem(item, id) });
    } else {
      productCategoryIds.push(id);
    }
  }

  for (const id of input.serviceSpecializationIds) {
    const item = serviceById.get(id);
    const inPath = Boolean(index.items.get(`services:${id}`));
    if (ownIds.has(id) && isOwnDirectionCategoryId(id)) {
      if (!shouldSurfaceAsExtra(item, id, inPath)) {
        serviceSpecializationIds.push(id);
      }
      continue;
    }
    if (shouldSurfaceAsExtra(item, id, inPath)) {
      extra.push({ id: `service:${id}`, label: labelForItem(item, id) });
    } else {
      serviceSpecializationIds.push(id);
    }
  }

  return { productCategoryIds, serviceSpecializationIds, extra };
}

/** Map picker change back to persisted working-profile id lists (includes extra/legacy). */
export function repairPathPersistedIdsFromChange(change: {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  extra: RepairPathExtraItem[];
}): { productCategoryIds: string[]; serviceSpecializationIds: string[] } {
  const products = [...change.productCategoryIds];
  const services = [...change.serviceSpecializationIds];
  for (const tag of change.extra) {
    if (tag.id.startsWith("product:")) {
      products.push(tag.id.slice("product:".length));
    } else if (tag.id.startsWith("service:")) {
      services.push(tag.id.slice("service:".length));
    } else {
      services.push(tag.id);
    }
  }
  return {
    productCategoryIds: [...new Set(products)],
    serviceSpecializationIds: [...new Set(services)],
  };
}