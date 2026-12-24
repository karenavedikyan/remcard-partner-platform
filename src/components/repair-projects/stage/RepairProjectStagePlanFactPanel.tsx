"use client";

import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { formatRub } from "@/lib/repair-projects/format";
import type { RepairProjectRouteStage, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import {
  showStagePlanFact,
  stagePlanFactRows,
} from "@/lib/repair-projects/stage-extras-logic";

type Props = {
  stage: RepairProjectRouteStage;
  viewer: RepairProjectViewer;
  onSetPlan?: () => void;
};

export function RepairProjectStagePlanFactPanel({ stage, viewer, onSetPlan }: Props) {
  if (!showStagePlanFact(stage, viewer) || !viewer.canSeeMoney) return null;
  const closed = stage.status === "done" || stage.status === "review";
  const rows = stagePlanFactRows(stage, closed);
  if (!rows) return null;
  const pf = stage.planFact!;
  const canSetPlan = pf.planBy === "hand" && viewer.isLead && stage.status !== "done" && onSetPlan;

  return (
    <div className="rt-pfs" data-testid="rt-stage-planfact">
      {rows.map((row) => (
        <div
          key={row.key}
          className={`rt-pfs-row${row.total ? " is-total" : ""}${row.diff.tone ? ` ${row.diff.tone}` : ""}`}
          data-testid={`rt-pfs-${row.key}`}
        >
          <strong>
            {row.name}
            {row.total ? (
              <small>
                {row.planByHand
                  ? row.plan
                    ? "план внесён вручную"
                    : "расчёта нет — внесите план"
                  : "план по расчёту"}
              </small>
            ) : null}
          </strong>
          <span className="rt-pf-num">
            <small>План</small>
            {row.total && canSetPlan ? (
              <button
                type="button"
                className={`linkbtn rt-pf-set${row.plan ? " is-set" : ""}`}
                data-testid="rt-pf-set"
                onClick={onSetPlan}
              >
                {row.plan ? (
                  <>
                    {formatRub(row.plan)}
                    <RtIconByName name="pencil" />
                  </>
                ) : (
                  <>
                    <RtIconByName name="plus" />
                    Внести план
                  </>
                )}
              </button>
            ) : (
              <b>{row.plan ? formatRub(row.plan) : "—"}</b>
            )}
          </span>
          <span className="rt-pf-num">
            <small>Факт</small>
            <b>{formatRub(row.fact)}</b>
          </span>
          <span className={`rt-pf-num ${row.diff.tone}`}>
            <small>{row.diff.label}</small>
            <b>{row.diff.value}</b>
          </span>
        </div>
      ))}
      {pf.fact.paid ? (
        <small className="rt-pfs-note">
          В услугах учтены выплаты мастерам из фонда оплаты: {formatRub(pf.fact.paid)}.
        </small>
      ) : null}
    </div>
  );
}