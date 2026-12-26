import { partnerTrimUseFixtures } from "@/lib/partner-catalog-trim/constants";

export const PARTNER_CATALOG_UPLOAD_1C_PATH =
  "/api/pro/organization/partner-products/upload-1c";

/** Те же фикстуры, что и для вкладки «Погонаж». */
export function partnerCatalogUploadUseFixtures(): boolean {
  return partnerTrimUseFixtures();
}