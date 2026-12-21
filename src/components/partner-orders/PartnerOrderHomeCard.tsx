"use client";

import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { canAdvanceStage, currentTodoLabel } from "@/lib/partner-orders/stages";
import type { PartnerOrderWire } from "@/lib/partner-orders/types";
import { formatRub } from "@/lib/repair-projects/format";
import { PartnerOrderStepper } from "@/components/partner-orders/PartnerOrderStepper";
import styles from "./partner-orders.module.css";

type PartnerOrderHomeCardProps = {
  order: PartnerOrderWire;
  variant: CabinetVariant;
  busy?: boolean;
  onAdvance: () => void;
};

export function PartnerOrderHomeCard({ order, variant, busy, onAdvance }: PartnerOrderHomeCardProps) {
  const advanceLabel = currentTodoLabel(order) || "Следующий шаг";
  const canAdvance = canAdvanceStage(order);

  return (
    <article className={styles.panel} data-testid="partner-order-home-card">
      <div className={styles.cardTop}>
        <h3 className={styles.cardTitle}>{order.title}</h3>
        <span className={styles.cardNumber}>№ {order.number}</span>
      </div>
      <p className={styles.cardClient}>{order.clientName}</p>
      <p className={styles.cardMeta}>{order.address}</p>
      <div className={styles.cardMoney} data-testid="partner-order-card-money">
        <span>Сумма {formatRub(order.sumRub)}</span>
        <span>Оплачено {formatRub(order.paidRub)}</span>
      </div>
      <PartnerOrderStepper order={order} variant={variant} compact />
      {canAdvance ? (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primaryAction}
            disabled={busy}
            onClick={onAdvance}
            data-testid="partner-order-home-advance"
          >
            {advanceLabel}
          </button>
        </div>
      ) : null}
    </article>
  );
}