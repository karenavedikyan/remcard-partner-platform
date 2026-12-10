import Link from "next/link";
import type { ReactNode } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RtRing } from "@/components/repair-projects/RtRing";
import type { RepairProjectRoute } from "@/lib/repair-projects/detail-types";
import {
  PROJECT_STATE_LABELS,
  countStagesDone,
  countTasksProgress,
  customerKindLabel,
  repairProjectAddressLine,
  repairProjectCityLabel,
  repairProjectScheduleLine,
  routePace,
} from "@/lib/repair-projects/project-route-logic";
import { repairProjectRouteProgressPercent } from "@/lib/repair-projects/repair-project-progress-logic";
import { REPAIR_PROJECTS_HREF } from "@/lib/repair-projects/routes";
import { pluralRu } from "@/lib/repair-projects/format";
import type { RepairCalculatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  r: RepairProjectRoute;
  calc: RepairCalculatorRef;
  now?: Date;
  lifecycleControls?: ReactNode;
  leadCustomerAdd?: ReactNode;
};

export function RepairProjectHead({
  r,
  calc,
  now = new Date(),
  lifecycleControls,
  leadCustomerAdd,
}: Props) {
  const cityLabel = repairProjectCityLabel(r.city, r.obj, calc);
  const address = repairProjectAddressLine(r, cityLabel);
  const schedule = repairProjectScheduleLine(r);
  const state = r.archivedAt
    ? { label: "В архиве", tone: "" as const }
    : PROJECT_STATE_LABELS[r.state];
  const stagesDone = countStagesDone(r.stages);
  const tasks = countTasksProgress(r.stages);
  const progress = repairProjectRouteProgressPercent(r.stages);
  const pace = routePace(r, progress, now);
  const ringLabel = `Готово по ${r.scope === "part" ? "моей части" : "проекту"}`;

  return (
    <>
      <Link href={REPAIR_PROJECTS_HREF} className="rt-back" data-testid="rt-back-projects">
        <RtIconByName name="arrow-left" />
        <span>Проекты</span>
      </Link>
      <section className="panel rt-head rt-hero" data-testid="rt-route">
        <div className="rt-hero-main">
          <div className="rt-head-top">
            <div>
              <p className="rt-eyebrow">Навигатор ремонта</p>
              <h2>{r.name}</h2>
              <small>
                <RtIconByName name="map-pin" />
                {address}
              </small>
            </div>
            <div className="rt-head-pills rt-head-split">
              <div className="rt-head-labels">
                <RtPill tone={state.tone}>{state.label}</RtPill>
                {r.role ? <RtPill>{r.role}</RtPill> : null}
                {r.pendingTransfer ? <RtPill>Передача: ждёт принятия</RtPill> : null}
              </div>
              {lifecycleControls}
            </div>
          </div>
          <div className="rt-head-meta">
            <span>
              <RtIconByName name="user-round" />
              {r.customer ? (
                <>
                  {r.customer.title}{" "}
                  <em>{customerKindLabel(r.customer)}</em>
                </>
              ) : (
                <>
                  Заказчик не добавлен
                  {leadCustomerAdd}
                </>
              )}
            </span>
            <span>
              <RtIconByName name="calendar" />
              {schedule.start} — {schedule.finish}
            </span>
          </div>
          <div className="rt-facts" data-testid="rt-facts">
            <RtFact
              label="Этапы"
              value={
                <>
                  {stagesDone} <i>из {r.stages.length}</i>
                </>
              }
              sub="принято"
            />
            <RtFact
              label="Задачи"
              value={
                <>
                  {tasks.done} <i>из {tasks.total}</i>
                </>
              }
              sub="выполнено"
            />
            {pace ? (
              <RtFact
                label="Срок"
                value={
                  pace.day ? (
                    <>
                      День {pace.day} <i>из {pace.total}</i>
                    </>
                  ) : (
                    <>
                      {pace.total}{" "}
                      {pluralRu(pace.total, "день", "дня", "дней")}
                    </>
                  )
                }
                sub={pace.label}
                tone={pace.tone}
              />
            ) : (
              <RtFact label="Срок" value="—" sub="даты не заданы" />
            )}
          </div>
        </div>
        <div className="rt-hero-ring">
          <RtRing percent={progress} ariaLabel={`${ringLabel}: ${progress}%`} />
          <small>по {r.scope === "part" ? "моей части" : "проекту"}</small>
        </div>
      </section>
    </>
  );
}

function RtFact({
  label,
  value,
  sub,
  tone = "",
}: {
  label: string;
  value: ReactNode;
  sub: string;
  tone?: "" | "good" | "warn";
}) {
  const cls = tone ? ` rt-fact is-${tone}` : " rt-fact";
  return (
    <div className={cls.trim()}>
      <small>{label}</small>
      <strong>{value}</strong>
      <span>{sub}</span>
    </div>
  );
}