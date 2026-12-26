export type PartnerCatalog1cUploadReport = {
  positions: number;
  folders: number;
  interiorDoors: number;
  doorsWithKit: number;
  namedDoors: number;
  missingLinks: number;
};

export type PartnerCatalog1cUploadResponse = {
  ok: boolean;
  mode: PartnerCatalog1cUploadMode;
  report: PartnerCatalog1cUploadReport;
};

export type PartnerCatalog1cUploadMode = "check" | "apply";