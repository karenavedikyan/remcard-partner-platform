"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RepairProjectPlanBars } from "@/components/repair-projects/estimate/RepairProjectPlanBars";
import { RepairProjectEstimateAnswersDialog } from "@/components/repair-projects/estimate/RepairProjectEstimateAnswersDialog";
import { RepairProjectOfferCard } from "@/components/repair-projects/offer/RepairProjectOfferCard";
import { WizardPlanConditions } from "@/components/repair-projects/wizard/WizardPlanConditions";
import { RemcardApiError } from "@/lib/api-client";
import {
  patchRepairProjectEstimate,
  postRepairEstimate,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse, RepairProjectRoute } from "@/lib/repair-projects/detail-types";
import {
  buildEstimateRequestFromRoute,
  patchBodyFromPlan,
  projectPlanToEdits,
  routeObjToWizardObj,
} from "@/lib/repair-projects/project-estimate";
import {
  durationRange,
  formatRub,
  moneyShort,
  signRub,
} from "@/lib/repair-projects/format";
import { toApiPlan } from "@/lib/repair-projects/wizard-api";
import type {
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
  RepairPlanEdits,
} from "@/lib/repair-projects/wizard-types";

type Props = {
  projectId: string;
  r: RepairProjectRoute;
  calc: RepairCalculatorRef;
  navigator: RepairNavigatorRef;
  locked: boolean;
  isLead: boolean;
  onDetailChange: (detail: RepairProjectDetailResponse) => void;
  onError: (message: string) => void;
};

function estMainLabel(own: boolean, displayTotal: number): string {
  return own ? formatRub(displayTotal) : moneyShort(displayTotal);
}

export function RepairProjectEstimatePanel({
  projectId,
  r,
  calc,
  navigator,
  locked,
  isLead,
  onDetailChange,
  onError,
}: Props) {
  const [estimate, setEstimate] = useState<RepairEstimateResponse | null>(null);
  const [plan, setPlan] = useState<RepairPlanEdits>(() => projectPlanToEdits(r.plan));
  const [planOpenStageId, setPlanOpenStageId] = useState<string | null>(null);
  const [planDraft, setPlanDraft] = useState({ label: "", sum: "", err: "" });
  const [condFormOpen, setCondFormOpen] = useState(false);
  const [condDraft, setCondDraft] = useState({ label: "", value: "", kind: "add-rub", err: "" });
  const [exclOpen, setExclOpen] = useState(false);
  const [exclDraft, setExclDraft] = useState({ text: "", err: "" });
  const [answersOpen, setAnswersOpen] = useState(false);
  const [stagesOpen, setStagesOpen] = useState(false);
  const [condsOpen, setCondsOpen] = useState(false);
  const persistRef = useRef(0);

  const loadEstimate = useCallback(async () => {
    try {
      const next = await postRepairEstimate(buildEstimateRequestFromRoute(r));
      setEstimate(next);
      setPlan(next.plan);
    } catch (caught) {
      onError(caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить расчёт объекта");
    }
  }, [r, onError]);

  useEffect(() => {
    void loadEstimate();
  }, [loadEstimate]);

  useEffect(() => {
    setPlan(projectPlanToEdits(r.plan));
  }, [r.plan, r.estimateTotal, r.id]);

  const persistPlan = useCallback(
    async (nextPlan: RepairPlanEdits) => {
      const seq = ++persistRef.current;
      setPlan(nextPlan);
      try {
        const detail = await patchRepairProjectEstimate(projectId, patchBodyFromPlan(nextPlan));
        if (seq !== persistRef.current) return;
        onDetailChange(detail);
        const est = await postRepairEstimate(buildEstimateRequestFromRoute(detail.r));
        if (seq !== persistRef.current) return;
        setEstimate(est);
        setPlan(est.plan);
      } catch (caught) {
        onError(caught instanceof RemcardApiError ? caught.message : "Не удалось сохранить план");
      }
    },
    [projectId, onDetailChange, onError],
  );

  if (r.scope !== "whole" || r.roomScope === "room") return null;
  if (!estimate) return <p className="muted">Загрузка расчёта всего ремонта…</p>;

  const own = estimate.planTouched;
  const dlt = estimate.planDelta;
  const condOn = (estimate.condRows ?? []).filter((c) => c.on && c.sum).length;
  const condSum = estimate.condSum;
  const customLines = routeObjToWizardObj(r.obj).custom.filter((c) => c.on);

  const resetCalculator = () => {
    void (async () => {
      try {
        const detail = await patchRepairProjectEstimate(projectId, { resetPlan: true });
        onDetailChange(detail);
        await loadEstimate();
      } catch (caught) {
        onError(caught instanceof RemcardApiError ? caught.message : "Не удалось сбросить план");
      }
    })();
  };

  return (
    <>
      <section className="panel stack rt-estpanel" data-testid="rt-estimate">
        <div className="row between">
          <div>
            <h3>Расчёт всего ремонта</h3>
            <small>{estimate.objectSummary}</small>
          </div>
          <RtPill tone={own ? "accent" : ""}>{own ? "Свой расчёт" : "По калькулятору"}</RtPill>
        </div>
        <div className="rt-totals">
          {own ? (
            <>
              <div>
                <small>По калькулятору</small>
                <strong>{moneyShort(estimate.total)}</strong>
              </div>
              <div>
                <small>Ваши правки</small>
                <strong>{signRub(dlt)}</strong>
              </div>
            </>
          ) : (
            <>
              <div>
                <small>Работы</small>
                <strong>{moneyShort(estimate.works)}</strong>
              </div>
              <div>
                <small>Материалы</small>
                <strong>{moneyShort(estimate.materials)}</strong>
              </div>
            </>
          )}
          <div>
            <small>Срок</small>
            <strong>{durationRange(estimate.dmin, estimate.dmax)}</strong>
          </div>
          {estimate.extra ? (
            <div>
              <small>Свои пункты</small>
              <strong>{moneyShort(estimate.extra)}</strong>
            </div>
          ) : null}
          {estimate.furniture ? (
            <div>
              <small>Мебель, отдельно</small>
              <strong>{moneyShort(estimate.furniture)}</strong>
            </div>
          ) : null}
          {estimate.appliance ? (
            <div>
              <small>Техника, отдельно</small>
              <strong>{moneyShort(estimate.appliance)}</strong>
            </div>
          ) : null}
          <div className="is-main">
            <small>{own ? "Итого по своему расчёту" : "Ремонт под ключ"}</small>
            <strong>{estMainLabel(own, estimate.displayTotal)}</strong>
          </div>
        </div>

        <details
          className="rt-estrows"
          open={stagesOpen || own}
          onToggle={(e) => setStagesOpen((e.target as HTMLDetailsElement).open)}
        >
          <summary>
            По этапам
            {locked ? "" : " — «Изменить»: своя сумма этапа и свои пункты"}
          </summary>
          <RepairProjectPlanBars
            navigator={navigator}
            plan={plan}
            estimate={estimate}
            planOpenStageId={planOpenStageId}
            planDraft={planDraft}
            locked={locked}
            customLines={customLines}
            onPlanOpenStage={setPlanOpenStageId}
            onPlanChange={(next) => void persistPlan(next)}
            onPlanDraftChange={setPlanDraft}
            onResetPlan={resetCalculator}
          />
        </details>

        <details
          className="rt-estrows rt-estconds"
          open={condsOpen || Boolean(condSum) || condFormOpen}
          onToggle={(e) => setCondsOpen((e.target as HTMLDetailsElement).open)}
        >
          <summary>
            Условия объекта и что не входит в стоимость
            {condOn ? ` · учтено ${condOn}: ${signRub(condSum)}` : ""}
          </summary>
          <WizardPlanConditions
            plan={plan}
            estimate={estimate}
            condFormOpen={condFormOpen}
            condDraft={condDraft}
            exclOpen={exclOpen}
            exclDraft={exclDraft}
            onPlanChange={(next) => void persistPlan(next)}
            onCondFormOpen={setCondFormOpen}
            onCondDraftChange={setCondDraft}
            onExclOpen={setExclOpen}
            onExclDraftChange={setExclDraft}
          />
        </details>

        {locked ? null : (
          <div className="rt-calc-foot">
            <div className="row">
              {own ? (
                <RtButton type="button" variant="ghost" data-testid="rt-est-reset" onClick={resetCalculator}>
                  <RtIconByName name="rotate-ccw" />
                  Вернуть расчёт калькулятора
                </RtButton>
              ) : null}
              <RtButton type="button" variant="default" onClick={() => setAnswersOpen(true)}>
                <RtIconByName name="sliders-horizontal" />
                Изменить ответы
              </RtButton>
            </div>
          </div>
        )}

        <small>
          Это ориентир по объекту
          {own
            ? ": суммы по этапам вы поправили сами"
            : " — считает так же, как калькулятор «Весь ремонт» на сайте"}
          . Смета по работам ниже складывается из расчётов по этапам.
        </small>
        {isLead ? (
          <RepairProjectOfferCard projectId={projectId} onError={onError} />
        ) : null}
      </section>

      <RepairProjectEstimateAnswersDialog
        open={answersOpen}
        onClose={() => setAnswersOpen(false)}
        projectId={projectId}
        calc={calc}
        initialObj={routeObjToWizardObj(r.obj)}
        plan={toApiPlan(plan)}
        onSaved={(detail) => {
          onDetailChange(detail);
          setAnswersOpen(false);
          void loadEstimate();
        }}
        onError={onError}
      />
    </>
  );
}