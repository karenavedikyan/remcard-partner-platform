"use client";

import { Button } from "@/components/ui/Button";
import { PartnerDirectionBadge } from "@/components/partners/PartnerDirectionBadge";
import {
  buildCooperationBlock,
  type BuildCooperationBlockInput,
  type CooperationLine,
  type CooperationLineAction,
} from "@/lib/partner-directions/cooperation-lines";
import styles from "./PartnerCooperationDirections.module.css";

export type PartnerCooperationDirectionsProps = BuildCooperationBlockInput & {
  compact?: boolean;
  disabled?: boolean;
  onStart: (direction: CooperationLine["direction"]) => void;
  onOpen: (partnershipId: string) => void;
  testId?: string;
};

function lineAction(
  action: CooperationLineAction,
  opts: {
    disabled?: boolean;
    onStart: PartnerCooperationDirectionsProps["onStart"];
    onOpen: PartnerCooperationDirectionsProps["onOpen"];
    lineKey: string;
  },
) {
  if (action.kind === "terms") {
    return (
      <button
        type="button"
        className={styles.termsLink}
        onClick={() => opts.onOpen(action.partnershipId)}
        data-testid={`partner-cooperation-terms-${opts.lineKey}`}
      >
        {action.label} <span aria-hidden="true">›</span>
      </button>
    );
  }
  if (action.kind === "start") {
    return (
      <Button
        type="button"
        variant="secondary"
        className={styles.action}
        disabled={opts.disabled}
        aria-label={action.accessibleLabel}
        onClick={() => opts.onStart(action.direction)}
        data-testid={`partner-cooperation-start-${opts.lineKey}`}
      >
        {action.label}
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="secondary"
      className={styles.action}
      disabled={opts.disabled}
      aria-label={action.accessibleLabel}
      onClick={() => opts.onOpen(action.partnershipId)}
      data-testid={`partner-cooperation-open-${opts.lineKey}`}
    >
      {action.label}
    </Button>
  );
}

export function PartnerCooperationDirections({
  partner,
  audience,
  viewerSide,
  slotDetails,
  compact = false,
  disabled = false,
  onStart,
  onOpen,
  testId = "partner-cooperation-directions",
}: PartnerCooperationDirectionsProps) {
  const block = buildCooperationBlock({ partner, audience, viewerSide, slotDetails });

  return (
    <section
      className={`${styles.block} ${compact ? styles.blockCompact : ""}`}
      data-testid={testId}
      aria-label="Направления сотрудничества"
    >
      {block.badge ? (
        <div className={styles.head}>
          <PartnerDirectionBadge
            glyph={block.badge.glyph}
            label={block.badge.label}
            description={block.badge.description}
            pending={block.badge.pending}
            testId={`${testId}-badge`}
          />
        </div>
      ) : null}
      {block.lines.map((line) => (
        <div
          key={line.key}
          className={styles.line}
          data-testid={`${testId}-${line.key}`}
          data-phase={line.phase}
        >
          <div className={styles.heading}>
            <strong>{line.label}</strong>
            <span className={styles.status}>{line.statusLabel}</span>
          </div>
          {line.phase === "missing" || line.phase === "ended" ? (
            <p className={styles.hint}>{line.hint}</p>
          ) : null}
          {line.summary ? <p className={styles.summary}>{line.summary}</p> : null}
          {line.action
            ? lineAction(line.action, {
                disabled,
                onStart,
                onOpen,
                lineKey: line.key,
              })
            : null}
        </div>
      ))}
    </section>
  );
}
