"use client";

import { type FormEvent, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  lineDraftPriceNumber,
  MATERIAL_PUBLIC_DECLINE_REASONS,
  materialPublicPriceLabel,
  REPLY_READY_DAY_OPTIONS,
  REPLY_STOCK_OPTIONS,
  validateMaterialReplyLines,
  type PublicReplyLineDraft,
} from "@/lib/repair-projects/material-reply-logic";
import { formatRub } from "@/lib/repair-projects/format";
import type { MaterialRequestPublicSheetPosition } from "@/lib/repair-projects/purchase-types";
import { groupMaterialRequestPositions } from "@/components/repair-projects/purchases/material-request-reply-groups";

export type MaterialRequestReplyFormProps = {
  positions: MaterialRequestPublicSheetPosition[];
  fulfillment: "delivery" | "pickup";
  sellerName: string;
  onSellerNameChange?: (value: string) => void;
  showSellerName?: boolean;
  lines: PublicReplyLineDraft[];
  onLinesChange: (next: PublicReplyLineDraft[]) => void;
  delivery: string;
  onDeliveryChange: (value: string) => void;
  days: string;
  onDaysChange: (value: string) => void;
  note: string;
  onNoteChange: (value: string) => void;
  declineMode: boolean;
  onDeclineModeChange: (value: boolean) => void;
  declineReason: string;
  onDeclineReasonChange: (value: string) => void;
  busy?: boolean;
  error?: string | null;
  editing?: boolean;
  showActions?: boolean;
  onSubmit: (e: FormEvent) => void;
  onCancelEdit?: () => void;
  className?: string;
  testId?: string;
};

function qtyMultiplier(qty: string | null): number {
  if (!qty?.trim()) return 1;
  return Number(qty.replace(/[^\d.,]/g, "").replace(",", ".")) || 1;
}

export function MaterialRequestReplyForm({
  positions,
  fulfillment,
  sellerName,
  onSellerNameChange,
  showSellerName = true,
  lines,
  onLinesChange,
  delivery,
  onDeliveryChange,
  days,
  onDaysChange,
  note,
  onNoteChange,
  declineMode,
  onDeclineModeChange,
  declineReason,
  onDeclineReasonChange,
  busy = false,
  error = null,
  editing = false,
  showActions = true,
  onSubmit,
  onCancelEdit,
  className = "panel stack rt-mr-form",
  testId = "rt-mr-form",
}: MaterialRequestReplyFormProps) {
  const [missIndices, setMissIndices] = useState<ReadonlySet<number>>(() => new Set());
  const [validationError, setValidationError] = useState<string | null>(null);
  const groups = groupMaterialRequestPositions(positions);

  const lineSum = (index: number, draft: PublicReplyLineDraft) => {
    if (draft.stock === "no") return "—";
    const price = Number(draft.price.replace(/\s/g, "").replace(",", ".")) || 0;
    const mult = qtyMultiplier(positions[index]?.qty ?? null);
    return price > 0 ? formatRub(Math.round(price * mult)) : "—";
  };

  const goodsTotal = lines.reduce((sum, draft, i) => {
    if (draft.stock === "no") return sum;
    const price = Number(draft.price.replace(/\s/g, "").replace(",", ".")) || 0;
    return sum + Math.round(price * qtyMultiplier(positions[i]?.qty ?? null));
  }, 0);

  const deliveryNum =
    fulfillment === "delivery" ? Math.max(0, Math.round(Number(delivery.replace(/\s/g, "")) || 0)) : 0;

  const patchLine = (index: number, patch: Partial<PublicReplyLineDraft>) => {
    onLinesChange(lines.map((row, ri) => (ri === index ? { ...row, ...patch } : row)));
    if (missIndices.has(index)) {
      const next = lines[index];
      const merged = { ...next, ...patch };
      const fixed =
        merged.stock === "no" || lineDraftPriceNumber(merged.price) > 0;
      if (fixed) {
        setMissIndices((cur) => {
          const out = new Set(cur);
          out.delete(index);
          return out;
        });
      }
    }
  };

  const sellerOk = !showSellerName || sellerName.trim().length >= 2;

  const displayError = validationError ?? error;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (declineMode) {
      setValidationError(null);
      setMissIndices(new Set());
      onSubmit(e);
      return;
    }
    const check = validateMaterialReplyLines(lines);
    if (!check.ok) {
      setValidationError(check.message);
      setMissIndices(new Set(check.missIndices));
      const first = check.missIndices[0];
      if (first != null) {
        const el = document.querySelector(`[data-testid="rt-mr-price-${first}"]`);
        if (el && "scrollIntoView" in el && typeof el.scrollIntoView === "function") {
          el.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      }
      return;
    }
    setValidationError(null);
    setMissIndices(new Set());
    onSubmit(e);
  };

  return (
    <form className={className} data-testid={testId} onSubmit={handleSubmit}>
      <h2>Ваш ответ</h2>
      <p className="small">Укажите цену за единицу и наличие. Сумму по количеству из заявки посчитаем сами.</p>

      {showSellerName ? (
        <label className="field">
          Название продавца
          <input
            required
            minLength={2}
            maxLength={200}
            value={sellerName}
            data-testid="rt-mr-seller"
            onChange={(e) => onSellerNameChange?.(e.target.value)}
            placeholder="Например: Стройбаза Южная"
          />
        </label>
      ) : null}

      {!declineMode
        ? groups.map((g) => (
            <div className="rt-mr-group" key={g.title}>
              <h3>
                {g.title}
                <small>{g.items.length} поз.</small>
              </h3>
              {g.items.map((p) => {
                const index = positions.indexOf(p);
                const draft = lines[index];
                if (!draft) return null;
                const off = draft.stock === "no";
                const miss = missIndices.has(index);
                return (
                  <div
                    key={p.key || p.title}
                    className={`rt-mr-row${off ? " is-off" : ""}${miss ? " is-miss" : ""}`}
                    data-testid={`rt-mr-row-${index}`}
                  >
                    <div className="rt-mr-name">
                      <strong>{p.title}</strong>
                      <small>{p.qty ?? "количество не указано"}</small>
                    </div>
                    <div className="rt-mr-fields">
                      <label className="field rt-mr-price">
                        {materialPublicPriceLabel(p.qty)}
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={9}
                          disabled={off || !showActions}
                          value={draft.price}
                          data-testid={`rt-mr-price-${index}`}
                          onChange={(e) => patchLine(index, { price: e.target.value })}
                        />
                      </label>
                      <label className="field rt-mr-stock">
                        Наличие
                        <select
                          value={draft.stock}
                          disabled={!showActions}
                          data-testid={`rt-mr-stock-${index}`}
                          onChange={(e) =>
                            patchLine(index, {
                              stock: e.target.value as PublicReplyLineDraft["stock"],
                            })
                          }
                        >
                          {REPLY_STOCK_OPTIONS.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="field rt-mr-sum">
                        Сумма
                        <p className="rt-mr-sum-val">
                          <strong data-testid={`rt-mr-sum-${index}`}>{lineSum(index, draft)}</strong>
                        </p>
                      </div>
                    </div>
                    {draft.stock === "sub" ? (
                      <label className="rt-mr-sub field">
                        <span>Чем заменяете</span>
                        <input
                          type="text"
                          maxLength={80}
                          disabled={!showActions}
                          value={draft.sub}
                          data-testid={`rt-mr-sub-${index}`}
                          onChange={(e) => patchLine(index, { sub: e.target.value })}
                        />
                      </label>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))
        : (
          <div className="stack">
            <p className="small">Специалист увидит, что вы не участвуете, и причину.</p>
            <div className="row">
              {MATERIAL_PUBLIC_DECLINE_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className={`rt-chip${declineReason === reason ? " is-on" : ""}`}
                  disabled={!showActions}
                  onClick={() => onDeclineReasonChange(reason)}
                >
                  {reason}
                </button>
              ))}
            </div>
            <label className="field">
              Причина отказа
              <textarea
                rows={2}
                maxLength={200}
                disabled={!showActions}
                value={declineReason}
                onChange={(e) => onDeclineReasonChange(e.target.value)}
              />
            </label>
          </div>
        )}

      {!declineMode ? (
        <div className="rt-mr-terms">
          {fulfillment === "delivery" ? (
            <label className="field">
              Доставка на объект, ₽
              <input
                type="text"
                inputMode="numeric"
                maxLength={7}
                disabled={!showActions}
                value={delivery}
                data-testid="rt-mr-delivery"
                onChange={(e) => onDeliveryChange(e.target.value)}
                placeholder="0 — бесплатно"
              />
            </label>
          ) : null}
          <label className="field">
            {fulfillment === "delivery" ? "Привезёте" : "Можно забрать"}
            <select
              value={days}
              disabled={!showActions}
              data-testid="rt-mr-days"
              onChange={(e) => onDaysChange(e.target.value)}
            >
              {REPLY_READY_DAY_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      {!declineMode ? (
        <label className="field">
          Комментарий специалисту
          <textarea
            rows={2}
            maxLength={300}
            disabled={!showActions}
            value={note}
            data-testid="rt-mr-note"
            onChange={(e) => onNoteChange(e.target.value)}
          />
        </label>
      ) : null}

      {!declineMode ? (
        <div className="rt-mr-total">
          <span>Итого{fulfillment === "delivery" ? " с доставкой" : ""}</span>
          <strong data-testid="rt-mr-total">
            {goodsTotal ? formatRub(goodsTotal + deliveryNum) : "—"}
          </strong>
        </div>
      ) : null}

      {displayError ? (
        <p className="field-error" role="alert">
          {displayError}
        </p>
      ) : null}

      {showActions ? (
        <div className="rt-mr-actions">
          <RtButton
            type="submit"
            variant="primary"
            disabled={busy || !sellerOk}
            data-testid="rt-mr-send"
          >
            <RtIconByName name="send" />
            {declineMode
              ? "Отправить отказ"
              : editing
                ? "Отправить изменённый ответ"
                : "Отправить ответ"}
          </RtButton>
          {editing && onCancelEdit ? (
            <RtButton type="button" disabled={busy} onClick={onCancelEdit}>
              Отмена
            </RtButton>
          ) : (
            <RtButton
              type="button"
              disabled={busy}
              data-testid="rt-mr-decline"
              onClick={() => onDeclineModeChange(!declineMode)}
            >
              {declineMode ? "Отмена" : "Не можем поставить"}
            </RtButton>
          )}
        </div>
      ) : null}
      <small>
        Заявка — запрос цен и наличия, а не заказ. Специалист сравнит ответы продавцов и подтвердит
        заказ у вас напрямую.
      </small>
    </form>
  );
}