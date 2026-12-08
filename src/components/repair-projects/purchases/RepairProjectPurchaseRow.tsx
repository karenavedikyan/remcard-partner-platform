"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { purchaseRowSubtitle } from "@/lib/repair-projects/purchase-logic";
import type { PurchaseRow } from "@/lib/repair-projects/purchase-types";

type Props = {
  row: PurchaseRow;
  locked: boolean;
  canMutate: boolean;
  onToggleBought: (key: string, bought: boolean) => void;
  onPatchQty?: (row: PurchaseRow, qty: string) => void;
  onDelete?: (row: PurchaseRow) => void;
};

export function RepairProjectPurchaseRow({
  row,
  locked,
  canMutate,
  onToggleBought,
  onPatchQty,
  onDelete,
}: Props) {
  const disabled = locked || !canMutate;
  const ownEditable = row.editable && row.source !== "calc";

  return (
    <div
      className={`rt-buy${row.bought ? " is-done" : ""}`}
      data-testid="rt-buy-row"
    >
      <input
        type="checkbox"
        checked={row.bought}
        disabled={disabled}
        aria-label={`Куплено: ${row.title}`}
        onChange={(e) => onToggleBought(row.key, e.target.checked)}
      />
      <span className="rt-buy-main">
        <strong>
          {row.title}
          {row.source === "memo" && row.unit ? (
            <>
              {" "}
              <em>· {row.unit}</em>
            </>
          ) : null}
        </strong>
        <small>{purchaseRowSubtitle(row)}</small>
      </span>
      {ownEditable ? (
        <span className="rt-buy-tail">
          <input
            className="rt-num"
            defaultValue={row.qty ?? ""}
            disabled={disabled}
            placeholder={row.unit ? `сколько, ${row.unit}` : "сколько"}
            aria-label={`Количество: ${row.title}`}
            onBlur={(e) => {
              const next = e.target.value.trim();
              if (next === (row.qty ?? "").trim()) return;
              onPatchQty?.(row, next);
            }}
          />
          {!disabled && onDelete ? (
            <RtButton
              type="button"
              variant="icon"
              aria-label={`Убрать из списка: ${row.title}`}
              onClick={() => onDelete(row)}
            >
              <RtIconByName name="x" />
            </RtButton>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}