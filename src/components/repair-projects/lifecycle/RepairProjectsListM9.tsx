"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RemcardApiError } from "@/lib/api-client";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  RepairProjectImportDialog,
  RepairProjectTransferIncomingDialog,
  RepairProjectTransferInvalidDialog,
} from "@/components/repair-projects/lifecycle/RepairProjectM9Dialogs";
import {
  fetchRepairProjectIncomingTransfers,
  fetchRepairProjectTransferLink,
  postRepairProjectImport,
  postRepairProjectTransferAccept,
  postRepairProjectTransferDecline,
  postRepairProjectTransferLinkAccept,
  postRepairProjectTransferLinkDecline,
} from "@/lib/repair-projects/api";
import { repairProjectPathWithSay } from "@/lib/repair-projects/routes";
import { remcardApiErrorCode } from "@/lib/repair-projects/remcard-api-error-code";
import { repairProjectApiErrorMessage, repairProjectImportErrorFromCaught } from "@/lib/repair-projects/m9-error-messages";
import { repairProjectTransferLinkInvalidMessage } from "@/lib/repair-projects/transfer-logic";
import type { RepairProjectIncomingTransfer } from "@/lib/repair-projects/transfer-types";
import type { RepairProjectListFilter } from "@/lib/repair-projects/types";

type IncomingListProps = {
  items: RepairProjectIncomingTransfer[];
  hidden: boolean;
  onOpen: (item: RepairProjectIncomingTransfer) => void;
};

export function RepairProjectIncomingTransfersList({ items, hidden, onOpen }: IncomingListProps) {
  if (hidden || !items.length) return null;
  return (
    <>
      {items.map((item) => (
        <div
          key={item.id}
          className="notice rt-note rt-incoming"
          data-testid={`rt-incoming-${item.id}`}
        >
          <RtIconByName name="send" />
          <span>
            <b>
              {item.fromName} передаёт вам проект «{item.projectName}».
            </b>{" "}
            Вы станете ведущим, когда примете его.
          </span>
          <RtButton
            type="button"
            className="rt-btn-sm"
            data-testid="rt-incoming-open"
            onClick={() => onOpen(item)}
          >
            Посмотреть
          </RtButton>
        </div>
      ))}
    </>
  );
}

type ToolbarImportProps = {
  hidden: boolean;
  onOpenImport: () => void;
};

export function RepairProjectListImportButton({ hidden, onOpenImport }: ToolbarImportProps) {
  if (hidden) return null;
  return (
    <RtButton
      type="button"
      className="icon"
      data-testid="rt-import"
      title="Загрузить проект из файла"
      aria-label="Загрузить проект из файла"
      onClick={onOpenImport}
    >
      <RtIconByName name="upload" />
    </RtButton>
  );
}

type M9DialogsHostProps = {
  filter: RepairProjectListFilter;
  selMode: boolean;
  listReady: boolean;
  onSay: (message: string | null) => void;
  importOpen: boolean;
  onImportOpenChange: (open: boolean) => void;
};

export function RepairProjectsListM9Host({
  filter,
  selMode,
  listReady,
  onSay,
  importOpen,
  onImportOpenChange,
}: M9DialogsHostProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const transferToken = searchParams.get("transfer");

  const [incoming, setIncoming] = useState<RepairProjectIncomingTransfer[]>([]);
  const [incomingDialog, setIncomingDialog] = useState<RepairProjectIncomingTransfer | null>(null);
  const [linkIncoming, setLinkIncoming] = useState<{
    token: string;
    fromName: string;
    projectName: string;
  } | null>(null);
  const [invalidMessage, setInvalidMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const loadIncoming = useCallback(async () => {
    if (filter === "archive" || filter === "trash" || selMode) {
      setIncoming([]);
      return;
    }
    try {
      const response = await fetchRepairProjectIncomingTransfers();
      setIncoming(response.items);
    } catch {
      setIncoming([]);
    }
  }, [filter, selMode]);

  useEffect(() => {
    if (!listReady) return;
    void loadIncoming();
  }, [listReady, loadIncoming]);

  useEffect(() => {
    if (!listReady || !transferToken) return;
    let cancelled = false;
    void (async () => {
      try {
        const info = await fetchRepairProjectTransferLink(transferToken);
        if (cancelled) return;
        if (info.state === "pending" && info.fromName && info.projectName) {
          setLinkIncoming({
            token: transferToken,
            fromName: info.fromName,
            projectName: info.projectName,
          });
          return;
        }
        setInvalidMessage(repairProjectTransferLinkInvalidMessage(info.state));
      } catch (caught) {
        if (cancelled) return;
        if (caught instanceof RemcardApiError && caught.status === 404) {
          setInvalidMessage(repairProjectTransferLinkInvalidMessage("not_found"));
          return;
        }
        setInvalidMessage(repairProjectTransferLinkInvalidMessage("not_found"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listReady, transferToken]);

  const clearTransferQuery = () => {
    if (transferToken) router.replace("/projects");
  };

  const acceptIncoming = async (transferId: string) => {
    setBusy(true);
    try {
      const result = await postRepairProjectTransferAccept(transferId);
      setIncomingDialog(null);
      await loadIncoming();
      router.push(
        repairProjectPathWithSay(result.projectId, "Проект принят. Теперь вы ведущий."),
      );
    } catch {
      onSay("Не удалось принять проект.");
    } finally {
      setBusy(false);
    }
  };

  const declineIncoming = async (transferId: string) => {
    setBusy(true);
    try {
      await postRepairProjectTransferDecline(transferId);
      setIncomingDialog(null);
      await loadIncoming();
      onSay("Вы отказались. Проект остался у прежнего ведущего.");
    } catch {
      onSay("Не удалось отказаться.");
    } finally {
      setBusy(false);
    }
  };

  const acceptLink = async (token: string) => {
    setBusy(true);
    try {
      const result = await postRepairProjectTransferLinkAccept(token);
      setLinkIncoming(null);
      clearTransferQuery();
      router.push(
        repairProjectPathWithSay(result.projectId, "Проект принят. Теперь вы ведущий."),
      );
    } catch (caught) {
      const code = remcardApiErrorCode(caught);
      if (caught instanceof RemcardApiError && caught.status === 410) {
        setLinkIncoming(null);
        try {
          const info = await fetchRepairProjectTransferLink(token);
          setInvalidMessage(repairProjectTransferLinkInvalidMessage(info.state));
        } catch {
          setInvalidMessage(repairProjectTransferLinkInvalidMessage("expired"));
        }
      } else if (
        code === "transfer_own" ||
        code === "transfer_wrong_partner_type"
      ) {
        setLinkIncoming(null);
        setInvalidMessage(
          repairProjectTransferLinkInvalidMessage(
            code === "transfer_wrong_partner_type" ? "transfer_wrong_partner_type" : "own",
          ),
        );
      } else {
        onSay(repairProjectApiErrorMessage(caught, "Не удалось принять проект."));
      }
    } finally {
      setBusy(false);
    }
  };

  const declineLink = async (token: string) => {
    setBusy(true);
    try {
      await postRepairProjectTransferLinkDecline(token);
      setLinkIncoming(null);
      clearTransferQuery();
      onSay("Вы отказались. Проект остался у прежнего ведущего.");
    } catch {
      onSay("Не удалось отказаться.");
    } finally {
      setBusy(false);
    }
  };

  const runImport = async (file: File) => {
    setBusy(true);
    setImportError(null);
    try {
      const created = await postRepairProjectImport(file);
      onImportOpenChange(false);
      router.push(repairProjectPathWithSay(created.id, "Проект загружен. Вы ведущий."));
    } catch (caught) {
      setImportError(repairProjectImportErrorFromCaught(caught));
    } finally {
      setBusy(false);
    }
  };

  const incomingHidden = selMode || filter === "archive" || filter === "trash";

  return (
    <>
      <RepairProjectIncomingTransfersList
        items={incoming}
        hidden={incomingHidden}
        onOpen={(item) => setIncomingDialog(item)}
      />
      <RepairProjectImportDialog
        open={importOpen}
        busy={busy}
        errorMessage={importError}
        onClose={() => {
          if (busy) return;
          onImportOpenChange(false);
          setImportError(null);
        }}
        onImport={(file) => void runImport(file)}
      />
      <RepairProjectTransferIncomingDialog
        open={Boolean(incomingDialog)}
        fromName={incomingDialog?.fromName ?? ""}
        projectName={incomingDialog?.projectName ?? ""}
        busy={busy}
        onClose={() => {
          if (busy) return;
          setIncomingDialog(null);
        }}
        onDecline={() => incomingDialog && void declineIncoming(incomingDialog.id)}
        onAccept={() => incomingDialog && void acceptIncoming(incomingDialog.id)}
      />
      <RepairProjectTransferIncomingDialog
        open={Boolean(linkIncoming)}
        fromName={linkIncoming?.fromName ?? ""}
        projectName={linkIncoming?.projectName ?? ""}
        busy={busy}
        onClose={() => {
          if (busy) return;
          setLinkIncoming(null);
          clearTransferQuery();
        }}
        onDecline={() => linkIncoming && void declineLink(linkIncoming.token)}
        onAccept={() => linkIncoming && void acceptLink(linkIncoming.token)}
      />
      <RepairProjectTransferInvalidDialog
        open={Boolean(invalidMessage)}
        message={invalidMessage ?? ""}
        onClose={() => {
          setInvalidMessage(null);
          clearTransferQuery();
        }}
      />
    </>
  );
}