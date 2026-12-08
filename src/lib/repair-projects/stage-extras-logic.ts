import type { ApiErrorBody } from "@/lib/api-client";
import { RemcardApiError } from "@/lib/api-client";
import { formatIsoDateRu, formatRub, pluralRu } from "@/lib/repair-projects/format";
import type {
  RepairProjectMember,
  RepairProjectRouteStage,
  RepairProjectRouteTask,
  RepairProjectViewer,
  RepairStageExpenseKind,
  RepairStagePhoto,
  RepairStagePhotoCategory,
  RepairStagePlanFact,
  RepairStageTimer,
} from "@/lib/repair-projects/detail-types";
import type {
  StageTaskStepGroup,
  StageTaskSubGroup,
} from "@/lib/repair-projects/stage-tasks-logic";

export const PHOTO_CATEGORIES: Array<{
  id: RepairStagePhotoCategory;
  label: string;
}> = [
  { id: "process", label: "Процесс" },
  { id: "hidden", label: "Скрытые работы" },
  { id: "result", label: "Результат" },
  { id: "defect", label: "Дефект" },
];

export const EXPENSE_KIND_LABELS: Record<RepairStageExpenseKind, [string, string]> = {
  m: ["Материалы", "Товар"],
  w: ["Работы и услуги", "Услуга"],
};

const STAGE_LOCKED = "Этап сдан — изменения недоступны.";

export function isStageExtrasLocked(stage: RepairProjectRouteStage): boolean {
  return stage.status === "done";
}

export function executorHasStageWork(
  stage: RepairProjectRouteStage,
  memberId: string | null,
): boolean {
  if (!memberId) return false;
  return stage.tasks.some((t) => !t.skipped && t.responsibleMemberId === memberId);
}

export function canMutateStageExtras(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
): boolean {
  if (viewer.role === "observer") return false;
  if (isStageExtrasLocked(stage)) return false;
  if (viewer.isLead) return true;
  return executorHasStageWork(stage, viewer.memberId);
}

export function memberAuthorLabel(
  authorName: string,
  viewer: RepairProjectViewer,
  members: RepairProjectMember[],
): string {
  const self = members.find((m) => m.id === viewer.memberId)?.displayName;
  if (self && authorName === self) return "вы";
  return authorName;
}

export function canEditStagePhoto(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  photo: RepairStagePhoto,
  members: RepairProjectMember[],
): boolean {
  if (!canMutateStageExtras(viewer, stage)) return false;
  if (viewer.isLead) return true;
  const self = members.find((m) => m.id === viewer.memberId)?.displayName;
  return Boolean(self && photo.authorName === self);
}

export function canEditStageExpense(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
  expense: { authorName: string },
  members: RepairProjectMember[],
): boolean {
  return canEditStagePhoto(viewer, stage, expense as RepairStagePhoto, members);
}

export function stageExtrasApiMessage(err: unknown): string {
  if (!(err instanceof RemcardApiError)) {
    return "Не удалось сохранить изменения. Повторите.";
  }
  const code = err.body?.errorCode ?? err.body?.code;
  if (err.status === 409 && code === "repair_stage_locked") return STAGE_LOCKED;
  if (err.status === 403) {
    return err.message || "Недостаточно прав для этого действия.";
  }
  return err.message;
}

export function parseExpenseSum(raw: string): number | null {
  const digits = raw.replace(/\s/g, "").replace(",", ".");
  if (!digits) return null;
  const n = Number(digits);
  if (!Number.isFinite(n) || n < 1 || n > 100_000_000 || !Number.isInteger(n)) return null;
  return n;
}

export function parsePlanAmount(raw: string): number | null {
  const digits = raw.replace(/\s/g, "").replace(",", ".");
  if (!digits) return null;
  const n = Number(digits);
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return null;
  return n;
}

export function timersForStep(
  stage: RepairProjectRouteStage,
  stepTasks: RepairProjectRouteTask[],
): RepairStageTimer[] {
  const timers = stage.timers ?? [];
  if (!timers.length) return [];
  const navIds = new Set(
    stepTasks.map((t) => t.navTaskId).filter((id): id is string => Boolean(id)),
  );
  if (!navIds.size) return [];
  return timers.filter((tm) => navIds.has(tm.taskId));
}

export function photosForStep(
  stage: RepairProjectRouteStage,
  stepId: string | null,
  subStageId: string | null,
): RepairStagePhoto[] {
  const photos = stage.photos ?? [];
  return photos.filter((p) => {
    if (subStageId) return p.subStageId === subStageId;
    if (stepId) return p.stepId === stepId && !p.subStageId;
    return !p.stepId && !p.subStageId;
  });
}

export function formatTimerEnds(iso: string | null): string {
  if (!iso) return "";
  return formatIsoDateRu(iso.slice(0, 10)) ?? iso;
}

export function formatTimerRemaining(endsAt: string | null): string {
  if (!endsAt) return "";
  const left = new Date(endsAt).getTime() - Date.now();
  if (left <= 0) return "0 мин";
  const hours = Math.floor(left / 3_600_000);
  const mins = Math.ceil((left % 3_600_000) / 60_000);
  if (hours > 0) {
    return `${hours} ${pluralRu(hours, "час", "часа", "часов")}${mins ? ` ${mins} мин` : ""}`;
  }
  return `${mins} ${pluralRu(mins, "минута", "минуты", "минут")}`;
}

export function pauseMetaLines(stage: RepairProjectRouteStage): string[] {
  const lines: string[] = [];
  const timers = stage.timers ?? [];
  for (const tm of timers) {
    if (tm.state !== "running" || !tm.endsAt) continue;
    lines.push(`${tm.title}: пауза до ${formatTimerEnds(tm.endsAt)}`);
  }
  if (!lines.length && stage.pauseUntil) {
    lines.push(`Пауза до ${formatTimerEnds(stage.pauseUntil)}`);
  }
  return lines;
}

type DiffRow = { label: string; value: string; tone: "" | "is-over" | "is-save" };

function rowDiff(plan: number, fact: number, closed: boolean): DiffRow {
  if (!plan || (closed && !fact)) {
    return { label: "Разница", value: "—", tone: "" };
  }
  if (fact > plan) {
    return { label: "Перерасход", value: formatRub(fact - plan), tone: "is-over" };
  }
  if (closed && fact < plan) {
    return { label: "Экономия", value: formatRub(plan - fact), tone: "is-save" };
  }
  if (fact <= plan) {
    return { label: "Осталось", value: formatRub(plan - fact), tone: "" };
  }
  return { label: "Разница", value: "—", tone: "" };
}

export type PlanFactRowView = {
  key: string;
  name: string;
  plan: number;
  fact: number;
  diff: DiffRow;
  total?: boolean;
  planByHand?: boolean;
};

export function stagePlanFactRows(
  stage: RepairProjectRouteStage,
  closed: boolean,
): PlanFactRowView[] | null {
  const pf = stage.planFact;
  if (!pf) return null;
  const [mLabel] = EXPENSE_KIND_LABELS.m;
  const [wLabel] = EXPENSE_KIND_LABELS.w;
  return [
    {
      key: "m",
      name: mLabel,
      plan: pf.plan.m,
      fact: pf.fact.m,
      diff: rowDiff(pf.plan.m, pf.fact.m, closed),
    },
    {
      key: "w",
      name: wLabel,
      plan: pf.plan.w,
      fact: pf.fact.w,
      diff: rowDiff(pf.plan.w, pf.fact.w, closed),
    },
    {
      key: "all",
      name: "Всего по этапу",
      plan: pf.plan.total,
      fact: pf.fact.total,
      diff: rowDiff(pf.plan.total, pf.fact.total, closed),
      total: true,
      planByHand: pf.planBy === "hand",
    },
  ];
}

export function planFactShare(plan: number, fact: number): number {
  if (!plan) return 0;
  return Math.min(100, Math.round((fact / plan) * 100));
}

export function showStagePlanFact(
  stage: RepairProjectRouteStage,
  viewer: RepairProjectViewer,
): boolean {
  if (!stage.planFact) return false;
  if (viewer.isLead) return true;
  return stage.planFact.plan.total > 0 || stage.planFact.fact.total > 0;
}

export function bodyForExtrasError(body: ApiErrorBody | null): string | null {
  return body?.error?.trim() || body?.message?.trim() || null;
}

function collectNavIdsFromSubs(ids: Set<string>, subs: StageTaskSubGroup[]): void {
  for (const sub of subs) {
    for (const t of sub.tasks) {
      if (t.navTaskId) ids.add(t.navTaskId);
    }
    collectNavIdsFromSubs(ids, sub.subs);
  }
}

export function collectStepNavTaskIds(group: StageTaskStepGroup): Set<string> {
  const ids = new Set<string>();
  for (const t of group.tasks) {
    if (t.navTaskId) ids.add(t.navTaskId);
  }
  collectNavIdsFromSubs(ids, group.subs);
  return ids;
}

export function stageHasPlanFactData(pf: RepairStagePlanFact | undefined): boolean {
  if (!pf) return false;
  return pf.plan.total > 0 || pf.fact.total > 0;
}