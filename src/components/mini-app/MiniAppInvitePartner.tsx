"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AgentDiscussionInviteResult } from "@/components/partners/AgentDiscussionInviteResult";
import { RemcardApiError } from "@/lib/api-client";
import { getAppUrl } from "@/lib/config";
import { categoryLabel } from "@/lib/partnership-labels";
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
import {
  inviteRowsToTerms,
  NO_WORKING_DIRECTIONS_CODE,
  NO_WORKING_DIRECTIONS_MESSAGE,
  validateInviteRows,
} from "@/lib/partnership-rules";
import { WorkingDirectionsRequiredNotice } from "@/components/partners/WorkingDirectionsRequiredNotice";
import {
  miniAppCreateDiscussionInvite,
  miniAppCreateLinkInvite,
  miniAppFetchInviteContext,
  type MiniAppInviteContextResponse,
} from "@/lib/mini-app/api";
import type { MiniAppEmbeddedContext } from "@/lib/mini-app/embedded-context";
import type { MiniAppPlatform } from "@/lib/mini-app/types";
import {
  buildInviteShareText,
  DEFAULT_MINI_INVITE_LINK_DIRECTION,
  DISCUSSION_MESSAGE_TEMPLATES,
  armMiniInviteRecoveryGuard,
  clearMiniInviteDraft,
  clearMiniInviteRecoveryGuard,
  draftIsDirty,
  formatInviteExpiry,
  INTENDED_PARTNER_OPTIONS,
  isInviteCreateUnknownOutcome,
  MINI_INVITE_LINK_DIRECTIONS,
  MINI_INVITE_UNKNOWN_OUTCOME_HINT,
  miniInviteDraftKey,
  miniInviteLinkDirectionMeta,
  miniInviteRecoveryKey,
  normalizeMiniInviteLinkDirection,
  readMiniInviteDraft,
  readMiniInviteRecoveryPending,
  stepFieldErrors,
  termsTemplateText,
  writeMiniInviteDraft,
  type IntendedPartnerType,
  type MiniInviteCreateResult,
  type MiniInviteLinkDirection,
} from "@/lib/mini-app/invite-wizard";
import { MiniAppSubpage } from "./MiniAppSubpage";
import styles from "./mini-app.module.css";

type Step = 1 | 2 | 3;

type FixtureWizardSeed = {
  step?: Step;
  partnerName?: string;
  intendedType?: IntendedPartnerType;
  direction?: MiniInviteLinkDirection;
  note?: string;
};

type Props = {
  actorUserId: string;
  platform: MiniAppPlatform;
  branchId: string | null;
  embeddedContext: MiniAppEmbeddedContext;
  partnersSearchUrl: string;
  onBack: () => void;
  onOpenLink?: (url: string) => void;
  /** Dev fixture: skip network and open ready screen */
  fixtureInviteLink?: string | null;
  /** Dev fixture: open wizard with synthetic invite-context (no network). */
  fixtureInviteContext?: MiniAppInviteContextResponse | null;
  /** Dev fixture: initial wizard fields when fixtureInviteContext is set. */
  fixtureSeed?: FixtureWizardSeed | null;
};

const STEP_LABELS = ["Партнёр", "Сообщение", "Проверка"] as const;

type InviteFormAction =
  | { type: "sync"; resetKey: string; categories: readonly string[]; blockedReason?: string }
  | { type: "set_percent"; index: number; percent: string }
  | { type: "set_excluded"; index: number; excluded: boolean }
  | { type: "set_note"; note: string }
  | { type: "set_error"; error: string };

function inviteFormReducer(state: InviteFormSnapshot, action: InviteFormAction): InviteFormSnapshot {
  switch (action.type) {
    case "sync":
      return updateInviteNote(
        syncInviteFormState(state, action.resetKey, action.categories, action.blockedReason),
        state.note,
      );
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

function transportErrorMessage(err: unknown, fallback: string): { message: string; unknownOutcome: boolean } {
  const unknownOutcome = isInviteCreateUnknownOutcome(err);
  if (unknownOutcome) {
    return { message: MINI_INVITE_UNKNOWN_OUTCOME_HINT, unknownOutcome: true };
  }
  if (err instanceof RemcardApiError) {
    const code = (err.body as { errorCode?: string } | null)?.errorCode;
    if (code === NO_WORKING_DIRECTIONS_CODE) {
      return { message: NO_WORKING_DIRECTIONS_MESSAGE, unknownOutcome: false };
    }
    return { message: err.message || fallback, unknownOutcome: false };
  }
  return { message: fallback, unknownOutcome: false };
}

export function MiniAppInvitePartner({
  actorUserId,
  platform,
  branchId,
  embeddedContext,
  partnersSearchUrl,
  onBack,
  onOpenLink = (url) => { window.open(url, "_blank", "noopener,noreferrer"); },
  fixtureInviteLink,
  fixtureInviteContext,
  fixtureSeed,
}: Props) {
  const apiOpts = useMemo(
    () => ({ embeddedContext, branchId: branchId ?? undefined }),
    [embeddedContext, branchId],
  );

  const fixtureDirection = normalizeMiniInviteLinkDirection(
    fixtureSeed?.direction ?? DEFAULT_MINI_INVITE_LINK_DIRECTION,
  );
  const fixtureType = (fixtureSeed?.intendedType ?? "") as IntendedPartnerType;

  const [contextLoading, setContextLoading] = useState(
    !fixtureInviteLink && !fixtureInviteContext,
  );
  const [contextError, setContextError] = useState("");
  const [contextBlocked, setContextBlocked] = useState("");
  const [inviteContext, setInviteContext] = useState<MiniAppInviteContextResponse | null>(
    fixtureInviteContext ?? null,
  );
  const [planResult, setPlanResult] = useState<{
    type: IntendedPartnerType;
    direction: MiniInviteLinkDirection;
    plan?: MiniAppInviteContextResponse["categoryPlan"];
    error?: string;
  } | null>(() =>
    fixtureInviteContext && fixtureType
      ? {
          type: fixtureType,
          direction: fixtureDirection,
          plan: fixtureInviteContext.categoryPlan,
        }
      : null,
  );

  const [step, setStep] = useState<Step>(fixtureSeed?.step ?? 1);
  const [partnerName, setPartnerName] = useState(fixtureSeed?.partnerName ?? "");
  const [intendedType, setIntendedType] = useState<IntendedPartnerType>(fixtureType);
  const [direction, setDirection] = useState<MiniInviteLinkDirection>(
    fixtureInviteContext?.kind === "terms" || fixtureSeed?.direction
      ? fixtureDirection
      : DEFAULT_MINI_INVITE_LINK_DIRECTION,
  );
  const [templateId, setTemplateId] = useState("short");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createError, setCreateError] = useState("");
  const [unknownOutcome, setUnknownOutcome] = useState(false);
  const [creating, setCreating] = useState(false);
  const createInFlight = useRef(false);
  const draftToRestore = useRef<ReturnType<typeof readMiniInviteDraft>>(null);
  const planFetchKeyRef = useRef<string | null>(
    fixtureInviteContext && fixtureType ? `${fixtureType}|${fixtureDirection}` : null,
  );
  const [created, setCreated] = useState<MiniInviteCreateResult | null>(null);
  const [statusText, setStatusText] = useState("");
  const [shareOpen, setShareOpen] = useState(false);

  const kind = inviteContext?.kind ?? "terms";
  const nameMax = inviteContext?.nameMaxLength ?? 120;
  const noteMax = inviteContext?.noteMaxLength ?? 400;

  const needsTypedPlan = kind === "terms" && Boolean(intendedType);
  const typedPlan =
    planResult?.type === intendedType && planResult?.direction === direction ? planResult : null;
  const serverPlan = needsTypedPlan ? typedPlan?.plan : inviteContext?.categoryPlan;
  const termsError = typedPlan?.error || serverPlan?.error;
  const directionMeta = miniInviteLinkDirectionMeta(direction);
  const draftKey = miniInviteDraftKey(platform, branchId, actorUserId);
  const recoveryKey = useMemo(
    () =>
      miniInviteRecoveryKey({
        actorUserId,
        embeddedContext,
        platform,
        branchId,
        kind,
      }),
    [actorUserId, embeddedContext, platform, branchId, kind],
  );
  const [createRecoveryBlocked, setCreateRecoveryBlocked] = useState(() =>
    readMiniInviteRecoveryPending(recoveryKey),
  );

  const formTargetKey = `mini:link:${intendedType || "none"}:${direction}:${(serverPlan?.categories ?? []).join("\0")}`;
  const resetKey = buildInviteFormResetKey(
    formTargetKey,
    serverPlan?.categories ?? [],
  );

  const [form, dispatch] = useReducer(
    inviteFormReducer,
    {
      resetKey,
      categories: serverPlan?.categories ?? [],
      blockedReason: serverPlan?.error,
      note: fixtureSeed?.note ?? "",
    },
    (initial) =>
      updateInviteNote(
        createInitialInviteFormState(initial.resetKey, initial.categories, initial.blockedReason),
        initial.note,
      ),
  );

  const termsLoading = needsTypedPlan &&
    (!typedPlan || Boolean(typedPlan.plan && form.resetKey !== resetKey));

  useEffect(() => {
    dispatch({
      type: "sync",
      resetKey,
      categories: categoriesFromResetKey(resetKey, formTargetKey),
      blockedReason: serverPlan?.error,
    });
  }, [resetKey, serverPlan?.error, formTargetKey]);

  useEffect(() => {
    const pending = readMiniInviteRecoveryPending(recoveryKey);
    setCreateRecoveryBlocked(pending);
    if (pending) {
      setUnknownOutcome(true);
      setCreateError(MINI_INVITE_UNKNOWN_OUTCOME_HINT);
    }
  }, [recoveryKey]);

  useEffect(() => {
    if (fixtureInviteLink) {
      const previewPath = new URL(fixtureInviteLink, getAppUrl()).pathname;
      const isDiscussion = previewPath.startsWith("/invite/discussion/");
      setCreated({
        url: fixtureInviteLink,
        previewPath,
        expiresAt: isDiscussion ? "2027-01-15T12:00:00.000Z" : "2099-01-01T00:00:00.000Z",
        recipientLabel: "Партнёр (fixture)",
        note: "Текст приглашения из фикстуры",
        kind: isDiscussion ? "discussion" : "terms",
        intendedType: "",
        ...(isDiscussion ? {} : { direction: DEFAULT_MINI_INVITE_LINK_DIRECTION }),
        termsSummary: isDiscussion ? [] : [{ category: "doors", excluded: false, percent: 12 }],
      });
      return;
    }
    if (fixtureInviteContext) {
      setInviteContext(fixtureInviteContext);
      const seed = fixtureSeed ?? {};
      const seededDirection = normalizeMiniInviteLinkDirection(
        seed.direction ?? DEFAULT_MINI_INVITE_LINK_DIRECTION,
      );
      const seededType = (seed.intendedType ?? "") as IntendedPartnerType;
      if (seed.step) setStep(seed.step);
      if (seed.partnerName != null) setPartnerName(seed.partnerName);
      if (seed.intendedType != null) setIntendedType(seededType);
      if (fixtureInviteContext.kind === "terms") setDirection(seededDirection);
      if (seed.note != null) dispatch({ type: "set_note", note: seed.note });
      if (seededType) {
        setPlanResult({
          type: seededType,
          direction: seededDirection,
          plan: fixtureInviteContext.categoryPlan,
        });
        planFetchKeyRef.current = `${seededType}|${seededDirection}`;
      }
      setContextLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      setContextLoading(true);
      setContextError("");
      setContextBlocked("");
      try {
        const ctx = await miniAppFetchInviteContext(platform, apiOpts);
        if (cancelled) return;
        setInviteContext(ctx);
        const stored = readMiniInviteDraft(draftKey);
        if (stored) {
          setStep(Math.min(3, Math.max(1, stored.step)) as Step);
          setPartnerName(stored.partnerName);
          setIntendedType(stored.intendedType);
          if (ctx.kind === "terms") {
            setDirection(normalizeMiniInviteLinkDirection(stored.direction));
            draftToRestore.current = stored;
          }
          setTemplateId(stored.templateId);
          dispatch({ type: "set_note", note: stored.note });
        }
      } catch (caught) {
        if (!cancelled) {
          const err = transportErrorMessage(caught, "Не удалось открыть мастер приглашения");
          if (caught instanceof RemcardApiError && (caught.status === 401 || caught.status === 403)) {
            setContextBlocked(err.message);
          } else {
            setContextError(err.message);
          }
        }
      } finally {
        if (!cancelled) setContextLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiOpts, draftKey, fixtureInviteContext, fixtureInviteLink, fixtureSeed, platform]);

  useEffect(() => {
    if (fixtureInviteLink || fixtureInviteContext || !inviteContext || inviteContext.kind !== "terms") {
      return;
    }
    const fetchKey = `${intendedType}|${direction}`;
    // Initial context already carries the default-incoming plan; skip a duplicate GET
    // until the user picks a type or changes direction (or a restored draft needs it).
    if (
      !intendedType &&
      direction === DEFAULT_MINI_INVITE_LINK_DIRECTION &&
      planFetchKeyRef.current === null
    ) {
      planFetchKeyRef.current = fetchKey;
      return;
    }
    if (planFetchKeyRef.current === fetchKey) return;
    planFetchKeyRef.current = fetchKey;
    let cancelled = false;
    void (async () => {
      try {
        const ctx = await miniAppFetchInviteContext(platform, {
          ...apiOpts,
          ...(intendedType ? { intendedPartnerType: intendedType } : {}),
          direction,
        });
        if (cancelled) return;
        if (intendedType) {
          setPlanResult({ type: intendedType, direction, plan: ctx.categoryPlan });
        } else {
          setInviteContext((prev) =>
            prev
              ? {
                  ...prev,
                  categoryPlan: ctx.categoryPlan,
                  ...(ctx.direction ? { direction: ctx.direction } : {}),
                }
              : ctx,
          );
        }
      } catch {
        if (!cancelled && intendedType) {
          setPlanResult({
            type: intendedType,
            direction,
            error:
              "Не удалось загрузить условия. Вернитесь к выбору типа партнёра и выберите его снова.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiOpts, direction, fixtureInviteLink, intendedType, inviteContext, platform]);

  useEffect(() => {
    if (fixtureInviteLink || created || !inviteContext || termsLoading || (kind === "terms" && termsError)) return;
    const draft = draftToRestore.current;
    if (draft) {
      draftToRestore.current = null;
      if (
        draft.intendedType === intendedType &&
        normalizeMiniInviteLinkDirection(draft.direction) === direction
      ) {
        form.rows.forEach((row, index) => {
          const saved = draft.rows.find(({ category }) => category === row.category);
          if (!saved) return;
          dispatch({ type: "set_percent", index, percent: saved.percent });
          dispatch({ type: "set_excluded", index, excluded: saved.excluded });
        });
        return;
      }
    }
    if (
      !draftIsDirty({
        ready: false,
        step,
        name: partnerName,
        note: form.note,
        intendedType,
        direction: kind === "terms" ? direction : undefined,
      })
    ) {
      return;
    }
    writeMiniInviteDraft(draftKey, {
      v: 1,
      step,
      partnerName,
      intendedType,
      ...(kind === "terms" ? { direction } : {}),
      templateId,
      note: form.note,
      generalConfirmed: false,
      rows: form.rows.map((row) => ({
        category: row.category,
        percent: row.percent,
        excluded: row.excluded,
      })),
    });
  }, [
    created,
    direction,
    draftKey,
    fixtureInviteLink,
    form.note,
    form.rows,
    intendedType,
    inviteContext,
    partnerName,
    step,
    templateId,
    kind,
    termsError,
    termsLoading,
  ]);

  const dirty = draftIsDirty({
    ready: Boolean(created),
    step,
    name: partnerName,
    note: form.note,
    intendedType,
    direction: kind === "terms" ? direction : undefined,
  });

  const requestBack = useCallback(() => {
    if (creating) return;
    if (dirty) {
      const ok = window.confirm(
        "Выйти из мастера? Черновик сохранится в этом сеансе, пока вкладка мини-кабинета открыта.",
      );
      if (!ok) return;
    }
    onBack();
  }, [creating, dirty, onBack]);

  function applyTemplate(nextId: string) {
    setTemplateId(nextId);
    if (kind === "discussion") {
      const tpl = DISCUSSION_MESSAGE_TEMPLATES.find((t) => t.id === nextId);
      if (tpl) dispatch({ type: "set_note", note: tpl.text });
      return;
    }
    dispatch({ type: "set_note", note: termsTemplateText(nextId, partnerName) });
  }

  function gotoStep(next: Step) {
    if (creating) return;
    setFieldErrors({});
    if (!unknownOutcome && !createRecoveryBlocked) setCreateError("");
    setStep(next);
  }

  function validateCurrentStep(target: Step): boolean {
    const errors = stepFieldErrors({
      step: target,
      kind,
      name: partnerName,
      note: form.note,
      intendedType,
      requiresIntendedType: Boolean(inviteContext?.categoryPlan.requiresIntendedType),
      nameMax,
      noteMax,
    });
    if (target === 3 && kind === "terms") {
      if (serverPlan?.error) {
        errors.terms = serverPlan.error;
      } else {
        const categories = serverPlan?.categories ?? [];
        if (categories.length === 0) {
          errors.terms = NO_WORKING_DIRECTIONS_MESSAGE;
        } else {
          const active = activeInviteRows(form);
          const validation = validateInviteRows(active);
          if (validation) errors.terms = validation;
        }
        if (!intendedType) errors.type = "Выберите предполагаемый тип партнёра";
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function submitInvite() {
    if (createInFlight.current || creating) return;
    if (createRecoveryBlocked || readMiniInviteRecoveryPending(recoveryKey)) return;
    if (kind === "terms" && (termsLoading || termsError)) return;
    if (!validateCurrentStep(3)) return;
    setCreateError("");
    setUnknownOutcome(false);
    setStatusText("");
    setShareOpen(false);
    if (!armMiniInviteRecoveryGuard(recoveryKey)) {
      setCreateError("Не удалось сохранить состояние отправки. Создайте приглашение в полном кабинете.");
      return;
    }
    setCreateRecoveryBlocked(true);
    createInFlight.current = true;
    setCreating(true);
    const trimmedName = partnerName.trim();
    const trimmedNote = form.note.trim();

    try {
      if (kind === "discussion") {
        const result = await miniAppCreateDiscussionInvite(
          platform,
          { recipientLabel: trimmedName, cooperationSubject: trimmedNote },
          apiOpts,
        );
        const url = `${getAppUrl()}${result.previewPath}`;
        clearMiniInviteDraft(draftKey);
        clearMiniInviteRecoveryGuard(recoveryKey);
        setCreateRecoveryBlocked(false);
        setCreated({
          url,
          previewPath: result.previewPath,
          expiresAt: result.expiresAt,
          recipientLabel: trimmedName,
          note: trimmedNote,
          kind: "discussion",
          intendedType: "",
          termsSummary: [],
        });
      } else {
        const activeRows = activeInviteRows(form);
        const terms = inviteRowsToTerms(activeRows).map((term) => ({
          ...term,
          categoryLabel: categoryLabel(term.category),
        }));
        const result = await miniAppCreateLinkInvite(
          platform,
          {
            intendedPartnerType: intendedType,
            note: trimmedNote || null,
            terms,
            recipientLabel: trimmedName || null,
            direction,
          },
          apiOpts,
        );
        const url = `${getAppUrl()}${result.previewPath}`;
        clearMiniInviteDraft(draftKey);
        clearMiniInviteRecoveryGuard(recoveryKey);
        setCreateRecoveryBlocked(false);
        setCreated({
          url,
          previewPath: result.previewPath,
          expiresAt: result.expiresAt,
          recipientLabel: trimmedName,
          note: trimmedNote,
          kind: "terms",
          intendedType,
          direction: normalizeMiniInviteLinkDirection(result.direction ?? direction),
          termsSummary: terms.map((t) => ({
            category: t.category,
            excluded: Boolean(t.isExcluded),
            percent: t.isExcluded ? null : t.storePercent,
          })),
        });
      }
    } catch (caught) {
      const err = transportErrorMessage(caught, "Не удалось создать приглашение");
      setCreateError(err.message);
      setUnknownOutcome(err.unknownOutcome);
      if (!err.unknownOutcome) {
        clearMiniInviteRecoveryGuard(recoveryKey);
        setCreateRecoveryBlocked(false);
      }
    } finally {
      createInFlight.current = false;
      setCreating(false);
    }
  }

  async function copyInvitation(mode: "message" | "link") {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(mode === "link" ? created.url : buildInviteShareText(created));
      setStatusText(mode === "link" ? "Ссылка скопирована" : "Текст приглашения скопирован");
    } catch {
      setStatusText(mode === "link"
        ? "Скопируйте ссылку вручную из поля «Ссылка»."
        : "Не удалось скопировать. Выделите текст вручную.");
    }
  }

  if (contextLoading) {
    return (
      <MiniAppSubpage title="Пригласить партнёра" onBack={requestBack} backDisabled={creating}>
        <p>Загрузка…</p>
      </MiniAppSubpage>
    );
  }

  if (contextError) {
    return (
      <MiniAppSubpage title="Пригласить партнёра" onBack={requestBack}>
        <p className={styles.scanBad} role="alert">
          {contextError}
        </p>
        <button type="button" className={styles.secondaryBtn} onClick={() => window.location.reload()}>
          Повторить
        </button>
      </MiniAppSubpage>
    );
  }

  if (contextBlocked && !inviteContext) {
    return (
      <MiniAppSubpage
        title="Пригласить партнёра"
        lead="Создание приглашения сейчас недоступно для этого аккаунта."
        onBack={requestBack}
      >
        <p className={styles.scanBad} role="alert" data-testid="mini-invite-blocked">
          {contextBlocked}
        </p>
      </MiniAppSubpage>
    );
  }

  if (created) {
    const terms = created.termsSummary.filter(({ excluded }) => !excluded).map(({ category, percent }) =>
      `${categoryLabel(category)}: ${percent}%`,
    ).join("\n");
    const readyDirection =
      created.kind === "terms" && created.direction
        ? miniInviteLinkDirectionMeta(created.direction)
        : null;
    const galleryUrl = new URL(partnersSearchUrl, getAppUrl());
    galleryUrl.searchParams.set("invites", "1");
    return (
      <MiniAppSubpage
        title="Приглашение создано"
        onBack={requestBack}
      >
        <div className={styles.inviteFlow} data-testid="invite-ready">
          {readyDirection ? (
            <p
              className={styles.inviteDirectionReady}
              data-testid="invite-ready-direction"
              data-dir={created.direction}
            >
              {readyDirection.reviewLine}
            </p>
          ) : null}
          <AgentDiscussionInviteResult
            compact
            snapshot={{
              recipientLabel: created.recipientLabel,
              cooperationSubject: created.note,
              url: created.url,
              expiresAt: created.expiresAt,
            }}
            inviteKind={created.kind}
            proposedTerms={terms}
            shareOpen={shareOpen}
            status={statusText}
            onToggleShare={() => setShareOpen((open) => !open)}
            onCopyUrl={() => void copyInvitation("link")}
            onCopyMessageAndUrl={() => void copyInvitation("message")}
            onOpenInviteCard={() => onOpenLink(created.url)}
            formatExpiry={formatInviteExpiry}
          />
          {created.kind === "terms" ? (
            <button type="button" className={styles.secondaryBtn} onClick={() => onOpenLink(galleryUrl.toString())}>
              Ваши ссылки-приглашения
            </button>
          ) : null}
        </div>
      </MiniAppSubpage>
    );
  }

  return (
      <MiniAppSubpage
        title="Пригласить партнёра"
        lead={kind === "terms" ? "Ссылка на сотрудничество с условиями" : "Ссылка к обсуждению сотрудничества"}
        onBack={requestBack}
        backDisabled={creating}
      >
      <div className={styles.inviteFlow} data-testid="mini-invite-wizard" data-step={step}>
        <ol className={styles.inviteSteps} aria-label="Шаги">
          {STEP_LABELS.map((label, index) => {
            const n = index + 1;
            return (
              <li key={label} aria-current={step === n ? "step" : undefined} data-done={step > n}>
                <span>{n}</span>
                {label}
              </li>
            );
          })}
        </ol>
        <p className={styles.inviteEyebrow}>Шаг {step} из 3</p>

        {step === 1 ? (
          <>
            <h2 className={styles.inviteH2}>Кого хотите пригласить?</h2>
            <p className={styles.infoCardText}>
              {kind === "terms"
                ? "Укажите, кому отправите ссылку на сотрудничество. Контакты пока не нужны."
                : "Укажите, кому отправите ссылку к обсуждению сотрудничества."}
            </p>
            <label className={styles.miniField}>
              <span className={styles.miniFieldLabel}>Имя или название партнёра</span>
              <input
                id="mini-invite-name"
                className={styles.readOnlyField}
                maxLength={nameMax}
                value={partnerName}
                placeholder="Например, «Дом материалов»"
                autoComplete="off"
                aria-invalid={Boolean(fieldErrors.name)}
                data-testid="mini-invite-name"
                onChange={(e) => setPartnerName(e.target.value)}
              />
            </label>
            {kind === "discussion" ? (
              <p className={styles.footnote}>Название магазина, компании или имя. Контакты пока не нужны.</p>
            ) : null}
            {fieldErrors.name ? (
              <p className={styles.scanBad} role="alert">
                {fieldErrors.name}
              </p>
            ) : null}
            {kind === "terms" ? (
              <>
                <div
                  className={styles.inviteDirectionBlock}
                  data-testid="mini-invite-direction"
                  data-dir={direction}
                >
                  <p className={styles.miniFieldLabel}>Кто кого рекомендует</p>
                  <div className={styles.inviteChips} role="group" aria-label="Кто кого рекомендует">
                    {MINI_INVITE_LINK_DIRECTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={styles.inviteChip}
                        aria-pressed={direction === opt.value}
                        data-testid={`mini-invite-direction-${opt.value}`}
                        onClick={() => {
                          if (direction === opt.value) return;
                          setPlanResult(null);
                          setDirection(opt.value);
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className={styles.footnote} data-testid="mini-invite-direction-hint">
                    {directionMeta.hint}
                  </p>
                </div>
                <label className={styles.miniField}>
                  <span className={styles.miniFieldLabel}>Предполагаемый тип партнёра</span>
                  <select
                    id="mini-invite-type"
                    className={styles.miniSelect}
                    value={intendedType}
                    data-testid="mini-invite-type"
                    onChange={(e) => {
                      setPlanResult(null);
                      setIntendedType(e.target.value as IntendedPartnerType);
                    }}
                  >
                    <option value="">Выберите тип</option>
                    {INTENDED_PARTNER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                {fieldErrors.type ? (
                  <p className={styles.scanBad} role="alert">
                    {fieldErrors.type}
                  </p>
                ) : null}
              </>
            ) : null}
            <button
              type="button"
              className={styles.primaryBtn}
              data-testid="mini-invite-next-1"
              onClick={() => {
                if (validateCurrentStep(1)) gotoStep(2);
              }}
            >
              Далее: сообщение
            </button>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <h2 className={styles.inviteH2}>
              {kind === "terms" ? "Что напишем партнёру?" : "Подготовьте приглашение"}
            </h2>
            {kind === "discussion" ? (
              <p className={styles.infoCardText}>
                Выберите, как пригласить «{partnerName.trim()}», или напишите по-своему. Ссылку создадите на
                следующем шаге.
              </p>
            ) : null}
            <div className={styles.inviteChips} role="group" aria-label="Шаблоны">
              {(kind === "terms"
                ? [
                    { id: "short", label: "Коротко" },
                    { id: "business", label: "По-деловому" },
                    { id: "friendly", label: "По-дружески" },
                  ]
                : DISCUSSION_MESSAGE_TEMPLATES
              ).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className={styles.inviteChip}
                  aria-pressed={templateId === tpl.id}
                  onClick={() => applyTemplate(tpl.id)}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
            <label className={styles.miniField}>
              <span className={styles.miniFieldLabel}>Текст приглашения</span>
              <textarea
                id="mini-invite-note"
                className={`${styles.readOnlyField} ${styles.inviteTextarea}`}
                rows={6}
                maxLength={noteMax}
                value={form.note}
                data-testid="mini-invite-note"
                aria-invalid={Boolean(fieldErrors.note)}
                onChange={(e) => dispatch({ type: "set_note", note: e.target.value })}
              />
            </label>
            <p className={`${styles.footnote} ${styles.inviteCounter}`}>
              <span>
                {kind === "discussion"
                  ? "Любой шаблон можно изменить. Условия сотрудничества согласуете отдельно."
                  : ""}
              </span>
              <span data-testid="mini-invite-counter">
                {form.note.length} / {noteMax}
              </span>
            </p>
            {fieldErrors.note ? (
              <p className={styles.scanBad} role="alert">
                {fieldErrors.note}
              </p>
            ) : null}
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => gotoStep(1)}
            >
              ← Назад
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              data-testid="mini-invite-next-2"
              onClick={() => {
                if (validateCurrentStep(2)) gotoStep(3);
              }}
            >
              Далее: проверить
            </button>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <h2 className={styles.inviteH2}>Проверьте приглашение</h2>
            <MotionlessInfoCard
              testId="invite-review-partner"
              title="Кого приглашаете"
              body={partnerName.trim()}
              extra={
                kind === "terms" ? (
                  <>
                    {INTENDED_PARTNER_OPTIONS.find((o) => o.value === intendedType)?.label ? (
                      <p className={styles.infoCardText}>
                        {INTENDED_PARTNER_OPTIONS.find((o) => o.value === intendedType)?.label}
                      </p>
                    ) : null}
                    <p
                      className={styles.infoCardText}
                      data-testid="invite-review-direction"
                      data-dir={direction}
                    >
                      {directionMeta.reviewLine}
                    </p>
                  </>
                ) : undefined
              }
              editLabel="Изменить имя партнёра"
              onEdit={() => gotoStep(1)}
            />
            <MotionlessInfoCard
              testId="invite-review-message"
              title="Пригласительное сообщение"
              body={form.note.trim()}
              editLabel="Изменить сообщение"
              onEdit={() => gotoStep(2)}
            />
            {kind === "terms" ? (
              <div className={styles.infoCard}>
                <p className={styles.infoCardTitle}>Условия сотрудничества</p>
                {termsLoading ? (
                  <p role="status" className={styles.infoCardText}>Загрузка условий…</p>
                ) : termsError ? (
                  <p className={styles.scanBad} role="alert" data-testid="mini-invite-terms-blocked">
                    {termsError}
                  </p>
                ) : (serverPlan?.categories ?? []).length === 0 ? (
                  <WorkingDirectionsRequiredNotice
                    returnTo="/partners"
                    testId="mini-invite-directions-required"
                    className={styles.infoCardText}
                  />
                ) : (
                  form.rows.map((row, index) => (
                    <div key={row.category} className={styles.inviteTermRow}>
                      <label>
                        <input
                          type="checkbox"
                          checked={!row.excluded}
                          onChange={(e) =>
                            dispatch({ type: "set_excluded", index, excluded: !e.target.checked })
                          }
                        />
                        {categoryLabel(row.category)}
                      </label>
                      {!row.excluded ? (
                        <input
                          className={`${styles.readOnlyField} ${styles.inviteTermPercent}`}
                          inputMode="decimal"
                          value={row.percent}
                          aria-label={`Процент ${categoryLabel(row.category)}`}
                          onChange={(e) =>
                            dispatch({ type: "set_percent", index, percent: e.target.value })
                          }
                        />
                      ) : (
                        <span className={styles.footnote}>не участвует</span>
                      )}
                    </div>
                  ))
                )}
                {fieldErrors.terms ? (
                  <p className={styles.scanBad} role="alert">
                    {fieldErrors.terms}
                  </p>
                ) : null}
              </div>
            ) : null}
            {createError ? (
              <p className={styles.scanBad} role="alert" data-testid="mini-invite-create-error">
                {createError}
              </p>
            ) : null}
            {createRecoveryBlocked ? (
              <p className={styles.footnote} data-testid="mini-invite-recovery-blocked">
                Создание из мини-кабинета заблокировано до проверки в полном кабинете.
              </p>
            ) : null}
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={creating}
              onClick={() => gotoStep(2)}
            >
              ← Назад
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              disabled={
                (kind === "terms" && Boolean(termsLoading || termsError)) ||
                creating ||
                createRecoveryBlocked
              }
              data-testid="mini-invite-create"
              onClick={() => void submitInvite()}
            >
              {creating
                ? "Создаём…"
                : createRecoveryBlocked
                  ? "Создание заблокировано"
                  : "Создать приглашение"}
            </button>
          </>
        ) : null}
      </div>
      <p className={styles.footnote}>Ссылку отправляете вы сами — мини-приложение не рассылает сообщения.</p>
    </MiniAppSubpage>
  );
}

function MotionlessInfoCard(props: {
  testId?: string;
  title: string;
  body: string;
  extra?: ReactNode;
  editLabel?: string;
  onEdit?: () => void;
}) {
  return (
    <div
      className={`${styles.infoCard} ${styles.inviteReview}`}
      data-testid={props.testId}
    >
      <p className={styles.fieldLabel}>{props.title}</p>
      <strong>{props.body}</strong>
      {props.extra}
      {props.editLabel && props.onEdit ? (
        <button type="button" className={styles.inviteEditLink} onClick={props.onEdit}>
          {props.editLabel}
        </button>
      ) : null}
    </div>
  );
}
