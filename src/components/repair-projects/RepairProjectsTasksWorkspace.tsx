"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectsPageChrome } from "@/components/repair-projects/RepairProjectsPageChrome";
import { RepairProjectTaskBoardRow as TaskBoardRow } from "@/components/repair-projects/tasks/RepairProjectTaskBoardRow";
import { RepairProjectTaskRemindButton } from "@/components/repair-projects/team/RepairProjectTaskRemindButton";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchNavigatorRef,
  fetchRepairProjectDetail,
  fetchRepairProjects,
  fetchRepairProjectsTasksBoard,
  patchRepairProjectTask,
  postRepairProjectTeamMemberRemind,
} from "@/lib/repair-projects/api";
import { REPAIR_TEAM_REMIND_NO_CHANNEL } from "@/lib/repair-projects/team-remind-logic";
import {
  addDaysIso,
  dueMatchesFilter,
  flattenBoardGroups,
  memberInitials,
  stepTitleMapForProject,
  sumLineForOpenTasks,
  taskBoardDueSuffix,
  taskBoardRowMetaParts,
  todayIsoLocal,
} from "@/lib/repair-projects/team-logic";
import type {
  RepairProjectTaskBoardGroup,
  RepairProjectTaskBoardRow,
  TasksBoardScope,
  TasksDueFilter,
} from "@/lib/repair-projects/team-types";
import type { TasksBoardMemberHint } from "@/lib/repair-projects/worker-types";
import { repairProjectsShowPeopleTab } from "@/lib/repair-projects/people-logic";
import { publishRepairProjectsListMeta } from "@/lib/repair-projects/repair-projects-viewer-mode";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import { repairProjectPath, repairProjectStagePath } from "@/lib/repair-projects/routes";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { taskBoardViewOnly } from "@/lib/repair-projects/team-rights-logic";

const SLICE = 5;

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsTasksWorkspace({ pageEyebrow }: Props) {
  const [listMeta, setListMeta] = useState<RepairProjectListResponse | null>(null);
  const [givenCount, setGivenCount] = useState(0);
  const [board, setBoard] = useState<Awaited<ReturnType<typeof fetchRepairProjectsTasksBoard>> | null>(
    null,
  );
  const [scope, setScope] = useState<TasksBoardScope>("mine");
  const [route, setRoute] = useState("");
  const [who, setWho] = useState("");
  const [due, setDue] = useState<TasksDueFilter>("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [stageL1Maps, setStageL1Maps] = useState<Record<string, Record<string, string>>>({});
  const [projectDetails, setProjectDetails] = useState<
    Record<string, RepairProjectDetailResponse>
  >({});
  const [stepTitleMaps, setStepTitleMaps] = useState<Record<string, Record<string, string>>>({});
  const [mineChipCount, setMineChipCount] = useState(0);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const todayIso = todayIsoLocal();
  const weekIso = addDaysIso(todayIso, 7);

  const load = useCallback(async () => {
    const [list, raw, mineBoard, givenBoard] = await Promise.all([
      fetchRepairProjects(),
      fetchRepairProjectsTasksBoard({ scope }),
      fetchRepairProjectsTasksBoard({ scope: "mine" }),
      fetchRepairProjectsTasksBoard({ scope: "given" }),
    ]);
    publishRepairProjectsListMeta(list);
    setListMeta(list);
    setBoard(raw);
    setMineChipCount(list.myTasksTodoCount ?? mineBoard.summary.open);
    setGivenCount(givenBoard.summary.open);
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const allRows = useMemo(
    () => (board ? flattenBoardGroups(board.groups) : []),
    [board],
  );

  const projectIds = useMemo(
    () => [...new Set(allRows.map((t) => t.projectId))],
    [allRows],
  );

  useEffect(() => {
    for (const pid of projectIds) {
      if (stageL1Maps[pid]) continue;
      void fetchRepairProjectDetail(pid).then(async (detail) => {
        const map = Object.fromEntries(
          detail.r.stages.map((s) => [s.id, s.stageL1Id] as const),
        );
        const roomType =
          detail.r.roomScope === "room" ? detail.r.roomType : null;
        const nav = await fetchNavigatorRef(detail.r.obj.objectType, roomType);
        const titles = stepTitleMapForProject(detail.r.stages, nav);
        setStageL1Maps((prev) => ({ ...prev, [pid]: map }));
        setStepTitleMaps((prev) => ({ ...prev, [pid]: titles }));
        setProjectDetails((prev) => ({ ...prev, [pid]: detail }));
      });
    }
  }, [projectIds, stageL1Maps]);

  const routes = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of allRows) map.set(t.projectId, t.projectName);
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [allRows]);

  const people = useMemo(() => {
    if (scope !== "given") return [];
    const names = new Set<string>();
    for (const t of allRows) {
      if (t.who) names.add(t.who);
    }
    return [...names];
  }, [allRows, scope]);

  const filtered = useMemo(() => {
    return allRows.filter((t) => {
      if (route && t.projectId !== route) return false;
      if (who && t.who !== who && t.whoMemberId !== who) return false;
      if (!dueMatchesFilter(due, t, todayIso, weekIso)) return false;
      return true;
    });
  }, [allRows, route, who, due, todayIso, weekIso]);

  const open = useMemo(
    () =>
      filtered
        .filter((t) => !t.done)
        .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999")),
    [filtered],
  );

  const doneTasks = useMemo(() => {
    if (due) return [];
    return allRows
      .filter((t) => {
        if (!t.done) return false;
        if (route && t.projectId !== route) return false;
        if (who && t.who !== who && t.whoMemberId !== who) return false;
        return true;
      })
      .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  }, [allRows, due, route, who]);

  const openBase = useMemo(
    () =>
      allRows.filter((t) => {
        if (!t.done && route && t.projectId !== route) return false;
        if (who && t.who !== who && t.whoMemberId !== who) return false;
        return !t.done;
      }),
    [allRows, route, who],
  );

  const cnt = (pred: (t: RepairProjectTaskBoardRow) => boolean) =>
    openBase.filter(pred).length;

  const dueOpts: Array<[TasksDueFilter, string]> = [
    ["", "Любой срок"],
    ["over", `Просрочено · ${cnt((t) => t.overdue)}`],
    [
      "week",
      `Ближайшие 7 дней · ${cnt(
        (t) => !t.overdue && !!t.due && t.due >= todayIso && t.due <= weekIso,
      )}`,
    ],
    ["none", `Без срока · ${cnt((t) => !t.due)}`],
  ];

  const groupMode =
    scope === "given" && !who ? ("who" as const) : ("route" as const);

  const memberHintByName = useMemo(() => {
    const map = new Map<string, TasksBoardMemberHint>();
    for (const h of board?.memberHints ?? []) {
      map.set(h.name, h);
    }
    return map;
  }, [board?.memberHints]);

  const groups: Array<{ key: string; head: ReactNode; tasks: RepairProjectTaskBoardRow[] }> =
    useMemo(() => {
      if (groupMode === "who") {
        return people
          .map((name) => {
            const tasks = open.filter((t) => t.who === name);
            const hint = memberHintByName.get(name);
            const sample = tasks[0];
            return {
              key: name,
              tasks,
              head: (
                <>
                  <span className="rt-ava">{memberInitials(name)}</span>
                  <div className="rt-tg-title">
                    <strong>{name}</strong>
                    <small>
                      {hint?.access === "by_link" ? "По ссылке" : "Исполнитель"} ·{" "}
                      {sumLineForOpenTasks(tasks, todayIso)}
                    </small>
                  </div>
                  {scope === "given" && sample?.whoMemberId ? (
                    <RepairProjectTaskRemindButton
                      name={name}
                      access={hint?.access ?? "in_remcard"}
                      workerPublicToken={hint?.workerLink?.publicToken}
                      onProfRemind={async () => {
                        if (!sample.whoMemberId) {
                          return {
                            ok: false as const,
                            reason: "error" as const,
                            message: "Не удалось отправить напоминание.",
                          };
                        }
                        try {
                          await postRepairProjectTeamMemberRemind(
                            sample.projectId,
                            sample.whoMemberId,
                          );
                          return { ok: true as const };
                        } catch (caught) {
                          if (
                            caught instanceof RemcardApiError &&
                            caught.status === 503 &&
                            caught.body?.errorCode === REPAIR_TEAM_REMIND_NO_CHANNEL
                          ) {
                            return { ok: false as const, reason: "no_channel" as const };
                          }
                          const message =
                            caught instanceof RemcardApiError && caught.message
                              ? caught.message
                              : "Не удалось отправить напоминание. Повторите позже.";
                          return { ok: false as const, reason: "error" as const, message };
                        }
                      }}
                      onSay={setSayMessage}
                    />
                  ) : null}
                </>
              ),
            };
          })
          .filter((g) => g.tasks.length);
      }
      return routes
        .map((r) => ({
          key: r.id,
          tasks: open.filter((t) => t.projectId === r.id),
          head: (
            <>
              <span className="rt-ico">
                <RtIconByName name="route" />
              </span>
              <div className="rt-tg-title">
                <strong>{r.name}</strong>
                <small>
                  {sumLineForOpenTasks(open.filter((t) => t.projectId === r.id), todayIso)}
                </small>
              </div>
              <Link
                href={repairProjectPath(r.id)}
                className="btn ghost rt-btn-sm"
                aria-label={`Открыть проект: ${r.name}`}
              >
                <span>Открыть проект</span>
                <RtIconByName name="arrow-right" />
              </Link>
            </>
          ),
        }))
        .filter((g) => g.tasks.length);
    }, [groupMode, people, routes, open, todayIso, memberHintByName, scope]);

  const toggleDone = async (task: RepairProjectTaskBoardRow, done: boolean) => {
    if (!done) return;
    setBusyTask(task.taskId);
    try {
      await patchRepairProjectTask(task.projectId, task.taskId, { done: true });
      await load();
    } finally {
      setBusyTask(null);
    }
  };

  const metaFor = (task: RepairProjectTaskBoardRow) =>
    taskBoardRowMetaParts({
      scope,
      groupMode,
      showProjectName:
        groupMode === "route" &&
        routes.length > 1 &&
        !route &&
        scope === "given",
      projectName: task.projectName,
      stageName: task.stageName,
      stepLabel: task.stepLabel,
      who: task.who,
      stepTitleById: stepTitleMaps[task.projectId],
    });

  const stageL1 = (task: RepairProjectTaskBoardRow) =>
    stageL1Maps[task.projectId]?.[task.stageId];

  const taskRowViewOnly = (task: RepairProjectTaskBoardRow) => {
    const detail = projectDetails[task.projectId];
    if (!detail) return false;
    return taskBoardViewOnly(detail, task.stageId);
  };

  const filteredActive = !!(route || who || due);

  return (
    <RepairProjectsPageChrome
      pageEyebrow={pageEyebrow}
      activeTopTab="tasks"
      showPeopleTab={repairProjectsShowPeopleTab(listMeta?.projects ?? [])}
      listMeta={listMeta}
      listMetaLoading={!listMeta}
      purchasesTodoCount={listMeta?.purchasesTodoCount}
      tasksTodoCount={listMeta?.myTasksTodoCount ?? mineChipCount}
      view="tasks"
    >
      {sayMessage ? (
        <p className="notice" role="status" data-testid="rt-tasks-say">
          {sayMessage}
        </p>
      ) : null}
      <div className="rt-toolbar rt-taskbar">
        <div className="rt-chips" role="group" aria-label="Чьи задачи">
          <button
            type="button"
            className="rt-chip"
            aria-pressed={scope === "mine"}
            data-testid="rt-task-scope-mine"
            onClick={() => {
              setScope("mine");
              setWho("");
            }}
          >
            Мне <b>{mineChipCount}</b>
          </button>
          <button
            type="button"
            className="rt-chip"
            aria-pressed={scope === "given"}
            data-testid="rt-task-scope-given"
            onClick={() => setScope("given")}
          >
            Я поручил <b>{givenCount}</b>
          </button>
        </div>
        <div className="rt-taskfilters" data-testid="rt-taskfilters">
          <select
            aria-label="Объект"
            value={route}
            onChange={(e) => setRoute(e.target.value)}
          >
            <option value="">Все объекты</option>
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          {scope === "given" ? (
            <select aria-label="Ответственный" value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="">Вся команда</option>
              {people.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          ) : null}
          <select
            aria-label="Срок"
            value={due}
            onChange={(e) => setDue(e.target.value as TasksDueFilter)}
          >
            {dueOpts.map(([k, l]) => (
              <option key={k || "all"} value={k}>
                {l}
              </option>
            ))}
          </select>
          {filteredActive ? (
            <RtButton
              variant="ghost"
              className="rt-btn-sm"
              data-testid="rt-task-reset"
              onClick={() => {
                setRoute("");
                setWho("");
                setDue("");
              }}
            >
              <RtIconByName name="x" />
              Сбросить
            </RtButton>
          ) : null}
        </div>
      </div>

      <section className="panel stack" data-testid="rt-tasks">
        <div className="rt-tasks-top">
          <div>
            <h3>{scope === "given" ? "В работе у команды" : "Нужно сделать"}</h3>
            <small>
              {open.length
                ? sumLineForOpenTasks(open, todayIso)
                : "открытых задач нет"}
              {filteredActive ? " · по фильтру" : ""}
            </small>
          </div>
        </div>
        {groups.map((g) => {
          const showAll = expanded[g.key];
          const slice = showAll ? g.tasks : g.tasks.slice(0, SLICE);
          return (
            <div key={g.key} className="rt-tg" data-testid="rt-task-group">
              <div className="rt-tg-head">{g.head}</div>
              <div className="rt-tasks">
                {slice.map((task) => (
                  <TaskBoardRow
                    key={task.taskId}
                    task={task}
                    metaParts={metaFor(task)}
                    dueSuffix={taskBoardDueSuffix(task.due)}
                    stageL1Id={stageL1(task)}
                    busy={busyTask === task.taskId}
                    viewOnly={taskRowViewOnly(task)}
                    onToggleDone={toggleDone}
                  />
                ))}
              </div>
              {g.tasks.length > SLICE ? (
                <button
                  type="button"
                  className="rt-tg-more"
                  data-testid="rt-task-more"
                  onClick={() =>
                    setExpanded((prev) => ({ ...prev, [g.key]: !prev[g.key] }))
                  }
                >
                  {showAll ? (
                    <>
                      <RtIconByName name="chevron-up" />
                      Свернуть
                    </>
                  ) : (
                    <>
                      <RtIconByName name="chevron-down" />
                      Показать ещё {g.tasks.length - SLICE}
                    </>
                  )}
                </button>
              ) : null}
            </div>
          );
        })}
        {!groups.length ? (
          <p className="muted">
            {filteredActive
              ? "По этому фильтру открытых задач нет."
              : "Открытых задач нет."}
          </p>
        ) : null}
      </section>
      {doneTasks.length ? (
        <details className="rt-history panel">
          <summary>Выполнено · {doneTasks.length}</summary>
          <div className="rt-tasks">
            {doneTasks.map((task) => (
              <TaskBoardRow
                key={task.taskId}
                task={task}
                metaParts={metaFor(task)}
                dueSuffix={taskBoardDueSuffix(task.due)}
                stageL1Id={stageL1(task)}
                busy={busyTask === task.taskId}
                viewOnly={taskRowViewOnly(task)}
                onToggleDone={toggleDone}
              />
            ))}
          </div>
        </details>
      ) : null}
      <small className="muted">
        Здесь собраны задачи со всех проектов. Поручения приходят и в бот RemCard PROF:
        исполнитель может отметить задачу выполненной прямо оттуда.
      </small>
    </RepairProjectsPageChrome>
  );
}