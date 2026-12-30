"use client";

import type { ReactNode } from "react";
import { formatRub } from "@/lib/repair-projects/format";
import {
  doorPurchaseDeskRowSubtitle,
  doorPurchasesDeskSellerDisplayName,
} from "@/lib/organization-door-purchases/desk-logic";
import {
  organizationDoorPurchaseStatusLabel,
  organizationDoorPurchaseStatusTone,
} from "@/lib/organization-door-purchases/status";
import { doorDeskRowResponsibleSubtitle } from "@/lib/organization-door-quotes/desk-responsible";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import { DoorDeskStatusPill } from "./DoorDeskStatusPill";
import styles from "./door-quotes-desk.module.css";

type Props = {
  item: OrganizationDoorPurchaseListItem;
  dateLabel: string;
  quotesById: ReadonlyMap<string, OrganizationDoorQuoteListItem>;
  onOpen: (id: string) => void;
  actions?: ReactNode;
  subtitleExtra?: string | null;
  openDisabled?: boolean;
};

export function DoorPurchaseDeskRow({
  item,
  dateLabel,
  quotesById,
  onOpen,
  actions,
  subtitleExtra,
  openDisabled,
}: Props) {
  const tone = organizationDoorPurchaseStatusTone(item.status);
  const label = organizationDoorPurchaseStatusLabel(item.status);
  const sum = item.total == null ? "—" : formatRub(item.total);
  const responsibleLabel = doorDeskRowResponsibleSubtitle(item);
  const subtitle = [
    doorPurchaseDeskRowSubtitle(item, dateLabel, quotesById),
    responsibleLabel,
    subtitleExtra,
  ]
    .filter(Boolean)
    .join(" · ");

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
        disabled={openDisabled}
        onClick={() => {
          if (!openDisabled) onOpen(item.id);
        }}
      >
        <span className={styles.rowMain}>
          <strong>{doorPurchasesDeskSellerDisplayName(item.seller)}</strong>
          <small>{subtitle}</small>
        </span>
        <span className={styles.rowSide}>
          <b>{sum}</b>
          <DoorDeskStatusPill label={label} tone={tone} testId="ch-b-deal-status-pill" />
        </span>
      </button>
      {actions ? <div className={styles.dealActs}>{actions}</div> : null}
    </div>
  );
}