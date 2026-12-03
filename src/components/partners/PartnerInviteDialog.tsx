"use client";

import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { fetchCertificatePolicyWorkspace } from "@/lib/certificate-policy/api";
import {
  audienceHasDirectionTabs,
  inviteDirectionOptions,
  searchDirectionState,
  searchResultReceivingSide,
  type InviteDirection,
} from "@/lib/partner-directions/direction";
import {
  availableInviteDirections,
  INVITE_DIRECTION_ONLY_HINT,
  inviteDirectionContext,
} from "@/lib/partner-directions/cooperation-lines";
import {
  isPartnershipAlreadyExistsMessage,
  PARTNERSHIP_ALREADY_EXISTS_GUIDANCE,
} from "@/lib/mini-app/mini-cert-blocked";
import {
  buildDirectionalInviteBody,
  defaultInviteOfferForm,
  inviteOfferFormFromTerms,
  normalizeInviteNote,
  parseInviteOfferForm,
  INVITE_NOTE_MAX_LENGTH,
  type InviteOfferForm,
} from "@/lib/partner-directions/invite-offer";
import type { PartnersHubAudience } from "@/lib/partners-hub-presentation";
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
import { categoryLabel } from "@/lib/partnership-labels";
import {
  inviteRowsToTerms,
  isAgentCooperationInviter,
  NO_WORKING_DIRECTIONS_CODE,
  NO_WORKING_DIRECTIONS_MESSAGE,
  profileUserToPartnerSide,
  resolveInviteTradeSideCategories,
  searchResultToPartnerSide,
  tradeSideTermCategories,
  validateInviteRows,
  type PartnerSideProfile,
} from "@/lib/partnership-rules";
import type {
  PartnerSearchResult,
  PartnershipInviteResponse,
  ProProfileResponse,
} from "@/lib/types";
import type { PartnerCertProgramState } from "@/lib/partner-certificate-program";
import {
  buildPartnershipInviteShareText,
  buildPartnershipRequestTermsShareText,
  resolvePartnershipTermsCabinetUrl,
} from "@/lib/partner-directions/invite-share-text";
import {
  REQUEST_WITH_TERMS_HINT,
  REQUEST_WITH_TERMS_SENT_NOTICE,
} from "@/lib/partner-directions/request-with-terms";
import { FindDirectoryDetailAgentTermsAccordion } from "./PartnerFindDirectoryDetailShell";
import { searchResultDirectionGroups, searchResultTypeLabel } from "./PartnerSearchResultCard";
import { Button } from "@/components/ui/Button";
import { PartnerCooperationConfirmDialog } from "./PartnerCooperationConfirmDialog";
import { TextAreaField } from "@/components/ui/FormField";
import { WorkingDirectionsRequiredNotice } from "./WorkingDirectionsRequiredNotice";
import styles from "./PartnerInviteDialog.module.css";

const SHARE_COPY_OK = "Скопировано. Можно вставить в сообщение.";
const SHARE_COPY_FAIL =
  "Не удалось скопировать. Выделите текст и скопируйте вручную.";

type PartnerInviteDialogProps = {
  target: PartnerSearchResult;
  meProfile: ProProfileResponse;
  inviterSide?: PartnerSideProfile;
  busy: boolean;
  onClose: () => void;
  onSent: () => void;
  /** Directory flow keeps search mounted and displays a confirmed result. */
  showSentState?: boolean;
  showPublishedTerms?: boolean;
  publishedTermsSnapshot?: PartnerCertProgramState;
  /** Directional flow: which side the inviter takes. Requires `audience` of a business/specialist. */
  initialDirection?: InviteDirection | null;
  audience?: PartnersHubAudience;
};

function partnerTitle(partner: PartnerSearchResult) {
  return partner.organizationName?.trim() || partner.displayName?.trim() || "Партнёр";
}

/** Prototype titles: invite to recommend us/me, or request terms from the partner. */
function inviteDialogTitle(opts: {
  directional: boolean;
  issuerRequest: boolean;
  issuerWithTerms: boolean;
  agentCooperationRequest: boolean;
  audience?: PartnersHubAudience;
  mode: "store" | "pro";
  partnerName: string;
}): string {
  if (opts.directional) {
    if (opts.issuerRequest) {
      return opts.issuerWithTerms ? "Запросить условия" : "Запросить условия у партнёра";
    }
    return opts.audience === "specialist-r04"
      ? "Пригласить рекомендовать меня"
      : "Пригласить рекомендовать нас";
  }
  if (opts.agentCooperationRequest || opts.mode === "pro") {
    return `Запрос на сотрудничество: ${opts.partnerName}`;
  }
  return `Пригласить ${opts.partnerName} к сотрудничеству`;
}

/** Existing row for the direction the inviter just tried to open. */
function partnershipIdForInviteDirection(
  target: PartnerSearchResult,
  direction: InviteDirection | null,
): string | null {
  if (!direction) return null;
  const state = searchDirectionState(target);
  if (direction === "INVITER_RECEIVES") return state.incoming?.partnershipId ?? null;
  if (direction === "INVITER_ISSUES") return state.outgoing?.partnershipId ?? null;
  return null;
}

function inviteControls(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(
    'a[href],button,input,select,textarea,summary,[tabindex]',
  )).filter(el => {
    if (el.tabIndex < 0 || el.matches(":disabled") || el.closest("[hidden]")) return false;
    const closed = el.closest("details:not([open])");
    if (closed && closed.querySelector("summary") !== el) return false;
    const style = window.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden";
  });
}

type InviteFormAction =
  | {
      type: "sync";
      resetKey: string;
      categories: readonly string[];
      blockedReason?: string;
      keepNote?: boolean;
      restore?: InviteFormSnapshot;
    }
  | { type: "set_percent"; index: number; percent: string }
  | { type: "set_excluded"; index: number; excluded: boolean }
  | { type: "set_note"; note: string }
  | { type: "set_error"; error: string };

function inviteFormReducer(state: InviteFormSnapshot, action: InviteFormAction): InviteFormSnapshot {
  switch (action.type) {
    case "sync": {
      if (action.restore && state.resetKey !== action.resetKey) {
        return { ...action.restore, resetKey: action.resetKey, note: state.note, error: "" };
      }
      const next = syncInviteFormState(state, action.resetKey, action.categories, action.blockedReason);
      return action.keepNote && next !== state ? { ...next, note: state.note } : next;
    }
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

export function PartnerInviteDialog({
  target,
  meProfile,
  inviterSide: inviterSideProp,
  busy,
  onClose,
  onSent,
  showSentState = false,
  showPublishedTerms = false,
  publishedTermsSnapshot,
  initialDirection = null,
  audience,
}: PartnerInviteDialogProps) {
  const router = useRouter();
  const inviterSide =
    inviterSideProp ??
    profileUserToPartnerSide(meProfile.user, meProfile.organization, meProfile.workingProfile);
  const targetSide = searchResultToPartnerSide(target);
  const targetReceivingSide = searchResultReceivingSide(target, targetSide);
  const agentCooperationRequest = isAgentCooperationInviter(inviterSide);
  const allDirectionOptions = audienceHasDirectionTabs(audience) && !agentCooperationRequest
    ? inviteDirectionOptions(inviterSide, targetReceivingSide, audience)
    : [];
  const openDirections = availableInviteDirections(target, allDirectionOptions);
  const directionOptions = allDirectionOptions.filter((option) =>
    openDirections.includes(option.value),
  );
  const directional = allDirectionOptions.length > 0;
  const [direction, setDirection] = useState<InviteDirection | null>(() => {
    if (!directional) return null;
    if (initialDirection && openDirections.includes(initialDirection)) return initialDirection;
    return openDirections[0] ?? null;
  });
  const issuerRequest = directional && direction === "INVITER_ISSUES";
  /** «Рекомендовать» always proposes own terms (backend accepts issuer-authored offers). */
  const issuerWithTerms = issuerRequest;
  const [existingPartnershipId, setExistingPartnershipId] = useState<string | null>(null);
  const usLabel =
    audience === "specialist-r04"
      ? meProfile.user.displayName?.trim() || "я"
      : meProfile.organization?.name?.trim() ||
        meProfile.user.displayName?.trim() ||
        "Мы";
  /** Share-text sender name (like PartnerLinkInvitePanel.inviterShareName); not usLabel. */
  const inviterShareName =
    meProfile.organization?.name?.trim() ||
    meProfile.user.displayName?.trim() ||
    "RemCard";
  const [offer, setOffer] = useState<InviteOfferForm>(defaultInviteOfferForm);
  const offerTouched = useRef(false);
  const receivingDraftRef = useRef<InviteFormSnapshot | null>(null);
  const legacyResolved = resolveInviteTradeSideCategories(inviterSide, targetSide);
  const resolved: typeof legacyResolved = !directional
    ? legacyResolved
    : issuerRequest
      ? issuerWithTerms
        ? {
            categories: tradeSideTermCategories(targetSide),
            mode: "store" as const,
            ...(tradeSideTermCategories(targetSide).length === 0
              ? { blockedReason: NO_WORKING_DIRECTIONS_MESSAGE }
              : {}),
          }
        : { categories: [], mode: "pro" }
      : { categories: tradeSideTermCategories(inviterSide), mode: "store" };
  const resetKey = buildInviteFormResetKey(target.id, resolved.categories);

  const [form, dispatch] = useReducer(
    inviteFormReducer,
    { resetKey, categories: resolved.categories, blockedReason: resolved.blockedReason },
    (initial) =>
      createInitialInviteFormState(initial.resetKey, initial.categories, initial.blockedReason),
  );
  const [edited, setEdited] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const discardOpenRef = useRef(false);
  discardOpenRef.current = discardOpen;
  const editedRef = useRef(false);
  editedRef.current = edited;
  const cancelRef = useRef<HTMLButtonElement>(null);
  const editForm = (action: InviteFormAction) => {
    setEdited(true);
    dispatch(action);
  };
  const editOffer = (patch: Partial<InviteOfferForm>) => {
    offerTouched.current = true;
    setEdited(true);
    setOffer((prev) => ({ ...prev, ...patch }));
  };
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{
    title: string;
    meta: string;
    note: string;
    inviterName: string;
    cabinetUrl: string;
    requestWithTerms?: boolean;
    terms: Array<{
      category: string;
      categoryLabel?: string;
      storePercent: number;
      isExcluded?: boolean;
    }>;
    restrictions: {
      validityDays: number;
      purchaseLimit: number;
      minimumPurchaseAmount: number | null;
      promotionsCompatible: boolean;
      exclusionsText: string | null;
    } | null;
  } | null>(null);
  const [shareStatus, setShareStatus] = useState("");
  const inFlight = useRef(false);
  const mounted = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inviteErrorRef = useRef<HTMLDivElement>(null);
  const shareTextareaRef = useRef<HTMLTextAreaElement>(null);
  const closeCallback = useRef(onClose);
  closeCallback.current = onClose;
  const sentRef = useRef(false);
  const requestClose = useRef(() => {
    if (editedRef.current && !sentRef.current) {
      setDiscardOpen(true);
      return;
    }
    closeCallback.current();
  }).current;
  const headingId = useId();
  const targetMeta = [searchResultTypeLabel(target), target.city?.trim()].filter(Boolean).join(" · ");
  const directions = searchResultDirectionGroups(target).primary.join(" · ");

  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusHeading = () => headingRef.current?.focus({ preventScroll: true });
    focusHeading();
    const onKey = (event: KeyboardEvent) => {
      if (discardOpenRef.current) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!inFlight.current) requestClose();
      } else if (event.key === "Tab" && dialogRef.current) {
        const controls = inviteControls(dialogRef.current);
        const active = document.activeElement;
        const first = controls[0], last = controls[controls.length - 1];
        if (!controls.length || !controls.includes(active as HTMLElement) ||
          (event.shiftKey ? active === first : active === last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
          if (!controls.length) focusHeading();
        }
        // Do not let the underlying hub's focus trap consume the same key.
        event.stopImmediatePropagation();
      }
    };
    const onFocus = (event: FocusEvent) => {
      const dialog = dialogRef.current;
      if (discardOpenRef.current) return;
      if (!dialog || (event.target instanceof Node && dialog.contains(event.target))) return;
      (inviteControls(dialog)[0] ?? headingRef.current)?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocus, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocus, true);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [requestClose]);

  useEffect(() => {
    sentRef.current = sent !== null;
    if (sent) {
      receivingDraftRef.current = null;
      setShareStatus("");
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [sent]);


  useEffect(() => {
    if (!directional) return;
    if (direction === "INVITER_RECEIVES") {
      let cancelled = false;
      void fetchCertificatePolicyWorkspace(inviterSide.id).then((res) => {
        if (cancelled || !res.ok || offerTouched.current) return;
        setOffer(inviteOfferFormFromTerms(res.workspace.general.effective));
      });
      return () => {
        cancelled = true;
      };
    }
    if (direction === "INVITER_ISSUES" && issuerWithTerms) {
      let cancelled = false;
      void fetchCertificatePolicyWorkspace(targetSide.id).then((res) => {
        if (cancelled || !res.ok || offerTouched.current) return;
        setOffer(inviteOfferFormFromTerms(res.workspace.general.effective));
      });
      return () => {
        cancelled = true;
      };
    }
    return undefined;
  }, [directional, direction, inviterSide.id, issuerWithTerms, targetSide.id]);

  useEffect(() => {
    let stash = receivingDraftRef.current;
    if (stash && !stash.resetKey.startsWith(`${target.id}\0`)) {
      receivingDraftRef.current = null;
      stash = null;
    }
    dispatch({
      type: "sync",
      resetKey,
      categories: categoriesFromResetKey(resetKey, target.id),
      blockedReason: resolved.blockedReason,
      keepNote: directional,
      restore: directional && direction === "INVITER_RECEIVES" && stash?.resetKey === resetKey ? stash : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `direction` only selects the already-keyed draft
  }, [directional, resetKey, resolved.blockedReason, target.id]);

  useLayoutEffect(() => {
    if (!form.error) return;
    const node = inviteErrorRef.current;
    if (!node) return;
    if (typeof node.scrollIntoView === "function") {
      node.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    node.focus({ preventScroll: true });
  }, [form.error]);

  async function submit() {
    if (inFlight.current || busy || sent) {
      return;
    }
    dispatch({ type: "set_error", error: "" });
    setExistingPartnershipId(null);
    if (resolved.blockedReason) {
      dispatch({ type: "set_error", error: resolved.blockedReason });
      return;
    }
    const parsedNote = normalizeInviteNote(form.note);
    if (!parsedNote.ok) {
      dispatch({ type: "set_error", error: parsedNote.message });
      return;
    }
    let directionalBody: ReturnType<typeof buildDirectionalInviteBody> | null = null;
    if (directional && direction) {
      const skipTerms = issuerRequest && !issuerWithTerms;
      const activeRows = skipTerms ? [] : activeInviteRows(form);
      if (!skipTerms) {
        const validationError = validateInviteRows(activeRows);
        if (validationError) {
          dispatch({ type: "set_error", error: validationError });
          return;
        }
        if (resolved.categories.length === 0) {
          dispatch({ type: "set_error", error: NO_WORKING_DIRECTIONS_MESSAGE });
          return;
        }
      }
      const restrictions = parseInviteOfferForm(offer);
      if (!restrictions.ok && (!issuerRequest || issuerWithTerms)) {
        dispatch({ type: "set_error", error: restrictions.message });
        return;
      }
      directionalBody = buildDirectionalInviteBody({
        targetUserId: target.id,
        direction,
        note: parsedNote.note,
        terms: inviteRowsToTerms(activeRows).map((term) => ({
          ...term,
          categoryLabel: categoryLabel(term.category),
        })),
        restrictions: restrictions.ok ? restrictions.restrictions : null,
        issuerWithTerms,
      });
    } else if (!agentCooperationRequest) {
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
    } else if (!form.note.trim()) {
      dispatch({
        type: "set_error",
        error: "Укажите предмет сотрудничества или интересующие товары и услуги",
      });
      return;
    }

    inFlight.current = true;
    setSending(true);
    const submittedBase = {
      title: partnerTitle(target),
      meta: targetMeta,
      note: form.note.trim(),
      inviterName: inviterShareName,
      terms:
        agentCooperationRequest || (issuerRequest && !issuerWithTerms)
          ? []
          : inviteRowsToTerms(activeInviteRows(form)),
      restrictions:
        directional && (!issuerRequest || issuerWithTerms)
          ? (() => {
              const parsed = parseInviteOfferForm(offer);
              return parsed.ok ? parsed.restrictions : null;
            })()
          : null,
      requestWithTerms: issuerWithTerms,
    };
    try {
      const activeRows = activeInviteRows(form);
      const inviteResponse = await remcardFetch<PartnershipInviteResponse>(
        "/api/partnership/invite",
        {
          method: "POST",
          body: directionalBody
            ? directionalBody
            : agentCooperationRequest
            ? {
                targetUserId: target.id,
                note: form.note.trim() || null,
                cooperationRequest: true,
                terms: [],
              }
            : {
                targetUserId: target.id,
                note: form.note.trim() || null,
                terms: inviteRowsToTerms(activeRows).map((term) => ({
                  ...term,
                  categoryLabel: categoryLabel(term.category),
                })),
              },
        },
      );
      if (!mounted.current) return;
      if (showSentState) {
        setSent({
          ...submittedBase,
          cabinetUrl: resolvePartnershipTermsCabinetUrl({
            cabinetUrl: inviteResponse?.cabinetUrl,
            partnershipId: inviteResponse?.partnershipId,
          }),
        });
      }
      onSent();
      if (!showSentState) onClose();
    } catch (caught) {
      if (!mounted.current) return;
      const apiCode =
        caught instanceof RemcardApiError
          ? (caught.body as { errorCode?: string; partnershipId?: string } | null)?.errorCode
          : undefined;
      const rawMessage =
        caught instanceof RemcardApiError
          ? caught.message
          : "Не удалось отправить приглашение";
      if (apiCode === NO_WORKING_DIRECTIONS_CODE) {
        dispatch({ type: "set_error", error: NO_WORKING_DIRECTIONS_MESSAGE });
      } else if (isPartnershipAlreadyExistsMessage(rawMessage)) {
        const fromBody =
          caught instanceof RemcardApiError
            ? (caught.body as { partnershipId?: string } | null)?.partnershipId
            : undefined;
        setExistingPartnershipId(
          fromBody?.trim() || partnershipIdForInviteDirection(target, direction) || null,
        );
        dispatch({ type: "set_error", error: PARTNERSHIP_ALREADY_EXISTS_GUIDANCE });
      } else {
        dispatch({ type: "set_error", error: rawMessage });
      }
    } finally {
      inFlight.current = false;
      if (mounted.current) setSending(false);
    }
  }

  const title = inviteDialogTitle({
    directional,
    issuerRequest,
    issuerWithTerms,
    agentCooperationRequest,
    audience,
    mode: resolved.mode,
    partnerName: partnerTitle(target),
  });
  const directionContextLine =
    directional && direction
      ? inviteDirectionContext(direction, partnerTitle(target), usLabel, {
          issuerOffersTerms: issuerWithTerms,
        })
      : null;
  const showRates =
    !agentCooperationRequest &&
    (!issuerRequest || issuerWithTerms) &&
    !resolved.blockedReason &&
    resolved.categories.length > 0;
  const showOfferFields =
    directional && (!issuerRequest || issuerWithTerms) && !resolved.blockedReason;
  const submitLabel =
    sending
      ? "Отправка…"
      : directional || agentCooperationRequest || resolved.mode !== "store"
        ? "Отправить запрос"
        : "Отправить приглашение";
  const offerFieldError =
    form.error.startsWith("Срок скидки:")
      ? "validityDays"
      : form.error.startsWith("Число покупок:")
        ? "purchaseLimit"
        : form.error.startsWith("Минимальная сумма")
          ? "minimumPurchase"
          : form.error.startsWith("Исключения:")
            ? "exclusionsText"
            : null;
  const shareText = sent
    ? sent.requestWithTerms
      ? buildPartnershipRequestTermsShareText({
          inviterName: sent.inviterName,
          terms: sent.terms,
          restrictions: sent.restrictions
            ? {
                validityDays: sent.restrictions.validityDays,
                purchaseLimit: sent.restrictions.purchaseLimit,
              }
            : null,
          cabinetUrl: sent.cabinetUrl,
        })
      : buildPartnershipInviteShareText({
          partnerName: sent.title,
          inviterName: sent.inviterName,
          terms: sent.terms,
          restrictions: sent.restrictions
            ? {
                validityDays: sent.restrictions.validityDays,
                purchaseLimit: sent.restrictions.purchaseLimit,
              }
            : null,
          note: sent.note,
          cabinetUrl: sent.cabinetUrl,
        })
    : "";

  async function copyShareText() {
    if (!shareText) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("clipboard unavailable");
      }
      await navigator.clipboard.writeText(shareText);
      if (mounted.current) setShareStatus(SHARE_COPY_OK);
    } catch {
      const field = shareTextareaRef.current;
      if (field) {
        field.focus({ preventScroll: true });
        field.select();
      }
      if (mounted.current) setShareStatus(SHARE_COPY_FAIL);
    }
  }

  return (
    <div className={styles.backdrop} role="presentation">
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        data-testid="partner-direct-invite-dialog"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 ref={headingRef} tabIndex={-1} id={headingId}>
          {sent ? "Приглашение отправлено" : title}
        </h3>
        {sent ? (
          <section className={styles.sent} data-testid="partner-direct-invite-ready">
            <strong>{sent.title}</strong>
            {sent.meta ? <p className={styles.hint}>{sent.meta}</p> : null}
            <p className={styles.notice}>
              {sent.requestWithTerms
                ? REQUEST_WITH_TERMS_SENT_NOTICE
                : "Приглашение адресовано выбранному профилю RemCard. Повторная регистрация не нужна. Сотрудничество начнётся после согласования и принятия условий, не после отправки."}
            </p>
            <p role="status" className={styles.waiting}>Ожидает ответа</p>
            <details className={styles.sentCard} open={sent.requestWithTerms || undefined}>
              <summary>
                {sent.requestWithTerms ? "Ваши условия в запросе" : "Карточка приглашения"}
              </summary>
              <div className={styles.sentDetails}>
                <strong>{sent.title}</strong>
                <p className={styles.message} style={{ whiteSpace: "pre-wrap" }}>{sent.note || "Без комментария"}</p>
                {sent.restrictions ? (
                  <p data-testid="partner-direct-invite-sent-restrictions">
                    Срок скидки: {sent.restrictions.validityDays} дн. · Покупок: {sent.restrictions.purchaseLimit}
                    {sent.restrictions.minimumPurchaseAmount != null
                      ? ` · Минимальная сумма: ${sent.restrictions.minimumPurchaseAmount} ₽`
                      : ""}
                    {sent.restrictions.promotionsCompatible ? " · Совместимо с акциями" : " · Без суммирования с акциями"}
                    {sent.restrictions.exclusionsText ? ` · ${sent.restrictions.exclusionsText}` : ""}
                  </p>
                ) : null}
                {sent.terms.length ? sent.terms.map(term => (
                  <p key={term.category}>
                    {categoryLabel(term.category)}: {term.isExcluded ? "Не участвует" : `${term.storePercent}%`}
                  </p>
                )) : <p className={styles.hint}>Запрос к обсуждению, без числовых условий.</p>}
              </div>
            </details>
            <div className={styles.inviteShare} data-testid="partner-direct-invite-share">
              <div className={styles.inviteShareBlock}>
                <h4 className={styles.inviteShareTitle}>Партнёр получит уведомление</h4>
                <p className={styles.inviteShareHint}>
                  В кабинете RemCard, а также в MAX или Telegram, если мессенджер подключён в его
                  профиле. Принять приглашение он сможет в разделе «Партнёры» → «Входящие».
                </p>
              </div>
              <div className={styles.inviteShareBlock}>
                <h4 className={styles.inviteShareTitle}>
                  {sent.requestWithTerms ? "Отправьте ссылку сами" : "Знаете партнёра лично?"}
                </h4>
                <p className={styles.inviteShareHint}>
                  {sent.requestWithTerms
                    ? "Скопируйте готовый текст и вставьте в мессенджер — в нём уже есть ссылка на запрос."
                    : "Отправьте ему то же предложение сами: скопируйте готовый текст и вставьте в мессенджер."}
                </p>
              </div>
              <label className={styles.inviteShareField} htmlFor={`${headingId}-share-text`}>
                <span>Готовый текст</span>
                <textarea
                  id={`${headingId}-share-text`}
                  ref={shareTextareaRef}
                  className={styles.inviteShareTextarea}
                  readOnly
                  rows={8}
                  value={shareText}
                  data-testid="partner-direct-invite-share-text"
                />
              </label>
              <Button
                type="button"
                className={styles.inviteShareCopy}
                onClick={() => void copyShareText()}
                data-testid="partner-direct-invite-copy-text"
              >
                Скопировать текст
              </Button>
              {shareStatus ? (
                <p
                  className={styles.inviteShareStatus}
                  role="status"
                  data-testid="partner-direct-invite-share-status"
                >
                  {shareStatus}
                </p>
              ) : null}
            </div>
            <Button type="button" onClick={onClose}>Назад к поиску</Button>
          </section>
        ) : (
        <>
        {directional && directionContextLine ? (
          <div className={styles.directionContext} data-testid="partner-invite-direction-context">
            <p className={styles.contextLine}>{directionContextLine}</p>
            <p className={styles.hint}>
              {issuerWithTerms ? REQUEST_WITH_TERMS_HINT : INVITE_DIRECTION_ONLY_HINT}
            </p>
          </div>
        ) : (
          <div
            className={`${styles.targetSummary} ${styles.targetSummaryCompact}`}
            data-testid="partner-direct-invite-target"
          >
            <strong>{partnerTitle(target)}</strong>
            {targetMeta ? <span>{targetMeta}</span> : null}
            {directions ? <span>{directions}</span> : null}
          </div>
        )}
        {directional && !direction ? (
          <p className={styles.error} role="alert" data-testid="partner-invite-direction-blocked">
            Оба направления с этим партнёром уже есть. Откройте партнёрство в списке, чтобы изменить условия.
          </p>
        ) : null}
        {(agentCooperationRequest || (issuerRequest && !issuerWithTerms)) &&
        (showPublishedTerms || (issuerRequest && !issuerWithTerms)) ? (
          <FindDirectoryDetailAgentTermsAccordion
            partnerUserId={target.id}
            snapshot={publishedTermsSnapshot}
            title={
              issuerRequest && !issuerWithTerms
                ? "Опубликованные условия партнёра (только просмотр)"
                : undefined
            }
          />
        ) : null}
        {!directional || (issuerRequest && !issuerWithTerms) || agentCooperationRequest ? (
          <p className={styles.hint}>
            {issuerRequest && !issuerWithTerms
              ? "Условия получения задаёт сам партнёр: ставки и ограничения вы не редактируете. Он подтвердит их, когда ответит на запрос. Опубликованные условия не являются персональной договорённостью."
              : agentCooperationRequest
                ? "Общие условия не являются персональной договорённостью. Числовые ставки указывает принимающий партнёр в персональном предложении."
                : "Укажите процент по каждой категории. Партнёр увидит эти условия перед принятием приглашения."}
          </p>
        ) : null}

        <form
          className={
            directional && (!issuerRequest || issuerWithTerms)
              ? styles.invitationForm
              : styles.fields
          }
          onSubmit={(event) => { event.preventDefault(); void submit(); }}
        >
        <fieldset className={styles.fields} disabled={sending || busy}>
        {resolved.blockedReason ? (
          <p className={styles.error} role="alert">
            {resolved.blockedReason}
          </p>
        ) : null}

        {!agentCooperationRequest &&
        (!issuerRequest || issuerWithTerms) &&
        !resolved.blockedReason &&
        resolved.categories.length === 0 ? (
          <WorkingDirectionsRequiredNotice
            returnTo="/partners"
            testId="partner-invite-directions-required"
          />
        ) : null}

        {showOfferFields ? (
          <div className={styles.tiles} data-testid="partner-invite-offer-tiles">
            <label className={styles.tile}>
              <span className={styles.tileEyebrow}>Срок, дней</span>
              <span className={styles.tileNumber}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={3650}
                  step={1}
                  required
                  value={offer.validityDays}
                  aria-label="Срок скидки, дней"
                  aria-invalid={offerFieldError === "validityDays" || undefined}
                  onChange={(event) => editOffer({ validityDays: event.target.value })}
                />
              </span>
              {offerFieldError === "validityDays" ? (
                <span className={styles.fieldError}>{form.error}</span>
              ) : null}
            </label>
            <label className={styles.tile}>
              <span className={styles.tileEyebrow}>Покупок</span>
              <span className={styles.tileNumber}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={10000}
                  step={1}
                  required
                  value={offer.purchaseLimit}
                  aria-label="Количество покупок"
                  aria-invalid={offerFieldError === "purchaseLimit" || undefined}
                  onChange={(event) => editOffer({ purchaseLimit: event.target.value })}
                />
              </span>
              {offerFieldError === "purchaseLimit" ? (
                <span className={styles.fieldError}>{form.error}</span>
              ) : null}
            </label>
          </div>
        ) : null}

        {showRates ? (
          <section className={styles.ratesBlock} data-testid="partner-invite-published-terms">
            <div className={styles.ratesHead}>
              <span className={styles.ratesTitle}>Процент по категориям</span>
              <small className={styles.ratesHint}>скидка клиенту + бонус партнёру</small>
            </div>
            <div className={styles.categoryRates}>
              {form.rows.map((row, index) => {
                const label = categoryLabel(row.category);
                const percentId = `invite-percent-${index}-${row.category.replace(/[^A-Za-z0-9_-]/g, "_")}`;
                return (
                  <div
                    key={row.category}
                    className={styles.categoryCard}
                    data-excluded={row.excluded ? "true" : "false"}
                    data-included={row.excluded ? undefined : "true"}
                  >
                    <div className={styles.categoryHead}>
                      <span className={styles.categoryName}>{label}</span>
                      <label className={styles.excludeToggle}>
                        <input
                          type="checkbox"
                          checked={row.excluded}
                          aria-label={`${label}: Исключить`}
                          onChange={(event) =>
                            editForm({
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
                              editForm({ type: "set_percent", index, percent: event.target.value })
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
          </section>
        ) : null}

        {showOfferFields ? (
          <details className={styles.restrictions} data-testid="partner-invite-restrictions">
            <summary>Ограничения</summary>
            <div className={styles.restrictionsBody}>
              <label className={styles.restrictionField}>
                <span>Покупка от, ₽</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={offer.minimumPurchase}
                  aria-label="Покупка от, ₽"
                  aria-invalid={offerFieldError === "minimumPurchase" || undefined}
                  onChange={(event) => editOffer({ minimumPurchase: event.target.value })}
                />
                {offerFieldError === "minimumPurchase" ? (
                  <span className={styles.fieldError}>{form.error}</span>
                ) : null}
              </label>
              <label className={styles.restrictionCheck}>
                <input
                  type="checkbox"
                  checked={offer.promotionsCompatible}
                  onChange={(event) => editOffer({ promotionsCompatible: event.target.checked })}
                />
                <b>Суммируется с другими скидками</b>
              </label>
              <label className={styles.restrictionField}>
                <span>Исключения</span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={offer.exclusionsText}
                  aria-label="Исключения"
                  aria-invalid={offerFieldError === "exclusionsText" || undefined}
                  onChange={(event) => editOffer({ exclusionsText: event.target.value })}
                />
                {offerFieldError === "exclusionsText" ? (
                  <span className={styles.fieldError}>{form.error}</span>
                ) : null}
              </label>
            </div>
          </details>
        ) : null}

        <TextAreaField
          label={
            agentCooperationRequest
              ? "Предмет сотрудничества / интересующие товары или услуги"
              : "Комментарий к приглашению"
          }
          value={form.note}
          maxLength={directional ? INVITE_NOTE_MAX_LENGTH : undefined}
          onChange={(event) => editForm({ type: "set_note", note: event.target.value })}
          hint={agentCooperationRequest ? "Обязательно для запроса без процентов" : "Необязательно"}
        />
        </fieldset>

        {form.error ? (
          <div
            ref={inviteErrorRef}
            className={styles.error}
            role="alert"
            aria-live="assertive"
            tabIndex={-1}
            data-testid="partner-invite-error"
          >
            <p>{form.error}</p>
            {form.error === PARTNERSHIP_ALREADY_EXISTS_GUIDANCE ? (
              <div className={styles.actions} data-testid="partner-invite-already-exists-actions">
                <Button
                  type="button"
                  data-testid="partner-invite-open-partnership"
                  disabled={!existingPartnershipId}
                  onClick={() => {
                    if (!existingPartnershipId) return;
                    onClose();
                    router.push(`/partners?terms=${encodeURIComponent(existingPartnershipId)}`);
                  }}
                >
                  Открыть партнёрство
                </Button>
                {directionOptions.some((option) => option.value !== direction) ? (
                  <Button
                    type="button"
                    variant="secondary"
                    data-testid="partner-invite-pick-other-direction"
                    onClick={() => {
                      const other = directionOptions.find((option) => option.value !== direction);
                      if (!other) return;
                      if (direction === "INVITER_RECEIVES") {
                        receivingDraftRef.current = form;
                      }
                      setDirection(other.value);
                      setExistingPartnershipId(null);
                      dispatch({ type: "set_error", error: "" });
                    }}
                  >
                    Выбрать другое направление
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    data-testid="partner-invite-pick-other-direction"
                    onClick={onClose}
                  >
                    Выбрать другое направление
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={styles.actions}>
          <Button
            type="submit"
            disabled={
              busy ||
              sending ||
              Boolean(resolved.blockedReason) ||
              (directional && !direction) ||
              (!agentCooperationRequest &&
                (!issuerRequest || issuerWithTerms) &&
                resolved.categories.length === 0)
            }
          >
            {submitLabel}
          </Button>
          <Button ref={cancelRef} className={styles.cancel} type="button" variant="secondary" disabled={sending || busy} onClick={requestClose}>
            Отмена
          </Button>
        </div>
        </form>
        </>
        )}
      </div>
      {discardOpen ? (
        <PartnerCooperationConfirmDialog
          open
          testId="partner-invite-discard-confirm"
          title="Закрыть без сохранения?"
          body="Черновик приглашения будет потерян."
          confirmLabel="Продолжить редактирование"
          dismissLabel="Закрыть без сохранения"
          safeAction="confirm"
          onConfirm={() => {
            setDiscardOpen(false);
            requestAnimationFrame(() => cancelRef.current?.focus({ preventScroll: true }));
          }}
          onDismiss={() => {
            setDiscardOpen(false);
            closeCallback.current();
          }}
        />
      ) : null}
    </div>
  );
}
