"use client";

import { useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtField } from "@/components/repair-projects/RtField";
import type { RepairProjectMember, RepairProjectRouteTask } from "@/lib/repair-projects/detail-types";

export type StageDialogMode =
  | { kind: "closed" }
  | { kind: "task"; task: RepairProjectRouteTask }
  | { kind: "sub"; parentStepL2Id: string | null; parentSubStageId: string | null }
  | { kind: "renameSub"; subId: string; title: string }
  | { kind: "delSub"; subId: string }
  | { kind: "workAdd" };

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
  onCreateSub: (body: {
    title: string;
    parentStepL2Id: string | null;
    parentSubStageId: string | null;
  }) => void;
  onRenameSub: (subId: string, title: string) => void;
  onDeleteSub: (subId: string, transferTo: string) => void;
};

export function RepairProjectStageDialogs({
  mode,
  members,
  busy = false,
  onClose,
  onSaveTask,
  onCreateSub,
  onRenameSub,
  onDeleteSub,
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
              ? "Добавить подэтап"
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
      {mode.kind === "renameSub" ? (
        <RenameSubBody
          key={mode.subId}
          initial={mode.title}
          busy={busy}
          onClose={onClose}
          onSave={(title) => onRenameSub(mode.subId, title)}
        />
      ) : null}
      {mode.kind === "delSub" ? (
        <DeleteSubBody
          busy={busy}
          onClose={onClose}
          onDelete={() => onDeleteSub(mode.subId, "__del")}
        />
      ) : null}
      {mode.kind === "workAdd" ? (
        <CreateSubBody
          busy={busy}
          onClose={onClose}
          label="Название подэтапа"
          onCreate={(t) =>
            onCreateSub({ title: t, parentStepL2Id: null, parentSubStageId: null })
          }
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
  busy,
  onClose,
  onDelete,
}: {
  busy: boolean;
  onClose: () => void;
  onDelete: () => void;
}) {
  return (
    <form
      className="stack rt-dialog"
      data-testid="rt-sub-del-dialog"
      onSubmit={(e) => {
        e.preventDefault();
        onDelete();
      }}
    >
      <p className="muted">Задачи подэтапа будут удалены вместе с ним.</p>
      <div className="rt-dialog-foot row between">
        <RtButton variant="ghost" type="button" onClick={onClose} disabled={busy}>
          Отмена
        </RtButton>
        <RtButton variant="primary" type="submit" data-testid="rt-sub-del-save" disabled={busy}>
          Удалить
        </RtButton>
      </div>
    </form>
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
  label = "Название подэтапа",
}: {
  busy: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
  label?: string;
}) {
  const [title, setTitle] = useState("");
  return (
    <div className="stack">
      <RtField label={label}>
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