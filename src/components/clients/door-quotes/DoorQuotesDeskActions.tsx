"use client";

import { useRouter } from "next/navigation";
import { IcChevronRight, IcPlus } from "@/components/doorCalculator/DoorWizardIcons";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { Button } from "@/components/ui/Button";
import styles from "./door-quotes-desk.module.css";

export const DOOR_CALCULATOR_NEW_HREF = "/doors-calculator?new=1";
export const DOOR_CALCULATOR_DRAFTS_JOURNAL_HREF =
  "/doors-calculator?tab=journal&filter=draft";

type NewCalcProps = {
  className?: string;
};

export function DoorQuotesNewOrderButton({ className, onClick }: NewCalcProps & { onClick: () => void }) {
  const classes = [styles.newCalc, styles.newOrder, className].filter(Boolean).join(" ");

  return (
    <Button
      type="button"
      variant="primary"
      className={classes}
      data-testid="ch-o-new"
      onClick={onClick}
    >
      <IcPlus width={20} height={20} aria-hidden />
      Новый заказ
    </Button>
  );
}

export function DoorCrewTasksNewButton({
  className,
  onClick,
}: NewCalcProps & { onClick: () => void }) {
  const classes = [styles.newCalc, styles.newBuy, className].filter(Boolean).join(" ");

  return (
    <Button
      type="button"
      variant="primary"
      className={classes}
      data-testid="cd-t-new"
      onClick={onClick}
    >
      <IcPlus width={20} height={20} aria-hidden />
      Новое задание
    </Button>
  );
}

export function DoorPurchasesNewRequestButton({
  className,
  onClick,
}: NewCalcProps & { onClick: () => void }) {
  const classes = [styles.newCalc, styles.newBuy, className].filter(Boolean).join(" ");

  return (
    <Button
      type="button"
      variant="primary"
      className={classes}
      data-testid="cd-b-new"
      onClick={onClick}
    >
      <IcPlus width={20} height={20} aria-hidden />
      Новая заявка
    </Button>
  );
}

export function DoorQuotesNewCalcButton({ className }: NewCalcProps) {
  const router = useRouter();
  const classes = [styles.newCalc, className].filter(Boolean).join(" ");

  return (
    <Button
      type="button"
      variant="primary"
      className={classes}
      data-testid="ch-q-new"
      onClick={() => router.push(DOOR_CALCULATOR_NEW_HREF)}
    >
      <IcPlus width={20} height={20} aria-hidden />
      Новый расчёт
    </Button>
  );
}

type DraftsRowProps = {
  count: number;
};

export function DoorQuotesDraftsRow({ count }: DraftsRowProps) {
  const router = useRouter();
  if (count <= 0) return null;

  return (
    <button
      type="button"
      className={styles.drafts}
      data-testid="ch-q-drafts"
      onClick={() => router.push(DOOR_CALCULATOR_DRAFTS_JOURNAL_HREF)}
    >
      <RtIconByName name="file-pen-line" className={styles.draftsIcon} />
      <span>
        Незаконченные расчёты: {count}
      </span>
      <IcChevronRight className={styles.draftsChevron} aria-hidden />
    </button>
  );
}