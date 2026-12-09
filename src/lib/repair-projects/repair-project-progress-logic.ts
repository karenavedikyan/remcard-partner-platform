import type { PublicRepairProjectStageStatus } from "@/lib/repair-projects/customer-types";

/** Веса этапа в publicSheet (remcard-navigator), % готовности этапа. */
export const PUBLIC_STAGE_PROGRESS_WEIGHT: Record<PublicRepairProjectStageStatus, number> = {
  todo: 0,
  active: 45,
  review: 85,
  done: 100,
};

/** Как бэкенд считает `sheet.project.progress` для заказчика (/p). */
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

type TaskProgressSlice = { done: boolean; skipped: boolean };

/** Как кабинет считает процент по задачам этапа и как бэкенд отдаёт `r.progress` в списке/шапке. */
export function progressPercentFromTasks(tasks: ReadonlyArray<TaskProgressSlice>): number {
  const live = tasks.filter((t) => !t.skipped);
  if (!live.length) return 0;
  const done = live.filter((t) => t.done).length;
  return Math.round((done / live.length) * 100);
}