"use client";

import { IcX } from "@/components/doorCalculator/DoorWizardIcons";
import styles from "./door-quotes-desk.module.css";

type Props = {
  onClick: () => void;
  testId?: string;
};

export function DoorOrderDialogClose({ onClick, testId = "ch-o-dialog-close" }: Props) {
  return (
    <button
      type="button"
      className={styles.orderDialogClose}
      aria-label="Закрыть"
      data-testid={testId}
      onClick={onClick}
    >
      <IcX width={20} height={20} aria-hidden />
    </button>
  );
}