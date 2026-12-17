/** Контракт жизненного цикла проекта (M8), /api/pro/repair-projects. */

export type RepairProjectListScope = "active" | "archive" | "trash";

export type RepairProjectBulkAction =
  | "archive"
  | "unarchive"
  | "trash"
  | "restore"
  | "purge";

export type RepairProjectBulkSkipReason = "not_lead" | "wrong_state" | "not_found";

export type RepairProjectBulkResponse = {
  done: string[];
  skipped: Array<{ id: string; reason: RepairProjectBulkSkipReason }>;
};

/** Ответ lifecycleMutationResponse на archive / unarchive / trash / restore / purge / cancel transfer. */
export type RepairProjectLifecycleOkResponse = { ok: true };

export type RepairProjectExportVersion = "customer" | "full";
export type RepairProjectExportFormat = "pdf" | "zip";

export type PostRepairProjectExportBody = {
  version: RepairProjectExportVersion;
  format: RepairProjectExportFormat;
};

export type PatchRepairProjectRightsBody = {
  downloadForWorkers?: boolean;
  leadSeesTeamWork?: boolean;
  leadEditsTeamWork?: boolean;
};

/** Ответ PATCH …/rights (M8). */
export type RepairProjectRightsPatchResponse = {
  ok: true;
  downloadForWorkers: boolean;
  leadSeesTeamWork: boolean;
  leadEditsTeamWork: boolean;
};

export type RepairProjectEventDto = {
  id: string;
  at: string;
  actorName: string;
  kind: string;
  meta: Record<string, unknown> | null;
};

export type RepairProjectLifecycleFields = {
  archivedAt: string | null;
  deletedAt: string | null;
  purgeAt: string | null;
  downloadForWorkers: boolean;
};

export const REPAIR_PROJECT_NOT_LEAD_CODE = "not_lead";

/** Публичные ссылки при архивации / удалении (бэкенд). */
export const REPAIR_PROJECT_UNAVAILABLE_CODE = "repair_project_unavailable";