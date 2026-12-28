"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { isPartnerAssistantContext } from "@/lib/business-clients/assistant";
import { shouldPreferBusinessWorkplaceDispatch } from "@/lib/cabinet-presentation/resolve";
import type { OwnerClientsAccessMode } from "@/components/clients/OwnerClientsModeContext";
import { useOwnerClientsBusinessPartnerType } from "@/components/clients/OwnerClientsModeContext";
import { StoreClientsDeskWorkspace } from "@/components/clients/direction/StoreClientsDeskWorkspace";
import { AgentClientsList } from "@/components/agent-r03/AgentClientsList";
import type { ClientsParityDirection } from "@/lib/clients-parity/types";
import { ClientsDirectionTabs } from "./ClientsDirectionTabs";
import { ObserverPartnersWorkspace } from "../observer/ObserverPartnersWorkspace";
import { ReceivingAppealsWorkspace } from "@/components/clients/receiving/ReceivingAppealsWorkspace";
import { fetchObserverReferredAppeals } from "@/lib/clients-parity/fetch-observer-appeals";
import { isObserverDirectionIntroEligible } from "@/components/clients/new-partner-empty/clientsEmptyEligibility";
import {
  useClientsDirectionProbeSetter,
  useClientsPageChrome,
} from "@/components/clients/new-partner-empty/clientsPageChrome";
import styles from "@/components/clients/receiving/receiving.module.css";

type Props = {
  accessMode: OwnerClientsAccessMode;
};

function atPartnersTabEnabled(mode: OwnerClientsAccessMode): boolean {
  return mode === "specialist" || mode === "business";
}

type TabbedProps = {
  accessMode: "specialist" | "business";
  /**
   * "probe": the «у партнёров» direction exists only when `GET /api/pro/referred-appeals` answers 200
   * (employees, assistants). Any other answer hides it silently. Default: always offered (owners).
   */
  atPartnersMode?: "always" | "probe";
  initialAppealId?: string | null;
  /** `?direction=at-partners&partnerId=<receiver User.id>` from a partner row. */
  initialPartnerId?: string | null;
};

function ClientsDirectionTabbedPane({
  accessMode,
  atPartnersMode = "always",
  initialAppealId,
  initialPartnerId = null,
}: TabbedProps) {
  const [requestedDirection, setDirection] = useState<ClientsParityDirection>(
    initialPartnerId ? "at-partners" : "incoming",
  );
  const [atPartnersMounted, setAtPartnersMounted] = useState(Boolean(initialPartnerId));
  const [probedAtPartners, setProbedAtPartners] = useState<boolean | null>(null);
  const atPartnersAllowed = atPartnersMode === "always" ? true : probedAtPartners === true;
  const direction: ClientsParityDirection = atPartnersAllowed ? requestedDirection : "incoming";
  const chrome = useClientsPageChrome();
  const setAtPartnersProbe = useClientsDirectionProbeSetter("at-partners");
  const hideTabs = chrome?.hideDirectionTabs ?? false;
  const subviewOpen = chrome?.subviewOpen ?? false;
  const setActiveDirection = chrome?.setActiveDirection;

  const onDirectionChange = useCallback(
    (next: ClientsParityDirection) => {
      setDirection(next);
      setActiveDirection?.(next);
      if (next === "at-partners") {
        setAtPartnersMounted(true);
      }
    },
    [setActiveDirection],
  );

  useEffect(() => {
    if (initialPartnerId && atPartnersAllowed) setActiveDirection?.("at-partners");
  }, [initialPartnerId, atPartnersAllowed, setActiveDirection]);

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
    }).catch(() => {
      // The fetcher rethrows only a deliberate AbortError (unmount / re-run); other failures are results.
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [setAtPartnersProbe, atPartnersMode]);

  return (
    <div
      className={styles.clientsScope}
      data-testid="clients-direction-workspace"
      data-ca-clients-direction-mode={accessMode}
      data-ca-at-partners={
        atPartnersMode === "always" ? "enabled" : probedAtPartners === null ? "checking" : probedAtPartners ? "enabled" : "disabled"
      }
      data-clients-chrome-tabs-hidden={hideTabs ? "true" : undefined}
    >
      {hideTabs || subviewOpen || !atPartnersAllowed ? null : (
        <ClientsDirectionTabs direction={direction} onDirectionChange={onDirectionChange} />
      )}
      <div
        id="ca-clients-panel-incoming"
        role="tabpanel"
        aria-labelledby="ca-clients-tab-incoming"
        hidden={hideTabs ? false : direction !== "incoming"}
        data-testid="ca-clients-panel-incoming"
      >
        <ReceivingAppealsWorkspace initialAppealId={initialAppealId} directionProbe="incoming" />
      </div>
      {atPartnersMounted && atPartnersAllowed ? (
        <div
          id="ca-clients-panel-at-partners"
          role="tabpanel"
          aria-labelledby="ca-clients-tab-at-partners"
          hidden={hideTabs ? true : direction !== "at-partners"}
          data-testid="ca-clients-panel-at-partners"
        >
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

/** Hook-free role router: agent observer-only; tabbed roles keyed to reset subtree. */
export function ClientsDirectionWorkspace({ accessMode }: Props) {
  const searchParams = useSearchParams();
  const presentation = useCabinetPresentation();
  const businessPartnerType = useOwnerClientsBusinessPartnerType();
  const receivingReturn = searchParams?.get("direction") === "receiving";
  const initialAppealId = receivingReturn ? searchParams?.get("appealId")?.trim() || null : null;
  const initialPartnerId =
    searchParams?.get("direction") === "at-partners" ? searchParams?.get("partnerId")?.trim() || null : null;

  const leadClientsDesk =
    accessMode === "business" &&
    (businessPartnerType === "STORE" || businessPartnerType === "COMPANY");
  const initialSiteLeadId = searchParams?.get("lead")?.trim() || null;

  // Employees and assistants get the same pair of directions as an owner, but the «у партнёров» one only
  // when the server confirms access (`referred-appeals` 200). A denial hides it silently.
  const employeePane =
    (accessMode === "business" &&
      presentation &&
      shouldPreferBusinessWorkplaceDispatch({
        proContextRole: presentation.proContext?.role,
        workplacePartnerType: presentation.workplacePartnerType,
        workplacePartnerTypeSource: presentation.workplacePartnerTypeSource,
      })) ||
    (accessMode === "specialist" && isPartnerAssistantContext(presentation?.proContext));
  if (employeePane && (accessMode === "business" || accessMode === "specialist")) {
    if (leadClientsDesk && accessMode === "business") {
      return (
        <StoreClientsDeskWorkspace
          key={`business:${businessPartnerType ?? "lead"}:employee`}
          accessMode={accessMode}
          atPartnersMode="probe"
          initialAppealId={initialAppealId}
          initialPartnerId={initialPartnerId}
          includeMaterialRequests={businessPartnerType === "STORE"}
          includeDoorPurchases={false}
          initialSiteLeadId={initialSiteLeadId}
        />
      );
    }
    return (
      <ClientsDirectionTabbedPane
        key={`${accessMode}:employee`}
        accessMode={accessMode}
        atPartnersMode="probe"
        initialAppealId={initialAppealId}
        initialPartnerId={initialPartnerId}
      />
    );
  }

  if (accessMode === "agent") {
    return (
      <div className={styles.clientsScope} data-testid="clients-agent-observer">
        <ObserverPartnersWorkspace
          showHeading={false}
          directionProbe="at-partners"
          initialPartnerId={initialPartnerId}
        />
      </div>
    );
  }

  if (!atPartnersTabEnabled(accessMode)) {
    return <AgentClientsList accessMode={accessMode} />;
  }

  if (leadClientsDesk) {
    return (
      <StoreClientsDeskWorkspace
        key={`business:${businessPartnerType ?? "lead"}`}
        accessMode={accessMode}
        initialAppealId={initialAppealId}
        initialPartnerId={initialPartnerId}
        includeMaterialRequests={businessPartnerType === "STORE"}
        initialSiteLeadId={initialSiteLeadId}
      />
    );
  }

  return (
    <ClientsDirectionTabbedPane
      key={accessMode}
      accessMode={accessMode}
      initialAppealId={initialAppealId}
      initialPartnerId={initialPartnerId}
    />
  );
}
