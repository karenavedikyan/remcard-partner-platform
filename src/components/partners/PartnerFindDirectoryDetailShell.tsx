"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PartnerCooperationDirections } from "@/components/partners/PartnerCooperationDirections";
import {
  PARTNERSHIP_STATUS_LABELS,
  partnershipStatusTone,
} from "@/lib/partnership-labels";
import { CertificatePolicyPublicDetails } from "@/components/certificate-policy/CertificatePolicyPublicDetails";
import { certificatePolicyPublicSummaryFromProgram } from "@/lib/certificate-policy/public-summary";
import type { PartnerCertProgramState } from "@/lib/partner-certificate-program";
import type { PartnerPublicProfile, PartnerSearchResult } from "@/lib/types";
import {
  PartnerProfilePhotoViewer,
  type PartnerProfilePhotoItem,
} from "@/components/partners/PartnerProfilePhotoViewer";
import {
  formatPartnerRatingDisplay,
  formatPartnerRegisteredMonthYear,
  formatReviewMonthYear,
  legalFormLabel,
  mergeAreasWithCity,
  partnerIsStoreKind,
  partnerPlural,
  searchResultHasVerifiedBadge,
  searchResultIsPureAgent,
  searchResultLogoUrl,
  searchResultShortBio,
} from "@/lib/partner-search-presentation";
import {
  certificatePolicyDaysWord,
  certificatePolicyPurchasesWord,
} from "@/lib/certificate-policy/format";
import {
  findDirectoryDetailInviteLabel,
  searchResultInviteFoot,
  type PartnerSearchResultCardProps,
  searchResultMonogram,
  searchResultCoverTone,
  searchResultTypeLabel,
} from "@/components/partners/PartnerSearchResultCard";
import {
  formatPartnerSearchInlineTermLine,
  getPartnerSearchInlineTermsViewerEpoch,
  partnerSearchInlinePercentHeadline,
  readPartnerCertificateProgramForSearchCard,
  resetPartnerSearchInlineTermsCache,
} from "@/components/partners/partnerSearchResultInlineTerms";
import styles from "./PartnerFindDirectoryDetailShell.module.css";

/** Public disclaimer for published certificate-program summary (live API data — not demo-labeled). */
export const PARTNER_FIND_DIRECTORY_DETAIL_PUBLISHED_TERMS_DISCLAIMER =
  "Это общий процент на скидку клиенту и бонус агенту, не гарантированный доход. Итоговые условия партнёр предложит после приглашения.";

export type PartnerFindDirectoryProfileLoadState = "idle" | "loading" | "loaded" | "error";

export type PartnerFindDirectoryDetailShellProps = {
  partner: PartnerSearchResult;
  onBack: () => void;
  onInvite: () => void;
  inviteDisabled?: boolean;
  inviteBusy?: boolean;
  showAgentTerms?: boolean;
  showPublicCertificatePolicy?: boolean;
  agentTermsSnapshot?: PartnerCertProgramState;
  directionContext?: PartnerSearchResultCardProps["directionContext"];
  profile?: PartnerPublicProfile | null;
  profileLoadState?: PartnerFindDirectoryProfileLoadState;
  profileErrorMessage?: string | null;
  onProfileRetry?: () => void;
};

export function findDirectoryDetailDisplayTitle(partner: PartnerSearchResult): string {
  return partner.organizationName?.trim() || partner.displayName?.trim() || "Партнёр";
}

function agentTermsCategoryCount(state: PartnerCertProgramState): number | null {
  if (state.status === "loaded") return state.items.length;
  if (state.status === "empty") return 0;
  return null;
}

export function FindDirectoryDetailPublicCertificatePolicy({
  partnerUserId,
  snapshot,
}: {
  partnerUserId: string;
  snapshot?: PartnerCertProgramState;
}) {
  const [state, setState] = useState<PartnerCertProgramState>(snapshot ?? { status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (snapshot) {
      setState(snapshot);
      return;
    }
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
    });
    return () => {
      cancelled = true;
    };
  }, [partnerUserId, reloadKey, snapshot]);

  const retry = () => {
    if (snapshot) return;
    resetPartnerSearchInlineTermsCache(partnerUserId);
    setReloadKey((key) => key + 1);
  };

  return (
    <section
      className={styles.generalTermsFold}
      data-testid="partner-find-directory-public-certificate-policy"
    >
      <h3 className={styles.profileDirectionsTitle}>Условия приёма сертификата</h3>
      {state.status === "loading" ? (
        <p className={styles.muted} data-testid="partner-find-directory-public-certificate-policy-loading">
          Загрузка…
        </p>
      ) : null}
      {state.status === "error" ? (
        <p className={styles.generalTermsError} role="alert">
          <span data-testid="partner-find-directory-public-certificate-policy-error">{state.message}</span>{" "}
          {!snapshot ? (
            <button type="button" className={styles.generalTermsRetry} onClick={retry}>
              Повторить
            </button>
          ) : null}
        </p>
      ) : null}
      {state.status === "empty" ? (
        <p className={styles.muted} data-testid="partner-find-directory-public-certificate-policy-empty">
          Партнёр ещё не опубликовал условия приёма сертификата.
        </p>
      ) : null}
      {state.status === "loaded" ? (
        state.policy ? (
          <CertificatePolicyPublicDetails
            policy={{
              ...certificatePolicyPublicSummaryFromProgram(state.policy),
              items: state.items,
            }}
            items={state.items}
            truncated={state.truncated}
            testId="partner-find-directory-public-certificate-policy-details"
          />
        ) : (
          <p className={styles.muted} data-testid="partner-find-directory-public-certificate-policy-no-policy">
            Срок и лимит покупок не опубликованы.
          </p>
        )
      ) : null}
    </section>
  );
}

export function FindDirectoryDetailAgentTermsAccordion({
  partnerUserId,
  snapshot,
  title = "Общие условия для агентов",
}: {
  partnerUserId: string;
  snapshot?: PartnerCertProgramState;
  title?: string;
}) {
  const panelId = useId();
  const [state, setState] = useState<PartnerCertProgramState>(
    snapshot ?? { status: "loading" },
  );
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (snapshot) {
      setState(snapshot);
      return;
    }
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
    });
    return () => {
      cancelled = true;
    };
  }, [partnerUserId, reloadKey, snapshot]);

  const retry = () => {
    if (snapshot) return;
    resetPartnerSearchInlineTermsCache(partnerUserId);
    setReloadKey((key) => key + 1);
  };

  const count = agentTermsCategoryCount(state);

  return (
    <details
      className={styles.generalTermsFold}
      data-testid="partner-find-directory-detail-general-terms"
    >
      <summary className={styles.generalTermsSummary}>
        {title}
        {count !== null ? (
          <span className={styles.generalTermsBadge} data-testid="partner-find-directory-detail-general-terms-count">
            {count}
          </span>
        ) : null}
      </summary>
      <div className={styles.generalTermsBody} id={panelId}>
        {state.status === "loading" ? (
          <p className={styles.muted} data-testid="partner-find-directory-detail-general-terms-loading">
            Загрузка…
          </p>
        ) : null}
        {state.status === "error" ? (
          <p className={styles.generalTermsError} role="alert">
            <span data-testid="partner-find-directory-detail-general-terms-error">{state.message}</span>{" "}
            {!snapshot ? (
              <button type="button" className={styles.generalTermsRetry} onClick={retry}>
                Повторить
              </button>
            ) : null}
          </p>
        ) : null}
        {state.status === "empty" ? (
          <p className={styles.generalTermsSmall} data-testid="partner-find-directory-detail-general-terms-empty">
            Общие условия пока не опубликованы. Можно запросить персональное предложение.
          </p>
        ) : null}
        {state.status === "loaded" ? (
          <>
            {state.policy ? (
              <CertificatePolicyPublicDetails
                policy={{
                  ...certificatePolicyPublicSummaryFromProgram(state.policy),
                  items: state.items,
                }}
                items={state.items}
                truncated={state.truncated}
                testId="partner-find-directory-general-policy"
              />
            ) : null}
            {state.items.map((item) => {
              const line = formatPartnerSearchInlineTermLine(item);
              return (
                <div className={styles.termSummary} key={item.category}>
                  <strong>{line.label}</strong>
                  <span>
                    Общий процент:{" "}
                    {line.percentText ? (
                      <b data-testid="partner-find-directory-detail-general-terms-percent">{line.percentText}</b>
                    ) : line.percentUnavailable ? (
                      <span className={styles.muted}>Нет данных</span>
                    ) : null}
                  </span>
                </div>
              );
            })}
            {state.truncated ? (
              <p className={styles.muted}>
                Показаны первые категории; полный список у партнёра в кабинете.
              </p>
            ) : null}
          </>
        ) : null}
        <p
          className={styles.generalTermsDisclaimer}
          data-testid="partner-find-directory-detail-general-terms-disclaimer"
        >
          {PARTNER_FIND_DIRECTORY_DETAIL_PUBLISHED_TERMS_DISCLAIMER}
        </p>
      </div>
    </details>
  );
}

function ProfileDealCard({
  partner,
  showAgentTerms,
  showPublicCertificatePolicy,
  agentTermsSnapshot,
  inviteLabel,
  inviteDisabled,
  inviteButtonDisabled,
  inviteBusy,
  onInvite,
  directionContext,
  onProgramStateChange,
}: {
  partner: PartnerSearchResult;
  showAgentTerms: boolean;
  showPublicCertificatePolicy: boolean;
  agentTermsSnapshot?: PartnerCertProgramState;
  inviteLabel: string;
  inviteDisabled: boolean;
  inviteButtonDisabled: boolean;
  inviteBusy: boolean;
  onInvite: () => void;
  directionContext?: PartnerSearchResultCardProps["directionContext"];
  onProgramStateChange?: (state: PartnerCertProgramState) => void;
}) {
  const pureAgent = searchResultIsPureAgent(partner);
  const [state, setState] = useState<PartnerCertProgramState>(
    agentTermsSnapshot ?? { status: "loading" },
  );
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (agentTermsSnapshot) {
      setState(agentTermsSnapshot);
      return;
    }
    const showProgramSummary = showAgentTerms || showPublicCertificatePolicy;
    if (pureAgent || !showProgramSummary) {
      setState({ status: "empty" });
      return;
    }
    let cancelled = false;
    const epochAtRequest = getPartnerSearchInlineTermsViewerEpoch();
    setState({ status: "loading" });
    void readPartnerCertificateProgramForSearchCard(partner.id, {
      force: reloadKey > 0,
      viewerEpoch: epochAtRequest,
    }).then((next) => {
      if (cancelled) return;
      setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [
    partner.id,
    reloadKey,
    agentTermsSnapshot,
    pureAgent,
    showAgentTerms,
    showPublicCertificatePolicy,
  ]);

  useEffect(() => {
    onProgramStateChange?.(state);
  }, [state, onProgramStateChange]);

  const retry = () => {
    resetPartnerSearchInlineTermsCache(partner.id);
    setReloadKey((key) => key + 1);
  };

  const showProgramSummary = showAgentTerms || showPublicCertificatePolicy;
  const headline = state.status === "loaded" ? partnerSearchInlinePercentHeadline(state.items) : null;
  const showPercent = showProgramSummary && Boolean(headline);
  const dealTitle =
    showProgramSummary && headline ? "Условия для рекомендателя" : "Сотрудничество";

  return (
    <div className={styles.deal} data-testid="partner-find-directory-detail-deal">
      <h4>{dealTitle}</h4>
      {pureAgent ? (
        <p className={styles.muted}>
          Агент рекомендует партнёров своим клиентам и не принимает сертификаты. Условия согласуются по
          запросу.
        </p>
      ) : (
        <>
          {showProgramSummary ? (
            <div className={styles.dealPool}>
              <b data-testid="partner-find-directory-detail-pool-percent">
                {headline || "По запросу"}
              </b>
              <span>
                {headline
                  ? "Скидка клиенту + бонус рекомендателю"
                  : "Общие условия пока не опубликованы. Можно запросить персональное предложение."}
              </span>
            </div>
          ) : null}
          {state.status === "loading" ? (
            <p className={styles.muted} data-testid="partner-find-directory-detail-deal-loading">
              Загрузка…
            </p>
          ) : null}
          {state.status === "error" ? (
            <p className={styles.generalTermsError} role="alert">
              <span data-testid="partner-find-directory-detail-general-terms-error">
                {state.message}
              </span>{" "}
              <button type="button" className={styles.generalTermsRetry} onClick={retry}>
                Повторить
              </button>
            </p>
          ) : null}
          {state.status === "loaded" && showProgramSummary && state.items.length > 1 ? (
            <dl className={styles.dealRates}>
              {state.items.map((item) => {
                const line = formatPartnerSearchInlineTermLine(item);
                return (
                  <div key={item.category}>
                    <dt>{line.label}</dt>
                    <dd>{line.percentText ?? "—"}</dd>
                  </div>
                );
              })}
            </dl>
          ) : null}
          {state.status === "loaded" && state.policy && showProgramSummary ? (
            <dl className={`${styles.dealRates} ${styles.dealCert}`}>
              <div>
                <dt>Срок скидки по сертификату</dt>
                <dd>
                  {state.policy.validityDays} {certificatePolicyDaysWord(state.policy.validityDays)}
                </dd>
              </div>
              <div>
                <dt>Покупок по сертификату</dt>
                <dd>
                  {state.policy.purchaseLimit}{" "}
                  {certificatePolicyPurchasesWord(state.policy.purchaseLimit)}
                </dd>
              </div>
            </dl>
          ) : null}
          {showProgramSummary ? (
            <p
              className={styles.dealDisclaimer}
              data-testid="partner-find-directory-detail-general-terms-disclaimer"
            >
              {PARTNER_FIND_DIRECTORY_DETAIL_PUBLISHED_TERMS_DISCLAIMER}
            </p>
          ) : null}
        </>
      )}
      {directionContext ? (
        <PartnerCooperationDirections
          partner={partner}
          audience={directionContext.audience}
          viewerSide={directionContext.viewerSide}
          slotDetails={directionContext.slotDetails}
            disabled={inviteDisabled || inviteBusy}
            onStart={directionContext.onDirectionInvite}
            onOpen={directionContext.onOpenPartnership}
            testId="partner-find-directory-detail-cooperation"
          />
        ) : (
          <Button
            type="button"
            variant="primary"
            disabled={inviteButtonDisabled}
            onClick={onInvite}
            data-testid="partner-find-directory-detail-invite"
          aria-busy={inviteBusy || undefined}
        >
          {inviteLabel}
        </Button>
      )}
      <p className={styles.dealLock}>
        Телефон, мессенджеры и адрес откроются после согласования условий.
      </p>
    </div>
  );
}

export function PartnerFindDirectoryDetailShell({
  partner,
  onBack,
  onInvite,
  inviteDisabled = false,
  inviteBusy = false,
  showAgentTerms = false,
  showPublicCertificatePolicy = false,
  agentTermsSnapshot,
  directionContext,
  profile = null,
  profileLoadState = "idle",
  profileErrorMessage = null,
  onProfileRetry,
}: PartnerFindDirectoryDetailShellProps) {
  const title = findDirectoryDetailDisplayTitle(partner);
  const typeLabel = searchResultTypeLabel(partner);
  const city = partner.city?.trim() || "";
  const pureAgent = searchResultIsPureAgent(partner);
  const verified = searchResultHasVerifiedBadge(partner);
  const logoUrl = searchResultLogoUrl(partner);
  const coverTone = searchResultCoverTone(partner);
  const monogram = searchResultMonogram(title);
  const tagline = searchResultShortBio(profile?.partner ?? partner);
  const since = formatPartnerRegisteredMonthYear(
    profile?.partner?.registeredAt ?? partner.registeredAt,
  );
  const inviteFoot = searchResultInviteFoot(partner, { inviteDisabled, inviteBusy });
  const inviteLabel = findDirectoryDetailInviteLabel(partner, { inviteDisabled, inviteBusy });
  const status = partner.partnershipStatus?.trim() || "";
  const statusLabel = status ? (PARTNERSHIP_STATUS_LABELS[status] ?? status) : "";

  const reviewRating = profile?.reviews?.rating ?? partner.rating;
  const reviewCount = profile?.reviews?.count ?? partner.ratingCount ?? 0;

  const services = [
    ...new Set((partner.workingServiceLabels ?? []).map((label) => label.trim()).filter(Boolean)),
  ];
  const products = [
    ...new Set((partner.workingProductLabels ?? []).map((label) => label.trim()).filter(Boolean)),
  ];
  const stages = [
    ...new Set((partner.workingStageLabels ?? []).map((label) => label.trim()).filter(Boolean)),
  ];
  const areasLine = mergeAreasWithCity(profile?.areas ?? [], partner.city);
  const workingHours = profile?.workingHours?.trim() || "";
  const about = profile?.about?.trim() || "";

  const portfolioItems: PartnerProfilePhotoItem[] =
    profile?.portfolio?.items?.map((item) => ({
      imageUrl: item.imageUrl,
      title: item.title,
    })) ?? [];
  const portfolioCount = profile?.portfolio?.count ?? portfolioItems.length;
  const isStore = partnerIsStoreKind(partner);

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const photoFocusRef = useRef<HTMLButtonElement | null>(null);
  const [dealProgramState, setDealProgramState] = useState<PartnerCertProgramState | null>(
    agentTermsSnapshot ?? null,
  );

  useEffect(() => {
    if (agentTermsSnapshot) {
      setDealProgramState(agentTermsSnapshot);
    }
  }, [agentTermsSnapshot]);

  const handleDealProgramStateChange = useCallback((state: PartnerCertProgramState) => {
    setDealProgramState(state);
  }, []);

  const legalLabel = legalFormLabel(profile?.legal?.form);
  const legalInn = profile?.legal?.innProvided ? "ИНН указан" : null;

  const mosaicCount = Math.min(portfolioItems.length, 5);
  const mosaicClass =
    mosaicCount <= 1
      ? styles.ppN1
      : mosaicCount === 2
        ? styles.ppN2
        : mosaicCount === 3
          ? styles.ppN3
          : mosaicCount === 4
            ? styles.ppN4
            : styles.ppN5;

  const dealProgramHeadline =
    dealProgramState?.status === "loaded"
      ? partnerSearchInlinePercentHeadline(dealProgramState.items)
      : null;
  const showProgramSummaryForSticky = showAgentTerms || showPublicCertificatePolicy;
  const stickyPercent =
    showProgramSummaryForSticky && dealProgramHeadline ? dealProgramHeadline : null;

  return (
    <section
      className={styles.profile}
      data-testid="partner-find-directory-detail-shell"
      data-partner-id={partner.id}
    >
      <button
        type="button"
        className={styles.profileBack}
        onClick={onBack}
        data-testid="partner-find-directory-detail-back"
      >
        ← К списку партнёров
      </button>

      <header className={styles.profileHead}>
        {logoUrl ? (
          <span className={`${styles.profileLogo} ${styles.profileLogoPhoto}`}>
            <img src={logoUrl} alt="" />
          </span>
        ) : (
          <span
            className={styles.profileLogo}
            aria-hidden="true"
          >
            {monogram}
          </span>
        )}
        <div className={styles.profileHeadText}>
          <h3>{title}</h3>
          <p className={styles.profileSub}>
            {typeLabel || "Тип не указан"} · {city || "Город не указан"}
          </p>
          {tagline ? <p className={styles.profileTagline}>{tagline}</p> : null}
          <ul className={styles.profileTrust}>
            {!pureAgent && reviewRating != null && reviewCount > 0 ? (
              <li className={styles.profileTrustRate}>
                <span aria-hidden="true">★</span>
                <b>{formatPartnerRatingDisplay(reviewRating)}</b>
                <span>
                  {reviewCount} {partnerPlural(reviewCount, "отзыв", "отзыва", "отзывов")}
                </span>
              </li>
            ) : null}
            {verified ? (
              <li className={styles.profileTrustOk}>Проверен RemCard</li>
            ) : null}
            {legalLabel ? (
              <li>
                {legalLabel}
                {legalInn ? ` · ${legalInn}` : ""}
              </li>
            ) : legalInn ? (
              <li>{legalInn}</li>
            ) : null}
            {since ? <li>На RemCard с {since}</li> : null}
          </ul>
        </div>
      </header>

      {profileLoadState === "loading" ? (
        <div className={styles.profileSkeleton} aria-busy="true" data-testid="partner-profile-loading">
          <div className={styles.skeletonBlock} />
        </div>
      ) : null}

      {profileLoadState === "error" ? (
        <p className={styles.profileLoadError} role="alert" data-testid="partner-profile-load-error">
          Не удалось загрузить подробности профиля.{" "}
          {profileErrorMessage ? `${profileErrorMessage} ` : ""}
          {onProfileRetry ? (
            <button type="button" className={styles.generalTermsRetry} onClick={onProfileRetry}>
              Повторить
            </button>
          ) : null}
        </p>
      ) : null}

      {portfolioItems.length > 0 ? (
        <section
          className={styles.portfolio}
          aria-label={isStore ? "Фото и ассортимент" : "Портфолио"}
        >
          <div className={styles.portfolioHead}>
            <h4>{isStore ? "Фото и ассортимент" : "Портфолио"}</h4>
            <span className={styles.muted}>{portfolioCount} фото</span>
          </div>
          <div className={`${styles.mosaic} ${mosaicClass}`}>
            {portfolioItems.slice(0, 5).map((item, photoIndex) => (
              <button
                key={`${item.imageUrl}-${photoIndex}`}
                type="button"
                className={styles.mosaicPhoto}
                ref={photoIndex === 0 ? photoFocusRef : undefined}
                aria-label={`Открыть фото: ${item.title ?? title}`}
                onClick={() => setViewerIndex(photoIndex)}
                data-testid={`partner-profile-photo-${photoIndex}`}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title ?? `Фото ${title}`}
                  loading="lazy"
                />
              </button>
            ))}
            {portfolioItems.length > 1 ? (
              <button
                type="button"
                className={styles.mosaicAll}
                onClick={() => setViewerIndex(0)}
              >
                Все фото · {portfolioCount}
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className={styles.profileCols}>
        <div className={styles.profileMain}>
          {about ? (
            <section>
              <h4>О партнёре</h4>
              <p className={styles.about} data-testid="partner-find-directory-detail-description">
                {about}
              </p>
            </section>
          ) : null}

          <section>
            <h4>Чем занимается</h4>
            <dl className={styles.profileRows}>
              {services.length ? (
                <div>
                  <dt>Услуги</dt>
                  <dd>
                    <div className={styles.chips}>
                      {services.map((label) => (
                        <span key={label}>{label}</span>
                      ))}
                    </div>
                  </dd>
                </div>
              ) : null}
              {products.length ? (
                <div>
                  <dt>Товары</dt>
                  <dd>
                    <div className={styles.chips}>
                      {products.map((label) => (
                        <span key={label}>{label}</span>
                      ))}
                    </div>
                  </dd>
                </div>
              ) : null}
              {stages.length ? (
                <div>
                  <dt>Этапы ремонта</dt>
                  <dd>
                    <div className={styles.chips}>
                      {stages.map((label) => (
                        <span key={label}>{label}</span>
                      ))}
                    </div>
                  </dd>
                </div>
              ) : null}
              {areasLine.length ? (
                <div>
                  <dt>Где работает</dt>
                  <dd>
                    <p>{areasLine.join(", ")}</p>
                  </dd>
                </div>
              ) : null}
              {workingHours ? (
                <div>
                  <dt>Часы работы</dt>
                  <dd>
                    <p>{workingHours}</p>
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section>
            <h4>Отзывы и рекомендации</h4>
            {!pureAgent && (reviewRating != null || (profile?.recommendedBy?.count ?? 0) > 0) ? (
              <div className={styles.social}>
                {reviewRating != null ? (
                  <div className={styles.score}>
                    <b>{formatPartnerRatingDisplay(reviewRating)}</b>
                    <div className={styles.scoreMeta} data-testid="partner-find-directory-detail-score-meta">
                      <span className={styles.stars} aria-hidden="true">
                        ★★★★★
                      </span>
                      <span className={styles.muted}>
                        {reviewCount}{" "}
                        {partnerPlural(reviewCount, "отзыв", "отзыва", "отзывов")} клиентов
                      </span>
                    </div>
                  </div>
                ) : null}
                {(profile?.recommendedBy?.count ?? 0) > 0 ? (
                  <div className={styles.recs} data-testid="partner-find-directory-detail-recs">
                    <div className={styles.recsInner}>
                      <b>
                        {partnerPlural(profile!.recommendedBy.count, "Рекомендует", "Рекомендуют", "Рекомендуют")}{" "}
                        {profile!.recommendedBy.count}{" "}
                        {partnerPlural(
                          profile!.recommendedBy.count,
                          "партнёр",
                          "партнёра",
                          "партнёров",
                        )}{" "}
                        RemCard
                      </b>
                      {profile!.recommendedBy.mutual.length ? (
                        <span className={styles.muted}>
                          {profile!.recommendedBy.mutual.map((m) => m.name).join(", ")}
                        </span>
                      ) : null}
                      {(profile?.recommendedBy?.mutualCount ?? 0) > 0 ? (
                        <span className={styles.mutual}>
                          {profile!.recommendedBy.mutualCount}{" "}
                          {partnerPlural(
                            profile!.recommendedBy.mutualCount,
                            "из них ваш партнёр",
                            "из них ваши партнёры",
                            "из них ваши партнёры",
                          )}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
            {pureAgent ? (
              <p className={styles.emptyBox}>
                Отзывы клиентов собираются только у магазинов, компаний и мастеров.
              </p>
            ) : (profile?.reviews?.items?.length ?? 0) > 0 ? (
              <ul className={styles.reviews}>
                {profile!.reviews!.items.map((review) => (
                  <li key={review.id}>
                    <div className={styles.reviewHead}>
                      <b>{review.authorName?.trim() || "Клиент"}</b>
                      <span>★ {formatPartnerRatingDisplay(review.rating)}</span>
                    </div>
                    <p>{review.comment}</p>
                    <span className={styles.muted}>
                      {review.serviceName ? `${review.serviceName} · ` : ""}
                      {formatReviewMonthYear(review.createdAt) ?? ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.emptyBox}>Отзывов пока нет</p>
            )}
          </section>

          {status && status !== "ENDED" && !directionContext ? (
            <p className={styles.statusRow} data-testid="partner-find-directory-detail-status">
              <StatusBadge label={statusLabel} tone={partnershipStatusTone(status)} />
            </p>
          ) : null}
          {inviteFoot.blockedReason && inviteFoot.blockedReason !== statusLabel && !directionContext ? (
            <p className={styles.notice} data-testid="partner-find-directory-detail-invite-blocked">
              {inviteFoot.blockedReason}
            </p>
          ) : null}
        </div>

        <aside className={styles.profileSide} aria-label="Условия сотрудничества">
          <ProfileDealCard
            partner={partner}
            showAgentTerms={showAgentTerms}
            showPublicCertificatePolicy={showPublicCertificatePolicy}
            agentTermsSnapshot={agentTermsSnapshot}
            inviteLabel={inviteLabel}
            inviteDisabled={inviteDisabled}
            inviteButtonDisabled={inviteFoot.disabled}
            inviteBusy={Boolean(inviteBusy)}
            onInvite={onInvite}
            directionContext={directionContext}
            onProgramStateChange={handleDealProgramStateChange}
          />
        </aside>
      </div>

      <div className={styles.profileSticky}>
        <div className={styles.profileStickyInfo}>
          {pureAgent ? (
            <>
              <b>Агент</b>
              <span>условия по запросу</span>
            </>
          ) : (
            <>
              <b data-testid="partner-find-directory-detail-sticky-percent">
                {stickyPercent || "По запросу"}
              </b>
              <span>{stickyPercent ? "скидка + бонус" : "условия партнёра"}</span>
            </>
          )}
        </div>
        {!directionContext ? (
          <Button
            type="button"
            variant="primary"
            disabled={inviteFoot.disabled}
            onClick={onInvite}
            data-testid="partner-find-directory-detail-invite-sticky"
            aria-busy={inviteBusy || undefined}
          >
            {inviteLabel}
          </Button>
        ) : null}
      </div>

      {viewerIndex != null ? (
        <PartnerProfilePhotoViewer
          items={portfolioItems}
          initialIndex={viewerIndex}
          partnerTitle={title}
          onClose={() => setViewerIndex(null)}
          returnFocusRef={photoFocusRef}
        />
      ) : null}
    </section>
  );
}
