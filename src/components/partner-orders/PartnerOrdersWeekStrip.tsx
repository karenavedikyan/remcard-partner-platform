"use client";

import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { formatVisitChip, formatVisitDayKey, isSameVisitDay, weekVisitDays } from "@/lib/partner-orders/calendar";
import styles from "./partner-orders.module.css";

type PartnerOrdersWeekStripProps = {
  variant: CabinetVariant;
  visitDay: Date | null;
  onVisitDayChange: (day: Date | null) => void;
  reference?: Date;
};

export function PartnerOrdersWeekStrip({
  variant,
  visitDay,
  onVisitDayChange,
  reference = new Date(),
}: PartnerOrdersWeekStripProps) {
  if (!variant.week) return null;
  const today = reference;
  const weekDays = weekVisitDays(today);

  return (
    <div className={styles.weekStrip} role="group" aria-label="Неделя по дате выезда" data-testid="partner-orders-week-strip">
      <button
        type="button"
        className={styles.weekChip}
        aria-pressed={visitDay != null && isSameVisitDay(visitDay, today)}
        onClick={() => onVisitDayChange(today)}
      >
        Сегодня
      </button>
      {weekDays.map((day) => (
        <button
          key={formatVisitDayKey(day)}
          type="button"
          className={styles.weekChip}
          aria-pressed={visitDay != null && isSameVisitDay(visitDay, day)}
          onClick={() => onVisitDayChange(day)}
        >
          {formatVisitChip(day)}
        </button>
      ))}
      {visitDay ? (
        <button
          type="button"
          className={styles.weekChip}
          aria-pressed={false}
          onClick={() => onVisitDayChange(null)}
        >
          Сбросить день
        </button>
      ) : null}
    </div>
  );
}