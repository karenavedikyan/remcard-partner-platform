"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtTopTabs } from "@/components/repair-projects/RtTopTabs";
import { RepairProjectTaskBoardRow as TaskBoardRow } from "@/components/repair-projects/tasks/RepairProjectTaskBoardRow";
import {
  fetchRepairProjectDetail,
  fetchRepairProjects,
  fetchRepairProjectsTasksBoard,
  patchRepairProjectTask,
} from "@/lib/repair-projects/api";
import {
  addDaysIso,
  dueMatchesFilter,
  flattenBoardGroups,
  memberInitials,
  sumLineForOpenTasks,
  todayIsoLocal,
} from "@/lib/repair-projects/team-logic";
import type {
  RepairProjectTaskBoardGroup,
  RepairProjectTaskBoardRow,
  TasksBoardScope,
  TasksDueFilter,
} from "@/lib/repair-projects/team-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import { repairProjectPath, repairProjectStagePath } from "@/lib/repair-projects/routes";

const SLICE = 5;

export function RepairProjectsTasksWorkspace() {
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
  const todayIso = todayIsoLocal();
  const weekIso = addDaysIso(todayIso, 7);

  const load = useCallback(async () => {
    const [list, raw, givenBoard] = await Promise.all([
      fetchRepairProjects(),
      fetchRepairProjectsTasksBoard({ scope }),
      fetchRepairProjectsTasksBoard({ scope: "given" }),
    ]);
    setListMeta(list);
    setBoard(raw);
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
      void fetchRepairProjectDetail(pid).then((detail) => {
        const map = Object.fromEntries(
          detail.r.stages.map((s) => [s.id, s.stageL1Id] as const),
        );
        setStageL1Maps((prev) => ({ ...prev, [pid]: map }));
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

  const groups: Array<{ key: string; head: ReactNode; tasks: RepairProjectTaskBoardRow[] }> =
    useMemo(() => {
      if (groupMode === "who") {
        return people
          .map((name) => ({
            key: name,
            tasks: open.filter((t) => t.who === name),
            head: (
              <>
                <span className="rt-ava">{memberInitials(name)}</span>
                <div className="rt-tg-title">
                  <strong>{name}</strong>
                  <small>
                    Исполнитель · {sumLineForOpenTasks(open.filter((t) => t.who === name), todayIso)}
                  </small>
                </div>
              </>
            ),
          }))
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
    }, [groupMode, people, routes, open, todayIso]);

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

  const metaFor = (task: RepairProjectTaskBoardRow) => {
    const parts: string[] = [];
    if (
      groupMode === "route" &&
      routes.length > 1 &&
      !route &&
      scope === "given"
    ) {
      parts.push(task.projectName);
    }
    parts.push(task.stageName);
    if (task.stepLabel) parts.push(task.stepLabel);
    if (scope === "given" && groupMode !== "who" && task.who) parts.push(task.who);
    return parts;
  };

  const stageL1 = (task: RepairProjectTaskBoardRow) =>
    stageL1Maps[task.projectId]?.[task.stageId];

  const filteredActive = !!(route || who || due);

  return (
    <div className="stack rt-section" data-testid="routes-section">
      <RtTopTabs
        active="tasks"
        purchasesTodoCount={listMeta?.purchasesTodoCount}
        tasksTodoCount={listMeta?.myTasksTodoCount ?? board?.myTasksCount}
      />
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
            Мои <b>{listMeta?.myTasksTodoCount ?? board?.myTasksCount ?? 0}</b>
          </button>
          <button
            type="button"
            className="rt-chip"
            aria-pressed={scope === "given"}
            data-testid="rt-task-scope-given"
            onClick={() => setScope("given")}
          >
            Поручено мной <b>{givenCount}</b>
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
                    stageL1Id={stageL1(task)}
                    busy={busyTask === task.taskId}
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
      <small className="muted">
        Здесь собраны задачи со всех проектов. Отметка выполнения сохраняется в этапе.
      </small>
    </div>
  );
}