"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  downloadSettlementActXlsx,
  fetchSettlementAct,
} from "@/lib/specialist-settlements/settlement-act-api";
import { downloadSettlementActPdf } from "@/lib/specialist-settlements/settlement-act-pdf";
import { settlementActFileBaseName } from "@/lib/specialist-settlements/settlement-act-format";
import {
  settlementActMissingOurName,
  type SettlementActPayload,
} from "@/lib/specialist-settlements/settlement-act-types";
import { SettlementActSheet } from "@/components/specialist-wallet/SettlementActSheet";
import overlayStyles from "@/components/specialist-wallet/settlement-act-doc-overlay.module.css";
import hubStyles from "@/components/settlements/settlements.module.css";

const MISSING_REQ_WARN =
  "Ваши реквизиты не внесены, поэтому в акте их нет. Внесите их в разделе «Реквизиты» кошелька, и они появятся в акте.";

export type SettlementActDocOverlayProps = {
  counterpartyId: string;
  counterpartyName: string;
  from: string;
  to: string;
  onClose: () => void;
};

export function SettlementActDocOverlay({
  counterpartyId,
  counterpartyName,
  from,
  to,
  onClose,
}: SettlementActDocOverlayProps) {
  const titleId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [data, setData] = useState<SettlementActPayload | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [excelLoading, setExcelLoading] = useState(false);
  const [shellDark, setShellDark] = useState(false);

  const title = `Акт сверки: ${counterpartyName}`;

  useEffect(() => {
    const read = () => {
      setShellDark(document.documentElement.getAttribute("data-theme") === "dark");
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previousOverflow;
      openerRef.current?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    void fetchSettlementAct({ counterpartyId, from, to })
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((caught) => {
        if (cancelled) return;
        setLoadError(
          caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить акт",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [counterpartyId, from, to]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      event.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  const onPdf = useCallback(async () => {
    if (!data) return;
    setPdfLoading(true);
    try {
      await downloadSettlementActPdf(
        hostRef.current,
        settlementActFileBaseName(data.partnerName, data.from, data.to),
      );
    } finally {
      setPdfLoading(false);
    }
  }, [data]);

  const onExcel = useCallback(async () => {
    setExcelLoading(true);
    try {
      await downloadSettlementActXlsx({ counterpartyId, from, to });
    } catch (caught) {
      setLoadError(
        caught instanceof RemcardApiError ? caught.message : "Не удалось скачать Excel",
      );
    } finally {
      setExcelLoading(false);
    }
  }, [counterpartyId, from, to]);

  const showWarn = data ? settlementActMissingOurName(data) : false;

  return (
    <div
      className={`${overlayStyles.root} ${shellDark ? overlayStyles.rootDark : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="settlement-act-doc-view"
    >
      <div className={overlayStyles.bar}>
        <p id={titleId} className={overlayStyles.title} data-testid="settlement-act-doc-title">
          {title}
        </p>
        <button
          type="button"
          className={`${overlayStyles.btn} ${overlayStyles.btnPdf}`}
          data-testid="settlement-act-doc-pdf"
          disabled={!data || pdfLoading || Boolean(loadError)}
          onClick={() => void onPdf()}
        >
          {pdfLoading ? "Готовим PDF…" : "Скачать PDF"}
        </button>
        <button
          type="button"
          className={`${overlayStyles.btn} ${overlayStyles.btnExcel}`}
          data-testid="settlement-act-doc-excel"
          disabled={excelLoading || Boolean(loadError)}
          onClick={() => void onExcel()}
        >
          {excelLoading ? "Готовим Excel…" : "Скачать Excel"}
        </button>
        <button
          type="button"
          className={`${overlayStyles.btn} ${overlayStyles.btnIcon}`}
          aria-label="Закрыть документ"
          data-testid="settlement-act-doc-close"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {loadError ? (
        <p className={overlayStyles.loadError} role="alert">
          {loadError}
        </p>
      ) : null}

      <div
        ref={hostRef}
        className={`${overlayStyles.main} ${shellDark ? overlayStyles.mainDark : ""}`}
        data-testid="settlement-act-doc-main"
      >
        {loading ? <p className={hubStyles.loading}>Загружаем акт…</p> : null}
        {!loading && data ? (
          <>
            {showWarn ? (
              <p className={overlayStyles.warn} data-pdf-skip data-testid="settlement-act-warn">
                {MISSING_REQ_WARN}
              </p>
            ) : null}
            <SettlementActSheet data={data} />
          </>
        ) : null}
      </div>
    </div>
  );
}