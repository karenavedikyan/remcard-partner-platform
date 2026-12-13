import { remcardFetch } from "@/lib/api-client";
import type { TaxonomyStatusFilter } from "./labels";
import type {
  AdminTaxonomyDecisionBody,
  AdminTaxonomyDecisionResponse,
  AdminTaxonomyProposalDetailWire,
  AdminTaxonomyProposalsListWire,
} from "./types";

export type {
  AdminTaxonomyAuthorWire,
  AdminTaxonomyCatalogRefWire,
  AdminTaxonomyDecisionBody,
  AdminTaxonomyDecisionResponse,
  AdminTaxonomyProposalDetailWire,
  AdminTaxonomyProposalKind,
  AdminTaxonomyProposalStatus,
  AdminTaxonomyProposalWire,
  AdminTaxonomyProposalsCountsWire,
  AdminTaxonomyProposalsListWire,
  AdminTaxonomyUsageWire,
} from "./types";

const BASE = "/api/pro/admin/taxonomy-proposals";

function statusQuery(status?: TaxonomyStatusFilter): string {
  const map: Record<TaxonomyStatusFilter, string> = {
    PENDING: "pending",
    ADDED: "added",
    REJECTED: "rejected",
    ALL: "all",
  };
  const key = status ?? "PENDING";
  return `?status=${map[key]}`;
}

export async function fetchAdminTaxonomyProposals(
  status?: TaxonomyStatusFilter,
): Promise<AdminTaxonomyProposalsListWire> {
  return remcardFetch<AdminTaxonomyProposalsListWire>(`${BASE}${statusQuery(status)}`);
}

export async function fetchAdminTaxonomyDetail(
  proposalId: string,
): Promise<AdminTaxonomyProposalDetailWire> {
  return remcardFetch<AdminTaxonomyProposalDetailWire>(
    `${BASE}/${encodeURIComponent(proposalId)}`,
  );
}

export async function decideAdminTaxonomy(
  proposalId: string,
  body: AdminTaxonomyDecisionBody,
): Promise<AdminTaxonomyDecisionResponse> {
  return remcardFetch<AdminTaxonomyDecisionResponse>(
    `${BASE}/${encodeURIComponent(proposalId)}/decision`,
    { method: "POST", body },
  );
}