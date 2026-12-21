import { formatRub } from "@/lib/repair-projects/format";
import styles from "./partner-orders.module.css";

type PartnerOrdersMoneySummaryProps = {
  sumRub: number;
  paidRub: number;
  testId?: string;
};

export function PartnerOrdersMoneySummary({ sumRub, paidRub, testId = "partner-orders-home-money" }: PartnerOrdersMoneySummaryProps) {
  return (
    <section className={styles.panel} aria-labelledby="partner-orders-home-money-heading" data-testid={testId}>
      <h2 id="partner-orders-home-money-heading">Деньги по заказам</h2>
      <dl className={styles.facts}>
        <div>
          <dt>Сумма</dt>
          <dd data-testid="partner-orders-home-sum">{formatRub(sumRub)}</dd>
        </div>
        <div>
          <dt>Оплачено</dt>
          <dd data-testid="partner-orders-home-paid">{formatRub(paidRub)}</dd>
        </div>
      </dl>
    </section>
  );
}