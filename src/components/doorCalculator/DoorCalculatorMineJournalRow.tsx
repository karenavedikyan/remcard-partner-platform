"use client";

import { formatRub } from "@/lib/repair-projects/format";
import {
  doorMineJournalStatusLabel,
  doorMineJournalStatusTone,
} from "@/lib/organization-door-quotes/mine-journal-status";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import styles from "@/components/clients/door-quotes/door-quotes-desk.module.css";

type Props = {
  item: OrganizationDoorQuoteListItem;
  dateLabel: string;
  onOpen: (id: string) => void;
};

function rowSubtitle(item: OrganizationDoorQuoteListItem, dateLabel: string): string {
  return [item.meta, item.client.trim(), dateLabel].filter(Boolean).join(" · ");
}

export function DoorCalculatorMineJournalRow({ item, dateLabel, onOpen }: Props) {
  const tone = doorMineJournalStatusTone(item.status);
  const label = doorMineJournalStatusLabel(item.status);
  const pillClass =
    tone === "accent"
      ? `${styles.statusPill} ${styles.statusPillAccent}`
      : tone === "good"
        ? `${styles.statusPill} ${styles.statusPillGood}`
        : styles.statusPill;

  return (
    <button
      type="button"
      className={styles.dealMain}
      data-testid={`ch-j-${item.id}`}
      data-ch-status={item.status}
      onClick={() => onOpen(item.id)}
    >
      <span className={styles.rowMain}>
        <strong>{item.title}</strong>
        <small>{rowSubtitle(item, dateLabel)}</small>
      </span>
      <span className={styles.rowSide}>
        <b>{formatRub(item.total)}</b>
        <span className={pillClass}>{label}</span>
      </span>
    </button>
  );
}