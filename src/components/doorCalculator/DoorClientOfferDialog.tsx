"use client";

import { useEffect, useRef, useState } from "react";
import { IcCopy, IcFileText, IcLock } from "@/components/doorCalculator/DoorWizardIcons";
import { DEFAULT_COPY_ERROR_MESSAGE } from "@/components/ui/useCopyToClipboard";
import { CopyButton } from "@/components/ui/CopyButton";
import {
  doorClientOfferSnapshotForApi,
  doorClientWhoToObj,
} from "@/lib/doorCalculator/door-client-offer";
import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";
import type { OfferPayload } from "@/lib/doorCalculator/types";
import { encodeOfferPayload } from "@/lib/doorCalculator/offer";
import { postOrganizationDoorQuoteOfferLink } from "@/lib/organization-door-offers/api";
import { doorOfferPublicUrl } from "@/lib/organization-door-offers/public-url";
import { formatDoorQuoteRub } from "@/lib/organization-door-quotes/copy";
import { RemcardApiError } from "@/lib/api-client";
import {
  assignDocumentTabUrl,
  closeDocumentTab,
  DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE,
  openBlankDocumentTab,
} from "@/lib/open-deferred-document-tab";

type Props = {
  open: boolean;
  quoteId: string | null;
  quoteReady: boolean;
  total: number;
  quoteTitle: string;
  initialWho: string;
  baseObj: { client: string; phone: string; address: string };
  buildOffer: (obj: { client: string; phone: string; address: string }) => OfferPayload;
  partnerFields?: DoorOfferPartnerFields | null;
  persistQuote: (who: string) => Promise<string | null>;
  onClose: () => void;
  onCopyLinkSuccess?: () => void;
};

export function DoorClientOfferDialog({
  open,
  quoteId,
  quoteReady,
  total,
  quoteTitle,
  initialWho,
  baseObj,
  buildOffer,
  partnerFields = null,
  persistQuote,
  onClose,
  onCopyLinkSuccess,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [who, setWho] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setError(null);
      setLinkUrl("");
      setWho(initialWho);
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
  }, [open, initialWho]);

  const objForWho = () => doorClientWhoToObj(who, baseObj);

  const offerPayload = () => {
    const snapshot = doorClientOfferSnapshotForApi(buildOffer(objForWho()));
    return partnerFields ? { ...snapshot, partner: partnerFields } : snapshot;
  };

  const ensurePublicLink = async (): Promise<string | null> => {
    setBusy(true);
    setError(null);
    try {
      const id = await persistQuote(who.trim());
      if (!id) {
        setError("Дождитесь сохранения расчёта и повторите.");
        return null;
      }
      const snapshot = offerPayload();
      const res = await postOrganizationDoorQuoteOfferLink(id, { offer: snapshot });
      const token = res.token?.trim();
      if (!token) {
        setError("Сервер не вернул ссылку на предложение.");
        return null;
      }
      const url = doorOfferPublicUrl(token);
      setLinkUrl(url);
      return url;
    } catch (caught) {
      setError(
        caught instanceof RemcardApiError ? caught.message : "Не удалось создать ссылку на КП.",
      );
      return null;
    } finally {
      setBusy(false);
    }
  };

  const onOpenKp = () => {
    const draftTab = openBlankDocumentTab();
    if (!draftTab) {
      setError(DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE);
      return;
    }
    const href = `/doors-calculator/offer#${encodeOfferPayload(offerPayload())}`;
    assignDocumentTabUrl(draftTab, href);
  };

  return (
    <dialog
      ref={dialogRef}
      className="dw-quote-dialog"
      data-testid="door-client-offer-dialog"
      onClose={onClose}
    >
      <form method="dialog" className="stack ch-dialog" onSubmit={(e) => e.preventDefault()}>
        <h2 className="dw-seller-dialog__title">Отправить клиенту</h2>
        <p className="ch-dsum" data-testid="door-client-offer-meta">
          <strong>{quoteTitle}</strong> · {formatDoorQuoteRub(total)}
        </p>
        <label className="f or-f">
          <span>Клиент</span>
          <input
            data-ch-field="who"
            data-testid="door-client-offer-who"
            value={who}
            placeholder="Имя или телефон"
            onChange={(e) => setWho(e.target.value)}
            disabled={busy}
          />
        </label>
        <p className="ch-hint">
          <IcLock className="i" aria-hidden />
          <span>Клиент увидит только смету. Закупка и прибыль остаются у вас.</span>
        </p>
        {error ? (
          <p className="ch-err" role="alert" data-testid="door-client-offer-error">
            {error}
          </p>
        ) : null}
        {!quoteReady ? (
          <p className="ch-hint">
            <span className="muted">Сохраняем расчёт…</span>
          </p>
        ) : null}
        <div className="ch-dfoot door-purchase-seller-actions">
          <button
            type="button"
            className="btn btn--ghost"
            data-testid="ch-offer-view"
            disabled={busy}
            onClick={() => {
              void onOpenKp();
            }}
          >
            <IcFileText className="i" aria-hidden />
            <span>Открыть КП</span>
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
              setError(DEFAULT_COPY_ERROR_MESSAGE);
            }}
            disabled={busy || !quoteReady}
            data-testid="ch-client-ok"
          />
        </div>
      </form>
    </dialog>
  );
}