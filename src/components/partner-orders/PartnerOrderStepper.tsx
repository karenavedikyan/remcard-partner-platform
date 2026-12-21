import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import type { PartnerOrderWire } from "@/lib/partner-orders/types";
import {
  doneLabel,
  stepPathLabel,
  stepState,
  waitHint,
} from "@/lib/partner-orders/stages";
import styles from "./partner-orders.module.css";

type PartnerOrderStepperProps = {
  order: PartnerOrderWire;
  variant: CabinetVariant;
  /** Компактная горизонтальная дорожка для карточки списка. */
  compact?: boolean;
};

export function PartnerOrderStepper({ order, variant, compact = false }: PartnerOrderStepperProps) {
  const steps = variant.path;

  if (compact) {
    const currentLabel = stepPathLabel(order.variantId, order.stageIndex);
    return (
      <>
        <OrderPathRail order={order} steps={steps} />
        <p className={styles.pathCompact}>
          Шаг {order.stageIndex + 1}/{steps.length}: {currentLabel}
        </p>
      </>
    );
  }

  const wait = waitHint(order);

  return (
    <div>
      <ol className={styles.steps} aria-label="Шаги заказа" data-testid="partner-order-stepper">
        {steps.map((label, index) => {
          const state = stepState(order, index);
          const itemClass = [
            styles.stepItem,
            state === "done" ? styles.stepItemDone : "",
            state === "current" ? styles.stepItemCurrent : "",
          ]
            .filter(Boolean)
            .join(" ");
          const display =
            state === "done"
              ? doneLabel(order.variantId, index)
              : state === "current"
                ? variant.todo?.[index] ?? label
                : label;
          const mark = state === "done" ? "✓" : String(index + 1);
          return (
            <li key={label} className={itemClass}>
              <div className={styles.stepBtn} aria-current={state === "current" ? "step" : undefined}>
                <span className={styles.stepNumber} aria-hidden="true">
                  {mark}
                </span>
                <span>{display}</span>
                {state === "current" && index > 0 && index < steps.length - 1 ? (
                  <small className={styles.stepHint}>необязательно</small>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {wait ? (
        <p className={styles.waitBanner} role="status" data-testid="partner-order-wait-hint">
          {wait}
        </p>
      ) : null}
    </div>
  );
}

function OrderPathRail({
  order,
  steps,
}: {
  order: PartnerOrderWire;
  steps: readonly string[];
}) {
  return (
    <div className={styles.pathRail} aria-hidden="true">
      {steps.map((label, index) => {
        const state = stepState(order, index);
        const cls = [
          styles.pathDot,
          state === "done" ? styles.pathDotDone : "",
          state === "current" ? styles.pathDotCurrent : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <span key={`${label}-${index}`} className={cls}>
            {label}
          </span>
        );
      })}
    </div>
  );
}