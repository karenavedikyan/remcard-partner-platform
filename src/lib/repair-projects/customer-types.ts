/**
 * П-М3.2 — сдача этапа, доп. работы, ссылка заказчика, публичная страница.
 * Контракт: docs/tz/p-m3-2-backend.md, docs/repair-projects/API.md (при появлении на бэкенде).
 */

export type RepairStageExtraStatus = "sent" | "accepted" | "rejected" | "revoked";

export type RepairStageExtraWork = {
  id: string;
  title: string;
  sum: number;
  status: RepairStageExtraStatus;
  createdAt: string;
};

export type RepairProjectCustomerLink = {
  publicToken: string | null;
  tokenRevokedAt: string | null;
};

export type PostRepairProjectCustomerLinkResponse = {
  customerLink: RepairProjectCustomerLink;
  publicUrl?: string;
};

export type PostRepairProjectStageSubmitBody = {
  comment?: string | null;
};

export type PostRepairProjectStageExtraBody = {
  title: string;
  sum: number;
};

export type PatchRepairProjectStageExtraBody = {
  title?: string;
  sum?: number;
};

/** GET /api/public/repair-projects/:token */
export type PublicRepairProjectLinkState = "active" | "revoked";

export type PublicRepairProjectStageStatus = "todo" | "active" | "review" | "done";

export type PublicRepairProjectPhoto = {
  id: string;
  url: string;
  title: string | null;
  category: string;
};

export type PublicRepairProjectExpense = {
  id: string;
  title: string;
  sum: number;
  kind: "m" | "w";
  date: string;
};

export type PublicRepairProjectExtra = {
  id: string;
  title: string;
  sum: number;
  status: RepairStageExtraStatus;
  stageId: string;
  stageName: string;
};

export type PublicRepairProjectStage = {
  id: string;
  name: string;
  status: PublicRepairProjectStageStatus;
  /** Этап ждёт приёмки заказчиком */
  awaitingAcceptance?: boolean;
  submitComment?: string | null;
  customerRemarks?: string | null;
  photos?: PublicRepairProjectPhoto[];
  expenses?: PublicRepairProjectExpense[];
};

export type PublicRepairProjectPayload = {
  name: string;
  address: string | null;
  partnerName: string;
  partnerLogoUrl: string | null;
  stages: PublicRepairProjectStage[];
  pendingExtras: PublicRepairProjectExtra[];
};

export type PublicRepairProjectResponse = {
  linkState: PublicRepairProjectLinkState;
  project: PublicRepairProjectPayload | null;
};

export type PostPublicStageReturnBody = {
  remarks: string;
};