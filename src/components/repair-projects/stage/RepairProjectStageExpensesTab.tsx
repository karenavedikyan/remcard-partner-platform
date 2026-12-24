"use client";

import { useEffect } from "react";
import { RtShowToggle } from "@/components/repair-projects/calc/RtShowToggle";
import { RepairProjectStageExpenseForm } from "@/components/repair-projects/stage/RepairProjectStageInlineForms";
import { RepairProjectStagePlanFactPanel } from "@/components/repair-projects/stage/RepairProjectStagePlanFactPanel";
import { formatRub } from "@/lib/repair-projects/format";
import type {
  RepairProjectMember,
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import {
  EXPENSE_KIND_LABELS,
  canEditStageExpense,
  canMutateStageExtras,
  formatDayMonthRu,
  memberAuthorLabel,
  showStagePlanFact,
} from "@/lib/repair-projects/stage-extras-logic";
import type { useRepairProjectMutations } from "@/components/repair-projects/stage/useRepairProjectMutations";
import type { RepairProjectSay } from "@/components/repair-projects/stage/useRepairProjectMutations";

type Mutations = ReturnType<typeof useRepairProjectMutations>;

type Props = {
  stage: RepairProjectRouteStage;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  mutations: Mutations;
  say: RepairProjectSay;
  busy?: boolean;
  onSetPlan: () => void;
};

export function RepairProjectStageExpensesTab({
  stage,
  members,
  viewer,
  mutations,
  say,
  busy,
  onSetPlan,
}: Props) {
  const expenses = stage.expenses ?? [];
  const showMoneyAmounts = viewer.canSeeMoney;
  const canAdd = canMutateStageExtras(viewer, stage);
  const showForm = canAdd && stage.status !== "done";

  useEffect(() => {
    try {
      window.scrollTo(0, 0);
    } catch {
      /* jsdom */
    }
  }, []);

  return (
    <section className="panel stack" data-testid="rt-stage-body-expenses">
      {showStagePlanFact(stage, viewer) ? (
        <RepairProjectStagePlanFactPanel stage={stage} viewer={viewer} onSetPlan={onSetPlan} />
      ) : null}
      {expenses.length ? (
        expenses.map((e) => {
          const canEdit = canEditStageExpense(viewer, stage, e, members);
          const kindLabel = EXPENSE_KIND_LABELS[e.kind][1];
          const dateLabel = formatDayMonthRu(e.date);
          return (
            <div key={e.id} className="rt-row">
              <div className="rt-row-main">
                <strong>{e.title}</strong>
                <small>
                  {kindLabel}
                  {e.stepId || e.subStageId ? " · подэтап" : ""}
                  {dateLabel ? ` · ${dateLabel}` : ""} · внёс:{" "}
                  {memberAuthorLabel(e.authorName, viewer, members)}
                  {e.hasBill ? " · чек приложен" : ""}
                </small>
              </div>
              {showMoneyAmounts ? <strong className="rt-sum">{formatRub(e.sum)}</strong> : null}
              {viewer.isLead ? (
                <RtShowToggle
                  checked={e.showToCustomer}
                  disabled={!canEdit || stage.status === "done"}
                  testId="rt-exp-show"
                  onChange={(next) =>
                    void mutations.patchExpense(e.id, { showToCustomer: next }).then((ok) => {
                      if (ok) say(next ? "Расход виден заказчику." : "Расход скрыт от заказчика.");
                    })
                  }
                />
              ) : null}
            </div>
          );
        })
      ) : (
        <p className="muted">Расходов пока нет.</p>
      )}
      {showForm ? (
        <RepairProjectStageExpenseForm
          busy={busy}
          onSubmit={async (body) => {
            const ok = await mutations.postExpense({
              ...body,
              date: new Date().toISOString().slice(0, 10),
            });
            if (ok) say("Расход добавлен.");
          }}
        />
      ) : null}
      <small>
        Расход — это факт по этапу. Отмечайте, товар это или услуга: так видно, где перерасход, а
        где экономия. Заказчик видит расход, только если включить «Показать заказчику».
      </small>
    </section>
  );
}