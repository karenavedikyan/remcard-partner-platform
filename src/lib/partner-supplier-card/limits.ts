/** Лимиты карточки поставщика — как на бэкенде supplierCardFields.ts */

export const SUPPLIER_VAT_CODES = ["with", "without"] as const;
export type SupplierVatCode = (typeof SUPPLIER_VAT_CODES)[number];

export const SUPPLIER_CARD_LIMITS = {
  supplierDisplayName: 120,
  supplierAbout: 300,
  supplierCity: 120,
  supplierAddress: 200,
  supplierHours: 120,
  supplierContactName: 120,
  supplierPhone: 40,
  supplierEmail: 120,
  supplierSite: 120,
  supplierLegalName: 160,
  supplierInn: 12,
  supplierLogoUrl: 2000,
} as const;

export const SUPPLIER_CARD_BODY_KEYS = [
  "supplierDisplayName",
  "supplierAbout",
  "supplierLogoUrl",
  "supplierCity",
  "supplierAddress",
  "supplierHours",
  "supplierContactName",
  "supplierPhone",
  "supplierEmail",
  "supplierSite",
  "supplierLegalName",
  "supplierInn",
  "supplierVat",
] as const;

export type SupplierCardBodyKey = (typeof SUPPLIER_CARD_BODY_KEYS)[number];
