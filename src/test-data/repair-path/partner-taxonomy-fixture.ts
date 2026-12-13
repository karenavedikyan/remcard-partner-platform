import type { PartnerTaxonomyResponse } from "@/lib/types";
import contractJson from "./partner-taxonomy-contract.json";

/** Wire shape of GET /api/pro/partner-taxonomy (repair-path cabinet contract). */
export type PartnerTaxonomyContractWire = {
  products: PartnerTaxonomyContractItemWire[];
  services: PartnerTaxonomyContractItemWire[];
  stages: PartnerTaxonomyContractItemWire[];
  path: {
    stages: Array<{
      id: string;
      n: number;
      title: string;
      hint: string;
      icon?: string;
    }>;
    serviceBlocks: PartnerTaxonomyContractBlockWire[];
    productBlocks: PartnerTaxonomyContractBlockWire[];
  };
};

export type PartnerTaxonomyContractItemWire = {
  kind: "product" | "service" | "stage";
  id: string;
  label: string;
  stageIds?: string[];
  allStages?: boolean;
  blockId?: string;
  keywords?: string;
  offered?: boolean;
};

export type PartnerTaxonomyContractBlockWire = {
  id: string;
  label: string;
  icon: string;
  itemIds: string[];
};

export const PARTNER_TAXONOMY_CONTRACT: PartnerTaxonomyContractWire =
  contractJson as PartnerTaxonomyContractWire;

/** Maps contract JSON to `PartnerTaxonomyResponse` (path uses contract fields only). */
export function partnerTaxonomyResponseFromContract(
  wire: PartnerTaxonomyContractWire = PARTNER_TAXONOMY_CONTRACT,
): PartnerTaxonomyResponse {
  return {
    products: wire.products,
    services: wire.services,
    stages: wire.stages,
    path: {
      stages: wire.path.stages.map(({ id, n, title, hint }) => ({ id, n, title, hint })),
      serviceBlocks: wire.path.serviceBlocks,
      productBlocks: wire.path.productBlocks,
    },
  };
}

/** Full repair-path taxonomy fixture for fixture page and unit tests. */
export const QA_REPAIR_PATH_TAXONOMY: PartnerTaxonomyResponse =
  partnerTaxonomyResponseFromContract();