"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  doorQuotesLkDeskBootstrap,
  type DoorQuotesLkDeskBootstrap,
} from "@/lib/organization-door-quotes/lk-page-memory";
import {
  fetchOrganizationDoorQuotesMine,
  probeOrganizationDoorQuotes,
} from "@/lib/organization-door-quotes/api";
import type { DoorMineJournalFilter } from "@/lib/organization-door-quotes/mine-journal-logic";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { usePartnerDoorCatalogModels } from "./usePartnerDoorCatalogModels";
import { usePartnerDoorAccessories } from "./usePartnerDoorAccessories";
import { usePartnerDoorRates } from "./usePartnerDoorRates";

export type DoorCalcDeskTab = "calc" | "journal";

function journalFilterFromSearch(filterRaw: string | null | undefined): DoorMineJournalFilter | undefined {
  if (filterRaw === "draft") return "draft";
  return undefined;
}

function deskFromBootstrap(bootstrap: DoorQuotesLkDeskBootstrap): {
  quotesVisible: boolean;
  journalCount: number;
} {
  if (bootstrap.status === "tabs") {
    return { quotesVisible: true, journalCount: bootstrap.journalCount };
  }
  return { quotesVisible: false, journalCount: 0 };
}

export function DoorCalculatorLkWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuoteId = searchParams?.get("quote")?.trim() || null;
  const startNewFromUrl =
    !initialQuoteId && searchParams?.get("new") === "1";
  const initialResultView = searchParams?.get("view") === "buy" ? "buy" : null;
  const tabFromUrl = searchParams?.get("tab");
  const journalFilterFromUrl = journalFilterFromSearch(searchParams?.get("filter"));
  const [deskBootstrap, setDeskBootstrap] = useState<DoorQuotesLkDeskBootstrap>(
    () => doorQuotesLkDeskBootstrap(),
  );
  const initialDesk = deskFromBootstrap(deskBootstrap);
  const [calcTab, setCalcTab] = useState<DoorCalcDeskTab>(
    tabFromUrl === "journal" ? "journal" : "calc",
  );
  const [quotesVisible, setQuotesVisible] = useState(initialDesk.quotesVisible);
  const [journalCount, setJournalCount] = useState(initialDesk.journalCount);
  const [journalReloadToken, setJournalReloadToken] = useState(0);
  const [pendingJournalQuoteId, setPendingJournalQuoteId] = useState<string | null>(null);

  const catalogLoad = usePartnerDoorCatalogModels();
  const accessoriesLoad = usePartnerDoorAccessories();
  const ratesLoad = usePartnerDoorRates();

  const wizardProps = {
    context: "lk" as const,
    initialQuoteId,
    catalog: catalogLoad.models,
    doorRates: ratesLoad.items,
    doorRatesLoad: {
      status: ratesLoad.status,
      canEdit: ratesLoad.canEdit,
      errorMessage: ratesLoad.errorMessage,
      onRetry: () => void ratesLoad.reload(),
      onRatesSaved: () => {
        void ratesLoad.reload();
      },
    },
    catalogLoad: {
      status: catalogLoad.status,
      errorMessage: catalogLoad.errorMessage,
      onRetry: () => void catalogLoad.reload(),
    },
    accessories: accessoriesLoad.items,
    accessoriesLoad: {
      status: accessoriesLoad.status,
      errorMessage: accessoriesLoad.errorMessage,
      onRetry: () => void accessoriesLoad.reload(),
    },
  };

  const applyBootstrap = useCallback((bootstrap: DoorQuotesLkDeskBootstrap) => {
    setDeskBootstrap(bootstrap);
    const desk = deskFromBootstrap(bootstrap);
    setQuotesVisible(desk.quotesVisible);
    setJournalCount(desk.journalCount);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const sync = async () => {
      const probe = await probeOrganizationDoorQuotes();
      if (cancelled) return;
      if (probe !== "allowed") {
        applyBootstrap({ status: "no-tabs", probe });
        return;
      }
      try {
        const data = await fetchOrganizationDoorQuotesMine();
        if (cancelled) return;
        applyBootstrap({ status: "tabs", journalCount: data.items.length });
      } catch {
        if (cancelled) return;
        applyBootstrap({ status: "no-tabs", probe: "error" });
      }
    };
    void sync();
    return () => {
      cancelled = true;
    };
  }, [applyBootstrap]);

  const refreshJournalCount = useCallback(async () => {
    if (!quotesVisible) {
      setJournalCount(0);
      return;
    }
    try {
      const data = await fetchOrganizationDoorQuotesMine();
      setJournalCount(data.items.length);
    } catch {
      setJournalCount(0);
    }
  }, [quotesVisible]);

  useEffect(() => {
    void refreshJournalCount();
  }, [refreshJournalCount, journalReloadToken]);

  useEffect(() => {
    if (pendingJournalQuoteId && initialQuoteId === pendingJournalQuoteId) {
      setPendingJournalQuoteId(null);
      setCalcTab("calc");
      return;
    }
    if (initialQuoteId) setCalcTab("calc");
    else if (tabFromUrl === "journal") setCalcTab("journal");
  }, [initialQuoteId, tabFromUrl, pendingJournalQuoteId]);

  const openQuote = useCallback(
    (id: string) => {
      if (id === initialQuoteId) {
        setCalcTab("calc");
        return;
      }
      setPendingJournalQuoteId(id);
      router.push(`/doors-calculator?quote=${encodeURIComponent(id)}`);
    },
    [router, initialQuoteId],
  );

  const waitingForJournalQuoteUrl =
    pendingJournalQuoteId !== null && initialQuoteId !== pendingJournalQuoteId;

  if (deskBootstrap.status === "loading" || waitingForJournalQuoteUrl) {
    return (
      <p className="muted" data-testid="door-calc-lk-loading">
        Загрузка…
      </p>
    );
  }

  return (
    <DoorCalculatorWizard
      {...wizardProps}
      startNewFromUrl={startNewFromUrl}
      initialResultView={initialResultView}
      calcDesk={
        quotesVisible
          ? {
              tab: calcTab,
              journalCount,
              journalReloadToken,
              onTabChange: (tab) => {
                setCalcTab(tab);
                if (tab === "journal") setJournalReloadToken((x) => x + 1);
              },
              onJournalCount: setJournalCount,
              onDraftSaved: () => setJournalReloadToken((x) => x + 1),
              onOpenQuote: openQuote,
              journalFilter: journalFilterFromUrl,
            }
          : undefined
      }
    />
  );
}