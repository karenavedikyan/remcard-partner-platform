import { partnerTrimUseFixtures } from "@/lib/partner-catalog-trim/constants";

export const PARTNER_CATALOG_UPLOAD_1C_PATH =
  "/api/pro/organization/partner-products/upload-1c";

/** Те же фикстуры, что и для вкладки «Погонаж». */
export function partnerCatalogUploadUseFixtures(): boolean {
  return partnerTrimUseFixtures();
}

export const UPLOAD_1C_ARCHIVE_MAX_BYTES = 2 * 1024 * 1024;
export const UPLOAD_1C_FILE_MAX_BYTES = 30 * 1024 * 1024;