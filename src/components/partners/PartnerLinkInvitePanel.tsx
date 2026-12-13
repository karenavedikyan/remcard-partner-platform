"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { getAppUrl } from "@/lib/config";
import {
  activeInviteRows,
  buildInviteFormResetKey,
  categoriesFromResetKey,
  createInitialInviteFormState,
  setInviteFormError,
  syncInviteFormState,
  updateInviteNote,
  updateInviteRowExcluded,
  updateInviteRowPercent,
  type InviteFormSnapshot,
} from "@/lib/invite-form-state";
import { buildInviteShareMessage } from "@/lib/invite-presentation";
import { categoryLabel } from "@/lib/partnership-labels";
import {
  inviteRowsToTerms,
  NO_WORKING_DIRECTIONS_CODE,
  NO_WORKING_DIRECTIONS_MESSAGE,
  profileUserToPartnerSide,
  resolveLinkInviteCreateCategories,
  validateInviteRows,
  type PartnerSideProfile,
} from "@/lib/partnership-rules";
import {
  DEFAULT_MINI_INVITE_LINK_DIRECTION,
  normalizeMiniInviteLinkDirection,
  type MiniInviteLinkDirection,
} from "@/lib/mini-app/invite-wizard";
import type { ProProfileResponse } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { copyToClipboard } from "@/components/ui/copyToClipboard";
import { detectMiniAppHost } from "@/lib/mini-app/host";
import { Panel } from "@/components/ui/Panel";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import {
  formatInviteListDate,
  parseLinkInviteListPayload,
  type LinkInviteListResponse,
} from "@/lib/link-invite-list";
import styles from "./PartnerInviteDialog.module.css";
import wizardStyles from "./PartnerLinkInviteWizard.module.css";
import { AgentDiscussionInviteResult } from "./AgentDiscussionInviteResult";
import { WorkingDirectionsRequiredNotice } from "./WorkingDirectionsRequiredNotice";

type InviterBusinessSideDto = {
  principalUserId: string;
  partnerType: string | null;
  storeCategories: string[];
  specializations: string[];
  tradeTermCategories: string[];
};

function partnerSideFromInviterBusinessSide(dto: InviterBusinessSideDto): PartnerSideProfile {
  const partnerType = dto.partnerType?.trim() || null;
  return {
    id: dto.principalUserId,
    partnerType,
    partnerActivities:
      partnerType === "STORE" ? ["STORE"] : partnerType === "COMPANY" ? ["COMPANY"] : dto.partnerType ? [dto.partnerType] : [],
    storeCategories: [...(dto.storeCategories ?? [])],
    specializations: [...(dto.specializations ?? [])],
    workingProductCategoryIds: [...(dto.tradeTermCategories ?? [])],
    isStoreOwner: partnerType === "STORE",
  };
}

/** Cabinet copy: «на последнем шаге» (mini-app uses «ниже»). */
const LINK_INVITE_DIRECTIONS = [
  {
    value: "incoming" as const,
    label: "Нас рекомендуют",
    hint: "Партнёр выдаёт сертификаты своим клиентам у вас. Проценты на последнем шаге — условия, которые вы для него задаёте.",
    reviewLine: "Нас рекомендуют · клиенты партнёра → вы",
  },
  {
    value: "outgoing" as const,
    label: "Мы рекомендуем",
    hint: "Вы выдаёте сертификаты своим клиентам у партнёра. Проценты на последнем шаге — условия для ваших клиентов.",
    reviewLine: "Мы рекомендуем · ваши клиенты → партнёр",
  },
] as const;

type LinkInviteDirection = MiniInviteLinkDirection;

function linkInviteDirectionMeta(direction: LinkInviteDirection) {
  return LINK_INVITE_DIRECTIONS.find((row) => row.value === direction) ?? LINK_INVITE_DIRECTIONS[0];
}

type IntendedType = "" | "AGENT" | "MASTER" | "STORE" | "COMPANY";

type PartnerLinkInviteFixtureSeed = {
  step?: 1 | 2 | 3;
  recipientName?: string;
  intendedType?: IntendedType;
  direction?: LinkInviteDirection;
  note?: string;
};

type PartnerLinkInvitePanelProps = {
  meProfile: ProProfileResponse;
  /** Trusted inviter business side (org principal); falls back to personal profile. */
  inviterSide?: PartnerSideProfile;
  /** When the hub modal already shows the title, omit the inner section heading. */
  showSectionTitle?: boolean;
  wizard?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  onReadyChange?: (ready: boolean) => void;
  onSubmittingChange?: (submitting: boolean) => void;
  onAnotherWay?: () => void;
  onOpenInvitesGallery?: (opener?: HTMLElement | null) => void;
  onInvitesGalleryRefresh?: () => void;
  /** Dev/fixture only: seed wizard step state without network. */
  fixtureSeed?: PartnerLinkInviteFixtureSeed;
};

type CreatedLinkSnapshot = {
  url: string;
  expiresAt: string;
  recipientLabel: string;
  cooperationSubject: string;
  terms: string;
  shareText: string;
  direction?: LinkInviteDirection;
};

type InviteFormAction =
  | { type: "sync"; resetKey: string; categories: readonly string[]; blockedReason?: string }
  | { type: "set_percent"; index: number; percent: string }
  | { type: "set_excluded"; index: number; excluded: boolean }
  | { type: "set_note"; note: string }
  | { type: "set_error"; error: string };

function inviteFormReducer(state: InviteFormSnapshot, action: InviteFormAction): InviteFormSnapshot {
  switch (action.type) {
    case "sync":
      return syncInviteFormState(state, action.resetKey, action.categories, action.blockedReason);
    case "set_percent":
      return updateInviteRowPercent(state, action.index, action.percent);
    case "set_excluded":
      return updateInviteRowExcluded(state, action.index, action.excluded);
    case "set_note":
      return updateInviteNote(state, action.note);
    case "set_error":
      return setInviteFormError(state, action.error);
    default:
      return state;
  }
}

const INTENDED_OPTIONS: { value: IntendedType; label: string }[] = [
  { value: "AGENT", label: "Агент" },
  { value: "MASTER", label: "Специалист" },
  { value: "STORE", label: "Магазин" },
  { value: "COMPANY", label: "Компания" },
];

const MESSAGE_TEMPLATES: { kind: string; label: string }[] = [
  { kind: "short", label: "Коротко" },
  { kind: "business", label: "По-деловому" },
  { kind: "friendly", label: "По-дружески" },
  { kind: "", label: "Свой текст" },
];

function formatExpiry(iso: string) {
  return formatInviteListDate(iso);
}

function ArrowRightIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 5 7 7-7 7" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function PartnerLinkInvitePanel({
  meProfile,
  inviterSide: inviterSideProp,
  showSectionTitle = true,
  wizard = false,
  onDirtyChange,
  onReadyChange,
  onSubmittingChange,
  onAnotherWay,
  onOpenInvitesGallery,
  onInvitesGalleryRefresh,
  fixtureSeed,
}: PartnerLinkInvitePanelProps) {
  const categoryPercentFieldIdPrefix = useId();
  const seededDirection = normalizeMiniInviteLinkDirection(
    fixtureSeed?.direction ?? DEFAULT_MINI_INVITE_LINK_DIRECTION,
  );
  const [step, setStep] = useState<1 | 2 | 3>(fixtureSeed?.step ?? 1);
  const [recipientName, setRecipientName] = useState(fixtureSeed?.recipientName ?? "");
  const [tone, setTone] = useState(fixtureSeed?.note ? "" : "short");
  const [direction, setDirection] = useState<LinkInviteDirection>(seededDirection);
  const [apiInviterSide, setApiInviterSide] = useState<PartnerSideProfile | null>(null);
  const inviterSide = useMemo(
    () =>
      apiInviterSide ??
      inviterSideProp ??
      profileUserToPartnerSide(meProfile.user, meProfile.organization, meProfile.workingProfile),
    [apiInviterSide, inviterSideProp, meProfile],
  );
  const [intendedType, setIntendedType] = useState<IntendedType>(fixtureSeed?.intendedType ?? "");
  /** Terms wizard always has direction; discussion invite (agent hub tab) has none. */
  const showDirection = wizard;
  const directionMeta = linkInviteDirectionMeta(direction);
  const resolved = useMemo(
    () => resolveLinkInviteCreateCategories(inviterSide, intendedType),
    [inviterSide, intendedType],
  );
  // Direction in the key so switching it re-syncs the terms form (recalculate rows).
  const formTargetKey = `link:${resolved.error ? "blocked" : "ready"}${
    showDirection ? `:${direction}` : ""
  }`;
  const resetKey = buildInviteFormResetKey(formTargetKey, resolved.categories);

  const [form, dispatch] = useReducer(
    inviteFormReducer,
    {
      resetKey,
      categories: resolved.categories,
      blockedReason: resolved.error,
      note: fixtureSeed?.note ?? "",
    },
    (initial) =>
      updateInviteNote(
        createInitialInviteFormState(initial.resetKey, initial.categories, initial.blockedReason),
        initial.note,
      ),
  );
  const [creating, setCreating] = useState(false);
  useLayoutEffect(() => {
    onSubmittingChange?.(creating);
    return () => onSubmittingChange?.(false);
  }, [creating, onSubmittingChange]);
  const createInFlight = useRef(false);
  const createdUrlFieldRef = useRef<HTMLInputElement>(null);
  const createdShareTextRef = useRef<HTMLTextAreaElement>(null);
  const [createdSnapshot, setCreatedSnapshot] = useState<CreatedLinkSnapshot | null>(null);
  const createdUrl = createdSnapshot?.url ?? null;
  const createdExpires = createdSnapshot?.expiresAt ?? null;
  const [shareOpen, setShareOpen] = useState(false);
  const [shareHint, setShareHint] = useState("");
  useEffect(() => {
    onDirtyChange?.(
      !createdUrl &&
        Boolean(
          recipientName.trim() ||
            intendedType ||
            form.note.trim() ||
            (showDirection && direction !== DEFAULT_MINI_INVITE_LINK_DIRECTION),
        ),
    );
    onReadyChange?.(Boolean(createdUrl));
  }, [createdUrl, recipientName, intendedType, form.note, direction, showDirection, onDirtyChange, onReadyChange]);
  useEffect(() => () => { onDirtyChange?.(false); onReadyChange?.(false); }, [onDirtyChange, onReadyChange]);

  function template(kind: string) {
    const name = recipientName.trim();
    if (kind === "business") return `Здравствуйте, ${name}! Предлагаем сотрудничество в RemCard: рекомендовать наши товары и услуги клиентам и развивать партнёрство. Посмотрите условия по ссылке и примите приглашение, если они вам подходят.`;
    if (kind === "friendly") return `Привет, ${name}! Давайте помогать друг другу находить новых клиентов. Приглашаю в RemCard: по ссылке можно посмотреть условия и принять приглашение.`;
    return `Здравствуйте, ${name}! Давайте рекомендовать товары и услуги друг друга и привлекать новых клиентов. Приглашаю к сотрудничеству в RemCard.`;
  }

  useEffect(() => {
    dispatch({
      type: "sync",
      resetKey,
      categories: categoriesFromResetKey(resetKey, formTargetKey),
      blockedReason: resolved.error,
    });
  }, [resetKey, resolved.error, formTargetKey]);

  const loadInvites = useCallback(async (onLoaded?: (list: LinkInviteListResponse) => void) => {
    try {
      const params = new URLSearchParams({ listVersion: "2" });
      const data = await remcardFetch<
        LinkInviteListResponse & { invites?: unknown; inviterBusinessSide?: InviterBusinessSideDto }
      >(`/api/partnership/link-invite?${params.toString()}`);
      if (data.inviterBusinessSide?.principalUserId) {
        setApiInviterSide(partnerSideFromInviterBusinessSide(data.inviterBusinessSide));
      }
      const parsed = parseLinkInviteListPayload(data);
      onLoaded?.(parsed.list);
    } catch {
      // Gallery reload is best-effort after create.
    }
  }, []);

  useEffect(() => {
    void loadInvites();
  }, [loadInvites]);

  async function createLink() {
    if (createInFlight.current || creating) return;
    if (wizard && (step !== 3 || !recipientName.trim() || !form.note.trim())) return;
    dispatch({ type: "set_error", error: "" });
    setShareHint("");

    if (!intendedType) {
      dispatch({ type: "set_error", error: "Укажите предполагаемый тип партнёра" });
      return;
    }
    if (resolved.error) {
      dispatch({ type: "set_error", error: resolved.error });
      return;
    }
    const activeRows = activeInviteRows(form);
    const validationError = validateInviteRows(activeRows);
    if (validationError) {
      dispatch({ type: "set_error", error: validationError });
      return;
    }
    if (resolved.categories.length === 0) {
      dispatch({ type: "set_error", error: NO_WORKING_DIRECTIONS_MESSAGE });
      return;
    }

    // Freeze exactly what is sent, before awaiting the transport. Background
    // profile refreshes must not rewrite a successful invite's ready/share view.
    const submitted = {
      recipientLabel: recipientName.trim(),
      intendedPartnerType: intendedType,
      note: form.note.trim(),
      inviterName: inviterShareName(),
      inviterType: meProfile.user.partnerType,
      direction: showDirection ? direction : undefined,
      terms: inviteRowsToTerms(activeRows).map((term) => ({
        ...term,
        categoryLabel: categoryLabel(term.category),
      })),
    };
    createInFlight.current = true;
    setCreating(true);
    try {
      const result = await remcardFetch<{
        token: string;
        expiresAt: string;
        previewPath: string;
        direction?: string | null;
      }>("/api/partnership/link-invite", {
        method: "POST",
        body: {
          intendedPartnerType: submitted.intendedPartnerType,
          note: submitted.note || null,
          terms: submitted.terms,
          recipientLabel: submitted.recipientLabel || null,
          ...(submitted.direction ? { direction: submitted.direction } : {}),
        },
      });
      const url = `${getAppUrl()}${result.previewPath}`;
      const readyDirection = submitted.direction
        ? normalizeMiniInviteLinkDirection(result.direction ?? submitted.direction)
        : undefined;
      setCreatedSnapshot({
        url,
        expiresAt: result.expiresAt,
        recipientLabel: submitted.recipientLabel,
        cooperationSubject: submitted.note,
        direction: readyDirection,
        terms: submitted.terms.map((term) =>
          `${term.categoryLabel}: ${term.isExcluded ? "не участвует" : `${term.storePercent}%`}`,
        ).join("\n"),
        shareText: wizard && submitted.note
          ? `${submitted.note}\n\n${url}`
          : buildInviteShareMessage({
            inviterName: submitted.inviterName,
            inviterType: submitted.inviterType,
            intendedType: submitted.intendedPartnerType || null,
            url,
          }),
      });
      setShareOpen(false);
      await loadInvites();
      onInvitesGalleryRefresh?.();
    } catch (caught) {
      const apiCode =
        caught instanceof RemcardApiError
          ? (caught.body as { errorCode?: string } | null)?.errorCode
          : undefined;
      dispatch({
        type: "set_error",
        error:
          apiCode === NO_WORKING_DIRECTIONS_CODE
            ? NO_WORKING_DIRECTIONS_MESSAGE
            : caught instanceof RemcardApiError
              ? caught.message
              : "Не удалось создать ссылку",
      });
    } finally {
      createInFlight.current = false;
      setCreating(false);
    }
  }

  function inviterShareName() {
    return (
      meProfile.organization?.name?.trim() ||
      meProfile.user.displayName?.trim() ||
      "RemCard PROF"
    );
  }

  function inviteShareText(url: string) {
    if (createdSnapshot?.url === url) return createdSnapshot.shareText;
    if (wizard && form.note.trim()) return `${form.note.trim()}\n\n${url}`;
    return buildInviteShareMessage({
      inviterName: inviterShareName(),
      url,
      inviterType: meProfile.user.partnerType,
      intendedType: intendedType || null,
    });
  }

  async function shareUrl(url: string) {
    const text = inviteShareText(url);
    if (navigator.share) {
      try {
        await navigator.share({ title: "Приглашение RemCard PROF", text, url });
        setShareHint("Готово");
        return;
      } catch {
        // fallback to copy
      }
    }
    const result = await copyToClipboard(text, {
      copyFn: detectMiniAppHost()?.copyToClipboard,
    });
    setShareHint(
      result === "error"
        ? "Скопируйте текст приглашения вручную из поля «Готовый текст»"
        : "Текст приглашения скопирован",
    );
  }

  const previewTerms = activeInviteRows(form);
  const stepTitle =
    step === 1 ? "Кого хотите пригласить?" : step === 2 ? "Что напишем партнёру?" : "Проверьте приглашение";
  const stepIntro =
    step === 1
      ? "Укажите, кому отправите ссылку на сотрудничество. Контакты пока не нужны."
      : step === 2
        ? `Выберите, как пригласить «${recipientName.trim() || "партнёра"}», или напишите по-своему.`
        : "Проверьте получателя, направление и текст. Затем создайте приглашение со ссылкой.";

  const footerButtons = !createdUrl || !wizard ? (
    <div className={wizard ? wizardStyles.footer : styles.actions}>
      {wizard && step > 1 ? (
        <Button
          variant="text"
          className={wizardStyles.footerGhost}
          disabled={creating}
          onClick={() => setStep((step - 1) as 1 | 2 | 3)}
        >
          Назад
        </Button>
      ) : null}
      {wizard && step === 1 && onAnotherWay ? (
        <Button variant="text" className={wizardStyles.footerGhost} onClick={onAnotherWay}>
          Другой способ
        </Button>
      ) : null}
      {wizard && step < 3 ? (
        <Button
          className={wizardStyles.footerPrimary}
          disabled={step === 1 ? !recipientName.trim() || !intendedType : !form.note.trim()}
          onClick={() => {
            if (step === 1 && !form.note.trim() && tone) {
              dispatch({ type: "set_note", note: template(tone) });
            }
            setStep((step + 1) as 1 | 2 | 3);
          }}
        >
          {step === 1 ? "Далее: сообщение" : "Далее: проверить"}
          <ArrowRightIcon />
        </Button>
      ) : (
        <Button
          className={wizard ? wizardStyles.footerPrimary : undefined}
          disabled={
            creating ||
            Boolean(resolved.error) ||
            (resolved.categories.length === 0 && Boolean(intendedType))
          }
          onClick={() => void createLink()}
        >
          {creating ? "Создаём…" : wizard ? "Создать приглашение" : "Создать ссылку"}
          {wizard && !creating ? <ArrowRightIcon /> : null}
        </Button>
      )}
    </div>
  ) : null;

  const termsEditor = (!wizard || (step === 3 && !createdUrl)) ? (
    <>
      <details open className={wizard ? wizardStyles.terms : undefined}>
        <summary>
          {resolved.categories.length > 0
            ? `Условия сотрудничества · ${resolved.categories.length} ${
                resolved.categories.length === 1 ? "направление" : "направления"
              }`
            : "Условия сотрудничества"}
        </summary>
        <p className={styles.hint}>
          Общий процент по категории — это условие между вами и партнёром. При рекомендации клиенту
          часть идёт на скидку, остальное — ваше вознаграждение PROF.
        </p>

        {resolved.error ? (
          <p className={styles.error} role="alert" data-testid="link-invite-terms-blocked">
            {resolved.error}
          </p>
        ) : intendedType && resolved.categories.length === 0 ? (
          <WorkingDirectionsRequiredNotice
            returnTo="/partners"
            testId="link-invite-terms-empty"
          />
        ) : null}

        {!resolved.error && !intendedType && resolved.categories.length === 0 ? (
          <p className={styles.hint}>Выберите тип партнёра, чтобы указать категории.</p>
        ) : null}

        {!resolved.error && form.rows.length > 0 ? (
          <div className={styles.categoryRates} data-testid="link-invite-published-terms">
            {form.rows.map((row, index) => {
              const label = categoryLabel(row.category);
              const percentId = `${categoryPercentFieldIdPrefix}-${row.category}`;
              return (
                <div
                  key={row.category}
                  className={styles.categoryCard}
                  data-excluded={row.excluded ? "true" : "false"}
                  data-included={row.excluded ? undefined : "true"}
                  data-testid={`link-invite-category-${row.category}`}
                >
                  <div className={styles.categoryHead}>
                    <span className={styles.categoryName}>{label}</span>
                    <label className={styles.excludeToggle}>
                      <input
                        type="checkbox"
                        checked={row.excluded}
                        aria-label={`${label}: Исключить`}
                        onChange={(event) =>
                          dispatch({
                            type: "set_excluded",
                            index,
                            excluded: event.target.checked,
                          })
                        }
                      />
                      <span>Исключить</span>
                    </label>
                  </div>
                  {!row.excluded ? (
                    <label className={styles.percentField} htmlFor={percentId}>
                      <span>Процент</span>
                      <span className={styles.percentInput}>
                        <input
                          id={percentId}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step={0.1}
                          value={row.percent}
                          aria-label={`Процент: ${label}`}
                          onChange={(event) =>
                            dispatch({ type: "set_percent", index, percent: event.target.value })
                          }
                        />
                        <span className={styles.percentSuffix} aria-hidden="true">%</span>
                      </span>
                    </label>
                  ) : (
                    <span className={styles.excludedCaption}>Категория не участвует</span>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </details>
      {!wizard ? (
        <TextAreaField
          label="Комментарий или исключения"
          value={form.note}
          onChange={(event) => dispatch({ type: "set_note", note: event.target.value })}
          hint="Необязательно. Получатель увидит этот текст на странице приглашения."
        />
      ) : null}
    </>
  ) : null;

  return (
    <div className={`${styles.linkPanel} ${wizard ? wizardStyles.wizard : ""}`} data-testid={wizard ? "partner-link-invite-wizard" : undefined}>
      <Panel
        title={showSectionTitle ? "Пригласить партнёра" : undefined}
        className={wizard ? wizardStyles.paper : undefined}
        hint={wizard ? undefined : "Для знакомого, которого ещё нет на платформе. Он пройдёт обычную регистрацию и увидит ваше предложение сотрудничества."}
      >
        {wizard && !createdUrl ? (
          <div className={wizardStyles.scroll}>
            <ol className={wizardStyles.steps} aria-label={`Шаг ${step} из 3`}>
              {["Партнёр", "Сообщение", "Проверка"].map((label, index) => {
                const complete = step > index + 1;
                return (
                  <li
                    key={label}
                    aria-current={step === index + 1 ? "step" : undefined}
                    data-complete={complete ? "true" : undefined}
                  >
                    <span>{complete ? <CheckIcon /> : index + 1}</span>
                    {label}
                  </li>
                );
              })}
            </ol>

            {step !== 2 ? (
              <div className={wizardStyles.stepHead}>
                <p className={wizardStyles.eyebrow}>Шаг {step} из 3</p>
                <h3 className={wizardStyles.title}>{stepTitle}</h3>
                <p className={wizardStyles.intro}>{stepIntro}</p>
              </div>
            ) : null}

            {step === 1 ? (
              <div className={wizardStyles.form}>
                <TextField
                  label="Имя или название партнёра"
                  value={recipientName}
                  maxLength={80}
                  required
                  onChange={(event) => setRecipientName(event.target.value)}
                />
                <label className={styles.roleField}>
                  <span>Предполагаемый тип партнёра</span>
                  <select
                    value={intendedType}
                    disabled={creating}
                    onChange={(event) => {
                      setIntendedType(event.target.value as IntendedType);
                      setCreatedSnapshot(null);
                      setShareOpen(false);
                      setShareHint("");
                    }}
                  >
                    <option value="">Выберите тип</option>
                    {INTENDED_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                {showDirection ? (
                  <div
                    className={wizardStyles.direction}
                    data-testid="link-invite-direction"
                    data-dir={direction}
                  >
                    <p className={wizardStyles.directionLabel}>Кто кого рекомендует</p>
                    <div className={wizardStyles.directionSeg} role="group" aria-label="Кто кого рекомендует">
                      {LINK_INVITE_DIRECTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={direction === opt.value}
                          data-testid={`link-invite-direction-${opt.value}`}
                          onClick={() => {
                            if (direction === opt.value) return;
                            setDirection(opt.value);
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className={wizardStyles.directionHint} data-testid="link-invite-direction-hint">
                      {directionMeta.hint}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {step === 3 ? (
              <div className={wizardStyles.review} data-testid="link-invite-review">
                <div className={wizardStyles.reviewBlock}>
                  <span className={wizardStyles.reviewLabel}>Кого приглашаете</span>
                  <strong className={wizardStyles.reviewValue}>{recipientName}</strong>
                  <small className={wizardStyles.reviewMeta}>
                    {INTENDED_OPTIONS.find((option) => option.value === intendedType)?.label}
                    {showDirection ? (
                      <>
                        <br />
                        <span data-testid="invite-review-direction" data-dir={direction}>
                          {directionMeta.reviewLine}
                        </span>
                      </>
                    ) : null}
                  </small>
                  <button
                    type="button"
                    className={wizardStyles.editLink}
                    aria-label="Изменить имя партнёра"
                    onClick={() => setStep(1)}
                  >
                    Изменить
                  </button>
                </div>
                <div className={wizardStyles.reviewBlock}>
                  <span className={wizardStyles.reviewLabel}>Пригласительное сообщение</span>
                  <p className={wizardStyles.reviewMessage}>{form.note}</p>
                  <button
                    type="button"
                    className={wizardStyles.editLink}
                    aria-label="Изменить сообщение"
                    onClick={() => setStep(2)}
                  >
                    Изменить
                  </button>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <p className={styles.hint}>
                Создание ссылки не активирует сотрудничество автоматически. После входа партнёр увидит
                указанные условия и сможет принять их. Новая ссылка активна до первого принятия или отзыва;
                условия фиксируются при создании.
              </p>
            ) : null}

            {step === 2 ? (
              <div className={wizardStyles.form}>
                <div className={wizardStyles.templates} role="group" aria-label="Варианты приглашения">
                  {MESSAGE_TEMPLATES.map(({ kind, label }) => (
                    <button
                      type="button"
                      key={kind || "custom"}
                      aria-pressed={tone === kind}
                      onClick={() => {
                        setTone(kind);
                        if (kind) dispatch({ type: "set_note", note: template(kind) });
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <TextAreaField
                  label="Текст приглашения"
                  maxLength={400}
                  required
                  value={form.note}
                  onChange={(event) => {
                    setTone("");
                    dispatch({ type: "set_note", note: event.target.value });
                  }}
                />
              </div>
            ) : null}

            {step === 3 ? termsEditor : null}
          </div>
        ) : null}

        {!wizard ? (
          <>
            <p className={styles.hint}>
              Создание ссылки не активирует сотрудничество автоматически. После входа партнёр увидит
              указанные условия и сможет принять их. Новая ссылка активна до первого принятия или отзыва;
              условия фиксируются при создании.
            </p>
            <label className={styles.roleField}>
              <span>Предполагаемый тип партнёра</span>
              <select
                value={intendedType}
                disabled={creating}
                onChange={(event) => {
                  setIntendedType(event.target.value as IntendedType);
                  setCreatedSnapshot(null);
                  setShareOpen(false);
                  setShareHint("");
                }}
              >
                <option value="">Выберите тип</option>
                {INTENDED_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {termsEditor}
          </>
        ) : null}

        {previewTerms.length > 0 && (!wizard || (step === 3 && !createdUrl)) ? (
          <div className={styles.notice}>
            <p><strong>Предпросмотр для получателя</strong></p>
            <ul>
              {previewTerms.map((row) => (
                <li key={row.category}>
                  {categoryLabel(row.category)}: {row.excluded ? "не участвует" : `${row.percent}%`}
                </li>
              ))}
            </ul>
            {!wizard && form.note.trim() ? <p>Комментарий: {form.note.trim()}</p> : null}
            <p>Ссылка активна до принятия или отзыва (старые приглашения с 14-дневным сроком помечаются отдельно).</p>
          </div>
        ) : null}

        {form.error ? (
          <p className={styles.error} role="alert">
            {form.error}
          </p>
        ) : null}

        {wizard && !createdUrl ? footerButtons : null}
        {!wizard ? footerButtons : null}

        {wizard && createdSnapshot ? (
          <div data-testid="link-invite-created">
            <AgentDiscussionInviteResult
              snapshot={createdSnapshot}
              inviteKind="terms"
              proposedTerms={createdSnapshot.terms}
              direction={createdSnapshot.direction ?? null}
              directionLine={
                createdSnapshot.direction
                  ? linkInviteDirectionMeta(createdSnapshot.direction).reviewLine
                  : null
              }
              shareOpen={shareOpen}
              status={shareHint}
              onToggleShare={() => setShareOpen((open) => !open)}
              onOpenInviteCard={() => window.open(createdSnapshot.url, "_blank", "noopener,noreferrer")}
              formatExpiry={formatExpiry}
            />
          </div>
        ) : createdUrl ? (
          <div className={styles.notice} data-testid="link-invite-created">
            <p><strong>{wizard ? "Приглашение готово" : "Ссылка создана"}</strong></p>
            <p>
              {createdExpires && createdExpires.startsWith("2099")
                ? "Активна до принятия или отзыва"
                : `Действует до ${createdExpires ? formatExpiry(createdExpires) : "—"}`}
            </p>
            <TextField
              ref={createdUrlFieldRef}
              label="Ссылка"
              value={createdUrl}
              readOnly
              data-testid="link-invite-created-url"
            />
            <TextAreaField
              ref={createdShareTextRef}
              label="Готовый текст"
              value={inviteShareText(createdUrl)}
              readOnly
            />
            <div className={styles.actions}>
              <CopyButton
                variant="secondary"
                value={createdUrl}
                label="Скопировать ссылку"
                successMessage="Ссылка скопирована"
                fallbackTarget={createdUrlFieldRef}
                copyFn={detectMiniAppHost()?.copyToClipboard}
              />
              <CopyButton
                variant="secondary"
                value={() => inviteShareText(createdUrl)}
                label="Скопировать приглашение"
                successMessage="Текст приглашения скопирован"
                fallbackTarget={createdShareTextRef}
                copyFn={detectMiniAppHost()?.copyToClipboard}
              />
              <Button variant="secondary" onClick={() => void shareUrl(createdUrl)}>
                Поделиться
              </Button>
            </div>
            {shareHint ? <p className={styles.hint}>{shareHint}</p> : null}
          </div>
        ) : null}
      </Panel>

      {onOpenInvitesGallery ? (
        <div className={wizard ? wizardStyles.historyRow : styles.actions}>
          <button
            type="button"
            className={wizard ? wizardStyles.historyToggle : undefined}
            data-testid="link-invite-open-gallery"
            onClick={(event) => onOpenInvitesGallery?.(event.currentTarget)}
          >
            {wizard ? "Ваши ссылки-приглашения" : "Ссылки-приглашения"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
