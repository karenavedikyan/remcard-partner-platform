"use client";

import { useMemo, useState } from "react";
import { PartnerSearchResultCard } from "@/components/partners/PartnerSearchResultCard";
import type { ProfileDraft } from "@/lib/profile-save";
import type { PartnerPortfolioItem } from "@/lib/partner-portfolio-api";
import {
  clampText,
  formatBrandsForTextField,
  PARTNER_ABOUT_MAX,
  PARTNER_EXPERIENCE_OPTIONS,
  PARTNER_HOURS_MAX,
  PARTNER_SEGMENT_OPTIONS,
  PARTNER_TAGLINE_MAX,
  PARTNER_TEAM_OPTIONS,
  PARTNER_TERM_MAX,
  partnerPublicTermFields,
  parseBrandsFromText,
  type PartnerPublicRoleKind,
  type PartnerPublicTerms,
} from "@/lib/partner-public-profile/fields";
import { buildPartnerSearchPreviewFromDraft } from "@/lib/partner-public-profile/preview-partner";
import { PartnerLogoBlock } from "@/components/profile/shared/PartnerLogoBlock";
import { PartnerPortfolioBlock } from "@/components/profile/shared/PartnerPortfolioBlock";
import stepStyles from "../specialist/SpecialistWorkingProfileWizard.module.css";
import styles from "./WorkingProfilePartnerPublicStep.module.css";

type Props = {
  draft: ProfileDraft;
  role: PartnerPublicRoleKind;
  partnerType: "STORE" | "COMPANY" | "MASTER";
  disabled?: boolean;
  labelByKey?: Map<string, string>;
  onChange: (patch: Partial<ProfileDraft>) => void;
};

export function WorkingProfilePartnerPublicStep({
  draft,
  role,
  partnerType,
  disabled = false,
  labelByKey,
  onChange,
}: Props) {
  const [brandsText, setBrandsText] = useState(() => formatBrandsForTextField(draft.brands));
  const [portfolioItems, setPortfolioItems] = useState<PartnerPortfolioItem[]>([]);
  const termFields = partnerPublicTermFields(role);
  const store = role === "store";

  const previewPartner = useMemo(
    () =>
      buildPartnerSearchPreviewFromDraft({
        draft,
        partnerType,
        labelByKey,
        portfolioCount: portfolioItems.length,
        portfolioCoverUrl: portfolioItems[0]?.imageUrl ?? null,
      }),
    [draft, partnerType, labelByKey, portfolioItems],
  );

  const previewTitle =
    store || role === "company"
      ? draft.organizationName.trim() || draft.displayName.trim() || "Ваше название"
      : draft.displayName.trim() || "Ваше название";

  const portfolioCoverUrl = portfolioItems[0]?.imageUrl ?? null;

  const setTerm = (key: keyof PartnerPublicTerms, value: string) => {
    const next = clampText(value, PARTNER_TERM_MAX);
    onChange({
      partnerPublicTerms: {
        ...draft.partnerPublicTerms,
        [key]: next,
      },
    });
  };

  return (
    <div className={stepStyles.stepPanel} data-testid="working-profile-partner-public-panel">
      <p className={styles.intro}>
        Это увидят другие партнёры RemCard в поиске и в вашем профиле. Всё необязательно: пустые
        блоки не показываются. Телефон и адрес остаются закрытыми до согласования условий.
      </p>
      <div className={styles.pubLayout}>
        <div className={styles.pubForm}>
          <div className={styles.field}>
            <label htmlFor="wpp-tagline">Строка о себе</label>
            <input
              id="wpp-tagline"
              data-testid="wpp-input-tagline"
              disabled={disabled}
              maxLength={PARTNER_TAGLINE_MAX}
              placeholder={
                store
                  ? "Например, плитка и керамогранит со склада"
                  : "Например, установка межкомнатных и входных дверей"
              }
              value={draft.tagline}
              onChange={(e) => onChange({ tagline: clampText(e.target.value, PARTNER_TAGLINE_MAX) })}
            />
            <small>
              <span className={styles.counter} data-testid="wpp-tagline-counter">
                {draft.tagline.length}
              </span>
              /{PARTNER_TAGLINE_MAX}. Одна фраза под названием в списке партнёров.
            </small>
          </div>

          <div className={styles.field}>
            <label htmlFor="wpp-about">О себе подробно</label>
            <textarea
              id="wpp-about"
              rows={3}
              data-testid="wpp-input-about"
              disabled={disabled}
              maxLength={PARTNER_ABOUT_MAX}
              placeholder="Чем занимаетесь, чем отличаетесь, с кем работаете"
              value={draft.description}
              onChange={(e) =>
                onChange({ description: clampText(e.target.value, PARTNER_ABOUT_MAX) })
              }
            />
            <small>Показывается в профиле.</small>
          </div>

          <div className={`${styles.twoCol} ${stepStyles.basicsFields}`}>
            <div className={styles.field}>
              <label htmlFor="wpp-experience">Опыт</label>
              <select
                id="wpp-experience"
                data-testid="wpp-input-experience"
                disabled={disabled}
                value={draft.experience}
                onChange={(e) => onChange({ experience: e.target.value })}
              >
                {PARTNER_EXPERIENCE_OPTIONS.map((o) => (
                  <option key={o.value || "empty"} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="wpp-team">Команда</label>
              <select
                id="wpp-team"
                data-testid="wpp-input-team"
                disabled={disabled}
                value={draft.team}
                onChange={(e) => onChange({ team: e.target.value })}
              >
                {PARTNER_TEAM_OPTIONS.map((o) => (
                  <option key={o.value || "empty"} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={`${styles.twoCol} ${stepStyles.basicsFields}`}>
            <div className={styles.field}>
              <label htmlFor="wpp-segment">Ценовой сегмент</label>
              <select
                id="wpp-segment"
                data-testid="wpp-input-segment"
                disabled={disabled}
                value={draft.segment}
                onChange={(e) => onChange({ segment: e.target.value })}
              >
                {PARTNER_SEGMENT_OPTIONS.map((o) => (
                  <option key={o.value || "empty"} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <small>Помогает подбирать партнёров под бюджет клиента.</small>
            </div>
            <div className={styles.field}>
              <label htmlFor="wpp-hours">Часы работы</label>
              <input
                id="wpp-hours"
                data-testid="wpp-input-hours"
                disabled={disabled}
                maxLength={PARTNER_HOURS_MAX}
                placeholder="Пн–Сб, 9:00–19:00"
                value={draft.partnerWorkingHours}
                onChange={(e) =>
                  onChange({
                    partnerWorkingHours: clampText(e.target.value, PARTNER_HOURS_MAX),
                  })
                }
              />
            </div>
          </div>

          {store ? (
            <div className={styles.field}>
              <label htmlFor="wpp-brands">Бренды</label>
              <input
                id="wpp-brands"
                data-testid="wpp-input-brands"
                disabled={disabled}
                placeholder="Kerama Marazzi, Italon, Cersanit"
                value={brandsText}
                onChange={(e) => {
                  const text = e.target.value;
                  setBrandsText(text);
                  onChange({ brands: parseBrandsFromText(text) });
                }}
                onBlur={() => setBrandsText(formatBrandsForTextField(draft.brands))}
              />
              <small>Через запятую, до 8 брендов.</small>
            </div>
          ) : null}

          <fieldset className={styles.termsFieldset}>
            <legend>{store ? "Как работаете с клиентами" : "Как проходит работа"}</legend>
            {termFields.map((field) => (
              <div key={field.key} className={styles.field}>
                <label htmlFor={`wpp-${field.key}`}>{field.label}</label>
                <input
                  id={`wpp-${field.key}`}
                  data-testid={`wpp-input-${field.key}`}
                  disabled={disabled}
                  maxLength={PARTNER_TERM_MAX}
                  placeholder={field.placeholder}
                  value={draft.partnerPublicTerms[field.key] ?? ""}
                  onChange={(e) => setTerm(field.key, e.target.value)}
                />
              </div>
            ))}
          </fieldset>

          <PartnerLogoBlock
            logoUrl={draft.catalogImageUrl}
            disabled={disabled}
            onChange={(url) => onChange({ catalogImageUrl: url })}
          />
          <PartnerPortfolioBlock disabled={disabled} onItemsChange={setPortfolioItems} />

          <p className={styles.autoNote}>
            Рейтинг, отзывы, «Проверен RemCard», «Рекомендуют N партнёров» и скорость ответа считает
            RemCard. Менять их нельзя.
          </p>
        </div>

        <aside className={styles.pubSide} aria-label="Предпросмотр для партнёров">
          <span className={styles.pubKicker}>Так вас увидят партнёры</span>
          <PartnerSearchResultCard
            partner={previewPartner}
            title={previewTitle}
            showPublishedTerms={false}
            inviteDisabled
            onInvite={() => {}}
            wizardPreview
            wizardCoverImageUrl={portfolioCoverUrl}
            wizardPortfolioCount={portfolioItems.length}
          />
        </aside>
      </div>
    </div>
  );
}