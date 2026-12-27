"use client";

import { formatRub } from "@/lib/repair-projects/format";
import {
  doorMineJournalStatusLabel,
  doorMineJournalStatusTone,
} from "@/lib/organization-door-quotes/mine-journal-status";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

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
      ? "ch-status-pill ch-status-pill--accent"
      : tone === "good"
        ? "ch-status-pill ch-status-pill--good"
        : "ch-status-pill";

  return (
    <button
      type="button"
      className="ch-row"
      data-testid={`ch-j-${item.id}`}
      data-ch-status={item.status}
      onClick={() => onOpen(item.id)}
    >
      <span className="ch-row__main">
        <strong>{item.title}</strong>
        <small>{rowSubtitle(item, dateLabel)}</small>
      </span>
      <span className="ch-row__side">
        <b>{formatRub(item.total)}</b>
        <span className={pillClass} data-testid="ch-deal-status-pill">
          {label}
        </span>
      </span>
    </button>
  );
}