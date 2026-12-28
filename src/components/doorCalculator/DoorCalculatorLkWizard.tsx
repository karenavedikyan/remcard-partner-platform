"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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

export function DoorCalculatorLkWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuoteId = searchParams?.get("quote")?.trim() || null;
  const startNewFromUrl =
    !initialQuoteId && searchParams?.get("new") === "1";
  const initialResultView = searchParams?.get("view") === "buy" ? "buy" : null;
  const tabFromUrl = searchParams?.get("tab");
  const journalFilterFromUrl = journalFilterFromSearch(searchParams?.get("filter"));
  const [calcTab, setCalcTab] = useState<DoorCalcDeskTab>(
    tabFromUrl === "journal" ? "journal" : "calc",
  );
  const [quotesVisible, setQuotesVisible] = useState(false);
  const [journalCount, setJournalCount] = useState(0);
  const [journalReloadToken, setJournalReloadToken] = useState(0);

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

  useEffect(() => {
    let cancelled = false;
    void probeOrganizationDoorQuotes().then((probe) => {
      if (cancelled) return;
      setQuotesVisible(probe === "allowed");
    });
    return () => {
      cancelled = true;
    };
  }, []);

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
    if (initialQuoteId) setCalcTab("calc");
    else if (tabFromUrl === "journal") setCalcTab("journal");
  }, [initialQuoteId, tabFromUrl]);

  const openQuote = useCallback(
    (id: string) => {
      setCalcTab("calc");
      router.push(`/doors-calculator?quote=${encodeURIComponent(id)}`);
    },
    [router],
  );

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