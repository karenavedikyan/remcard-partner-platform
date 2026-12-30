"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { doorCalculatorFeatureVisible } from "@/lib/door-calculator/access";
import type { DoorWizardState } from "@/components/doorCalculator/useDoorWizard";
import {
  clearDoorWizardSession,
  readDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import {
  fetchOrganizationDoorQuote,
  postOrganizationDoorQuote,
  probeOrganizationDoorQuotes,
} from "@/lib/organization-door-quotes/api";
import { initialLkQuotesVisibleFromMemory } from "@/lib/organization-door-quotes/lk-page-memory";
import {
  DOOR_QUOTE_LOAD_ERROR_MESSAGE,
  DOOR_QUOTE_SAVE_ERROR_MESSAGE,
  doorQuoteLockedFlashMessage,
  doorQuoteSavedFlashMessage,
  resolveDoorQuoteClient,
  writeDoorQuoteClientsFlash,
} from "@/lib/organization-door-quotes/copy";
import {
  clearDoorQuoteSessionKeys,
  readDoorQuoteActiveId,
  readDoorQuoteBoundAppealId,
  readDoorQuoteBoundClient,
  writeDoorQuoteActiveId,
  writeDoorQuoteBoundAppealId,
  writeDoorQuoteBoundClient,
} from "@/lib/organization-door-quotes/quote-id-session";
import type { DoorCalcAttachOrder } from "@/lib/door-calculator/order-attach";
import type { OrganizationDoorQuoteStatus } from "@/lib/organization-door-quotes/types";
import { doorOrderCalcAddedFlash } from "@/lib/organization-door-quotes/order-logic";
import {
  buildDoorQuoteSaveBody,
  doorQuotePersistId,
  draftQuoteStateSignature,
  parseDoorWizardSessionState,
} from "@/lib/organization-door-quotes/wizard-state";
import type { DoorQuoteStateCrewTaskRef } from "@/lib/organization-door-quotes/quote-crew-lines";
import type { DoorQuoteStateCrewLine } from "@/lib/organization-door-quotes/quote-crew-lines";
import type { DoorQuoteStatePurchaseLine } from "@/lib/organization-door-purchases/quote-purchase-lines";

type Context = "lk" | "site";

const DRAFT_DEBOUNCE_MS = 600;

type SaveJobInput = {
  sent: boolean;
  draft: boolean;
  clientOverride?: string;
  navigate: boolean;
  useSavingUi: boolean;
  /** Только кнопка «В заказ № N»: id заказа без записи в сессию калькулятора. */
  orderAttachId?: string | null;
};

type SaveJob = SaveJobInput & {
  epoch: number;
  snapshot: DoorWizardSessionPayload;
  total: number;
  quoteIdAtSend: string | null;
  boundClientAtSend: string | null;
  quoteStatusAtSend: OrganizationDoorQuoteStatus | null;
  appealIdAtSend: string | null;
  purchaseLinesAtSend: DoorQuoteStatePurchaseLine[] | null;
  crewLinesAtSend: DoorQuoteStateCrewLine[] | null;
  crewTaskAtSend: DoorQuoteStateCrewTaskRef | null;
};

function isReloadNavigation(): boolean {
  if (typeof performance === "undefined") return false;
  const entry = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  return entry?.type === "reload";
}

function canAutoDraftQuote(
  quoteStatus: OrganizationDoorQuoteStatus | null,
  quoteId: string | null,
): boolean {
  if (quoteStatus === "draft") return true;
  if (quoteStatus === null && !quoteId) return true;
  return false;
}

export function useDoorCalculatorQuotes(
  w: DoorWizardState,
  context: Context,
  initialQuoteId: string | null,
  opts?: {
    onDraftSaved?: () => void;
    startNewFromUrl?: boolean;
    initialAppealId?: string | null;
    initialAppealClient?: string | null;
    attachOrder?: DoorCalcAttachOrder | null;
    onAttachOrderSaved?: (orderNo: number) => void;
    getPurchaseLinesForSave?: () => DoorQuoteStatePurchaseLine[] | null;
    getCrewLinesForSave?: () => DoorQuoteStateCrewLine[] | null;
    getCrewTaskForSave?: () => DoorQuoteStateCrewTaskRef | null;
    onQuoteStateHydrated?: (quoteId: string, state: Record<string, unknown>) => void;
    /** Сериализованные purchaseLines / crewLines / crewTask — вне снимка сессии, но в автосохранении черновика. */
    draftExtrasSig?: string | null;
  },
) {
  const router = useRouter();
  const presentation = useCabinetPresentation();
  const doorQuotesDeskInCalculator =
    context === "lk" && presentation != null && doorCalculatorFeatureVisible(presentation);
  const { buildSessionSnapshot, grandTotal, obj, applySessionSnapshot, resetWizard, setObj, step } = w;
  const [quotesVisible, setQuotesVisible] = useState(
    () => context === "lk" && initialLkQuotesVisibleFromMemory(),
  );
  const [quoteId, setQuoteId] = useState<string | null>(() =>
    context === "lk" && !opts?.startNewFromUrl ? readDoorQuoteActiveId() : null,
  );
  const [quoteStatus, setQuoteStatus] = useState<OrganizationDoorQuoteStatus | null>(null);
  const [boundClient, setBoundClient] = useState<string | null>(() =>
    context === "lk" && !opts?.startNewFromUrl ? readDoorQuoteBoundClient() : null,
  );
  const [boundAppealId, setBoundAppealId] = useState<string | null>(() =>
    context === "lk" && !opts?.startNewFromUrl ? readDoorQuoteBoundAppealId() : null,
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialQuoteLoadPending, setInitialQuoteLoadPending] = useState(
    () => context === "lk" && Boolean(initialQuoteId),
  );

  const quoteIdRef = useRef<string | null>(quoteId);
  const quoteStatusRef = useRef<OrganizationDoorQuoteStatus | null>(quoteStatus);
  const boundClientRef = useRef<string | null>(boundClient);
  const boundAppealIdRef = useRef<string | null>(boundAppealId);
  const loadedQuoteRef = useRef<string | null>(null);
  const statusHydratedRef = useRef<string | null>(null);
  const draftSigRef = useRef<string | null>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftSuppressedRef = useRef(false);
  const draftSigBaselineRef = useRef<string | null>(null);
  const queueTailRef = useRef<Promise<unknown>>(Promise.resolve());
  const saveEpochRef = useRef(0);
  const grandTotalRef = useRef(grandTotal);
  const prevInitialQuoteIdRef = useRef<string | null | undefined>(undefined);
  const prevStepRef = useRef(step);
  const [step4Reached, setStep4Reached] = useState(() => step >= 4);
  const reloadStep4DraftRef = useRef(
    !opts?.startNewFromUrl &&
      context === "lk" &&
      isReloadNavigation() &&
      (readDoorWizardSession()?.step ?? 0) >= 4,
  );
  const startNewFromUrlRef = useRef(Boolean(opts?.startNewFromUrl));
  const attachOrderRef = useRef<DoorCalcAttachOrder | null>(opts?.attachOrder ?? null);
  const prevAttachOrderIdRef = useRef<string | null>(null);

  useEffect(() => {
    attachOrderRef.current = opts?.attachOrder ?? null;
  }, [opts?.attachOrder]);

  quoteIdRef.current = quoteId;
  quoteStatusRef.current = quoteStatus;
  boundClientRef.current = boundClient;
  boundAppealIdRef.current = boundAppealId;
  grandTotalRef.current = grandTotal;

  const applySessionSnapshotRef = useRef(applySessionSnapshot);
  applySessionSnapshotRef.current = applySessionSnapshot;
  const buildSessionSnapshotRef = useRef(buildSessionSnapshot);
  buildSessionSnapshotRef.current = buildSessionSnapshot;
  const getPurchaseLinesForSaveRef = useRef(opts?.getPurchaseLinesForSave);
  getPurchaseLinesForSaveRef.current = opts?.getPurchaseLinesForSave;
  const getCrewLinesForSaveRef = useRef(opts?.getCrewLinesForSave);
  getCrewLinesForSaveRef.current = opts?.getCrewLinesForSave;
  const getCrewTaskForSaveRef = useRef(opts?.getCrewTaskForSave);
  getCrewTaskForSaveRef.current = opts?.getCrewTaskForSave;
  const onQuoteStateHydratedRef = useRef(opts?.onQuoteStateHydrated);
  onQuoteStateHydratedRef.current = opts?.onQuoteStateHydrated;

  const draftSigNow = useCallback(() => {
    const base = draftQuoteStateSignature(
      buildSessionSnapshotRef.current(),
      grandTotalRef.current,
    );
    const purchase = getPurchaseLinesForSaveRef.current?.() ?? null;
    const crew = getCrewLinesForSaveRef.current?.() ?? null;
    const crewTask = getCrewTaskForSaveRef.current?.() ?? null;
    if (purchase === null && crew === null && crewTask === null) return base;
    return `${base}\0${JSON.stringify({ purchase, crew, crewTask })}`;
  }, []);

  const invalidateSaveQueue = useCallback(() => {
    saveEpochRef.current += 1;
    queueTailRef.current = Promise.resolve();
  }, []);

  const packSaveJob = useCallback((input: SaveJobInput): SaveJob => {
    return {
      ...input,
      epoch: saveEpochRef.current,
      snapshot: buildSessionSnapshotRef.current(),
      total: grandTotalRef.current,
      quoteIdAtSend: quoteIdRef.current,
      boundClientAtSend: boundClientRef.current,
      quoteStatusAtSend: quoteStatusRef.current,
      appealIdAtSend: boundAppealIdRef.current,
      purchaseLinesAtSend: getPurchaseLinesForSaveRef.current?.() ?? null,
      crewLinesAtSend: getCrewLinesForSaveRef.current?.() ?? null,
      crewTaskAtSend: getCrewTaskForSaveRef.current?.() ?? null,
    };
  }, []);

  useEffect(() => {
    if (step === 4 && prevStepRef.current !== 4) {
      setStep4Reached(true);
    }
    prevStepRef.current = step;
  }, [step]);

  const clearDraftTimer = useCallback(() => {
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = null;
  }, []);

  const clearOrderAttachQuoteBinding = useCallback(() => {
    invalidateSaveQueue();
    quoteIdRef.current = null;
    quoteStatusRef.current = null;
    boundClientRef.current = null;
    boundAppealIdRef.current = null;
    setQuoteId(null);
    setQuoteStatus(null);
    setBoundClient(null);
    setBoundAppealId(null);
    clearDoorQuoteSessionKeys();
    loadedQuoteRef.current = null;
    statusHydratedRef.current = null;
    draftSigRef.current = null;
    draftSigBaselineRef.current = null;
    setStep4Reached(false);
    reloadStep4DraftRef.current = false;
    draftSuppressedRef.current = false;
  }, [invalidateSaveQueue]);

  const beginOrderAttach = useCallback(
    (_attach: DoorCalcAttachOrder) => {
      clearDraftTimer();
      invalidateSaveQueue();
      clearDoorWizardSession();
      clearDoorQuoteSessionKeys();
      resetWizard();
      draftSuppressedRef.current = true;
      quoteIdRef.current = null;
      quoteStatusRef.current = null;
      boundClientRef.current = null;
      boundAppealIdRef.current = null;
      setQuoteId(null);
      setQuoteStatus(null);
      setBoundClient(null);
      setBoundAppealId(null);
      loadedQuoteRef.current = null;
      statusHydratedRef.current = null;
      setStep4Reached(false);
      reloadStep4DraftRef.current = false;
      setInitialQuoteLoadPending(false);
      setSaveError(null);
    },
    [clearDraftTimer, invalidateSaveQueue, resetWizard],
  );

  useLayoutEffect(() => {
    const attach = opts?.attachOrder ?? null;
    const attachId = attach?.id ?? null;
    const prevId = prevAttachOrderIdRef.current;

    if (prevId && !attachId) {
      clearOrderAttachQuoteBinding();
    } else if (attach && attachId !== prevId) {
      beginOrderAttach(attach);
    }

    prevAttachOrderIdRef.current = attachId;
  }, [
    opts?.attachOrder,
    opts?.attachOrder?.id,
    beginOrderAttach,
    clearOrderAttachQuoteBinding,
  ]);

  const draftBlockedByHydration = Boolean(quoteId) && quoteStatus === null;

  useEffect(() => {
    if (!quoteId) {
      draftSigBaselineRef.current = null;
      return;
    }
    if (draftBlockedByHydration) return;
    const baseline = `${quoteId}\0${quoteStatus ?? ""}`;
    if (draftSigBaselineRef.current === baseline) return;
    draftSigBaselineRef.current = baseline;
    draftSigRef.current = draftSigNow();
  }, [quoteId, quoteStatus, draftBlockedByHydration, grandTotal, draftSigNow]);

  const draftEligible =
    context === "lk" &&
    quotesVisible &&
    !attachOrderRef.current &&
    canAutoDraftQuote(quoteStatus, quoteId) &&
    !draftSuppressedRef.current &&
    !draftBlockedByHydration;

  const mayScheduleDraft =
    draftEligible &&
    step === 4 &&
    (step4Reached ||
      reloadStep4DraftRef.current ||
      (quoteStatus === "draft" && quoteId !== null));

  useEffect(() => {
    if (context !== "lk") {
      setQuotesVisible(false);
      return;
    }
    let cancelled = false;
    void probeOrganizationDoorQuotes().then((probe) => {
      if (cancelled) return;
      setQuotesVisible(probe === "allowed");
    });
    return () => {
      cancelled = true;
    };
  }, [context]);

  const syncPersistedQuote = useCallback(
    (item: {
      id: string;
      client: string;
      status: OrganizationDoorQuoteStatus;
      appealId?: string | null;
    }) => {
      quoteIdRef.current = item.id;
      quoteStatusRef.current = item.status;
      boundClientRef.current = item.client;
      setQuoteId(item.id);
      setQuoteStatus(item.status);
      setBoundClient(item.client);
      writeDoorQuoteActiveId(item.id);
      writeDoorQuoteBoundClient(item.client);
      const appeal = item.appealId?.trim() || null;
      boundAppealIdRef.current = appeal;
      setBoundAppealId(appeal);
      writeDoorQuoteBoundAppealId(appeal);
    },
    [],
  );

  useEffect(() => {
    if (prevInitialQuoteIdRef.current === undefined) {
      prevInitialQuoteIdRef.current = initialQuoteId;
      return;
    }
    if (prevInitialQuoteIdRef.current !== initialQuoteId) {
      prevInitialQuoteIdRef.current = initialQuoteId;
      invalidateSaveQueue();
      loadedQuoteRef.current = null;
    }
  }, [initialQuoteId, invalidateSaveQueue]);

  useEffect(() => {
    if (context !== "lk" || !initialQuoteId) {
      setInitialQuoteLoadPending(false);
      return;
    }
    if (loadedQuoteRef.current === initialQuoteId) {
      setInitialQuoteLoadPending(false);
      return;
    }
    let cancelled = false;
    setInitialQuoteLoadPending(true);
    setLoadError(null);
    void fetchOrganizationDoorQuote(initialQuoteId)
      .then((res) => {
        if (cancelled) return;
        const session = parseDoorWizardSessionState(res.item.state);
        if (!session) {
          setLoadError(DOOR_QUOTE_LOAD_ERROR_MESSAGE);
          setInitialQuoteLoadPending(false);
          return;
        }
        const applied = { ...session, step: 4 as const };
        applySessionSnapshotRef.current(applied);
        onQuoteStateHydratedRef.current?.(initialQuoteId, res.item.state);
        syncPersistedQuote(res.item);
        loadedQuoteRef.current = initialQuoteId;
        statusHydratedRef.current = initialQuoteId;
        if (res.item.status === "draft") setStep4Reached(true);
        setInitialQuoteLoadPending(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(DOOR_QUOTE_LOAD_ERROR_MESSAGE);
        setInitialQuoteLoadPending(false);
      });
    return () => {
      cancelled = true;
    };
  }, [context, initialQuoteId, syncPersistedQuote]);

  useEffect(() => {
    if (context !== "lk") return;
    const id = quoteIdRef.current;
    if (!id || quoteStatusRef.current !== null) return;
    if (initialQuoteId === id && loadedQuoteRef.current === id) return;
    if (statusHydratedRef.current === id) return;
    let cancelled = false;
    statusHydratedRef.current = id;
    void fetchOrganizationDoorQuote(id)
      .then((res) => {
        if (cancelled) return;
        syncPersistedQuote(res.item);
        draftSigRef.current = draftSigNow();
        if (res.item.status === "draft") setStep4Reached(true);
      })
      .catch(() => {
        if (cancelled) return;
        statusHydratedRef.current = null;
      });
    return () => {
      cancelled = true;
    };
  }, [context, quoteId, initialQuoteId, grandTotal, syncPersistedQuote, draftSigNow]);

  const finishAfterSave = useCallback(
    (locked: boolean, orderNo: number | null) => {
      const attach = attachOrderRef.current;
      if (attach && orderNo != null && !locked) {
        writeDoorQuoteClientsFlash({
          tab: "orders",
          message: doorOrderCalcAddedFlash(orderNo),
        });
        opts?.onAttachOrderSaved?.(orderNo);
        router.push(
          doorQuotesDeskInCalculator ? "/doors-calculator?tab=orders" : "/clients?tab=orders",
        );
        return;
      }
      if (locked && orderNo != null) {
        writeDoorQuoteClientsFlash({
          tab: "orders",
          message: doorQuoteLockedFlashMessage(orderNo),
        });
        router.push(
          doorQuotesDeskInCalculator ? "/doors-calculator?tab=orders" : "/clients?tab=orders",
        );
        return;
      }
      writeDoorQuoteClientsFlash({
        tab: doorQuotesDeskInCalculator ? "calc" : "quotes",
        message: doorQuoteSavedFlashMessage(),
      });
      router.push(
        doorQuotesDeskInCalculator ? "/doors-calculator" : "/clients?tab=quotes",
      );
    },
    [router, doorQuotesDeskInCalculator, opts],
  );

  const applySavedItem = useCallback(
    (job: SaveJob, item: { id: string; client: string; status: OrganizationDoorQuoteStatus }) => {
      if (job.epoch !== saveEpochRef.current) return;
      syncPersistedQuote(item);
    },
    [syncPersistedQuote],
  );

  const postOnce = useCallback(async (job: SaveJob, liveSession: boolean) => {
    const session = liveSession ? buildSessionSnapshotRef.current() : job.snapshot;
    const total = liveSession ? grandTotalRef.current : job.total;
    const sameEpoch = job.epoch === saveEpochRef.current;
    const client =
      (job.clientOverride ?? "").trim() || resolveDoorQuoteClient(session.obj);
    const persistId = job.orderAttachId
      ? job.orderAttachId
      : doorQuotePersistId(
          sameEpoch ? quoteIdRef.current ?? job.quoteIdAtSend : job.quoteIdAtSend,
          sameEpoch ? boundClientRef.current ?? job.boundClientAtSend : job.boundClientAtSend,
          client,
          sameEpoch ? quoteStatusRef.current ?? job.quoteStatusAtSend : job.quoteStatusAtSend,
        );
    const appealIdLive = boundAppealIdRef.current ?? job.appealIdAtSend;
    const body = buildDoorQuoteSaveBody({
      id: persistId,
      appealId: sameEpoch ? appealIdLive : job.appealIdAtSend,
      session,
      grandTotal: total,
      sent: job.sent,
      draft: job.draft,
      clientOverride: job.clientOverride,
      purchaseLines: liveSession
        ? getPurchaseLinesForSaveRef.current?.() ?? job.purchaseLinesAtSend
        : job.purchaseLinesAtSend,
      crewLines: liveSession
        ? getCrewLinesForSaveRef.current?.() ?? job.crewLinesAtSend
        : job.crewLinesAtSend,
      crewTask: liveSession
        ? getCrewTaskForSaveRef.current?.() ?? job.crewTaskAtSend
        : job.crewTaskAtSend,
    });
    return postOrganizationDoorQuote(body);
  }, []);

  const executeSaveJob = useCallback(
    async (job: SaveJob): Promise<{ id: string | null; ok: boolean }> => {
      if (context !== "lk") return { id: quoteIdRef.current, ok: false };
      if (job.epoch !== saveEpochRef.current) {
        return { ok: false, id: null };
      }
      if (job.useSavingUi) setSaving(true);
      setSaveError(null);
      const hadDialog = dialogOpen;

      try {
        if (job.draft) {
          while (true) {
            if (job.epoch !== saveEpochRef.current) {
              return { ok: false, id: null };
            }
            const sig = draftSigNow();
            if (draftSigRef.current === sig && quoteIdRef.current) {
              return { ok: true, id: quoteIdRef.current };
            }
            try {
              const res = await postOnce(job, true);
              if (job.epoch !== saveEpochRef.current) {
                return { ok: false, id: null };
              }
              applySavedItem(job, res.item);
              draftSigRef.current = sig;
              opts?.onDraftSaved?.();
            } catch {
              return { ok: false, id: quoteIdRef.current };
            }
            const afterSig = draftSigNow();
            if (afterSig === sig) {
              return { ok: true, id: quoteIdRef.current };
            }
          }
        }

        try {
          const res = await postOnce(job, false);
          if (job.epoch !== saveEpochRef.current) {
            return { ok: false, id: null };
          }
          applySavedItem(job, res.item);
          draftSigRef.current = draftSigNow();
          setDialogOpen(false);
          if (job.navigate) finishAfterSave(res.locked, res.item.orderNo);
          return { ok: true, id: res.item.id };
        } catch {
          if (job.epoch === saveEpochRef.current) {
            setSaveError(DOOR_QUOTE_SAVE_ERROR_MESSAGE);
            if (hadDialog) setDialogOpen(true);
          }
          return { ok: false, id: quoteIdRef.current };
        }
      } finally {
        if (job.useSavingUi) setSaving(false);
      }
    },
    [context, dialogOpen, postOnce, applySavedItem, finishAfterSave, opts, draftSigNow],
  );

  const enqueueSave = useCallback(
    (input: SaveJobInput) => {
      clearDraftTimer();
      if (!input.draft) draftSuppressedRef.current = true;
      const job = packSaveJob(input);
      const run = () =>
        executeSaveJob(job).finally(() => {
          if (!job.draft) draftSuppressedRef.current = false;
        });
      const next = queueTailRef.current.then(run, run);
      queueTailRef.current = next.catch(() => {});
      return next;
    },
    [clearDraftTimer, executeSaveJob, packSaveJob],
  );

  const saveDraftNow = useCallback(() => {
    if (!mayScheduleDraft) return;
    return enqueueSave({
      sent: false,
      draft: true,
      navigate: false,
      useSavingUi: false,
    });
  }, [mayScheduleDraft, enqueueSave]);

  const baseSessionSig = draftQuoteStateSignature(buildSessionSnapshot(), grandTotal);
  const draftScheduleSig =
    opts?.draftExtrasSig != null && opts.draftExtrasSig !== ""
      ? `${baseSessionSig}\0${opts.draftExtrasSig}`
      : baseSessionSig;

  useEffect(() => {
    if (!mayScheduleDraft) return;
    if (draftSigRef.current === draftScheduleSig && quoteIdRef.current) return;
    clearDraftTimer();
    draftTimerRef.current = setTimeout(() => {
      void saveDraftNow();
    }, DRAFT_DEBOUNCE_MS);
    return clearDraftTimer;
  }, [mayScheduleDraft, draftScheduleSig, quoteId, saveDraftNow, clearDraftTimer]);

  const saveQuote = useCallback(
    (input: {
      sent: boolean;
      clientOverride?: string;
      navigate: boolean;
      orderAttachId?: string | null;
    }) =>
      enqueueSave({
        sent: input.sent,
        draft: false,
        clientOverride: input.clientOverride,
        navigate: input.navigate,
        useSavingUi: true,
        orderAttachId: input.orderAttachId ?? null,
      }),
    [enqueueSave],
  );

  const onQuoteClick = useCallback(() => {
    clearDraftTimer();
    setSaveError(null);
    orderAttachDialogIdRef.current = null;
    const client = resolveDoorQuoteClient(obj);
    if (client) {
      void saveQuote({ sent: false, navigate: true });
      return;
    }
    setDialogOpen(true);
  }, [obj, saveQuote, clearDraftTimer]);

  const onQuoteDialogSave = useCallback(
    (client: string) => {
      clearDraftTimer();
      void saveQuote({ sent: false, clientOverride: client, navigate: true });
    },
    [saveQuote, clearDraftTimer],
  );

  const onOfferPdfClick = useCallback(() => {
    // Расчёт для заказа сохраняет только «В заказ № N», иначе PDF заводит лишний просчёт.
    if (attachOrderRef.current) return;
    const client = resolveDoorQuoteClient(obj);
    if (!client || !quotesVisible) return;
    clearDraftTimer();
    void saveQuote({ sent: true, navigate: false });
  }, [obj, quotesVisible, saveQuote, clearDraftTimer]);

  const persistClientQuote = useCallback(
    async (clientOverride: string): Promise<string | null> => {
      clearDraftTimer();
      setSaveError(null);
      const res = await enqueueSave({
        sent: true,
        draft: false,
        clientOverride,
        navigate: false,
        useSavingUi: true,
      });
      return res.ok ? res.id : null;
    },
    [clearDraftTimer, enqueueSave],
  );

  const persistColleagueQuote = useCallback(async (): Promise<string | null> => {
    clearDraftTimer();
    setSaveError(null);
    const hasClient = Boolean(resolveDoorQuoteClient(obj));
    const res = await enqueueSave({
      sent: false,
      draft: !hasClient,
      navigate: false,
      useSavingUi: true,
    });
    return res.ok ? res.id : null;
  }, [clearDraftTimer, enqueueSave, obj]);

  const markColleagueShared = useCallback(() => {
    setQuoteStatus("peer");
  }, []);

  const onOrderAttachClick = useCallback(() => {
    const attachId = attachOrderRef.current?.id;
    if (!attachId) return;
    clearDraftTimer();
    setSaveError(null);
    const client = resolveDoorQuoteClient(obj);
    if (client) {
      void saveQuote({ sent: false, navigate: true, orderAttachId: attachId });
      return;
    }
    orderAttachDialogIdRef.current = attachId;
    setDialogOpen(true);
  }, [obj, saveQuote, clearDraftTimer]);

  const orderAttachDialogIdRef = useRef<string | null>(null);

  const onOrderAttachDialogSave = useCallback(
    (client: string) => {
      const attachId = orderAttachDialogIdRef.current;
      if (!attachId) return;
      clearDraftTimer();
      void saveQuote({
        sent: false,
        clientOverride: client,
        navigate: true,
        orderAttachId: attachId,
      });
    },
    [saveQuote, clearDraftTimer],
  );

  const startNewQuote = useCallback(() => {
    clearDraftTimer();
    invalidateSaveQueue();
    clearDoorWizardSession();
    quoteIdRef.current = null;
    quoteStatusRef.current = null;
    boundClientRef.current = null;
    boundAppealIdRef.current = null;
    setQuoteId(null);
    setQuoteStatus(null);
    setBoundClient(null);
    setBoundAppealId(null);
    writeDoorQuoteBoundAppealId(null);
    loadedQuoteRef.current = null;
    statusHydratedRef.current = null;
    draftSigRef.current = null;
    draftSigBaselineRef.current = null;
    setStep4Reached(false);
    reloadStep4DraftRef.current = false;
    draftSuppressedRef.current = false;
    setSaveError(null);
    setLoadError(null);
    resetWizard();
    router.replace("/doors-calculator");
  }, [resetWizard, router, clearDraftTimer, invalidateSaveQueue]);

  useLayoutEffect(() => {
    if (!startNewFromUrlRef.current) return;
    startNewFromUrlRef.current = false;
    const appealId = opts?.initialAppealId?.trim() || null;
    const appealClient = opts?.initialAppealClient?.trim() || "";
    startNewQuote();
    if (appealId) {
      writeDoorQuoteBoundAppealId(appealId);
      boundAppealIdRef.current = appealId;
      setBoundAppealId(appealId);
    }
    if (appealClient) {
      setObj({ client: appealClient, phone: "", address: "" });
      writeDoorQuoteBoundClient(appealClient);
      boundClientRef.current = appealClient;
      setBoundClient(appealClient);
    }
  }, [startNewQuote, opts?.initialAppealId, opts?.initialAppealClient, setObj]);

  return {
    quotesVisible,
    quoteId,
    quoteStatus,
    dialogOpen,
    setDialogOpen,
    saving,
    saveError,
    loadError,
    initialQuoteLoadPending,
    onQuoteClick,
    onQuoteDialogSave,
    onOfferPdfClick,
    persistClientQuote,
    persistColleagueQuote,
    markColleagueShared,
    attachOrder: opts?.attachOrder ?? null,
    onOrderAttachClick,
    onOrderAttachDialogSave,
    startNewQuote,
  };
}