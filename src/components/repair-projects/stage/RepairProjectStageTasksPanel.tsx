import { useMemo, useState } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectNodeBar } from "@/components/repair-projects/stage/RepairProjectNodeBar";
import { RepairProjectTaskRow } from "@/components/repair-projects/stage/RepairProjectTaskRow";
import type {
  RepairProjectMember,
  RepairProjectRouteStage,
  RepairProjectRouteTask,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { pluralRu } from "@/lib/repair-projects/format";
import {
  isReadOnlyStage,
  leadMemberIdFromRoute,
  stepGroups,
  stepWhoLabel,
  tasksHeadCopy,
  type StageTaskStepGroup,
  type StageTaskSubGroup,
} from "@/lib/repair-projects/stage-tasks-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  stage: RepairProjectRouteStage;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  navigator: RepairNavigatorRef;
  onToggleDone: (task: RepairProjectRouteTask, done: boolean) => void;
  onOpenTask: (task: RepairProjectRouteTask) => void;
  onDeleteTask: (task: RepairProjectRouteTask) => void;
  onAddTask: (ctx: { stepId: string | null; nestedSubStageId: string | null }) => void;
  onAssign: (ctx: { stepId: string | null; nestedSubStageId: string | null }) => void;
  onAddSub: (ctx: { parentStepL2Id: string | null; parentSubStageId: string | null }) => void;
};

export function RepairProjectStageTasksPanel({
  stage,
  members,
  viewer,
  navigator,
  onToggleDone,
  onOpenTask,
  onDeleteTask,
  onAddTask,
  onAssign,
  onAddSub,
}: Props) {
  const readOnly = isReadOnlyStage(viewer);
  const groups = useMemo(
    () => stepGroups(stage, navigator, stage.stageL1Id),
    [stage, navigator, stage.stageL1Id],
  );
  const head = tasksHeadCopy(groups, stage);
  const leadId = leadMemberIdFromRoute({ members });

  return (
    <section className="panel stack" data-testid="rt-stage-tasks">
      <div className="rt-tasks-top">
        <div>
          <strong data-testid="rt-tasks-head-count">
            {head.substagesCount}{" "}
            {pluralRu(head.substagesCount, "подэтап", "подэтапа", "подэтапов")} · {head.done} из{" "}
            {head.total} {pluralRu(head.total, "задачи", "задач", "задач")}
          </strong>
          {head.planLabel ? <small>План этапа: {head.planLabel}</small> : null}
        </div>
      </div>
      <div className="rt-steps-list">
        {groups.map((group, index) => (
          <StepGroupBlock
            key={group.id}
            group={group}
            index={index}
            members={members}
            viewer={viewer}
            leadId={leadId}
            readOnly={readOnly}
            onToggleDone={onToggleDone}
            onOpenTask={onOpenTask}
            onDeleteTask={onDeleteTask}
            onAddTask={onAddTask}
            onAssign={onAssign}
            onAddSub={onAddSub}
          />
        ))}
      </div>
    </section>
  );
}

function StepGroupBlock({
  group,
  index,
  members,
  viewer,
  leadId,
  readOnly,
  onToggleDone,
  onOpenTask,
  onDeleteTask,
  onAddTask,
  onAssign,
  onAddSub,
}: {
  group: StageTaskStepGroup;
  index: number;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  leadId: string | null;
  readOnly: boolean;
  onToggleDone: Props["onToggleDone"];
  onOpenTask: Props["onOpenTask"];
  onDeleteTask: Props["onDeleteTask"];
  onAddTask: Props["onAddTask"];
  onAssign: Props["onAssign"];
  onAddSub: Props["onAddSub"];
}) {
  const flatTasks = [...group.tasks, ...group.subs.flatMap(collectSubTasks)];
  const who = stepWhoLabel(flatTasks, members, viewer, leadId);
  const [open, setOpen] = useState(group.id === "__own__" ? true : index === 0);

  const stepId =
    group.isOwn && group.id === "__own__" ? null : group.isOwn ? null : group.id;
  const parentStepForSub = group.isOwn ? null : group.id;

  return (
    <details
      className={`rt-step${group.done ? " is-done" : ""}${group.isOwn ? " rt-step--own" : ""}`}
      open={open}
      onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
      data-testid={`rt-step-${group.id}`}
    >
      <summary>
        <span className="rt-step-n" style={{ ["--p" as string]: group.progress }}>
          <span>{group.done ? <RtIconByName name="check" /> : index + 1}</span>
        </span>
        <span className="rt-step-title">
          <strong>
            {group.title}
            {group.isOwn ? <i className="rt-own-tag">свои</i> : null}
          </strong>
          {group.description ? <small>{group.description}</small> : null}
        </span>
        <RtIconByName name="chevron-down" />
      </summary>
      <div className="rt-step-body">
        {group.description ? <p className="rt-step-desc">{group.description}</p> : null}
        <RepairProjectNodeBar
          whoLabel={who}
          planSum={group.planSum}
          readOnly={readOnly}
          onAssign={() =>
            onAssign({ stepId, nestedSubStageId: group.isOwn ? null : null })
          }
          onAddTask={() => onAddTask({ stepId, nestedSubStageId: null })}
          onAddSub={() =>
            onAddSub({
              parentStepL2Id: parentStepForSub,
              parentSubStageId: null,
            })
          }
        />
        <TaskList
          tasks={group.tasks}
          members={members}
          viewer={viewer}
          readOnly={readOnly}
          onToggleDone={onToggleDone}
          onOpenTask={onOpenTask}
          onDeleteTask={onDeleteTask}
        />
        {group.subs.map((sub) => (
          <SubGroupBlock
            key={sub.id}
            sub={sub}
            members={members}
            viewer={viewer}
            leadId={leadId}
            readOnly={readOnly}
            parentStepL2Id={parentStepForSub}
            onToggleDone={onToggleDone}
            onOpenTask={onOpenTask}
            onDeleteTask={onDeleteTask}
            onAddTask={onAddTask}
            onAssign={onAssign}
            onAddSub={onAddSub}
          />
        ))}
      </div>
    </details>
  );
}

function SubGroupBlock({
  sub,
  members,
  viewer,
  leadId,
  readOnly,
  parentStepL2Id,
  onToggleDone,
  onOpenTask,
  onDeleteTask,
  onAddTask,
  onAssign,
  onAddSub,
}: {
  sub: StageTaskSubGroup;
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  leadId: string | null;
  readOnly: boolean;
  parentStepL2Id: string | null;
  onToggleDone: Props["onToggleDone"];
  onOpenTask: Props["onOpenTask"];
  onDeleteTask: Props["onDeleteTask"];
  onAddTask: Props["onAddTask"];
  onAssign: Props["onAssign"];
  onAddSub: Props["onAddSub"];
}) {
  const flat = [...sub.tasks, ...collectSubTasks(sub)];
  const who = stepWhoLabel(flat, members, viewer, leadId);
  return (
    <details
      className={`rt-sub${sub.done ? " is-done" : ""}`}
      open
      data-testid={`rt-sub-${sub.id}`}
    >
      <summary>
        <span className="rt-step-n" style={{ ["--p" as string]: sub.progress }}>
          <span>{sub.progress}%</span>
        </span>
        <span className="rt-step-title">
          <strong>{sub.title}</strong>
        </span>
        <RtIconByName name="chevron-down" />
      </summary>
      <div className="rt-sub-body">
        <RepairProjectNodeBar
          whoLabel={who}
          planSum={null}
          readOnly={readOnly}
          onAssign={() => onAssign({ stepId: parentStepL2Id, nestedSubStageId: sub.id })}
          onAddTask={() => onAddTask({ stepId: parentStepL2Id, nestedSubStageId: sub.id })}
          onAddSub={() =>
            onAddSub({ parentStepL2Id: parentStepL2Id, parentSubStageId: sub.id })
          }
        />
        <TaskList
          tasks={sub.tasks}
          members={members}
          viewer={viewer}
          readOnly={readOnly}
          onToggleDone={onToggleDone}
          onOpenTask={onOpenTask}
          onDeleteTask={onDeleteTask}
        />
        <div className="rt-subs">
          {sub.subs.map((child) => (
            <SubGroupBlock
              key={child.id}
              sub={child}
              members={members}
              viewer={viewer}
              leadId={leadId}
              readOnly={readOnly}
              parentStepL2Id={parentStepL2Id}
              onToggleDone={onToggleDone}
              onOpenTask={onOpenTask}
              onDeleteTask={onDeleteTask}
              onAddTask={onAddTask}
              onAssign={onAssign}
              onAddSub={onAddSub}
            />
          ))}
        </div>
      </div>
    </details>
  );
}

function TaskList({
  tasks,
  members,
  viewer,
  readOnly,
  onToggleDone,
  onOpenTask,
  onDeleteTask,
}: {
  tasks: RepairProjectRouteTask[];
  members: RepairProjectMember[];
  viewer: RepairProjectViewer;
  readOnly: boolean;
  onToggleDone: Props["onToggleDone"];
  onOpenTask: Props["onOpenTask"];
  onDeleteTask: Props["onDeleteTask"];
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
          onToggleDone={onToggleDone}
          onOpen={onOpenTask}
          onDelete={readOnly ? undefined : onDeleteTask}
        />
      ))}
    </div>
  );
}

function collectSubTasks(sub: StageTaskSubGroup): RepairProjectRouteTask[] {
  return [...sub.tasks, ...sub.subs.flatMap(collectSubTasks)];
}