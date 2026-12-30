"use client";

import type { ReactNode } from "react";
import styles from "./door-quotes-desk.module.css";

type Props = {
  id: string;
  selected: boolean;
  onToggle: (id: string) => void;
  ariaLabel: string;
  children: ReactNode;
};

export function DoorDeskSelectableRow({ id, selected, onToggle, ariaLabel, children }: Props) {
  return (
    <div className={`${styles.dealRow}${selected ? ` ${styles.dealRowSel}` : ""}`}>
      <label className={styles.dealCheck}>
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggle(id)}
          data-cd-sel={id}
          aria-label={ariaLabel}
        />
      </label>
      {children}
    </div>
  );
}