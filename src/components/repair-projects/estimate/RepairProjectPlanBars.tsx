"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtDeferredInput } from "@/components/repair-projects/RtDeferredInput";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
import {
  daysRu,
  formatRub,
  moneyShort,
  pluralCustomItems,
} from "@/lib/repair-projects/format";
import type {
  RepairEstimateResponse,
  RepairNavigatorRef,
  RepairPlanEdits,
} from "@/lib/repair-projects/wizard-types";

function stageMeta(navigator: RepairNavigatorRef, stageId: string) {
  return navigator.stages.find((s) => s.id === stageId);
}

export type RepairProjectPlanBarsProps = {
  navigator: RepairNavigatorRef;
  plan: RepairPlanEdits;
  estimate: RepairEstimateResponse;
  planOpenStageId: string | null;
  planDraft: { label: string; sum: string; err: string };
  locked?: boolean;
  onPlanOpenStage: (stageId: string | null) => void;
  onPlanChange: (plan: RepairPlanEdits) => void;
  onPlanDraftChange: (draft: { label: string; sum: string; err: string }) => void;
  onResetPlan?: () => void;
  customLines?: Array<{
    id: string;
    label: string;
    sum: number;
    mode?: "m2" | "sum";
    perM2?: number;
  }>;
};

export function RepairProjectPlanBars({
  navigator,
  plan,
  estimate,
  planOpenStageId,
  planDraft,
  locked = false,
  onPlanOpenStage,
  onPlanChange,
  onPlanDraftChange,
  onResetPlan,
  customLines = [],
}: RepairProjectPlanBarsProps) {
  const changed = estimate.planChanged;
  const planBars = estimate.planBars ?? [];
  const maxB = Math.max(...planBars.map((b) => b.total), 1);
  const displayTotal = estimate.displayTotal;
  return (
    <div className="rt-block">
      <div className="rt-levels-head">
        <p className="rt-label">Этапы и суммы · {planBars.length} этапов</p>
        {changed && !locked ? (
          <button type="button" className="linkbtn" data-testid="rt-plan-reset" onClick={onResetPlan}>
            Вернуть расчёт калькулятора
          </button>
        ) : (
          <small>«Изменить» — своя сумма этапа и пункты, которые не учёл калькулятор</small>
        )}
      </div>
      <ol className={`rt-planbars${locked ? " is-locked" : ""}`} data-testid="rt-plan-stages">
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
              {locked ? null : (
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
              )}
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
                <small>
                  {c.mode === "m2" && c.perM2 != null
                    ? `${c.perM2.toLocaleString("ru-RU")} ₽/м² · свой пункт`
                    : "свой пункт ко всему ремонту"}
                </small>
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

  );
}
