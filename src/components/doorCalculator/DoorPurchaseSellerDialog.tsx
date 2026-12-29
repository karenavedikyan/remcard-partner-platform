"use client";

import { useEffect, useRef, useState } from "react";
import { IcCopy, IcInfo, IcLock } from "@/components/doorCalculator/DoorWizardIcons";
import { DEFAULT_COPY_ERROR_MESSAGE } from "@/components/ui/useCopyToClipboard";
import { CopyButton } from "@/components/ui/CopyButton";
import { doorSellerRequestOfferHref } from "@/lib/doorCalculator/door-seller-request-offer";
import type { DoorPurchaseLine } from "@/lib/doorCalculator/door-purchase";
import type { DoorSellerRequestOfferInput } from "@/lib/doorCalculator/door-seller-request-offer";
import {
  DEFAULT_DOOR_SELLER_REQUEST_PRIVACY,
  hideMeFromSellerRequestPrivacy,
  readDoorSellerRequestPrivacy,
} from "@/lib/doorCalculator/door-seller-request-privacy";
import { organizationDoorPurchaseLinesFromCalc } from "@/lib/organization-door-purchases/lines";
import { doorPurchasePublicUrl } from "@/lib/organization-door-purchases/public-url";
import { postOrganizationDoorPurchase } from "@/lib/organization-door-purchases/api";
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
  quoteTitle: string;
  positionCount: number;
  purchaseLines: DoorPurchaseLine[];
  offerInput: Omit<
    DoorSellerRequestOfferInput,
    "seller" | "hideMe" | "purchaseLines" | "quoteId" | "showCustomerInDoc" | "showPartnerInDoc"
  >;
  onClose: () => void;
  onCopyLinkSuccess?: () => void;
};

export function DoorPurchaseSellerDialog({
  open,
  quoteId,
  quoteReady,
  quoteTitle,
  positionCount,
  purchaseLines,
  offerInput,
  onClose,
  onCopyLinkSuccess,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [seller, setSeller] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setError(null);
      setLinkUrl("");
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  const linesForApi = organizationDoorPurchaseLinesFromCalc(purchaseLines);

  const privacyForQuote = () => {
    if (!quoteId) return DEFAULT_DOOR_SELLER_REQUEST_PRIVACY;
    return readDoorSellerRequestPrivacy(quoteId) ?? DEFAULT_DOOR_SELLER_REQUEST_PRIVACY;
  };

  const onOpenDraft = async () => {
    if (!quoteId) {
      setError("Дождитесь сохранения расчёта и повторите.");
      return;
    }
    const draftTab = openBlankDocumentTab();
    if (!draftTab) {
      setError(DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE);
      return;
    }
    const privacy = privacyForQuote();
    const hideMe = hideMeFromSellerRequestPrivacy(privacy);
    setBusy(true);
    setError(null);
    try {
      const res = await postOrganizationDoorPurchase({
        quoteId,
        seller: seller.trim(),
        lines: linesForApi,
        hideMe,
        send: false,
      });
      const token = res.item.token;
      if (!token) {
        closeDocumentTab(draftTab);
        setError("Сервер не вернул ссылку на заявку.");
        return;
      }
      const link = doorPurchasePublicUrl(token);
      const href = doorSellerRequestOfferHref({
        ...offerInput,
        seller,
        quoteId,
        showCustomerInDoc: privacy.showCustomer,
        showPartnerInDoc: privacy.showPartner,
        hideMe,
        purchaseLines,
        link,
      });
      assignDocumentTabUrl(draftTab, href);
    } catch (caught) {
      closeDocumentTab(draftTab);
      setError(caught instanceof RemcardApiError ? caught.message : "Не удалось сохранить черновик.");
    } finally {
      setBusy(false);
    }
  };

  const ensureSent = async (): Promise<string | null> => {
    if (!quoteId) {
      setError("Дождитесь сохранения расчёта и повторите.");
      return null;
    }
    const privacy = privacyForQuote();
    const hideMe = hideMeFromSellerRequestPrivacy(privacy);
    setBusy(true);
    setError(null);
    try {
      const res = await postOrganizationDoorPurchase({
        quoteId,
        seller: seller.trim(),
        lines: linesForApi,
        hideMe,
        send: true,
      });
      const token = res.item.token;
      if (!token) {
        setError("Сервер не вернул ссылку на заявку.");
        return null;
      }
      const url = doorPurchasePublicUrl(token);
      setLinkUrl(url);
      return url;
    } catch (caught) {
      setError(caught instanceof RemcardApiError ? caught.message : "Не удалось отправить заявку.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="dw-quote-dialog dw-seller-dialog"
      data-testid="door-purchase-seller-dialog"
      onClose={onClose}
    >
      <form method="dialog" className="stack ch-dialog" onSubmit={(e) => e.preventDefault()}>
        <h2 className="dw-seller-dialog__title">Заявка продавцу</h2>
        <p className="ch-dsum" data-testid="door-purchase-seller-meta">
          {quoteTitle} · позиций: {positionCount}
        </p>
        <label className="f or-f">
          <span>Продавец</span>
          <input
            data-testid="door-purchase-seller"
            value={seller}
            placeholder="Магазин или компания"
            onChange={(e) => setSeller(e.target.value)}
            disabled={busy}
          />
        </label>
        <p className="dw-seller-dialog__lock" data-testid="door-purchase-seller-lock">
          <IcLock className="i" aria-hidden />
          <span>Продавец увидит позиции и количество. Цены и прибыль остаются у вас.</span>
        </p>
        {error ? (
          <p className="ch-err" role="alert" data-testid="door-purchase-seller-error">
            {error}
          </p>
        ) : null}
        {!quoteReady ? (
          <p className="ch-hint">
            <IcInfo className="i" aria-hidden />
            <span>Сохраняем расчёт…</span>
          </p>
        ) : null}
        <div className="ch-dfoot door-purchase-seller-actions">
          <button
            type="button"
            className="btn btn--ghost"
            data-testid="door-purchase-open-draft"
            disabled={busy || !quoteReady}
            onClick={() => {
              void onOpenDraft();
            }}
          >
            Открыть заявку
          </button>
          <CopyButton
            label="Скопировать ссылку"
            copiedLabel="Скопировано"
            variant="primary"
            className="btn btn--primary"
            value={linkUrl}
            resolveValue={async () => {
              const url = await ensureSent();
              if (!url) throw new Error("Не удалось создать ссылку на заявку");
              return url;
            }}
            idleIcon={<IcCopy className="i" aria-hidden />}
            hideStatus
            onCopied={() => onCopyLinkSuccess?.()}
            onCopyFailed={() => {
              setError(DEFAULT_COPY_ERROR_MESSAGE);
            }}
            disabled={busy || !quoteReady || !quoteId}
            data-testid="door-purchase-copy-link"
          />
        </div>
      </form>
    </dialog>
  );
}