export type SupplierApplicationStatus =
  | "PENDING"
  | "REVISED"
  | "APPROVED"
  | "REVOKED"
  | "REJECTED";

export type SupplierApplicationCategory = {
  id: string;
  label: string;
  approved: boolean | null;
};

export type SupplierApplicationListItem = {
  id: string;
  partnerName: string;
  publicId: string;
  partnerType: string;
  city: string;
  roleLabel: string;
  categories: SupplierApplicationCategory[];
  assortment: string;
  submittedAt: string;
  status: SupplierApplicationStatus;
  requestCount?: number;
  orderCount?: number;
};

export type SupplierApplicationsListResponse = {
  items: SupplierApplicationListItem[];
  counts: Record<SupplierApplicationStatus | "ALL", number>;
};

export type SupplierApplicationDetail = SupplierApplicationListItem & {
  brands?: string;
  geography?: string;
  terms?: string;
  documents?: { key: string; label: string; attached: boolean; verified: boolean }[];
  adminNote?: string;
  question?: string;
  rejectReason?: string;
};

export type SupplierDecisionPayload = {
  message?: string;
  categories?: Record<string, "approve" | "reject">;
};