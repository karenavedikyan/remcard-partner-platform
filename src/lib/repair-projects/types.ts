export type RepairProjectState = "draft" | "waiting" | "active" | "done";
export type RepairProjectScope = "whole" | "part";
export type RepairProjectViewerRole = "lead" | "executor" | "observer";

export type RepairProjectCardOwnStages = {
  me: number;
  mix: number;
  team: number;
};

export type RepairProjectCard = {
  id: string;
  name: string;
  state: RepairProjectState;
  scope: RepairProjectScope;
  viewerRole: RepairProjectViewerRole;
  roleLabel: string;
  leadName: string | null;
  customerTitle: string | null;
  currentStage: { id: string; name: string; index: number; total: number } | null;
  progress: number;
  total: number | null;
  totalKind: "calcs" | "estimate" | null;
  estimateRange: { min: number; max: number } | null;
  finishDate: string | null;
  finishLabel: string | null;
  doneAt: string | null;
  myMoves: number;
  plan: number;
  spent: number;
  archivedAt?: string | null;
  deletedAt?: string | null;
  purgeAt?: string | null;
  daysLeft?: number | null;
  canManage?: boolean;
  downloadForWorkers?: boolean;
  pendingTransfer?: import("@/lib/repair-projects/transfer-types").RepairProjectPendingTransfer | null;
  ownStages?: RepairProjectCardOwnStages | null;
  canSeeMoney: boolean;
  canViewQuotes: boolean;
};

export type RepairProjectDraftListItem = {
  id: string;
  title: string;
  offerId: string | null;
  wizard: { step: number };
  updatedAt: string;
  offerNumber?: string | null;
  offerStatus?: string | null;
  workerLinks?: number;
};

export type RepairProjectListViewerMode = "lead" | "staff";

export type RepairProjectListResponse = {
  viewerMode?: RepairProjectListViewerMode;
  /** Для сотрудника: право «Создавать проекты»; у ведущего всегда true в ответе списка. */
  canCreateProjects?: boolean;
  projects: RepairProjectCard[];
  drafts?: RepairProjectDraftListItem[];
  counts: {
    all: number;
    action: number;
    active: number;
    done: number;
    archive: number;
    trash: number;
  };
  purchasesTodoCount?: number;
  myTasksTodoCount?: number;
};

export type RepairProjectListFilter =
  | "all"
  | "action"
  | "active"
  | "done"
  | "archive"
  | "trash";
