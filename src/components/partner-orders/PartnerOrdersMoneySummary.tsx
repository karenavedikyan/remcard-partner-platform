import Link from "next/link";
import type { PartnerOrderVariantId } from "@/lib/partner-orders/types";
import { formatRub } from "@/lib/repair-projects/format";
import styles from "./partner-orders.module.css";

type PartnerOrdersMoneySummaryProps = {
  sumRub: number;
  paidRub: number;
  variantId?: PartnerOrderVariantId;
  testId?: string;
};

function moneySectionLabel(variantId?: PartnerOrderVariantId): string {
  if (variantId === "c5") return "Деньги по выездам";
  return "Деньги по заказам";
}

export function PartnerOrdersMoneySummary({
  sumRub,
  paidRub,
  variantId,
  testId = "partner-orders-home-money",
}: PartnerOrdersMoneySummaryProps) {
  const leftRub = Math.max(0, sumRub - paidRub);
  const label = moneySectionLabel(variantId);
  const line = `Получено ${formatRub(paidRub)} · осталось получить ${formatRub(leftRub)}`;

  return (
    <section className={styles.moneyFoot} aria-label={label} data-testid={testId}>
      <div className={styles.moneyCell}>
        <span className={styles.moneyCellBody}>
          <small>{label}</small>
          <strong data-testid="partner-orders-home-sum">{line}</strong>
        </span>
        <Link href="/settlements" className={styles.moneyLink}>
          Кошелёк
        </Link>
      </div>
      <div className={styles.moneyCell} data-testid="rt-home-bonus">
        <span className={styles.moneyCellBody}>
          <small>Бонусы RemCard · отдельная программа</small>
          <strong data-testid="partner-orders-home-paid">Сертификатов: 0 · начислено 0 ₽</strong>
        </span>
        <Link href="/settlements" className={styles.moneyLink}>
          Кошелёк
        </Link>
      </div>
    </section>
  );
}