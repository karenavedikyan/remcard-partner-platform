"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtDeferredInput } from "@/components/repair-projects/RtDeferredInput";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
import {
  displayCityLabel,
  objName,
} from "@/lib/repair-projects/wizard-mapper";
import {
  daysRu,
  durationRange,
  fmt,
  formatRub,
  levelDeltaLabel,
  moneyShort,
  pluralCustomItems,
  pluralLevels,
  signRub,
} from "@/lib/repair-projects/format";
import { wizardCondRows, wizardCondSum, wizardDisplayTotal } from "@/lib/repair-projects/plan-conditions";
import { RepairProjectPlanBars } from "@/components/repair-projects/estimate/RepairProjectPlanBars";
import { WizardPlanConditions } from "@/components/repair-projects/wizard/WizardPlanConditions";
import type { ReactNode } from "react";
import type {
  CalculatorObjectAnswers,
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
  RepairPlanEdits,
} from "@/lib/repair-projects/wizard-types";

type Props = {
  calc: RepairCalculatorRef;
  navigator: RepairNavigatorRef;
  obj: CalculatorObjectAnswers;
  plan: RepairPlanEdits;
  estimate: RepairEstimateResponse;
  name: string;
  nameTouched: boolean;
  levelsOpen: boolean;
  planOpenStageId: string | null;
  planDraft: { label: string; sum: string; err: string };
  onNameChange: (name: string, touched: boolean) => void;
  onEditAnswers: () => void;
  onToggleLevels: () => void;
  onSelectSegment: (segmentId: string) => void;
  onPlanChange: (plan: RepairPlanEdits) => void;
  onPlanOpenStage: (stageId: string | null) => void;
  onPlanDraftChange: (draft: { label: string; sum: string; err: string }) => void;
  onResetPlan: () => void;
  condFormOpen: boolean;
  condDraft: { label: string; value: string; kind: string; err: string };
  exclOpen: boolean;
  exclDraft: { text: string; err: string };
  onCondFormOpen: (open: boolean) => void;
  onCondDraftChange: (draft: { label: string; value: string; kind: string; err: string }) => void;
  onExclOpen: (open: boolean) => void;
  onExclDraftChange: (draft: { text: string; err: string }) => void;
  offerCard?: ReactNode;
};

function stageMeta(navigator: RepairNavigatorRef, stageId: string) {
  return navigator.stages.find((s) => s.id === stageId);
}

export function WizardStepPlan({
  calc,
  navigator,
  obj,
  plan,
  estimate,
  name,
  nameTouched,
  levelsOpen,
  planOpenStageId,
  planDraft,
  onNameChange,
  onEditAnswers,
  onToggleLevels,
  onSelectSegment,
  onPlanChange,
  onPlanOpenStage,
  onPlanDraftChange,
  onResetPlan,
  condFormOpen,
  condDraft,
  exclOpen,
  exclDraft,
  onCondFormOpen,
  onCondDraftChange,
  onExclOpen,
  onExclDraftChange,
  offerCard,
}: Props) {
  const cur = estimate.comparison.find((c) => c.id === obj.segment);
  const placeholder = estimate.defaultName || objName(obj, calc.cities, calc.rooms);
  const customLines = obj.custom.filter((c) => c.on);
  const customOnCount = customLines.length;
  const condRowsLive = wizardCondRows(estimate, plan);
  const condSumLive = wizardCondSum(estimate, plan);
  const displayTotal = wizardDisplayTotal(estimate, plan);
  const changed = estimate.planChanged;
  const touched = estimate.planTouched;
  const planBars = estimate.planBars ?? [];
  const maxB = Math.max(...planBars.map((b) => b.total), 1);
  const condOnCount = condRowsLive.filter((c) => c.on && c.sum).length;

  return (
    <div className="rt-plan" data-testid="rt-wiz-plan">
      <div className="rt-plan-head">
        <div>
          <h3 tabIndex={-1}>Расчёт готов: проверьте, что влияет на цену</h3>
          <small>{estimate.objectSummary}</small>
        </div>
        <button type="button" className="btn rt-btn-sm" onClick={onEditAnswers}>
          <RtIconByName name="pencil" /> Изменить ответы
        </button>
      </div>

      <RtField label="Название проекта" className="rt-plan-name">
        <RtInput
          data-testid="rt-wiz-name"
          value={nameTouched ? name : name || placeholder}
          placeholder={placeholder}
          maxLength={80}
          autoComplete="off"
          onChange={(e) => onNameChange(e.target.value, true)}
        />
      </RtField>

      <div className="rt-block rt-levels" data-testid="rt-plan-compare">
        <button
          type="button"
          className={`rt-levelbar${levelsOpen ? " is-open" : ""}`}
          aria-expanded={levelsOpen}
          data-testid="rt-levels-toggle"
          onClick={onToggleLevels}
        >
          <span className="rt-ico">
            <RtIconByName name="layers" />
          </span>
          <span className="rt-levelbar-main">
            <small>Уровень ремонта</small>
            <b>
              {cur?.label ?? estimate.segment} · {moneyShort(cur?.total ?? estimate.total)}
            </b>
            <small>{cur ? `${fmt(cur.perM2)} ₽/м² · ${cur.daysLabel ?? ""}` : ""}</small>
          </span>
          <span className="rt-levelbar-cta">
            {levelsOpen
              ? "Свернуть сравнение"
              : `Сравнить ${estimate.comparison.length} ${pluralLevels(estimate.comparison.length)} и выбрать другой`}
            <RtIconByName name={levelsOpen ? "chevron-up" : "chevron-down"} />
          </span>
        </button>
        {levelsOpen ? (
          <>
            <div className="rt-level-list" data-testid="rt-levels-list" role="radiogroup" aria-label="Уровень ремонта">
              {estimate.comparison.map((c) => {
                const on = c.id === obj.segment;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`rt-level${on ? " is-on" : ""}`}
                    role="radio"
                    aria-checked={on}
                    data-testid={`rt-level-${c.id}`}
                    onClick={() => onSelectSegment(c.id)}
                  >
                    <b>{c.label}</b>
                    <span className="rt-level-m2">{fmt(c.perM2)} ₽/м²</span>
                    <span className="rt-level-days">{c.daysLabel ?? daysRu(c.days)}</span>
                    <span className="rt-level-sum">
                      <strong>{moneyShort(c.total)}</strong>
                      <small>
                        {levelDeltaLabel(cur?.total ?? estimate.total, c.total, on)}
                      </small>
                    </span>
                    <span className="rt-level-mark">{on ? "Выбран" : "Выбрать"}</span>
                  </button>
                );
              })}
            </div>
            <small className="rt-plan-hint">
              Сравнение при тех же ответах, без мебели и техники. Нажмите на строку — расчёт и план
              по этапам пересчитаются.
            </small>
          </>
        ) : null}
      </div>

      <RepairProjectPlanBars
        navigator={navigator}
        plan={plan}
        estimate={estimate}
        planOpenStageId={planOpenStageId}
        planDraft={planDraft}
        onPlanOpenStage={onPlanOpenStage}
        onPlanChange={onPlanChange}
        onPlanDraftChange={onPlanDraftChange}
        onResetPlan={onResetPlan}
        customLines={customLines}
      />

      <WizardPlanConditions
        plan={plan}
        estimate={estimate}
        condFormOpen={condFormOpen}
        condDraft={condDraft}
        exclOpen={exclOpen}
        exclDraft={exclDraft}
        onPlanChange={onPlanChange}
        onCondFormOpen={onCondFormOpen}
        onCondDraftChange={onCondDraftChange}
        onExclOpen={onExclOpen}
        onExclDraftChange={onExclDraftChange}
      />

      <div className="rt-block rt-total" data-testid="rt-plan-total">
        <p className="rt-label">Из чего складывается стоимость</p>
        <div className="rt-plan-rows" data-testid="rt-plan-rows">
          <div>
            <span>Работы</span>
            <b>{formatRub(estimate.works)}</b>
          </div>
          <div>
            <span>Материалы</span>
            <b>{formatRub(estimate.materials)}</b>
          </div>
          {estimate.options ? (
            <div>
              <span>Дополнительные работы ({obj.options.length})</span>
              <b>{formatRub(estimate.options)}</b>
            </div>
          ) : null}
          {estimate.extra ? (
            <div>
              <span>Свои пункты{customOnCount ? ` (${customOnCount})` : ""}</span>
              <b>{formatRub(estimate.extra)}</b>
            </div>
          ) : null}
          {estimate.stageDelta ? (
            <div className="is-own">
              <span>Ваши правки по этапам</span>
              <b>{signRub(estimate.stageDelta)}</b>
            </div>
          ) : null}
          {estimate.condSum ? (
            <div className="is-own">
              <span>Условия объекта ({condOnCount})</span>
              <b>{signRub(condSumLive)}</b>
            </div>
          ) : null}
          <div className="is-reserve">
            <span>Рекомендуемый резерв {estimate.reservePercent} %</span>
            <b>+ {formatRub(estimate.summary?.reserve ?? estimate.reserve)}</b>
          </div>
        </div>
        <details className="rt-plan-more" data-testid="rt-plan-factors">
          <summary>
            Как посчитал калькулятор · {estimate.factors.length} факторов
          </summary>
          <ul className="rt-plan-list">
            {estimate.factors.map((f) => (
              <li key={f}>
                <RtIconByName name="trending-up" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </details>
        <div className="rt-total-bar rt-total-bar--plan-only">
          <div className="rt-total-sum rt-plan-kpis">
            <small>Итоговая стоимость ремонта</small>
            <strong data-testid="rt-plan-sum">{formatRub(displayTotal)}</strong>
            <span>
              {touched
                ? `с вашими правками · по калькулятору ${moneyShort(estimate.total)}`
                : `диапазон ${moneyShort(estimate.min)} – ${moneyShort(estimate.max)}`}{" "}
              · срок {estimate.summary?.durationLabel ?? durationRange(estimate.dmin, estimate.dmax)} ·{" "}
              {fmt(estimate.summary?.perM2 ?? estimate.perM2)} ₽/м²
              {estimate.furniture || estimate.appliance
                ? ` · под ключ с мебелью и техникой ${moneyShort(estimate.summary?.turnkey ?? estimate.turnkey)}`
                : ""}
            </span>
          </div>
          {offerCard}
        </div>
      </div>
    </div>
  );
}