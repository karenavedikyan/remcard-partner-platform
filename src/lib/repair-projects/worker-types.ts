/** П-М6 — контракт remcard-navigator `worker/sheet.ts`, `worker/token.ts`. */

export type RepairProjectWorkerLink = {
  publicToken: string | null;
  /** API-путь бэкенда, не URL страницы кабинета */
  publicUrl: string | null;
  tokenRevokedAt: string | null;
  workerLinkSentAt: string | null;
  readyAt: string | null;
  comment: string | null;
};

/** POST `…/worker-link` и `…/worker-link/revoke` */
export type RepairProjectWorkerLinkResponse = {
  publicToken: string | null;
  publicUrl: string | null;
  tokenRevokedAt: string | null;
  workerLinkSentAt: string | null;
};

export type PublicWorkerSheetTask = {
  id: string;
  title: string;
  dueDate: string | null;
  done: boolean;
  skipped: boolean;
};

export type PublicWorkerSheetOpened = {
  customer: { title: string; phone: string | null } | null;
  amount: { assigned: number; by: string } | null;
};

export type PublicWorkerSheet = {
  /** `wait` — ссылка выдана до создания проекта; `work` — рабочий лист */
  state: "wait" | "work";
  worker: {
    name: string;
    roleLabel: string | null;
    title: string;
  };
  lead: { name: string };
  opened: PublicWorkerSheetOpened;
  project: {
    title: string;
    name: string;
    area: number;
    /** 0..100, единый % готовности проекта (бэкенд, parity по задачам) */
    progress: number;
    address: string | null;
  } | null;
  stage: {
    id: string;
    name: string | null;
    deadline: string | null;
  } | null;
  tasks: PublicWorkerSheetTask[];
  photos: { count: number };
  comment: string | null;
  sent: boolean;
  progress: {
    total: number;
    done: number;
    open: number;
    percent: number;
  };
};

export type PublicWorkerViewer = {
  displayName: string;
  canClaim: boolean;
  claimed: boolean;
};

/** GET /api/public/repair-projects/worker/:token */
export type PublicWorkerRepairProjectResponse = {
  sheet: PublicWorkerSheet;
  viewer: PublicWorkerViewer | null;
};

/** POST /api/pro/repair-projects/worker-link/claim */
export type PostWorkerLinkClaimBody = { token: string };

export type PostWorkerLinkClaimResponse = { ok: true; projectId: string };

export type PatchPublicWorkerTaskBody = { done: boolean };

export type PatchPublicWorkerTaskResponse = { ok: true; done: boolean };

export type PostPublicWorkerCommentBody = { text: string };

export type PostPublicWorkerCommentResponse = { ok: true; comment: string };

export type PostPublicWorkerPhotoResponse = {
  ok: true;
  photo: { id: string; url: string; createdAt: string };
};

export type PostPublicWorkerReadyBody = {
  comment?: string | null;
  cancel?: boolean;
};

export type PostPublicWorkerReadyResponse = { ok: true; sent: boolean };

export type TasksBoardMemberHint = {
  memberId: string;
  name: string;
  access: import("@/lib/repair-projects/team-types").TeamMemberAccess;
  workerLink: RepairProjectWorkerLink | null;
};