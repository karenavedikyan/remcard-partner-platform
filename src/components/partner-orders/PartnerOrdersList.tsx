"use client";

import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { formatVisitDayKey } from "@/lib/partner-orders/calendar";
import { PartnerOrdersWeekStrip } from "@/components/partner-orders/PartnerOrdersWeekStrip";
import type { PartnerOrderListFilter, PartnerOrderWire } from "@/lib/partner-orders/types";
import { pluralRu } from "@/lib/repair-projects/format";
import { formatRub } from "@/lib/repair-projects/format";
import { PartnerOrderStepper } from "@/components/partner-orders/PartnerOrderStepper";
import styles from "./partner-orders.module.css";

type PartnerOrdersListProps = {
  variant: CabinetVariant;
  items: PartnerOrderWire[];
  filter: PartnerOrderListFilter;
  onFilterChange: (filter: PartnerOrderListFilter) => void;
  visitDay: Date | null;
  onVisitDayChange: (day: Date | null) => void;
  onOpenOrder: (id: string) => void;
  onCreate: () => void;
  loading?: boolean;
};

const FILTER_LABELS: Record<PartnerOrderListFilter, string> = {
  open: "В работе",
  closed: "Закрытые",
  all: "Все",
};

export function PartnerOrdersList({
  variant,
  items,
  filter,
  onFilterChange,
  visitDay,
  onVisitDayChange,
  onOpenOrder,
  onCreate,
  loading,
}: PartnerOrdersListProps) {
  const itemWord = variant.item ?? ["заказ", "заказа", "заказов"];

  return (
    <section aria-labelledby="partner-orders-heading" data-testid="partner-orders-list">
      <div className={styles.toolbar}>
        <div className={styles.filterGroup} role="group" aria-label="Фильтр заказов">
          {(Object.keys(FILTER_LABELS) as PartnerOrderListFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              className={styles.filterBtn}
              aria-pressed={filter === key}
              onClick={() => onFilterChange(key)}
            >
              {FILTER_LABELS[key]}
            </button>
          ))}
        </div>
        <button type="button" className={styles.primaryAction} onClick={onCreate} data-testid="partner-orders-create">
          {variant.main[1]}
        </button>
      </div>

      {variant.muted ? <p className={styles.mutedNote}>{variant.muted}</p> : null}

      <PartnerOrdersWeekStrip variant={variant} visitDay={visitDay} onVisitDayChange={onVisitDayChange} />

      {loading ? <p className={styles.mutedNote}>Загрузка…</p> : null}

      {!loading && items.length === 0 ? (
        <p className={styles.empty} data-testid="partner-orders-empty">
          {filter === "closed" ? "Закрытых заказов пока нет." : "Заказов пока нет — создайте первый."}
        </p>
      ) : (
        <ul className={styles.list}>
          {items.map((order) => (
            <li key={order.id}>
              <button
                type="button"
                className={styles.cardBtn}
                data-testid="partner-order-card"
                onClick={() => onOpenOrder(order.id)}
              >
                <div className={styles.cardTop}>
                  <h2 className={styles.cardTitle}>{order.title}</h2>
                  <span className={styles.cardNumber}>№ {order.number}</span>
                </div>
                <p className={styles.cardClient}>{order.clientName}</p>
                <p className={styles.cardMeta}>{order.clientPhone}</p>
                <p className={styles.cardMeta}>{order.address}</p>
                <div className={styles.cardMoney} data-testid="partner-order-card-money">
                  <span>Сумма {formatRub(order.sumRub)}</span>
                  <span>Оплачено {formatRub(order.paidRub)}</span>
                </div>
                <PartnerOrderStepper order={order} variant={variant} compact />
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className={styles.mutedNote} aria-live="polite">
        {items.length}{" "}
        {pluralRu(items.length, itemWord[0], itemWord[1], itemWord[2])}
        {visitDay && variant.week ? ` · ${formatVisitDayKey(visitDay)}` : ""}
      </p>
    </section>
  );
}