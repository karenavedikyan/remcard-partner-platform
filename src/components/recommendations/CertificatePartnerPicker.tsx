"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { AvailablePartner, BlockedPartner } from "@/lib/certificate-types";
import {
  CERT_PICKER_ACTION_LABEL,
  CERT_PICKER_BLOCKED_PREVIEW,
  CERT_PICKER_CHIP_LABEL,
  blockedPartnerAction,
  blockedPartnerChip,
  blockedPartnerMatchesSearch,
  certPartnerDisplayName,
  certPartnerMonogram,
  certPartnerTermsSummary,
  certPartnerTypeCityLine,
  isDeletedPartnerName,
  programIncompleteMatchesSearch,
  visibleBlockedPartners,
  visibleProgramIncomplete,
} from "@/lib/certificate-partner-picker-ui";
import { partnerMatchesSearch, partnerSelectionKey } from "@/lib/specialist-certificate-create-ui";
import { Button } from "@/components/ui/Button";
import { blockedPartnerHref } from "./BlockedPartnersNotice";
import styles from "./recommendations.module.css";

type ProgramIncompletePartner = {
  storeUserId: string;
  storeName: string;
  programMissing?: string[];
  city?: string | null;
  displayName?: string | null;
};

export type CertificatePartnerPickerProps = {
  readyPartners: AvailablePartner[];
  blockedPartners: BlockedPartner[];
  programIncomplete?: ProgramIncompletePartner[];
  selectedKeys: string[];
  onTogglePartner: (partner: AvailablePartner) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  inviteHref: string;
  /** Opens invite dialog with INVITER_ISSUES for this blocked partner. */
  onProposeConditions?: (partner: BlockedPartner) => void;
  showSearch?: boolean;
  showInviteCta?: boolean;
  emptyReadyMessage?: string;
};

function ReadyCard({
  partner,
  selected,
  onToggle,
}: {
  partner: AvailablePartner;
  selected: boolean;
  onToggle: () => void;
}) {
  const name = certPartnerDisplayName(partner.storeName);
  const meta = certPartnerTypeCityLine(undefined, partner.city);
  const summary = certPartnerTermsSummary(partner);
  return (
    <label
      className={`${styles.dpPickReady} ${selected ? styles.dpPickReadySelected : ""}`}
      data-testid={`certificate-ready-${partner.storeUserId}`}
    >
      <input type="checkbox" checked={selected} onChange={onToggle} />
      <span className={styles.dpPickAvatar} aria-hidden>
        {certPartnerMonogram(partner.storeName)}
      </span>
      <span className={styles.dpPickBody}>
        <strong className={styles.dpPickName}>{name}</strong>
        {meta ? <small className={styles.dpPickMeta}>{meta}</small> : null}
        <small className={styles.dpPickSummary}>{summary}</small>
        <span className={`${styles.dpPickChip} ${styles.dpPickChipReady}`}>
          {CERT_PICKER_CHIP_LABEL.ready}
        </span>
      </span>
    </label>
  );
}

function NeedsRow({
  partner,
  inviteHref,
  onProposeConditions,
}: {
  partner: BlockedPartner;
  inviteHref: string;
  onProposeConditions?: (partner: BlockedPartner) => void;
}) {
  const deleted = isDeletedPartnerName(partner.storeName);
  const name = certPartnerDisplayName(partner.storeName);
  const meta = certPartnerTypeCityLine(partner.partnerType, null);
  const chip = blockedPartnerChip(partner.nextStep);
  const action = deleted ? null : blockedPartnerAction(partner.nextStep);
  const chipClass =
    chip === "waiting_them"
      ? styles.dpPickChipWaiting
      : chip === "waiting_us"
        ? styles.dpPickChipDecide
        : styles.dpPickChipMissing;

  return (
    <div
      className={styles.dpPickNeed}
      data-testid={`certificate-blocked-${partner.partnerUserId}`}
      data-reason={partner.reason}
      data-next-step={partner.nextStep}
    >
      <span className={styles.dpPickAvatar} aria-hidden>
        {certPartnerMonogram(partner.storeName)}
      </span>
      <div className={styles.dpPickBody}>
        <strong className={styles.dpPickName}>{name}</strong>
        {meta ? <small className={styles.dpPickMeta}>{meta}</small> : null}
        <span className={`${styles.dpPickChip} ${chipClass}`}>{CERT_PICKER_CHIP_LABEL[chip]}</span>
      </div>
      {action ? (
        action === "propose" && onProposeConditions ? (
          <button
            type="button"
            className={styles.dpPickAction}
            data-testid={`certificate-blocked-action-${partner.partnerUserId}`}
            onClick={() => onProposeConditions(partner)}
          >
            {CERT_PICKER_ACTION_LABEL.propose}
          </button>
        ) : (
          <Link
            href={blockedPartnerHref(partner, inviteHref)}
            className={styles.dpPickAction}
            data-testid={`certificate-blocked-action-${partner.partnerUserId}`}
          >
            {CERT_PICKER_ACTION_LABEL[action]}
          </Link>
        )
      ) : null}
    </div>
  );
}

function IncompleteRow({ partner }: { partner: ProgramIncompletePartner }) {
  const deleted = isDeletedPartnerName(partner.storeName);
  return (
    <div
      className={styles.dpPickNeed}
      data-testid={`certificate-blocked-program-${partner.storeUserId}`}
      data-reason="PROGRAM_INCOMPLETE"
    >
      <span className={styles.dpPickAvatar} aria-hidden>
        {certPartnerMonogram(partner.storeName)}
      </span>
      <div className={styles.dpPickBody}>
        <strong className={styles.dpPickName}>{certPartnerDisplayName(partner.storeName)}</strong>
        {!deleted ? (
          <span className={`${styles.dpPickChip} ${styles.dpPickChipMissing}`}>
            {CERT_PICKER_CHIP_LABEL.missing}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Two-part partner picker for certificate create: ready now + need conditions. */
export function CertificatePartnerPicker({
  readyPartners,
  blockedPartners,
  programIncomplete = [],
  selectedKeys,
  onTogglePartner,
  searchQuery,
  onSearchChange,
  inviteHref,
  onProposeConditions,
  showSearch = true,
  showInviteCta = true,
  emptyReadyMessage = "Нет партнёров с согласованными условиями для выдачи.",
}: CertificatePartnerPickerProps) {
  const [expanded, setExpanded] = useState(false);
  const searching = searchQuery.trim().length > 0;

  useEffect(() => {
    if (searching) setExpanded(true);
  }, [searching]);

  const baseNeedsCount =
    visibleBlockedPartners(blockedPartners).length +
    visibleProgramIncomplete(programIncomplete).length;

  const filteredReady = useMemo(
    () => readyPartners.filter((p) => partnerMatchesSearch(p, searchQuery)),
    [readyPartners, searchQuery],
  );

  const needsBlocked = useMemo(() => {
    const visible = visibleBlockedPartners(blockedPartners);
    return visible.filter((p) => blockedPartnerMatchesSearch(p, searchQuery));
  }, [blockedPartners, searchQuery]);

  const needsIncomplete = useMemo(() => {
    const visible = visibleProgramIncomplete(programIncomplete);
    return visible.filter((p) => programIncompleteMatchesSearch(p, searchQuery));
  }, [programIncomplete, searchQuery]);

  const needsTotal = needsBlocked.length + needsIncomplete.length;
  const showAllNeeds = expanded || searching;
  const blockedPreview = showAllNeeds
    ? needsBlocked
    : needsBlocked.slice(0, CERT_PICKER_BLOCKED_PREVIEW);
  const incompleteSlots = showAllNeeds
    ? needsIncomplete.length
    : Math.max(0, CERT_PICKER_BLOCKED_PREVIEW - blockedPreview.length);
  const incompletePreview = showAllNeeds
    ? needsIncomplete
    : needsIncomplete.slice(0, incompleteSlots);
  const hiddenCount = needsTotal - blockedPreview.length - incompletePreview.length;

  return (
    <div className={styles.dpPick} data-testid="certificate-partner-picker">
      {showSearch ? (
        <label className={styles.partnerSearchField}>
          Найти партнёра
          <input
            type="search"
            value={searchQuery}
            data-testid="specialist-cert-partner-search"
            placeholder="Имя, город или специализация"
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>
      ) : null}

      <section
        className={styles.dpPickSection}
        data-testid="certificate-ready-partners"
        aria-label="Можно выдать сейчас"
      >
        <header className={styles.dpPickSectionHead}>
          <h3 className={styles.dpPickSectionTitle}>Можно выдать сейчас</h3>
          <span className={styles.dpPickCount} data-testid="certificate-ready-count">
            {filteredReady.length}
          </span>
        </header>
        {filteredReady.length === 0 ? (
          <p className={styles.meta} data-testid="certificate-ready-empty">
            {readyPartners.length === 0
              ? emptyReadyMessage
              : searching
                ? "Нет совпадений среди готовых партнёров."
                : emptyReadyMessage}
          </p>
        ) : (
          <div className={styles.dpPickReadyList}>
            {filteredReady.map((partner) => {
              const key = partnerSelectionKey(partner);
              return (
                <ReadyCard
                  key={key}
                  partner={partner}
                  selected={selectedKeys.includes(key)}
                  onToggle={() => onTogglePartner(partner)}
                />
              );
            })}
          </div>
        )}
      </section>

      {baseNeedsCount > 0 ? (
        <section
          className={styles.dpPickSection}
          data-testid="certificate-blocked-partners"
          aria-label="Нужны условия партнёра"
        >
          <header className={styles.dpPickSectionHead}>
            <h3 className={styles.dpPickSectionTitle}>Нужны условия партнёра</h3>
            <span className={styles.dpPickCount} data-testid="certificate-needs-count">
              {needsTotal}
            </span>
          </header>
          <p className={styles.dpPickHint}>
            Отправьте предложение условий, и после ответа партнёра вы сможете направлять ему клиентов.
          </p>
          {needsTotal === 0 ? (
            <p className={styles.meta}>Нет совпадений среди партнёров без условий.</p>
          ) : (
            <>
              <div className={styles.dpPickNeedList}>
                {blockedPreview.map((partner) => (
                  <NeedsRow
                    key={`${partner.partnerUserId}:${partner.partnershipId ?? partner.reversePartnershipId ?? "none"}`}
                    partner={partner}
                    inviteHref={inviteHref}
                    onProposeConditions={onProposeConditions}
                  />
                ))}
                {incompletePreview.map((partner) => (
                  <IncompleteRow key={`program-${partner.storeUserId}`} partner={partner} />
                ))}
              </div>
              {!searching && needsTotal > CERT_PICKER_BLOCKED_PREVIEW ? (
                <button
                  type="button"
                  className={styles.dpPickMore}
                  data-testid="certificate-needs-more"
                  onClick={() => setExpanded((v) => !v)}
                >
                  {expanded ? "Свернуть" : `Показать ещё ${hiddenCount}`}
                </button>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {showInviteCta ? (
        <div className={styles.inviteInline} data-testid="certificate-find-invite">
          <div>
            <strong>Нужен новый партнёр?</strong>
            <p className={styles.meta}>Найдите его в RemCard или отправьте ссылку знакомому.</p>
          </div>
          <Link href={inviteHref}>
            <Button variant="secondary" type="button">
              Найти или пригласить
            </Button>
          </Link>
        </div>
      ) : null}
    </div>
  );
}
