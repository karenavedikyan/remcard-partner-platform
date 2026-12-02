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
import type { ProProfileResponse } from "@/lib/types";
import { Button } from "@/components/ui/Button";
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
};

type IntendedType = "" | "AGENT" | "MASTER" | "STORE" | "COMPANY";

type CreatedLinkSnapshot = {
  url: string;
  expiresAt: string;
  recipientLabel: string;
  cooperationSubject: string;
  terms: string;
  shareText: string;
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

function formatExpiry(iso: string) {
  return formatInviteListDate(iso);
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
}: PartnerLinkInvitePanelProps) {
  const categoryPercentFieldIdPrefix = useId();
  const [step, setStep] = useState(1);
  const [recipientName, setRecipientName] = useState("");
  const [tone, setTone] = useState("short");
  const [apiInviterSide, setApiInviterSide] = useState<PartnerSideProfile | null>(null);
  const inviterSide = useMemo(
    () =>
      apiInviterSide ??
      inviterSideProp ??
      profileUserToPartnerSide(meProfile.user, meProfile.organization, meProfile.workingProfile),
    [apiInviterSide, inviterSideProp, meProfile],
  );
  const [intendedType, setIntendedType] = useState<IntendedType>("");
  const resolved = useMemo(
    () => resolveLinkInviteCreateCategories(inviterSide, intendedType),
    [inviterSide, intendedType],
  );
  const formTargetKey = `link:${resolved.error ? "blocked" : "ready"}`;
  const resetKey = buildInviteFormResetKey(formTargetKey, resolved.categories);

  const [form, dispatch] = useReducer(
    inviteFormReducer,
    { resetKey, categories: resolved.categories, blockedReason: resolved.error },
    (initial) =>
      createInitialInviteFormState(initial.resetKey, initial.categories, initial.blockedReason),
  );
  const [creating, setCreating] = useState(false);
  useLayoutEffect(() => {
    onSubmittingChange?.(creating);
    return () => onSubmittingChange?.(false);
  }, [creating, onSubmittingChange]);
  const createInFlight = useRef(false);
  const [createdSnapshot, setCreatedSnapshot] = useState<CreatedLinkSnapshot | null>(null);
  const createdUrl = createdSnapshot?.url ?? null;
  const createdExpires = createdSnapshot?.expiresAt ?? null;
  const [shareOpen, setShareOpen] = useState(false);
  const [shareHint, setShareHint] = useState("");
  useEffect(() => {
    onDirtyChange?.(!createdUrl && Boolean(recipientName.trim() || intendedType || form.note.trim()));
    onReadyChange?.(Boolean(createdUrl));
  }, [createdUrl, recipientName, intendedType, form.note, onDirtyChange, onReadyChange]);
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
      }>("/api/partnership/link-invite", {
        method: "POST",
        body: {
          intendedPartnerType: submitted.intendedPartnerType,
          note: submitted.note || null,
          terms: submitted.terms,
          recipientLabel: submitted.recipientLabel || null,
        },
      });
      const url = `${getAppUrl()}${result.previewPath}`;
      setCreatedSnapshot({
        url,
        expiresAt: result.expiresAt,
        recipientLabel: submitted.recipientLabel,
        cooperationSubject: submitted.note,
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

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setShareHint("Ссылка скопирована");
    } catch {
      setShareHint("Скопируйте ссылку вручную из поля «Ссылка»");
    }
  }

  async function copyInviteMessage(url: string) {
    try {
      await navigator.clipboard.writeText(inviteShareText(url));
      setShareHint("Текст приглашения скопирован");
    } catch {
      setShareHint("Скопируйте текст приглашения вручную из поля «Готовый текст»");
    }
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
    await copyInviteMessage(url);
  }

  const previewTerms = activeInviteRows(form);

  return (
    <div className={`${styles.linkPanel} ${wizard ? wizardStyles.wizard : ""}`} data-testid={wizard ? "partner-link-invite-wizard" : undefined}>
      <Panel
        title={showSectionTitle ? "Пригласить партнёра" : undefined}
        className={wizard ? wizardStyles.paper : undefined}
        hint={wizard ? undefined : "Для знакомого, которого ещё нет на платформе. Он пройдёт обычную регистрацию и увидит ваше предложение сотрудничества."}
      >
        {wizard && !createdUrl ? <>
          <ol className={wizardStyles.steps} aria-label={`Шаг ${step} из 3`}>
            {["Партнёр", "Сообщение", "Проверка"].map((label, index) => <li key={label} aria-current={step === index + 1 ? "step" : undefined} data-complete={step > index + 1}><span>{index + 1}</span>{label}</li>)}
          </ol>
          <p className={wizardStyles.eyebrow}>Шаг {step} из 3</p>
          <h3 className={wizardStyles.title}>{step === 1 ? "Кого хотите пригласить?" : step === 2 ? "Что напишем партнёру?" : "Проверьте приглашение"}</h3>
          {step === 1 ? <><p className={styles.hint}>Укажите, кому отправите ссылку на сотрудничество. Контакты пока не нужны.</p>
            <TextField label="Имя или название партнёра" value={recipientName} maxLength={80} required
              onChange={event => setRecipientName(event.target.value)} /></> : null}
          {step === 3 ? (
            <div className={wizardStyles.review} data-testid="link-invite-review">
              <div className={wizardStyles.reviewBlock}>
                <span className={wizardStyles.reviewLabel}>Кого приглашаете</span>
                <strong className={wizardStyles.reviewValue}>{recipientName}</strong>
                <small className={wizardStyles.reviewMeta}>
                  {INTENDED_OPTIONS.find((option) => option.value === intendedType)?.label}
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
        </> : null}
        {(!wizard || (step === 3 && !createdUrl)) ? (
        <p className={styles.hint}>
          Создание ссылки не активирует сотрудничество автоматически. После входа партнёр увидит
          указанные условия и сможет принять их. Новая ссылка активна до первого принятия или отзыва;
          условия фиксируются при создании.
        </p>
        ) : null}
        {(!wizard || (step === 1 && !createdUrl)) ? (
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
        ) : null}

        {(!wizard || (step === 2 && !createdUrl)) ? <>
        {wizard ? <div className={wizardStyles.templates} role="group" aria-label="Варианты приглашения">
          {[["short", "Коротко"], ["business", "По-деловому"], ["friendly", "По-дружески"]].map(([kind, label]) =>
            <button type="button" key={kind} aria-pressed={tone === kind} onClick={() => {
              setTone(kind); dispatch({ type: "set_note", note: template(kind) });
            }}>{label}</button>)}
        </div> : null}
        {wizard ? <TextAreaField label="Текст приглашения" maxLength={400} required value={form.note}
          onChange={event => dispatch({ type: "set_note", note: event.target.value })} /> : null}
        </> : null}
        {(!wizard || (step === 3 && !createdUrl)) ? <>
        <details open className={wizardStyles.terms}>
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
          <div className={styles.publishedTerms} data-testid="link-invite-published-terms">
            {form.rows.map((row, index) => {
              const label = categoryLabel(row.category);
              return (
                <div
                  key={row.category}
                  className={styles.publishedTerm}
                  data-included={row.excluded ? undefined : "true"}
                  data-testid={`link-invite-category-${row.category}`}
                >
                  <label className={styles.termInclude}>
                    <input
                      type="checkbox"
                      checked={!row.excluded}
                      onChange={(event) =>
                        dispatch({
                          type: "set_excluded",
                          index,
                          excluded: !event.target.checked,
                        })
                      }
                    />
                    <span>{label}</span>
                  </label>
                  {!row.excluded ? (
                    <div className={styles.termPercent}>
                      <TextField
                        id={`${categoryPercentFieldIdPrefix}-${row.category}`}
                        label="Общий процент по категории"
                        type="number"
                        min={0}
                        max={100}
                        value={row.percent}
                        onChange={(event) =>
                          dispatch({ type: "set_percent", index, percent: event.target.value })
                        }
                      />
                    </div>
                  ) : (
                    <span className={styles.termIdle}>не участвует</span>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        </details>
        {!wizard ? <TextAreaField
          label="Комментарий или исключения"
          value={form.note}
          onChange={(event) => dispatch({ type: "set_note", note: event.target.value })}
          hint="Необязательно. Получатель увидит этот текст на странице приглашения."
        /> : null}
        </> : null}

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

        {!createdUrl || !wizard ? (
          <div className={wizard && step === 3 ? wizardStyles.footer : styles.actions}>
            {wizard && step > 1 ? (
              <Button variant="secondary" disabled={creating} onClick={() => setStep(step - 1)}>
                Назад
              </Button>
            ) : null}
            {wizard && step === 1 && onAnotherWay ? (
              <Button variant="secondary" onClick={onAnotherWay}>
                Другой способ
              </Button>
            ) : null}
            {wizard && step < 3 ? (
              <Button
                disabled={step === 1 ? !recipientName.trim() || !intendedType : !form.note.trim()}
                onClick={() => {
                  if (step === 1 && !form.note.trim()) dispatch({ type: "set_note", note: template(tone) });
                  setStep(step + 1);
                }}
              >
                {step === 1 ? "Далее: сообщение" : "Далее: проверить"}
              </Button>
            ) : (
              <Button
                disabled={
                  creating ||
                  Boolean(resolved.error) ||
                  (resolved.categories.length === 0 && Boolean(intendedType))
                }
                onClick={() => void createLink()}
              >
                {creating ? "Создаём…" : wizard ? "Создать приглашение" : "Создать ссылку"}
              </Button>
            )}
          </div>
        ) : null}

        {wizard && createdSnapshot ? (
          <div data-testid="link-invite-created">
            <AgentDiscussionInviteResult
              snapshot={createdSnapshot}
              inviteKind="terms"
              proposedTerms={createdSnapshot.terms}
              shareOpen={shareOpen}
              status={shareHint}
              onToggleShare={() => setShareOpen((open) => !open)}
              onCopyUrl={() => void copyUrl(createdSnapshot.url)}
              onCopyMessageAndUrl={() => void copyInviteMessage(createdSnapshot.url)}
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
              label="Ссылка"
              value={createdUrl}
              readOnly
              data-testid="link-invite-created-url"
            />
            <TextAreaField label="Готовый текст" value={inviteShareText(createdUrl)} readOnly />
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => void copyUrl(createdUrl)}>
                Скопировать ссылку
              </Button>
              <Button variant="secondary" onClick={() => void copyInviteMessage(createdUrl)}>
                Скопировать приглашение
              </Button>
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
