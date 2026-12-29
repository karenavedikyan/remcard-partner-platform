"use client";

import { IcCornerDownLeft } from "@/components/doorCalculator/DoorWizardIcons";
import type { DoorCalcAttachOrder } from "@/lib/door-calculator/order-attach";
import { doorOrderAttachWhoLine } from "@/lib/organization-door-quotes/order-logic";

type Props = {
  order: DoorCalcAttachOrder;
  onCancel: () => void;
};

export function DoorOrderAttachBanner({ order, onCancel }: Props) {
  const who = doorOrderAttachWhoLine(order);
  return (
    <div className="door-order-attach" data-testid="door-order-attach-banner">
      <IcCornerDownLeft className="door-order-attach__icon" aria-hidden />
      <p className="door-order-attach__text">
        Расчёт для заказа № {order.orderNo} · {who}. Итог вернётся в заказ.
      </p>
      <button
        type="button"
        className="door-order-attach__cancel"
        data-testid="door-order-attach-cancel"
        onClick={onCancel}
      >
        Отменить
      </button>
    </div>
  );
}