import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

export type StepNodeActions = {
  onSelect?: () => void;
  onMarkAllDone?: () => void;
  onAssign?: () => void;
  onAddNestedSub?: () => void;
  onRename?: () => void;
  onDeleteSub?: () => void;
  onSkipStep?: () => void;
};

type Props = {
  isNavigatorStep: boolean;
  isOwnSub: boolean;
  /** Вложенный свой подэтап (не верхний узел) */
  isNestedSub?: boolean;
  hasTasks: boolean;
  hasOpenTasks: boolean;
  readOnly: boolean;
  showAssign?: boolean;
  /** Block without navigator step — chips instead of «Ещё» */
  isOwnTaskBlock?: boolean;
  actions: StepNodeActions;
};

export function RepairProjectNodeBar({
  isNavigatorStep,
  isOwnSub,
  isNestedSub = false,
  hasTasks,
  hasOpenTasks,
  readOnly,
  showAssign,
  isOwnTaskBlock,
  actions,
}: Props) {
  if (readOnly) return null;

  const assignChip =
    showAssign && actions.onAssign && hasTasks ? (
      <button
        type="button"
        className="rt-chip rt-chip--add"
        data-testid="rt-step-assign"
        onClick={actions.onAssign}
      >
        <RtIconByName name="user-plus" />
        Поручить
      </button>
    ) : null;

  if (isOwnTaskBlock) {
    return (
      <div className="rt-bulk" data-testid="rt-bulk">
        {assignChip}
        {hasTasks ? (
          <button
            type="button"
            className="rt-chip rt-chip--add"
            data-testid="rt-sel-start"
            onClick={actions.onSelect}
          >
            <RtIconByName name="list-checks" />
            Выбрать задачи
          </button>
        ) : null}
        {hasOpenTasks ? (
          <button
            type="button"
            className="rt-chip rt-chip--add"
            data-testid="rt-step-alldone"
            onClick={actions.onMarkAllDone}
          >
            <RtIconByName name="check-check" />
            Отметить все
          </button>
        ) : null}
      </div>
    );
  }

  const menuItems = [
    !isNestedSub && hasTasks
      ? {
          key: "sel",
          icon: "list-checks" as const,
          label: "Выбрать задачи",
          testid: "rt-sel-start",
          onClick: actions.onSelect,
        }
      : null,
    hasOpenTasks
      ? {
          key: "done",
          icon: "check-check" as const,
          label: "Отметить все выполненными",
          testid: "rt-step-alldone",
          onClick: actions.onMarkAllDone,
        }
      : null,
    !isNestedSub
      ? {
          key: "nested",
          icon: "folder-plus" as const,
          label: "Добавить подэтап внутри",
          testid: "rt-sub-in",
          onClick: actions.onAddNestedSub,
        }
      : null,
    isOwnSub
      ? {
          key: "rename",
          icon: "pencil" as const,
          label: "Переименовать",
          testid: "rt-sub-rename",
          onClick: actions.onRename,
        }
      : null,
    isOwnSub
      ? {
          key: "del",
          icon: "trash-2" as const,
          label: "Удалить подэтап",
          testid: "rt-sub-del",
          onClick: actions.onDeleteSub,
        }
      : null,
    isNavigatorStep && !isNestedSub && !isOwnSub
      ? {
          key: "skip",
          icon: "circle-slash" as const,
          label: "Подэтап не нужен",
          testid: "rt-step-skip",
          onClick: actions.onSkipStep,
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    icon: string;
    label: string;
    testid: string;
    onClick?: () => void;
  }>;

  if (!menuItems.length) return null;

  return (
    <div className="rt-bulk rt-nodebar" data-testid="rt-bulk">
      {assignChip}
      <details className="rt-more" data-testid="rt-more">
        <summary className="rt-chip rt-chip--add" aria-label="Ещё действия" title="Ещё">
          <RtIconByName name="ellipsis" />
        </summary>
        <div className="rt-more-menu">
          {menuItems.map((item) => (
            <button key={item.key} type="button" data-testid={item.testid} onClick={item.onClick}>
              <RtIconByName name={item.icon} />
              {item.label}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}

type BulkBarProps = {
  total: number;
  selectedIds: string[];
  onToggleAll: () => void;
  onComplete: () => void;
  onSkip: () => void;
  onCancel: () => void;
};

export function RepairProjectBulkBar({
  total,
  selectedIds,
  onToggleAll,
  onComplete,
  onSkip,
  onCancel,
}: BulkBarProps) {
  const n = selectedIds.length;
  const all = n === total && total > 0;
  const off = n === 0;
  return (
    <div className="rt-bulk is-on" data-testid="rt-bulk-bar">
      <label className="rt-check">
        <input
          type="checkbox"
          data-testid="rt-sel-all"
          checked={all}
          onChange={onToggleAll}
        />
        <span>Выбрать все</span>
      </label>
      <span className="rt-bulk-n" data-testid="rt-sel-count">
        Выбрано {n} из {total}
      </span>
      <div className="rt-bulk-acts">
        <RtButton variant="ghost" data-testid="rt-sel-done" disabled={off} onClick={onComplete}>
          <RtIconByName name="check" />
          Выполнены
        </RtButton>
        <RtButton variant="ghost" data-testid="rt-sel-skip" disabled={off} onClick={onSkip}>
          <RtIconByName name="circle-slash" />
          Не нужны
        </RtButton>
        <RtButton variant="ghost" data-testid="rt-sel-cancel" onClick={onCancel}>
          Готово
        </RtButton>
      </div>
    </div>
  );
}