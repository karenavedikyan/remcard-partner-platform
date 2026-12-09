"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectMaterialRequestDeclinedRows } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestDeclinedRows";
import {
  bestLineSumForKey,
  compareReplies,
  compareRowsFromRequest,
  formatReplyCreatedAt,
  formatReplyReadyDays,
  formatReplyVia,
  positionsRu,
  replyCheapest,
  replyFastest,
  type ActiveMaterialReply,
} from "@/lib/repair-projects/material-reply-logic";
import { formatRub } from "@/lib/repair-projects/format";
import type { MaterialRequestDto, PurchaseRow } from "@/lib/repair-projects/purchase-types";

type Props = {
  request: MaterialRequestDto;
  itemsByKey: Map<string, PurchaseRow>;
  canMutate: boolean;
  busy: boolean;
  pickEditing: boolean;
  onPickEditing: (v: boolean) => void;
  expensesHref: string;
  onChoose: (replyId: string) => void;
  onBought: () => void;
};

export function RepairProjectMaterialRequestReplies({
  request,
  itemsByKey,
  canMutate,
  busy,
  pickEditing,
  onPickEditing,
  expensesHref,
  onChoose,
  onBought,
}: Props) {
  const active = useMemo(() => compareReplies(request.replies), [request.replies]);
  const cheapest = useMemo(() => replyCheapest(active), [active]);
  const fastest = useMemo(() => replyFastest(active), [active]);
  const rows = useMemo(
    () =>
      compareRowsFromRequest(
        request.lines,
        new Map(
          [...itemsByKey.entries()].map(([k, v]) => [
            k,
            { title: v.title, qty: v.qty, qtyNumber: v.qtyNumber },
          ]),
        ),
      ),
    [request.lines, itemsByKey],
  );

  const effectivePickId =
    pickEditing && request.status === "chosen" ? null : request.chosenReplyId;
  const picked = active.find((r) => r.id === effectivePickId) ?? null;
  const bought = request.status === "bought";
  const many = active.length > 1;

  if (!active.length) {
    return (
      <div className="rt-rp" data-testid="rt-replies">
        <RepairProjectMaterialRequestDeclinedRows replies={request.replies} />
        <section className="panel rt-rp-empty" data-testid="rt-reply-empty">
          <span className="rt-ico">
            <RtIconByName name="hourglass" />
          </span>
          <h3>Ждём ответы продавцов</h3>
          <p className="muted">
            Продавец укажет цену, наличие и срок по каждой позиции. Ответы появятся здесь,
            уведомление придёт в бот RemCard PROF.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="rt-rp" data-testid="rt-replies">
      <RepairProjectMaterialRequestDeclinedRows replies={request.replies} />
      {picked ? (
        <PickBanner
          reply={picked}
          bought={bought}
          canMutate={canMutate}
          busy={busy}
          expensesHref={expensesHref}
          onPickEditing={onPickEditing}
          onBought={onBought}
        />
      ) : null}

      <div className="rt-rp-cards">
        {active.map((reply) => (
          <ReplyCard
            key={reply.id}
            reply={reply}
            fulfillment={request.fulfillment}
            selected={effectivePickId === reply.id}
            dimOthers={Boolean(effectivePickId)}
            many={many}
            isCheapest={cheapest?.id === reply.id}
            isFastest={fastest?.id === reply.id}
            bought={bought}
            canChoose={canMutate && !bought}
            busy={busy}
            onChoose={() => onChoose(reply.id)}
            onChangePick={() => onPickEditing(true)}
          />
        ))}
      </div>

      <section className="panel stack">
        <div className="rt-tasks-top">
          <div>
            <h3>Цены по позициям</h3>
            <small>
              {positionsRu(rows.length)} · сумма за нужное количество
              {many ? " · лучшая цена выделена" : ""}
            </small>
          </div>
        </div>
        <table className="rt-rp-table" data-testid="rt-reply-table">
          <thead>
            <tr>
              <th>Позиция</th>
              {active.map((reply) => (
                <th
                  key={reply.id}
                  className={effectivePickId === reply.id ? "is-on" : undefined}
                >
                  {reply.sellerName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th scope="row">
                  <b>{row.title}</b>
                  <small>{row.qtyLabel}</small>
                </th>
                {active.map((reply) => (
                  <ReplyCell
                    key={reply.id}
                    reply={reply}
                    rowKey={row.key}
                    selected={effectivePickId === reply.id}
                    highlight={
                      many && bestLineSumForKey(active, row.key) ===
                      reply.lines.find((l) => l.key === row.key && l.stock !== "no")?.sum
                    }
                  />
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            {request.fulfillment === "delivery" ? (
              <tr>
                <th scope="row">Доставка</th>
                {active.map((reply) => (
                  <td
                    key={reply.id}
                    className={effectivePickId === reply.id ? "is-on" : undefined}
                    data-l={reply.sellerName}
                  >
                    <span>
                      <b>{reply.deliveryRub ? formatRub(reply.deliveryRub) : "бесплатно"}</b>
                    </span>
                  </td>
                ))}
              </tr>
            ) : null}
            <tr className="is-total">
              <th scope="row">Итого</th>
              {active.map((reply) => (
                <td
                  key={reply.id}
                  className={effectivePickId === reply.id ? "is-on" : undefined}
                  data-l={reply.sellerName}
                >
                  <span>
                    <b>{formatRub(reply.totals.total)}</b>
                  </span>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </section>

      <small>
        Цены, наличие и срок указал продавец. RemCard не продаёт и не принимает оплату: заказ вы
        подтверждаете у продавца напрямую.
      </small>
    </div>
  );
}

function PickBanner({
  reply,
  bought,
  canMutate,
  busy,
  expensesHref,
  onPickEditing,
  onBought,
}: {
  reply: ActiveMaterialReply;
  bought: boolean;
  canMutate: boolean;
  busy: boolean;
  expensesHref: string;
  onPickEditing: (v: boolean) => void;
  onBought: () => void;
}) {
  const miss = reply.totals.positions - reply.totals.inStock;
  return (
    <div className="rt-kpcard rt-rp-pick" data-testid="rt-reply-pick">
      <span className="rt-ico">
        <RtIconByName name={bought ? "circle-check" : "handshake"} />
      </span>
      <div>
        <strong>
          {bought ? "Куплено" : "Выбран продавец"}: {reply.sellerName} · {formatRub(reply.totals.total)}
        </strong>
        <small>
          {bought
            ? `Расход внесён в этап, ${positionsRu(reply.totals.inStock)} отмечены купленными.${
                miss ? ` Осталось купить: ${positionsRu(miss)}.` : ""
              }`
            : `Подтвердите заказ у продавца. Оплата — напрямую продавцу, RemCard деньги не принимает.${
                miss
                  ? ` Нет в наличии: ${positionsRu(miss)} — останутся в списке покупок.`
                  : ""
              }`}
        </small>
      </div>
      {bought ? (
        <Link href={expensesHref} className="btn" data-testid="rt-reply-expenses">
          Расходы этапа
        </Link>
      ) : canMutate ? (
        <RtButton
          type="button"
          variant="primary"
          disabled={busy}
          data-testid="rt-reply-bought"
          onClick={() => onBought()}
        >
          <RtIconByName name="check" />
          Куплено — внести в расходы
        </RtButton>
      ) : null}
      {!bought && canMutate ? (
        <RtButton
          type="button"
          variant="ghost"
          className="rt-btn-sm"
          data-testid="rt-reply-unpick"
          onClick={() => onPickEditing(true)}
        >
          Изменить выбор
        </RtButton>
      ) : null}
    </div>
  );
}

function ReplyCard({
  reply,
  fulfillment,
  selected,
  dimOthers,
  many,
  isCheapest,
  isFastest,
  bought,
  canChoose,
  busy,
  onChoose,
  onChangePick,
}: {
  reply: ActiveMaterialReply;
  fulfillment: MaterialRequestDto["fulfillment"];
  selected: boolean;
  dimOthers: boolean;
  many: boolean;
  isCheapest: boolean;
  isFastest: boolean;
  bought: boolean;
  canChoose: boolean;
  busy: boolean;
  onChoose: () => void;
  onChangePick: () => void;
}) {
  const tags = (
    <>
      {many && isCheapest ? <span className="rt-rp-tag is-good">Лучшая цена</span> : null}
      {many && isFastest ? <span className="rt-rp-tag">Быстрее всех</span> : null}
    </>
  );

  return (
    <article
      className={`rt-rp-card${selected ? " is-on" : ""}${dimOthers && !selected ? " is-off" : ""}`}
      data-testid="rt-reply-card"
    >
      <div className="rt-rp-top">
        <strong>{reply.sellerName}</strong>
        <small>
          {formatReplyVia(reply.via)} · {formatReplyCreatedAt(reply.createdAt)}
        </small>
      </div>
      <p className="rt-rp-sum">
        <span>
          <strong>{formatRub(reply.totals.total)}</strong>
          {tags}
        </span>
        <small>
          {fulfillment !== "delivery"
            ? "самовывоз"
            : reply.deliveryRub
              ? `с доставкой ${formatRub(reply.deliveryRub)}`
              : "доставка бесплатно"}
        </small>
      </p>
      <ul className="rt-rp-facts">
        <li className={reply.totals.inStock === reply.totals.positions ? "is-ok" : "is-warn"}>
          <RtIconByName
            name={reply.totals.inStock === reply.totals.positions ? "circle-check" : "triangle-alert"}
          />
          В наличии {reply.totals.inStock} из {reply.totals.positions}
        </li>
        <li>
          <RtIconByName name={fulfillment === "delivery" ? "truck" : "store"} />
          {fulfillment === "delivery" ? "Привезут" : "Можно забрать"}{" "}
          {formatReplyReadyDays(reply.readyDays)}
        </li>
      </ul>
      {reply.note ? <p className="rt-rp-note">«{reply.note}»</p> : null}
      {bought ? (
        selected ? (
          <span className="rt-buy-in">
            <RtIconByName name="check" /> Куплено здесь
          </span>
        ) : null
      ) : selected ? (
        <RtButton
          type="button"
          variant="ghost"
          disabled={busy}
          data-testid="rt-reply-unpick"
          onClick={onChangePick}
        >
          Изменить выбор
        </RtButton>
      ) : canChoose ? (
        <RtButton
          type="button"
          variant={isCheapest && !dimOthers ? "primary" : "default"}
          disabled={busy || dimOthers}
          data-testid="rt-reply-choose"
          onClick={onChoose}
        >
          Выбрать
        </RtButton>
      ) : null}
    </article>
  );
}

function ReplyCell({
  reply,
  rowKey,
  selected,
  highlight,
}: {
  reply: ActiveMaterialReply;
  rowKey: string;
  selected: boolean;
  highlight: boolean;
}) {
  const line = reply.lines.find((l) => l.key === rowKey);
  if (!line || line.stock === "no") {
    return (
      <td className={`is-no${selected ? " is-on" : ""}`} data-l={reply.sellerName}>
        <span>нет в наличии</span>
      </td>
    );
  }
  return (
    <td
      className={`${highlight ? "is-best" : ""}${selected ? " is-on" : ""}`}
      data-l={reply.sellerName}
    >
      <span>
        <b>{formatRub(line.sum)}</b>
        {line.stock === "sub" ? <small>замена{line.sub ? `: ${line.sub}` : ""}</small> : null}
      </span>
    </td>
  );
}