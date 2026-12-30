"use client";

import { useEffect, useRef, useState } from "react";
import { IcFileText, IcLock } from "@/components/doorCalculator/DoorWizardIcons";
import type { DoorCrewLine } from "@/lib/doorCalculator/door-crew";
import {
  assignDocumentTabUrl,
  closeDocumentTab,
  DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE,
  openBlankDocumentTab,
} from "@/lib/open-deferred-document-tab";
import { postOrganizationCalcCrewTask } from "@/lib/organization-calc-crew-tasks/api";
import { calcCrewTaskDeskOfferHref } from "@/lib/organization-calc-crew-tasks/desk-offer";
import { resolveDoorQuoteClient } from "@/lib/organization-door-quotes/copy";
import { RemcardApiError } from "@/lib/api-client";

type Props = {
  open: boolean;
  quoteId: string | null;
  quoteReady: boolean;
  quoteTitle: string;
  workCount: number;
  crewLines: DoorCrewLine[];
  offerInput: {
    obj: { client: string; phone: string; address: string };
    rooms: string[];
  };
  onClose: () => void;
  onTaskCreated?: (ref: { id: string; executor: string }) => void;
};

function crewTaskRoomsMeta(rooms: string[]): string {
  const list = rooms.map((r) => r.trim()).filter(Boolean);
  if (!list.length) return "";
  return list.length === 1 ? list[0]! : list.join(", ");
}

export function DoorCrewTaskDialog({
  open,
  quoteId,
  quoteReady,
  quoteTitle,
  workCount,
  crewLines,
  offerInput,
  onClose,
  onTaskCreated,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [executor, setExecutor] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setError(null);
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  const worksForApi = () =>
    crewLines
      .filter((l) => l.effectivePay != null)
      .map((l) => ({
        name: l.name,
        qty: l.qty,
        unit: l.unit,
        price: Math.round(l.effectivePay!),
      }));

  const onOpenTask = async () => {
    if (!quoteId) {
      setError("Дождитесь сохранения расчёта и повторите.");
      return;
    }
    const works = worksForApi();
    if (!works.length) {
      setError("Укажите оплату по работам в виде «Монтажникам».");
      return;
    }
    const draftTab = openBlankDocumentTab();
    if (!draftTab) {
      setError(DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE);
      return;
    }
    setBusy(true);
    setError(null);
    const exec = executor.trim();
    const client = resolveDoorQuoteClient(offerInput.obj);
    const place = offerInput.obj.address.trim();
    try {
      const res = await postOrganizationCalcCrewTask({
        quoteId,
        title: quoteTitle,
        client: client || undefined,
        place: place || undefined,
        executor: exec || undefined,
        works,
      });
      const meta = crewTaskRoomsMeta(offerInput.rooms);
      assignDocumentTabUrl(draftTab, calcCrewTaskDeskOfferHref(res.item, meta));
      onTaskCreated?.({ id: res.item.id, executor: res.item.executor || exec });
      onClose();
    } catch (caught) {
      closeDocumentTab(draftTab);
      if (caught instanceof RemcardApiError) {
        setError(caught.message || "Не удалось создать задание.");
      } else {
        setError("Не удалось создать задание.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialogRef} className="dw-dialog" data-testid="door-crew-task-dialog">
      <div className="stack ch-dialog" data-testid="ch-dialog-crew">
        <p className="ch-dsum">
          <strong>{quoteTitle}</strong> · работ: {workCount}
          {!quoteReady ? (
            <>
              {" "}
              <span className="muted">(расчёт сохраняется…)</span>
            </>
          ) : null}
        </p>
        <label className="f">
          <span>Исполнитель</span>
          <input
            data-testid="door-crew-task-who"
            value={executor}
            placeholder="Мастер или бригада"
            onChange={(e) => setExecutor(e.target.value)}
          />
        </label>
        <p className="ch-hint">
          <IcLock className="i" aria-hidden />
          <span>
            Монтажник увидит работы, объём и свою оплату. Цены для клиента и прибыль остаются у
            вас.
          </span>
        </p>
        {error ? (
          <p className="flash flash--warn" role="alert">
            {error}
          </p>
        ) : null}
        <div className="ch-dfoot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Отмена
          </button>
          <button
            type="button"
            className="btn btn--primary"
            data-testid="door-crew-task-open"
            disabled={busy || workCount === 0 || !quoteReady}
            onClick={() => void onOpenTask()}
          >
            <IcFileText className="i" /> <span>Открыть задание</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}