"use client";

import { Suspense, useMemo } from "react";
import { notFound, useSearchParams } from "next/navigation";
import { PartnerLinkInvitePanel } from "@/components/partners/PartnerLinkInvitePanel";
import type { ProProfileResponse } from "@/lib/types";
import type { MiniInviteLinkDirection } from "@/lib/mini-app/invite-wizard";

const SCENES = new Set([
  "step1-incoming",
  "step1-outgoing",
  "step2-incoming",
  "step2-outgoing",
  "step3-incoming",
  "step3-outgoing",
]);

function meProfile(): ProProfileResponse {
  return {
    user: {
      id: "fixture-company",
      displayName: "Кабинет QA",
      partnerType: "COMPANY",
      partnerActivities: ["SERVICE"],
      storeCategories: ["doors", "flooring", "handles"],
      specializations: [],
    },
    organization: { id: "org-fixture", name: "Кабинет QA", catalogStatus: "APPROVED" },
    programs: [],
  } as unknown as ProProfileResponse;
}

function FixtureInner() {
  const searchParams = useSearchParams();
  if (process.env.NODE_ENV === "production") notFound();

  const scene = searchParams.get("scene") ?? "step1-incoming";
  const theme = searchParams.get("theme") === "dark" ? "dark" : "light";
  if (!SCENES.has(scene)) notFound();

  const direction: MiniInviteLinkDirection = scene.includes("outgoing") ? "outgoing" : "incoming";
  const step = scene.startsWith("step2") ? 2 : scene.startsWith("step3") ? 3 : 1;

  const seed = useMemo(
    () => ({
      step: step as 1 | 2 | 3,
      recipientName: "Дом материалов",
      intendedType: "MASTER" as const,
      direction,
      note: "Здравствуйте! Приглашаю к сотрудничеству в RemCard по ссылке.",
    }),
    [direction, step],
  );

  return (
    <div
      data-theme={theme}
      data-testid={`link-invite-direction-fixture-${scene}-${theme}`}
      style={{
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: 24,
        background: theme === "dark" ? "#171a17" : "#f6f5f3",
        color: theme === "dark" ? "#f0f1ec" : "#252923",
      }}
    >
      <div
        role="dialog"
        aria-label="Пригласить по ссылке"
        style={{
          width: "min(620px, 100%)",
          margin: "0 auto",
          maxHeight: "94dvh",
          overflow: "auto",
          background: "var(--surface, #fff)",
          border: "1px solid var(--line, #e4e2dc)",
          borderRadius: 16,
          padding: "24px",
          boxSizing: "border-box",
          boxShadow: "0 12px 40px rgb(0 0 0 / 0.12)",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <h1 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700 }}>Пригласить по ссылке</h1>
        </header>
        <PartnerLinkInvitePanel
          key={`${scene}-${theme}`}
          meProfile={meProfile()}
          wizard
          showSectionTitle={false}
          onAnotherWay={() => undefined}
          fixtureSeed={seed}
        />
      </div>
    </div>
  );
}

export default function LinkInviteDirectionFixturePage() {
  return (
    <Suspense fallback={<p>Загрузка…</p>}>
      <FixtureInner />
    </Suspense>
  );
}
