"use client";

import { doorDeskDocMarkLabels } from "@/lib/organization-door-quotes/desk-doc-marks";
import type { OrganizationDoorQuoteListDocs } from "@/lib/organization-door-quotes/types";
import styles from "./door-quotes-desk.module.css";

type Props = {
  docs: OrganizationDoorQuoteListDocs;
};

export function DoorDeskDocMarks({ docs }: Props) {
  const labels = doorDeskDocMarkLabels(docs);
  if (!labels.length) return null;
  return (
    <span className={styles.docMarks} data-testid="cd-doc-marks">
      {labels.map((label) => (
        <i key={label}>{label}</i>
      ))}
    </span>
  );
}