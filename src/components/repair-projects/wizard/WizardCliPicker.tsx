"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
import { RtMoreMenu } from "@/components/repair-projects/shared/RtMoreMenu";
import {
  coerceProfAppealsFromP149ListWire,
  type ProfAppealListRow,
  profRowCanBulkSelect,
  profRowSourceLabel,
} from "@/lib/clients-parity/prof-appeals-adapter";
import {
  fetchReceivingAppealDetailWire,
  fetchReceivingAppealsWorkspace,
  patchReceivingAppealProfileCas,
  postReceivingAppealsBatch,
  type ReceivingAppealsListResponse,
} from "@/lib/clients-parity/receiving-appeals-api";
import { revisionFromReceivingDetailWire } from "@/lib/clients-parity/receiving-bulk-apply";
import {
  mapAppealsToWizardClients,
  wizardClientLabel,
} from "@/lib/repair-projects/wizard-mapper";
import type { WizardClientOption } from "@/lib/repair-projects/wizard-types";

export type WizardCliBucket = "active" | "archive" | "trash";

export type WizardCliPreview = {
  bucket?: WizardCliBucket;
  rowsByBucket?: Partial<Record<WizardCliBucket, ProfAppealListRow[]>>;
  listReadOnly?: boolean;
  editingId?: string | null;
  editDraft?: string;
  editError?: string;
  openMenuRowId?: string | null;
  searchQuery?: string;
  flash?: string;
  listError?: string;
};

type RowsByBucket = Record<WizardCliBucket, ProfAppealListRow[]>;

const EMPTY_BUCKETS = (): RowsByBucket => ({ active: [], archive: [], trash: [] });

const BATCH_FLASH: Record<
  "archive" | "trash" | "unarchive" | "restore",
  string
> = {
  archive: "Клиент перемещён в архив. Вернуть можно во вкладке «Архив».",
  trash: "Клиент удалён. Восстановить можно во вкладке «Корзина».",
  unarchive: "Клиент возвращён в активные.",
  restore: "Клиент восстановлен.",
};

const EMPTY_COPY: Record<WizardCliBucket, string> = {
  archive: "В архиве пока пусто.",
  trash: "Корзина пуста.",
  active:
    "В активных никого нет. Верните клиента из архива или добавьте нового заказчика.",
};

function rowsFromWorkspace(data: ReceivingAppealsListResponse): ProfAppealListRow[] {
  if (data.profAppeals?.length) return data.profAppeals;
  return coerceProfAppealsFromP149ListWire(data.appeals ?? []);
}

function requestCell(row: ProfAppealListRow): string {
  return row.requestText?.trim() || row.interest?.trim() || "";
}

function rowFindHaystack(row: ProfAppealListRow): string {
  const name = wizardClientLabel(row);
  return `${name} ${requestCell(row)} ${profRowSourceLabel(row)}`.toLowerCase();
}

function nextActiveSelection(
  prevId: string,
  beforeRemove: ProfAppealListRow[],
  afterReload: ProfAppealListRow[],
): string {
  const idx = beforeRemove.findIndex((r) => r.id === prevId);
  return afterReload[idx]?.id ?? afterReload[idx - 1]?.id ?? afterReload[0]?.id ?? "";
}

export type WizardCliPickerProps = {
  clientAppealId: string;
  requireExplicitClient?: boolean;
  onClientAppealId: (id: string) => void;
  onActiveClientsChange?: (clients: WizardClientOption[]) => void;
  /** Playwright / static layout only — skips network. */
  preview?: WizardCliPreview;
};

export function WizardCliPicker({
  clientAppealId,
  requireExplicitClient,
  onClientAppealId,
  onActiveClientsChange,
  preview,
}: WizardCliPickerProps) {
  const previewMode = Boolean(preview);
  const [bucket, setBucket] = useState<WizardCliBucket>(preview?.bucket ?? "active");
  const [rowsByBucket, setRowsByBucket] = useState<RowsByBucket>(() => {
    if (!preview?.rowsByBucket) return EMPTY_BUCKETS();
    return {
      ...EMPTY_BUCKETS(),
      ...preview.rowsByBucket,
    };
  });
  const [listReadOnly, setListReadOnly] = useState(preview?.listReadOnly ?? false);
  const [loading, setLoading] = useState(!previewMode);
  const [searchQuery, setSearchQuery] = useState(preview?.searchQuery ?? "");
  const [listError, setListError] = useState(preview?.listError ?? "");
  const [sayMessage, setSayMessage] = useState(preview?.flash ?? "");
  const [editingId, setEditingId] = useState<string | null>(preview?.editingId ?? null);
  const [editDraft, setEditDraft] = useState(preview?.editDraft ?? "");
  const [editError, setEditError] = useState(preview?.editError ?? "");
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = rowsByBucket[bucket];
  const activeRows = rowsByBucket.active;

  const loadBucket = useCallback(
    async (
      target: WizardCliBucket,
      opts?: { silent?: boolean },
    ): Promise<ProfAppealListRow[] | null> => {
      if (previewMode) return null;
      if (!opts?.silent) setLoading(true);
      setListError("");
      const res = await fetchReceivingAppealsWorkspace({ bucket: target });
      if (!res.ok) {
        setListError(res.message);
        if (!opts?.silent) setLoading(false);
        return null;
      }
      const rows = rowsFromWorkspace(res.data);
      setRowsByBucket((prev) => ({ ...prev, [target]: rows }));
      if (target === "active" && typeof res.data.readOnly === "boolean") {
        setListReadOnly(res.data.readOnly);
      }
      if (!opts?.silent) setLoading(false);
      return rows;
    },
    [previewMode],
  );

  useEffect(() => {
    if (previewMode) return;
    void loadBucket("active");
    void loadBucket("archive", { silent: true });
    void loadBucket("trash", { silent: true });
  }, [loadBucket, previewMode]);

  useEffect(() => {
    if (previewMode || !onActiveClientsChange) return;
    onActiveClientsChange(
      mapAppealsToWizardClients(
        activeRows.map((row) => ({
          id: row.id,
          appealTitle: row.appealTitle,
          clientName: row.clientName,
          clientDisplayName: row.clientDisplayName,
        })),
      ),
    );
  }, [activeRows, onActiveClientsChange, previewMode]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => rowFindHaystack(row).includes(q));
  }, [list, searchQuery]);

  const pickedActive = activeRows.find((r) => r.id === clientAppealId);
  const showSearch = list.length > 5;
  const noneVisible = list.length > 0 && filtered.length === 0;

  const canRenameRow = (row: ProfAppealListRow) =>
    !listReadOnly && row.profCapabilities.canManageLeads;

  const canBulkRow = (row: ProfAppealListRow) =>
    !listReadOnly && profRowCanBulkSelect(row);

  const refreshBuckets = async (
    targets: WizardCliBucket[],
  ): Promise<Partial<Record<WizardCliBucket, ProfAppealListRow[]>>> => {
    const entries = await Promise.all(
      targets.map(async (b) => {
        const rows = await loadBucket(b, { silent: true });
        return [b, rows] as const;
      }),
    );
    const out: Partial<Record<WizardCliBucket, ProfAppealListRow[]>> = {};
    for (const [b, rows] of entries) {
      if (rows) out[b] = rows;
    }
    return out;
  };

  const beginAction = () => {
    setSayMessage("");
    setListError("");
  };

  const runBatch = async (
    action: "archive" | "trash" | "unarchive" | "restore",
    id: string,
    flashText: string,
    refresh: WizardCliBucket[],
  ) => {
    beginAction();
    setBusyId(id);
    const beforeActive = rowsByBucket.active;
    const res = await postReceivingAppealsBatch({ action, ids: [id] });
    setBusyId(null);
    if (!res.ok) {
      setListError(res.message);
      return;
    }
    setSayMessage(flashText);
    const refreshed = await refreshBuckets(refresh);
    if (action === "archive" || action === "trash") {
      const afterActive = refreshed.active ?? [];
      if (clientAppealId === id) {
        if (requireExplicitClient) onClientAppealId("");
        else onClientAppealId(nextActiveSelection(id, beforeActive, afterActive));
      }
    }
  };

  const onArchive = (row: ProfAppealListRow) =>
    void runBatch("archive", row.id, BATCH_FLASH.archive, ["active", "archive"]);

  const onDeleteActive = (row: ProfAppealListRow) =>
    void runBatch("trash", row.id, BATCH_FLASH.trash, ["active", "trash"]);

  const onTrashFromArchive = (row: ProfAppealListRow) =>
    void runBatch("trash", row.id, "Клиент перемещён в корзину.", ["archive", "trash"]);

  const onUnarchive = (row: ProfAppealListRow) =>
    void runBatch("unarchive", row.id, BATCH_FLASH.unarchive, ["archive", "active"]);

  const onRestore = (row: ProfAppealListRow) =>
    void runBatch("restore", row.id, BATCH_FLASH.restore, ["trash", "active"]);

  const startRename = (row: ProfAppealListRow) => {
    beginAction();
    setEditingId(row.id);
    setEditDraft(wizardClientLabel(row));
    setEditError("");
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditDraft("");
    setEditError("");
  };

  const saveRename = async () => {
    if (!editingId) return;
    beginAction();
    const trimmed = editDraft.trim();
    if (!trimmed) {
      setEditError("Напишите имя клиента.");
      return;
    }
    setBusyId(editingId);
    setEditError("");
    const detail = await fetchReceivingAppealDetailWire(editingId);
    if (!detail.ok) {
      setBusyId(null);
      setListError(detail.message);
      return;
    }
    const revision = revisionFromReceivingDetailWire(detail.wire);
    const result = await patchReceivingAppealProfileCas(editingId, {
      expectedRevision: revision,
      appealTitle: trimmed,
    });
    setBusyId(null);
    if (!result.ok) {
      if (result.code === "CONFLICT") {
        await loadBucket("active", { silent: true });
        setEditError(result.message);
      } else {
        setEditError(result.message);
      }
      return;
    }
    setRowsByBucket((prev) => {
      const patchRow = (rows: ProfAppealListRow[]) =>
        rows.map((r) => (r.id === editingId ? { ...r, appealTitle: trimmed } : r));
      return {
        active: patchRow(prev.active),
        archive: patchRow(prev.archive),
        trash: patchRow(prev.trash),
      };
    });
    setSayMessage("Имя клиента сохранено.");
    cancelRename();
  };

  const cells = (row: ProfAppealListRow) => (
    <>
      <span className="rt-cli-name">
        <strong>{wizardClientLabel(row)}</strong>
      </span>
      <span className="rt-cli-req">{requestCell(row)}</span>
      <span className="rt-cli-src">{profRowSourceLabel(row)}</span>
    </>
  );

  const rowMenu = (
    row: ProfAppealListRow,
    items: ReactNode,
    hasItems: boolean,
  ) => {
    if (!hasItems) return null;
    return (
      <RtMoreMenu
        testId="rt-cli-more"
        className="rt-more rt-cli-more"
        summaryClassName="btn icon ghost"
        summaryLabel={<RtIconByName name="ellipsis" />}
        summaryAriaLabel={`Действия: ${wizardClientLabel(row)}`}
        menuClassName="rt-cli-more-menu"
        defaultOpen={preview?.openMenuRowId === row.id}
        disabled={busyId === row.id}
      >
        {items}
      </RtMoreMenu>
    );
  };

  const renderRow = (row: ProfAppealListRow) => {
    const hay = rowFindHaystack(row);
    const q = searchQuery.trim().toLowerCase();
    const hidden = Boolean(q && !hay.includes(q));
    const canRename = canRenameRow(row);
    const canBulk = canBulkRow(row);

    if (bucket === "active" && editingId === row.id) {
      return (
        <div
          key={row.id}
          className="rt-cli-row is-edit"
          data-rt-cli-row={row.id}
          data-testid="rt-cli-edit"
        >
          <RtField label="Имя клиента">
            <RtInput
              value={editDraft}
              maxLength={120}
              placeholder="Имя или название"
              autoComplete="off"
              data-testid="rt-cli-name-input"
              onChange={(e) => setEditDraft(e.target.value)}
            />
            <small>Имя изменится и в разделе «Клиенты».</small>
          </RtField>
          {editError ? (
            <p className="field-error" role="alert">
              {editError}
            </p>
          ) : null}
          <div className="rt-cli-acts">
            <RtButton
              type="button"
              variant="primary"
              data-testid="rt-cli-save"
              disabled={busyId === row.id}
              onClick={() => void saveRename()}
            >
              Сохранить
            </RtButton>
            <RtButton type="button" data-testid="rt-cli-cancel" onClick={cancelRename}>
              Отмена
            </RtButton>
          </div>
        </div>
      );
    }

    if (bucket === "active") {
      const showMenu = canRename || canBulk;
      return (
        <div
          key={row.id}
          className="rt-cli-row"
          data-rt-cli-row={row.id}
          data-find={hay}
          hidden={hidden || undefined}
        >
          <label className="rt-who rt-cli-pick">
            <input
              type="radio"
              name="rt-cli"
              value={row.id}
              checked={clientAppealId === row.id}
              data-testid="rt-cli-pick"
              onChange={() => onClientAppealId(row.id)}
            />
            {cells(row)}
          </label>
          {rowMenu(
            row,
            <>
              {canRename ? (
                <button type="button" data-testid="rt-cli-rename" onClick={() => startRename(row)}>
                  <RtIconByName name="pencil" /> Переименовать
                </button>
              ) : null}
              {canBulk ? (
                <button type="button" data-testid="rt-cli-archive" onClick={() => onArchive(row)}>
                  <RtIconByName name="archive" /> В архив
                </button>
              ) : null}
              {canBulk ? (
                <button type="button" data-testid="rt-cli-delete" onClick={() => onDeleteActive(row)}>
                  <RtIconByName name="trash-2" /> Удалить
                </button>
              ) : null}
            </>,
            showMenu,
          )}
        </div>
      );
    }

    if (bucket === "archive") {
      const showMenu = canBulk;
      return (
        <div
          key={row.id}
          className="rt-cli-row is-off"
          data-rt-cli-row={row.id}
          data-find={hay}
          hidden={hidden || undefined}
        >
          <span className="rt-who rt-cli-pick">{cells(row)}</span>
          {rowMenu(
            row,
            <>
              {canBulk ? (
                <button type="button" data-testid="rt-cli-unarchive" onClick={() => onUnarchive(row)}>
                  <RtIconByName name="undo-2" /> Вернуть в активные
                </button>
              ) : null}
              {canBulk ? (
                <button
                  type="button"
                  data-testid="rt-cli-delete"
                  onClick={() => onTrashFromArchive(row)}
                >
                  <RtIconByName name="trash-2" /> В корзину
                </button>
              ) : null}
            </>,
            showMenu,
          )}
        </div>
      );
    }

    return (
      <div
        key={row.id}
        className="rt-cli-row is-off"
        data-rt-cli-row={row.id}
        data-find={hay}
        hidden={hidden || undefined}
      >
        <span className="rt-who rt-cli-pick">{cells(row)}</span>
        {canBulk ? (
          <RtButton
            type="button"
            data-testid="rt-cli-restore"
            disabled={busyId === row.id}
            onClick={() => void onRestore(row)}
          >
            Восстановить
          </RtButton>
        ) : null}
      </div>
    );
  };

  return (
    <fieldset className="rt-cli" data-rt-cli data-bucket={bucket} data-testid="rt-cli">
      <legend>Клиент</legend>
      <div
        className="ca-bucket-tabs ca-seg rt-cli-tabs"
        role="tablist"
        aria-label="Список клиентов"
      >
        {(
          [
            ["active", "Активные"],
            ["archive", "Архив"],
            ["trash", "Корзина"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={bucket === key}
            data-testid={`rt-cli-tab-${key}`}
            onClick={() => {
              setBucket(key);
              setSearchQuery("");
              if (!previewMode && !rowsByBucket[key].length) void loadBucket(key, { silent: true });
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {showSearch ? (
        <label className="field rt-cli-find">
          <RtInput
            value={searchQuery}
            placeholder="Найти клиента"
            aria-label="Поиск клиента"
            autoComplete="off"
            data-testid="rt-cli-search"
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </label>
      ) : null}

      {loading && !list.length ? (
        <p className="small muted">Загрузка…</p>
      ) : list.length ? (
        <>
          <div className="rt-cli-head" aria-hidden="true">
            <span>Клиент</span>
            <span>Запрос</span>
            <span>Источник</span>
          </div>
          <div className="rt-cli-list" data-rt-cli-list data-testid={`rt-cli-list-${bucket}`}>
            {list.map((row) => renderRow(row))}
          </div>
          <p className="small" data-rt-cli-none hidden={!noneVisible || undefined}>
            Такого клиента в списке нет.
          </p>
        </>
      ) : (
        <p className="small" data-testid="rt-cli-empty">
          {EMPTY_COPY[bucket]}
        </p>
      )}

      {bucket !== "active" && pickedActive ? (
        <p className="small" data-testid="rt-cli-picked">
          Для проекта выбран: <strong>{wizardClientLabel(pickedActive)}</strong>.
        </p>
      ) : null}

      {sayMessage ? <RepairProjectSay>{sayMessage}</RepairProjectSay> : null}
      {listError ? (
        <p className="field-error" role="alert" data-testid="rt-cli-list-error">
          {listError}
        </p>
      ) : null}

      <p className="small rt-cli-foot">Список общий с разделом «Клиенты».</p>
    </fieldset>
  );
}