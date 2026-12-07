import { formatIsoDateRu, moneyShort, pluralRu } from "@/lib/repair-projects/format";
import type {
  RepairProjectMember,
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectRouteTask,
  RepairProjectSubStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { activeTasks, formatDateShortRu } from "@/lib/repair-projects/project-route-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

export { activeTasks };

export type StageTaskSubGroup = {
  id: string;
  title: string;
  sortOrder: number;
  tasks: RepairProjectRouteTask[];
  subs: StageTaskSubGroup[];
  progress: number;
  done: boolean;
};

export type StageTaskStepGroup = {
  id: string;
  title: string;
  description?: string;
  duration?: number;
  sortOrder: number;
  isOwn: boolean;
  tasks: RepairProjectRouteTask[];
  subs: StageTaskSubGroup[];
  progress: number;
  done: boolean;
  planSum: number | null;
};

const OWN_STEP_ID = "__own__";

export function taskSum(tasks: RepairProjectRouteTask[]): number {
  let total = 0;
  let any = false;
  for (const t of tasks) {
    if (t.skipped || t.sum == null) continue;
    total += t.sum;
    any = true;
  }
  return any ? total : 0;
}

export function nodePlanSum(tasks: RepairProjectRouteTask[]): number | null {
  let total = 0;
  let any = false;
  for (const t of tasks) {
    if (t.skipped) continue;
    if (t.sum != null) {
      total += t.sum;
      any = true;
    }
  }
  return any ? total : null;
}

export function skippedTasksForNode(tasks: RepairProjectRouteTask[]): RepairProjectRouteTask[] {
  return tasks.filter((t) => t.skipped);
}

function flattenGroupTasks(group: StageTaskStepGroup): RepairProjectRouteTask[] {
  const out: RepairProjectRouteTask[] = [...group.tasks, ...flattenSubTasks(group.subs)];
  return out;
}

function flattenSubTasks(subs: StageTaskSubGroup[]): RepairProjectRouteTask[] {
  const out: RepairProjectRouteTask[] = [];
  for (const sub of subs) {
    out.push(...sub.tasks, ...flattenSubTasks(sub.subs));
  }
  return out;
}

export function skippedStepsList(groups: StageTaskStepGroup[]): string[] {
  const titles: string[] = [];
  for (const g of groups) {
    const all = flattenGroupTasks(g);
    if (!all.length) continue;
    if (all.every((t) => t.skipped)) titles.push(g.title);
  }
  return titles;
}

function progressForTasks(tasks: RepairProjectRouteTask[]): number {
  const live = tasks.filter((t) => !t.skipped);
  if (!live.length) return 0;
  const done = live.filter((t) => t.done).length;
  return Math.round((done / live.length) * 100);
}

function isNodeDone(tasks: RepairProjectRouteTask[], subs: StageTaskSubGroup[]): boolean {
  const live = tasks.filter((t) => !t.skipped);
  const subLive = subs.flatMap((s) => [
    ...s.tasks.filter((t) => !t.skipped),
    ...flattenSubTasks(s.subs).filter((t) => !t.skipped),
  ]);
  const all = [...live, ...subLive];
  if (!all.length) return false;
  return all.every((t) => t.done);
}

function buildSubTree(
  subs: RepairProjectSubStage[],
  parentStepId: string,
  parentSubId: string | null,
  stageTasks: RepairProjectRouteTask[],
): StageTaskSubGroup[] {
  return subs
    .filter(
      (s) =>
        s.parentStepL2Id === parentStepId &&
        (s.parentSubStageId ?? null) === parentSubId,
    )
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((sub) => {
      const tasks = stageTasks.filter((t) => t.nestedSubStageId === sub.id);
      const children = buildSubTree(subs, parentStepId, sub.id, stageTasks);
      return {
        id: sub.id,
        title: sub.title,
        sortOrder: sub.sortOrder,
        tasks,
        subs: children,
        progress: progressForTasks(tasks),
        done: isNodeDone(tasks, children),
      };
    });
}

function stepsForStage(navigator: RepairNavigatorRef, stageL1Id: string): StageTaskStepGroup[] {
  const navStage = navigator.stages.find((s) => s.id === stageL1Id);
  const template = navStage?.steps ?? [];
  return template.map((step, index) => ({
    id: step.id,
    title: step.title,
    description: step.description,
    duration: step.duration,
    sortOrder: index,
    isOwn: false,
    tasks: [],
    subs: [],
    progress: 0,
    done: false,
    planSum: null,
  }));
}

export function stepGroups(
  stage: RepairProjectRouteStage,
  navigator: RepairNavigatorRef,
  stageL1Id: string,
): StageTaskStepGroup[] {
  const subs = stage.subs ?? [];
  const tasks = stage.tasks;
  const templates = stepsForStage(navigator, stageL1Id);

  const groups: StageTaskStepGroup[] = templates.map((tpl) => {
    const stepTasks = tasks.filter((t) => t.stepId === tpl.id && !t.nestedSubStageId);
    const stepSubs = buildSubTree(subs, tpl.id, null, tasks);
    const flat = [...stepTasks, ...flattenSubTasks(stepSubs)];
    return {
      ...tpl,
      tasks: stepTasks,
      subs: stepSubs,
      progress: progressForTasks(flat),
      done: isNodeDone(stepTasks, stepSubs),
      planSum: nodePlanSum(flat),
    };
  });

  const assigned = new Set<string>();
  for (const g of groups) {
    for (const t of flattenGroupTasks(g)) assigned.add(t.id);
  }

  const orphan = tasks.filter((t) => !assigned.has(t.id));
  if (orphan.length) {
    groups.push({
      id: OWN_STEP_ID,
      title: "Свои задачи",
      sortOrder: groups.length,
      isOwn: true,
      tasks: orphan.filter((t) => !t.nestedSubStageId),
      subs: buildSubTree(
        subs,
        OWN_STEP_ID,
        null,
        orphan,
      ),
      progress: progressForTasks(orphan),
      done: isNodeDone(orphan, []),
      planSum: nodePlanSum(orphan),
    });
  }

  if (!groups.length) {
    const live = activeTasks(stage);
    groups.push({
      id: OWN_STEP_ID,
      title: "Задачи этапа",
      sortOrder: 0,
      isOwn: true,
      tasks: live,
      subs: [],
      progress: progressForTasks(live),
      done: isNodeDone(live, []),
      planSum: nodePlanSum(live),
    });
  }

  return groups;
}

function memberLabel(
  memberId: string | null,
  members: RepairProjectMember[],
  viewer: RepairProjectViewer,
): string | null {
  if (!memberId) return null;
  if (viewer.memberId && memberId === viewer.memberId) return "Я";
  const m = members.find((x) => x.id === memberId);
  return m?.displayName ?? null;
}

export function taskMetaLine(
  task: RepairProjectRouteTask,
  members: RepairProjectMember[],
  viewer: RepairProjectViewer,
): string {
  const parts: string[] = [];
  const who = memberLabel(task.responsibleMemberId, members, viewer);
  if (who) parts.push(who);
  if (task.dueDate) {
    const d = formatDateShortRu(task.dueDate);
    if (d) parts.push(`срок ${d}`);
  }
  if (task.sum != null) parts.push(moneyShort(task.sum));
  if (task.note?.trim()) parts.push(task.note.trim());
  return parts.join(" · ");
}

export function stepWhoLabel(
  tasks: RepairProjectRouteTask[],
  members: RepairProjectMember[],
  viewer: RepairProjectViewer,
  leadMemberId: string | null,
): string {
  const ids = [
    ...new Set(
      tasks
        .filter((t) => !t.skipped)
        .map((t) => t.responsibleMemberId)
        .filter((id): id is string => !!id),
    ),
  ];
  if (!ids.length && leadMemberId) {
    const lead = memberLabel(leadMemberId, members, viewer);
    return lead ?? "Не назначено";
  }
  const labels = ids
    .map((id) => memberLabel(id, members, viewer))
    .filter((x): x is string => !!x);
  const uniq = [...new Set(labels)];
  if (!uniq.length) return "Не назначено";
  return uniq.join(", ");
}

export function stagePathHint(stage: RepairProjectRouteStage): string {
  const tasks = activeTasks(stage);
  const n = tasks.length;
  const d = tasks.filter((t) => t.done).length;
  if (stage.status === "todo") return "Задачи откроются после старта этапа";
  if (stage.status === "review") return "Этап на приёмке у заказчика";
  if (stage.status === "done") {
    const fin = stage.finishDate ? formatDateShortRu(stage.finishDate) : null;
    return fin ? `Принят ${fin}` : "Этап принят";
  }
  if (!n) return "Задач пока нет";
  if (d === n) return "Все задачи выполнены — пора сдавать заказчику";
  return `${d} из ${n} ${pluralRu(n, "задачи", "задач", "задач")}`;
}

export function tasksHeadCopy(
  groups: StageTaskStepGroup[],
  stage: RepairProjectRouteStage,
): { lead: string; sumLabel: string | null } {
  const tasks = activeTasks(stage);
  const done = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  const plan = nodePlanSum(tasks);
  const skipped = skippedStepsList(groups);

  let lead: string;
  if (stage.status === "todo") {
    lead = "После старта этапа здесь появятся шаги и задачи";
  } else if (stage.status === "review") {
    lead = "Этап сдан заказчику — дождитесь приёмки";
  } else if (!total) {
    lead = "Добавьте задачи или выберите шаблон шагов";
  } else if (done === total) {
    lead = "Все задачи отмечены выполненными";
  } else {
    lead = `В работе: ${done} из ${total} ${pluralRu(total, "задачи", "задач", "задач")}`;
  }
  if (skipped.length) {
    lead += ` · пропущено шагов: ${skipped.length}`;
  }

  const sumLabel = plan != null && plan > 0 ? moneyShort(plan) : null;
  return { lead, sumLabel };
}

export function isReadOnlyStage(viewer: RepairProjectViewer): boolean {
  if (!viewer.memberId) return true;
  if (viewer.role === "observer") return true;
  return false;
}

export type PatchRepairProjectStageBody = {
  status?: RepairProjectRouteStage["status"];
  startDate?: string | null;
  finishDate?: string | null;
};

export type PostRepairProjectSubBody = {
  title: string;
  parentStepL2Id: string;
  parentSubStageId?: string | null;
  sortOrder?: number;
};

export type PatchRepairProjectSubBody = {
  title?: string;
  sortOrder?: number;
};

export type PostRepairProjectTaskBody = {
  title: string;
  stepId?: string | null;
  nestedSubStageId?: string | null;
  workId?: string | null;
  responsibleMemberId?: string | null;
  dueDate?: string | null;
  sum?: number | null;
  note?: string | null;
  isCustom?: boolean;
};

export type PatchRepairProjectTaskBody = {
  title?: string;
  done?: boolean;
  skipped?: boolean;
  responsibleMemberId?: string | null;
  dueDate?: string | null;
  sum?: number | null;
  note?: string | null;
  stepId?: string | null;
  nestedSubStageId?: string | null;
};

export type BulkRepairProjectTaskItem = PostRepairProjectTaskBody & { id?: string };

export type PostRepairProjectTasksBulkBody = {
  tasks: BulkRepairProjectTaskItem[];
};

export function buildPatchStageBody(
  patch: PatchRepairProjectStageBody,
): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (patch.status !== undefined) body.status = patch.status;
  if (patch.startDate !== undefined) body.startDate = patch.startDate;
  if (patch.finishDate !== undefined) body.finishDate = patch.finishDate;
  return body;
}

export function buildPostSubBody(body: PostRepairProjectSubBody): Record<string, unknown> {
  return {
    title: body.title,
    parentStepL2Id: body.parentStepL2Id,
    ...(body.parentSubStageId !== undefined ? { parentSubStageId: body.parentSubStageId } : {}),
    ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
  };
}

export function buildPatchSubBody(body: PatchRepairProjectSubBody): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (body.title !== undefined) out.title = body.title;
  if (body.sortOrder !== undefined) out.sortOrder = body.sortOrder;
  return out;
}

export function buildPostTaskBody(body: PostRepairProjectTaskBody): Record<string, unknown> {
  const out: Record<string, unknown> = { title: body.title };
  if (body.stepId !== undefined) out.stepId = body.stepId;
  if (body.nestedSubStageId !== undefined) out.nestedSubStageId = body.nestedSubStageId;
  if (body.workId !== undefined) out.workId = body.workId;
  if (body.responsibleMemberId !== undefined) out.responsibleMemberId = body.responsibleMemberId;
  if (body.dueDate !== undefined) out.dueDate = body.dueDate;
  if (body.sum !== undefined) out.sum = body.sum;
  if (body.note !== undefined) out.note = body.note;
  if (body.isCustom !== undefined) out.isCustom = body.isCustom;
  return out;
}

export function buildPatchTaskBody(body: PatchRepairProjectTaskBody): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (body.title !== undefined) out.title = body.title;
  if (body.done !== undefined) out.done = body.done;
  if (body.skipped !== undefined) out.skipped = body.skipped;
  if (body.responsibleMemberId !== undefined) out.responsibleMemberId = body.responsibleMemberId;
  if (body.dueDate !== undefined) out.dueDate = body.dueDate;
  if (body.sum !== undefined) out.sum = body.sum;
  if (body.note !== undefined) out.note = body.note;
  if (body.stepId !== undefined) out.stepId = body.stepId;
  if (body.nestedSubStageId !== undefined) out.nestedSubStageId = body.nestedSubStageId;
  return out;
}

export function buildBulkBody(body: PostRepairProjectTasksBulkBody): Record<string, unknown> {
  return {
    tasks: body.tasks.map((t) => buildPostTaskBody(t)),
  };
}

export function leadMemberIdFromRoute(r: Pick<RepairProjectRoute, "members">): string | null {
  return r.members.find((m) => m.role === "lead")?.id ?? null;
}