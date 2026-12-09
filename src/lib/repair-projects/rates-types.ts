/** П-М5 — контракт remcard-navigator docs/repair-projects/API.md (M5). */

export type RepairRatesIntegrationProgram = "1c" | "moysklad" | "other";

export type RepairRatesScopeKind = "user" | "organization";

export type RepairProjectRatesWorkRef = {
  id: string;
  name: string;
};

export type RepairProjectRateDto = {
  id: string;
  name: string;
  unit: string;
  price: number;
  workId: string | null;
  workName: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type RepairProjectRatesIntegrationDto = {
  id: string;
  program: RepairRatesIntegrationProgram;
  programLabel: string;
  contact: string;
  createdAt: string;
  updatedAt: string;
};

export type RepairProjectRatesResponse = {
  scope: RepairRatesScopeKind;
  rates: RepairProjectRateDto[];
  count: number;
  max: number;
  integrationRequest: RepairProjectRatesIntegrationDto | null;
};

export type PostRepairProjectRateBody = {
  name: string;
  unit: string;
  price: number;
  workId?: string | null;
  workName?: string | null;
};

export type PatchRepairProjectRateBody = {
  price: number;
};

export type RateImportPreviewStatus = "new" | "upd" | "same" | "err";

export type RateImportPreviewRow = {
  name: string;
  unit: string;
  price: number;
  workId: string | null;
  workName: string | null;
  status: RateImportPreviewStatus;
  message: string;
  existingId: string | null;
};

export type RateImportSummary = {
  new: number;
  upd: number;
  same: number;
  err: number;
  apply: number;
  total: number;
};

export type RepairProjectRatesImportPreviewResponse = {
  fileName: string;
  rows: RateImportPreviewRow[];
  summary: RateImportSummary;
};

export type RepairProjectRatesImportCommitResponse = RepairProjectRatesImportPreviewResponse & {
  applied: { added: number; updated: number };
  rates: RepairProjectRateDto[];
};

export type PostRepairProjectRatesIntegrationBody = {
  program: RepairRatesIntegrationProgram;
  contact: string;
};