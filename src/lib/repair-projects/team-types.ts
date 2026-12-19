/** M4.1 — команда, поручения, доска задач (контракт navigator ea3e7546). */

import type {
  RepairProjectWorkerLink,
  TasksBoardMemberHint,
} from "@/lib/repair-projects/worker-types";

export type TeamMemberAccess = "in_remcard" | "invited" | "by_link" | "leads";
export type TeamMemberRole = "lead" | "executor" | "observer";
export type TeamMemberStatus = "active" | "invited" | "removed";

export type RepairProjectMemberSees = {
  customer: boolean;
  amount: boolean;
};

export type RepairProjectTeamMemberRow = {
  id: string;
  userId: string | null;
  role: TeamMemberRole;
  status: TeamMemberStatus;
  name: string;
  roleLabel: string | null;
  scopeLabel: string;
  scopeStageL1Ids: string[];
  access: TeamMemberAccess;
  accessLabel: string;
  /** Ключ человека в разделе «Команда» (/projects/people/<key>). */
  personKey: string;
  /** Сотрудник организации ведущего (не внешний мастер). */
  isStaff?: boolean;
  employeePublicId?: string | null;
  workerLink?: RepairProjectWorkerLink | null;
  sees?: RepairProjectMemberSees | null;
};

export type RepairProjectTeamBlock = {
  lead: RepairProjectTeamMemberRow | null;
  executors: RepairProjectTeamMemberRow[];
  customer: { title: string | null; know: string } | null;
  members: RepairProjectTeamMemberRow[];
};

export type PostRepairProjectMemberBody =
  | {
      partnerPublicId: string;
      role?: "EXECUTOR" | "OBSERVER";
      roleLabel?: string;
      scopeStageL1Ids?: string[];
    }
  | {
      linkMaster: { displayName: string; roleLabel?: string };
      role?: "EXECUTOR" | "OBSERVER";
      roleLabel?: string;
      scopeStageL1Ids?: string[];
    };

export type PostRepairProjectAssignBody = {
  stageId: string;
  wholeStage?: boolean;
  stepId?: string | null;
  taskIds?: string[];
  memberId?: string;
  partnerPublicId?: string;
  employeePublicId?: string;
  linkMaster?: { displayName: string; roleLabel?: string };
  dueDate?: string;
  /** Сумма в фонд оплаты, ₽ (опционально) — POST assign, M4.2 */
  fundSum?: number;
  sees?: RepairProjectMemberSees;
};

export type PatchRepairProjectMemberSeesBody = {
  sees: Partial<RepairProjectMemberSees>;
};

export type TasksBoardScope = "mine" | "given";
export type TasksDueFilter = "" | "over" | "week" | "none";

export type RepairProjectTaskBoardRow = {
  taskId: string;
  title: string;
  projectId: string;
  projectName: string;
  stageId: string;
  stageName: string;
  stageL1Id?: string;
  stepLabel: string | null;
  due: string | null;
  overdue: boolean;
  who: string | null;
  whoMemberId: string | null;
  done: boolean;
  skipped: boolean;
};

export type RepairProjectTaskBoardGroup = {
  projectId: string;
  projectName: string;
  executorId?: string;
  executorName?: string;
  tasks: RepairProjectTaskBoardRow[];
  openCount: number;
};

export type RepairProjectTasksBoardResponse = {
  scope: TasksBoardScope;
  summary: { open: number };
  myTasksCount: number;
  groups: RepairProjectTaskBoardGroup[];
  /** Для «Напомнить» по исполнителям (доступ и ссылка мастера). */
  memberHints?: TasksBoardMemberHint[];
};