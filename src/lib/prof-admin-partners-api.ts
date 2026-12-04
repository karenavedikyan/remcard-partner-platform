import { remcardFetch } from "@/lib/api-client";

/** Server-authoritative collaboration search eligibility (not public catalog visibility). */
export type PartnerSearchAdminOverride = "AUTO" | "SHOW" | "HIDE";

/** Server-authoritative collaboration search eligibility (not public catalog visibility). */
export type PartnerSearchVisibility = {
  visible: boolean;
  reasonCode: string;
  reasonLabel: string;
  /** Admin override for live partner search; AUTO keeps registration/catalog policy. */
  adminOverride?: PartnerSearchAdminOverride | null;
};

/** Server-authoritative partnership lifecycle counts for admin registry. */
export type PartnerRegistryPartnershipCounts = {
  active: number;
  invited: number;
  pending: number;
  paused: number;
  ended: number;
  total: number;
};

/** Server registry sort by User.createdAt; omit for default updatedAt/id order. */
export type PartnerRegistrySort = "registered_desc" | "registered_asc";

export type PartnerRegistryItem = {
  id: string;
  publicId: string | null;
  displayName: string | null;
  partnerType: string | null;
  partnerKind?: "agent" | "specialist" | "store" | "company" | null;
  catalogVisibility?: "VISIBLE" | "HIDDEN" | "NOT_PUBLISHED" | "ARCHIVED";
  publicCatalogLinks?: { label: string; path: string }[];
  organizationName?: string | null;
  organizations?: { id: string; name: string }[];
  city: string | null;
  registrationLabel: "ACTIVE" | "DEMO";
  /**
   * Partner account registration instant (User.createdAt ISO).
   * Optional until backend rollout — UI must show an empty cell when absent.
   */
  createdAt?: string | null;
  lifecycle: {
    catalogHiddenAt: string | null;
    projectArchivedAt: string | null;
  } | null;
  /** Optional until backend rollout; never infer from catalog/registration fields. */
  partnerSearchVisibility?: PartnerSearchVisibility | null;
  partnershipCounts?: PartnerRegistryPartnershipCounts | null;
};

export type PartnerRegistryFacets = import("@/lib/prof-admin-management-api").PartnerRegistryFacets;

export type PartnerRegistryResponse = {
  total: number;
  facets: PartnerRegistryFacets | null;
  items: PartnerRegistryItem[];
  nextCursor: string | null;
};

export async function fetchPartnerRegistry(params: URLSearchParams): Promise<PartnerRegistryResponse> {
  return remcardFetch<PartnerRegistryResponse>(`/api/pro/admin/partners/registry?${params.toString()}`);
}

export type AdminPartnershipStatusFilter =
  | "ALL"
  | "ACTIVE"
  | "INVITED"
  | "PENDING"
  | "PAUSED"
  | "ENDED";

export type AdminPartnershipCounterparty = {
  id: string;
  publicId: string | null;
  displayName: string | null;
  partnerKind: "agent" | "specialist" | "store" | "company" | null;
  city: string | null;
};

export type AdminPartnershipListItem = {
  id: string;
  status: AdminPartnershipStatusFilter | string;
  createdAt: string;
  updatedAt: string;
  partner: AdminPartnershipCounterparty;
};

export type AdminPartnershipListResponse = {
  items: AdminPartnershipListItem[];
  total: number;
  nextCursor: string | null;
};

export async function fetchAdminPartnerPartnerships(
  partnerUserId: string,
  options: {
    status?: AdminPartnershipStatusFilter;
    limit?: number;
    cursor?: string | null;
  } = {},
): Promise<AdminPartnershipListResponse> {
  const params = new URLSearchParams();
  params.set("status", options.status ?? "ALL");
  params.set("limit", String(options.limit ?? 25));
  if (options.cursor) params.set("cursor", options.cursor);
  return remcardFetch<AdminPartnershipListResponse>(
    `/api/pro/admin/partners/${encodeURIComponent(partnerUserId)}/partnerships?${params.toString()}`,
  );
}

export async function previewPartnerLifecycle(userId: string, action: string) {
  return remcardFetch<{
    preview: {
      effects: string[];
      warnings: string[];
      displayName: string | null;
      confirmToken: string;
    };
  }>(
    `/api/pro/admin/partners/${encodeURIComponent(userId)}/lifecycle/preview?action=${encodeURIComponent(action)}`,
  );
}

export async function applyPartnerLifecycle(
  userId: string,
  action: string,
  reason: string,
  confirmToken: string,
) {
  return remcardFetch(`/api/pro/admin/partners/${encodeURIComponent(userId)}/lifecycle`, {
    method: "POST",
    body: { action, reason, confirmToken },
  });
}

export type PartnerAccountDeletePreview = {
  publicId: string;
  displayName: string | null;
  partnerType: string | null;
  effects: string[];
  warnings: string[];
  loginServices: string[];
  counts: {
    partnerships: number;
    orders: number;
    certificates: number;
    settlements?: number;
  };
  hasClientCabinet: boolean;
  confirmToken: string;
};

/** Server-side consequence review before irreversible partner account deletion. */
export async function previewPartnerAccountDelete(userId: string, reason: string) {
  return remcardFetch<{ preview: PartnerAccountDeletePreview }>(
    `/api/pro/admin/partners/${encodeURIComponent(userId)}/account-delete/preview`,
    { method: "POST", body: { reason }, requireCsrf: true },
  );
}

export async function applyPartnerAccountDelete(
  userId: string,
  reason: string,
  confirmToken: string,
  publicIdConfirm: string,
) {
  return remcardFetch<{ ok: true; message: string }>(
    `/api/pro/admin/partners/${encodeURIComponent(userId)}/account-delete`,
    {
      method: "POST",
      body: { reason, confirmToken, publicIdConfirm },
      requireCsrf: true,
    },
  );
}

export async function previewDemoSupersession(liveUserId: string, demoUserId: string) {
  return remcardFetch<{
    blocked: boolean;
    blockReason?: string;
    effects: string[];
    warnings: string[];
  }>(
    `/api/pro/admin/partners/${encodeURIComponent(liveUserId)}/demo-supersession/preview?demoUserId=${encodeURIComponent(demoUserId)}`,
  );
}

export async function applyDemoSupersession(
  liveUserId: string,
  demoUserId: string,
  reason: string,
  confirmToken: string,
) {
  return remcardFetch(`/api/pro/admin/partners/${encodeURIComponent(liveUserId)}/demo-supersession`, {
    method: "POST",
    body: { demoUserId, reason, confirmToken },
  });
}

export type WalletOpsTabScope = "live" | "hidden" | "all";

export type PartnerWalletOperationRow = {
  type: "bonus" | "agentBonus";
  id: string;
  createdAt: string;
  counterpartyName: string;
  direction: "receivable" | "payable";
  kindLabel: string;
  orderId: string | null;
  orderLabel: string;
  amount: number;
  hidden: boolean;
  status: string;
};

export type PartnerWalletOperationsResponse = {
  ok: true;
  organizationId: string;
  organizationName: string;
  targetUserId: string;
  totals: {
    receivableRub: number;
    payableRub: number;
    hiddenRub: number;
    hiddenCount: number;
    liveOperationCount: number;
  };
  tabCounts: { live: number; hidden: number; all: number };
  operations: PartnerWalletOperationRow[];
};

export async function fetchPartnerWalletOperations(
  userId: string,
  organizationId: string,
  scope: WalletOpsTabScope,
): Promise<PartnerWalletOperationsResponse> {
  const params = new URLSearchParams({ organizationId, scope });
  return remcardFetch<PartnerWalletOperationsResponse>(
    `/api/admin/partners/${encodeURIComponent(userId)}/wallet-operations?${params}`,
  );
}

export async function hidePartnerWalletOperations(
  userId: string,
  organizationId: string,
  items: Array<{ type: "bonus" | "agentBonus"; id: string }>,
  reason: string,
): Promise<PartnerWalletOperationsResponse> {
  return remcardFetch<PartnerWalletOperationsResponse>(
    `/api/admin/partners/${encodeURIComponent(userId)}/wallet-operations/hide`,
    {
      method: "POST",
      body: { organizationId, items, reason },
    },
  );
}

export async function restorePartnerWalletOperations(
  userId: string,
  organizationId: string,
  items: Array<{ type: "bonus" | "agentBonus"; id: string }>,
  reason: string,
): Promise<PartnerWalletOperationsResponse> {
  return remcardFetch<PartnerWalletOperationsResponse>(
    `/api/admin/partners/${encodeURIComponent(userId)}/wallet-operations/restore`,
    {
      method: "POST",
      body: { organizationId, items, reason },
    },
  );
}
