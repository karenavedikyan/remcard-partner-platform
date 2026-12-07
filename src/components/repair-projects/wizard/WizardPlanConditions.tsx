"use client";

import { useMemo } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtDeferredInput } from "@/components/repair-projects/RtDeferredInput";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
import { fmt, signRub } from "@/lib/repair-projects/format";
import type {
  RepairEstimateResponse,
  RepairPlanEdits,
} from "@/lib/repair-projects/wizard-types";

const COND_KIND_OPTIONS = [
  ["add-rub", "Надбавка, ₽"],
  ["add-pct", "Надбавка, % к работам"],
  ["off-rub", "Скидка, ₽"],
  ["off-pct", "Скидка, %"],
] as const;

type Props = {
  plan: RepairPlanEdits;
  estimate: RepairEstimateResponse;
  condFormOpen: boolean;
  condDraft: { label: string; value: string; kind: string; err: string };
  exclOpen: boolean;
  exclDraft: { text: string; err: string };
  onPlanChange: (plan: RepairPlanEdits) => void;
  onCondFormOpen: (open: boolean) => void;
  onCondDraftChange: (draft: { label: string; value: string; kind: string; err: string }) => void;
  onExclOpen: (open: boolean) => void;
  onExclDraftChange: (draft: { text: string; err: string }) => void;
};

function condUnitLabel(unit: "rub" | "pct", off?: boolean) {
  return unit === "pct" ? (off ? "% от стоимости" : "% к работам") : "₽";
}

export function WizardPlanConditions({
  plan,
  estimate,
  condFormOpen,
  condDraft,
  exclOpen,
  exclDraft,
  onPlanChange,
  onCondFormOpen,
  onCondDraftChange,
  onExclOpen,
  onExclDraftChange,
}: Props) {
  const rows = useMemo(() => {
    const base = estimate.condRows ?? [];
    return base.map((c) => {
      if (c.own) return c;
      const over = plan.conds[c.id];
      if (!over) return c;
      return { ...c, on: over.on, value: over.value, unit: over.unit, off: over.off };
    });
  }, [estimate.condRows, plan.conds]);
  const on = rows.filter((c) => c.on);
  const sum = rows.reduce((a, c) => a + (c.on ? c.sum : 0), 0);
  const exclusions = estimate.exclRows ?? [];
  const exOn = exclusions.filter((x) =>
    x.own ? true : x.on && !plan.exclOff.includes(x.text),
  ).length;

  return (
    <div className="rt-block rt-conds" data-testid="rt-conds">
      <div className="rt-levels-head">
        <p className="rt-label">Условия объекта, которые влияют на цену</p>
        <small data-testid="rt-conds-sum">
          {on.length ? `Учтено ${on.length}: ${signRub(sum)}` : "Отметьте, что есть на этом объекте"}
        </small>
      </div>
      <div className="rt-cond-list">
        {rows.map((c) => (
          <div
            key={c.id}
            className={`rt-cond${c.on ? " is-on" : ""}${c.off ? " is-off" : ""}`}
            data-testid="rt-cond"
            data-rt-cond-row={c.id}
          >
            {c.own ? (
              <span className="rt-reco-check">
                <RtIconByName name="check" />
              </span>
            ) : (
              <input
                type="checkbox"
                id={`rt-cond-${c.id}`}
                checked={c.on}
                onChange={(e) =>
                  onPlanChange({
                    ...plan,
                    conds: {
                      ...plan.conds,
                      [c.id]: {
                        id: c.id,
                        on: e.target.checked,
                        value: c.value,
                        unit: c.unit,
                        off: c.off,
                      },
                    },
                  })
                }
              />
            )}
            <label className="rt-cond-name" htmlFor={c.own ? undefined : `rt-cond-${c.id}`}>
              <b>{c.label}</b>
              <small>{c.own ? "ваше условие" : c.hint}</small>
            </label>
            <span className="rt-cond-val">
              <RtDeferredInput
                type="text"
                className="rt-num"
                inputMode="decimal"
                inputKey={c.id}
                value={fmt(c.value)}
                aria-label={`Значение: ${c.label ?? c.id}`}
                onValueChange={(raw) => {
                  const value = Number(raw.replace(/\s/g, "")) || 0;
                  onPlanChange({
                    ...plan,
                    conds: {
                      ...plan.conds,
                      [c.id]: {
                        id: c.id,
                        on: c.on,
                        value,
                        unit: c.unit,
                        off: c.off,
                      },
                    },
                  });
                }}
              />
              <i>{condUnitLabel(c.unit, c.off)}</i>
            </span>
            <b className="rt-cond-sum">{c.on ? signRub(c.sum) : <span>{signRub(c.would)}</span>}</b>
            {c.own ? (
              <button
                type="button"
                className="rt-pick-del"
                aria-label={`Удалить условие «${c.label}»`}
                onClick={() =>
                  onPlanChange({
                    ...plan,
                    condsOwn: plan.condsOwn.filter((x) => x.id !== c.id),
                  })
                }
              >
                <RtIconByName name="trash-2" />
              </button>
            ) : (
              <span className="rt-cond-pad" />
            )}
          </div>
        ))}
      </div>

      {!condFormOpen ? (
        <button
          type="button"
          className="rt-addline"
          data-testid="rt-cond-form"
          onClick={() => onCondFormOpen(true)}
        >
          <RtIconByName name="plus" /> Своё условие
        </button>
      ) : (
        <div className="rt-reco-add" data-testid="rt-cond-add">
          <p className="rt-label">Своё условие</p>
          <div className="rt-custom-form rt-cond-form">
            <RtField label="Что учесть">
              <RtInput
                data-testid="rt-cond-own-label"
                value={condDraft.label}
                maxLength={60}
                onChange={(e) => onCondDraftChange({ ...condDraft, label: e.target.value, err: "" })}
              />
            </RtField>
            <RtField label="Как считать">
              <select
                data-testid="rt-cond-own-kind"
                value={condDraft.kind}
                onChange={(e) => onCondDraftChange({ ...condDraft, kind: e.target.value, err: "" })}
              >
                {COND_KIND_OPTIONS.map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </RtField>
            <RtField label="Значение">
              <RtInput
                className="rt-num"
                data-testid="rt-cond-own-value"
                value={condDraft.value}
                inputMode="decimal"
                onChange={(e) => onCondDraftChange({ ...condDraft, value: e.target.value, err: "" })}
              />
            </RtField>
            <RtButton
              type="button"
              data-testid="rt-cond-own-add"
              onClick={() => {
                const label = condDraft.label.trim();
                const value = Number(condDraft.value.replace(/\s/g, "")) || 0;
                if (!label || value <= 0) {
                  onCondDraftChange({ ...condDraft, err: "Укажите название и значение" });
                  return;
                }
                const kind = COND_KIND_OPTIONS.find(([k]) => k === condDraft.kind) ?? COND_KIND_OPTIONS[0];
                const off = condDraft.kind.startsWith("off");
                const unit: "rub" | "pct" = condDraft.kind.endsWith("pct") ? "pct" : "rub";
                onPlanChange({
                  ...plan,
                  condsOwn: [
                    ...plan.condsOwn,
                    {
                      id: `co-${Date.now()}`,
                      label,
                      on: true,
                      value,
                      unit,
                      off,
                      own: true,
                    },
                  ],
                });
                onCondFormOpen(false);
                onCondDraftChange({ label: "", value: "", kind: "add-rub", err: "" });
              }}
            >
              <RtIconByName name="plus" /> Добавить
            </RtButton>
          </div>
          {condDraft.err ? (
            <p className="field-error" role="alert">
              {condDraft.err}
            </p>
          ) : null}
        </div>
      )}

      <div className="rt-excl" data-testid="rt-excl">
        <button
          type="button"
          className="rt-exclbar"
          data-testid="rt-excl-toggle"
          aria-expanded={exclOpen}
          onClick={() => onExclOpen(!exclOpen)}
        >
          <RtIconByName name="ban" />
          <span>
            <b>Не входит в стоимость · {exOn}</b>
            <small>Попадёт в коммерческое предложение</small>
          </span>
          <RtIconByName name={exclOpen ? "chevron-up" : "chevron-down"} />
        </button>
        {exclOpen ? (
          <>
            <div className="rt-excl-list">
              {exclusions.map((x, k) =>
                x.own ? (
                  <span key={`own-${k}`} className="rt-excl-item is-on is-own" data-testid="rt-excl-item">
                    <span className="rt-reco-check">
                      <RtIconByName name="check" />
                    </span>
                    <span>{x.text}</span>
                    <button
                      type="button"
                      className="rt-excl-del"
                      aria-label={`Удалить «${x.text}»`}
                      onClick={() =>
                        onPlanChange({
                          ...plan,
                          exclOwn: plan.exclOwn.filter((t) => t !== x.text),
                        })
                      }
                    >
                      <RtIconByName name="x" />
                    </button>
                  </span>
                ) : (
                  <label
                    key={`ex-${k}`}
                    className={`rt-excl-item${x.on ? " is-on" : ""}`}
                    data-testid="rt-excl-item"
                  >
                    <input
                      type="checkbox"
                      checked={x.on && !plan.exclOff.includes(x.text)}
                      onChange={(e) => {
                        const text = x.text;
                        const off = plan.exclOff;
                        onPlanChange({
                          ...plan,
                          exclOff: e.target.checked
                            ? off.filter((t) => t !== text)
                            : [...off, text],
                        });
                      }}
                    />
                    <span>{x.text}</span>
                  </label>
                ),
              )}
            </div>
            <div className="rt-excl-form">
              <RtField label="Добавить пункт">
                <RtInput
                  data-testid="rt-excl-own"
                  value={exclDraft.text}
                  maxLength={80}
                  onChange={(e) => onExclDraftChange({ text: e.target.value, err: "" })}
                />
              </RtField>
              <RtButton
                type="button"
                data-testid="rt-excl-add"
                onClick={() => {
                  const text = exclDraft.text.trim();
                  if (!text) {
                    onExclDraftChange({ text: "", err: "Введите текст" });
                    return;
                  }
                  onPlanChange({
                    ...plan,
                    exclOwn: [...plan.exclOwn, text],
                  });
                  onExclDraftChange({ text: "", err: "" });
                }}
              >
                <RtIconByName name="plus" /> Добавить
              </RtButton>
            </div>
            {exclDraft.err ? (
              <p className="field-error" role="alert">
                {exclDraft.err}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}