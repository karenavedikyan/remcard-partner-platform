"use client";

import Link from "next/link";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { PARTNER_STAGE_ORDERS_HREF } from "@/lib/cabinet-variants/routes";
import { canAdvanceStage, currentTodoLabel } from "@/lib/partner-orders/stages";
import type { PartnerOrderWire } from "@/lib/partner-orders/types";
import { PartnerOrderCard } from "@/components/partner-orders/PartnerOrderCard";
import styles from "./partner-orders.module.css";

type PartnerOrderHomeCardProps = {
  order: PartnerOrderWire;
  variant: CabinetVariant;
  busy?: boolean;
  onAdvance: () => void;
  reference?: Date;
};

export function PartnerOrderHomeCard({
  order,
  variant,
  busy,
  onAdvance,
  reference,
}: PartnerOrderHomeCardProps) {
  const advanceLabel = currentTodoLabel(order) || "Следующий шаг";
  const canAdvance = canAdvanceStage(order);

  return (
    <article className={styles.pipeCardWrap} data-testid="partner-order-home-card">
      <Link href={PARTNER_STAGE_ORDERS_HREF} className={styles.pipeCard}>
        <PartnerOrderCard order={order} variant={variant} reference={reference} />
      </Link>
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