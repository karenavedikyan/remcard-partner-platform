"use client";

import { RtDeferredInput } from "@/components/repair-projects/RtDeferredInput";
import type { RepairProjectFundRow, RepairProjectFundTotals } from "@/lib/repair-projects/money-types";
import { formatRub } from "@/lib/repair-projects/format";
import { parseMoneyInput } from "@/lib/repair-projects/money-logic";

type Props = {
  rows: RepairProjectFundRow[];
  totals: RepairProjectFundTotals;
  withStage?: boolean;
  editable?: boolean;
  onPatch?: (fundId: string, patch: { assignedSum?: number; paidSum?: number }) => void;
};

export function RepairProjectFundTable({
  rows,
  totals,
  withStage = true,
  editable,
  onPatch,
}: Props) {
  return (
    <div className="rt-fund" data-testid="rt-fund">
      <div className="rt-fund-row is-head">
        <span>Тип работ</span>
        <span>Ответственный</span>
        <span>Сумма</span>
        <span>Выплачено</span>
        <span>Остаток</span>
      </div>
      {rows.map((f) => (
        <div key={f.id} className="rt-fund-row">
          <span data-l="Тип работ">
            <strong>{f.workLabel}</strong>
            {withStage ? <small>{f.stageName}</small> : null}
          </span>
          <span data-l="Ответственный">{f.who}</span>
          <span data-l="Сумма">
            {editable && onPatch ? (
              <RtDeferredInput
                className="rt-num"
                inputMode="numeric"
                inputKey={`${f.id}-sum-${f.assignedSum}`}
                value={String(f.assignedSum)}
                aria-label={`Сумма, ${f.workLabel}`}
                onValueChange={(raw) => {
                  const assignedSum = parseMoneyInput(raw);
                  if (assignedSum !== f.assignedSum) onPatch(f.id, { assignedSum });
                }}
              />
            ) : (
              formatRub(f.assignedSum)
            )}
          </span>
          <span data-l="Выплачено">
            {editable && onPatch ? (
              <RtDeferredInput
                className="rt-num"
                inputMode="numeric"
                inputKey={`${f.id}-paid-${f.paidSum}`}
                value={String(f.paidSum)}
                aria-label={`Выплачено, ${f.workLabel}`}
                onValueChange={(raw) => {
                  const paidSum = parseMoneyInput(raw);
                  if (paidSum !== f.paidSum) onPatch(f.id, { paidSum });
                }}
              />
            ) : (
              formatRub(f.paidSum)
            )}
          </span>
          <span data-l="Остаток">
            <strong>{formatRub(f.remainder)}</strong>
          </span>
        </div>
      ))}
      <div className="rt-fund-row is-total">
        <span>Итого</span>
        <span />
        <strong>{formatRub(totals.assigned)}</strong>
        <strong>{formatRub(totals.paid)}</strong>
        <strong>{formatRub(totals.remainder)}</strong>
      </div>
    </div>
  );
}