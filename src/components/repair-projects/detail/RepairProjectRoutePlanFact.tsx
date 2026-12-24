"use client";

import Link from "next/link";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { RepairProjectRoute, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import { formatRub } from "@/lib/repair-projects/format";
import { STAGE_STATUS_LABELS } from "@/lib/repair-projects/project-route-logic";
import { repairProjectStagePath } from "@/lib/repair-projects/routes";
import { planFactShare } from "@/lib/repair-projects/stage-extras-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { useState } from "react";

type Props = {
  projectId: string;
  r: RepairProjectRoute;
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
};

export function RepairProjectRoutePlanFact({ projectId, r, viewer, navigator }: Props) {
  const [open, setOpen] = useState(false);
  if (!viewer.isLead || !viewer.canSeeMoney || r.state === "done") return null;
  const total = r.planFactTotal;
  if (!total || (!total.plan && !total.spent)) return null;

  const cur =
    r.stages.find((s) => s.status === "active") ??
    r.stages.find((s) => s.status === "todo") ??
    null;
  const rows = open ? r.stages : cur ? [cur] : r.stages;
  const share = planFactShare(total.plan, total.spent);

  return (
    <section className="panel stack rt-pf" data-testid="rt-planfact">
      <div className="rt-pf-head">
        <div>
          <h3>План и факт</h3>
          <small>
            План — из вашего расчёта; где расчёта нет, внесите сумму сами. Факт вносите по ходу
            работ: что купили или оплатили и сумму.
          </small>
        </div>
        <div className="rt-pf-sum">
          <span>
            <small>План</small>
            <b data-testid="rt-pf-plan">{formatRub(total.plan)}</b>
          </span>
          <span>
            <small>Факт</small>
            <b data-testid="rt-pf-fact">{formatRub(total.spent)}</b>
          </span>
        </div>
      </div>
      <div
        className="rt-bar rt-bar--thin"
        role="img"
        aria-label={`Факт: ${share} % плана`}
      >
        <span style={{ width: `${share}%` }} />
      </div>
      <div className="rt-pf-rows">
        {rows.map((st) => {
          const pf = st.planFact;
          const plan = pf?.plan.total ?? 0;
          const fact = pf?.fact.total ?? 0;
          const over = plan > 0 && fact > plan;
          const nav = navigator.stages.find((x) => x.id === st.stageL1Id);
          const status = STAGE_STATUS_LABELS[st.status];
          const isCur = cur?.id === st.id;
          return (
            <div
              key={st.id}
              className={`rt-pf-row${isCur ? " is-cur" : ""}${over ? " is-over" : ""}`}
              data-testid="rt-pf-row"
            >
              <span className="rt-ico">
                <RtIconByName name={nav?.icon ?? "circle"} />
              </span>
              <span className="rt-pf-name">
                <strong>{st.name}</strong>
                <small>
                  {isCur && st.status === "active"
                    ? "сейчас в работе"
                    : isCur && st.status === "todo"
                      ? "ближайший этап"
                      : status.label.toLowerCase()}
                </small>
              </span>
              <span className="rt-pf-num">
                <small>План</small>
                <b>{plan ? formatRub(plan) : "—"}</b>
              </span>
              <span className="rt-pf-num is-fact">
                <small>{over ? `Факт · выше плана на ${formatRub(fact - plan)}` : "Факт"}</small>
                <b>{fact ? formatRub(fact) : "—"}</b>
              </span>
              {st.status === "done" ? (
                <Link
                  href={repairProjectStagePath(projectId, st.stageL1Id, "expenses")}
                  className="rt-btn-sm btn"
                  data-testid="rt-pf-open"
                >
                  Открыть
                </Link>
              ) : (
                <Link
                  href={repairProjectStagePath(projectId, st.stageL1Id, "expenses")}
                  className="rt-btn-sm btn"
                  data-testid="rt-pf-add"
                >
                  <RtIconByName name="plus" />
                  Внести факт
                </Link>
              )}
            </div>
          );
        })}
      </div>
      {r.stages.length > 1 ? (
        <button
          type="button"
          className="rt-addline rt-pf-more"
          data-testid="rt-pf-more"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <RtIconByName name={open ? "chevron-up" : "chevron-down"} />
          {open ? "Только текущий этап" : `Все этапы · ${r.stages.length}`}
        </button>
      ) : null}
    </section>
  );
}