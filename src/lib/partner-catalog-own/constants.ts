import { partnerTrimUseFixtures } from "@/lib/partner-catalog-trim/constants";

export const PARTNER_OWN_CATALOG_PATH = "/api/pro/organization/partner-products/own-catalog";

export const PARTNER_OWN_CATALOG_TEMPLATE_PATH =
  "/api/pro/organization/partner-products/own-catalog/template";

export const PARTNER_OWN_CATALOG_UPLOAD_PATH =
  "/api/pro/organization/partner-products/own-catalog/upload";

export const PARTNER_OWN_CATALOG_KINDS = [
  "Дверь межкомнатная",
  "Дверь входная",
  "Коробка",
  "Наличник",
  "Добор 100",
  "Добор 150",
  "Добор 200",
  "Стыковочная планка",
  "Фурнитура",
  "Другой товар",
] as const;

export type PartnerOwnCatalogKind = (typeof PARTNER_OWN_CATALOG_KINDS)[number];

const KIND_LABEL_OVERRIDES: Partial<Record<PartnerOwnCatalogKind, string>> = {
  "Добор 100": "Добор 100 мм",
  "Добор 150": "Добор 150 мм",
  "Добор 200": "Добор 200 мм",
};

export function partnerOwnCatalogKindLabel(kind: string): string {
  const key = kind as PartnerOwnCatalogKind;
  return KIND_LABEL_OVERRIDES[key] ?? kind;
}

export function partnerOwnCatalogUseFixtures(): boolean {
  return partnerTrimUseFixtures();
}