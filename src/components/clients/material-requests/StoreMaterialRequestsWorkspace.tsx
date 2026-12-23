"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { MaterialRequestReplyForm } from "@/components/repair-projects/purchases/MaterialRequestReplyForm";
import { MaterialRequestReplySent } from "@/components/repair-projects/purchases/MaterialRequestReplySent";
import { MaterialRequestPublicPositionsTable } from "@/components/repair-projects/purchases/MaterialRequestPublicPositionsTable";
import {
  buildPublicMaterialReplyBody,
  formatReplyCreatedAt,
  positionsRu,
  type PublicReplyLineDraft,
} from "@/lib/repair-projects/material-reply-logic";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import {
  fetchOrganizationMaterialRequest,
  fetchOrganizationMaterialRequests,
  postOrganizationMaterialRequestReply,
} from "@/lib/organization-material-requests/api";
import type { OrganizationMaterialRequestListItem } from "@/lib/organization-material-requests/types";
import {
  organizationMaterialRequestReceiveLabel,
  organizationMaterialRequestStatusLabel,
  organizationMaterialRequestStatusTone,
} from "@/lib/organization-material-requests/status";
import { useReportClientsSubview } from "@/components/clients/new-partner-empty/clientsPageChrome";
import type { MaterialRequestReplyDto } from "@/lib/repair-projects/purchase-types";
import styles from "./store-material-requests.module.css";
import "@/components/repair-projects/repair-projects.global.css";

type Props = {
  onCountsChange?: (newCount: number) => void;
  onListEmptyChange?: (empty: boolean) => void;
  /** When set from a combined requests list, render only this detail. */
  detailOnlyId?: string | null;
  onDetailClose?: () => void;
};

function draftsFromSheet(positions: { key: string }[]): PublicReplyLineDraft[] {
  return positions.map((p) => ({
    key: p.key,
    price: "",
    stock: "yes",
    sub: "",
  }));
}

function draftsFromReply(
  positions: { key: string }[],
  reply: MaterialRequestReplyDto,
): PublicReplyLineDraft[] {
  const byKey = new Map(reply.lines.map((l) => [l.key, l]));
  return positions.map((p) => {
    const line = byKey.get(p.key);
    if (!line) return { key: p.key, price: "", stock: "no" as const, sub: "" };
    return {
      key: p.key,
      price: line.stock === "no" ? "" : String(line.price ?? ""),
      stock: line.stock,
      sub: line.sub ?? "",
    };
  });
}

export function StoreMaterialRequestsWorkspace({
  onCountsChange,
  onListEmptyChange,
  detailOnlyId = null,
  onDetailClose,
}: Props) {
  const [listState, setListState] = useState<
    "loading" | "ready" | "error" | "forbidden"
  >("loading");
  const [items, setItems] = useState<OrganizationMaterialRequestListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(detailOnlyId);
  const [detailBusy, setDetailBusy] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [sellerName, setSellerName] = useState("");
  const [lines, setLines] = useState<PublicReplyLineDraft[]>([]);
  const [delivery, setDelivery] = useState("");
  const [days, setDays] = useState("2");
  const [note, setNote] = useState("");
  const [declineMode, setDeclineMode] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [editing, setEditing] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [detail, setDetail] = useState<Awaited<
    ReturnType<typeof fetchOrganizationMaterialRequest>
  > | null>(null);

  useEffect(() => {
    if (detailOnlyId) setSelectedId(detailOnlyId);
  }, [detailOnlyId]);

  const activeDetailId = selectedId ?? detailOnlyId;

  useReportClientsSubview("incoming", Boolean(activeDetailId));

  const reloadList = useCallback(async () => {
    setListState("loading");
    try {
      const res = await fetchOrganizationMaterialRequests();
      setItems(res.items);
      onCountsChange?.(res.newCount);
      setListState("ready");
      if (!detailOnlyId) {
        onListEmptyChange?.(res.items.length === 0);
      }
    } catch (caught) {
      if (caught instanceof RemcardApiError && caught.status === 403) {
        setListState("forbidden");
        return;
      }
      setListState("error");
    }
  }, [detailOnlyId, onCountsChange, onListEmptyChange]);

  useEffect(() => {
    void reloadList();
  }, [reloadList]);

  useEffect(() => {
    if (!activeDetailId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetailBusy(true);
    setDetailError(null);
    setEditing(false);
    setDeclineMode(false);
    setSubmitError(null);
    void (async () => {
      try {
        const [detailRes, org] = await Promise.all([
          fetchOrganizationMaterialRequest(activeDetailId),
          remcardFetch<{ organization?: { name?: string } }>("/api/pro/organization").catch(
            () => ({ organization: undefined }),
          ),
        ]);
        if (cancelled) return;
        setDetail(detailRes);
        const name = org.organization?.name?.trim() ?? "";
        setSellerName(name);
        const positions = detailRes.item.sheet.positions;
        setLines(
          detailRes.item.reply
            ? draftsFromReply(positions, detailRes.item.reply)
            : draftsFromSheet(positions),
        );
        if (detailRes.item.reply) {
          setDelivery(
            detailRes.item.reply.totals.delivery
              ? String(detailRes.item.reply.totals.delivery)
              : "",
          );
          setDays(String(detailRes.item.reply.readyDays ?? 2));
          setNote(detailRes.item.reply.note?.trim() ?? "");
        } else {
          setDelivery("");
          setDays("2");
          setNote("");
        }
      } catch (caught) {
        if (cancelled) return;
        setDetailError(
          caught instanceof RemcardApiError && caught.status === 404
            ? "Заявка недоступна"
            : "Не удалось открыть заявку",
        );
      } finally {
        if (!cancelled) setDetailBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeDetailId]);

  const openDetail = (id: string) => setSelectedId(id);
  const closeDetail = () => {
    setSelectedId(null);
    onDetailClose?.();
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail || !activeDetailId) return;
    const item = detail.item;
    setSubmitBusy(true);
    setSubmitError(null);
    try {
      const body = buildPublicMaterialReplyBody({
        sellerName,
        via: "remcard",
        decline: declineMode,
        declineReason,
        lines,
        delivery,
        days,
        note,
        fulfillment: item.sheet.fulfillment,
      });
      await postOrganizationMaterialRequestReply(activeDetailId, body);
      const refreshed = await fetchOrganizationMaterialRequest(activeDetailId);
      setDetail(refreshed);
      setEditing(false);
      setDeclineMode(false);
      await reloadList();
    } catch (caught) {
      setSubmitError(
        caught instanceof RemcardApiError
          ? caught.body?.error?.trim() || caught.message
          : "Не удалось отправить ответ",
      );
    } finally {
      setSubmitBusy(false);
    }
  };

  if (activeDetailId) {
    const item = detail?.item;
    const sheet = item?.sheet;
    return (
      <div className={styles.detail} data-testid="store-mr-view">
        <Button type="button" variant="text" className={styles.backBtn} onClick={closeDetail}>
          ← Ко всем заявкам
        </Button>
        {detailBusy && !item ? <p className="muted">Загрузка…</p> : null}
        {detailError ? (
          <p className="notice" role="alert">
            {detailError}
          </p>
        ) : null}
        {item && sheet ? (
          <>
            <section className="panel stack">
              <div className={styles.cardHead}>
                <div className={styles.cardMeta}>
                  <h2>Заявка на материалы № {item.number}</h2>
                  <small>от специалиста RemCard</small>
                </div>
                <span
                  className={`pill ${organizationMaterialRequestStatusTone(item.status)}`}
                  data-testid="store-mr-status"
                >
                  {organizationMaterialRequestStatusLabel(item.status)}
                </span>
              </div>
              {item.status === "declined" && item.reply?.declineReason ? (
                <p className="notice">Причина отказа: {item.reply.declineReason}</p>
              ) : null}
            </section>
            {item.chosenForUs && item.status === "chosen" && item.reply ? (
              <div className={styles.banner} data-testid="store-mr-chosen">
                <div>
                  <strong>
                    {item.specialist.name} выбрал ваше предложение ·{" "}
                    {formatRub(item.reply.totals.total)}
                  </strong>
                  <small>
                    Подтвердите заказ со специалистом
                    {item.specialist.phone ? `: ${item.specialist.phone}` : ""}. Оплату принимаете вы
                    напрямую — RemCard деньги не принимает.
                  </small>
                </div>
              </div>
            ) : null}
            <div className={styles.detailGrid}>
              <div className="stack">
                {item.status === "declined" ? (
                  <section className="panel stack" data-testid="store-mr-declined-sheet">
                    <MaterialRequestPublicPositionsTable
                      positions={sheet.positions}
                      heading="h3"
                    />
                  </section>
                ) : null}
                {item.status !== "declined" && item.reply && !editing ? (
                  <MaterialRequestReplySent
                    positions={sheet.positions}
                    fulfillment={sheet.fulfillment}
                    reply={item.reply}
                    canEdit={item.canReply && item.status === "replied"}
                    onEdit={() => {
                      setEditing(true);
                      setLines(draftsFromReply(sheet.positions, item.reply!));
                      setDelivery(
                        item.reply!.totals.delivery ? String(item.reply!.totals.delivery) : "",
                      );
                      setDays(String(item.reply!.readyDays ?? 2));
                      setNote(item.reply!.note?.trim() ?? "");
                    }}
                  />
                ) : item.status !== "declined" && (editing || !item.reply) ? (
                  <MaterialRequestReplyForm
                    positions={sheet.positions}
                    fulfillment={sheet.fulfillment}
                    sellerName={sellerName}
                    onSellerNameChange={setSellerName}
                    showSellerName={false}
                    lines={lines}
                    onLinesChange={setLines}
                    delivery={delivery}
                    onDeliveryChange={setDelivery}
                    days={days}
                    onDaysChange={setDays}
                    note={note}
                    onNoteChange={setNote}
                    declineMode={declineMode}
                    onDeclineModeChange={setDeclineMode}
                    declineReason={declineReason}
                    onDeclineReasonChange={setDeclineReason}
                    busy={submitBusy}
                    error={submitError}
                    editing={editing}
                    showActions={item.canReply}
                    onCancelEdit={() => {
                      setEditing(false);
                      setDeclineMode(false);
                      if (item.reply) {
                        setLines(draftsFromReply(sheet.positions, item.reply));
                      }
                    }}
                    onSubmit={(e) => void onSubmit(e)}
                  />
                ) : null}
              </div>
              <div className="stack">
                <section className="panel stack" data-testid="store-mr-from">
                  <h3>Специалист</h3>
                  <p>
                    <strong>{item.specialist.name}</strong>
                  </p>
                  <dl className="pc-dl rt-mr-dl">
                    <div>
                      <dt>Объект</dt>
                      <dd>
                        {sheet.projectName} · {sheet.stageName}
                      </dd>
                    </div>
                    <div>
                      <dt>Нужно к</dt>
                      <dd>{formatIsoDateRu(sheet.needDate) ?? sheet.needDate ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Получение</dt>
                      <dd>
                        {sheet.fulfillment === "delivery" ? "Доставка на объект" : "Самовывоз"}
                      </dd>
                    </div>
                    {sheet.fulfillment === "delivery" && sheet.deliveryAddress ? (
                      <div>
                        <dt>Адрес</dt>
                        <dd>{sheet.deliveryAddress}</dd>
                      </div>
                    ) : null}
                    <div>
                      <dt>Телефон</dt>
                      <dd>{item.specialist.phone ?? "—"}</dd>
                    </div>
                    {sheet.comment ? (
                      <div>
                        <dt>Комментарий</dt>
                        <dd>{sheet.comment}</dd>
                      </div>
                    ) : null}
                  </dl>
                </section>
              </div>
            </div>
          </>
        ) : null}
      </div>
    );
  }

  if (listState === "loading") {
    return <p className="muted" data-testid="store-mr-list-loading">Загрузка заявок…</p>;
  }
  if (listState === "forbidden") {
    return <p className="notice">Нет доступа к заявкам на материалы.</p>;
  }
  if (listState === "error") {
    return <p className="notice">Не удалось загрузить заявки.</p>;
  }

  if (!items.length) {
    return (
      <p className="muted" data-testid="store-mr-list-empty">
        Пока нет заявок на материалы от специалистов.
      </p>
    );
  }

  return (
    <div className={styles.list} data-testid="store-mr-list">
      {items.map((row) => {
        const sum =
          row.replyTotal != null && row.replyTotal > 0 ? formatRub(row.replyTotal) : null;
        const fresh = row.sellerStatus === "new";
        return (
          <article
            key={row.id}
            className={`${styles.card}${fresh ? ` ${styles.cardFresh}` : ""}`}
            data-testid={`store-mr-card-${row.id}`}
          >
            <div className={styles.cardHead}>
              <div className={styles.cardMeta}>
                <strong>Заявка на материалы № {row.number}</strong>
                <small>
                  {formatReplyCreatedAt(row.sentAt)} · от специалиста RemCard
                </small>
              </div>
              <span
                className={`pill ${organizationMaterialRequestStatusTone(row.sellerStatus)}`}
              >
                {organizationMaterialRequestStatusLabel(row.sellerStatus)}
              </span>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.cardMeta}>
                <span>
                  <b>{row.specialistName}</b> · {row.projectName}
                </span>
                <span className="muted">
                  {positionsRu(row.positionCount)} ·{" "}
                  {organizationMaterialRequestReceiveLabel(row.fulfillment, null)}
                </span>
              </div>
              {sum ? (
                <strong className={styles.cardSum}>{sum}</strong>
              ) : (
                <span className={styles.wait}>ждёт ваших цен</span>
              )}
            </div>
            <Button
              type="button"
              variant={fresh ? "primary" : "secondary"}
              onClick={() => openDetail(row.id)}
            >
              {fresh ? "Открыть и ответить" : "Открыть"}
            </Button>
          </article>
        );
      })}
    </div>
  );
}