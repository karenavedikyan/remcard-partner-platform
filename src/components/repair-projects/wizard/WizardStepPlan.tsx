"use client";

import { Button } from "@/components/ui/Button";
import { RtLucide } from "@/components/repair-projects/RtLucide";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
import {
  displayCityLabel,
  objName,
} from "@/lib/repair-projects/wizard-mapper";
import {
  daysRu,
  duration,
  durationRange,
  fmt,
  formatRub,
  levelDeltaLabel,
  moneyShort,
  signRub,
} from "@/lib/repair-projects/format";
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
}: Props) {
  const cur = estimate.comparison.find((c) => c.id === obj.segment);
  const placeholder = objName(obj, calc.cities);
  const cityLabel = displayCityLabel(obj, calc.cities);
  const displayTotal = estimate.displayTotal;
  const changed = estimate.planChanged;

  const breakdownRows = estimate.breakdown.map((b) => {
    const items = plan.items[b.id] ?? [];
    const ownRaw = plan.own[b.id];
    const calculatorTotal = b.total;
    const own = ownRaw != null && ownRaw !== calculatorTotal;
    const base = own ? ownRaw : calculatorTotal;
    return { b, own, base, items, displayTotal: b.total };
  });
  const maxB = Math.max(...breakdownRows.map((r) => r.displayTotal), 1);

  return (
    <div className="rt-plan" data-testid="rt-wiz-plan">
      <div className="rt-plan-head">
        <div>
          <h3 tabIndex={-1}>Расчёт готов: проверьте, что влияет на цену</h3>
          <small>
            {obj.objectType
              ? `${calc.objectTypes.find((t) => t.id === obj.objectType)?.full ?? ""} · ${fmt(obj.area)} м² · ${cityLabel}`
              : cityLabel}
          </small>
        </div>
        <button type="button" className="btn rt-btn-sm" onClick={onEditAnswers}>
          <RtLucide name="pencil" /> Изменить ответы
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
            <RtLucide name="layers" />
          </span>
          <span className="rt-levelbar-main">
            <small>Уровень ремонта</small>
            <b>
              {cur?.label ?? estimate.segment} · {moneyShort(cur?.total ?? estimate.total)}
            </b>
            <small>
              {cur ? `${fmt(cur.perM2)} ₽/м² · ${duration(cur.days)}` : ""}
            </small>
          </span>
          <span className="rt-levelbar-cta">
            {levelsOpen
              ? "Свернуть сравнение"
              : `Сравнить ${estimate.comparison.length} уровней и выбрать другой`}
            <RtLucide name={levelsOpen ? "chevron-up" : "chevron-down"} />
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
                    <span className="rt-level-days">{duration(c.days)}</span>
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

      <div className="rt-block">
        <div className="rt-levels-head">
          <p className="rt-label">
            Этапы и суммы · {estimate.breakdown.length} этапов
          </p>
          {changed ? (
            <button type="button" className="linkbtn" data-testid="rt-plan-reset" onClick={onResetPlan}>
              Вернуть расчёт калькулятора
            </button>
          ) : (
            <small>«Изменить» — своя сумма этапа и пункты, которые не учёл калькулятор</small>
          )}
        </div>
        <ol className="rt-planbars" data-testid="rt-plan-stages">
          {breakdownRows.map((row, k) => {
            const { b, own, base, items, displayTotal } = row;
            const st = stageMeta(navigator, b.id);
            const on = planOpenStageId === b.id;
            const pct = b.percent;
            return (
              <li
                key={b.id}
                className={`rt-planbar ${on ? "is-open" : ""} ${own || items.length ? "is-changed" : ""}`}
                data-testid="rt-planbar"
                data-rt-stage={b.id}
              >
                <span className="rt-ico">
                  <RtLucide name={st?.icon ?? "circle"} />
                </span>
                <span className="rt-planbar-name">
                  <strong>
                    {k + 1}. {st?.title ?? b.title}
                  </strong>
                  <small>
                    {[daysRu(b.days), own ? `своя сумма, по калькулятору ${moneyShort(b.total)}` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
                <span className="rt-planbar-track" aria-hidden="true">
                  <i style={{ width: `${Math.max(3, (displayTotal / maxB) * 100)}%` }} />
                </span>
                <span className="rt-planbar-sum">
                  <strong>{moneyShort(displayTotal)}</strong>
                  <small>{pct} %</small>
                </span>
                <button
                  type="button"
                  className="btn rt-btn-sm rt-planbar-edit"
                  aria-expanded={on}
                  data-testid="rt-plan-edit"
                  onClick={() => {
                    if (on) onPlanOpenStage(null);
                    else onPlanOpenStage(b.id);
                  }}
                >
                  <RtLucide name={on ? "check" : "pencil"} />
                  <span>{on ? "Сохранить" : "Изменить"}</span>
                </button>
                {on ? (
                  <div className="rt-planedit" data-testid="rt-plan-editor">
                    <a href={`#stage-${b.id}`} id={`stage-${b.id}`} />
                    <div className="rt-planedit-sum">
                      <RtField label="Сумма этапа, ₽">
                        <RtInput
                          className="rt-num"
                          inputMode="numeric"
                          value={String(base)}
                          onChange={(e) => {
                            const raw = Number(e.target.value.replace(/\s/g, "")) || 0;
                            onPlanChange({
                              ...plan,
                              own: { ...plan.own, [b.id]: raw },
                            });
                          }}
                        />
                      </RtField>
                      <p>
                        По калькулятору {formatRub(b.total)}: работы {formatRub(b.work)}, материалы{" "}
                        {formatRub(b.material)}.
                      </p>
                    </div>
                    <div className="rt-planedit-items">
                      <p className="rt-label">Свои пункты этапа</p>
                      {items.map((item) => (
                        <div key={item.id} className="rt-planitem" data-testid="rt-plan-item">
                          <span>{item.label}</span>
                          <b>{formatRub(item.sum)}</b>
                          <button
                            type="button"
                            className="rt-pick-del"
                            aria-label={`Удалить пункт «${item.label}»`}
                            onClick={() =>
                              onPlanChange({
                                ...plan,
                                items: {
                                  ...plan.items,
                                  [b.id]: (plan.items[b.id] ?? []).filter((x) => x.id !== item.id),
                                },
                              })
                            }
                          >
                            <RtLucide name="x" />
                          </button>
                        </div>
                      ))}
                      <div className="rt-custom-form">
                        <RtField label="Что не учёл калькулятор">
                          <RtInput
                            value={planDraft.label}
                            maxLength={60}
                            onChange={(e) =>
                              onPlanDraftChange({ ...planDraft, label: e.target.value, err: "" })
                            }
                          />
                        </RtField>
                        <RtField label="Сумма, ₽">
                          <RtInput
                            className="rt-num"
                            inputMode="numeric"
                            value={planDraft.sum}
                            onChange={(e) =>
                              onPlanDraftChange({ ...planDraft, sum: e.target.value, err: "" })
                            }
                          />
                        </RtField>
                        <Button
                          type="button"
                          data-testid="rt-plan-item-add"
                          onClick={() => {
                            const label = planDraft.label.trim();
                            const sum = Number(planDraft.sum.replace(/\s/g, "")) || 0;
                            if (!label || sum <= 0) {
                              onPlanDraftChange({
                                ...planDraft,
                                err: "Укажите название и сумму",
                              });
                              return;
                            }
                            onPlanChange({
                              ...plan,
                              items: {
                                ...plan.items,
                                [b.id]: [
                                  ...(plan.items[b.id] ?? []),
                                  { id: `pi-${Date.now()}`, label, sum },
                                ],
                              },
                            });
                            onPlanDraftChange({ label: "", sum: "", err: "" });
                          }}
                        >
                          Добавить
                        </Button>
                      </div>
                      {planDraft.err ? (
                        <p className="field-error" role="alert">
                          {planDraft.err}
                        </p>
                      ) : null}
                    </div>
                    <div className="rt-planedit-total">
                      <span>Итого по этапу</span>
                      <b>{formatRub(displayTotal)}</b>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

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
              <span>Свои пункты</span>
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
              <span>Условия объекта</span>
              <b>{signRub(estimate.condSum)}</b>
            </div>
          ) : null}
          <div className="is-reserve">
            <span>Рекомендуемый резерв {estimate.reservePercent} %</span>
            <b>+ {formatRub(estimate.reserve)}</b>
          </div>
        </div>
        <details className="rt-plan-more" data-testid="rt-plan-factors">
          <summary>
            Как посчитал калькулятор · {estimate.factors.length} факторов
          </summary>
          <ul className="rt-plan-list">
            {estimate.factors.map((f) => (
              <li key={f}>
                <RtLucide name="trending-up" />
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
              {changed
                ? `с вашими правками · по калькулятору ${moneyShort(estimate.total)}`
                : `диапазон ${moneyShort(estimate.min)} – ${moneyShort(estimate.max)}`}{" "}
              · срок {durationRange(estimate.dmin, estimate.dmax)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}