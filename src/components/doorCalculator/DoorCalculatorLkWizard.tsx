"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClientsDoorOrdersWorkspace } from "@/components/clients/door-quotes/ClientsDoorOrdersWorkspace";
import { ClientsDoorCrewTasksWorkspace } from "@/components/clients/door-quotes/ClientsDoorCrewTasksWorkspace";
import { ClientsDoorPurchasesWorkspace } from "@/components/clients/door-quotes/ClientsDoorPurchasesWorkspace";
import { ClientsDoorQuotesWorkspace } from "@/components/clients/door-quotes/ClientsDoorQuotesWorkspace";
import deskSayStyles from "@/components/clients/door-quotes/door-quotes-desk.module.css";
import { ClientsDoorQuoteFlash } from "@/components/clients/ClientsDoorQuoteFlash";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { shouldPreferBusinessWorkplaceDispatch } from "@/lib/cabinet-presentation/resolve";
import {
  doorQuotesLkDeskBootstrap,
  type DoorQuotesLkDeskBootstrap,
} from "@/lib/organization-door-quotes/lk-page-memory";
import type { DoorCalcAttachOrder } from "@/lib/door-calculator/order-attach";
import {
  fetchOrganizationDoorQuote,
  fetchOrganizationDoorQuotesMine,
  probeOrganizationDoorQuotes,
} from "@/lib/organization-door-quotes/api";
import {
  clearDoorQuoteClientsFlash,
  readDoorQuoteClientsFlash,
} from "@/lib/organization-door-quotes/copy";
import { doorOrderCalcAddedFlash } from "@/lib/organization-door-quotes/order-logic";
import type { DoorMineJournalFilter } from "@/lib/organization-door-quotes/mine-journal-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  doorCalculatorCabinetSectionTitle,
} from "@/lib/door-calculator/cabinet-section-title";
import { doorCalculatorHubTabCountForBadge } from "@/lib/door-calculator/hub-tab-counts";
import {
  storeCategoriesFromProContext,
} from "@/lib/door-calculator/access";
import { DoorCalculatorHubBack } from "./DoorCalculatorHubBack";
import { DoorCalculatorHubTabs, type DoorCalculatorHubTab } from "./DoorCalculatorHubTabs";
import {
  parseDoorCalcQuoteFromList,
  type DoorCalcQuoteFromList,
} from "@/lib/door-calculator/quote-open-href";
import { DoorCalculatorMineJournal } from "./DoorCalculatorMineJournal";
import { DoorCalculatorSummaryPanel } from "./DoorCalculatorSummaryPanel";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { IcChevronLeft, IcChevronRight } from "./DoorWizardIcons";
import { usePartnerDoorCatalogModels } from "./usePartnerDoorCatalogModels";
import { usePartnerDoorAccessories } from "./usePartnerDoorAccessories";
import { usePartnerDoorRates } from "./usePartnerDoorRates";
import { useDoorCalculatorHubTabCounts } from "./useDoorCalculatorHubTabCounts";
import "./door-wizard.css";

export type DoorCalcDeskTab = "calc" | "journal";

export type DoorCalcLkViewTab = DoorCalculatorHubTab | "journal";

function journalFilterFromSearch(filterRaw: string | null | undefined): DoorMineJournalFilter | undefined {
  if (filterRaw === "draft") return "draft";
  if (filterRaw === "quote") return "quote";
  if (filterRaw === "client") return "client";
  if (filterRaw === "peer") return "peer";
  if (filterRaw === "project") return "project";
  if (filterRaw === "incoming") return "incoming";
  return undefined;
}

function parseHubTab(raw: string | null | undefined): DoorCalcLkViewTab {
  if (
    raw === "quotes" ||
    raw === "orders" ||
    raw === "buys" ||
    raw === "tasks" ||
    raw === "stats" ||
    raw === "journal"
  )
    return raw;
  return "calc";
}

function deskFromBootstrap(bootstrap: DoorQuotesLkDeskBootstrap): {
  hubVisible: boolean;
  journalCount: number;
} {
  if (bootstrap.status === "tabs") {
    return { hubVisible: true, journalCount: bootstrap.journalCount };
  }
  return { hubVisible: false, journalCount: 0 };
}

export function DoorCalculatorLkWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presentation = useCabinetPresentation();
  const initialQuoteId = searchParams?.get("quote")?.trim() || null;
  const orderIdFromUrl = searchParams?.get("order")?.trim() || null;
  const startNewFromUrl = !initialQuoteId && !orderIdFromUrl && searchParams?.get("new") === "1";
  const initialAppealId = startNewFromUrl ? searchParams?.get("appealId")?.trim() || null : null;
  const initialAppealClient = startNewFromUrl ? searchParams?.get("client")?.trim() || null : null;
  const initialResultView = searchParams?.get("view") === "buy" ? "buy" : null;
  const tabFromUrl = searchParams?.get("tab");
  const journalFilterFromUrl = journalFilterFromSearch(searchParams?.get("filter"));
  const calcReturnFrom = parseDoorCalcQuoteFromList(searchParams?.get("from"));
  const [deskBootstrap, setDeskBootstrap] = useState<DoorQuotesLkDeskBootstrap>(
    () => doorQuotesLkDeskBootstrap(),
  );
  const initialDesk = deskFromBootstrap(deskBootstrap);
  const [viewTab, setViewTab] = useState<DoorCalcLkViewTab>(() => {
    if (initialQuoteId) return "calc";
    return parseHubTab(tabFromUrl);
  });
  const [hubVisible, setHubVisible] = useState(initialDesk.hubVisible);
  const [journalCount, setJournalCount] = useState(initialDesk.journalCount);
  const [journalReloadToken, setJournalReloadToken] = useState(0);
  const [doorReloadToken, setDoorReloadToken] = useState(0);
  const [pendingJournalQuoteId, setPendingJournalQuoteId] = useState<string | null>(null);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [attachOrder, setAttachOrder] = useState<DoorCalcAttachOrder | null>(null);
  const [attachOrderLoading, setAttachOrderLoading] = useState(Boolean(orderIdFromUrl));
  const suppressedOrderAttachIdRef = useRef<string | null>(null);

  const employeeWorkplace =
    presentation &&
    shouldPreferBusinessWorkplaceDispatch({
      proContextRole: presentation.proContext?.role,
      workplacePartnerType: presentation.workplacePartnerType,
      workplacePartnerTypeSource: presentation.workplacePartnerTypeSource,
    });
  const includeDoorPurchases = !employeeWorkplace;

  const cabinetSectionTitle = useMemo(
    () =>
      doorCalculatorCabinetSectionTitle(
        storeCategoriesFromProContext(presentation?.proContext),
      ),
    [presentation?.proContext],
  );

  const {
    counts: hubTabCounts,
    onQuotesListChange,
    onPurchasesListChange,
    onTasksListChange,
  } = useDoorCalculatorHubTabCounts({
    hubVisible,
    includePurchasesAndTasks: includeDoorPurchases,
    reloadToken: doorReloadToken,
  });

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
    setHubVisible(desk.hubVisible);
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
    if (!hubVisible) {
      setJournalCount(0);
      return;
    }
    try {
      const data = await fetchOrganizationDoorQuotesMine();
      setJournalCount(data.items.length);
    } catch {
      setJournalCount(0);
    }
  }, [hubVisible]);

  useEffect(() => {
    void refreshJournalCount();
  }, [refreshJournalCount, journalReloadToken]);

  const replaceUrl = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      mutate(params);
      const qs = params.toString();
      const path = qs ? `/doors-calculator?${qs}` : "/doors-calculator";
      window.history.replaceState(window.history.state, "", path);
    },
    [searchParams],
  );

  useEffect(() => {
    if (!orderIdFromUrl) {
      suppressedOrderAttachIdRef.current = null;
      setAttachOrder(null);
      setAttachOrderLoading(false);
      return;
    }
    if (orderIdFromUrl === suppressedOrderAttachIdRef.current) {
      setAttachOrder(null);
      setAttachOrderLoading(false);
      return;
    }
    let cancelled = false;
    setAttachOrderLoading(true);
    void fetchOrganizationDoorQuote(orderIdFromUrl)
      .then((res) => {
        if (cancelled) return;
        const item = res.item;
        if (item.noCalc && item.status === "order" && item.orderNo != null) {
          setAttachOrder({
            id: item.id,
            orderNo: item.orderNo,
            client: item.client,
            phone: item.phone,
          });
        } else {
          setAttachOrder(null);
        }
        setAttachOrderLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setAttachOrder(null);
        setAttachOrderLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderIdFromUrl]);

  const detachOrderAttach = useCallback(() => {
    if (orderIdFromUrl) suppressedOrderAttachIdRef.current = orderIdFromUrl;
    setAttachOrder(null);
    replaceUrl((params) => {
      params.delete("order");
      if (!params.get("from")) params.set("from", "orders");
    });
  }, [orderIdFromUrl, replaceUrl]);

  const leaveCalcToHubTab = useCallback(
    (tab: Exclude<DoorCalcLkViewTab, "calc">) => {
      if (orderIdFromUrl) suppressedOrderAttachIdRef.current = orderIdFromUrl;
      setAttachOrder(null);
      setPendingJournalQuoteId(null);
      const params = new URLSearchParams();
      params.delete("filter");
      if (tab === "journal") {
        params.set("tab", "journal");
      } else {
        params.set("tab", tab);
      }
      setViewTab(tab);
      const qs = params.toString();
      router.replace(qs ? `/doors-calculator?${qs}` : "/doors-calculator");
    },
    [router, orderIdFromUrl],
  );

  const setHubViewTab = useCallback(
    (next: DoorCalcLkViewTab) => {
      const onCalcQuote =
        Boolean(initialQuoteId) ||
        Boolean(searchParams?.get("from")) ||
        Boolean(searchParams?.get("view"));
      if (onCalcQuote && next !== "calc") {
        leaveCalcToHubTab(next);
        return;
      }
      setViewTab(next);
      try {
        window.scrollTo(0, 0);
      } catch {
        /* jsdom */
      }
      replaceUrl((params) => {
        params.delete("filter");
        params.delete("from");
        params.delete("order");
        if (next === "calc") {
          params.delete("tab");
        } else if (next === "journal") {
          params.set("tab", "journal");
        } else {
          params.set("tab", next);
        }
      });
    },
    [replaceUrl, leaveCalcToHubTab, initialQuoteId, searchParams],
  );

  const returnToQuoteList = useCallback(
    (from: DoorCalcQuoteFromList) => {
      leaveCalcToHubTab(from);
    },
    [leaveCalcToHubTab],
  );

  useEffect(() => {
    if (!includeDoorPurchases && viewTab === "stats") {
      setViewTab("calc");
    }
  }, [includeDoorPurchases, viewTab]);

  useEffect(() => {
    const flash = readDoorQuoteClientsFlash();
    if (!flash || flash.tab !== "journal" || viewTab !== "journal") return;
    setSayMessage(flash.message);
    clearDoorQuoteClientsFlash();
    setJournalReloadToken((n) => n + 1);
  }, [viewTab]);

  useEffect(() => {
    if (pendingJournalQuoteId && initialQuoteId === pendingJournalQuoteId) {
      setPendingJournalQuoteId(null);
      setViewTab("calc");
      return;
    }
    if (orderIdFromUrl) {
      setViewTab("calc");
      return;
    }
    if (initialQuoteId) {
      setViewTab("calc");
      return;
    }
    const fromUrl = parseHubTab(tabFromUrl);
    if (hubVisible) setViewTab(fromUrl);
  }, [initialQuoteId, orderIdFromUrl, tabFromUrl, pendingJournalQuoteId, hubVisible]);

  const openQuote = useCallback(
    (id: string) => {
      if (id === initialQuoteId) {
        setViewTab("calc");
        return;
      }
      setPendingJournalQuoteId(id);
      router.push(`/doors-calculator?quote=${encodeURIComponent(id)}`);
    },
    [router, initialQuoteId],
  );

  const bumpDoorQuotes = useCallback(() => {
    setDoorReloadToken((n) => n + 1);
  }, []);

  const onOrderCreated = useCallback(
    (_item: OrganizationDoorQuoteListItem) => {
      bumpDoorQuotes();
      setHubViewTab("orders");
    },
    [bumpDoorQuotes, setHubViewTab],
  );

  const hubTabs = useMemo((): Array<{ id: DoorCalculatorHubTab; label: string }> => {
    const out: Array<{ id: DoorCalculatorHubTab; label: string; count?: number }> = [
      { id: "calc", label: "Расчёт" },
      {
        id: "quotes",
        label: "Просчёты",
        count: doorCalculatorHubTabCountForBadge(hubTabCounts, "quotes"),
      },
      {
        id: "orders",
        label: "Заказы",
        count: doorCalculatorHubTabCountForBadge(hubTabCounts, "orders"),
      },
    ];
    if (includeDoorPurchases) {
      out.push({
        id: "buys",
        label: "Закупки",
        count: doorCalculatorHubTabCountForBadge(hubTabCounts, "buys"),
      });
      out.push({
        id: "tasks",
        label: "Задания",
        count: doorCalculatorHubTabCountForBadge(hubTabCounts, "tasks"),
      });
      out.push({ id: "stats", label: "Сводка" });
    }
    return out;
  }, [includeDoorPurchases, hubTabCounts]);

  const hubChromeTab: DoorCalculatorHubTab =
    viewTab === "journal" ? "quotes" : viewTab === "calc" ? "calc" : viewTab;

  const showJournalPanel = hubVisible && viewTab === "journal" && !initialQuoteId;
  const calcPanelHidden = viewTab !== "calc" && !initialQuoteId && !orderIdFromUrl;

  const showCalcListBack =
    hubVisible &&
    viewTab === "calc" &&
    calcReturnFrom !== null &&
    (Boolean(initialQuoteId) || Boolean(orderIdFromUrl));

  const waitingForJournalQuoteUrl =
    pendingJournalQuoteId !== null && initialQuoteId !== pendingJournalQuoteId;

  const onAttachOrderSaved = useCallback(
    (orderNo: number) => {
      bumpDoorQuotes();
      setSayMessage(doorOrderCalcAddedFlash(orderNo));
    },
    [bumpDoorQuotes],
  );

  if (
    deskBootstrap.status === "loading" ||
    waitingForJournalQuoteUrl ||
    (orderIdFromUrl && attachOrderLoading)
  ) {
    return (
      <p className="muted" data-testid="door-calc-lk-loading">
        Загрузка…
      </p>
    );
  }

  if (!hubVisible) {
    return (
      <DoorCalculatorWizard
        key={attachOrder?.id ?? orderIdFromUrl ?? "calc"}
        {...wizardProps}
        startNewFromUrl={startNewFromUrl}
        initialAppealId={initialAppealId}
        initialAppealClient={initialAppealClient}
        initialResultView={initialResultView}
        lkContentOnly={false}
        calcDesk={undefined}
        attachOrder={attachOrder}
        onDetachAttachOrder={orderIdFromUrl ? detachOrderAttach : undefined}
        onAttachOrderSaved={onAttachOrderSaved}
        cabinetSectionTitle={cabinetSectionTitle}
      />
    );
  }

  return (
    <div className="door-wizard ctx-lk embedded-in-cabinet" data-testid="door-calculator-wizard">
      <div className="page">
        <div className="page__in">
          <nav className="crumbs" aria-label="Раздел">
            <Link href="/">Кабинет</Link>
            <IcChevronRight className="i" aria-hidden />
            <span>{cabinetSectionTitle}</span>
          </nav>
          {showCalcListBack && calcReturnFrom ? (
            <DoorCalculatorHubBack
              from={calcReturnFrom}
              onClick={() => returnToQuoteList(calcReturnFrom)}
            />
          ) : null}
          <DoorCalculatorHubTabs
            tabs={hubTabs}
            active={hubChromeTab}
            sectionTitle={cabinetSectionTitle}
            onChange={(tab) => setHubViewTab(tab)}
          />
          <ClientsDoorQuoteFlash />
          {sayMessage ? (
            <p className={`notice ${deskSayStyles.say}`} role="status" data-testid="ch-desk-say">
              {sayMessage}
            </p>
          ) : null}
          {showJournalPanel ? (
            <>
              <button
                type="button"
                className="wtop backbtn"
                data-testid="ch-journal-back"
                onClick={() => setHubViewTab("quotes")}
              >
                <IcChevronLeft className="i" aria-hidden />
                Все просчёты
              </button>
              <DoorCalculatorMineJournal
                active
                reloadToken={journalReloadToken}
                initialFilter={journalFilterFromUrl}
                onJournalCount={setJournalCount}
                onOpenQuote={openQuote}
              />
            </>
          ) : null}
          <div hidden={viewTab !== "quotes"} data-testid="ch-panel-quotes">
            <ClientsDoorQuotesWorkspace
              reloadToken={doorReloadToken}
              doorPurchasesBulkBuyEnabled={includeDoorPurchases}
              onSay={setSayMessage}
              onOrderCreated={onOrderCreated}
              onPurchasesChanged={() => setDoorReloadToken((n) => n + 1)}
              onListChange={onQuotesListChange}
            />
          </div>
          <div hidden={viewTab !== "orders"} data-testid="ch-panel-orders">
            <ClientsDoorOrdersWorkspace
              reloadToken={doorReloadToken}
              doorPurchasesBulkBuyEnabled={includeDoorPurchases}
              onSay={setSayMessage}
              onPurchasesChanged={() => setDoorReloadToken((n) => n + 1)}
              onListChange={onQuotesListChange}
            />
          </div>
          {includeDoorPurchases ? (
            <div hidden={viewTab !== "buys"} data-testid="ch-panel-buys">
              <ClientsDoorPurchasesWorkspace
                reloadToken={doorReloadToken}
                onSay={setSayMessage}
                onListChange={onPurchasesListChange}
              />
            </div>
          ) : null}
          {includeDoorPurchases ? (
            <div hidden={viewTab !== "tasks"} data-testid="ch-panel-tasks">
              <ClientsDoorCrewTasksWorkspace
                reloadToken={doorReloadToken}
                onSay={setSayMessage}
                onListChange={onTasksListChange}
              />
            </div>
          ) : null}
          {includeDoorPurchases ? (
            <div hidden={viewTab !== "stats"} data-testid="ch-panel-stats">
              <DoorCalculatorSummaryPanel active={viewTab === "stats"} reloadToken={doorReloadToken} />
            </div>
          ) : null}
          <div hidden={calcPanelHidden}>
            <DoorCalculatorWizard
              key={attachOrder?.id ?? orderIdFromUrl ?? "calc"}
              {...wizardProps}
              startNewFromUrl={startNewFromUrl}
              initialAppealId={initialAppealId}
              initialAppealClient={initialAppealClient}
              initialResultView={initialResultView}
              lkContentOnly
              calcPanelVisible={!calcPanelHidden}
              calcDesk={undefined}
              attachOrder={attachOrder}
              onDetachAttachOrder={orderIdFromUrl ? detachOrderAttach : undefined}
              onAttachOrderSaved={onAttachOrderSaved}
              lkHubBackFrom={showCalcListBack ? calcReturnFrom : null}
              onLkHubBack={
                showCalcListBack && calcReturnFrom
                  ? () => returnToQuoteList(calcReturnFrom)
                  : undefined
              }
              cabinetSectionTitle={cabinetSectionTitle}
            />
          </div>
        </div>
      </div>
    </div>
  );
}