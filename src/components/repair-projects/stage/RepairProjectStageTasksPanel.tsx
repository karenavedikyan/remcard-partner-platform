"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  RepairProjectBulkBar,
  RepairProjectNodeBar,
} from "@/components/repair-projects/stage/RepairProjectNodeBar";
import { RepairProjectTaskRow } from "@/components/repair-projects/stage/RepairProjectTaskRow";
import type {
  RepairProjectMember,
  RepairProjectRouteStage,
  RepairProjectRouteTask,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { formatRub } from "@/lib/repair-projects/format";
import {
  activeTasks,
  isReadOnlyStage,
  leadMemberIdFromRoute,
  skippedNavigatorSteps,
  skippedTasksForNode,
  stageTasksFooterHint,
  stepGroups,
  stepWhoLabel,
  tasksForNavigatorStep,
  tasksHeadCopy,
  type StageTaskStepGroup,
  type StageTaskSubGroup,
} from "@/lib/repair-projects/stage-tasks-logic";
import { pluralRu } from "@/lib/repair-projects/format";
import { RepairProjectStageTimerBlock } from "@/components/repair-projects/stage/RepairProjectStageTimerBlock";
import {
  canMutateStageExtras,
  collectStepNavTaskIds,
  photosForStep,
} from "@/lib/repair-projects/stage-extras-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import type { useRepairProjectMutations } from "@/components/repair-projects/stage/useRepairProjectMutations";
import type { RepairProjectSay } from "@/components/repair-projects/stage/useRepairProjectMutations";

type Mutations = ReturnType<typeof useRepairProjectMutations>;

type Props = {
  stage: RepairProjectRouteStage;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
  mutations: Mutations;
  say: RepairProjectSay;
  onOpenTask: (task: RepairProjectRouteTask) => void;
  onAddSub: (ctx: { parentStepL2Id: string | null; parentSubStageId: string | null }) => void;
  onRenameSub: (subId: string, title: string) => void;
  onDeleteSub: (subId: string) => void;
  onWorkAdd: () => void;
  revealSub: {
    subId: string;
    parentStepL2Id: string | null;
    parentSubStageId: string | null;
  } | null;
  onRevealSubDone: () => void;
  busy?: boolean;
  onPhotoAdd?: (stepId: string | null) => void;
  onAssign?: (workKey: string) => void;
  interactionReadOnly?: boolean;
};

type SelState = { nodeKey: string; stepId: string | null; taskIds: string[] } | null;

export function RepairProjectStageTasksPanel({
  stage,
  members,
  viewer,
  navigator,
  mutations,
  say,
  onOpenTask,
  onAddSub,
  onRenameSub,
  onDeleteSub,
  onWorkAdd,
  revealSub,
  onRevealSubDone,
  busy,
  onPhotoAdd,
  onAssign,
  interactionReadOnly,
}: Props) {
  const readOnly = interactionReadOnly ?? isReadOnlyStage(viewer);
  const showAssign = viewer.isLead && !readOnly && stage.status !== "done";
  const groups = useMemo(
    () => stepGroups(stage, navigator, stage.stageL1Id),
    [stage, navigator, stage.stageL1Id],
  );
  const head = tasksHeadCopy(groups, stage);
  const leadId = leadMemberIdFromRoute({ members });
  const hasSteps = groups.some((g) => g.id !== "__own__");
  const [sel, setSel] = useState<SelState>(null);
  const [openSteps, setOpenSteps] = useState<Record<string, boolean>>({});

  const skippedSteps = skippedNavigatorSteps(stage, navigator, stage.stageL1Id, groups);

  const toggleStepOpen = (id: string, open: boolean) => {
    setOpenSteps((prev) => ({ ...prev, [id]: open }));
  };

  useEffect(() => {
    if (!revealSub) return;
    const opens: Record<string, boolean> = {
      [revealSub.subId]: true,
    };
    if (revealSub.parentStepL2Id) opens[revealSub.parentStepL2Id] = true;
    if (revealSub.parentSubStageId) opens[revealSub.parentSubStageId] = true;
    setOpenSteps((prev) => ({ ...prev, ...opens }));
    const timer = window.setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>(
        `[data-rt-step-add="${revealSub.subId}"] input[name=title]`,
      );
      input?.scrollIntoView({ block: "center", behavior: "smooth" });
      input?.focus({ preventScroll: true });
      onRevealSubDone();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [revealSub, onRevealSubDone]);

  const liveTasksForNode = (nodeTasks: RepairProjectRouteTask[]) =>
    nodeTasks.filter((t) => !t.skipped);

  const runBulk = async (
    action: "complete" | "skip" | "unskip",
    ids: string[],
    message: string,
  ) => {
    if (!ids.length) return;
    const ok = await mutations.bulkTasks({ action, taskIds: ids });
    if (ok) say(message);
  };

  const restoreSkippedStep = async (stepId: string) => {
    const ids = tasksForNavigatorStep(stepId, stage.subs ?? [], stage.tasks).map((t) => t.id);
    if (!ids.length) return;
    const ok = await mutations.bulkTasks({ action: "unskip", taskIds: ids });
    if (ok) say("Подэтап возвращён в проект.");
  };

  const footerHint = stageTasksFooterHint(groups, stage);

  return (
    <section className="panel stack" data-testid="rt-stage-body-tasks">
      {hasSteps ? (
        <div className="rt-tasks-head" data-testid="rt-tasks-head">
          <span>
            {head.substagesCount}{" "}
            {pluralRu(head.substagesCount, "подэтап", "подэтапа", "подэтапов")} · {head.done} из{" "}
            {head.total} {pluralRu(head.total, "задачи", "задач", "задач")}
          </span>
          <span>
            {head.planLabel ? (
              <>
                План по задачам: <strong>{head.planLabel}</strong>
              </>
            ) : (
              "Плановые суммы не внесены"
            )}
          </span>
        </div>
      ) : null}
      <div className="rt-steps-list">
        {groups.map((group, index) =>
          group.id === "__own__" && hasSteps ? (
            <OwnStepBlock
              key={group.id}
              group={group}
              members={members}
              viewer={viewer}
              leadId={leadId}
              readOnly={readOnly}
              sel={sel}
              onSetSel={setSel}
              liveTasksForNode={liveTasksForNode}
              mutations={mutations}
              say={say}
              onOpenTask={onOpenTask}
              onAddSub={onAddSub}
              onRenameSub={onRenameSub}
              onDeleteSub={onDeleteSub}
              runBulk={runBulk}
              openSteps={openSteps}
              onToggleStepOpen={toggleStepOpen}
              showAssign={showAssign}
              onAssign={onAssign}
            />
          ) : (
            <StepGroupBlock
              key={group.id}
              group={group}
              index={index}
              stage={stage}
              members={members}
              viewer={viewer}
              leadId={leadId}
              readOnly={readOnly}
              groups={groups}
              openSteps={openSteps}
              sel={sel}
              onToggleStepOpen={toggleStepOpen}
              onSetSel={setSel}
              liveTasksForNode={liveTasksForNode}
              mutations={mutations}
              say={say}
              busy={busy}
              onPhotoAdd={onPhotoAdd}
              onOpenTask={onOpenTask}
              onAddSub={onAddSub}
              onRenameSub={onRenameSub}
              onDeleteSub={onDeleteSub}
              runBulk={runBulk}
              hasStructuredSteps={hasSteps}
              showAssign={showAssign}
              onAssign={onAssign}
            />
          ),
        )}
      </div>
      {skippedSteps.length ? (
        <div className="rt-skipsteps" data-testid="rt-skipped-steps">
          <p className="rt-label">
            Пропущенные подэтапы · {skippedSteps.length}
          </p>
          {skippedSteps.map(({ stepId, title, count }) => (
            <div key={stepId}>
              <span>
                <strong>{title}</strong>
                <small>
                  {" "}
                  {count}{" "}
                  {pluralRu(count, "задача", "задачи", "задач")} · не нужен на этом объекте, в
                  прогресс этапа не входит
                </small>
              </span>
              {!readOnly ? (
                <RtButton
                  type="button"
                  data-testid="rt-step-restore"
                  onClick={() => void restoreSkippedStep(stepId)}
                >
                  <RtIconByName name="undo-2" />
                  Вернуть подэтап
                </RtButton>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      {!readOnly ? (
        <button
          type="button"
          className="rt-chip rt-chip--add rt-steps-add"
          data-testid="rt-work-add"
          onClick={onWorkAdd}
        >
          <RtIconByName name="plus" />
          Добавить подэтап
        </button>
      ) : null}
      {!readOnly ? <small data-testid="rt-tasks-footer-hint">{footerHint}</small> : null}
    </section>
  );
}

function OwnStepBlock({
  group,
  members,
  viewer,
  leadId,
  readOnly,
  sel,
  onSetSel,
  liveTasksForNode,
  mutations,
  say,
  onOpenTask,
  onAddSub,
  onRenameSub,
  onDeleteSub,
  runBulk,
  openSteps,
  onToggleStepOpen,
  showAssign,
  onAssign,
}: {
  group: StageTaskStepGroup;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  leadId: string | null;
  readOnly: boolean;
  sel: SelState;
  onSetSel: (s: SelState) => void;
  liveTasksForNode: (tasks: RepairProjectRouteTask[]) => RepairProjectRouteTask[];
  mutations: Mutations;
  say: RepairProjectSay;
  onOpenTask: (task: RepairProjectRouteTask) => void;
  onAddSub: Props["onAddSub"];
  onRenameSub: Props["onRenameSub"];
  onDeleteSub: Props["onDeleteSub"];
  runBulk: (
    action: "complete" | "skip" | "unskip",
    ids: string[],
    message: string,
  ) => Promise<void>;
  openSteps: Record<string, boolean>;
  onToggleStepOpen: (id: string, open: boolean) => void;
  showAssign: boolean;
  onAssign?: (workKey: string) => void;
}) {
  const flatTasks = [...group.tasks, ...group.subs.flatMap(collectSubTasks)];
  const live = liveTasksForNode(flatTasks);
  const done = live.filter((t) => t.done).length;
  const nodeKey = group.id;
  const selecting = sel?.nodeKey === nodeKey;
  const skippedForNode = flatTasks.filter((t) => t.skipped);

  return (
    <div className="rt-step rt-step--own" data-testid="rt-step-own">
      <p className="rt-label">
        Свои задачи · {done} из {live.length}
      </p>
      <div className="rt-step-body">
        {selecting ? (
          <RepairProjectBulkBar
            total={live.length}
            selectedIds={sel?.taskIds ?? []}
            onToggleAll={() => {
              const all = sel?.taskIds.length === live.length;
              onSetSel({
                nodeKey,
                stepId: null,
                taskIds: all ? [] : live.map((t) => t.id),
              });
            }}
            onComplete={() =>
              void runBulk(
                "complete",
                sel?.taskIds ?? [],
                `Отмечено выполненными: ${sel?.taskIds.length ?? 0}.`,
              ).then(() => onSetSel(null))
            }
            onSkip={() =>
              void runBulk(
                "skip",
                sel?.taskIds ?? [],
                `Убрано из проекта: ${sel?.taskIds.length ?? 0}. Вернуть можно в списке «Убрано из этого проекта».`,
              ).then(() => onSetSel(null))
            }
            onCancel={() => onSetSel(null)}
          />
        ) : (
          <RepairProjectNodeBar
            isNavigatorStep={false}
            isOwnSub={false}
            hasTasks={live.length > 0}
            hasOpenTasks={live.some((t) => !t.done)}
            isOwnTaskBlock
            readOnly={readOnly}
            showAssign={showAssign}
            actions={{
              onAssign: onAssign ? () => onAssign(group.id) : undefined,
              onSelect: () => onSetSel({ nodeKey, stepId: null, taskIds: [] }),
              onMarkAllDone: () => {
                const ids = live.filter((t) => !t.done).map((t) => t.id);
                void runBulk(
                  "complete",
                  ids,
                  `Подэтап отмечен выполненным: ${ids.length} ${pluralRu(ids.length, "задача", "задачи", "задач")}.`,
                );
              },
            }}
          />
        )}
        <TaskList
          tasks={live}
          members={members}
          viewer={viewer}
          readOnly={readOnly}
          selectMode={selecting}
          selectedIds={new Set(sel?.taskIds ?? [])}
          onToggleSelect={(task) => {
            const ids = new Set(sel?.taskIds ?? []);
            if (ids.has(task.id)) ids.delete(task.id);
            else ids.add(task.id);
            onSetSel({ nodeKey, stepId: null, taskIds: [...ids] });
          }}
          onToggleDone={(task, done) => void mutations.patchTask(task.id, { done })}
          onOpenTask={onOpenTask}
          onSkip={(task) => {
            void mutations.patchTask(task.id, { skipped: true }).then((ok) => {
              if (ok) {
                say(
                  `Задача убрана: «${task.title}». Вернуть — в списке «Убрано из этого проекта» под подэтапом.`,
                );
              }
            });
          }}
        />
        {group.subs.map((sub, subIndex) => (
          <SubGroupBlock
            key={sub.id}
            sub={sub}
            subIndex={subIndex + 1}
            parentIndex={0}
            members={members}
            viewer={viewer}
            leadId={leadId}
            readOnly={readOnly}
            parentStepL2Id={null}
            mutations={mutations}
            say={say}
            onOpenTask={onOpenTask}
            onAddSub={onAddSub}
            onRenameSub={onRenameSub}
            onDeleteSub={onDeleteSub}
            runBulk={runBulk}
            openSteps={openSteps}
            onToggleStepOpen={onToggleStepOpen}
            showAssign={showAssign}
            onAssign={onAssign}
          />
        ))}
        <SkippedExtras
          tasks={skippedForNode}
          readOnly={readOnly}
          onRestore={(task) =>
            void mutations.patchTask(task.id, { skipped: false }).then((ok) => {
              if (ok) say(null);
            })
          }
        />
      </div>
    </div>
  );
}

function StepGroupBlock({
  group,
  index,
  stage,
  members,
  viewer,
  leadId,
  readOnly,
  groups,
  openSteps,
  sel,
  onToggleStepOpen,
  onSetSel,
  liveTasksForNode,
  mutations,
  say,
  busy,
  onPhotoAdd,
  onOpenTask,
  onAddSub,
  onRenameSub,
  onDeleteSub,
  runBulk,
  hasStructuredSteps,
  showAssign,
  onAssign,
}: {
  group: StageTaskStepGroup;
  index: number;
  stage: RepairProjectRouteStage;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  leadId: string | null;
  readOnly: boolean;
  groups: StageTaskStepGroup[];
  openSteps: Record<string, boolean>;
  sel: SelState;
  onToggleStepOpen: (id: string, open: boolean) => void;
  onSetSel: (s: SelState) => void;
  liveTasksForNode: (tasks: RepairProjectRouteTask[]) => RepairProjectRouteTask[];
  mutations: Mutations;
  say: RepairProjectSay;
  busy?: boolean;
  onPhotoAdd?: (stepId: string | null) => void;
  onOpenTask: (task: RepairProjectRouteTask) => void;
  onAddSub: Props["onAddSub"];
  onRenameSub: Props["onRenameSub"];
  onDeleteSub: Props["onDeleteSub"];
  runBulk: (
    action: "complete" | "skip" | "unskip",
    ids: string[],
    message: string,
  ) => Promise<void>;
  hasStructuredSteps: boolean;
  showAssign: boolean;
  onAssign?: (workKey: string) => void;
}) {
  const flatTasks = [...group.tasks, ...group.subs.flatMap(collectSubTasks)];
  const live = liveTasksForNode(flatTasks);
  const done = live.filter((t) => t.done).length;
  const who = stepWhoLabel(live, members, viewer, leadId);
  const isOwnBlock = group.id === "__own__";
  const onlyOwnBlock = isOwnBlock && !hasStructuredSteps;
  const stepNumber = isOwnBlock ? 0 : index + 1;
  const defaultOpen =
    openSteps[group.id] ??
    (isOwnBlock ? true : groups.findIndex((g) => liveTasksForNode([...g.tasks, ...g.subs.flatMap(collectSubTasks)]).some((t) => !t.done)) === index);
  const nodeKey = group.id;
  const selecting = sel?.nodeKey === nodeKey;
  const stepId = isOwnBlock ? null : group.isOwn ? group.id : group.id;
  const isNavigatorStep = !group.isOwn && group.id !== "__own__";
  const planPart =
    viewer.canViewQuotes && group.planSum != null && group.planSum > 0
      ? ` · план ${formatRub(group.planSum)}`
      : "";
  const desc =
    group.description || group.duration
      ? `${group.description ?? ""}${group.description && group.duration ? " · " : ""}${group.duration ? `обычно ${group.duration}` : ""}`
      : null;

  const skippedForNode = flatTasks.filter((t) => t.skipped);
  const navIds = collectStepNavTaskIds(group);
  const stepTimers = (stage.timers ?? []).filter((tm) => navIds.has(tm.taskId));
  const stepPhotosList = photosForStep(stage, isOwnBlock ? null : group.id, null);
  const canPhoto = canMutateStageExtras(viewer, stage) && !readOnly;

  const stepBody = (
    <div className="rt-step-body">
      {desc ? <p className="rt-step-desc">{desc}</p> : null}
      {selecting ? (
        <RepairProjectBulkBar
          total={live.length}
          selectedIds={sel?.taskIds ?? []}
          onToggleAll={() => {
            const all = sel?.taskIds.length === live.length;
            onSetSel({
              nodeKey,
              stepId,
              taskIds: all ? [] : live.map((t) => t.id),
            });
          }}
          onComplete={() =>
            void runBulk(
              "complete",
              sel?.taskIds ?? [],
              `Отмечено выполненными: ${sel?.taskIds.length ?? 0}.`,
            ).then(() => onSetSel(null))
          }
          onSkip={() =>
            void runBulk(
              "skip",
              sel?.taskIds ?? [],
              `Убрано из проекта: ${sel?.taskIds.length ?? 0}. Вернуть можно в списке «Убрано из этого проекта».`,
            ).then(() => onSetSel(null))
          }
          onCancel={() => onSetSel(null)}
        />
      ) : (
        <RepairProjectNodeBar
          isNavigatorStep={isNavigatorStep}
          isOwnSub={group.isOwn && group.id !== "__own__"}
          isNestedSub={false}
          hasTasks={live.length > 0}
          hasOpenTasks={live.some((t) => !t.done)}
          isOwnTaskBlock={isOwnBlock}
          readOnly={readOnly}
          showAssign={showAssign && isNavigatorStep}
          actions={{
            onAssign: onAssign ? () => onAssign(group.id) : undefined,
            onSelect: () => onSetSel({ nodeKey, stepId, taskIds: [] }),
            onMarkAllDone: () => {
              const ids = live.filter((t) => !t.done).map((t) => t.id);
              void runBulk(
                "complete",
                ids,
                `Подэтап отмечен выполненным: ${ids.length} ${pluralRu(ids.length, "задача", "задачи", "задач")}.`,
              );
            },
            onAddNestedSub: () =>
              onAddSub(
                group.isOwn
                  ? { parentStepL2Id: null, parentSubStageId: group.id }
                  : { parentStepL2Id: group.id, parentSubStageId: null },
              ),
            onRename: () => onRenameSub(group.id, group.title),
            onDeleteSub: () => onDeleteSub(group.id),
            onSkipStep: () => {
              const ids = live.map((t) => t.id);
              void runBulk(
                "skip",
                ids,
                `Подэтап пропущен: ${ids.length} ${pluralRu(ids.length, "задача", "задачи", "задач")} не входят в прогресс. Вернуть можно внизу списка.`,
              );
            },
          }}
        />
      )}
      <TaskList
        tasks={live}
        members={members}
        viewer={viewer}
        readOnly={readOnly}
        selectMode={selecting}
        selectedIds={new Set(sel?.taskIds ?? [])}
        onToggleSelect={(task) => {
          const ids = new Set(sel?.taskIds ?? []);
          if (ids.has(task.id)) ids.delete(task.id);
          else ids.add(task.id);
          onSetSel({ nodeKey, stepId, taskIds: [...ids] });
        }}
        onToggleDone={(task, done) => void mutations.patchTask(task.id, { done })}
        onOpenTask={onOpenTask}
        onSkip={(task) => {
          void mutations.patchTask(task.id, { skipped: true }).then((ok) => {
            if (ok) {
              say(
                `Задача убрана: «${task.title}». Вернуть — в списке «Убрано из этого проекта» под подэтапом.`,
              );
            }
          });
        }}
      />
      {stepTimers.length ? (
        <div className="rt-timers" data-testid="rt-step-timers">
          {stepTimers.map((tm) => (
            <RepairProjectStageTimerBlock
              key={tm.taskId}
              stage={stage}
              timer={tm}
              viewer={viewer}
              busy={busy}
              onStart={() =>
                void mutations.startTimer(tm.taskId).then((ok) => {
                  if (ok) say(`Таймер «${tm.title}» запущен.`);
                })
              }
              onStop={() =>
                void mutations.stopTimer(tm.taskId).then((ok) => {
                  if (ok) say(`Таймер «${tm.title}» остановлен.`);
                })
              }
            />
          ))}
        </div>
      ) : null}
      {stepPhotosList.length || (canPhoto && stage.status !== "done") ? (
        <div className="rt-extras" data-testid="rt-step-photos">
          <div className="rt-extras-panel rt-photos-box">
            {stepPhotosList.map((ph) => (
              <a key={ph.id} href={ph.url} className="rt-chip" target="_blank" rel="noopener noreferrer">
                {ph.title ?? "Фото"}
              </a>
            ))}
            {canPhoto && stage.status !== "done" ? (
              <button
                type="button"
                className="rt-chip rt-chip--add rt-step-photo-add"
                data-testid="rt-step-photo-add"
                onClick={() => onPhotoAdd?.(isOwnBlock ? null : group.id)}
              >
                + Фото
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {group.subs.map((sub, subIndex) => (
        <SubGroupBlock
          key={sub.id}
          sub={sub}
          subIndex={subIndex + 1}
          parentIndex={stepNumber}
          members={members}
          viewer={viewer}
          leadId={leadId}
          readOnly={readOnly}
          parentStepL2Id={stepId}
          mutations={mutations}
          say={say}
          onOpenTask={onOpenTask}
          onAddSub={onAddSub}
          onRenameSub={onRenameSub}
          onDeleteSub={onDeleteSub}
          runBulk={runBulk}
          openSteps={openSteps}
          onToggleStepOpen={onToggleStepOpen}
          showAssign={showAssign}
          onAssign={onAssign}
        />
      ))}
      {!readOnly ? (
        <StepAddTaskForm
          stepId={stepId}
          nestedSubStageId={null}
          placeholder={
            isOwnBlock && !hasStructuredSteps ? "Добавить свою задачу" : "Добавить задачу"
          }
          testId="rt-step-add"
          onAdd={(title) =>
            void mutations
              .postTask({ title, stepId, nestedSubStageId: null })
              .then(() => say(`Задача добавлена: «${title}».`))
          }
        />
      ) : null}
      <SkippedExtras
        tasks={skippedForNode}
        readOnly={readOnly}
        onRestore={(task) =>
          void mutations.patchTask(task.id, { skipped: false }).then((ok) => {
            if (ok) say(null);
          })
        }
      />
    </div>
  );

  if (onlyOwnBlock) {
    return (
      <div className="rt-step rt-step--own" data-testid="rt-step-own">
        {stepBody}
      </div>
    );
  }

  return (
    <details
      className={`rt-step${group.done ? " is-done" : ""}${isOwnBlock ? " rt-step--own" : ""}`}
      open={defaultOpen}
      data-testid={isOwnBlock ? "rt-step-own" : "rt-step"}
      onToggle={(e) => onToggleStepOpen(group.id, (e.target as HTMLDetailsElement).open)}
    >
      <summary>
        {!isOwnBlock || live.length ? (
          <>
            <span className="rt-step-n" style={{ ["--p" as string]: String(group.progress) }}>
              <span>{group.done ? <RtIconByName name="check" /> : stepNumber || null}</span>
            </span>
            <span className="rt-step-title">
              <strong>
                {group.title}
                {group.isOwn && group.id !== "__own__" ? (
                  <em className="rt-own-tag" data-testid="rt-own-tag">
                    добавлен вручную
                  </em>
                ) : null}
              </strong>
              {isOwnBlock && groups.length > 1 ? (
                <small className="rt-label">
                  Свои задачи · {done} из {live.length}
                </small>
              ) : (
                <small>
                  {live.length
                    ? `${done} из ${live.length} · `
                    : "задач пока нет"}
                  <span className="rt-step-who" data-testid="rt-step-who">
                    {live.length ? who : ""}
                  </span>
                  {planPart}
                </small>
              )}
            </span>
            <RtIconByName name="chevron-down" />
          </>
        ) : null}
      </summary>
      {stepBody}
    </details>
  );
}

function SubGroupBlock({
  sub,
  subIndex,
  parentIndex,
  members,
  viewer,
  leadId,
  readOnly,
  parentStepL2Id,
  mutations,
  say,
  onOpenTask,
  onAddSub,
  onRenameSub,
  onDeleteSub,
  runBulk,
  openSteps,
  onToggleStepOpen,
  showAssign,
  onAssign,
}: {
  sub: StageTaskSubGroup;
  subIndex: number;
  parentIndex: number;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  leadId: string | null;
  readOnly: boolean;
  parentStepL2Id: string | null;
  mutations: Mutations;
  say: RepairProjectSay;
  onOpenTask: (task: RepairProjectRouteTask) => void;
  onAddSub: Props["onAddSub"];
  onRenameSub: Props["onRenameSub"];
  onDeleteSub: Props["onDeleteSub"];
  runBulk: (
    action: "complete" | "skip" | "unskip",
    ids: string[],
    message: string,
  ) => Promise<void>;
  openSteps: Record<string, boolean>;
  onToggleStepOpen: (id: string, open: boolean) => void;
  showAssign: boolean;
  onAssign?: (workKey: string) => void;
}) {
  const live = sub.tasks.filter((t) => !t.skipped);
  const done = live.filter((t) => t.done).length;
  const who = stepWhoLabel(live, members, viewer, leadId);
  const subOpen = openSteps[sub.id] ?? true;
  return (
    <details
      className={`rt-sub${sub.done ? " is-done" : ""}`}
      open={subOpen}
      data-testid="rt-sub"
      onToggle={(e) => onToggleStepOpen(sub.id, (e.target as HTMLDetailsElement).open)}
    >
      <summary>
        <span
          className="rt-step-n"
          style={{ ["--p" as string]: String(sub.progress) }}
        >
          <span>
            {sub.done ? (
              <RtIconByName name="check" />
            ) : (
              `${parentIndex}.${subIndex}`
            )}
          </span>
        </span>
        <span className="rt-step-title">
          <strong>
            {sub.title}
            <em className="rt-own-tag" data-testid="rt-own-tag">
              добавлен вручную
            </em>
          </strong>
          <small>
            {live.length
              ? `${done} из ${live.length} · `
              : "задач пока нет"}
            <span className="rt-step-who" data-testid="rt-sub-who">
              {live.length ? who : ""}
            </span>
          </small>
        </span>
        <RtIconByName name="chevron-down" />
      </summary>
      <div className="rt-sub-body">
        <RepairProjectNodeBar
          isNavigatorStep={false}
          isOwnSub
          isNestedSub
          hasTasks={live.length > 0}
          hasOpenTasks={live.some((t) => !t.done)}
          readOnly={readOnly}
          showAssign={showAssign}
          actions={{
            onAssign: onAssign ? () => onAssign(sub.id) : undefined,
            onMarkAllDone: () => {
              const ids = live.filter((t) => !t.done).map((t) => t.id);
              void runBulk(
                "complete",
                ids,
                `Подэтап отмечен выполненным: ${ids.length} ${pluralRu(ids.length, "задача", "задачи", "задач")}.`,
              );
            },
            onRename: () => onRenameSub(sub.id, sub.title),
            onDeleteSub: () => onDeleteSub(sub.id),
          }}
        />
        <TaskList
          tasks={live}
          members={members}
          viewer={viewer}
          readOnly={readOnly}
          onToggleDone={(task, done) => void mutations.patchTask(task.id, { done })}
          onOpenTask={onOpenTask}
          onSkip={(task) => {
            void mutations.patchTask(task.id, { skipped: true }).then((ok) => {
              if (ok) {
                say(
                  `Задача убрана: «${task.title}». Вернуть — в списке «Убрано из этого проекта» под подэтапом.`,
                );
              }
            });
          }}
        />
        {!readOnly ? (
          <StepAddTaskForm
            stepId={parentStepL2Id}
            nestedSubStageId={sub.id}
            placeholder="Добавить задачу"
            testId="rt-sub-add"
            sub
            onAdd={(title) =>
              void mutations
                .postTask({
                  title,
                  stepId: parentStepL2Id,
                  nestedSubStageId: sub.id,
                })
                .then(() => say(`Задача добавлена: «${title}».`))
            }
          />
        ) : null}
      </div>
    </details>
  );
}

function TaskList({
  tasks,
  members,
  viewer,
  readOnly,
  selectMode,
  selectedIds,
  onToggleSelect,
  onToggleDone,
  onOpenTask,
  onSkip,
}: {
  tasks: RepairProjectRouteTask[];
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  readOnly: boolean;
  selectMode?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (task: RepairProjectRouteTask) => void;
  onToggleDone: (task: RepairProjectRouteTask, done: boolean) => void;
  onOpenTask: (task: RepairProjectRouteTask) => void;
  onSkip?: (task: RepairProjectRouteTask) => void;
}) {
  if (!tasks.length) return null;
  return (
    <div className="rt-tasks">
      {tasks.map((task) => (
        <RepairProjectTaskRow
          key={task.id}
          task={task}
          members={members}
          viewer={viewer}
          readOnly={readOnly}
          selectMode={selectMode}
          selected={selectedIds?.has(task.id)}
          onToggleSelect={onToggleSelect}
          onToggleDone={onToggleDone}
          onOpen={onOpenTask}
          onSkip={onSkip}
        />
      ))}
    </div>
  );
}

function StepAddTaskForm({
  stepId,
  nestedSubStageId,
  placeholder,
  testId,
  sub,
  onAdd,
}: {
  stepId: string | null;
  nestedSubStageId: string | null;
  placeholder: string;
  testId: string;
  sub?: boolean;
  onAdd: (title: string) => void;
}) {
  const [title, setTitle] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    onAdd(t);
    setTitle("");
  };
  return (
    <form
      className={`rt-add rt-add--step${sub ? " rt-add--sub" : ""}`}
      data-testid={testId}
      data-rt-step-add={nestedSubStageId ?? stepId ?? "__own__"}
      onSubmit={submit}
    >
      <input
        name="title"
        value={title}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => setTitle(e.target.value)}
      />
      <RtButton type="submit" className="rt-btn-sm" data-testid="rt-add-task">
        <RtIconByName name="plus" />
        Задача
      </RtButton>
    </form>
  );
}

function SkippedExtras({
  tasks,
  readOnly,
  onRestore,
}: {
  tasks: RepairProjectRouteTask[];
  readOnly: boolean;
  onRestore: (task: RepairProjectRouteTask) => void;
}) {
  if (!tasks.length) return null;
  return (
    <details className="rt-step-more" data-testid="rt-step-skipped">
      <summary>
        <RtIconByName name="circle-slash" />
        Убрано · {tasks.length}
      </summary>
      <SkippedList tasks={tasks} readOnly={readOnly} onRestore={onRestore} />
    </details>
  );
}

function SkippedList({
  tasks,
  readOnly,
  onRestore,
}: {
  tasks: RepairProjectRouteTask[];
  readOnly: boolean;
  onRestore: (task: RepairProjectRouteTask) => void;
}) {
  return (
    <div className="rt-skipped">
      {tasks.map((t) => (
        <div key={t.id}>
          <span>{t.title}</span>
          {!readOnly ? (
            <button
              type="button"
              className="linkbtn"
              data-testid="rt-task-restore"
              onClick={() => onRestore(t)}
            >
              Вернуть
            </button>
          ) : null}
        </div>
      ))}
      <small>
        На другие проекты это не влияет. RemCard учтёт ваш выбор в рекомендациях для
        похожих объектов.
      </small>
    </div>
  );
}

function collectSubTasks(sub: StageTaskSubGroup): RepairProjectRouteTask[] {
  return [...sub.tasks, ...sub.subs.flatMap(collectSubTasks)];
}