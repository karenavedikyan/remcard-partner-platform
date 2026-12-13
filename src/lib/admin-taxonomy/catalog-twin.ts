import { normalizeTaxonomyProposalKey } from "@/lib/taxonomy-proposal-normalize";
import type { PartnerTaxonomyResponse } from "@/lib/types";
import type { AdminTaxonomyCatalogRefWire, AdminTaxonomyProposalKind } from "./types";

function kindItems(
  taxonomy: PartnerTaxonomyResponse,
  kind: AdminTaxonomyProposalKind,
): readonly { id: string; label: string }[] {
  if (kind === "PRODUCT") return taxonomy.products;
  if (kind === "SERVICE") return taxonomy.services;
  return taxonomy.stages ?? [];
}

/** Normalize name match against taxonomy product/service labels of matching kind. */
export function findCatalogTwin(
  name: string,
  kind: AdminTaxonomyProposalKind,
  taxonomy: PartnerTaxonomyResponse,
): AdminTaxonomyCatalogRefWire | null {
  const key = normalizeTaxonomyProposalKey(name);
  if (key.length < 2) return null;
  const pool = kindItems(taxonomy, kind);
  const hit = pool.find((item) => normalizeTaxonomyProposalKey(item.label) === key);
  return hit ? { kind, id: hit.id, label: hit.label } : null;
}

export function catalogTwinDictionary(
  kind: AdminTaxonomyProposalKind,
  taxonomy: PartnerTaxonomyResponse,
): readonly string[] {
  return kindItems(taxonomy, kind).map((item) => item.label);
}