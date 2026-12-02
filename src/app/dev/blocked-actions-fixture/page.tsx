"use client";

import { notFound } from "next/navigation";
import { useState } from "react";
import { CertificatePartnerPicker } from "@/components/recommendations/CertificatePartnerPicker";
import type { AvailablePartner, BlockedPartner } from "@/lib/certificate-types";
import {
  PARTNERSHIP_ALREADY_EXISTS_GUIDANCE,
  resolveNeedsBranchBlocked,
  resolveNoClientsBlocked,
} from "@/lib/mini-app/mini-cert-blocked";
import miniStyles from "@/components/mini-app/mini-app.module.css";
import inviteStyles from "@/components/partners/PartnerInviteDialog.module.css";
import { partnerSelectionKey } from "@/lib/specialist-certificate-create-ui";

const blocked: BlockedPartner[] = [
  {
    partnerUserId: "b1",
    partnershipId: null,
    reversePartnershipId: "rev-1",
    storeName: "Только встречное",
    partnerType: "STORE",
    reason: "DIRECTION_NOT_AGREED",
    nextStep: "invite_reciprocal",
    message: "Направление не согласовано: у вас нет договорённости на выдачу этому партнёру.",
    status: null,
  },
  {
    partnerUserId: "b2",
    partnershipId: "row-pending",
    reversePartnershipId: null,
    storeName: "Ждёт ответа",
    partnerType: "STORE",
    reason: "DIRECTION_PENDING",
    nextStep: "review_pending",
    message: "Приглашение ожидает ответа партнёра.",
    status: "INVITED",
  },
  {
    partnerUserId: "b3",
    partnershipId: "row-terms",
    reversePartnershipId: null,
    storeName: "Нулевой пул",
    partnerType: "STORE",
    reason: "NO_ISSUABLE_CATEGORIES",
    nextStep: "review_terms",
    message: "По всем категориям согласовано 0% — выдать сертификат нельзя.",
    status: "ACTIVE",
  },
];

function MiniBlockedCard({
  view,
  testId,
}: {
  view: ReturnType<typeof resolveNeedsBranchBlocked>;
  testId: string;
}) {
  return (
    <div className={miniStyles.blockedPanel} role="alert" data-testid={testId}>
      <strong className={miniStyles.certMetaTitle}>{view.title}</strong>
      <p>{view.body}</p>
      {view.contactHint ? <p className={miniStyles.footnote}>{view.contactHint}</p> : null}
      {view.actionLabel ? (
        <button type="button" className={miniStyles.primaryBtn}>
          {view.actionLabel}
        </button>
      ) : null}
    </div>
  );
}

const readyDemo: AvailablePartner = {
  partnershipId: "row-ready",
  storeUserId: "ready-1",
  storeName: "Готовый Магазин",
  city: "Москва",
  isSelfScan: false,
  programReady: true,
  categories: [
    {
      category: "doors",
      categoryLabel: "Двери",
      poolPercent: 10,
      discountPercent: 5,
      issuerPercent: 5,
      issuable: true,
    },
  ],
};

function BlockedPartnersFixture() {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  return (
    <CertificatePartnerPicker
      readyPartners={[readyDemo]}
      blockedPartners={blocked}
      programIncomplete={[
        {
          storeUserId: "store-ghost",
          storeName: "Удалённый пользователь",
          programMissing: ["city", "categories"],
          city: null,
        },
      ]}
      selectedKeys={selectedKeys}
      onTogglePartner={(partner) => {
        const key = partnerSelectionKey(partner);
        setSelectedKeys((prev) =>
          prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        );
      }}
      searchQuery={query}
      onSearchChange={setQuery}
      inviteHref="/partners"
    />
  );
}

export default function BlockedActionsFixturePage() {
  if (process.env.NODE_ENV === "production") notFound();

  const selectBranch = resolveNeedsBranchBlocked(true);
  const noBranch = resolveNeedsBranchBlocked(false);
  const noClients = resolveNoClientsBlocked();

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 960,
        margin: "0 auto",
        padding: 16,
        display: "grid",
        gap: 24,
        background: "#f7f3f5",
        minHeight: "100vh",
      }}
    >
      <h1 style={{ margin: 0, fontSize: 20 }}>Blocked actions fixture</h1>

      <section data-testid="fixture-mini-cert-blocks" style={{ display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>Mini-app certificate blocks</h2>
        <MiniBlockedCard view={selectBranch} testId="fixture-mini-select-branch" />
        <MiniBlockedCard view={noBranch} testId="fixture-mini-no-branch" />
        <MiniBlockedCard view={noClients} testId="fixture-mini-no-clients" />
      </section>

      <section data-testid="fixture-blocked-partners">
        <h2 style={{ margin: 0, fontSize: 16, marginBottom: 12 }}>Blocked partners</h2>
        <BlockedPartnersFixture />
      </section>

      <section data-testid="fixture-invite-already-exists">
        <h2 style={{ margin: 0, fontSize: 16, marginBottom: 12 }}>Invite already exists</h2>
        <div className={inviteStyles.dialog} style={{ position: "relative", maxHeight: "none" }}>
          <h3>Пригласить Опт Групп к сотрудничеству</h3>
          <div className={inviteStyles.error} role="alert">
            <p>{PARTNERSHIP_ALREADY_EXISTS_GUIDANCE}</p>
            <div className={inviteStyles.actions}>
              <button type="button">Открыть партнёрство</button>
              <button type="button" className={inviteStyles.cancel}>
                Выбрать другое направление
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
