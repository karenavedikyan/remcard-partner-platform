"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { OwnerClientsAccessMode } from "@/components/clients/OwnerClientsModeContext";
import { ReceivingAppealsWorkspace } from "@/components/clients/receiving/ReceivingAppealsWorkspace";
import { ObserverPartnersWorkspace } from "@/components/clients/observer/ObserverPartnersWorkspace";
import { ClientsRequestsWorkspace } from "@/components/clients/requests/ClientsRequestsWorkspace";
import { ClientsDoorQuotesWorkspace } from "@/components/clients/door-quotes/ClientsDoorQuotesWorkspace";
import { ClientsDoorOrdersWorkspace } from "@/components/clients/door-quotes/ClientsDoorOrdersWorkspace";
import { ClientsDoorPurchasesWorkspace } from "@/components/clients/door-quotes/ClientsDoorPurchasesWorkspace";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { fetchSiteClientLeads } from "@/lib/site-client-leads/api";
import { countFreshSiteClientLeads } from "@/lib/site-client-leads/status";
import {
  StoreClientsDeskTabs,
  type StoreClientsDeskTab,
} from "@/components/clients/direction/StoreClientsDeskTabs";
import { fetchReceivingAppealsWorkspace } from "@/lib/clients-parity/receiving-appeals-api";
import { resolvedReceivingAppealsFreshCount } from "@/lib/clients-parity/receiving-appeals-fresh";
import { fetchObserverReferredAppeals } from "@/lib/clients-parity/fetch-observer-appeals";
import { isObserverDirectionIntroEligible } from "@/components/clients/new-partner-empty/clientsEmptyEligibility";
import {
  useClientsDirectionProbeSetter,
  useClientsPageChrome,
} from "@/components/clients/new-partner-empty/clientsPageChrome";
import { fetchOrganizationMaterialRequestsNewCount } from "@/lib/organization-material-requests/api";
import {
  probeOrganizationDoorQuotes,
  type DoorQuotesProbe,
} from "@/lib/organization-door-quotes/api";
import { doorCalculatorFeatureVisible } from "@/lib/door-calculator/access";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import receivingStyles from "@/components/clients/receiving/receiving.module.css";
import deskSayStyles from "@/components/clients/door-quotes/door-quotes-desk.module.css";

function parseStoreClientsDeskTab(
  deskRaw: string | null,
  tabRaw: string | null,
): StoreClientsDeskTab {
  if (tabRaw === "quotes" || tabRaw === "orders" || tabRaw === "buys") return tabRaw;
  if (deskRaw === "requests" || deskRaw === "partners") return deskRaw;
  return "appeals";
}

type Props = {
  accessMode: OwnerClientsAccessMode;
  atPartnersMode?: "always" | "probe";
  initialAppealId?: string | null;
  initialPartnerId?: string | null;
  /** Store: material requests + site leads; company: site leads only. */
  includeMaterialRequests?: boolean;
  initialSiteLeadId?: string | null;
  /** Вкладка «Закупки» по дверям — только владелец (не сотрудник). */
  includeDoorPurchases?: boolean;
};

export function StoreClientsDeskWorkspace({
  accessMode,
  atPartnersMode = "always",
  initialAppealId,
  initialPartnerId = null,
  includeMaterialRequests = true,
  initialSiteLeadId = null,
  includeDoorPurchases = true,
}: Props) {
  const searchParams = useSearchParams();
  const chrome = useClientsPageChrome();
  const presentation = useCabinetPresentation();
  const doorCalcSectionOpen = presentation ? doorCalculatorFeatureVisible(presentation) : false;
  const initialDesk = parseStoreClientsDeskTab(
    searchParams?.get("desk") ?? null,
    searchParams?.get("tab") ?? null,
  );
  const [desk, setDesk] = useState<StoreClientsDeskTab>(
    initialPartnerId ? "partners" : initialSiteLeadId ? "requests" : initialDesk,
  );
  const [appealsNewCount, setAppealsNewCount] = useState(0);
  const [requestsNewCount, setRequestsNewCount] = useState(0);
  const [requestsListEmpty, setRequestsListEmpty] = useState(false);
  const [atPartnersMounted, setAtPartnersMounted] = useState(
    () => Boolean(initialPartnerId) || initialDesk === "partners",
  );
  const [probedAtPartners, setProbedAtPartners] = useState<boolean | null>(null);
  const [doorQuotesProbe, setDoorQuotesProbe] = useState<DoorQuotesProbe | "loading">("loading");
  const [doorReloadToken, setDoorReloadToken] = useState(0);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const atPartnersAllowed = atPartnersMode === "always" ? true : probedAtPartners === true;
  const setAtPartnersProbe = useClientsDirectionProbeSetter("at-partners");
  const subviewOpen = chrome?.subviewOpen ?? false;
  const doorQuotesHidden =
    doorQuotesProbe === "loading" ||
    doorQuotesProbe === "forbidden" ||
    doorQuotesProbe === "missing";
  const doorQuotesTabsVisible = !doorQuotesHidden;
  const doorQuotesDeskVisible = doorQuotesTabsVisible && !doorCalcSectionOpen;
  const doorPurchasesTabVisible = includeDoorPurchases && doorQuotesDeskVisible;

  const appealsEmpty = chrome?.incoming === "proven_empty";
  const partnersEmpty = !atPartnersAllowed || chrome?.atPartners === "proven_empty";
  const allSectionsEmpty = appealsEmpty && partnersEmpty && requestsListEmpty;
  const resolvedDesk: StoreClientsDeskTab = (() => {
    if (desk === "partners" && !atPartnersAllowed) return "appeals";
    if ((desk === "quotes" || desk === "orders") && !doorQuotesDeskVisible) return "appeals";
    if (desk === "buys" && !doorPurchasesTabVisible) return "appeals";
    return desk;
  })();
  const showDeskTabs =
    !subviewOpen &&
    (doorQuotesDeskVisible || resolvedDesk !== "appeals" || !allSectionsEmpty);
  const partnersPanelMounted =
    atPartnersAllowed && (atPartnersMounted || resolvedDesk === "partners");

  const setDeskTab = useCallback(
    (next: StoreClientsDeskTab) => {
      setDesk(next);
      chrome?.setActiveDirection(next === "partners" ? "at-partners" : "incoming");
      if (next === "partners") setAtPartnersMounted(true);
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      params.delete("tab");
      params.delete("desk");
      if (next === "quotes" || next === "orders" || next === "buys") {
        params.set("tab", next);
      } else if (next !== "appeals") {
        params.set("desk", next);
      }
      const qs = params.toString();
      const path = qs ? `/clients?${qs}` : "/clients";
      window.history.replaceState(window.history.state, "", path);
    },
    [chrome, searchParams],
  );

  const bumpDoorQuotes = useCallback(() => {
    setDoorReloadToken((n) => n + 1);
  }, []);

  const onOrderCreated = useCallback(
    (_item: OrganizationDoorQuoteListItem) => {
      bumpDoorQuotes();
      setDeskTab("orders");
    },
    [bumpDoorQuotes, setDeskTab],
  );

  useEffect(() => {
    if (initialPartnerId && atPartnersAllowed) {
      setDesk("partners");
      chrome?.setActiveDirection("at-partners");
    }
  }, [initialPartnerId, atPartnersAllowed, chrome]);

  useEffect(() => {
    const fromUrl = parseStoreClientsDeskTab(
      searchParams?.get("desk") ?? null,
      searchParams?.get("tab") ?? null,
    );
    if (!initialPartnerId) setDesk(fromUrl);
    if (fromUrl === "partners") setAtPartnersMounted(true);
  }, [searchParams, initialPartnerId]);

  useEffect(() => {
    if (resolvedDesk === "partners") setAtPartnersMounted(true);
  }, [resolvedDesk]);

  useEffect(() => {
    let cancelled = false;
    setDoorQuotesProbe("loading");
    void probeOrganizationDoorQuotes().then((probe) => {
      if (!cancelled) setDoorQuotesProbe(probe);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchReceivingAppealsWorkspace({ bucket: "active" }).then((res) => {
      if (cancelled || !res.ok) return;
      const count = resolvedReceivingAppealsFreshCount(res.data);
      if (count != null) setAppealsNewCount(count);
    });
    const loadRequestsBadge = async () => {
      let total = 0;
      try {
        const leads = await fetchSiteClientLeads();
        total += countFreshSiteClientLeads(leads.assignments);
      } catch {
        /* optional */
      }
      if (includeMaterialRequests) {
        try {
          const mr = await fetchOrganizationMaterialRequestsNewCount();
          total += mr.newCount;
        } catch {
          /* optional */
        }
      }
      if (!cancelled) setRequestsNewCount(total);
    };
    void loadRequestsBadge();
    return () => {
      cancelled = true;
    };
  }, [includeMaterialRequests]);

  useEffect(() => {
    if (!setAtPartnersProbe && atPartnersMode !== "probe") return;
    const controller = new AbortController();
    let cancelled = false;
    setAtPartnersProbe?.("loading");
    void fetchObserverReferredAppeals({ signal: controller.signal }).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setProbedAtPartners(false);
        setAtPartnersProbe?.(res.code === "BLOCKED_CONTRACT" ? "blocked" : "error");
        return;
      }
      setProbedAtPartners(true);
      const eligible = isObserverDirectionIntroEligible({
        loadState: "ready",
        dataContract: { status: "ready" },
        appealsLength: res.appeals.length,
        filters: { q: "", period: "all", bucket: "active" },
      });
      setAtPartnersProbe?.(eligible ? "proven_empty" : "not_empty");
    }).catch(() => {});
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [setAtPartnersProbe, atPartnersMode]);

  const tabs = useMemo((): Array<{
    id: StoreClientsDeskTab;
    label: string;
    count?: number;
  }> => {
    const out: Array<{ id: StoreClientsDeskTab; label: string; count?: number }> = [
      { id: "appeals", label: "Обращения", count: appealsNewCount },
    ];
    if (doorQuotesDeskVisible) {
      out.push({ id: "quotes", label: "Просчёты" }, { id: "orders", label: "Заказы" });
    }
    if (doorPurchasesTabVisible) {
      out.push({ id: "buys", label: "Закупки" });
    }
    out.push({ id: "requests", label: "Заявки", count: requestsNewCount });
    if (atPartnersAllowed) {
      out.push({ id: "partners", label: "У партнёров" });
    }
    return out;
  }, [
    appealsNewCount,
    requestsNewCount,
    atPartnersAllowed,
    doorQuotesDeskVisible,
    doorPurchasesTabVisible,
  ]);

  const activeDesk: StoreClientsDeskTab = resolvedDesk;

  return (
    <div
      className={receivingStyles.clientsScope}
      data-testid="clients-direction-workspace"
      data-ca-clients-direction-mode={accessMode}
      data-ca-store-desk="true"
      data-ld-desk-tabs={showDeskTabs ? "visible" : "hidden"}
    >
      {showDeskTabs ? (
        <StoreClientsDeskTabs tabs={tabs} active={activeDesk} onChange={setDeskTab} />
      ) : null}
      {sayMessage ? (
        <p className={`notice ${deskSayStyles.say}`} role="status" data-testid="ch-desk-say">
          {sayMessage}
        </p>
      ) : null}
      <div hidden={activeDesk !== "appeals"} data-testid="ld-panel-appeals">
        <ReceivingAppealsWorkspace
          initialAppealId={initialAppealId}
          directionProbe="incoming"
          onAppealsFreshCountChange={setAppealsNewCount}
        />
      </div>
      {doorQuotesDeskVisible ? (
        <>
          <div hidden={activeDesk !== "quotes"} data-testid="ld-panel-quotes">
            <ClientsDoorQuotesWorkspace
              reloadToken={doorReloadToken}
              doorPurchasesBulkBuyEnabled={doorPurchasesTabVisible}
              onSay={setSayMessage}
              onOrderCreated={onOrderCreated}
              onPurchasesChanged={bumpDoorQuotes}
            />
          </div>
          <div hidden={activeDesk !== "orders"} data-testid="ld-panel-orders">
            <ClientsDoorOrdersWorkspace
              reloadToken={doorReloadToken}
              doorPurchasesBulkBuyEnabled={doorPurchasesTabVisible}
              onSay={setSayMessage}
              onPurchasesChanged={bumpDoorQuotes}
            />
          </div>
          {doorPurchasesTabVisible ? (
            <div hidden={activeDesk !== "buys"} data-testid="ld-panel-buys">
              <ClientsDoorPurchasesWorkspace reloadToken={doorReloadToken} onSay={setSayMessage} />
            </div>
          ) : null}
        </>
      ) : null}
      <div hidden={activeDesk !== "requests"} data-testid="ld-panel-requests">
        <ClientsRequestsWorkspace
          includeMaterialRequests={includeMaterialRequests}
          initialSiteLeadId={initialSiteLeadId}
          onCountsChange={setRequestsNewCount}
          onListEmptyChange={setRequestsListEmpty}
        />
      </div>
      {partnersPanelMounted ? (
        <div hidden={activeDesk !== "partners"} data-testid="ld-panel-partners">
          <ObserverPartnersWorkspace
            showHeading={false}
            directionProbe="at-partners"
            initialPartnerId={initialPartnerId}
          />
        </div>
      ) : null}
    </div>
  );
}