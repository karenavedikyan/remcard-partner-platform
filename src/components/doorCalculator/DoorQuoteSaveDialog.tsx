"use client";

import { useEffect, useRef, useState } from "react";
import { IcClipboardList, IcInfo } from "@/components/doorCalculator/DoorWizardIcons";
import { DOOR_QUOTE_TITLE, formatDoorQuoteRub } from "@/lib/organization-door-quotes/copy";

type Props = {
  open: boolean;
  total: number;
  saving?: boolean;
  error?: string | null;
  onClose: () => void;
  onSave: (client: string) => void;
};

export function DoorQuoteSaveDialog({ open, total, saving, error, onClose, onSave }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [who, setWho] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (!error) setWho("");
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open, error]);

  return (
    <dialog
      ref={dialogRef}
      className="dw-quote-dialog"
      data-testid="ch-dialog-quote"
      onClose={onClose}
    >
      <form
        method="dialog"
        className="stack ch-dialog"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(who.trim());
        }}
      >
        <p className="ch-dsum">
          <strong>{DOOR_QUOTE_TITLE}</strong> · {formatDoorQuoteRub(total)}
        </p>
        <label className="f or-f">
          <span>Клиент</span>
          <input
            data-ch-field="who"
            value={who}
            placeholder="Имя или телефон"
            onChange={(e) => setWho(e.target.value)}
            disabled={saving}
          />
        </label>
        {error ? (
          <p className="ch-err" role="alert" data-testid="door-quote-dialog-error">
            {error}
          </p>
        ) : null}
        <p className="ch-hint">
          <IcInfo className="i" aria-hidden />
          <span>Сохранится в «Клиенты» → «Просчёты».</span>
        </p>
        <div className="ch-dfoot">
          <button
            type="submit"
            className="btn btn--primary"
            data-ch-action="quote-ok"
            data-testid="ch-quote-ok"
            disabled={saving || !who.trim()}
          >
            <IcClipboardList className="i" aria-hidden />
            <span>Сохранить</span>
          </button>
        </div>
      </form>
    </dialog>
  );
}