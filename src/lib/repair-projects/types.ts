export type RepairProjectState = "draft" | "waiting" | "active" | "done";
export type RepairProjectScope = "whole" | "part";
export type RepairProjectViewerRole = "lead" | "executor" | "observer";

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
};

export type RepairProjectListResponse = {
  projects: RepairProjectCard[];
  counts: { all: number; action: number; active: number; done: number };
  purchasesTodoCount?: number;
  myTasksTodoCount?: number;
};

export type RepairProjectListFilter = "all" | "action" | "active" | "done";
