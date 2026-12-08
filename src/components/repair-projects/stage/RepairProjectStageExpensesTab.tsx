"use client";

import { useEffect } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtShowToggle } from "@/components/repair-projects/calc/RtShowToggle";
import { RtDialog } from "@/components/repair-projects/RtDialog";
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
  memberAuthorLabel,
  showStagePlanFact,
} from "@/lib/repair-projects/stage-extras-logic";
import type { useRepairProjectMutations } from "@/components/repair-projects/stage/useRepairProjectMutations";
import type { RepairProjectSay } from "@/components/repair-projects/stage/useRepairProjectMutations";
import { useState } from "react";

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
  const [deleteId, setDeleteId] = useState<string | null>(null);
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
          const kindSmall = EXPENSE_KIND_LABELS[e.kind][1];
          return (
            <div key={e.id} className="rt-row">
              <div className="rt-row-main">
                <strong>{e.title}</strong>
                <small>
                  {kindSmall}
                  {e.stepId ? ` · подэтап` : ""} · {e.date} · внёс:{" "}
                  {memberAuthorLabel(e.authorName, viewer, members)}
                  {e.hasBill ? " · чек приложен" : ""}
                </small>
              </div>
              <strong className="rt-sum">{formatRub(e.sum)}</strong>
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
              {canEdit && stage.status !== "done" ? (
                <RtButton variant="default" className="rt-btn-sm" onClick={() => setDeleteId(e.id)}>
                  Удалить
                </RtButton>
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
            const ok = await mutations.postExpense({ ...body, date: new Date().toISOString().slice(0, 10) });
            if (ok) say("Расход добавлен.");
          }}
        />
      ) : null}
      <small>
        Расход — это факт по этапу. Отмечайте, товар это или услуга: так видно, где перерасход, а
        где экономия. Заказчик видит расход, только если включить «Показать заказчику».
      </small>
      <RtDialog
        open={deleteId != null}
        title="Удалить расход?"
        onClose={() => setDeleteId(null)}
        busy={busy}
      >
        <p>Строка исчезнет из учёта этапа.</p>
        <div className="row">
          <RtButton variant="default" onClick={() => setDeleteId(null)}>
            Отмена
          </RtButton>
          <RtButton
            variant="primary"
            onClick={() => {
              if (!deleteId) return;
              void mutations.deleteExpense(deleteId).then((ok) => {
                if (ok) {
                  say("Расход удалён.");
                  setDeleteId(null);
                }
              });
            }}
          >
            Удалить
          </RtButton>
        </div>
      </RtDialog>
    </section>
  );
}