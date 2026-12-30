"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { formatRub } from "@/lib/repair-projects/format";
import {
  doorQuoteDeskStatusLabel,
  doorQuoteDeskStatusTone,
} from "@/lib/organization-door-quotes/desk-status";
import {
  doorOrderRowSubtitle,
  doorOrderRowTotalLabel,
  doorOrderRowWho,
} from "@/lib/organization-door-quotes/order-logic";
import { doorDeskRowResponsibleSubtitle } from "@/lib/organization-door-quotes/desk-responsible";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { DoorDeskDocMarks } from "./DoorDeskDocMarks";
import styles from "./door-quotes-desk.module.css";

type Props = {
  item: OrganizationDoorQuoteListItem;
  dateLabel: string;
  onOpen: (id: string) => void;
  actions?: ReactNode;
  subtitleExtra?: string | null;
  openDisabled?: boolean;
};

export function DoorQuoteDealRow({
  item,
  dateLabel,
  onOpen,
  actions,
  subtitleExtra,
  openDisabled,
}: Props) {
  const tone = doorQuoteDeskStatusTone(item.status);
  const label = doorQuoteDeskStatusLabel(item.status);
  const pillClass =
    tone === "accent"
      ? `${styles.statusPill} ${styles.statusPillAccent}`
      : tone === "good"
        ? `${styles.statusPill} ${styles.statusPillGood}`
        : styles.statusPill;
  const who = doorOrderRowWho(item);
  const noCalcTotal = doorOrderRowTotalLabel(item);
  const responsibleLabel = doorDeskRowResponsibleSubtitle(item);
  const subtitle = [doorOrderRowSubtitle(item, dateLabel), responsibleLabel, subtitleExtra]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={styles.deal}
      data-testid={`ch-deal-${item.id}`}
      data-deal-status={item.status}
    >
      <button
        type="button"
        className={styles.dealMain}
        data-testid={`ch-deal-open-${item.id}`}
        disabled={openDisabled}
        onClick={() => {
          if (!openDisabled) onOpen(item.id);
        }}
      >
        <span className={styles.rowMain}>
          <strong>{who}</strong>
          <small>
            {subtitle}
            <DoorDeskDocMarks docs={item.docs} />
          </small>
        </span>
        <span className={styles.rowSide}>
          <b>{noCalcTotal || formatRub(item.total)}</b>
          <span className={pillClass} data-testid="ch-deal-status-pill">
            {label}
          </span>
        </span>
      </button>
      {actions ? <div className={styles.dealActs}>{actions}</div> : null}
    </div>
  );
}

export function DealActionButton({
  testId,
  label,
  variant = "secondary",
  onClick,
  busy,
}: {
  testId: string;
  label: string;
  variant?: "primary" | "secondary";
  onClick: () => void;
  busy?: boolean;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      data-testid={testId}
      disabled={busy}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {label}
    </Button>
  );
}