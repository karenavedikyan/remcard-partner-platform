/** Wire contract — admin «Справочник» (§5 repair-path cabinet). */

export type AdminTaxonomyProposalStatus =
  | "pending"
  | "approved"
  | "renamed"
  | "merged"
  | "rejected";

export type AdminTaxonomyProposalKind = "SERVICE" | "PRODUCT" | "STAGE";

export type AdminTaxonomyAuthorWire = {
  userId: string;
  name: string;
  partnerType: string;
  city: string | null;
};

export type AdminTaxonomyUsageWire = {
  profiles: number;
  invites: number;
  certificates: number;
};

export type AdminTaxonomyCatalogRefWire = {
  kind: string;
  id: string;
  label: string;
};

export type AdminTaxonomyProposalWire = {
  id: string;
  number: string;
  kind: AdminTaxonomyProposalKind;
  originalName: string;
  finalName: string | null;
  status: AdminTaxonomyProposalStatus;
  /** Repair-path stage id (`all` = every stage). */
  stageId: string | null;
  authors: AdminTaxonomyAuthorWire[];
  usage: AdminTaxonomyUsageWire;
  similar: AdminTaxonomyCatalogRefWire[];
  rejectReason: string | null;
  createdAt: string;
  decidedAt: string | null;
};

export type AdminTaxonomyProposalDetailWire = AdminTaxonomyProposalWire;

export type AdminTaxonomyProposalsCountsWire = {
  pending: number;
  added: number;
  rejected: number;
};

export type AdminTaxonomyProposalsListWire = {
  counts: AdminTaxonomyProposalsCountsWire;
  items: AdminTaxonomyProposalWire[];
};

export type AdminTaxonomyDecisionBody =
  | { action: "add"; name: string; stageId: string }
  | { action: "reject"; reason: string };

export type AdminTaxonomyDecisionResponse = {
  ok: boolean;
  status: AdminTaxonomyProposalStatus;
  finalName: string | null;
  stageId: string | null;
  mergedInto: AdminTaxonomyCatalogRefWire | null;
};