"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { PARTNER_STAGE_ORDERS_HREF } from "@/lib/cabinet-variants/routes";
import { fetchPartnerOrders, patchPartnerOrder } from "@/lib/partner-orders/api";
import {
  aggregateOpenOrderMoney,
  homeMainListOrders,
  homeTodayOrders,
} from "@/lib/partner-orders/home-select";
import { currentTodoLabel, waitHint } from "@/lib/partner-orders/stages";
import type { PartnerOrderVariantId, PartnerOrderWire } from "@/lib/partner-orders/types";
import { PartnerOrderHomeCard } from "@/components/partner-orders/PartnerOrderHomeCard";
import { PartnerOrdersMoneySummary } from "@/components/partner-orders/PartnerOrdersMoneySummary";
import { PartnerOrdersWeekStrip } from "@/components/partner-orders/PartnerOrdersWeekStrip";
import { Button } from "@/components/ui/Button";
import poStyles from "@/components/partner-orders/partner-orders.module.css";

type CabinetVariantHomeOrdersProps = {
  variant: CabinetVariant;
  variantId: PartnerOrderVariantId;
  /** Превью / тесты без сети. */
  previewItems?: PartnerOrderWire[];
};

export function CabinetVariantHomeOrders({
  variant,
  variantId,
  previewItems,
}: CabinetVariantHomeOrdersProps) {
  const previewMode = previewItems != null;
  const [items, setItems] = useState<PartnerOrderWire[]>(previewItems ?? []);
  const [visitDay, setVisitDay] = useState<Date | null>(null);
  const [loading, setLoading] = useState(!previewMode);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const todayRef = useMemo(() => new Date(), []);

  const loadList = useCallback(async () => {
    if (previewMode) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPartnerOrders({ filter: "open" });
      setItems(data.items.filter((row) => row.variantId === variantId));
    } catch (caught) {
      const message =
        caught instanceof RemcardApiError
          ? caught.message
          : caught instanceof Error
            ? caught.message
            : "Не удалось загрузить заказы";
      setError(message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [previewMode, variantId]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (previewItems) setItems(previewItems);
  }, [previewItems]);

  const todayRows = useMemo(
    () => homeTodayOrders(items, variant, todayRef),
    [items, variant, todayRef],
  );
  const mainRows = useMemo(
    () => homeMainListOrders(items, visitDay, 3),
    [items, visitDay],
  );
  const money = useMemo(() => aggregateOpenOrderMoney(items), [items]);

  async function advanceOrder(order: PartnerOrderWire) {
    setBusyId(order.id);
    setError(null);
    try {
      if (previewMode) {
        setItems((prev) =>
          prev.map((row) =>
            row.id === order.id ? { ...row, stageIndex: row.stageIndex + 1 } : row,
          ),
        );
        return;
      }
      const res = await patchPartnerOrder(order.id, { stageStep: "next" });
      setItems((prev) => prev.map((row) => (row.id === res.item.id ? res.item : row)));
    } catch (caught) {
      const message =
        caught instanceof RemcardApiError
          ? caught.message
          : caught instanceof Error
            ? caught.message
            : "Не удалось обновить заказ";
      setError(message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className={poStyles.scope} data-testid="cabinet-variant-home-orders">
      {error ? (
        <p className={poStyles.mutedNote} role="alert" data-testid="cabinet-home-orders-error">
          {error}
        </p>
      ) : null}

      <section className={poStyles.panel} aria-labelledby="cabinet-home-today-heading" data-testid="cabinet-home-today">
        <h2 id="cabinet-home-today-heading">Сегодня</h2>
        {loading ? <p className={poStyles.mutedNote}>Загрузка…</p> : null}
        {!loading && todayRows.length === 0 ? (
          <p className={poStyles.mutedNote} data-testid="cabinet-home-today-empty">
            {variant.id === "c4" ? "Открытых заказов пока нет." : "На сегодня выездов нет."}
          </p>
        ) : null}
        <ul className={poStyles.list}>
          {todayRows.map((order) => {
            const todo = currentTodoLabel(order);
            const wait = waitHint(order);
            return (
              <li key={`today-${order.id}`} data-testid="cabinet-home-today-row">
                <p className={poStyles.cardClient}>{order.title}</p>
                <p className={poStyles.cardMeta}>
                  <strong>Что делать:</strong> {todo}
                </p>
                {wait ? (
                  <p className={poStyles.mutedNote} role="status">
                    <strong>Что ждём:</strong> {wait}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <PartnerOrdersWeekStrip variant={variant} visitDay={visitDay} onVisitDayChange={setVisitDay} reference={todayRef} />

      <section className={poStyles.panel} aria-labelledby="cabinet-home-list-heading" data-testid="cabinet-home-main-list">
        <div className={poStyles.cardTop}>
          <h2 id="cabinet-home-list-heading" className={poStyles.cardTitle}>
            {variant.list}
          </h2>
          <Link href={PARTNER_STAGE_ORDERS_HREF} className={poStyles.backBtn} data-testid="cabinet-home-all-orders">
            Все →
          </Link>
        </div>
        {loading ? <p className={poStyles.mutedNote}>Загрузка…</p> : null}
        {!loading && mainRows.length === 0 ? (
          <p className={poStyles.mutedNote} data-testid="cabinet-home-list-empty">
            Заказов пока нет — создайте первый.
          </p>
        ) : null}
        <div className={poStyles.list}>
          {mainRows.map((order) => (
            <PartnerOrderHomeCard
              key={order.id}
              order={order}
              variant={variant}
              busy={busyId === order.id}
              onAdvance={() => void advanceOrder(order)}
            />
          ))}
        </div>
      </section>

      <PartnerOrdersMoneySummary sumRub={money.sumRub} paidRub={money.paidRub} />

      {error ? (
        <div>
          <Button variant="secondary" onClick={() => void loadList()}>
            Обновить заказы
          </Button>
        </div>
      ) : null}
    </div>
  );
}