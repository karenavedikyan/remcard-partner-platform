"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtField } from "@/components/repair-projects/RtField";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type {
  RepairProjectMember,
  RepairProjectRouteStage,
  RepairProjectRouteTask,
} from "@/lib/repair-projects/detail-types";
import { workNamesForStage } from "@/lib/repair-projects/project-route-logic";
import {
  deleteSubTargetOptions,
  diffTaskPatch,
  liveTasksForSub,
  taskPlaceOptions,
  taskPlaceValue,
  type StageTaskStepGroup,
} from "@/lib/repair-projects/stage-tasks-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

export type StageDialogMode =
  | { kind: "closed" }
  | {
      kind: "task";
      task: RepairProjectRouteTask;
      stage: RepairProjectRouteStage;
      navigator: RepairNavigatorRef;
      groups: StageTaskStepGroup[];
    }
  | {
      kind: "sub";
      stage: RepairProjectRouteStage;
      parentStepL2Id: string | null;
      parentSubStageId: string | null;
      parentLabel: string;
    }
  | { kind: "renameSub"; subId: string; title: string }
  | {
      kind: "delSub";
      subId: string;
      stage: RepairProjectRouteStage;
      groups: StageTaskStepGroup[];
    }
  | { kind: "workAdd"; stage: RepairProjectRouteStage; navigator: RepairNavigatorRef };

type Props = {
  mode: StageDialogMode;
  members: RepairProjectMember[];
  busy?: boolean;
  onClose: () => void;
  onSaveTask: (taskId: string, patch: ReturnType<typeof diffTaskPatch>) => void;
  onDeleteTask: (taskId: string) => void;
  onCreateSub: (body: {
    title: string;
    parentStepL2Id: string | null;
    parentSubStageId: string | null;
  }) => void;
  onRenameSub: (subId: string, title: string) => void;
  onDeleteSub: (subId: string, transferTo: string) => void;
  onWorkAdd: (body: { ownName: string; pickedWorkIds: string[] }) => void;
};

export function RepairProjectStageDialogs({
  mode,
  busy = false,
  onClose,
  onSaveTask,
  onDeleteTask,
  onCreateSub,
  onRenameSub,
  onDeleteSub,
  onWorkAdd,
}: Props) {
  const open = mode.kind !== "closed";
  const title =
    mode.kind === "task"
      ? "План по задаче"
      : mode.kind === "sub"
        ? "Добавить подэтап внутри"
        : mode.kind === "renameSub"
          ? "Переименовать подэтап"
          : mode.kind === "delSub"
            ? "Удалить подэтап"
            : mode.kind === "workAdd"
              ? mode.stage.name
                ? `Добавить подэтап: ${mode.stage.name}`
                : "Добавить подэтап"
              : "";

  return (
    <RtDialog open={open} title={title} onClose={onClose} busy={busy}>
      {mode.kind === "task" ? (
        <TaskDialogBody
          key={mode.task.id}
          task={mode.task}
          stage={mode.stage}
          groups={mode.groups}
          busy={busy}
          onClose={onClose}
          onSave={(patch) => onSaveTask(mode.task.id, patch)}
          onDelete={() => onDeleteTask(mode.task.id)}
        />
      ) : null}
      {mode.kind === "sub" ? (
        <NestedSubAddBody
          stage={mode.stage}
          parentLabel={mode.parentLabel}
          busy={busy}
          onClose={onClose}
          onCreate={(title) =>
            onCreateSub({
              title,
              parentStepL2Id: mode.parentStepL2Id,
              parentSubStageId: mode.parentSubStageId,
            })
          }
        />
      ) : null}
      {mode.kind === "renameSub" ? (
        <RenameSubBody
          key={mode.subId}
          initial={mode.title}
          busy={busy}
          onClose={onClose}
          onSave={(t) => onRenameSub(mode.subId, t)}
        />
      ) : null}
      {mode.kind === "delSub" ? (
        <DeleteSubBody
          key={mode.subId}
          subId={mode.subId}
          stage={mode.stage}
          groups={mode.groups}
          busy={busy}
          onClose={onClose}
          onDelete={(transferTo) => onDeleteSub(mode.subId, transferTo)}
        />
      ) : null}
      {mode.kind === "workAdd" ? (
        <WorkAddBody
          stage={mode.stage}
          navigator={mode.navigator}
          busy={busy}
          onClose={onClose}
          onSubmit={(body) => onWorkAdd(body)}
        />
      ) : null}
    </RtDialog>
  );
}

function RenameSubBody({
  initial,
  busy,
  onClose,
  onSave,
}: {
  initial: string;
  busy: boolean;
  onClose: () => void;
  onSave: (title: string) => void;
}) {
  const [title, setTitle] = useState(initial);
  return (
    <form
      className="stack rt-dialog"
      data-testid="rt-sub-rename-dialog"
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim()) onSave(title.trim());
      }}
    >
      <RtField label="Название подэтапа">
        <input
          maxLength={60}
          value={title}
          autoFocus
          onChange={(e) => setTitle(e.target.value)}
        />
      </RtField>
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" type="button" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton
          variant="primary"
          type="submit"
          data-testid="rt-sub-rename-save"
          disabled={busy || !title.trim()}
        >
          Сохранить
        </RtButton>
      </div>
    </form>
  );
}

function DeleteSubBody({
  subId,
  stage,
  groups,
  busy,
  onClose,
  onDelete,
}: {
  subId: string;
  stage: RepairProjectRouteStage;
  groups: StageTaskStepGroup[];
  busy: boolean;
  onClose: () => void;
  onDelete: (transferTo: string) => void;
}) {
  const sub = stage.subs?.find((s) => s.id === subId);
  const taskCount = sub ? liveTasksForSub(sub, stage).length : 0;
  const targets = deleteSubTargetOptions(groups, subId);
  const [transferTo, setTransferTo] = useState(() => targets[0]?.value ?? "");

  if (!sub) return null;

  return (
    <form
      className="stack rt-dialog"
      data-testid="rt-sub-del-dialog"
      onSubmit={(e) => {
        e.preventDefault();
        onDelete(transferTo);
      }}
    >
      <div className="rt-taskdlg-head">
        <strong>{sub.title}</strong>
        <small>
          {taskCount}{" "}
          {taskCount === 1 ? "задача" : taskCount > 1 && taskCount < 5 ? "задачи" : "задач"}
        </small>
      </div>
      <RtField label="Что сделать с задачами">
        <select
          value={transferTo}
          data-testid="rt-sub-del-to"
          onChange={(e) => setTransferTo(e.target.value)}
        >
          {targets.map((t) => (
            <option key={t.value} value={t.value}>
              Перенести в «{t.label}»
            </option>
          ))}
          {targets.length === 0 ? (
            <option value="">Оставить в списке задач этапа</option>
          ) : null}
          <option value="__del">Удалить вместе с подэтапом</option>
        </select>
      </RtField>
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" type="button" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton variant="primary" type="submit" data-testid="rt-sub-del-save" disabled={busy}>
          <RtIconByName name="trash-2" />
          Удалить
        </RtButton>
      </div>
    </form>
  );
}

function TaskDialogBody({
  task,
  stage,
  groups,
  busy,
  onClose,
  onSave,
  onDelete,
}: {
  task: RepairProjectRouteTask;
  stage: RepairProjectRouteStage;
  groups: StageTaskStepGroup[];
  busy: boolean;
  onClose: () => void;
  onSave: (patch: ReturnType<typeof diffTaskPatch>) => void;
  onDelete: () => void;
}) {
  const places = useMemo(() => taskPlaceOptions(groups), [groups]);
  const stepGroup = groups.find((g) => g.id === task.stepId);
  const subTitle =
    task.nestedSubStageId &&
    (stepGroup?.subs.find((s) => s.id === task.nestedSubStageId)?.title ??
      stage.subs?.find((s) => s.id === task.nestedSubStageId)?.title);

  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate?.slice(0, 10) ?? "");
  const [sum, setSum] = useState(task.sum != null ? String(task.sum) : "");
  const [place, setPlace] = useState(() => taskPlaceValue(task, places));
  const [note, setNote] = useState(task.note ?? "");

  useEffect(() => {
    setTitle(task.title);
    setDueDate(task.dueDate?.slice(0, 10) ?? "");
    setSum(task.sum != null ? String(task.sum) : "");
    setPlace(taskPlaceValue(task, places));
    setNote(task.note ?? "");
  }, [task, places]);

  const subtitle = `${stage.name}${
    stepGroup ? ` · ${stepGroup.title}` : task.stepId ? "" : " · своя задача"
  }${subTitle ? ` · ${subTitle}` : ""}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const patch = diffTaskPatch(task, { title, note, dueDate, sum, place });
    if (Object.keys(patch).length === 0) {
      onClose();
      return;
    }
    onSave(patch);
  };

  return (
    <form className="stack rt-dialog rt-taskdlg" data-testid="rt-task-dialog" onSubmit={submit}>
      <div className="rt-taskdlg-head">
        <strong>{task.title}</strong>
        <small>{subtitle}</small>
      </div>
      {task.isCustom ? (
        <RtField label="Название задачи">
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </RtField>
      ) : null}
      <div className="rt-form">
        <RtField label="Плановая дата">
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </RtField>
        <RtField label="Плановая сумма, ₽">
          <input
            inputMode="numeric"
            name="sum"
            value={sum}
            placeholder="по желанию"
            onChange={(e) => setSum(e.target.value.replace(/[^\d\s]/g, ""))}
          />
        </RtField>
      </div>
      {places.length ? (
        <RtField label="Подэтап">
          <select
            value={place}
            data-testid="rt-task-place"
            onChange={(e) => setPlace(e.target.value)}
          >
            {!place ? <option value="">Без подэтапа</option> : null}
            {places.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </RtField>
      ) : null}
      <RtField label="Заметка">
        <textarea
          rows={2}
          placeholder="Что важно не забыть"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </RtField>
      <small>
        Плановые поля необязательны. Сумма — ваш ориентир: в смету заказчика и в расходы она не
        попадает. Заказчик заметки и суммы по задачам не видит.
      </small>
      <div className="rt-dialog-foot row between">
        {task.isCustom ? (
          <RtButton
            variant="ghost"
            type="button"
            data-testid="rt-task-del"
            disabled={busy}
            onClick={onDelete}
          >
            <RtIconByName name="trash-2" />
            Удалить
          </RtButton>
        ) : (
          <span />
        )}
        <div className="row">
          <RtButton variant="ghost" type="button" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton
            variant="primary"
            type="submit"
            data-testid="rt-task-save"
            disabled={busy || (task.isCustom && !title.trim())}
          >
            Сохранить
          </RtButton>
        </div>
      </div>
    </form>
  );
}

function WorkAddBody({
  stage,
  navigator,
  busy,
  onClose,
  onSubmit,
}: {
  stage: RepairProjectRouteStage;
  navigator: RepairNavigatorRef;
  busy: boolean;
  onClose: () => void;
  onSubmit: (body: { ownName: string; pickedWorkIds: string[] }) => void;
}) {
  const navStage = navigator.stages.find((s) => s.id === stage.stageL1Id);
  const freeWorks = useMemo(
    () => (navStage?.works ?? []).filter((w) => !stage.workIds.includes(w.id)),
    [navStage, stage.workIds],
  );
  const [ownName, setOwnName] = useState("");
  const [picked, setPicked] = useState<Set<string>>(() => new Set());

  const worksLine = workNamesForStage(navigator, stage.workIds).join(" · ");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({ ownName: ownName.trim(), pickedWorkIds: [...picked] });
  };

  return (
    <form className="stack rt-dialog rt-workdlg" data-testid="rt-work-dialog" onSubmit={submit}>
      {worksLine ? (
        <div className="rt-taskdlg-head">
          <strong>{stage.name}</strong>
          <small>{worksLine}</small>
        </div>
      ) : null}
      <RtField label="Свой подэтап">
        <input
          name="own"
          maxLength={60}
          value={ownName}
          placeholder="Например, Слаботочные сети"
          autoComplete="off"
          data-testid="rt-sub-name"
          onChange={(e) => setOwnName(e.target.value)}
        />
        <small className="muted">Назовите как удобно. Задачи добавите внутри.</small>
      </RtField>
      {freeWorks.length ? (
        <>
          <p className="rt-label">Или из навигатора — вместе с задачами</p>
          <div className="rt-addsteps">
            {freeWorks.map((w) => (
              <label key={w.id} className="rt-addstep">
                <input
                  type="checkbox"
                  name="w"
                  value={w.id}
                  checked={picked.has(w.id)}
                  onChange={(e) => {
                    setPicked((prev) => {
                      const next = new Set(prev);
                      if (e.target.checked) next.add(w.id);
                      else next.delete(w.id);
                      return next;
                    });
                  }}
                />
                <span>
                  <b>{w.name}</b>
                </span>
              </label>
            ))}
          </div>
        </>
      ) : null}
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" type="button" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton variant="primary" type="submit" data-testid="rt-work-save" disabled={busy}>
          <RtIconByName name="plus" />
          Добавить
        </RtButton>
      </div>
    </form>
  );
}

function NestedSubAddBody({
  stage,
  parentLabel,
  busy,
  onClose,
  onCreate,
}: {
  stage: RepairProjectRouteStage;
  parentLabel: string;
  busy: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}) {
  const [title, setTitle] = useState("");
  return (
    <form
      className="stack rt-dialog rt-workdlg"
      data-testid="rt-sub-in-dialog"
      onSubmit={(e) => {
        e.preventDefault();
        const t = title.trim();
        if (t) onCreate(t);
      }}
    >
      <div className="rt-taskdlg-head">
        <strong>{parentLabel}</strong>
        <small>{stage.name} · новый подэтап появится внутри этого</small>
      </div>
      <RtField label="Название">
        <input
          name="own"
          maxLength={60}
          value={title}
          placeholder="Например, Слаботочные сети"
          autoComplete="off"
          data-testid="rt-sub-name"
          autoFocus
          onChange={(e) => setTitle(e.target.value)}
        />
        <small className="muted">Назовите как удобно. Задачи добавите внутри.</small>
      </RtField>
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" type="button" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton
          variant="primary"
          type="submit"
          data-testid="rt-work-save"
          disabled={busy || !title.trim()}
        >
          <RtIconByName name="plus" />
          Добавить
        </RtButton>
      </div>
    </form>
  );
}