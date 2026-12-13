import {
  isOwnDirectionPending,
  OWN_PENDING_MARK,
  ownDirectionKindLabel,
  ownDirectionsFromProfile,
} from "@/lib/own-directions";
import { buildRepairPathIndex, repairPathItem } from "@/lib/repair-path/taxonomy-index";
import type { OwnDirection } from "@/lib/types";
import type { PartnerTaxonomyResponse, ProProfileResponse } from "@/lib/types";

function pendingOwnIdSet(profile: ProProfileResponse): Set<string> {
  const ids = new Set<string>();
  for (const d of ownDirectionsFromProfile(profile)) {
    if (d.id?.trim() && isOwnDirectionPending(d.status)) {
      ids.add(d.id.trim());
    }
  }
  return ids;
}

export type DirectionOverviewEntry = { id: string; label: string };

/** Align saved working-profile ids on a profile for overview chips (summary / wizard review). */
export function proProfileForDirectionOverview(
  profile: ProProfileResponse,
  directions: {
    productCategoryIds: string[];
    serviceSpecializationIds: string[];
    ownDirections?: OwnDirection[];
  },
): ProProfileResponse {
  const w = profile.workingProfile;
  if (!w) return profile;
  return {
    ...profile,
    ownDirections: directions.ownDirections ?? profile.ownDirections ?? [],
    workingProfile: {
      ...w,
      productCategoryIds: directions.productCategoryIds,
      serviceSpecializationIds: directions.serviceSpecializationIds,
      effectiveProductCategoryIds: directions.productCategoryIds,
      effectiveServiceSpecializationIds: directions.serviceSpecializationIds,
    },
  };
}

/** Overview «Направления»: taxonomy labels + pending own names (same source as repair-path picker). */
export function workingDirectionOverviewEntries(
  profile: ProProfileResponse,
  taxonomy: PartnerTaxonomyResponse,
): DirectionOverviewEntry[] {
  const w = profile.workingProfile;
  if (!w) return [];

  const index = buildRepairPathIndex(taxonomy);
  const skipPendingOwn = pendingOwnIdSet(profile);
  const entries: DirectionOverviewEntry[] = [];

  for (const id of w.effectiveProductCategoryIds ?? []) {
    if (skipPendingOwn.has(id)) continue;
    const plain = repairPathItem(index, "products", id)?.labelPlain;
    if (!plain) continue;
    entries.push({ id: `product:${id}`, label: `Товар: ${plain}` });
  }

  for (const id of w.effectiveServiceSpecializationIds ?? []) {
    if (skipPendingOwn.has(id)) continue;
    const plain = repairPathItem(index, "services", id)?.labelPlain;
    if (!plain) continue;
    entries.push({ id: `service:${id}`, label: `Услуга: ${plain}` });
  }

  for (const d of ownDirectionsFromProfile(profile)) {
    if (!isOwnDirectionPending(d.status)) continue;
    const name = d.name.trim();
    if (!name) continue;
    const rawId = d.id?.trim() || `own:${d.kind}:${name}`;
    const kindPrefix = d.kind === "PRODUCT" ? "product" : "service";
    entries.push({
      id: `${kindPrefix}:${rawId}`,
      label: `${ownDirectionKindLabel(d.kind)}: ${name} · ${OWN_PENDING_MARK}`,
    });
  }

  return entries;
}

/** @deprecated Prefer workingDirectionOverviewEntries for stable React keys. */
export function workingDirectionOverviewLabels(
  profile: ProProfileResponse,
  taxonomy: PartnerTaxonomyResponse,
): string[] {
  return workingDirectionOverviewEntries(profile, taxonomy).map((e) => e.label);
}