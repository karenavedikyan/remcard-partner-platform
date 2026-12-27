"use client";

import { useEffect, useRef, useState } from "react";
import { IcCopy, IcInfo } from "@/components/doorCalculator/DoorWizardIcons";
import { CopyButton } from "@/components/ui/CopyButton";
import { doorSellerRequestOfferHref } from "@/lib/doorCalculator/door-seller-request-offer";
import type { DoorPurchaseLine } from "@/lib/doorCalculator/door-purchase";
import type { DoorSellerRequestOfferInput } from "@/lib/doorCalculator/door-seller-request-offer";
import { organizationDoorPurchaseLinesFromCalc } from "@/lib/organization-door-purchases/lines";
import { doorPurchasePublicUrl } from "@/lib/organization-door-purchases/public-url";
import { postOrganizationDoorPurchase } from "@/lib/organization-door-purchases/api";
import { RemcardApiError } from "@/lib/api-client";

type Props = {
  open: boolean;
  quoteId: string | null;
  quoteReady: boolean;
  purchaseLines: DoorPurchaseLine[];
  offerInput: Omit<DoorSellerRequestOfferInput, "seller" | "hideMe" | "purchaseLines">;
  onClose: () => void;
};

export function DoorPurchaseSellerDialog({
  open,
  quoteId,
  quoteReady,
  purchaseLines,
  offerInput,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [seller, setSeller] = useState("");
  const [hideMe, setHideMe] = useState(false);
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

  const openDraft = () => {
    const href = doorSellerRequestOfferHref({
      ...offerInput,
      seller,
      hideMe,
      purchaseLines,
    });
    window.open(href, "_blank", "noopener,noreferrer");
  };

  const ensureSent = async (): Promise<string | null> => {
    if (!quoteId) {
      setError("Дождитесь сохранения расчёта и повторите.");
      return null;
    }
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

  const saveDraftOnServer = async () => {
    if (!quoteId) return;
    setBusy(true);
    setError(null);
    try {
      await postOrganizationDoorPurchase({
        quoteId,
        seller: seller.trim(),
        lines: linesForApi,
        hideMe,
        send: false,
      });
    } catch (caught) {
      setError(caught instanceof RemcardApiError ? caught.message : "Не удалось сохранить черновик.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="dw-quote-dialog"
      data-testid="door-purchase-seller-dialog"
      onClose={onClose}
    >
      <form method="dialog" className="stack ch-dialog" onSubmit={(e) => e.preventDefault()}>
        <p className="ch-dsum">
          <strong>Заявка продавцу</strong>
        </p>
        <label className="f or-f">
          <span>Продавец</span>
          <input
            data-testid="door-purchase-seller"
            value={seller}
            placeholder="Название или контакт"
            onChange={(e) => setSeller(e.target.value)}
            disabled={busy}
          />
        </label>
        <label className="chk">
          <input
            type="checkbox"
            checked={hideMe}
            onChange={(e) => setHideMe(e.target.checked)}
            disabled={busy}
            data-testid="door-purchase-hide-me"
          />
          <span>Скрыть клиента и свои данные в заявке для продавца</span>
        </label>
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
              void saveDraftOnServer().then(() => openDraft());
            }}
          >
            Открыть заявку
          </button>
          <CopyButton
            label="Скопировать ссылку"
            copiedLabel="Скопировано"
            variant="primary"
            value={linkUrl}
            resolveValue={async () => {
              const url = await ensureSent();
              if (!url) throw new Error("Не удалось создать ссылку на заявку");
              return url;
            }}
            disabled={busy || !quoteReady || !quoteId}
            data-testid="door-purchase-copy-link"
          />
          <button
            type="button"
            className="btn btn--primary"
            data-testid="door-purchase-send-link"
            disabled={busy || !quoteReady || !quoteId}
            onClick={() => void ensureSent()}
          >
            <IcCopy className="i" aria-hidden />
            <span>{linkUrl ? "Обновить ссылку" : "Отправить"}</span>
          </button>
        </div>
        <p className="ch-hint">
          <IcCopy className="i" aria-hidden />
          <span>Продавец откроет заявку по ссылке и ответит без регистрации.</span>
        </p>
        {linkUrl ? (
          <label className="f or-f">
            <span>Ссылка</span>
            <input readOnly value={linkUrl} data-testid="door-purchase-public-url" />
          </label>
        ) : null}
      </form>
    </dialog>
  );
}