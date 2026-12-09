/** П-М5 «Мои расценки» — клиентский контракт (docs/tz/p-m5-backend.md). */

export type RepairRatesIntegrationProgram = "1c" | "moysklad" | "other";

export type RepairProjectRateDto = {
  id: string;
  name: string;
  unit: string;
  price: number;
  workId: string | null;
  workName: string | null;
};

export type RepairProjectRatesWorkRef = {
  id: string;
  name: string;
};

export type RepairProjectRatesIntegrationDto = {
  program: RepairRatesIntegrationProgram;
  programLabel: string;
  version: string | null;
  contact: string;
  note: string | null;
  syncRates: boolean;
  syncGoods: boolean;
  createdAt: string;
};

export type RepairProjectRatesResponse = {
  rates: RepairProjectRateDto[];
  freshIds?: string[];
  works: RepairProjectRatesWorkRef[];
  integration: RepairProjectRatesIntegrationDto | null;
};

export type PostRepairProjectRateBody = {
  name: string;
  unit: string;
  price: number;
  workId?: string | null;
  workName?: string | null;
};

export type PatchRepairProjectRateBody = {
  name?: string;
  unit?: string;
  price?: number;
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
  existingId?: string;
};

export type PostRepairProjectRatesImportBody = {
  rows: Array<{
    name: string;
    unit: string;
    price: number;
    workId?: string | null;
    workName?: string | null;
    existingId?: string;
  }>;
};

export type PostRepairProjectRatesIntegrationBody = {
  program: RepairRatesIntegrationProgram;
  programLabel: string;
  version?: string | null;
  contact: string;
  note?: string | null;
  syncRates: boolean;
  syncGoods: boolean;
};