"use client";

import { useEffect, useState } from "react";
import type { PartnerCertProgramState } from "@/lib/partner-certificate-program";
import {
  certificatePolicyDaysWord,
  certificatePolicyPurchasesWord,
} from "@/lib/certificate-policy/format";
import {
  partnerSearchInlinePercentHeadline,
  readPartnerCertificateProgramForSearchCard,
  resetPartnerSearchInlineTermsCache,
  getPartnerSearchInlineTermsViewerEpoch,
} from "@/components/partners/partnerSearchResultInlineTerms";
import type { PartnerSearchInlineTermsVariant } from "@/components/partners/PartnerSearchResultInlineTerms";
import styles from "./PartnerSearchResultCard.module.css";

type Props = {
  partnerUserId: string;
  variant: PartnerSearchInlineTermsVariant;
  showDiscountCell: boolean;
  showCertificateCell: boolean;
  agentOnRequestOnly: boolean;
  onPublicSummaryStateChange?: (partnerUserId: string, state: PartnerCertProgramState) => void;
};

export function PartnerSearchResultCardFacts({
  partnerUserId,
  variant,
  showDiscountCell,
  showCertificateCell,
  agentOnRequestOnly,
  onPublicSummaryStateChange,
}: Props) {
  const [state, setState] = useState<PartnerCertProgramState>(
    agentOnRequestOnly ? { status: "empty" } : { status: "loading" },
  );
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (agentOnRequestOnly) return;
    let cancelled = false;
    const partnerAtRequest = partnerUserId;
    const epochAtRequest = getPartnerSearchInlineTermsViewerEpoch();
    setState({ status: "loading" });
    void readPartnerCertificateProgramForSearchCard(partnerAtRequest, {
      force: reloadKey > 0,
      viewerEpoch: epochAtRequest,
    }).then((next) => {
      if (cancelled || partnerAtRequest !== partnerUserId) return;
      setState(next);
      onPublicSummaryStateChange?.(partnerAtRequest, next);
    });
    return () => {
      cancelled = true;
    };
  }, [partnerUserId, reloadKey, agentOnRequestOnly, onPublicSummaryStateChange]);

  if (agentOnRequestOnly) {
    return (
      <dl className={`${styles.pcFacts} ${styles.pcF1}`} data-testid="agent-partner-search-result-terms">
        <div>
          <dt>Условия</dt>
          <dd className={styles.pcFactsText}>По запросу</dd>
        </div>
      </dl>
    );
  }

  if (!showDiscountCell && !showCertificateCell) return null;

  const hideDiscountForNonAgentViewer =
    variant === "public-certificate" &&
    (state.status === "error" ||
      state.status === "empty" ||
      (state.status === "loaded" &&
        !partnerSearchInlinePercentHeadline(state.items)));

  const retry = () => {
    resetPartnerSearchInlineTermsCache(partnerUserId);
    setReloadKey((key) => key + 1);
  };

  const headline =
    state.status === "loaded" ? partnerSearchInlinePercentHeadline(state.items) : null;
  const policy = state.status === "loaded" ? state.policy : null;
  const ops = policy?.purchaseLimit;

  const cells: { key: string; label: string; value: string; sub?: string; textValue?: boolean }[] =
    [];

  if (showDiscountCell && !hideDiscountForNonAgentViewer) {
    if (state.status === "loading") {
      cells.push({ key: "discount", label: "Скидка + бонус", value: "…", textValue: true });
    } else if (state.status === "error") {
      if (variant === "agent-financial") {
        cells.push({
          key: "discount",
          label: "Скидка + бонус",
          value: "Нет данных",
          textValue: true,
        });
      }
    } else {
      cells.push({
        key: "discount",
        label: "Скидка + бонус",
        value: headline || "По запросу",
        textValue: !headline,
      });
    }
  }

  if (showCertificateCell) {
    if (state.status === "loading") {
      cells.push({ key: "cert", label: "Сертификат", value: "…", textValue: true });
    } else if (state.status === "error") {
      cells.push({ key: "cert", label: "Сертификат", value: "—", textValue: true });
    } else if (policy) {
      const sub =
        ops === 1
          ? "1 покупка"
          : ops != null
            ? `${ops} ${certificatePolicyPurchasesWord(ops)}`
            : undefined;
      cells.push({
        key: "cert",
        label: "Сертификат",
        value: `${policy.validityDays} ${certificatePolicyDaysWord(policy.validityDays)}`,
        sub,
      });
    } else if (variant === "public-certificate") {
      cells.push({ key: "cert", label: "Сертификат", value: "—", textValue: true });
    }
  }

  if (!cells.length) return null;

  const countClass =
    cells.length === 1 ? styles.pcF1 : cells.length === 2 ? styles.pcF2 : styles.pcF3;

  return (
    <>
      {state.status === "error" ? (
        <p className={styles.pcFactsError} role="alert">
          <span data-testid="agent-partner-search-result-terms-error">{state.message}</span>{" "}
          <button
            type="button"
            className={styles.pcFactsRetry}
            onClick={retry}
            data-testid="agent-partner-search-result-terms-retry"
          >
            Повторить
          </button>
        </p>
      ) : null}
      <dl
        className={`${styles.pcFacts} ${countClass}`}
        data-testid="agent-partner-search-result-terms"
      >
        {cells.map((cell) => (
          <div key={cell.key}>
            <dt>{cell.label}</dt>
            <dd className={cell.textValue ? styles.pcFactsText : undefined}>
              {cell.value}
              {cell.sub ? <small>{cell.sub}</small> : null}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}