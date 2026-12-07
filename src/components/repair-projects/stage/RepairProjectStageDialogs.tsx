"use client";

import { useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtField } from "@/components/repair-projects/RtField";
import type { RepairProjectMember, RepairProjectRouteTask } from "@/lib/repair-projects/detail-types";

export type StageDialogMode =
  | { kind: "closed" }
  | { kind: "task"; task: RepairProjectRouteTask }
  | { kind: "assign"; stepId: string | null; nestedSubStageId: string | null }
  | { kind: "sub"; parentStepL2Id: string | null; parentSubStageId: string | null }
  | {
      kind: "addTask";
      stepId: string | null;
      nestedSubStageId: string | null;
    };

type Props = {
  mode: StageDialogMode;
  members: RepairProjectMember[];
  busy?: boolean;
  onClose: () => void;
  onSaveTask: (
    taskId: string,
    patch: {
      title?: string;
      note?: string | null;
      dueDate?: string | null;
      responsibleMemberId?: string | null;
      sum?: number | null;
    },
  ) => void;
  onCreateTask: (body: {
    title: string;
    stepId: string | null;
    nestedSubStageId: string | null;
  }) => void;
  onAssign: (body: {
    stepId: string | null;
    nestedSubStageId: string | null;
    memberId: string | null;
  }) => void;
  onCreateSub: (body: {
    title: string;
    parentStepL2Id: string | null;
    parentSubStageId: string | null;
  }) => void;
};

export function RepairProjectStageDialogs({
  mode,
  members,
  busy = false,
  onClose,
  onSaveTask,
  onCreateTask,
  onAssign,
  onCreateSub,
}: Props) {
  const open = mode.kind !== "closed";
  const title =
    mode.kind === "task"
      ? "Задача"
      : mode.kind === "assign"
        ? "Поручить"
        : mode.kind === "sub"
          ? "Новый подэтап"
          : mode.kind === "addTask"
            ? "Новая задача"
            : "";

  return (
    <RtDialog open={open} title={title} onClose={onClose} busy={busy} sheetClassName="rt-taskdlg">
      {mode.kind === "task" ? (
        <TaskDialogBody
          key={mode.task.id}
          task={mode.task}
          members={members}
          busy={busy}
          onClose={onClose}
          onSave={(patch) => onSaveTask(mode.task.id, patch)}
        />
      ) : null}
      {mode.kind === "addTask" ? (
        <CreateTaskBody
          busy={busy}
          onClose={onClose}
          onCreate={(title) =>
            onCreateTask({
              title,
              stepId: mode.stepId,
              nestedSubStageId: mode.nestedSubStageId,
            })
          }
        />
      ) : null}
      {mode.kind === "assign" ? (
        <AssignBody
          members={members}
          busy={busy}
          onClose={onClose}
          onAssign={(memberId) =>
            onAssign({
              stepId: mode.stepId,
              nestedSubStageId: mode.nestedSubStageId,
              memberId,
            })
          }
        />
      ) : null}
      {mode.kind === "sub" ? (
        <CreateSubBody
          busy={busy}
          onClose={onClose}
          onCreate={(t) =>
            onCreateSub({
              title: t,
              parentStepL2Id: mode.parentStepL2Id,
              parentSubStageId: mode.parentSubStageId,
            })
          }
        />
      ) : null}
    </RtDialog>
  );
}

function TaskDialogBody({
  task,
  members,
  busy,
  onClose,
  onSave,
}: {
  task: RepairProjectRouteTask;
  members: RepairProjectMember[];
  busy: boolean;
  onClose: () => void;
  onSave: (patch: {
    title?: string;
    note?: string | null;
    dueDate?: string | null;
    responsibleMemberId?: string | null;
    sum?: number | null;
  }) => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [note, setNote] = useState(task.note ?? "");
  const [dueDate, setDueDate] = useState(task.dueDate?.slice(0, 10) ?? "");
  const [responsible, setResponsible] = useState(task.responsibleMemberId ?? "");
  const [sum, setSum] = useState(task.sum != null ? String(task.sum) : "");

  useEffect(() => {
    setTitle(task.title);
    setNote(task.note ?? "");
    setDueDate(task.dueDate?.slice(0, 10) ?? "");
    setResponsible(task.responsibleMemberId ?? "");
    setSum(task.sum != null ? String(task.sum) : "");
  }, [task]);

  return (
    <div className="stack rt-taskdlg">
      <div className="rt-taskdlg-head">
        <strong>{task.title}</strong>
        <small>Ответственность, срок и план</small>
      </div>
      <RtField label="Название">
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </RtField>
      <RtField label="Заметка">
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </RtField>
      <RtField label="Срок">
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </RtField>
      <RtField label="Ответственный">
        <select value={responsible} onChange={(e) => setResponsible(e.target.value)}>
          <option value="">Вы</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.displayName ?? m.id}
            </option>
          ))}
        </select>
      </RtField>
      <RtField label="План, ₽">
        <input
          inputMode="numeric"
          value={sum}
          onChange={(e) => setSum(e.target.value.replace(/[^\d]/g, ""))}
        />
      </RtField>
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton
          variant="primary"
          disabled={busy || !title.trim()}
          onClick={() =>
            onSave({
              title: title.trim(),
              note: note.trim() ? note.trim() : null,
              dueDate: dueDate || null,
              responsibleMemberId: responsible || null,
              sum: sum ? Number(sum) : null,
            })
          }
        >
          Сохранить
        </RtButton>
      </div>
    </div>
  );
}

function CreateTaskBody({
  busy,
  onClose,
  onCreate,
}: {
  busy: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}) {
  const [title, setTitle] = useState("");
  return (
    <div className="stack">
      <RtField label="Название задачи">
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </RtField>
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton
          variant="primary"
          disabled={busy || title.trim().length < 2}
          onClick={() => onCreate(title.trim())}
        >
          Добавить
        </RtButton>
      </div>
    </div>
  );
}

function AssignBody({
  members,
  busy,
  onClose,
  onAssign,
}: {
  members: RepairProjectMember[];
  busy: boolean;
  onClose: () => void;
  onAssign: (memberId: string | null) => void;
}) {
  const [memberId, setMemberId] = useState("");
  return (
    <div className="stack rt-assign">
      <RtField label="Кому поручить">
        <select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
          <option value="">Вы</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.displayName ?? m.id}
            </option>
          ))}
        </select>
      </RtField>
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton variant="primary" disabled={busy} onClick={() => onAssign(memberId || null)}>
          Поручить
        </RtButton>
      </div>
    </div>
  );
}

function CreateSubBody({
  busy,
  onClose,
  onCreate,
}: {
  busy: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}) {
  const [title, setTitle] = useState("");
  return (
    <div className="stack">
      <RtField label="Название подэтапа">
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </RtField>
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton
          variant="primary"
          disabled={busy || title.trim().length < 2}
          onClick={() => onCreate(title.trim())}
        >
          Создать
        </RtButton>
      </div>
    </div>
  );
}