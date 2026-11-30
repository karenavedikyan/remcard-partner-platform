import type { SupplierCategoryId } from "./types";

export const BATCH_LIMIT = 200;

export const SUPPLIER_CATEGORY_LABELS: Record<SupplierCategoryId, string> = {
  doors: "Двери",
  hardware: "Фурнитура",
  trim: "Погонаж",
  services: "Услуги",
};

export const SUPPLIER_CATEGORY_CHIPS: { id: SupplierCategoryId | ""; label: string }[] = [
  { id: "", label: "Все" },
  { id: "doors", label: SUPPLIER_CATEGORY_LABELS.doors },
  { id: "hardware", label: SUPPLIER_CATEGORY_LABELS.hardware },
  { id: "trim", label: SUPPLIER_CATEGORY_LABELS.trim },
];

export const SECTION_TO_CATEGORY: Record<string, SupplierCategoryId> = {
  "Межкомнатные двери": "doors",
  "Входные двери": "doors",
  Фурнитура: "hardware",
  "Погонаж и плинтус": "trim",
};

export const SUPPLIER_SECTION_ORDER = [
  "Межкомнатные двери",
  "Входные двери",
  "Фурнитура",
  "Погонаж и плинтус",
];

export const DEFAULT_MARKUP_PCT = 35;

/** Feature flag: вкладка «Поставщики» в каталоге (default off). */
export function partnerSuppliersCatalogFeatureEnabled(): boolean {
  return process.env.PARTNER_SUPPLIERS_CATALOG_ENABLED === "1";
}

export function partnerSuppliersUseFixtures(): boolean {
  if (process.env.NEXT_PUBLIC_PARTNER_SUPPLIERS_FIXTURE === "0") return false;
  if (process.env.NODE_ENV === "test") return true;
  if (process.env.NODE_ENV === "development") return true;
  return false;
}