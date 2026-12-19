/** M2 offer API (`docs/repair-projects/API.md`). */

export type RepairOfferStatus = "draft" | "sent" | "approved" | "changes";

export type RepairOfferEventLogEntry = {
  text: string;
  at: string;
};

export type RepairProjectOfferDto = {
  id: string;
  number: string;
  version: number;
  documentDate: string;
  validDays: number;
  comment: string | null;
  showStageSums: boolean;
  showLogo: boolean;
  status: RepairOfferStatus;
  sentTotal: number | null;
  recipientName: string | null;
  responsibleKey: string | null;
  contactIds: string[];
  publicToken: string | null;
  tokenRevokedAt: string | null;
  approvedAt: string | null;
  changesText: string | null;
  touched: boolean;
  offerRepair: number;
  offerStale: boolean;
  updatedAt: string;
  amountWarning: boolean;
  eventLog: RepairOfferEventLogEntry[];
};

export type OfferSheetEstimate = {
  total: number;
  min: number;
  max: number;
  works: number;
  materials: number;
  furniture: number;
  appliance: number;
  turnkey: number;
  reservePercent: number;
  dmin: number;
  dmax: number;
  segment: string;
  breakdown: Array<{
    id: string;
    title: string;
    total: number;
    work: number;
    material: number;
    days: number;
  }>;
  input: Record<string, unknown> & {
    custom?: Array<{ label: string; sum: number; on?: boolean }>;
    area?: number;
    furniture?: string;
    appliance?: string;
    style?: string;
    options?: string[];
  };
  exclusions: string[];
};

export type OfferSheetPlan = {
  own: Record<string, number>;
  items: Record<string, Array<{ id: string; label: string; sum: number }>>;
  conds: Record<string, { on?: boolean; value?: number }>;
  condsOwn: Array<{
    id: string;
    label: string;
    unit: "rub" | "pct";
    value: number;
    off?: boolean;
    own?: boolean;
  }>;
  exclOff: string[];
  exclOwn: string[];
};

export type RepairOfferLogoSource = "offer" | "profile" | null;

export type RepairProjectOfferSheet = {
  number: string;
  version: number;
  documentDate: string;
  validDays: number;
  comment: string | null;
  showStageSums: boolean;
  showLogo?: boolean;
  status: RepairOfferStatus;
  recipientName: string | null;
  responsible: string;
  executorName: string;
  logoSource: RepairOfferLogoSource;
  /** На листе: есть логотип партнёра в профиле (для подписи «Вернуть из профиля»). */
  hasProfileLogo: boolean;
  contacts: Array<{ id: string; kind: string; value: string; base?: string }>;
  logoUrl: string | null;
  execLegal: string | null;
  inn: string | null;
  estimate: OfferSheetEstimate;
  plan: OfferSheetPlan;
  estimateTotal: number;
  offerRepair: number;
  offerStale: boolean;
  sentTotal: number | null;
  planTouched: boolean;
  exclusions: string[];
  reservePercent: number;
  offerFine: string[];
  offerTermsSections: Array<{ title: string; body: string }>;
  offerTermsFooter: string;
  approvedAt: string | null;
  changesText: string | null;
  publicToken: string | null;
  tokenRevokedAt: string | null;
};

export type RepairProjectOfferResponse = {
  offer: RepairProjectOfferDto;
  sheet: RepairProjectOfferSheet;
  /** Черновик мастера не завершён — показать rt-offer-draft-note. */
  wizardDraft?: boolean;
};

export type PatchRepairProjectOfferBody = {
  validDays?: number;
  comment?: string;
  showStageSums?: boolean;
  recipientName?: string | null;
  responsibleKey?: string | null;
  contactIds?: string[];
  documentDate?: string;
};

export type RepairProjectOfferProfile = {
  execLegal: string;
  inn: string | null;
  logoUrl: string | null;
  contacts: Array<{ id: string; kind: string; value: string; base?: string }>;
  staff: Array<{ id: string; name: string }>;
  defaultResponsibleKey: string | null;
  offerAckVersion: string | null;
  offerAckAt: string | null;
  offerAckText: string;
  offerTermsVersion: string;
  nextOfferSeq: number;
  updatedAt: string;
};

export type PatchRepairProjectOfferProfileBody = {
  execLegal?: string;
  inn?: string;
  defaultResponsibleKey?: string | null;
  offerAck?: true;
};

export type PostRepairProjectOfferSendBody = {
  via?: string;
};

export type PostRepairProjectOfferSendResponse = {
  offer: unknown;
  publicUrl: string;
  sentTotal: number;
  offerRepair: number;
};