/** П-М6 — мастер по ссылке (публичная страница и ссылки ведущего). */

export type RepairProjectWorkerLink = {
  publicToken: string | null;
  publicUrl: string | null;
  tokenRevokedAt: string | null;
  linkIssuedAt?: string | null;
};

export type RepairProjectWorkerLinkResponse = {
  memberId: string;
  workerLink: RepairProjectWorkerLink;
};

export type PublicWorkerSheetPhase = "work" | "sent";

export type PublicWorkerTask = {
  id: string;
  title: string;
  dueLabel: string;
  done: boolean;
};

export type PublicWorkerPhoto = {
  id: string;
  caption: string;
  dateLabel: string;
  url: string | null;
};

export type PublicWorkerSheet = {
  phase: PublicWorkerSheetPhase;
  leadName: string;
  intro: string;
  worker: {
    displayName: string;
    roleLabel: string | null;
  };
  projectTitle: string;
  projectSubtitle: string;
  stageName: string;
  stageDueLabel: string;
  progress: {
    done: number;
    total: number;
    percent: number;
    photoCount: number;
  };
  tasks: PublicWorkerTask[];
  photos: PublicWorkerPhoto[];
  comment: string;
  sentComment: string | null;
};

/** GET /api/public/repair-projects/worker/:token */
export type PublicWorkerRepairProjectResponse = {
  sheet: PublicWorkerSheet;
};

export type PatchPublicWorkerTaskBody = {
  done: boolean;
};

export type PostPublicWorkerCommentBody = {
  text: string;
};

export type PostPublicWorkerReadyBody = {
  comment?: string | null;
};

export type TasksBoardMemberHint = {
  memberId: string;
  name: string;
  access: import("@/lib/repair-projects/team-types").TeamMemberAccess;
  workerLink: RepairProjectWorkerLink | null;
  workerReadyAt: string | null;
};