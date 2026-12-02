import type { SupplierVatCode } from "./limits";

export type SupplierModerationStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REVISED"
  | "REJECTED"
  | "REVOKED";

/** Поля карточки (форма кабинета). */
export type SupplierCardFormFields = {
  supplierDisplayName: string;
  supplierAbout: string;
  supplierLogoUrl: string;
  supplierCity: string;
  supplierAddress: string;
  supplierHours: string;
  supplierContactName: string;
  supplierPhone: string;
  supplierEmail: string;
  supplierSite: string;
  supplierLegalName: string;
  supplierInn: string;
  supplierVat: SupplierVatCode | "";
};

/** Wire профиля с бэкенда (GET status / application response). */
export type SupplierProfileWire = {
  organizationId?: string;
  status: SupplierModerationStatus;
  statusLabel?: string;
  isBootstrapSupplier?: boolean;
  supplierDisplayName?: string | null;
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
  supplierRole?: string | null;
  supplierRoleLabel?: string | null;
  supplierFlags?: string[];
  supplierBrands?: string | null;
  supplierGeo?: string | null;
  supplierDelivery?: string[];
  supplierPayment?: string[];
  supplierMinOrder?: string | null;
  supplierDeliveryDays?: string | null;
  supplierSource?: string | null;
  supplierConsentAt?: string | null;
  supplierDocReq?: boolean;
  supplierDocProof?: boolean;
  supplierDocPrice?: boolean;
  applicationNote?: string | null;
  moderationReason?: string | null;
  revokeReason?: string | null;
};

export type SupplierCategoryDecisionWire = {
  category: string;
  categoryLabel: string;
  approved: boolean;
  adminNote?: string | null;
};

export type SupplierStatusWireResponse = {
  profile: SupplierProfileWire | null;
  categories: SupplierCategoryDecisionWire[];
  thresholds: unknown;
};

/** Партнёрский вид карточки — без реквизитов и имени организации. */
export type SupplierPartnerPublicCard = {
  name: string;
  description: string | null;
  logoUrl: string | null;
  city: string | null;
  address: string | null;
  hours: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  site: string | null;
};

export type SupplierRoleCode = "maker" | "official" | "regional" | "wholesale" | "service";

export type SupplierApplicationFormState = SupplierCardFormFields & {
  supplierRole: SupplierRoleCode | "";
  supplierFlags: string[];
  categories: string[];
  supplierBrands: string;
  supplierGeo: string;
  supplierDelivery: string[];
  supplierPayment: string[];
  supplierMinOrder: string;
  supplierSource: string;
  supplierDocReq: boolean;
  supplierDocProof: boolean;
  supplierDocPrice: boolean;
  supplierConsent: boolean;
};

export type FormProblem = { field: string; message: string };

/** Источник для «Взять из профиля партнёра» (один раз копируется в карточку). */
export type PartnerProfileSeed = {
  name?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  about?: string | null;
  website?: string | null;
};
