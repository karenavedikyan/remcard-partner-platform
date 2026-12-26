import type {
  PartnerCatalog1cUploadMode,
  PartnerCatalog1cUploadResponse,
} from "./types";

export const E2E_UPLOAD_REPORT = {
  positions: 4800,
  folders: 1200,
  interiorDoors: 1000,
  doorsWithKit: 990,
  missingLinks: 24,
} as const;

export function fixturePartnerCatalog1cUpload(
  mode: PartnerCatalog1cUploadMode,
): PartnerCatalog1cUploadResponse {
  void mode;
  return {
    ok: true,
    report: { ...E2E_UPLOAD_REPORT },
  };
}