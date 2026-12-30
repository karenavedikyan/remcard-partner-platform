"use client";

import { useEffect, useRef, useState } from "react";
import { IcFileText, IcLock } from "@/components/doorCalculator/DoorWizardIcons";
import type { DoorCrewLine } from "@/lib/doorCalculator/door-crew";
import { doorCrewTaskOfferHref } from "@/lib/doorCalculator/door-crew-task-offer";
import type { DoorCrewTaskOfferInput } from "@/lib/doorCalculator/door-crew-task-offer";
import {
  assignDocumentTabUrl,
  closeDocumentTab,
  DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE,
  openBlankDocumentTab,
} from "@/lib/open-deferred-document-tab";
import { postOrganizationCalcCrewTask } from "@/lib/organization-calc-crew-tasks/api";
import { calcCrewTaskPublicUrl } from "@/lib/organization-calc-crew-tasks/public-url";
import { RemcardApiError } from "@/lib/api-client";

type Props = {
  open: boolean;
  quoteId: string | null;
  quoteReady: boolean;
  quoteTitle: string;
  workCount: number;
  crewLines: DoorCrewLine[];
  offerInput: Omit<DoorCrewTaskOfferInput, "crew" | "quoteId" | "works" | "link">;
  onClose: () => void;
  onTaskCreated?: (ref: { id: string; crew: string }) => void;
};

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
  const [crew, setCrew] = useState("");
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
        k: l.k,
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
    try {
      const res = await postOrganizationCalcCrewTask({
        quoteId,
        crew: crew.trim(),
        works,
        send: false,
      });
      const token = res.item.token;
      const link = token ? calcCrewTaskPublicUrl(token) : undefined;
      const href = doorCrewTaskOfferHref({
        ...offerInput,
        crew,
        quoteId,
        works: crewLines,
        link,
      });
      assignDocumentTabUrl(draftTab, href);
      onTaskCreated?.({ id: res.item.id, crew: res.item.crew || crew.trim() });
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
            value={crew}
            placeholder="Мастер или бригада"
            onChange={(e) => setCrew(e.target.value)}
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