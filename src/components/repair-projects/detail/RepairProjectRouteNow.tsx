import Link from "next/link";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { RepairProjectRoute, RepairProjectRouteStage } from "@/lib/repair-projects/detail-types";
import {
  currentProjectStage,
  formatDateShortRu,
  navigatorStageIcon,
  routeNowCta,
  routeNowEyebrow,
  routeNowNextLine,
  stagePathSteps,
} from "@/lib/repair-projects/project-route-logic";
import { repairProjectStagePath } from "@/lib/repair-projects/routes";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import type { RepairProjectViewer } from "@/lib/repair-projects/detail-types";

type Props = {
  r: RepairProjectRoute;
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
};

export function RepairProjectRouteNow({ r, viewer, navigator }: Props) {
  if (!r.stages.length || r.state === "done") return null;
  const cur = currentProjectStage(r.stages);
  if (!cur) return null;
  const idx = r.stages.indexOf(cur);
  const icon = navigatorStageIcon(navigator, cur.stageL1Id);
  const path = stagePathSteps(cur);
  const next = routeNowNextLine(cur, viewer, r.members);
  const cta = routeNowCta(cur);
  const stageHref = repairProjectStagePath(r.id, cur.stageL1Id, "tasks");
  const also = r.stages.filter(
    (x) => x !== cur && (x.status === "active" || x.status === "review"),
  );
  const dateLine =
    cur.startDate && cur.finishDate
      ? `${formatDateShortRu(cur.startDate) ?? ""} — ${formatDateShortRu(cur.finishDate) ?? ""}`
      : cur.startDate
        ? formatDateShortRu(cur.startDate)
        : null;

  return (
    <section className="panel rt-now" data-testid="rt-now">
      <span className="rt-now-ico">
        <RtIconByName name={icon} />
      </span>
      <div className="rt-now-main">
        <p className="rt-eyebrow">{routeNowEyebrow(cur, idx, r.stages.length)}</p>
        <h3>{cur.name}</h3>
        {dateLine ? <small>{dateLine}</small> : null}
        <StagePath at={path.at} fillPercent={path.fillPercent} steps={path.steps} />
        <NowNext line={next} />
        {also.length ? (
          <p className="rt-now-also">
            Ещё в работе:{" "}
            {also.map((st, i) => (
              <span key={st.stageL1Id}>
                {i ? ", " : ""}
                <Link
                  href={repairProjectStagePath(r.id, st.stageL1Id, "tasks")}
                  className="linkbtn"
                >
                  {st.name} · {st.progress}%
                </Link>
              </span>
            ))}
          </p>
        ) : null}
      </div>
      <div className="rt-now-cta">
        <Link
          href={stageHref}
          className={`btn${cta.primary ? " primary" : ""}`}
          data-testid="rt-now-open"
        >
          <RtIconByName name={cta.icon} />
          {cta.label}
        </Link>
      </div>
    </section>
  );
}

function StagePath({
  at,
  fillPercent,
  steps,
}: {
  at: number;
  fillPercent: number;
  steps: Array<{ title: string; subtitle: string }>;
}) {
  return (
    <ol className="rt-path" data-testid="rt-path" data-rt-at={at} aria-label="Путь этапа">
      {steps.map((step, k) => {
        const cls =
          k < at ? "is-ok" : k === at ? "is-now" : "";
        const style =
          k === 0 && fillPercent ? ({ ["--fill" as string]: `${fillPercent}%` } as const) : undefined;
        return (
          <li
            key={step.title}
            className={cls}
            aria-current={k === at ? "step" : undefined}
            style={style}
          >
            <span className="rt-path-dot">
              {k < at ? <RtIconByName name="check" /> : k + 1}
            </span>
            <span className="rt-path-text">
              <b>{step.title}</b>
              <small>{step.subtitle}</small>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function NowNext({
  line,
}: {
  line: ReturnType<typeof routeNowNextLine>;
}) {
  if (line.kind === "todo") {
    return (
      <p className="rt-now-next" data-testid="rt-now-next">
        <RtIconByName name="corner-down-right" />
        <span>
          <b>Сейчас:</b> начните этап, когда приступите к работам — заказчик увидит, что работы
          идут.
        </span>
      </p>
    );
  }
  if (line.kind === "review") {
    return (
      <p className="rt-now-next" data-testid="rt-now-next">
        <RtIconByName name="clock" />
        <span>
          <b>Этап сдан заказчику.</b> Ответ придёт уведомлением: этап примут или вернут с
          замечаниями.
        </span>
      </p>
    );
  }
  if (line.kind === "all-done") {
    return (
      <p className="rt-now-next" data-testid="rt-now-next">
        <RtIconByName name="circle-check" />
        <span>
          <b>Все задачи выполнены.</b> Осталось сдать этап заказчику.
        </span>
      </p>
    );
  }
  return (
    <p className="rt-now-next" data-testid="rt-now-next">
      <RtIconByName name="corner-down-right" />
      <span>
        <b>{line.yours ? "Ваша следующая задача" : "Следующая задача"}:</b> {line.title}
        {!line.yours && line.responsible ? ` — ${line.responsible}` : ""}
        {line.due ? ` · до ${line.due}` : ""}
      </span>
    </p>
  );
}