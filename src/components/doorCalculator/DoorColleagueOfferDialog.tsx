"use client";

import { useEffect, useRef, useState } from "react";
import { IcCopy, IcLock } from "@/components/doorCalculator/DoorWizardIcons";
import { CopyButton } from "@/components/ui/CopyButton";
import { DEFAULT_COPY_ERROR_MESSAGE } from "@/components/ui/useCopyToClipboard";
import type { OrganizationDoorColleagueLinkBody } from "@/lib/organization-door-colleagues/types";
import { postOrganizationDoorColleagueLink } from "@/lib/organization-door-colleagues/api";
import { doorColleaguePublicUrl } from "@/lib/organization-door-colleagues/public-url";
import { formatDoorQuoteRub } from "@/lib/organization-door-quotes/copy";
import { RemcardApiError } from "@/lib/api-client";

type Props = {
  open: boolean;
  quoteReady: boolean;
  total: number;
  quoteTitle: string;
  buildLinkBody: (showPrices: boolean, quoteId: string) => OrganizationDoorColleagueLinkBody;
  persistQuote: () => Promise<string | null>;
  onClose: () => void;
  onCopyLinkSuccess?: () => void;
  onPeerLook: (showPrices: boolean) => void;
};

export function DoorColleagueOfferDialog({
  open,
  quoteReady,
  total,
  quoteTitle,
  buildLinkBody,
  persistQuote,
  onClose,
  onCopyLinkSuccess,
  onPeerLook,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [showPrices, setShowPrices] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setError(null);
      setLinkUrl("");
      setShowPrices(true);
      window.scrollTo({ top: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  const ensurePublicLink = async (): Promise<string | null> => {
    setBusy(true);
    setError(null);
    try {
      const id = await persistQuote();
      if (!id) {
        setError("Дождитесь сохранения расчёта и повторите.");
        return null;
      }
      void id;
      const res = await postOrganizationDoorColleagueLink(buildLinkBody(showPrices, id));
      const token = res.token?.trim();
      if (!token) {
        setError("Сервер не вернул ссылку для коллеги.");
        return null;
      }
      const url = doorColleaguePublicUrl(token);
      setLinkUrl(url);
      return url;
    } catch (caught) {
      setError(
        caught instanceof RemcardApiError ? caught.message : "Не удалось создать ссылку для коллеги.",
      );
      return null;
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="dw-quote-dialog"
      data-testid="door-colleague-offer-dialog"
      onClose={onClose}
    >
      <form method="dialog" className="stack ch-dialog" onSubmit={(e) => e.preventDefault()}>
        <h2 className="dw-seller-dialog__title">Передать коллеге</h2>
        <p className="ch-dsum" data-testid="door-colleague-offer-meta">
          <strong>{quoteTitle}</strong> · {formatDoorQuoteRub(total)}
        </p>
        <p className="small">
          Коллега откроет копию расчёта в своём кабинете и сможет менять её. Ваш расчёт не
          изменится.
        </p>
        <label className="ch-check">
          <input
            type="checkbox"
            data-ch-field="prices"
            data-testid="door-colleague-offer-prices"
            checked={showPrices}
            disabled={busy}
            onChange={(e) => setShowPrices(e.target.checked)}
          />
          <span>Показать цены для клиента</span>
        </label>
        <p className="ch-hint">
          <IcLock className="i" aria-hidden />
          <span>Позиции и количество передаются всегда. Закупка и прибыль — никогда.</span>
        </p>
        <label className="f or-f">
          <span>Ссылка для коллеги</span>
          <input readOnly value={linkUrl} data-ch-field="link" data-testid="door-colleague-link" />
        </label>
        {error ? (
          <p className="ch-err" role="alert" data-testid="door-colleague-offer-error">
            {error}
          </p>
        ) : null}
        {!quoteReady ? (
          <p className="ch-hint">
            <span className="muted">Сохраняем расчёт…</span>
          </p>
        ) : null}
        <div className="ch-dfoot door-colleague-dialog-foot">
          <button
            type="button"
            className="ch-link"
            data-testid="ch-peer-look"
            disabled={busy}
            onClick={() => {
              onClose();
              onPeerLook(showPrices);
            }}
          >
            Посмотреть глазами коллеги
          </button>
          <CopyButton
            label="Скопировать ссылку"
            copiedLabel="Скопировано"
            variant="primary"
            className="btn btn--primary"
            value={linkUrl}
            resolveValue={async () => {
              const url = await ensurePublicLink();
              if (!url) throw new Error("Не удалось создать ссылку");
              return url;
            }}
            idleIcon={<IcCopy className="i" aria-hidden />}
            hideStatus
            onCopied={() => onCopyLinkSuccess?.()}
            onCopyFailed={() => {
              setError((prev) => prev ?? DEFAULT_COPY_ERROR_MESSAGE);
            }}
            disabled={busy || !quoteReady}
            data-testid="ch-peer-ok"
          />
        </div>
      </form>
    </dialog>
  );
}