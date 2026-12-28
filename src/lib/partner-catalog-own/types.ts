import type { PartnerOwnCatalogKind } from "./constants";

export type PartnerOwnCatalogSource = "manual" | "1c";

export type PartnerOwnCatalogManualPayload = {
  kind: PartnerOwnCatalogKind;
  name: string;
  price: number;
  color: string;
  coating: string;
};

export type PartnerOwnCatalogManualResponse = {
  ok: boolean;
  created?: { id: string };
};

export type PartnerOwnCatalogUploadMode = "check" | "apply";

export type PartnerOwnCatalogUploadRow = {
  row: number;
  kind: string;
  name: string;
  price: number | null;
  color: string;
  coating: string;
  ok: boolean;
  message: string;
};

export type PartnerOwnCatalogUploadCheckResponse = {
  rows: PartnerOwnCatalogUploadRow[];
};

export type PartnerOwnCatalogUploadApplyResponse = {
  report: {
    added: number;
    updated: number;
    skipped: number;
    rows: PartnerOwnCatalogUploadRow[];
  };
};

export type PartnerOwnCatalogUploadResponse =
  | PartnerOwnCatalogUploadCheckResponse
  | PartnerOwnCatalogUploadApplyResponse;