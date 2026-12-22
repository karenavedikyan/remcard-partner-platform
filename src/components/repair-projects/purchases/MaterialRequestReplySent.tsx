"use client";

import { formatReplyReadyDays, formatReplyCreatedAt } from "@/lib/repair-projects/material-reply-logic";
import { formatRub } from "@/lib/repair-projects/format";
import type { MaterialRequestPublicSheetPosition } from "@/lib/repair-projects/purchase-types";
import type { MaterialRequestReplyDto } from "@/lib/repair-projects/purchase-types";
import { RtButton } from "@/components/repair-projects/RtButton";

type Props = {
  positions: MaterialRequestPublicSheetPosition[];
  fulfillment: "delivery" | "pickup";
  reply: MaterialRequestReplyDto;
  canEdit?: boolean;
  onEdit?: () => void;
};

function qtyMultiplier(qty: string | null): number {
  if (!qty?.trim()) return 1;
  return Number(qty.replace(/[^\d.,]/g, "").replace(",", ".")) || 1;
}

export function MaterialRequestReplySent({
  positions,
  fulfillment,
  reply,
  canEdit = false,
  onEdit,
}: Props) {
  const lineByKey = new Map(reply.lines.map((l) => [l.key, l]));

  return (
    <section className="panel stack rt-mr-sent" data-testid="rt-mr-sent">
      <div className="row between">
        <h2>Ваш ответ</h2>
        <span className="small">{formatReplyCreatedAt(reply.createdAt)}</span>
      </div>
      <div className="rt-mr-lines">
        {positions.map((p) => {
          const l = lineByKey.get(p.key);
          const off = !l || l.stock === "no";
          const mult = qtyMultiplier(p.qty);
          const sum = l && !off ? formatRub(Math.round((l.price ?? 0) * mult)) : null;
          return (
            <div key={p.key} className={`rt-mr-line${off ? " is-off" : ""}`}>
              <div className="rt-mr-name">
                <strong>{p.title}</strong>
                <small>
                  {p.qty ?? "—"}
                  {!off && l ? ` × ${formatRub(l.price ?? 0)}` : ""}
                  {l?.stock === "sub" ? ` · замена${l.sub ? `: ${l.sub}` : ""}` : ""}
                </small>
              </div>
              <strong>{off ? "нет в наличии" : sum}</strong>
            </div>
          );
        })}
      </div>
      <dl className="pc-dl">
        <div>
          <dt>В наличии</dt>
          <dd>
            {reply.totals.inStock} из {reply.totals.positions}
          </dd>
        </div>
        {fulfillment === "delivery" ? (
          <div>
            <dt>Доставка</dt>
            <dd>{reply.totals.delivery ? formatRub(reply.totals.delivery) : "бесплатно"}</dd>
          </div>
        ) : null}
        <div>
          <dt>{fulfillment === "delivery" ? "Привезёте" : "Можно забрать"}</dt>
          <dd>{formatReplyReadyDays(reply.readyDays)}</dd>
        </div>
        {reply.note ? (
          <div>
            <dt>Комментарий</dt>
            <dd>{reply.note}</dd>
          </div>
        ) : null}
      </dl>
      <div className="rt-mr-total">
        <span>Итого{fulfillment === "delivery" ? " с доставкой" : ""}</span>
        <strong data-testid="rt-mr-total">{formatRub(reply.totals.total)}</strong>
      </div>
      {canEdit && onEdit ? (
        <div className="rt-mr-actions">
          <RtButton type="button" data-testid="rt-mr-edit" onClick={onEdit}>
            Изменить ответ
          </RtButton>
        </div>
      ) : null}
    </section>
  );
}