"use client";

import type { ReactNode } from "react";
import { formatRub } from "@/lib/repair-projects/format";
import {
  doorPurchaseDeskWhoLabel,
} from "@/lib/organization-door-purchases/desk-logic";
import {
  organizationDoorPurchaseStatusLabel,
  organizationDoorPurchaseStatusTone,
} from "@/lib/organization-door-purchases/status";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import styles from "./door-quotes-desk.module.css";

function subtitle(item: OrganizationDoorPurchaseListItem, dateLabel: string): string {
  const seller = item.seller.trim() || "Продавец не указан";
  const positions = `${item.lines.length} поз.`;
  return [seller, item.title, positions, dateLabel].filter(Boolean).join(" · ");
}

type Props = {
  item: OrganizationDoorPurchaseListItem;
  dateLabel: string;
  onOpen: (id: string) => void;
  actions?: ReactNode;
};

export function DoorPurchaseDeskRow({ item, dateLabel, onOpen, actions }: Props) {
  const tone = organizationDoorPurchaseStatusTone(item.status);
  const label = organizationDoorPurchaseStatusLabel(item.status);
  const pillClass =
    tone === "accent"
      ? `${styles.statusPill} ${styles.statusPillAccent}`
      : tone === "good"
        ? `${styles.statusPill} ${styles.statusPillGood}`
        : styles.statusPill;
  const sum =
    item.total == null ? "—" : formatRub(item.total);

  return (
    <div
      className={styles.deal}
      data-testid={`ch-b-deal-${item.id}`}
      data-deal-status={item.status}
    >
      <button
        type="button"
        className={styles.dealMain}
        data-testid={`ch-b-deal-open-${item.id}`}
        onClick={() => onOpen(item.id)}
      >
        <span className={styles.rowMain}>
          <strong>{doorPurchaseDeskWhoLabel(item)}</strong>
          <small>{subtitle(item, dateLabel)}</small>
        </span>
        <span className={styles.rowSide}>
          <b>{sum}</b>
          <span className={pillClass} data-testid="ch-b-deal-status-pill">
            {label}
          </span>
        </span>
      </button>
      {actions ? <div className={styles.dealActs}>{actions}</div> : null}
    </div>
  );
}