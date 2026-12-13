"use client";

import { categoryLabel } from "@/lib/partnership-labels";
import {
  isOwnDirectionCategoryId,
  isOwnDirectionPendingForCategory,
  ownDirectionLabelForCategory,
} from "@/lib/own-directions";
import type { OwnDirection } from "@/lib/types";
import type { InviteTermRow } from "@/lib/partnership-rules";
import { OwnPendingMark } from "@/components/own-direction/OwnPendingMark";
import inviteStyles from "./PartnerInviteDialog.module.css";

type Props = {
  rows: InviteTermRow[];
  ownDirections?: OwnDirection[];
  categoryPercentFieldIdPrefix: string;
  onSetExcluded: (index: number, excluded: boolean) => void;
  onSetPercent: (index: number, percent: string) => void;
  testId?: string;
  /** Prefix for per-row `data-testid` (link-invite tests use `link-invite-category-`). */
  categoryRowTestIdPrefix?: string;
};

/** Shared rates block for showcase invite and link-invite step 3 (proto invitationRates). */
export function InvitationCategoryRatesEditor({
  rows,
  ownDirections = [],
  categoryPercentFieldIdPrefix,
  onSetExcluded,
  onSetPercent,
  testId = "invite-published-terms",
  categoryRowTestIdPrefix = "invite-category",
}: Props) {
  if (!rows.length) return null;
  return (
    <div className={inviteStyles.categoryRates} data-testid={testId}>
      {rows.map((row, index) => {
        const ownLabel = ownDirectionLabelForCategory(row.category, ownDirections);
        const label = ownLabel ?? categoryLabel(row.category);
        const pending = isOwnDirectionCategoryId(row.category)
          ? isOwnDirectionPendingForCategory(row.category, ownDirections)
          : false;
        const percentId = `${categoryPercentFieldIdPrefix}-${row.category}`;
        return (
          <div
            key={row.category}
            className={inviteStyles.categoryCard}
            data-excluded={row.excluded ? "true" : "false"}
            data-included={row.excluded ? undefined : "true"}
            data-testid={`${categoryRowTestIdPrefix}-${row.category}`}
          >
            <div className={inviteStyles.categoryHead}>
              <span className={inviteStyles.categoryName}>
                {label}
                <OwnPendingMark show={pending} />
              </span>
              <label className={inviteStyles.excludeToggle}>
                <input
                  type="checkbox"
                  checked={row.excluded}
                  aria-label={`${label}: Исключить`}
                  onChange={(event) => onSetExcluded(index, event.target.checked)}
                />
                <span>Исключить</span>
              </label>
            </div>
            {!row.excluded ? (
              <label className={inviteStyles.percentField} htmlFor={percentId}>
                <span>Процент</span>
                <span className={inviteStyles.percentInput}>
                  <input
                    id={percentId}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    step={0.1}
                    value={row.percent}
                    aria-label={`Процент: ${label}`}
                    onChange={(event) => onSetPercent(index, event.target.value)}
                  />
                  <span className={inviteStyles.percentSuffix} aria-hidden="true">
                    %
                  </span>
                </span>
              </label>
            ) : (
              <span className={inviteStyles.excludedCaption}>Категория не участвует</span>
            )}
          </div>
        );
      })}
    </div>
  );
}