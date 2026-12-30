"use client";

import type { ReactNode } from "react";
import { formatRub } from "@/lib/repair-projects/format";
import {
  calcCrewTaskDeskRowSubtitle,
  calcCrewTaskExecutorDisplayName,
} from "@/lib/organization-calc-crew-tasks/desk-logic";
import {
  organizationCalcCrewTaskStatusLabel,
  organizationCalcCrewTaskStatusTone,
} from "@/lib/organization-calc-crew-tasks/status";
import { doorDeskRowResponsibleSubtitle } from "@/lib/organization-door-quotes/desk-responsible";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import { DoorDeskStatusPill } from "./DoorDeskStatusPill";
import styles from "./door-quotes-desk.module.css";

type Props = {
  item: OrganizationCalcCrewTaskListItem;
  dateLabel: string;
  onOpen: (id: string) => void;
  actions?: ReactNode | null;
  subtitleExtra?: string | null;
  openDisabled?: boolean;
};

export function DoorCrewTaskDeskRow({
  item,
  dateLabel,
  onOpen,
  actions,
  subtitleExtra,
  openDisabled,
}: Props) {
  const tone = organizationCalcCrewTaskStatusTone(item.status);
  const label = organizationCalcCrewTaskStatusLabel(item.status);
  return (
    <div
      className={styles.deal}
      data-testid={`ch-task-${item.id}`}
      data-task-status={item.status}
    >
      <button
        type="button"
        className={styles.dealMain}
        data-testid={`ch-task-open-${item.id}`}
        disabled={openDisabled}
        onClick={() => {
          if (!openDisabled) onOpen(item.id);
        }}
      >
        <span className={styles.rowMain}>
          <strong>{calcCrewTaskExecutorDisplayName(item.executor)}</strong>
          <small>
            {[
              calcCrewTaskDeskRowSubtitle(item, dateLabel),
              doorDeskRowResponsibleSubtitle(item),
              subtitleExtra,
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </span>
        <span className={styles.rowSide}>
          <b>{formatRub(item.total)}</b>
          <DoorDeskStatusPill label={label} tone={tone} testId="ch-task-status-pill" />
        </span>
      </button>
      {actions ? <div className={styles.dealActs}>{actions}</div> : null}
    </div>
  );
}