"use client";

import styles from "./door-quotes-desk.module.css";

export type DoorDeskStatusPillTone = "" | "accent" | "good";

type Props = {
  label: string;
  tone: DoorDeskStatusPillTone;
  testId?: string;
};

export function DoorDeskStatusPill({ label, tone, testId }: Props) {
  const className = [
    styles.statusPill,
    tone === "accent" ? styles.statusPillAccent : "",
    tone === "good" ? styles.statusPillGood : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={className} data-testid={testId}>
      {label}
    </span>
  );
}