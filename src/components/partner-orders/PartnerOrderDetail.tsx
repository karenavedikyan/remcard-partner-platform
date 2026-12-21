"use client";

import Link from "next/link";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { partnerOrderMaterialsStepHref } from "@/lib/partner-orders/materials-step";
import {
  canAdvanceStage,
  canRetreatStage,
  currentTodoLabel,
} from "@/lib/partner-orders/stages";
import type { PartnerOrderWire } from "@/lib/partner-orders/types";
import { formatRub } from "@/lib/repair-projects/format";
import { PartnerOrderStepper } from "@/components/partner-orders/PartnerOrderStepper";
import styles from "./partner-orders.module.css";

type PartnerOrderDetailProps = {
  order: PartnerOrderWire;
  variant: CabinetVariant;
  onBack: () => void;
  onAdvance: () => void;
  onRetreat: () => void;
  onClose: () => void;
  busy?: boolean;
};

export function PartnerOrderDetail({
  order,
  variant,
  onBack,
  onAdvance,
  onRetreat,
  onClose,
  busy,
}: PartnerOrderDetailProps) {
  const closed = Boolean(order.closedAt);
  const advanceLabel = currentTodoLabel(order) || "Следующий шаг";
  const materialsHref = partnerOrderMaterialsStepHref(variant, order);

  return (
    <article className={styles.panel} data-testid="partner-order-detail">
      <div className={styles.backRow}>
        <button type="button" className={styles.backBtn} onClick={onBack}>
          ← К списку
        </button>
        <span className={styles.cardNumber}>
          № {order.number}
          {closed ? " · закрыт" : ""}
        </span>
      </div>

      <h2 data-step-heading tabIndex={-1} data-testid="partner-order-detail-title">
        {order.title}
      </h2>

      <dl className={styles.facts}>
        <FactRow label="Клиент" value={order.clientName} testId="partner-order-client" />
        <FactRow label="Телефон" value={order.clientPhone} testId="partner-order-phone" />
        <FactRow label="Адрес" value={order.address} testId="partner-order-address" />
        {order.visitAt ? (
          <FactRow
            label={variant.id === "c5" ? "Выезд" : "Визит"}
            value={formatVisitDisplay(order.visitAt)}
            testId="partner-order-visit"
          />
        ) : null}
      </dl>

      <OrderMoneyFacts sumRub={order.sumRub} paidRub={order.paidRub} />

      <div className={styles.layoutWide}>
        <PartnerOrderStepper order={order} variant={variant} />
        <div />
      </div>

      {materialsHref ? (
        <p className={styles.mutedNote}>
          <Link href={materialsHref} className={styles.backBtn} data-testid="partner-order-materials-link">
            Заявка на материалы →
          </Link>
        </p>
      ) : null}

      {!closed ? (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primaryAction}
            disabled={busy || !canAdvanceStage(order)}
            onClick={onAdvance}
            data-testid="partner-order-advance"
          >
            {advanceLabel}
          </button>
          <button
            type="button"
            className={styles.secondaryBtn}
            disabled={busy || !canRetreatStage(order)}
            onClick={onRetreat}
            data-testid="partner-order-retreat"
          >
            На шаг назад
          </button>
          <button
            type="button"
            className={styles.secondaryBtn}
            disabled={busy}
            onClick={onClose}
            data-testid="partner-order-close"
          >
            Закрыть заказ
          </button>
        </div>
      ) : null}
    </article>
  );
}

function FactRow({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd data-testid={testId}>{value}</dd>
    </div>
  );
}

function OrderMoneyFacts({ sumRub, paidRub }: { sumRub: number; paidRub: number }) {
  return (
    <dl className={styles.facts} data-testid="partner-order-detail-money">
      <FactRow label="Сумма" value={formatRub(sumRub)} testId="partner-order-sum" />
      <FactRow label="Оплачено" value={formatRub(paidRub)} testId="partner-order-paid" />
    </dl>
  );
}

function formatVisitDisplay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}