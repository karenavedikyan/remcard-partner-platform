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
  /** Карточка поставщика (полный набор, включая реквизиты). */
  supplierAbout?: string | null;
  supplierLogoUrl?: string | null;
  supplierCity?: string | null;
  supplierAddress?: string | null;
  supplierHours?: string | null;
  supplierContactName?: string | null;
  supplierPhone?: string | null;
  supplierEmail?: string | null;
  supplierSite?: string | null;
  supplierLegalName?: string | null;
  supplierInn?: string | null;
  supplierVat?: string | null;
};

export type AdminSupplierOrgWire = {
  organizationId?: string;
  id?: string;
  publicId?: string;
  name?: string;
  legalName?: string | null;
  inn?: string | null;
  city?: string | null;
  address?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  website?: string | null;
  phone?: string | null;
  email?: string | null;
};

export type AdminSupplierDetailWire = {
  profile: AdminSupplierProfileWire;
  categories: AdminSupplierCategoryWire[];
  org: AdminSupplierOrgWire;
  thresholds: Record<string, unknown>;
  audit: { at?: string; action?: string; actor?: string; note?: string }[];
};

export type AdminApproveBody = {
  categories: { category: string; approved: boolean; note?: string }[];
};

export type AdminReviseBody = { reason: string };
export type AdminRejectBody = { reason: string };
export type AdminRevokeBody = { revokeReason: string };