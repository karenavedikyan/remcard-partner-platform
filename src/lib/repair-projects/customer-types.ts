/**
 * П-М3.2 — контракт remcard-navigator (progress link, public sheet, customer actions).
 */

export type RepairStageExtraStatus = "sent" | "accepted" | "declined";

export type RepairStageExtraWork = {
  id: string;
  title: string;
  sum: number;
  status: RepairStageExtraStatus;
  sentAt: string;
  respondedAt: string | null;
};

export type RepairProjectProgressLink = {
  publicToken: string | null;
  publicUrl: string | null;
  tokenRevokedAt: string | null;
  publicLinkSentAt: string | null;
};

export type RepairProjectProgressLinkResponse = RepairProjectProgressLink;

export type RepairProjectSimpleOk = { ok: true };

export type RepairProjectExtraMutationResponse = { extra: RepairStageExtraWork };

export type RepairProjectExtraDeleteResponse = { deleted: true };

export type PostRepairProjectStageSubmitBody = {
  comment?: string | null;
  /** Подтверждение сдачи при незакрытых задачах (диалог «Сдать этап»). */
  confirmOpenTasks?: boolean;
};

export type PostRepairProjectStageExtraBody = {
  title: string;
  sum: number;
};

export type PatchRepairProjectStageExtraBody = {
  title?: string;
  sum?: number;
};

export type PublicRepairProjectStageStatus = "todo" | "active" | "review" | "done";

export type PublicRepairProjectReviewTarget = "customer" | "lead" | null;

export type PublicRepairProjectPhoto = {
  id: string;
  url: string;
  title: string | null;
  category: string;
  createdAt: string;
};

export type PublicRepairProjectExpense = {
  id: string;
  title: string;
  sum: number;
  kind: string;
  date: string | null;
  createdAt: string;
};

export type PublicRepairProjectSheetExtra = {
  id: string;
  title: string;
  sum: number;
  status: RepairStageExtraStatus;
  sentAt: string;
  respondedAt: string | null;
};

export type PublicRepairProjectSheetStagePlan = {
  base: number;
  extrasAccepted: number;
  total: number;
};

export type PublicRepairProjectStageReviewBrief = {
  submittedAt: string;
  tasksDone: number;
  tasksTotal: number;
};

export type PublicRepairProjectSheetStage = {
  id: string;
  name: string;
  status: PublicRepairProjectStageStatus;
  reviewTarget: PublicRepairProjectReviewTarget;
  plan: PublicRepairProjectSheetStagePlan;
  extras: PublicRepairProjectSheetExtra[];
  photos: PublicRepairProjectPhoto[];
  expenses: PublicRepairProjectExpense[];
  /** Текст «сдал этап…» на /p (если есть с бэкенда). */
  reviewBrief?: PublicRepairProjectStageReviewBrief | null;
};

export type PublicRepairProjectCustomerKpi = {
  tasksDone: number;
  tasksTotal: number;
  /** ISO date или готовая подпись «до ДД.ММ.ГГГГ». */
  finishUntil: string | null;
};

export type PublicRepairProjectSheet = {
  project: {
    name: string;
    city: string;
    /** Произвольный населённый пункт, если city — other/__custom__ */
    localityName?: string | null;
    /** Имя ведущего (be9); альтернатива корневому `lead` */
    leadName?: string | null;
    state: string;
    progress: number;
  };
  lead?: { name: string } | null;
  stages: PublicRepairProjectSheetStage[];
  customerKpi?: PublicRepairProjectCustomerKpi | null;
  totals: {
    planBase: number;
    extrasAccepted: number;
    grandTotal: number;
  };
};

/** GET /api/public/repair-projects/:token */
export type PublicRepairProjectResponse = {
  sheet: PublicRepairProjectSheet;
};

export type PostPublicStageReturnBody = {
  comment: string;
};

export type PostPublicStageAcceptResponse = {
  done: boolean;
  projectDone: boolean;
};

export type PostPublicStageReturnResponse = RepairProjectSimpleOk;

export type PostPublicExtraAnswerBody = {
  decision: "accept" | "decline";
};

export type PostPublicExtraAnswerResponse = {
  ok: true;
  status: RepairStageExtraStatus;
};