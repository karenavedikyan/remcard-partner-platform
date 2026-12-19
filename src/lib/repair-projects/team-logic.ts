import { formatIsoDateRu, pluralRu } from "@/lib/repair-projects/format";
import type {
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectRouteTask,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { parseMoneyInput } from "@/lib/repair-projects/money-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import type {
  PostRepairProjectAssignBody,
  RepairProjectMemberSees,
  RepairProjectTaskBoardRow,
  RepairProjectTeamMemberRow,
  TasksBoardScope,
  TasksDueFilter,
} from "@/lib/repair-projects/team-types";
import type { StageTaskStepGroup } from "@/lib/repair-projects/stage-tasks-logic";

const ORG_WORDS = /^(ООО|ИП)$/;

export function memberInitials(name: string): string {
  const cleaned = name.replace(/[«»"]/g, "");
  return cleaned
    .split(/\s+/)
    .filter((x) => x && !ORG_WORDS.test(x))
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function accessPillTone(
  access: RepairProjectTeamMemberRow["access"],
): "" | "good" | "accent" {
  if (access === "in_remcard" || access === "leads") return "good";
  if (access === "invited") return "accent";
  return "";
}

export function whoAccessHint(member: RepairProjectTeamMemberRow): string {
  if (member.isStaff) return " · сотрудник";
  if (member.access === "by_link") return " · по ссылке";
  if (member.access === "invited") return " · приглашён";
  return "";
}

export type TeamExecutorRow = {
  key: string;
  name: string;
  roleLine: string;
  partLine: string;
  accessLabel: string;
  access: RepairProjectTeamMemberRow["access"];
  memberId: string | null;
  personKey: string | null;
  isViewer: boolean;
  canReassign: boolean;
  workerLink: RepairProjectTeamMemberRow["workerLink"];
};

export function teamExecutorRows(
  r: RepairProjectRoute,
  team: RepairProjectTeamMemberRow[],
  viewer: RepairProjectViewer,
): TeamExecutorRow[] {
  const lead = team.find((m) => m.role === "lead");
  const executors = team.filter((m) => m.role !== "lead" && m.status !== "removed");
  const viewerRow = viewer.memberId
    ? team.find((m) => m.id === viewer.memberId)
    : null;

  if (viewer.isLead) {
    const rows: TeamExecutorRow[] = [];
    const selfLabel = viewerRow?.name ? `${viewerRow.name} (вы)` : "Вы";
    rows.push({
      key: "lead-self",
      name: selfLabel,
      roleLine: viewerRow?.roleLabel || (r.scope === "whole" ? "Прораб" : "Исполнитель"),
      partLine: r.scope === "whole" ? "Весь проект" : (r.role?.replace(/^Моя часть:\s*/, "") ?? "Часть проекта"),
      accessLabel: "Ведёт проект",
      access: "leads",
      memberId: viewer.memberId,
      personKey: viewerRow?.personKey ?? null,
      isViewer: true,
      canReassign: false,
      workerLink: null,
    });
    for (const m of executors) {
      rows.push({
        key: m.id,
        name: m.name,
        roleLine: m.roleLabel ?? "Исполнитель",
        partLine: m.scopeLabel,
        accessLabel: m.accessLabel,
        access: m.access,
        memberId: m.id,
        personKey: m.personKey,
        isViewer: m.id === viewer.memberId,
        canReassign: true,
        workerLink: m.workerLink ?? null,
      });
    }
    return rows;
  }

  return [
    {
      key: lead?.id ?? "lead",
      name: lead?.name ?? "Ведущий",
      roleLine: lead?.roleLabel ?? "",
      partLine: "Ведёт проект, поручил вам часть",
      accessLabel: lead?.accessLabel ?? "В RemCard",
      access: lead?.access ?? "in_remcard",
      memberId: lead?.id ?? null,
      personKey: lead?.personKey ?? null,
      isViewer: false,
      canReassign: false,
      workerLink: null,
    },
    {
      key: viewerRow?.id ?? "self",
      name: viewerRow?.name ? `${viewerRow.name} (вы)` : "Вы",
      roleLine: viewerRow?.roleLabel ?? r.role?.replace(/^Моя часть:\s*/, "") ?? "",
      partLine: viewerRow?.scopeLabel ?? r.role?.replace(/^Моя часть:\s*/, "") ?? "",
      accessLabel: viewerRow?.accessLabel ?? "В RemCard",
      access: viewerRow?.access ?? "in_remcard",
      memberId: viewer.memberId,
      personKey: viewerRow?.personKey ?? null,
      isViewer: true,
      canReassign: false,
      workerLink: viewerRow?.workerLink ?? null,
    },
  ];
}

export function assignWorkOptions(
  groups: StageTaskStepGroup[],
): Array<{ id: string; label: string }> {
  const steps = groups.filter((g) => g.id !== "__own__" && (g.tasks.length || g.subs.length));
  return [
    ...steps.map((g, index) => ({
      id: g.id,
      label: `${index + 1}. ${g.title}`,
    })),
    { id: "*", label: "Весь этап" },
  ];
}

export function openTasksInAssignScope(
  stage: RepairProjectRouteStage,
  workKey: string,
): RepairProjectRouteTask[] {
  const open = stage.tasks.filter((t) => !t.done && !t.skipped);
  if (workKey === "*") return open;
  return open.filter(
    (t) => t.stepId === workKey || t.nestedSubStageId === workKey,
  );
}

export function responsibleSetForTasks(
  tasks: RepairProjectRouteTask[],
  memberName: (memberId: string | null) => string | null,
  viewerMemberId: string | null,
): string[] {
  const names = new Set<string>();
  for (const t of tasks) {
    const n = memberName(t.responsibleMemberId);
    if (n) names.add(n);
    else if (!t.responsibleMemberId && viewerMemberId) names.add("__self__");
  }
  return [...names];
}

export function buildAssignRequestBody(input: {
  stageRowId: string;
  workKey: string;
  checkedTaskIds: string[];
  allOpenInScope: string[];
  target:
    | { kind: "member"; memberId: string }
    | { kind: "partner"; partnerPublicId: string }
    | { kind: "employee"; employeePublicId: string }
    | { kind: "link"; displayName: string };
  dueDate: string;
  fundSum?: string;
  sees?: RepairProjectMemberSees | null;
}): PostRepairProjectAssignBody {
  const body: PostRepairProjectAssignBody = {
    stageId: input.stageRowId,
    dueDate: input.dueDate.trim() || undefined,
  };
  const fundRaw = input.fundSum?.trim() ?? "";
  if (fundRaw) {
    const fundSum = parseMoneyInput(fundRaw);
    if (fundSum > 0) body.fundSum = fundSum;
  }
  if (input.workKey === "*") {
    body.wholeStage = true;
  } else {
    body.stepId = input.workKey;
  }
  const allSelected =
    input.checkedTaskIds.length > 0 &&
    input.checkedTaskIds.length === input.allOpenInScope.length;
  if (!body.wholeStage && input.checkedTaskIds.length && !allSelected) {
    body.taskIds = input.checkedTaskIds;
  }
  if (input.target.kind === "member") body.memberId = input.target.memberId;
  else if (input.target.kind === "partner") body.partnerPublicId = input.target.partnerPublicId;
  else if (input.target.kind === "employee") body.employeePublicId = input.target.employeePublicId;
  else body.linkMaster = { displayName: input.target.displayName.trim() };
  if (input.sees) body.sees = input.sees;
  return body;
}

export function todayIsoLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dueMatchesFilter(
  filter: TasksDueFilter,
  task: Pick<RepairProjectTaskBoardRow, "due" | "done" | "overdue">,
  todayIso: string,
  weekEndIso: string,
): boolean {
  if (!filter) return true;
  if (task.done) return true;
  if (filter === "none") return !task.due;
  if (!task.due) return false;
  if (filter === "over") return task.overdue;
  return task.due >= todayIso && task.due <= weekEndIso;
}

export function sumLineForOpenTasks(
  tasks: RepairProjectTaskBoardRow[],
  todayIso: string,
): string {
  const open = tasks.filter((t) => !t.done);
  const over = open.filter((t) => t.overdue).length;
  const nearest = open
    .filter((t) => !t.overdue && t.due)
    .map((t) => t.due as string)
    .sort()[0];
  const base = `${open.length} ${pluralRu(open.length, "задача", "задачи", "задач")}`;
  const overPart = over
    ? ` · ${over} ${pluralRu(over, "просрочена", "просрочены", "просрочено")}`
    : "";
  const nearPart = nearest ? ` · ближайший срок ${formatIsoDateRu(nearest)}` : "";
  return `${base}${overPart}${nearPart}`;
}

export function flattenBoardGroups(
  groups: Array<{ tasks: RepairProjectTaskBoardRow[] }>,
): RepairProjectTaskBoardRow[] {
  return groups.flatMap((g) => g.tasks);
}

export function customerKindLabel(kind: string): string {
  if (kind === "org") return "Организация";
  if (kind === "group") return "Группа";
  return "Человек";
}

/** Технические id шагов навигатора (L2-0-1 и т.п.) — не показываем как подпись. */
export function isNavigatorTechnicalLabel(label: string | null | undefined): boolean {
  if (!label?.trim()) return false;
  return /^L\d+(-\d+)+$/.test(label.trim());
}

export function resolveStepDisplayLabel(
  stepLabel: string | null | undefined,
  titleById?: Record<string, string>,
): string | null {
  if (!stepLabel?.trim()) return null;
  const raw = stepLabel.trim();
  if (isNavigatorTechnicalLabel(raw)) {
    return titleById?.[raw] ?? null;
  }
  return raw;
}

export function taskBoardRowMetaParts(input: {
  scope: TasksBoardScope;
  groupMode: "route" | "who";
  showProjectName: boolean;
  projectName: string;
  stageName: string;
  stepLabel: string | null;
  who: string | null;
  stepTitleById?: Record<string, string>;
}): string[] {
  const parts: string[] = [];
  if (input.showProjectName) parts.push(input.projectName);
  parts.push(input.stageName);
  const step = resolveStepDisplayLabel(input.stepLabel, input.stepTitleById);
  if (step && step !== input.stageName) parts.push(step);
  if (input.scope === "given" && input.groupMode !== "who" && input.who) {
    parts.push(input.who);
  }
  return parts;
}

export function stepTitleMapForProject(
  stages: RepairProjectRouteStage[],
  navigator: RepairNavigatorRef,
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const st of stages) {
    for (const sub of st.subs ?? []) map[sub.id] = sub.title;
    const navStage = navigator.stages.find((s) => s.id === st.stageL1Id);
    for (const step of navStage?.steps ?? []) map[step.id] = step.title;
  }
  return map;
}

export function taskBoardDueSuffix(due: string | null): string | null {
  if (!due) return null;
  const when = formatIsoDateRu(due);
  return when ? `до ${when}` : null;
}