import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { formatPartnerOrderVisitAt } from "@/lib/partner-orders/calendar";
import { partnerOrderNextFoot, stepPathLabel, stepState } from "@/lib/partner-orders/stages";
import type { PartnerOrderWire } from "@/lib/partner-orders/types";
import { formatRub } from "@/lib/repair-projects/format";
import styles from "./partner-orders.module.css";

type PartnerOrderCardProps = {
  order: PartnerOrderWire;
  variant: CabinetVariant;
  /** День «сегодня» для подписи визита. */
  reference?: Date;
};

function formatOrderAddress(address: string): string {
  return address.replace(/^Краснодар, /, "");
}

export function PartnerOrderCard({ order, variant, reference = new Date() }: PartnerOrderCardProps) {
  const steps = variant.path;
  const visitLabel = formatPartnerOrderVisitAt(order.visitAt, reference);
  const nextFoot = partnerOrderNextFoot(order, variant);
  const sumLabel = order.sumRub > 0 ? formatRub(order.sumRub) : "без расчёта";

  return (
    <>
      <span className={styles.pipeTop}>
        <strong className={styles.pipeTitle}>{order.title}</strong>
        <b className={styles.pipeSum}>{sumLabel}</b>
      </span>
      <small className={styles.pipeWho}>
        {order.clientName} · {formatOrderAddress(order.address)}
      </small>
      {visitLabel ? (
        <small className={styles.pipeMeta} data-testid="partner-order-card-visit">
          <span>{visitLabel}</span>
        </small>
      ) : null}
      <ol
        className={styles.pipeSteps}
        aria-label={`Шаг ${Math.min(order.stageIndex + 1, steps.length)} из ${steps.length}`}
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
        data-testid="partner-order-card-path"
      >
        {steps.map((label, index) => {
          const state = stepState(order, index);
          const cls = [
            state === "done" ? styles.pipeStepDone : "",
            state === "current" ? styles.pipeStepCurrent : "",
          ]
            .filter(Boolean)
            .join(" ");
          const stepLabel = stepPathLabel(order.variantId, index) || label;
          return (
            <li key={`${stepLabel}-${index}`} className={cls || undefined}>
              <i aria-hidden="true" />
              <span>{stepLabel}</span>
            </li>
          );
        })}
      </ol>
      <span
        className={`${styles.pipeNext} ${nextFoot.actionable ? "" : styles.pipeNextDone}`}
        data-testid="partner-order-card-next"
      >
        <span>{nextFoot.line}</span>
        <span aria-hidden="true" className={styles.pipeNextChevron}>
          ›
        </span>
      </span>
    </>
  );
}