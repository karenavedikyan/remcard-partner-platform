"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { probeOrganizationDoorQuotes } from "@/lib/organization-door-quotes/api";
import { fetchOrganizationDoorQuotesMine } from "@/lib/organization-door-quotes/api";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { DoorCalculatorMineJournal } from "./DoorCalculatorMineJournal";
import { usePartnerDoorCatalogModels } from "./usePartnerDoorCatalogModels";
import { usePartnerDoorAccessories } from "./usePartnerDoorAccessories";
import { usePartnerDoorRates } from "./usePartnerDoorRates";
import "./door-wizard.css";

type CalcTab = "calc" | "journal";

export function DoorCalculatorLkWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuoteId = searchParams?.get("quote")?.trim() || null;
  const [tab, setTab] = useState<CalcTab>("calc");
  const [quotesVisible, setQuotesVisible] = useState(false);
  const [journalCount, setJournalCount] = useState(0);
  const [journalReloadToken, setJournalReloadToken] = useState(0);

  const catalogLoad = usePartnerDoorCatalogModels();
  const accessoriesLoad = usePartnerDoorAccessories();
  const ratesLoad = usePartnerDoorRates();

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
    if (initialQuoteId) setTab("calc");
  }, [initialQuoteId]);

  const openQuote = useCallback(
    (id: string) => {
      setTab("calc");
      router.push(`/doors-calculator?quote=${encodeURIComponent(id)}`);
    },
    [router],
  );

  const onDraftSaved = useCallback(() => {
    setJournalReloadToken((x) => x + 1);
  }, []);

  return (
    <div className="door-wizard ctx-lk embedded-in-cabinet door-calc-lk-shell">
      {quotesVisible ? (
        <div className="door-calc-tabs ld-tabs" role="tablist" aria-label="Калькулятор дверей">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "calc"}
            className={`or-tab door-calc-tab${tab === "calc" ? " is-on" : ""}`}
            data-testid="ch-tab-calc"
            onClick={() => setTab("calc")}
          >
            Калькулятор
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "journal"}
            className={`or-tab door-calc-tab${tab === "journal" ? " is-on" : ""}`}
            data-testid="ch-tab-journal"
            onClick={() => {
              setTab("journal");
              setJournalReloadToken((x) => x + 1);
            }}
          >
            Мои расчёты · {journalCount}
          </button>
        </div>
      ) : null}
      {tab === "journal" && quotesVisible ? (
        <DoorCalculatorMineJournal
          active
          reloadToken={journalReloadToken}
          onJournalCount={setJournalCount}
          onOpenQuote={openQuote}
        />
      ) : (
        <DoorCalculatorWizard
          context="lk"
          initialQuoteId={initialQuoteId}
          onDoorQuoteDraftSaved={onDraftSaved}
          catalog={catalogLoad.models}
          doorRates={ratesLoad.items}
          doorRatesLoad={{
            status: ratesLoad.status,
            canEdit: ratesLoad.canEdit,
            errorMessage: ratesLoad.errorMessage,
            onRetry: () => void ratesLoad.reload(),
            onRatesSaved: () => {
              void ratesLoad.reload();
            },
          }}
          catalogLoad={{
            status: catalogLoad.status,
            errorMessage: catalogLoad.errorMessage,
            onRetry: () => void catalogLoad.reload(),
          }}
          accessories={accessoriesLoad.items}
          accessoriesLoad={{
            status: accessoriesLoad.status,
            errorMessage: accessoriesLoad.errorMessage,
            onRetry: () => void accessoriesLoad.reload(),
          }}
        />
      )}
    </div>
  );
}