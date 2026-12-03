"use client";

import { useMemo, useState } from "react";
import { displayCategoryLabel } from "@/lib/category-display";
import { RemcardApiError, remcardFetchBlob } from "@/lib/api-client";
import {
  clientVisibleDiscountSummary,
  getCertificateCodeForApi,
  isTestCertificateUrl,
  resolveCertificatePageUrl,
} from "@/lib/certificate-url";
import type { StoreCertificate } from "@/lib/certificate-types";
import { buildIssuedCertificatePreview } from "@/lib/certificate-issued-preview";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { useCopyToClipboard } from "@/components/ui/useCopyToClipboard";
import { PartnerClientCertificateCard } from "./PartnerClientCertificateCard";
import { CertificateResultIssuedRecipientPolicies } from "./CertificateResultIssuedRecipientPolicies";
import styles from "./recommendations.module.css";

type CertificateResultViewProps = {
  certificate: StoreCertificate;
  displayCode?: string | null;
  showCreateSuccessBanner?: boolean;
  presentation?: "default" | "specialist";
  privateAlias?: string | null;
};

function collectOfferLines(certificate: StoreCertificate) {
  return (certificate.partners ?? []).flatMap((partner) =>
    partner.categories.map((cat) => ({
      key: `${partner.storeUserId}-${cat.category}`,
      partnerName: partner.storeName,
      categoryLabel: displayCategoryLabel(cat.category, cat.categoryLabel),
      discountPercent: cat.discountPercent,
    })),
  );
}

export function CertificateResultView({
  certificate,
  displayCode,
  showCreateSuccessBanner = false,
  presentation: _presentation = "default",
  privateAlias = null,
}: CertificateResultViewProps) {
  const shownCode = displayCode?.trim() || certificate.promoCode;
  const { status: shareFallbackStatus, copy: copyForShareFallback } = useCopyToClipboard();
  const [pdfError, setPdfError] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);

  const pageUrl = useMemo(() => resolveCertificatePageUrl(certificate), [certificate]);
  const testOnlyLink = isTestCertificateUrl(pageUrl);
  const offerLines = useMemo(() => collectOfferLines(certificate), [certificate]);

  const issuedPreview = useMemo(
    () => buildIssuedCertificatePreview(certificate, shownCode, pageUrl),
    [certificate, shownCode, pageUrl],
  );

  async function shareLink() {
    if (!pageUrl || !navigator.share) {
      await copyForShareFallback(pageUrl);
      return;
    }
    try {
      await navigator.share({
        title: "Ваша рекомендация RemCard",
        text: "Скидка по рекомендации RemCard",
        url: pageUrl,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      await copyForShareFallback(pageUrl);
    }
  }

  async function downloadPdf() {
    setPdfError("");
    setPdfLoading(true);
    try {
      const code = getCertificateCodeForApi(certificate);
      if (!code) throw new Error("Не удалось определить код документа");
      const { blob, filename } = await remcardFetchBlob(
        `/api/certificate/${encodeURIComponent(code)}/pdf`,
      );
      if (blob.type && !blob.type.includes("pdf")) {
        throw new Error("Ответ сервера не является PDF");
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download =
        filename ?? `remcard-${certificate.promoCode || certificate.qrCode || "certificate"}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setPdfError(caught instanceof RemcardApiError ? caught.message : "Не удалось скачать PDF");
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <section className={styles.specialistCertWrap} data-testid="recommendation-create-success">
      <div data-testid="specialist-certificate-preview">
        {showCreateSuccessBanner ? (
          <div className={styles.successBanner}>Готово — документ создан</div>
        ) : null}

        {issuedPreview.kind === "policy-dark" ? (
          <PartnerClientCertificateCard
            model={issuedPreview.model}
            policyRows={issuedPreview.rows}
          />
        ) : (
          <>
            <PartnerClientCertificateCard model={issuedPreview.model} />
            <CertificateResultIssuedRecipientPolicies certificate={certificate} />
          </>
        )}

        {privateAlias?.trim() ? (
          <div className={styles.specialistCertManagement}>
            <span className={styles.specialistCertManagementLabel}>Название для себя</span>
            <strong>{privateAlias.trim()}</strong>
          </div>
        ) : null}

        {pageUrl ? (
          <a
            className={styles.specialistCertPublicLink}
            href={pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="certificate-public-view"
          >
            Посмотреть как клиент
          </a>
        ) : null}

        <details className={styles.specialistCertDetails}>
          <summary>Условия и информация о создании</summary>
          {offerLines.length > 0 ? (
            <ul>
              {offerLines.map((line) => (
                <li key={line.key}>
                  {line.partnerName} · {line.categoryLabel}: скидка {line.discountPercent}%
                </li>
              ))}
            </ul>
          ) : (
            <p>Скидка для клиента: {clientVisibleDiscountSummary(certificate)}</p>
          )}
        </details>

        {testOnlyLink ? (
          <p className={styles.notice}>
            Клиентская ссылка относится к тестовому контуру и не предназначена для отправки
            реальным клиентам.
          </p>
        ) : null}
      </div>

      <div className={styles.specialistCertActionRow}>
        <CopyButton
          label="Скопировать код"
          copiedLabel="Код скопирован"
          value={shownCode}
          errorMessage="Не удалось скопировать код"
        />
        <CopyButton
          label="Скопировать ссылку"
          copiedLabel="Ссылка скопирована"
          value={pageUrl}
          disabled={!pageUrl}
          errorMessage="Не удалось скопировать ссылку"
        />
        <Button variant="secondary" onClick={() => void shareLink()} disabled={!pageUrl}>
          Поделиться
        </Button>
        <Button variant="secondary" disabled={pdfLoading} onClick={() => void downloadPdf()}>
          {pdfLoading ? "Загрузка PDF…" : "Скачать PDF"}
        </Button>
      </div>

      {shareFallbackStatus === "copied" ? <p className={styles.copyOk}>Ссылка скопирована</p> : null}
      {shareFallbackStatus === "error" ? (
        <p className={styles.errorText} role="alert">
          Не удалось скопировать ссылку
        </p>
      ) : null}
      {pdfError ? (
        <p className={styles.errorText} role="alert">
          {pdfError}
        </p>
      ) : null}
    </section>
  );
}