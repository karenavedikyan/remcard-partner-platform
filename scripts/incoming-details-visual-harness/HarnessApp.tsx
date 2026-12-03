"use client";

import { useSyncExternalStore } from "react";
import { AgentPartnerCollection } from "@/components/partners/AgentPartnerCollection";
import type { AgentListViewMode } from "@/components/partners/AgentR04ListToolbar";
import type { Partnership } from "@/lib/types";

const ME = "store-harness";

const incomingActive: Partnership = {
  id: "ps-incoming-1",
  status: "ACTIVE",
  initiatedBy: "partner-a",
  pendingProposedBy: null,
  note: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  storeUserId: ME,
  proUserId: "partner-a",
  terms: [
    {
      id: "t-doors",
      category: "doors",
      categoryLabel: "Двери",
      storePercent: 12,
      isExcluded: false,
      minMargin: null,
    },
    {
      id: "t-floor",
      category: "flooring",
      categoryLabel: "Напольные покрытия",
      storePercent: 8,
      isExcluded: false,
      minMargin: null,
    },
    {
      id: "t-paint",
      category: "paint",
      categoryLabel: "Краска / ЛКМ",
      storePercent: 0,
      isExcluded: true,
      minMargin: null,
    },
  ],
  storeUser: {
    id: ME,
    displayName: "Магазин Юг",
    city: "Краснодар",
    specializations: [],
    storeCategories: ["doors"],
    partnerType: "STORE",
  },
  proUser: {
    id: "partner-a",
    displayName: "Ателье «Северный свет»",
    city: "Казань",
    specializations: [],
    storeCategories: ["doors", "flooring"],
    partnerType: "COMPANY",
    partnerActivities: ["COMPANY"],
  },
  listPreference: { personalAlias: null, archivedAt: null, hiddenAt: null },
  directionInfo: {
    direction: "incoming",
    issuerUserId: "partner-a",
    receiverUserId: ME,
    legacyInverted: false,
    counterpartyUserId: "partner-a",
    reversePartnershipId: null,
    reverseStatus: null,
  },
} as Partnership;

const outgoingActive: Partnership = {
  ...incomingActive,
  id: "ps-outgoing-1",
  storeUserId: "partner-b",
  proUserId: ME,
  storeUser: {
    id: "partner-b",
    displayName: "Салон «Двери Плюс»",
    city: "Сочи",
    specializations: [],
    storeCategories: ["doors"],
    partnerType: "STORE",
  },
  proUser: {
    id: ME,
    displayName: "Магазин Юг",
    city: "Краснодар",
    specializations: [],
    storeCategories: ["doors"],
    partnerType: "STORE",
  },
  directionInfo: {
    direction: "outgoing",
    issuerUserId: ME,
    receiverUserId: "partner-b",
    legacyInverted: false,
    counterpartyUserId: "partner-b",
    reversePartnershipId: null,
    reverseStatus: null,
  },
} as Partnership;

const rowRestrictions = {
  "ps-incoming-1": { validityDays: 30, purchaseLimit: 2 },
  "ps-outgoing-1": { validityDays: 14, purchaseLimit: 1 },
};

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

function readScene(): string {
  return window.location.hash.replace(/^#\/?/, "") || "incoming-list";
}

const SCENES: Record<
  string,
  {
    title: string;
    partnerships: Partnership[];
    viewMode: AgentListViewMode;
  }
> = {
  "incoming-list": {
    title: "Нас рекомендуют — список",
    partnerships: [incomingActive],
    viewMode: "list",
  },
  "incoming-cards": {
    title: "Нас рекомендуют — карточки",
    partnerships: [incomingActive],
    viewMode: "cards",
  },
  "outgoing-list": {
    title: "Мы рекомендуем — список (контроль)",
    partnerships: [outgoingActive],
    viewMode: "list",
  },
  "outgoing-cards": {
    title: "Мы рекомендуем — карточки (контроль)",
    partnerships: [outgoingActive],
    viewMode: "cards",
  },
};

export function HarnessApp() {
  const scene = useSyncExternalStore(subscribe, readScene, () => "incoming-list");
  const config = SCENES[scene] ?? SCENES["incoming-list"]!;

  return (
    <div data-testid="incoming-details-harness" style={{ padding: 16, maxWidth: 1310, margin: "0 auto" }}>
      <header style={{ marginBottom: 16 }}>
        <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
          Incoming details visual harness — synthetic fixtures
        </p>
        <h1 style={{ margin: "4px 0 0", fontSize: 22 }}>{config.title}</h1>
      </header>
      <AgentPartnerCollection
        partnerships={config.partnerships}
        meId={ME}
        viewMode={config.viewMode}
        busyId={null}
        onRunAction={() => {}}
        onUpdated={() => {}}
        termRequests={{}}
        onLoadTermRequests={() => {}}
        expandedTermPartnershipId={null}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onToggleSelectAll={() => {}}
        page={0}
        pageSize={10}
        totalCount={config.partnerships.length}
        onPageChange={() => {}}
        onPageSizeChange={() => {}}
        presentationVariant="active"
        compactCooperation
        directionAudience="business-store-r04"
        rowRestrictions={rowRestrictions}
      />
    </div>
  );
}
