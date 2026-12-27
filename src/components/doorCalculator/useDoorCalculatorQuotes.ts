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
import {
  buildDoorQuoteSaveBody,
  doorQuotePersistId,
  parseDoorWizardSessionState,
} from "@/lib/organization-door-quotes/wizard-state";

type Context = "lk" | "site";

export function useDoorCalculatorQuotes(
  w: DoorWizardState,
  context: Context,
  initialQuoteId: string | null,
) {
  const router = useRouter();
  const { buildSessionSnapshot, grandTotal, obj, applySessionSnapshot, resetWizard } = w;
  const [quotesVisible, setQuotesVisible] = useState(false);
  const [quoteId, setQuoteId] = useState<string | null>(() =>
    context === "lk" ? readDoorQuoteActiveId() : null,
  );
  const [boundClient, setBoundClient] = useState<string | null>(() =>
    context === "lk" ? readDoorQuoteBoundClient() : null,
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadedQuoteRef = useRef<string | null>(null);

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
        setBoundClient(res.item.client);
        writeDoorQuoteActiveId(res.item.id);
        writeDoorQuoteBoundClient(res.item.client);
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

  const saveQuote = useCallback(
    async (input: { sent: boolean; clientOverride?: string; navigate: boolean }) => {
      if (context !== "lk" || saving) return;
      setSaving(true);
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
          clientOverride: input.clientOverride,
        });
        const res = await postOrganizationDoorQuote(body);
        setQuoteId(res.item.id);
        setBoundClient(res.item.client);
        writeDoorQuoteActiveId(res.item.id);
        writeDoorQuoteBoundClient(res.item.client);
        setDialogOpen(false);
        if (input.navigate) {
          finishAfterSave(res.locked, res.item.orderNo);
        }
      } catch {
        setSaveError(DOOR_QUOTE_SAVE_ERROR_MESSAGE);
        if (hadDialog) setDialogOpen(true);
      } finally {
        setSaving(false);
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
    ],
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
    void saveQuote({ sent: true, navigate: false }).catch(() => {
      /* saveQuote sets saveError */
    });
  }, [obj, quotesVisible, saveQuote]);

  const startNewQuote = useCallback(() => {
    clearDoorWizardSession();
    setQuoteId(null);
    setBoundClient(null);
    loadedQuoteRef.current = null;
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