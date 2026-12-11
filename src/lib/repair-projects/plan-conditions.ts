import type {
  RepairEstimateResponse,
  RepairPlanConditionView,
  RepairPlanEdits,
} from "@/lib/repair-projects/wizard-types";

export type CondCalcContext = {
  baseTotal: number;
  works: number;
};

export function condCalcContext(estimate: RepairEstimateResponse): CondCalcContext {
  return {
    baseTotal: estimate.total + estimate.stageDelta,
    works: estimate.works,
  };
}

/** Same rules as offer-plan / navigator price conditions. */
export function calcConditionAmount(
  c: { unit: "rub" | "pct"; value: number; off?: boolean; on: boolean },
  ctx: CondCalcContext,
): { sum: number; would: number } {
  const v = Math.max(0, +c.value || 0);
  const raw =
    c.unit === "pct"
      ? Math.round(((c.off ? ctx.baseTotal : ctx.works) * v) / 100)
      : Math.round(v);
  const signed = c.off ? -raw : raw;
  return { sum: c.on ? signed : 0, would: signed };
}

export function mergeWizardCondRow(
  catalog: RepairPlanConditionView,
  patch: RepairPlanEdits["conds"][string] | undefined,
  ctx: CondCalcContext,
): RepairPlanConditionView {
  const on = patch?.on ?? catalog.on;
  const value = patch?.value ?? catalog.value;
  const unit = patch?.unit ?? catalog.unit;
  const off = patch?.off ?? catalog.off ?? false;
  const { sum, would } = calcConditionAmount({ unit, value, off, on }, ctx);
  return { ...catalog, on, value, unit, off, sum, would };
}

export function wizardCondRows(
  estimate: RepairEstimateResponse,
  plan: RepairPlanEdits,
): RepairPlanConditionView[] {
  const ctx = condCalcContext(estimate);
  const catalog = estimate.condRows ?? [];
  const catalogIds = new Set(catalog.map((c) => c.id));
  const merged = catalog.map((c) =>
    c.own ? c : mergeWizardCondRow(c, plan.conds[c.id], ctx),
  );
  const ownOnly = plan.condsOwn
    .filter((c) => !catalogIds.has(c.id))
    .map((c) => {
      const { sum, would } = calcConditionAmount({ ...c, on: true }, ctx);
      return {
        ...c,
        on: true,
        own: true,
        sum,
        would,
      } satisfies RepairPlanConditionView;
    });
  return [...merged, ...ownOnly];
}

export function wizardCondSum(estimate: RepairEstimateResponse, plan: RepairPlanEdits): number {
  return wizardCondRows(estimate, plan).reduce((a, c) => a + c.sum, 0);
}

/** Итог с учётом локальных правок conds, если пересчёт estimate ещё не успел. */
export function wizardDisplayTotal(
  estimate: RepairEstimateResponse,
  plan: RepairPlanEdits,
): number {
  const condSum = wizardCondSum(estimate, plan);
  return estimate.displayTotal - estimate.condSum + condSum;
}