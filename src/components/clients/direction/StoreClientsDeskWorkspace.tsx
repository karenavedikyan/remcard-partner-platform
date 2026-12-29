"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { OwnerClientsAccessMode } from "@/components/clients/OwnerClientsModeContext";
import { ReceivingAppealsWorkspace } from "@/components/clients/receiving/ReceivingAppealsWorkspace";
import { ObserverPartnersWorkspace } from "@/components/clients/observer/ObserverPartnersWorkspace";
import { ClientsRequestsWorkspace } from "@/components/clients/requests/ClientsRequestsWorkspace";
import { fetchSiteClientLeads } from "@/lib/site-client-leads/api";
import { countFreshSiteClientLeads } from "@/lib/site-client-leads/status";
import {
  StoreClientsDeskTabs,
  type StoreClientsDeskTab,
} from "@/components/clients/direction/StoreClientsDeskTabs";
import {
  fetchReceivingAppealsWorkspace,
  isReceivingAppealActive,
  RECEIVING_SYSTEM_STAGE,
  receivingListHasMore,
} from "@/lib/clients-parity/receiving-appeals-api";
import { fetchObserverReferredAppeals } from "@/lib/clients-parity/fetch-observer-appeals";
import { isObserverDirectionIntroEligible } from "@/components/clients/new-partner-empty/clientsEmptyEligibility";
import {
  useClientsDirectionProbeSetter,
  useClientsPageChrome,
} from "@/components/clients/new-partner-empty/clientsPageChrome";
import { fetchOrganizationMaterialRequestsNewCount } from "@/lib/organization-material-requests/api";
import receivingStyles from "@/components/clients/receiving/receiving.module.css";

function parseStoreClientsDeskTab(deskRaw: string | null): StoreClientsDeskTab {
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
};

export function StoreClientsDeskWorkspace({
  accessMode,
  atPartnersMode = "always",
  initialAppealId,
  initialPartnerId = null,
  includeMaterialRequests = true,
  initialSiteLeadId = null,
}: Props) {
  const searchParams = useSearchParams();
  const chrome = useClientsPageChrome();
  const initialDesk = parseStoreClientsDeskTab(searchParams?.get("desk") ?? null);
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
  const atPartnersAllowed = atPartnersMode === "always" ? true : probedAtPartners === true;
  const setAtPartnersProbe = useClientsDirectionProbeSetter("at-partners");
  const subviewOpen = chrome?.subviewOpen ?? false;

  const appealsEmpty = chrome?.incoming === "proven_empty";
  const partnersEmpty = !atPartnersAllowed || chrome?.atPartners === "proven_empty";
  const allSectionsEmpty = appealsEmpty && partnersEmpty && requestsListEmpty;
  const resolvedDesk: StoreClientsDeskTab = (() => {
    if (desk === "partners" && !atPartnersAllowed) return "appeals";
    return desk;
  })();
  const showDeskTabs =
    !subviewOpen && (resolvedDesk !== "appeals" || !allSectionsEmpty);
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
      if (next !== "appeals") {
        params.set("desk", next);
      }
      const qs = params.toString();
      const path = qs ? `/clients?${qs}` : "/clients";
      window.history.replaceState(window.history.state, "", path);
    },
    [chrome, searchParams],
  );

  useEffect(() => {
    if (initialPartnerId && atPartnersAllowed) {
      setDesk("partners");
      chrome?.setActiveDirection("at-partners");
    }
  }, [initialPartnerId, atPartnersAllowed, chrome]);

  useEffect(() => {
    const fromUrl = parseStoreClientsDeskTab(searchParams?.get("desk") ?? null);
    if (!initialPartnerId) setDesk(fromUrl);
    if (fromUrl === "partners") setAtPartnersMounted(true);
  }, [searchParams, initialPartnerId]);

  useEffect(() => {
    if (resolvedDesk === "partners") setAtPartnersMounted(true);
  }, [resolvedDesk]);

  useEffect(() => {
    let cancelled = false;
    void fetchReceivingAppealsWorkspace({ bucket: "active" }).then((res) => {
      if (cancelled || !res.ok || receivingListHasMore(res.data)) return;
      const fresh = (res.data.appeals ?? []).filter(
        (a) => isReceivingAppealActive(a) && a.stageId === RECEIVING_SYSTEM_STAGE.NEW,
      ).length;
      setAppealsNewCount(fresh);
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
    out.push({ id: "requests", label: "Заявки", count: requestsNewCount });
    if (atPartnersAllowed) {
      out.push({ id: "partners", label: "У партнёров" });
    }
    return out;
  }, [appealsNewCount, requestsNewCount, atPartnersAllowed]);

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
      <div hidden={activeDesk !== "appeals"} data-testid="ld-panel-appeals">
        <ReceivingAppealsWorkspace initialAppealId={initialAppealId} directionProbe="incoming" />
      </div>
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