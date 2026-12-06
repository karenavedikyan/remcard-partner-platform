"use client";

import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  PARTNERSHIP_STATUS_LABELS,
  partnershipStatusTone,
} from "@/lib/partnership-labels";
import { masterDirectionLabel } from "@/lib/master-direction-label";
import { partnerSpecializationHint } from "@/lib/agent-r04/partner-list-row";
import { searchResultPublicKind } from "@/lib/agent-r04/partner-search-meta";
import { PARTNER_KIND_UI_LABELS } from "@/lib/partner-kind-ui";
import type { PartnershipPartnerProfile } from "@/lib/agent-r04/partner-filters";
import type { PartnerCertProgramState } from "@/lib/partner-certificate-program";
import { getLegalSiteUrl } from "@/lib/auth-config";
import type { PartnerSearchResult } from "@/lib/types";
import { PartnerCooperationDirections } from "@/components/partners/PartnerCooperationDirections";
import { PartnerSearchResultCardFacts } from "@/components/partners/PartnerSearchResultCardFacts";
import {
  shouldRenderPartnerSearchInlineTermsPanel,
  partnerSearchInlineTermsVariant,
} from "@/lib/certificate-receiving-policy/catalog-search-policy";
import {
  partnerPlural,
  searchResultCardStagesSnippet,
  searchResultDirectionChipLabels,
  searchResultHasVerifiedBadge,
  searchResultIsPureAgent,
  searchResultLogoUrl,
  searchResultShortBio,
  searchResultPartnerMetaLine,
  searchResultPublicWorkTerms,
  searchResultTrustLineSegments,
} from "@/lib/partner-search-presentation";
import {
  canReceiveRecommendations,
  searchResultReceivingSide,
  searchDirectionState,
  type InviteDirection,
} from "@/lib/partner-directions/direction";
import type { CooperationSlotDetail } from "@/lib/partner-directions/cooperation-lines";
import type { PartnersHubAudience } from "@/lib/partners-hub-presentation";
import type { PartnerSideProfile } from "@/lib/partnership-rules";
import { searchResultToPartnerSide } from "@/lib/partnership-rules";
import styles from "./PartnerSearchResultCard.module.css";

export type PartnerSearchResultCardProps = {
  partner: PartnerSearchResult;
  title: string;
  /** AGENT-only published cooperation pool % (unchanged product gate). */
  showPublishedTerms: boolean;
  /** Public certificate receiving-policy chips for STORE/COMPANY/MASTER owners (and agents). */
  showPublicCertificatePolicy?: boolean;
  inviteDisabled: boolean;
  inviteBusy?: boolean;
  onInvite: () => void;
  /** When set, «Подробнее» invokes this once (in-hub handoff); no navigation or new tab. */
  onDetail?: () => void;
  /** Parent P25t: card public summary state for find→detail snapshot handoff. */
  onPublicSummaryStateChange?: (partnerUserId: string, state: PartnerCertProgramState) => void;
  /**
   * Directional agreements: always two cooperation lines (Нас рекомендуют / Мы рекомендуем).
   * Direction for the invite dialog comes from the row button — no in-dialog switcher.
   */
  /** Wizard live preview: no invite, terms fetch, or footer actions. */
  wizardPreview?: boolean;
  /** Wizard preview: first portfolio photo (prototype `.pw-pubcard-cover`). */
  wizardCoverImageUrl?: string | null;
  wizardPortfolioCount?: number;
  directionContext?: {
    audience?: PartnersHubAudience;
    viewerSide: PartnerSideProfile;
    onDirectionInvite: (direction: InviteDirection) => void;
    onOpenPartnership: (partnershipId: string) => void;
    slotDetails?: {
      outgoing: CooperationSlotDetail | null;
      incoming: CooperationSlotDetail | null;
    };
  };
};

export type SearchResultReciprocal = {
  direction: InviteDirection;
  /** Full wording (detail view). */
  label: string;
  /** Compact visible text for the narrow result-card footer. */
  shortLabel: string;
  /** Accessible name: contains the visible text and the unambiguous direction. */
  accessibleLabel: string;
};

/**
 * The other direction can be proposed only when one direction is already agreed (ACTIVE or
 * PAUSED) and the opposite one has no live agreement. Pending rows are never treated as agreed.
 */
export function searchResultReciprocal(
  partner: PartnerSearchResult,
  viewerSide: PartnerSideProfile,
  audience?: PartnersHubAudience,
): SearchResultReciprocal | null {
  const state = searchDirectionState(partner);
  const agreed = (slot: { status: string } | null) => slot?.status === "ACTIVE" || slot?.status === "PAUSED";
  // An ENDED row is never revived server-side, so a direction that already has any row is not offered again.
  const open = (slot: { status: string } | null) => slot != null;
  if (agreed(state.outgoing) && !open(state.incoming) && canReceiveRecommendations(viewerSide)) {
    return {
      direction: "INVITER_RECEIVES",
      label: audience === "specialist-r04" ? "Предложить: пусть рекомендуют меня" : "Предложить: пусть рекомендуют нас",
      shortLabel: "Предложить условия",
      accessibleLabel:
        audience === "specialist-r04" ? "Предложить условия: пусть рекомендуют меня" : "Предложить условия: пусть рекомендуют нас",
    };
  }
  if (
    agreed(state.incoming) &&
    !open(state.outgoing) &&
    canReceiveRecommendations(searchResultReceivingSide(partner, searchResultToPartnerSide(partner)))
  ) {
    return {
      direction: "INVITER_ISSUES",
      label: audience === "specialist-r04" ? "Запросить условия: я буду рекомендовать" : "Запросить условия: мы будем рекомендовать",
      shortLabel: "Запросить условия",
      accessibleLabel:
        audience === "specialist-r04" ? "Запросить условия: я буду рекомендовать" : "Запросить условия: мы будем рекомендовать",
    };
  }
  return null;
}

export type SearchResultInviteFoot = {
  label: string;
  disabled: boolean;
  blockedReason: string | null;
};

/** Foot slot: status badge vs invite CTA (frozen pr-card-foot). */
export function searchResultFootPresentation(
  partner: PartnerSearchResult,
  opts: { inviteDisabled?: boolean; inviteBusy?: boolean } = {},
): {
  mode: "status-badge" | "invite-button";
  statusLabel: string | null;
  invite: SearchResultInviteFoot | null;
} {
  const status = partner.partnershipStatus?.trim() ?? "";
  if (status && status !== "ENDED") {
    return {
      mode: "status-badge",
      statusLabel: PARTNERSHIP_STATUS_LABELS[status] ?? status,
      invite: null,
    };
  }
  return {
    mode: "invite-button",
    statusLabel: null,
    invite: searchResultInviteFoot(partner, opts),
  };
}

/** Invite CTA from search DTO + hub busy/disabled flags (no network). */
export function searchResultInviteFoot(
  partner: PartnerSearchResult,
  opts: { inviteDisabled?: boolean; inviteBusy?: boolean } = {},
): SearchResultInviteFoot {
  const status = partner.partnershipStatus?.trim() ?? "";
  if (status && status !== "ENDED") {
    return {
      label: "Сотрудничать",
      disabled: true,
      blockedReason: PARTNERSHIP_STATUS_LABELS[status] ?? status,
    };
  }
  if (opts.inviteBusy) {
    return { label: "Отправка…", disabled: true, blockedReason: null };
  }
  if (opts.inviteDisabled) {
    return { label: "Сотрудничать", disabled: true, blockedReason: null };
  }
  return { label: "Сотрудничать", disabled: false, blockedReason: null };
}

export function searchResultShowOpenHint(partner: PartnerSearchResult): boolean {
  const status = partner.partnershipStatus?.trim() ?? "";
  return !status || status === "ENDED";
}

/** Canonical public catalog card on remcard.ru (navigator `/partner/[id]`), not in-hub find modal. */
export function searchResultPublicPartnerDetailUrl(partner: PartnerSearchResult): string | null {
  if (partner.isPublic === false) return null;
  const id = partner.id?.trim();
  if (!id) return null;
  return `${getLegalSiteUrl()}/partner/${encodeURIComponent(id)}`;
}

export type SearchResultDetailFootTarget =
  | { mode: "callback" }
  | { mode: "legacy-public-url"; href: string }
  | { mode: "none" };

/** Prefer parent `onDetail` (frozen in-hub detail); else optional legacy public URL fallback. */
export function searchResultDetailFootTarget(
  partner: PartnerSearchResult,
  opts: { onDetail?: () => void } = {},
): SearchResultDetailFootTarget {
  if (opts.onDetail) return { mode: "callback" };
  const href = searchResultPublicPartnerDetailUrl(partner);
  if (href) return { mode: "legacy-public-url", href };
  return { mode: "none" };
}

export function searchResultShowDetailControl(
  partner: PartnerSearchResult,
  opts: { onDetail?: () => void } = {},
): boolean {
  return searchResultDetailFootTarget(partner, opts).mode !== "none";
}

/** @deprecated Use searchResultShowDetailControl — legacy URL visibility only. */
export function searchResultShowPublicDetailLink(partner: PartnerSearchResult): boolean {
  return searchResultPublicPartnerDetailUrl(partner) !== null;
}

export type SearchResultCoverTone = "store" | "company" | "specialist" | "agent" | "neutral";

/** Canonical type caption already returned by search contract / meta mapping. */
export function searchResultTypeLabel(partner: PartnerSearchResult): string {
  const kind = searchResultPublicKind(partner);
  if (kind) return PARTNER_KIND_UI_LABELS[kind];
  const labeled = partner.partnerTypeLabel?.trim();
  if (labeled) return labeled;
  if (partner.partnerType === "STORE") return "Магазин";
  if (partner.partnerType === "COMPANY") return "Компания";
  if (partner.partnerType === "MASTER") return "Специалист";
  if (partner.partnerType === "AGENT") return "Агент";
  return "";
}

/** Cover tone from contract partnerType — presentation only. */
export function searchResultCoverTone(partner: PartnerSearchResult): SearchResultCoverTone {
  const kind = searchResultPublicKind(partner);
  if (kind) return kind;
  const raw = (partner.partnerType ?? partner.organizationPartnerType ?? "").toUpperCase();
  if (raw === "STORE") return "store";
  if (raw === "COMPANY") return "company";
  if (raw === "MASTER") return "specialist";
  if (raw === "AGENT") return "agent";
  const label = (partner.partnerTypeLabel ?? "").toLowerCase();
  if (label.includes("агент") || label.includes("agent")) return "agent";
  if (label.includes("магазин") || label.includes("store")) return "store";
  if (label.includes("компани") || label.includes("company")) return "company";
  if (label.includes("специалист") || label.includes("мастер") || label.includes("master")) {
    return "specialist";
  }
  return "neutral";
}

/** Initials monogram from the displayed name — no invented avatar URL. */
export function searchResultMonogram(title: string): string {
  const letters = title
    .replace(/[«»"']/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toLocaleUpperCase("ru-RU"))
    .join("");
  return letters || "?";
}

function labelsFromApi(partner: PartnerSearchResult): {
  directions: string[];
  stages: string[];
} {
  const directions = [
    ...(partner.workingProductLabels ?? []),
    ...(partner.workingServiceLabels ?? []),
  ]
    .map((label) => label.trim())
    .filter(Boolean);
  const stages = (partner.workingStageLabels ?? [])
    .map((label) => label.trim())
    .filter(Boolean);
  return {
    directions: [...new Set(directions)],
    stages: [...new Set(stages)],
  };
}

function dedupeTrimmedLabels(labels: readonly string[] | undefined): string[] {
  return [...new Set((labels ?? []).map((label) => label.trim()).filter(Boolean))];
}

function profileFallback(partner: PartnerSearchResult): PartnershipPartnerProfile {
  return {
    id: partner.id,
    displayName: partner.displayName,
    partnerType: partner.partnerType ?? partner.organizationPartnerType ?? undefined,
    city: partner.city,
    storeCategories: partner.storeCategories,
    specializations: partner.specializations,
    workingProductCategoryIds: partner.productCategoryIds,
    workingServiceSpecializationIds: partner.serviceSpecializationIds,
    workingNavigatorStageIds: partner.navigatorStageIds,
  } as PartnershipPartnerProfile;
}

/** All deduped stage labels from search DTO (or navigator fallback). */
export function searchResultAllStageLabels(partner: PartnerSearchResult): string[] {
  const fromApi = dedupeTrimmedLabels(partner.workingStageLabels);
  if (fromApi.length) return fromApi;

  const stages = (partner.navigatorStageIds ?? [])
    .map((id) => masterDirectionLabel(id))
    .filter((label) => label !== "Категория");
  return [...new Set(stages)];
}

/**
 * Card-only direction line: services → products, cap 3 (frozen showcase card).
 * Shared `searchResultDirectionGroups` keeps legacy order for other callers.
 */
export function searchResultCardPrimaryDirectionLabels(partner: PartnerSearchResult): string[] {
  const services = dedupeTrimmedLabels(partner.workingServiceLabels);
  const products = dedupeTrimmedLabels(partner.workingProductLabels);
  const combined = [...services, ...products];
  if (combined.length) return combined.slice(0, 3);

  const fromHint = partnerSpecializationHint(profileFallback(partner))
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return [...new Set(fromHint)].slice(0, 3);
}

/** Detail lead line: all service→product labels, comma-separated (Ht topics). */
export function searchResultDetailTopicsLine(partner: PartnerSearchResult): string {
  const services = dedupeTrimmedLabels(partner.workingServiceLabels);
  const products = dedupeTrimmedLabels(partner.workingProductLabels);
  const combined = [...services, ...products];
  if (combined.length) return combined.join(", ");

  return partnerSpecializationHint(profileFallback(partner)).trim();
}

/**
 * Real direction/stage labels from the search DTO.
 * Primary = products/services (or specialization hint); secondary = stages.
 */
export function searchResultDirectionGroups(partner: PartnerSearchResult): {
  primary: string[];
  stages: string[];
} {
  const fromApi = labelsFromApi(partner);
  if (fromApi.directions.length || fromApi.stages.length) {
    return {
      primary: fromApi.directions.slice(0, 4),
      stages: fromApi.stages.slice(0, 3),
    };
  }

  const fromHint = partnerSpecializationHint(profileFallback(partner))
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const uniqueStages = searchResultAllStageLabels(partner);
  return {
    primary: [...new Set(fromHint)].slice(0, 4),
    stages: uniqueStages.slice(0, 3),
  };
}

/** Card stage line: always rendered; truncated display with truthful total count. */
export function searchResultCardStagesLine(partner: PartnerSearchResult): string {
  const all = searchResultAllStageLabels(partner);
  if (!all.length) return "Этапы ремонта не указаны";
  const head = all.slice(0, 3).join(" · ");
  return all.length > 3 ? `${head} и ещё ${all.length - 3}` : head;
}

/** Detail «Специализация и этапы» — products then services (frozen directoryFullDirections). */
export function searchResultDetailCatalogLine(partner: PartnerSearchResult): string {
  const products = [...new Set((partner.workingProductLabels ?? []).map((l) => l.trim()).filter(Boolean))];
  const services = [...new Set((partner.workingServiceLabels ?? []).map((l) => l.trim()).filter(Boolean))];
  const labels = [
    ...products.map((label) => `Товары: ${label}`),
    ...services.map((label) => `Работы и услуги: ${label}`),
  ];
  if (labels.length) return labels.join(" · ");

  const fromHint = partnerSpecializationHint(profileFallback(partner)).trim();
  return fromHint;
}

/** Detail profile block: full stage list (no card truncation). */
export function searchResultDetailStagesLine(partner: PartnerSearchResult): string {
  const all = searchResultAllStageLabels(partner);
  if (!all.length) return "не указаны";
  return all.join(", ");
}

/** In-hub directory detail primary invite label (frozen Ht CTA). */
export function findDirectoryDetailInviteLabel(
  partner: PartnerSearchResult,
  opts: { inviteDisabled?: boolean; inviteBusy?: boolean } = {},
): string {
  const foot = searchResultInviteFoot(partner, opts);
  if (foot.label === "Сотрудничать") return "Предложить сотрудничество";
  return foot.label;
}

/** Flat list kept for tests / callers that need a single array. */
export function searchResultDirectionLabels(partner: PartnerSearchResult): string[] {
  const { primary, stages } = searchResultDirectionGroups(partner);
  return [...primary, ...stages].slice(0, 6);
}

function VerifiedRemCardIcon() {
  return (
    <svg className={styles.pcVerifiedIcon} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 1.8l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3 1 3.1-2.6 1.9-1 3-3.2-.1L12 22.2l-2.6-1.9-3.2.1-1-3-2.6-1.9 1-3.1-1-3 2.6-1.9 1-3.1 3.2.1z"
      />
      <path
        fill="none"
        stroke="var(--surface)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.3 12.2l2.5 2.5 4.9-5"
      />
    </svg>
  );
}

function ProfileArrowIcon() {
  return (
    <svg className={styles.pcProfileArrow} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PartnerSearchResultCard({
  partner,
  title,
  showPublishedTerms,
  showPublicCertificatePolicy = false,
  inviteDisabled,
  inviteBusy = false,
  onInvite,
  onDetail,
  onPublicSummaryStateChange,
  wizardPreview = false,
  wizardCoverImageUrl = null,
  wizardPortfolioCount = 0,
  directionContext,
}: PartnerSearchResultCardProps) {
  const typeLabel = searchResultTypeLabel(partner);
  const coverTone = searchResultCoverTone(partner);
  const city = partner.city?.trim() || "";
  const { shown: directionChips, moreCount: directionMore } =
    searchResultDirectionChipLabels(partner);
  const stagesLine = searchResultCardStagesSnippet(partner);
  const monogram = searchResultMonogram(title);
  const shortBio = searchResultShortBio(partner);
  const trustSegments = searchResultTrustLineSegments(partner);
  const verified = searchResultHasVerifiedBadge(partner);
  const logoUrl = searchResultLogoUrl(partner);
  const pureAgent = searchResultIsPureAgent(partner);
  const status = partner.partnershipStatus?.trim() || "";
  const statusLabel = status ? (PARTNERSHIP_STATUS_LABELS[status] ?? status) : "";
  const inviteFoot = searchResultInviteFoot(partner, { inviteDisabled, inviteBusy });
  const showStatusInFoot = Boolean(status && status !== "ENDED") && !directionContext;
  const detailFoot = searchResultDetailFootTarget(partner, { onDetail });
  const showDetailControl = detailFoot.mode !== "none";
  const openProfile = () => {
    if (detailFoot.mode === "callback") onDetail?.();
  };

  const metaLine = searchResultPartnerMetaLine(partner);
  const publicWorkTerms = searchResultPublicWorkTerms(partner);

  const showCertificateProgramSummary =
    !wizardPreview &&
    shouldRenderPartnerSearchInlineTermsPanel({
      showAgentPublishedTerms: showPublishedTerms,
      showPublicCertificatePolicy,
    });
  const showTermsPanel = showCertificateProgramSummary;
  const termsVariant = partnerSearchInlineTermsVariant(showPublishedTerms);
  const showDiscountCell = showCertificateProgramSummary;
  const showCertificateCell = showCertificateProgramSummary;

  const logoToneClass =
    coverTone === "store"
      ? styles.modalResultLogoStore
      : coverTone === "company"
        ? styles.modalResultLogoCompany
        : coverTone === "specialist"
          ? styles.modalResultLogoSpecialist
          : coverTone === "agent"
            ? styles.modalResultLogoAgent
            : styles.modalResultLogoNeutral;

  const subLine = [typeLabel, city || "Город не указан"].filter(Boolean).join(" · ");

  return (
    <article
      tabIndex={-1}
      className={`${styles.modalResultCard} ${styles.pcCard}${wizardPreview ? ` ${styles.pcCardWizardPreview}` : ""}`}
      data-testid={wizardPreview ? "partner-wizard-public-preview-card" : "agent-partner-search-result-card"}
      data-partner-id={partner.id}
      data-cover-tone={coverTone}
    >
      <div className={styles.pcMain} data-testid="agent-partner-search-result-body">
        <div className={styles.pcHead}>
          {logoUrl ? (
            <span className={`${styles.modalResultLogo} ${styles.pcLogoPhoto} ${logoToneClass}`}>
              <img src={logoUrl} alt="" loading="lazy" />
            </span>
          ) : (
            <span
              className={`${styles.modalResultLogo} ${logoToneClass}`}
              aria-hidden="true"
              data-testid="agent-partner-search-result-monogram"
            >
              {monogram}
            </span>
          )}
          <div className={styles.pcTitle}>
            <h3 className={styles.modalResultName}>
              {detailFoot.mode === "callback" ? (
                <button
                  type="button"
                  className={styles.pcOpen}
                  onClick={openProfile}
                  data-testid="agent-partner-search-result-name-open"
                >
                  {title}
                </button>
              ) : (
                <span data-testid="agent-partner-search-result-name">{title}</span>
              )}
              {verified ? (
                <span
                  className={styles.pcVerified}
                  role="img"
                  aria-label="Проверен RemCard"
                  title="Проверен RemCard"
                >
                  <VerifiedRemCardIcon />
                </span>
              ) : null}
            </h3>
            <p className={styles.pcSub} data-testid="agent-partner-search-result-type">
              {subLine}
            </p>
          </div>
        </div>

        {wizardPreview && wizardCoverImageUrl?.trim() ? (
          <div className={styles.pcWizardCover} data-testid="partner-wizard-public-preview-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={wizardCoverImageUrl.trim()} alt="" />
            {wizardPortfolioCount > 0 ? <span>{wizardPortfolioCount} фото</span> : null}
          </div>
        ) : null}

        {shortBio ? (
          <p className={styles.pcTagline} data-testid="agent-partner-search-result-tagline">
            {shortBio}
          </p>
        ) : null}

        <div className={styles.pcChips} data-testid="agent-partner-search-result-directions">
          {directionChips.length ? (
            <>
              {directionChips.map((label) => (
                <span key={label}>{label}</span>
              ))}
              {directionMore > 0 ? (
                <span className={styles.pcChipsMore}>+{directionMore}</span>
              ) : null}
            </>
          ) : (
            <span className={styles.pcChipsMore}>Направления не указаны</span>
          )}
        </div>

        {stagesLine ? (
          <p className={styles.pcStages} data-testid="agent-partner-search-result-stages">
            {stagesLine}
          </p>
        ) : null}

        {metaLine ? (
          <p className={styles.pcMeta} data-testid="agent-partner-search-result-meta">
            {metaLine}
          </p>
        ) : null}

        {publicWorkTerms.length ? (
          <ul className={styles.pcWorkTerms} data-testid="agent-partner-search-result-work-terms">
            {publicWorkTerms.map((row) => (
              <li key={row.label}>
                <span>{row.label}</span> {row.value}
              </li>
            ))}
          </ul>
        ) : null}

        {trustSegments.length ? (
          <p className={styles.pcTrust} data-testid="agent-partner-search-result-trust">
            {trustSegments.map((segment) => {
              if (segment.kind === "rating") {
                return (
                  <span key="rating" className={styles.pcTrustItem}>
                    <span className={styles.pcRate}>
                      <span className={styles.pcStar} aria-hidden="true">
                        ★
                      </span>
                      <b>{segment.rating}</b>
                    </span>
                    <span>
                      {segment.reviewCount}{" "}
                      {partnerPlural(segment.reviewCount, "отзыв", "отзыва", "отзывов")}
                    </span>
                  </span>
                );
              }
              if (segment.kind === "recommended") {
                return (
                  <span key="rec" className={styles.pcTrustItem}>
                    <span>
                      {partnerPlural(segment.count, "Рекомендует", "Рекомендуют", "Рекомендуют")}{" "}
                      {segment.count}{" "}
                      {partnerPlural(segment.count, "партнёр", "партнёра", "партнёров")}
                    </span>
                  </span>
                );
              }
              if (segment.kind === "portfolio") {
                return (
                  <span key="photos" className={styles.pcTrustItem}>
                    <span className={styles.pcPhotos}>{segment.count} фото</span>
                  </span>
                );
              }
              if (segment.kind === "agent-since") {
                return (
                  <span key="since" className={styles.pcTrustItem}>
                    На RemCard с {segment.since}
                  </span>
                );
              }
              return (
                <span key="no-reviews" className={styles.pcTrustItem}>
                  Пока без отзывов
                  {segment.since ? ` · на RemCard с ${segment.since}` : ""}
                </span>
              );
            })}
          </p>
        ) : null}

        {directionContext ? (
          <PartnerCooperationDirections
            partner={partner}
            audience={directionContext.audience}
            viewerSide={directionContext.viewerSide}
            slotDetails={directionContext.slotDetails}
            compact
            disabled={inviteDisabled || inviteBusy}
            onStart={directionContext.onDirectionInvite}
            onOpen={directionContext.onOpenPartnership}
            testId="agent-partner-search-result-cooperation"
          />
        ) : null}
      </div>

      {!wizardPreview && (showTermsPanel || pureAgent) ? (
        <PartnerSearchResultCardFacts
          key={partner.id}
          partnerUserId={partner.id}
          variant={termsVariant}
          showDiscountCell={showDiscountCell}
          showCertificateCell={showCertificateCell}
          agentOnRequestOnly={pureAgent}
          onPublicSummaryStateChange={onPublicSummaryStateChange}
        />
      ) : null}

      {wizardPreview ? null : (
      <div className={styles.pcFoot} data-testid="agent-partner-search-result-foot">
        {showDetailControl ? (
          detailFoot.mode === "callback" ? (
            <button
              type="button"
              className={styles.pcProfileLink}
              onClick={() => onDetail?.()}
              data-testid="agent-partner-search-result-detail"
            >
              <b>
                Профиль<span className={styles.pcProfileLinkLong}> партнёра</span>
              </b>
              <ProfileArrowIcon />
            </button>
          ) : (
            <a
              className={styles.pcProfileLink}
              href={detailFoot.href}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="agent-partner-search-result-detail"
              data-detail-mode="legacy-public-url"
            >
              <b>
                Профиль<span className={styles.pcProfileLinkLong}> партнёра</span>
              </b>
              <ProfileArrowIcon />
            </a>
          )
        ) : null}
        {!directionContext && showStatusInFoot ? (
          <span
            className={styles.modalResultFootStatus}
            data-testid="agent-partner-search-result-status"
          >
            <StatusBadge label={statusLabel} tone={partnershipStatusTone(status)} />
          </span>
        ) : null}
        {!directionContext && !showStatusInFoot ? (
          <div
            className={styles.modalResultFootActions}
            data-testid="agent-partner-search-result-foot-actions"
          >
            {inviteFoot.blockedReason ? (
              <p
                className={styles.modalResultFootNote}
                data-testid="agent-partner-search-result-invite-blocked"
              >
                {inviteFoot.blockedReason}
              </p>
            ) : null}
            <Button
              type="button"
              variant="primary"
              disabled={inviteFoot.disabled}
              onClick={onInvite}
              data-testid="agent-partner-search-result-invite"
              aria-busy={inviteBusy || undefined}
            >
              {inviteFoot.label}
            </Button>
          </div>
        ) : null}
      </div>
      )}
    </article>
  );
}
