import type {
  RepairProjectRouteStage,
  RepairProjectRouteTask,
} from "@/lib/repair-projects/detail-types";
import type { PublicRepairProjectStageStatus } from "@/lib/repair-projects/customer-types";

export type RepairTaskProgressSlice = { done: boolean; skipped: boolean };

/**
 * Доля выполненных задач в узле (шаг, подэтап). Без живых задач — 0 %.
 * Не учитывает приёмку этапа: для L1-этапа используйте {@link repairProjectStageProgressPercent}.
 */
export function repairProjectProgressFromTasks(
  tasks: ReadonlyArray<RepairTaskProgressSlice>,
): number {
  const live = tasks.filter((t) => !t.skipped);
  if (!live.length) return 0;
  const done = live.filter((t) => t.done).length;
  return Math.round((done / live.length) * 100);
}

/** Принятый этап — 100 %; иначе доля задач этапа; без задач до приёмки — 0 %. */
export function repairProjectStageProgressPercent(
  stage: Pick<RepairProjectRouteStage, "status" | "tasks">,
): number {
  if (stage.status === "done") return 100;
  return repairProjectProgressFromTasks(stage.tasks);
}

/** Общая готовность проекта в кабинете: среднее по этапам L1, Math.round. */
export function repairProjectRouteProgressPercent(
  stages: ReadonlyArray<Pick<RepairProjectRouteStage, "status" | "tasks">>,
): number {
  if (!stages.length) return 0;
  const sum = stages.reduce((acc, st) => acc + repairProjectStageProgressPercent(st), 0);
  return Math.round(sum / stages.length);
}

export function repairProjectProgressFromRouteTasks(
  tasks: ReadonlyArray<RepairProjectRouteTask>,
): number {
  return repairProjectProgressFromTasks(tasks);
}

/** @deprecated используйте {@link repairProjectProgressFromTasks} */
export const progressPercentFromTasks = repairProjectProgressFromTasks;

/** Веса этапа в publicSheet (бэкенд /p) — не для кабинета. */
export const PUBLIC_STAGE_PROGRESS_WEIGHT: Record<PublicRepairProjectStageStatus, number> = {
  todo: 0,
  active: 45,
  review: 85,
  done: 100,
};

/** Зеркало формулы бэкенда для заказческой страницы /p (значение берётся из API). */
export function progressPercentFromPublicStages(
  stages: ReadonlyArray<{ status: PublicRepairProjectStageStatus }>,
): number {
  if (!stages.length) return 0;
  const sum = stages.reduce(
    (acc, st) => acc + (PUBLIC_STAGE_PROGRESS_WEIGHT[st.status] ?? 0),
    0,
  );
  return Math.round(sum / stages.length);
}