"use client";

import { notFound } from "next/navigation";
import { useMemo, useState } from "react";
import { CertificatePartnerPicker } from "@/components/recommendations/CertificatePartnerPicker";
import type { AvailablePartner, BlockedPartner } from "@/lib/certificate-types";
import { partnerSelectionKey } from "@/lib/specialist-certificate-create-ui";

function ready(id: string, name: string, city: string): AvailablePartner {
  return {
    partnershipId: `row-${id}`,
    storeUserId: id,
    storeName: name,
    city,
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
    recipientPolicy: {
      validityDays: 90,
      purchaseLimit: 3,
      minimumPurchaseAmount: null,
      promotionsCompatible: false,
      exclusionsText: null,
      policySource: "individual",
      validUntil: null,
    },
  };
}

function need(
  id: string,
  name: string,
  nextStep: BlockedPartner["nextStep"],
  reason: BlockedPartner["reason"] = "DIRECTION_NOT_AGREED",
): BlockedPartner {
  return {
    partnerUserId: id,
    partnershipId: nextStep === "invite_reciprocal" ? null : `row-${id}`,
    reversePartnershipId: nextStep === "invite_reciprocal" ? `rev-${id}` : null,
    storeName: name,
    partnerType: "STORE",
    reason,
    nextStep,
    message: "demo",
    status: nextStep === "review_pending" ? "INVITED" : nextStep === "review_terms" ? "PENDING" : null,
  };
}

const SCENES: Record<
  string,
  { ready: AvailablePartner[]; blocked: BlockedPartner[]; incomplete: AvailablePartner[] }
> = {
  few: {
    ready: [ready("r1", "Аурум Дорс", "Краснодар"), ready("r2", "Соляник", "Москва")],
    blocked: [
      need("n1", "Только встречное", "invite_reciprocal"),
      need("n2", "Ждёт ответа", "review_pending", "DIRECTION_PENDING"),
      need("n3", "Нулевой пул", "review_terms", "NO_ISSUABLE_CATEGORIES"),
    ],
    incomplete: [],
  },
  many: {
    ready: Array.from({ length: 4 }, (_, i) =>
      ready(`r${i}`, `Готовый партнёр ${i + 1}`, i % 2 ? "Москва" : "Казань"),
    ),
    blocked: Array.from({ length: 14 }, (_, i) =>
      need(
        `n${i}`,
        `Без условий ${i + 1}`,
        i % 3 === 0 ? "invite_reciprocal" : i % 3 === 1 ? "review_pending" : "review_terms",
        i % 3 === 1 ? "DIRECTION_PENDING" : i % 3 === 2 ? "NO_ISSUABLE_CATEGORIES" : "DIRECTION_NOT_AGREED",
      ),
    ),
    incomplete: [
      {
        ...ready("ghost", "Удалённый пользователь", ""),
        programReady: false,
        programMissing: ["city", "categories"],
        categories: [],
        city: null,
      },
    ],
  },
  "no-ready": {
    ready: [],
    blocked: [
      need("n1", "Магазин без условий", "invite_reciprocal"),
      need("n2", "Ожидает ответа", "review_pending", "DIRECTION_PENDING"),
    ],
    incomplete: [],
  },
  "no-needs": {
    ready: [ready("r1", "Единственный готовый", "Сочи")],
    blocked: [],
    incomplete: [],
  },
};

function Scene({
  sceneId,
  theme,
}: {
  sceneId: string;
  theme: "light" | "dark";
}) {
  const scene = SCENES[sceneId] ?? SCENES.few!;
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const incomplete = useMemo(
    () =>
      scene.incomplete.map((p) => ({
        storeUserId: p.storeUserId,
        storeName: p.storeName,
        programMissing: p.programMissing,
        city: p.city,
        displayName: p.displayName,
      })),
    [scene.incomplete],
  );

  return (
    <section
      data-testid={`fixture-picker-${sceneId}-${theme}`}
      data-theme={theme}
      style={{
        background: theme === "dark" ? "#202520" : "#f7f3f5",
        color: theme === "dark" ? "#f2f1ee" : "#1d2e26",
        ["--surface" as string]: theme === "dark" ? "#202520" : "#ffffff",
        ["--offset" as string]: theme === "dark" ? "#2b312b" : "#f2f1ee",
        ["--muted" as string]: theme === "dark" ? "#a6aea4" : "#6c706a",
        ["--line" as string]: theme === "dark" ? "#394038" : "#e5e5df",
        ["--primary-fill" as string]: theme === "dark" ? "#b54844" : "#c12b2f",
        ["--soft" as string]: theme === "dark" ? "#3c2928" : "#fcf0ed",
        padding: 16,
        borderRadius: 16,
        border: "1px solid var(--line)",
      }}
    >
      <h2 style={{ margin: "0 0 12px", fontSize: 15 }}>
        {sceneId} · {theme}
      </h2>
      <CertificatePartnerPicker
        readyPartners={scene.ready}
        blockedPartners={scene.blocked}
        programIncomplete={incomplete}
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
        showInviteCta
      />
    </section>
  );
}

export default function CertPartnerPickerFixturePage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 960,
        margin: "0 auto",
        padding: 16,
        display: "grid",
        gap: 24,
        background: "#eceae4",
        minHeight: "100vh",
      }}
    >
      <h1 style={{ margin: 0, fontSize: 20 }}>Certificate partner picker fixture</h1>
      {(["few", "many", "no-ready", "no-needs"] as const).map((sceneId) => (
        <div key={sceneId} style={{ display: "grid", gap: 16 }}>
          <Scene sceneId={sceneId} theme="light" />
          <Scene sceneId={sceneId} theme="dark" />
        </div>
      ))}
    </main>
  );
}
