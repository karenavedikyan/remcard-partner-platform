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
import { WizardPlanConditions } from "@/components/repair-projects/wizard/WizardPlanConditions";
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
}: Props) {
  const cur = estimate.comparison.find((c) => c.id === obj.segment);
  const placeholder = estimate.defaultName || objName(obj, calc.cities, calc.rooms);
  const customLines = obj.custom.filter((c) => c.on);
  const customOnCount = customLines.length;
  const displayTotal = estimate.displayTotal;
  const changed = estimate.planChanged;
  const touched = estimate.planTouched;
  const planBars = estimate.planBars ?? [];
  const maxB = Math.max(...planBars.map((b) => b.total), 1);
  const condOnCount = (estimate.condRows ?? []).filter((c) => c.on && c.sum).length;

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

      <div className="rt-block">
        <div className="rt-levels-head">
          <p className="rt-label">Этапы и суммы · {planBars.length} этапов</p>
          {changed ? (
            <button type="button" className="linkbtn" data-testid="rt-plan-reset" onClick={onResetPlan}>
              Вернуть расчёт калькулятора
            </button>
          ) : (
            <small>«Изменить» — своя сумма этапа и пункты, которые не учёл калькулятор</small>
          )}
        </div>
        <ol className="rt-planbars" data-testid="rt-plan-stages">
          {planBars.map((bar, k) => {
            const own = bar.own;
            const items = bar.items ?? plan.items[bar.id] ?? [];
            const base = plan.own[bar.id] ?? bar.base;
            const lineTotal = bar.total;
            const on = planOpenStageId === bar.id;
            const itemsSum = items.reduce((acc, item) => acc + item.sum, 0);
            const hasOwnSum = Object.prototype.hasOwnProperty.call(plan.own, bar.id);
            return (
              <li
                key={bar.id}
                className={`rt-planbar ${on ? "is-open" : ""} ${own || items.length ? "is-changed" : ""}`}
                data-testid="rt-planbar"
                data-rt-stage={bar.id}
              >
                <span className="rt-ico">
                  <RtIconByName name={bar.icon ?? stageMeta(navigator, bar.id)?.icon ?? "circle"} />
                </span>
                <span className="rt-planbar-name">
                  <strong>
                    {k + 1}. {bar.name ?? stageMeta(navigator, bar.id)?.title}
                  </strong>
                  <small>
                    {[
                      daysRu(bar.days),
                      own ? `своя сумма, по калькулятору ${moneyShort(bar.calcTotal)}` : "",
                      items.length ? `+ ${items.length} ${pluralCustomItems(items.length)}` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
                <span className="rt-planbar-track" aria-hidden="true">
                  <i style={{ width: `${Math.max(3, (lineTotal / maxB) * 100)}%` }} />
                </span>
                <span className="rt-planbar-sum">
                  <strong>{moneyShort(lineTotal)}</strong>
                  <small>{bar.percent} %</small>
                </span>
                <button
                  type="button"
                  className="btn rt-btn-sm rt-planbar-edit"
                  aria-expanded={on}
                  data-testid="rt-plan-edit"
                    onClick={() => {
                    if (on) onPlanOpenStage(null);
                    else onPlanOpenStage(bar.id);
                  }}
                >
                  <RtIconByName name={on ? "check" : "pencil"} />
                  <span>{on ? "Сохранить" : "Изменить"}</span>
                </button>
                {on ? (
                  <div className="rt-planedit" data-testid="rt-plan-editor">
                    <div className="rt-planedit-sum">
                      <RtField label="Сумма этапа, ₽">
                        <RtDeferredInput
                          className="rt-num"
                          inputMode="numeric"
                          inputKey={bar.id}
                          value={String(base)}
                          placeholder={String(bar.calcTotal)}
                          onValueChange={(raw) => {
                            const num = Number(raw.replace(/\s/g, "")) || 0;
                            onPlanChange({
                              ...plan,
                              own: { ...plan.own, [bar.id]: num },
                            });
                          }}
                        />
                      </RtField>
                      <p>
                        Поставьте свою сумму, если считаете иначе. По калькулятору{" "}
                        {formatRub(bar.calcTotal)}: работы {formatRub(bar.work)}, материалы{" "}
                        {formatRub(bar.material)}.
                        {hasOwnSum ? (
                          <>
                            {" "}
                            <button
                              type="button"
                              className="linkbtn"
                              onClick={() => {
                                const { [bar.id]: _omit, ...rest } = plan.own;
                                onPlanChange({ ...plan, own: rest });
                              }}
                            >
                              Вернуть сумму калькулятора
                            </button>
                          </>
                        ) : null}
                      </p>
                    </div>
                    <div className="rt-planedit-items">
                      <p className="rt-label">
                        Свои пункты этапа{items.length ? ` (${items.length})` : ""}
                      </p>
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
                                  [bar.id]: (plan.items[bar.id] ?? []).filter((x) => x.id !== item.id),
                                },
                              })
                            }
                          >
                            <RtIconByName name="x" />
                          </button>
                        </div>
                      ))}
                      <div className="rt-custom-form">
                        <RtField label="Что не учёл калькулятор">
                          <RtInput
                            value={planDraft.label}
                            maxLength={60}
                            placeholder="Например, ниша под технику"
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
                            placeholder="25 000"
                            onChange={(e) =>
                              onPlanDraftChange({ ...planDraft, sum: e.target.value, err: "" })
                            }
                          />
                        </RtField>
                        <RtButton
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
                                [bar.id]: [
                                  ...(plan.items[bar.id] ?? []),
                                  { id: `pi-${Date.now()}`, label, sum },
                                ],
                              },
                            });
                            onPlanDraftChange({ label: "", sum: "", err: "" });
                          }}
                        >
                          <RtIconByName name="plus" />
                          Добавить
                        </RtButton>
                      </div>
                      {planDraft.err ? (
                        <p className="field-error" role="alert">
                          {planDraft.err}
                        </p>
                      ) : null}
                    </div>
                    <div className="rt-planedit-total">
                      <span>
                        {items.length
                          ? `Итого по этапу: ${formatRub(bar.calcTotal)} + свои пункты ${formatRub(itemsSum)}`
                          : "Итого по этапу"}
                      </span>
                      <b>{formatRub(lineTotal)}</b>
                    </div>
                    <div className="rt-planedit-foot">
                      <small>
                        <RtIconByName name="check" />
                        Сумма и пункты попадут в план и в коммерческое предложение.
                      </small>
                      <div className="row">
                        {planBars[k + 1] ? (
                          <RtButton
                            type="button"
                            data-testid="rt-plan-save-next"
                            onClick={() => onPlanOpenStage(planBars[k + 1]!.id)}
                          >
                            Сохранить и к этапу «{planBars[k + 1]!.name ?? stageMeta(navigator, planBars[k + 1]!.id)?.title}»
                          </RtButton>
                        ) : null}
                        <RtButton
                          type="button"
                          variant="primary"
                          data-testid="rt-plan-save"
                          onClick={() => onPlanOpenStage(null)}
                        >
                          <RtIconByName name="check" />
                          Сохранить и закрыть
                        </RtButton>
                      </div>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
          {customLines.map((c) => {
            const pct =
              displayTotal > 0 ? Math.max(1, Math.round((c.sum / displayTotal) * 100)) : 0;
            return (
              <li
                key={c.id}
                className="rt-planbar rt-planbar--custom"
                data-testid="rt-planbar-custom"
              >
                <span className="rt-ico">
                  <RtIconByName name="plus" />
                </span>
                <span className="rt-planbar-name">
                  <strong>{c.label}</strong>
                  <small>свой пункт ко всему ремонту</small>
                </span>
                <span className="rt-planbar-track" aria-hidden="true">
                  <i style={{ width: `${Math.max(3, pct)}%` }} />
                </span>
                <span className="rt-planbar-sum">
                  <strong>{moneyShort(c.sum)}</strong>
                  <small>{pct} %</small>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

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
              <b>{signRub(estimate.condSum)}</b>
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
        </div>
      </div>
    </div>
  );
}