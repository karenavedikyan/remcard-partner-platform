/** M2 calcs — GET/POST/PATCH contract (remcard-navigator API.md @ 6244e40). */

export type RepairCalcSource = "calc" | "own" | "manual";
export type RepairCalcStatus = "draft" | "sent" | "accepted" | "changes";
export type RepairCalcLineKind = "m" | "w";

/** Источник цены в строке расчёта (П-М5). */
export type RepairCalcLinePriceSource = "own-rate" | "calculator";

export type RepairCalcLine = {
  k: RepairCalcLineKind;
  name: string;
  unit: string;
  base?: number;
  basePrice?: number;
  qty: number;
  price: number;
  n?: number;
  /** «ваша расценка», когда `own-rate`. */
  priceSource?: RepairCalcLinePriceSource;
};

export type RepairCalcManualLine = {
  k: RepairCalcLineKind;
  name: string;
  unit: string;
  qty: number;
  price: number;
};

export type RepairCalcOver = Record<string, { qty?: number; price?: number }>;

export type RepairProjectCalcSums = {
  total: number;
  work: number;
  material: number;
};

export type CalcInputFieldDto = {
  key: string;
  label: string;
  kind: "number" | "select" | "text";
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  default: string | number;
  options?: Array<{ value: string; label: string }>;
};

export type RepairProjectCalcDto = {
  id: string;
  stageL1Id: string;
  workId: string | null;
  calcId: string | null;
  title: string;
  source: RepairCalcSource;
  replaced: boolean;
  version: number;
  status: RepairCalcStatus;
  show: boolean;
  customerComment: string | null;
  inputs: Record<string, string | number>;
  inputFields?: CalcInputFieldDto[];
  over: RepairCalcOver;
  extra: RepairCalcManualLine[];
  lines: RepairCalcLine[];
  /** false — работы не из калькулятора, группа «Работы» поясняется отдельно */
  hasWorks?: boolean;
  sums: RepairProjectCalcSums;
  createdAt: string;
  updatedAt: string;
  versions?: RepairProjectCalcVersionSummary[];
};

export type RepairProjectCalcVersionSummary = {
  id: string;
  version: number;
  note: string;
  createdAt: string;
};

export type RepairProjectCalcsListResponse = {
  calcs: RepairProjectCalcDto[];
  routeTotal: number;
  offerRepair: number;
  offerStale: boolean;
};

export type RepairProjectCalcRefOption = {
  id: string;
  label: string;
  stageL1Id: string | null;
  workId: string | null;
  hasAutoLines: boolean;
  hasWorks?: boolean;
  defaultInputs: Record<string, string | number>;
  inputFields?: CalcInputFieldDto[];
};

export type RepairProjectCalcsReference = {
  objectType: string;
  roomType: string | null;
  stagesL1: Array<{ id: string; name: string; icon?: string }>;
  works: Array<{ id: string; name: string; stageL1Id: string; calc: string[] }>;
  calcs: Record<string, string>;
  calcOptions: RepairProjectCalcRefOption[];
};

export type PostRepairProjectCalcBody = {
  stageL1Id: string;
  source?: RepairCalcSource;
  calcId?: string;
  workId?: string;
  title?: string;
  inputs?: Record<string, string | number>;
  over?: RepairCalcOver;
  extra?: RepairCalcManualLine[];
  lines?: RepairCalcManualLine[];
  show?: boolean;
  replaced?: boolean;
};

export type PatchRepairProjectCalcBody = {
  title?: string;
  source?: RepairCalcSource;
  inputs?: Record<string, string | number>;
  over?: RepairCalcOver;
  extra?: RepairCalcManualLine[];
  lines?: RepairCalcManualLine[];
  show?: boolean;
  replaced?: boolean;
  customerComment?: string | null;
};