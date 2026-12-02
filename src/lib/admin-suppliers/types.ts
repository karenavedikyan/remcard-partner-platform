export type SupplierApplicationStatus =
  | "PENDING"
  | "REVISED"
  | "APPROVED"
  | "REVOKED"
  | "REJECTED";

export type AdminSupplierCategoryWire = {
  category: string;
  categoryLabel: string;
  approved: boolean;
  adminNote?: string | null;
};

export type AdminSupplierListItemWire = {
  organizationId: string;
  /** Реальное название организации. */
  name: string;
  /** Торговое название для партнёров/публички; пусто → партнёрам показывают name. */
  supplierDisplayName?: string | null;
  status: SupplierApplicationStatus;
  applicationSubmittedAt: string;
  isBootstrapSupplier: boolean;
  supplierRole: string;
  supplierRoleLabel: string;
  supplierGeo?: string | null;
  categories: AdminSupplierCategoryWire[] | string[];
};

export type AdminSupplierProfileWire = {
  name?: string;
  supplierDisplayName?: string | null;
  supplierRoleLabel?: string;
  supplierRole?: string;
  city?: string | null;
  description?: string | null;
  brands?: string | null;
  geography?: string | null;
  terms?: string | null;
  question?: string | null;
  rejectReason?: string | null;
  revokeReason?: string | null;
};

export type AdminSupplierDetailWire = {
  profile: AdminSupplierProfileWire;
  categories: AdminSupplierCategoryWire[];
  org: { organizationId?: string; publicId?: string; name?: string; city?: string | null };
  thresholds: Record<string, unknown>;
  audit: { at?: string; action?: string; actor?: string; note?: string }[];
};

export type AdminApproveBody = {
  categories: { category: string; approved: boolean; note?: string }[];
};

export type AdminReviseBody = { reason: string };
export type AdminRejectBody = { reason: string };
export type AdminRevokeBody = { revokeReason: string };