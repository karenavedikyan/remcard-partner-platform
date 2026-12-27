"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { DoorWizardState } from "@/components/doorCalculator/useDoorWizard";
import { clearDoorWizardSession } from "@/lib/doorCalculator/wizardSession";
import {
  fetchOrganizationDoorQuote,
  postOrganizationDoorQuote,
  probeOrganizationDoorQuotes,
} from "@/lib/organization-door-quotes/api";
import {
  DOOR_QUOTE_LOAD_ERROR_MESSAGE,
  DOOR_QUOTE_SAVE_ERROR_MESSAGE,
  doorQuoteLockedFlashMessage,
  doorQuoteSavedFlashMessage,
  resolveDoorQuoteClient,
  writeDoorQuoteClientsFlash,
} from "@/lib/organization-door-quotes/copy";
import {
  readDoorQuoteActiveId,
  readDoorQuoteBoundClient,
  writeDoorQuoteActiveId,
  writeDoorQuoteBoundClient,
} from "@/lib/organization-door-quotes/quote-id-session";
import type { OrganizationDoorQuoteStatus } from "@/lib/organization-door-quotes/types";
import {
  buildDoorQuoteSaveBody,
  doorQuotePersistId,
  parseDoorWizardSessionState,
} from "@/lib/organization-door-quotes/wizard-state";

type Context = "lk" | "site";

function draftSignature(grandTotal: number, openingCount: number): string {
  return `${Math.round(grandTotal)}:${openingCount}`;
}

export function useDoorCalculatorQuotes(
  w: DoorWizardState,
  context: Context,
  initialQuoteId: string | null,
  opts?: { onDraftSaved?: () => void },
) {
  const router = useRouter();
  const { buildSessionSnapshot, grandTotal, obj, applySessionSnapshot, resetWizard, step, openings } =
    w;
  const [quotesVisible, setQuotesVisible] = useState(false);
  const [quoteId, setQuoteId] = useState<string | null>(() =>
    context === "lk" ? readDoorQuoteActiveId() : null,
  );
  const [quoteStatus, setQuoteStatus] = useState<OrganizationDoorQuoteStatus | null>(null);
  const [boundClient, setBoundClient] = useState<string | null>(() =>
    context === "lk" ? readDoorQuoteBoundClient() : null,
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadedQuoteRef = useRef<string | null>(null);
  const draftSigRef = useRef<string | null>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftSavePromiseRef = useRef<Promise<string | null> | null>(null);
  const prevStepRef = useRef(step);
  const step4ActiveRef = useRef(false);

  const draftEligible =
    context === "lk" &&
    quotesVisible &&
    (!quoteStatus || quoteStatus === "draft");

  useEffect(() => {
    if (step === 4 && prevStepRef.current !== 4) {
      step4ActiveRef.current = true;
    }
    prevStepRef.current = step;
  }, [step]);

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

  useEffect(() => {
    if (context !== "lk" || !initialQuoteId) return;
    if (loadedQuoteRef.current === initialQuoteId) return;
    let cancelled = false;
    loadedQuoteRef.current = initialQuoteId;
    setLoadError(null);
    void fetchOrganizationDoorQuote(initialQuoteId)
      .then((res) => {
        if (cancelled) return;
        const session = parseDoorWizardSessionState(res.item.state);
        if (!session) {
          setLoadError(DOOR_QUOTE_LOAD_ERROR_MESSAGE);
          loadedQuoteRef.current = null;
          return;
        }
        applySessionSnapshot({ ...session, step: 4 });
        setQuoteId(res.item.id);
        setQuoteStatus(res.item.status);
        setBoundClient(res.item.client);
        writeDoorQuoteActiveId(res.item.id);
        writeDoorQuoteBoundClient(res.item.client);
        draftSigRef.current = draftSignature(res.item.total, session.openings.length);
        if (res.item.status === "draft") step4ActiveRef.current = true;
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(DOOR_QUOTE_LOAD_ERROR_MESSAGE);
        loadedQuoteRef.current = null;
      });
    return () => {
      cancelled = true;
    };
  }, [context, initialQuoteId, applySessionSnapshot]);

  const finishAfterSave = useCallback(
    (locked: boolean, orderNo: number | null) => {
      if (locked && orderNo != null) {
        writeDoorQuoteClientsFlash({
          tab: "orders",
          message: doorQuoteLockedFlashMessage(orderNo),
        });
        router.push("/clients?tab=orders");
        return;
      }
      writeDoorQuoteClientsFlash({
        tab: "quotes",
        message: doorQuoteSavedFlashMessage(),
      });
      router.push("/clients?tab=quotes");
    },
    [router],
  );

  const persistSaveResult = useCallback(
    (item: {
      id: string;
      client: string;
      status: OrganizationDoorQuoteStatus;
    }) => {
      setQuoteId(item.id);
      setQuoteStatus(item.status);
      setBoundClient(item.client);
      writeDoorQuoteActiveId(item.id);
      writeDoorQuoteBoundClient(item.client);
    },
    [],
  );

  const runSave = useCallback(
    async (input: {
      sent: boolean;
      draft: boolean;
      clientOverride?: string;
      navigate: boolean;
      useSavingUi: boolean;
    }): Promise<{ id: string | null; ok: boolean }> => {
      if (context !== "lk") return { id: quoteId, ok: false };
      if (input.useSavingUi) {
        if (saving) return { id: quoteId, ok: false };
        setSaving(true);
      }
      setSaveError(null);
      const hadDialog = dialogOpen;
      try {
        const session = buildSessionSnapshot();
        const client =
          (input.clientOverride ?? "").trim() ||
          resolveDoorQuoteClient(session.obj);
        const persistId = doorQuotePersistId(quoteId, boundClient, client);
        const body = buildDoorQuoteSaveBody({
          id: persistId,
          session,
          grandTotal,
          sent: input.sent,
          draft: input.draft,
          clientOverride: input.clientOverride,
        });
        const res = await postOrganizationDoorQuote(body);
        persistSaveResult(res.item);
        draftSigRef.current = draftSignature(
          res.item.total,
          session.openings.length,
        );
        setDialogOpen(false);
        if (input.draft) {
          opts?.onDraftSaved?.();
        }
        if (input.navigate) {
          finishAfterSave(res.locked, res.item.orderNo);
        }
        return { id: res.item.id, ok: true };
      } catch {
        if (!input.draft) {
          setSaveError(DOOR_QUOTE_SAVE_ERROR_MESSAGE);
          if (hadDialog) setDialogOpen(true);
        }
        return { id: quoteId, ok: false };
      } finally {
        if (input.useSavingUi) setSaving(false);
      }
    },
    [
      context,
      saving,
      dialogOpen,
      buildSessionSnapshot,
      grandTotal,
      quoteId,
      boundClient,
      finishAfterSave,
      persistSaveResult,
      opts,
    ],
  );

  const saveDraftNow = useCallback(async (): Promise<string | null> => {
    if (!draftEligible || step !== 4) return quoteId;
    const sig = draftSignature(grandTotal, openings.length);
    if (draftSigRef.current === sig && quoteId) return quoteId;
    if (draftSavePromiseRef.current) {
      return draftSavePromiseRef.current;
    }
    const promise = (async () => {
      const res = await runSave({
        sent: false,
        draft: true,
        navigate: false,
        useSavingUi: false,
      });
      return res.ok ? res.id : quoteId;
    })();
    draftSavePromiseRef.current = promise;
    try {
      return await promise;
    } finally {
      draftSavePromiseRef.current = null;
    }
  }, [draftEligible, step, grandTotal, openings.length, quoteId, runSave]);

  useEffect(() => {
    if (!draftEligible || step !== 4 || !step4ActiveRef.current) return;
    const sig = draftSignature(grandTotal, openings.length);
    if (draftSigRef.current === sig && quoteId) return;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      void saveDraftNow();
    }, 600);
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [draftEligible, step, grandTotal, openings.length, quoteId, saveDraftNow]);

  const saveQuote = useCallback(
    async (input: { sent: boolean; clientOverride?: string; navigate: boolean }) => {
      if (draftSavePromiseRef.current) {
        await draftSavePromiseRef.current.catch(() => undefined);
      }
      await runSave({
        sent: input.sent,
        draft: false,
        clientOverride: input.clientOverride,
        navigate: input.navigate,
        useSavingUi: true,
      });
    },
    [runSave],
  );

  const onQuoteClick = useCallback(() => {
    setSaveError(null);
    const client = resolveDoorQuoteClient(obj);
    if (client) {
      void saveQuote({ sent: false, navigate: true });
      return;
    }
    setDialogOpen(true);
  }, [obj, saveQuote]);

  const onQuoteDialogSave = useCallback(
    (client: string) => {
      void saveQuote({ sent: false, clientOverride: client, navigate: true });
    },
    [saveQuote],
  );

  const onOfferPdfClick = useCallback(() => {
    const client = resolveDoorQuoteClient(obj);
    if (!client || !quotesVisible) return;
    void saveQuote({ sent: true, navigate: false });
  }, [obj, quotesVisible, saveQuote]);

  const startNewQuote = useCallback(() => {
    clearDoorWizardSession();
    setQuoteId(null);
    setQuoteStatus(null);
    setBoundClient(null);
    loadedQuoteRef.current = null;
    draftSigRef.current = null;
    step4ActiveRef.current = false;
    setSaveError(null);
    setLoadError(null);
    resetWizard();
    router.replace("/doors-calculator");
  }, [resetWizard, router]);

  return {
    quotesVisible,
    quoteId,
    dialogOpen,
    setDialogOpen,
    saving,
    saveError,
    loadError,
    onQuoteClick,
    onQuoteDialogSave,
    onOfferPdfClick,
    startNewQuote,
  };
}