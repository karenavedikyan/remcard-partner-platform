import { formatRub, pluralRu } from "@/lib/repair-projects/format";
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
  duration?: string | null;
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
  return [...group.tasks, ...flattenSubTasks(group.subs)];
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

function collectSubIdsUnderStep(subs: RepairProjectSubStage[], stepId: string): Set<string> {
  const ids = new Set<string>();
  const walk = (parentSubId: string | null) => {
    const children = subs.filter(
      (s) =>
        s.parentStepL2Id === stepId &&
        (s.parentSubStageId ?? null) === parentSubId,
    );
    for (const child of children) {
      ids.add(child.id);
      walk(child.id);
    }
  };
  walk(null);
  return ids;
}

function stepHasLiveTasks(
  stepId: string,
  subs: RepairProjectSubStage[],
  tasks: RepairProjectRouteTask[],
): boolean {
  const subIds = collectSubIdsUnderStep(subs, stepId);
  return tasks.some((t) => {
    if (t.skipped) return false;
    if (t.stepId === stepId) return true;
    return t.nestedSubStageId != null && subIds.has(t.nestedSubStageId);
  });
}

function directSubTasks(
  sub: RepairProjectSubStage,
  parentStepId: string | null,
  parentSubId: string | null,
  stageTasks: RepairProjectRouteTask[],
): RepairProjectRouteTask[] {
  if (parentStepId != null) {
    return stageTasks.filter((t) => t.nestedSubStageId === sub.id);
  }
  if (parentSubId == null) {
    return stageTasks.filter((t) => t.stepId === sub.id && !t.nestedSubStageId);
  }
  return stageTasks.filter((t) => t.nestedSubStageId === sub.id);
}

function buildSubTree(
  subs: RepairProjectSubStage[],
  parentStepId: string | null,
  parentSubId: string | null,
  stageTasks: RepairProjectRouteTask[],
): StageTaskSubGroup[] {
  return subs
    .filter(
      (s) =>
        (s.parentStepL2Id ?? null) === parentStepId &&
        (s.parentSubStageId ?? null) === parentSubId,
    )
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((sub) => {
      const subTasks = directSubTasks(sub, parentStepId, parentSubId, stageTasks);
      const children = buildSubTree(subs, parentStepId, sub.id, stageTasks);
      const flat = [...subTasks, ...flattenSubTasks(children)];
      return {
        id: sub.id,
        title: sub.title,
        sortOrder: sub.sortOrder,
        tasks: subTasks,
        subs: children,
        progress: progressForTasks(flat),
        done: isNodeDone(subTasks, children),
      };
    });
}

function collectAssignedIds(groups: StageTaskStepGroup[]): Set<string> {
  const assigned = new Set<string>();
  for (const g of groups) {
    for (const t of flattenGroupTasks(g)) assigned.add(t.id);
  }
  return assigned;
}

export function stepGroups(
  stage: RepairProjectRouteStage,
  navigator: RepairNavigatorRef,
  stageL1Id: string,
): StageTaskStepGroup[] {
  const subs = stage.subs ?? [];
  const tasks = stage.tasks;
  const navStage = navigator.stages.find((s) => s.id === stageL1Id);
  const template = navStage?.steps ?? [];

  const groups: StageTaskStepGroup[] = [];

  template.forEach((step, index) => {
    if (!stepHasLiveTasks(step.id, subs, tasks)) return;
    const stepSubs = buildSubTree(subs, step.id, null, tasks);
    const stepTasks = tasks.filter((t) => t.stepId === step.id && !t.nestedSubStageId);
    const flat = [...stepTasks, ...flattenSubTasks(stepSubs)];
    groups.push({
      id: step.id,
      title: step.title,
      description: step.description,
      duration: step.duration ?? null,
      sortOrder: index,
      isOwn: false,
      tasks: stepTasks,
      subs: stepSubs,
      progress: progressForTasks(flat),
      done: isNodeDone(stepTasks, stepSubs),
      planSum: nodePlanSum(flat),
    });
  });

  const topSubs = subs
    .filter((s) => (s.parentStepL2Id ?? null) === null && (s.parentSubStageId ?? null) === null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const sub of topSubs) {
    const children = buildSubTree(subs, null, sub.id, tasks);
    const subTasks = tasks.filter((t) => t.stepId === sub.id && !t.nestedSubStageId);
    const flat = [...subTasks, ...flattenSubTasks(children)];
    groups.push({
      id: sub.id,
      title: sub.title,
      sortOrder: sub.sortOrder,
      isOwn: true,
      tasks: subTasks,
      subs: children,
      progress: progressForTasks(flat),
      done: isNodeDone(subTasks, children),
      planSum: nodePlanSum(flat),
    });
  }

  const assigned = collectAssignedIds(groups);
  const orphan = tasks.filter((t) => !assigned.has(t.id));
  const ownTasks = orphan.filter((t) => !t.skipped && t.stepId == null);
  const ownSubs = buildSubTree(subs, OWN_STEP_ID, null, orphan);
  if (ownTasks.length || ownSubs.length) {
    const ownFlat = [...ownTasks, ...flattenSubTasks(ownSubs)];
    groups.push({
      id: OWN_STEP_ID,
      title: "Свои задачи",
      sortOrder: groups.length,
      isOwn: true,
      tasks: ownTasks,
      subs: ownSubs,
      progress: progressForTasks(ownFlat),
      done: isNodeDone(ownTasks, ownSubs),
      planSum: nodePlanSum(ownFlat),
    });
  }

  return groups;
}

export function tasksForNavigatorStep(
  stepId: string,
  subs: RepairProjectSubStage[],
  tasks: RepairProjectRouteTask[],
): RepairProjectRouteTask[] {
  const subIds = collectSubIdsUnderStep(subs, stepId);
  return tasks.filter((t) => {
    if (t.stepId === stepId) return true;
    return t.nestedSubStageId != null && subIds.has(t.nestedSubStageId);
  });
}

export function skippedNavigatorSteps(
  stage: RepairProjectRouteStage,
  navigator: RepairNavigatorRef,
  stageL1Id: string,
  groups: StageTaskStepGroup[],
): Array<{ stepId: string; title: string; count: number }> {
  const activeStepIds = new Set(
    groups.filter((g) => !g.isOwn && g.id !== OWN_STEP_ID).map((g) => g.id),
  );
  const navStage = navigator.stages.find((s) => s.id === stageL1Id);
  const template = navStage?.steps ?? [];
  const subs = stage.subs ?? [];
  const out: Array<{ stepId: string; title: string; count: number }> = [];
  for (const step of template) {
    if (activeStepIds.has(step.id)) continue;
    const stepTasks = tasksForNavigatorStep(step.id, subs, stage.tasks);
    if (!stepTasks.length || !stepTasks.every((t) => t.skipped)) continue;
    out.push({ stepId: step.id, title: step.title, count: stepTasks.length });
  }
  return out;
}

function memberLabel(
  memberId: string | null,
  members: RepairProjectMember[],
  viewer: RepairProjectViewer,
): string | null {
  if (!memberId) return "Вы";
  if (viewer.memberId && memberId === viewer.memberId) return "Вы";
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
  if (task.done) {
    parts.push("выполнено");
  } else if (task.dueDate) {
    const d = formatDateShortRu(task.dueDate);
    if (d) parts.push(`до ${d}`);
  }
  if (task.sum != null) parts.push(`план ${formatRub(task.sum)}`);
  if (task.note?.trim()) parts.push("есть заметка");
  return parts.join(" · ");
}

export function stepWhoLabel(
  tasks: RepairProjectRouteTask[],
  members: RepairProjectMember[],
  viewer: RepairProjectViewer,
  _leadMemberId: string | null,
): string {
  const live = tasks.filter((t) => !t.skipped);
  if (!live.length) return "Не назначено";
  const allYours = live.every((t) => {
    if (!t.responsibleMemberId) return true;
    return !!viewer.memberId && t.responsibleMemberId === viewer.memberId;
  });
  if (allYours && viewer.memberId) return "отвечаете вы";

  const labels = live
    .map((t) => memberLabel(t.responsibleMemberId, members, viewer))
    .filter((x): x is string => !!x);
  const uniq = [...new Set(labels)];
  if (!uniq.length) return "Не назначено";
  return uniq.join(", ");
}

export function stageTasksPathHint(stage: RepairProjectRouteStage): string | null {
  if (stage.status === "todo") {
    return "начните этап, когда приступите к работам.";
  }
  if (stage.status !== "active") return null;
  const tasks = activeTasks(stage);
  const left = tasks.filter((t) => !t.done).length;
  if (!left) return null;
  return "отмечайте задачи ниже по мере выполнения. Когда все будут закрыты — сдайте этап заказчику.";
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
): { substagesCount: number; done: number; total: number; planLabel: string | null } {
  const tasks = activeTasks(stage);
  const done = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  const substagesCount = groups.filter((g) => g.id !== OWN_STEP_ID).length;
  const plan = nodePlanSum(tasks);
  const planLabel = plan != null && plan > 0 ? formatRub(plan) : null;
  return { substagesCount, done, total, planLabel };
}

export function isReadOnlyStage(viewer: RepairProjectViewer): boolean {
  return !viewer.isLead;
}

export type PatchRepairProjectStageBody = {
  startDate?: string | null;
  finishDate?: string | null;
  start?: boolean;
  workIds?: string[];
  planOwn?: number;
  planMat?: number;
};

export type PostRepairProjectSubBody = {
  title: string;
  parentStepL2Id: string | null;
  parentSubStageId?: string | null;
  sortOrder?: number;
};

export type PatchRepairProjectSubBody = {
  title?: string;
  sortOrder?: number;
};

export type DeleteRepairProjectSubBody = {
  transferTo: string;
};

export type PostRepairProjectTaskBody = {
  title: string;
  stageId: string;
  stepId?: string | null;
  nestedSubStageId?: string | null;
  responsibleMemberId?: string | null;
  dueDate?: string | null;
  sum?: number | null;
  note?: string | null;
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

export type PostRepairProjectTasksBulkBody = {
  action: "complete" | "skip" | "unskip";
  taskIds: string[];
};

export function buildPatchStageBody(
  patch: PatchRepairProjectStageBody,
): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (patch.startDate !== undefined) body.startDate = patch.startDate;
  if (patch.finishDate !== undefined) body.finishDate = patch.finishDate;
  if (patch.start !== undefined) body.start = patch.start;
  if (patch.workIds !== undefined) body.workIds = patch.workIds;
  if (patch.planOwn !== undefined) body.planOwn = patch.planOwn;
  if (patch.planMat !== undefined) body.planMat = patch.planMat;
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

export function buildDeleteSubBody(body: DeleteRepairProjectSubBody): Record<string, unknown> {
  return { transferTo: body.transferTo };
}

export function buildPostTaskBody(body: PostRepairProjectTaskBody): Record<string, unknown> {
  const out: Record<string, unknown> = { title: body.title, stageId: body.stageId };
  if (body.stepId !== undefined) out.stepId = body.stepId;
  if (body.nestedSubStageId !== undefined) out.nestedSubStageId = body.nestedSubStageId;
  if (body.responsibleMemberId !== undefined) out.responsibleMemberId = body.responsibleMemberId;
  if (body.dueDate !== undefined) out.dueDate = body.dueDate;
  if (body.sum !== undefined) out.sum = body.sum;
  if (body.note !== undefined) out.note = body.note;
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
  return { action: body.action, taskIds: body.taskIds };
}

export function leadMemberIdFromRoute(r: Pick<RepairProjectRoute, "members">): string | null {
  return r.members.find((m) => m.role === "lead")?.id ?? null;
}

export type TaskDialogDraft = {
  title: string;
  note: string;
  dueDate: string;
  sum: string;
  place: string;
};

export function taskPlaceOptions(
  groups: StageTaskStepGroup[],
): Array<{ value: string; label: string }> {
  const out: Array<{ value: string; label: string }> = [];
  for (const g of groups) {
    if (g.id === "__own__") continue;
    out.push({ value: g.id, label: g.title });
    for (const sub of g.subs) {
      out.push({ value: `${g.id}|${sub.id}`, label: `— ${sub.title}` });
    }
  }
  return out;
}

export function taskPlaceValue(
  task: RepairProjectRouteTask,
  places: Array<{ value: string }>,
): string {
  const step = task.stepId;
  const nested = task.nestedSubStageId;
  if (step && nested) {
    const combined = `${step}|${nested}`;
    if (places.some((p) => p.value === combined)) return combined;
  }
  if (step && places.some((p) => p.value === step)) return step;
  return "";
}

function parseTaskPlace(place: string): {
  stepId: string | null;
  nestedSubStageId: string | null;
} {
  if (!place) return { stepId: null, nestedSubStageId: null };
  const [stepId, nestedSubStageId] = place.split("|");
  return {
    stepId: stepId ?? null,
    nestedSubStageId: nestedSubStageId ?? null,
  };
}

function normalizeNote(note: string | null | undefined): string | null {
  const trimmed = (note ?? "").trim();
  return trimmed ? trimmed : null;
}

function normalizeDueDate(due: string): string | null {
  return due.trim() ? due.trim() : null;
}

function normalizeSum(sum: string): number | null {
  const digits = sum.replace(/\s/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

export function diffTaskPatch(
  task: RepairProjectRouteTask,
  draft: TaskDialogDraft,
): PatchRepairProjectTaskBody {
  const patch: PatchRepairProjectTaskBody = {};
  const title = draft.title.trim();
  if (task.isCustom && title && title !== task.title) {
    patch.title = title;
  }
  const note = normalizeNote(draft.note);
  if (note !== normalizeNote(task.note)) {
    patch.note = note;
  }
  const dueDate = normalizeDueDate(draft.dueDate);
  const prevDue = task.dueDate?.slice(0, 10) ?? null;
  if (dueDate !== prevDue) {
    patch.dueDate = dueDate;
  }
  const sum = normalizeSum(draft.sum);
  const prevSum = task.sum ?? null;
  if (sum !== prevSum) {
    patch.sum = sum;
  }
  const { stepId, nestedSubStageId } = parseTaskPlace(draft.place);
  const prevStep = task.stepId ?? null;
  const prevNested = task.nestedSubStageId ?? null;
  if (stepId !== prevStep || nestedSubStageId !== prevNested) {
    patch.stepId = stepId;
    patch.nestedSubStageId = nestedSubStageId;
  }
  return patch;
}

export function liveTasksForSub(
  sub: RepairProjectSubStage,
  stage: RepairProjectRouteStage,
): RepairProjectRouteTask[] {
  const tasks = stage.tasks;
  if (sub.parentSubStageId != null || sub.parentStepL2Id != null) {
    return tasks.filter((t) => t.nestedSubStageId === sub.id && !t.skipped);
  }
  return tasks.filter(
    (t) =>
      !t.skipped &&
      ((t.stepId === sub.id && !t.nestedSubStageId) || t.nestedSubStageId === sub.id),
  );
}

export function shouldDeleteSubImmediately(
  sub: RepairProjectSubStage,
  stage: RepairProjectRouteStage,
): boolean {
  if (sub.parentSubStageId != null || sub.parentStepL2Id != null) return true;
  return liveTasksForSub(sub, stage).length === 0;
}

export function defaultDeleteSubTransferTo(sub: RepairProjectSubStage): string {
  return sub.parentSubStageId ?? sub.parentStepL2Id ?? "";
}

export function deleteSubTargetOptions(
  groups: StageTaskStepGroup[],
  subId: string,
): Array<{ value: string; label: string }> {
  return groups
    .filter((g) => g.id !== "__own__" && g.id !== subId)
    .map((g) => ({ value: g.id, label: g.title }));
}

export function formatDeleteSubMessage(
  subTitle: string,
  transferTo: string,
  taskCount: number,
  transferLabel: string | null,
): string {
  if (transferTo === "__del") {
    return `Подэтап «${subTitle}» удалён. Удалено задач: ${taskCount}.`;
  }
  if (transferLabel) {
    return `Подэтап «${subTitle}» удалён. Задачи перенесены в «${transferLabel}».`;
  }
  return `Подэтап «${subTitle}» удалён. Задачи остались в этапе.`;
}

export function formatImmediateDeleteSubMessage(
  subTitle: string,
  parentTitle: string | null,
  hadLiveTasks: boolean,
): string {
  let msg = `Подэтап «${subTitle}» удалён.`;
  if (hadLiveTasks && parentTitle) {
    msg += ` Его задачи остались в подэтапе «${parentTitle}».`;
  }
  return msg;
}

export function workAddValidationMessage(parentStepL2Id: string | null): string {
  return parentStepL2Id
    ? "Напишите название подэтапа."
    : "Назовите свой подэтап или отметьте подэтап навигатора.";
}

export function findCreatedSubStage(
  stage: RepairProjectRouteStage,
  body: {
    title: string;
    parentStepL2Id?: string | null;
    parentSubStageId?: string | null;
  },
): string | null {
  const title = body.title.trim();
  if (!title) return null;
  const parentStepL2Id = body.parentStepL2Id ?? null;
  const parentSubStageId = body.parentSubStageId ?? null;
  const match = (stage.subs ?? []).filter(
    (s) =>
      s.title === title &&
      (s.parentStepL2Id ?? null) === parentStepL2Id &&
      (s.parentSubStageId ?? null) === parentSubStageId,
  );
  if (!match.length) return null;
  return match.sort((a, b) => b.sortOrder - a.sortOrder)[0]!.id;
}

/** Сообщение после work-add по diff ответа сервера (как routes.js:2480). */
export function formatWorkAddAfterResponse(
  before: RepairProjectRouteStage,
  after: RepairProjectRouteStage,
  ownName: string | null,
  navigator: RepairNavigatorRef,
  stageL1Id: string,
): string {
  const beforeIds = new Set(before.tasks.map((t) => t.id));
  const newTasks = after.tasks.filter((t) => !beforeIds.has(t.id));
  const addedTasks = newTasks.length;
  const navStage = navigator.stages.find((s) => s.id === stageL1Id);
  const l2Ids = new Set((navStage?.steps ?? []).map((s) => s.id));
  const newNavSteps = new Set(
    newTasks.map((t) => t.stepId).filter((id): id is string => !!id && l2Ids.has(id)),
  );
  const steps = newNavSteps.size;
  const own = ownName?.trim() || null;

  if (steps > 0) {
    const subCount = steps + (own ? 1 : 0);
    return `Добавлено: ${subCount} ${pluralRu(subCount, "подэтап", "подэтапа", "подэтапов")} · ${addedTasks} ${pluralRu(addedTasks, "задача", "задачи", "задач")}.`;
  }
  if (own) {
    return `Подэтап добавлен: «${own}». Добавьте в него задачи.`;
  }
  if (addedTasks > 0) {
    return `Добавлено задач: ${addedTasks}.`;
  }
  return "";
}

export function stageTasksFooterHint(
  groups: StageTaskStepGroup[],
  _stage: RepairProjectRouteStage,
): string {
  const hasSteps = groups.some((g) => g.id !== "__own__");
  return `Нажмите на задачу, чтобы указать срок и сумму.${
    hasSteps ? " Свой подэтап можно добавить и внутри любого подэтапа — меню «⋯»." : ""
  }`;
}