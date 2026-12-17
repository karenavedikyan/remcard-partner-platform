import Link from "next/link";
import type { ReactNode } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtOwnTag } from "@/components/repair-projects/RtOwnTag";
import type { RepairProjectRoute, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import {
  countStagesByOwn,
  OWN_RU,
  projectShared,
  stageOwn,
  stageOwnExecutorNames,
  stageOwnOthersLabel,
  type StageOwnKind,
} from "@/lib/repair-projects/ownership";
import {
  projectTeamMode,
  resolvedTeamRights,
  stageTeamMode,
  TEAM_MODE,
  teamModeIcon,
} from "@/lib/repair-projects/team-rights-logic";
import {
  countStagesDone,
  currentProjectStage,
  navigatorStageIcon,
  routeMilestones,
  stageMapByL1,
  trackStationFill,
  trackStationSubtitle,
} from "@/lib/repair-projects/project-route-logic";
import { repairProjectStagePath } from "@/lib/repair-projects/routes";
import { pluralRu } from "@/lib/repair-projects/format";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  r: RepairProjectRoute;
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
};

export function RepairProjectRouteMap({ r, viewer, navigator }: Props) {
  const leadMemberId = r.members.find((m) => m.role === "lead")?.id ?? viewer.memberId;
  const shared = projectShared(r, viewer.memberId, leadMemberId ?? null);
  const mine = stageMapByL1(r.stages);
  const here = r.state !== "done" && r.stages.length ? currentProjectStage(r.stages) : null;
  const all = navigator.stages;
  const miles = routeMilestones(r);
  const got = miles.filter((m) => m.got).length;
  const accepted = countStagesDone(r.stages);
  const teamRights = resolvedTeamRights(r, viewer.isLead);
  const projectMode = projectTeamMode(teamRights, viewer.isLead);
  const projectTeamLabel = projectMode ? TEAM_MODE[projectMode][1] : null;
  const projectTeamIcon = projectMode ? teamModeIcon(projectMode) : "eye";
  const headlineRight =
    r.scope === "part"
      ? "Выделена ваша часть"
      : `Принято ${accepted} из ${r.stages.length} ${pluralRu(r.stages.length, "этапа", "этапов", "этапов")}`;

  return (
    <section className="panel stack rt-map" data-testid="rt-map">
      <div className="row between">
        <h3>Проект: от старта до финиша</h3>
        <small>{headlineRight}</small>
      </div>
      <div className="rt-track-wrap">
        <ol className="rt-track" style={{ ["--n" as string]: all.length }} data-testid="rt-track">
          {all.map((st, k) => {
            const m = mine.get(st.id);
            const prev = k ? mine.get(all[k - 1]!.id) : undefined;
            const fill = trackStationFill(m, prev);
            const isHere = !!(m && here && m.id === here.id);
            const ownKind = m && shared ? stageOwn(m, viewer.memberId, leadMemberId ?? null) : null;
            const cls = [
              m ? `is-mine is-${m.status}` : "is-other",
              isHere ? "is-here" : "",
              ownKind ? `is-own-${ownKind}` : "",
            ]
              .filter(Boolean)
              .join(" ");
            const inner = (
              <>
                <span className="rt-track-dot">
                  {m ? (
                    m.status === "done" ? (
                      <RtIconByName name="check" />
                    ) : m.status === "todo" ? (
                      <b>{k + 1}</b>
                    ) : (
                      <RtIconByName name={st.icon ?? navigatorStageIcon(navigator, st.id)} />
                    )
                  ) : (
                    <RtIconByName name={r.scope === "part" ? "lock" : "minus"} />
                  )}
                </span>
                <span className="rt-track-text">
                  {isHere ? (
                    <i className="rt-track-here" data-testid="rt-track-here">
                      Вы здесь
                    </i>
                  ) : null}
                  <strong>{st.title ?? st.id}</strong>
                  <small>
                    {m
                      ? trackStationSubtitle(m)
                      : r.scope === "part"
                        ? "Не моя часть"
                        : "Нет в проекте"}
                  </small>
                  {m && shared && ownKind ? (
                    <RtOwnTag
                      kind={ownKind}
                      testId="rt-track-who"
                      teamIcon={
                        ownKind === "team"
                          ? teamModeIcon(
                              stageTeamMode(
                                viewer,
                                m,
                                leadMemberId ?? null,
                                teamRights,
                              ) ?? projectMode ?? "view",
                            )
                          : "eye"
                      }
                      othersLabel={
                        ownKind === "me"
                          ? ""
                          : stageOwnOthersLabel(m, r.members, viewer.memberId, leadMemberId ?? null)
                      }
                      title={stageOwnExecutorNames(
                        m,
                        r.members,
                        viewer.memberId,
                        leadMemberId ?? null,
                      )}
                    />
                  ) : null}
                </span>
              </>
            );
            return (
              <li
                key={st.id}
                className={cls}
                style={fill != null ? { ["--fill" as string]: `${fill}%` } : undefined}
              >
                {m ? (
                  <Link
                    href={repairProjectStagePath(r.id, st.id)}
                    data-testid={`rt-line-${st.id}`}
                  >
                    {inner}
                  </Link>
                ) : (
                  <div>{inner}</div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      {shared ? (
        <OwnLegend
          counts={countStagesByOwn(r.stages, viewer.memberId, leadMemberId ?? null)}
          teamModeLabel={projectTeamLabel}
          teamIcon={projectTeamIcon}
        />
      ) : null}
      <details className="rt-legend" data-testid="rt-legend">
        <summary>
          <RtIconByName name="circle-help" />
          Как меняется карта
          <RtIconByName name="chevron-down" />
        </summary>
        <LegendContent scopePart={r.scope === "part"} />
      </details>
      {r.scope === "part" ? (
        <p className="notice">
          <RtIconByName name="lock" />
          <span>
            В этом проекте вы видите только свою часть. Остальные этапы ведут другие
            специалисты, их данные вам не показываются.
          </span>
        </p>
      ) : null}
      <div className="rt-miles-head">
        <p className="rt-label">Вехи проекта</p>
        <small>
          {got} из {miles.length}
        </small>
      </div>
      <ul className="rt-miles" data-testid="rt-miles">
        {miles.map((m) => (
          <li key={m.label} className={`rt-mile${m.got ? " is-got" : ""}`}>
            <span>
              <RtIconByName name={m.got ? m.icon : "lock"} />
            </span>
            {m.label}
          </li>
        ))}
      </ul>
    </section>
  );
}

function LegendContent({ scopePart }: { scopePart: boolean }) {
  const submitLabel = scopePart ? "«Сдать этап»" : "«Сдать заказчику»";
  const acceptLabel = scopePart ? "ведущий принял" : "заказчик принял";
  return (
    <>
      <ol className="rt-legend-chain">
        <LegendStep cls="is-todo" dot={<b>1</b>} name="Впереди" text="номер и дата старта" />
        <LegendGo text="«Начать этап»" />
        <LegendStep
          cls="is-active"
          dot={<RtIconByName name="hammer" />}
          name="В работе"
          text="процент по задачам"
        />
        <LegendGo text={submitLabel} />
        <LegendStep
          cls="is-review"
          dot={<RtIconByName name="hourglass" />}
          name="На приёмке"
          text={scopePart ? "ждёт ведущего" : "ждёт заказчика"}
        />
        <LegendGo text={acceptLabel} />
        <LegendStep
          cls="is-done"
          dot={<RtIconByName name="check" />}
          name="Принят"
          text="галочка и дата"
        />
      </ol>
      <p className="rt-legend-note">
        Метка «Вы здесь» стоит на текущем этапе и сама переходит дальше, когда этап принят. Линия
        закрашивается по мере выполнения задач. Добавили или убрали этап в «Мои этапы» — станция
        появится или исчезнет.
      </p>
    </>
  );
}

function LegendStep({
  cls,
  dot,
  name,
  text,
}: {
  cls: string;
  dot: ReactNode;
  name: string;
  text: string;
}) {
  return (
    <li className={`rt-legend-st ${cls}`}>
      <span className="rt-track-dot">{dot}</span>
      <span>
        <strong>{name}</strong>
        <small>{text}</small>
      </span>
    </li>
  );
}

function OwnLegend({
  counts,
  teamModeLabel,
  teamIcon,
}: {
  counts: Record<StageOwnKind, number>;
  teamModeLabel: string | null;
  teamIcon: "eye" | "pencil" | "lock";
}) {
  const kinds: StageOwnKind[] = ["me", "mix", "team"];
  return (
    <ul className="rt-own-legend" data-testid="rt-own-legend">
      {kinds
        .filter((k) => counts[k] > 0)
        .map((k) => (
          <li key={k} data-own={k}>
            <RtOwnTag kind={k} swatch teamIcon={k === "team" ? teamIcon : "eye"} />
            <span>
              <b>
                {OWN_RU[k]} · {counts[k]}
              </b>
              {k === "team" && teamModeLabel ? ` — ${teamModeLabel}` : ""}
            </span>
          </li>
        ))}
    </ul>
  );
}

function LegendGo({ text }: { text: string }) {
  return (
    <li className="rt-legend-go" aria-hidden="true">
      <RtIconByName name="arrow-right" />
      <small>{text}</small>
    </li>
  );
}