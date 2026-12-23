"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { cabinetVariantMainActionHref } from "@/lib/cabinet-variants";
import { PARTNER_STAGE_ORDERS_HREF } from "@/lib/cabinet-variants/routes";
import { fetchPartnerOrders, patchPartnerOrder } from "@/lib/partner-orders/api";
import {
  aggregateOpenOrderMoney,
  homeMainListOrders,
  openPartnerOrders,
} from "@/lib/partner-orders/home-select";
import type { PartnerOrderVariantId, PartnerOrderWire } from "@/lib/partner-orders/types";
import { PartnerOrderHomeCard } from "@/components/partner-orders/PartnerOrderHomeCard";
import { PartnerOrdersMoneySummary } from "@/components/partner-orders/PartnerOrdersMoneySummary";
import { PartnerOrdersWeekStrip } from "@/components/partner-orders/PartnerOrdersWeekStrip";
import { Button } from "@/components/ui/Button";
import { NAV_ICONS } from "@/components/layout/NavIcons";
import { CabinetVariantHomeEmptyStart } from "./CabinetVariantHomeEmptyStart";
import { CabinetVariantHomeNearestCard } from "./CabinetVariantHomeNearestCard";
import { CabinetVariantHomeQuickPins } from "./CabinetVariantHomeQuickPins";
import {
  cabinetVariantHomeTodayTitle,
  isPartnerOrderCabinetHome,
  partnerHomeTodayCount,
  partnerHomeTodayMuted,
  partnerHomeVisitsOnDay,
} from "./cabinet-variant-partner-home";
import poStyles from "@/components/partner-orders/partner-orders.module.css";
import styles from "./SpecialistHomeDashboard.module.css";

type CabinetVariantHomeOrdersProps = {
  variant: CabinetVariant;
  variantId: PartnerOrderVariantId;
  /** Превью / тесты без сети. */
  previewItems?: PartnerOrderWire[];
};

function MainActionIcon({ name }: { name: string }) {
  if (name === "calculator") {
    const Icon = NAV_ICONS.route;
    return <Icon width={20} height={20} />;
  }
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      aria-hidden
    >
      <path d="M5 12h14M12 5v14" />
    </svg>
  );
}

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

  const openCount = useMemo(() => openPartnerOrders(items).length, [items]);
  const todayVisitRows = useMemo(
    () => partnerHomeVisitsOnDay(items, todayRef),
    [items, todayRef],
  );
  const todayCount = useMemo(
    () => partnerHomeTodayCount(variant, items, todayRef),
    [items, variant, todayRef],
  );
  const nearestToday = todayVisitRows[0] ?? null;
  const mainRows = useMemo(
    () => homeMainListOrders(items, visitDay, 3),
    [items, visitDay],
  );
  const money = useMemo(() => aggregateOpenOrderMoney(items), [items]);
  const emptyHome = !loading && openCount === 0;
  const mainHref = cabinetVariantMainActionHref(variant);
  const [mainIcon, mainLabel] = variant.main;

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

  if (!isPartnerOrderCabinetHome(variant)) {
    return null;
  }

  return (
    <div className={poStyles.scope} data-testid="cabinet-variant-home-orders">
      {error ? (
        <p className={poStyles.mutedNote} role="alert" data-testid="cabinet-home-orders-error">
          {error}
        </p>
      ) : null}

      <header className={styles.cvHomeHead} data-testid="cabinet-home-head">
        <h1 className={styles.cvHomeTitle}>{cabinetVariantHomeTodayTitle(todayRef)}</h1>
        <p className={styles.cvHomeMuted} data-testid="cabinet-home-today-muted">
          {loading && !previewMode ? "Загрузка…" : partnerHomeTodayMuted(variant, todayCount)}
        </p>
        <Link
          href={mainHref}
          className={styles.cvHomeMainBtn}
          data-testid="cabinet-variant-home-main"
        >
          <MainActionIcon name={mainIcon} />
          <span>{mainLabel}</span>
        </Link>
      </header>

      {loading && !previewMode && !emptyHome ? (
        <p className={poStyles.mutedNote}>Загрузка…</p>
      ) : null}

      {emptyHome ? (
        <>
          <CabinetVariantHomeEmptyStart variant={variant} />
          <CabinetVariantHomeQuickPins variant={variant} />
        </>
      ) : (
        <>
          {nearestToday ? (
            <CabinetVariantHomeNearestCard variant={variant} order={nearestToday} />
          ) : null}

          {variant.week ? (
            <PartnerOrdersWeekStrip
              variant={variant}
              visitDay={visitDay}
              onVisitDayChange={setVisitDay}
              reference={todayRef}
            />
          ) : null}

          <section
            className={poStyles.panel}
            aria-labelledby="cabinet-home-list-heading"
            data-testid="cabinet-home-main-list"
          >
            <div className={poStyles.cardTop}>
              <h2 id="cabinet-home-list-heading" className={poStyles.cardTitle}>
                {variant.list}
              </h2>
              <Link href={PARTNER_STAGE_ORDERS_HREF} className={poStyles.backBtn} data-testid="cabinet-home-all-orders">
                Все →
              </Link>
            </div>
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
                  reference={todayRef}
                  busy={busyId === order.id}
                  onAdvance={() => void advanceOrder(order)}
                />
              ))}
            </div>
          </section>

          <PartnerOrdersMoneySummary
            sumRub={money.sumRub}
            paidRub={money.paidRub}
            variantId={variantId}
          />

          <CabinetVariantHomeQuickPins variant={variant} />
        </>
      )}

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