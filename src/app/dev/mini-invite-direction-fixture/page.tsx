"use client";

import { Suspense, useMemo } from "react";
import { notFound, useSearchParams } from "next/navigation";
import { MiniAppInvitePartner } from "@/components/mini-app/MiniAppInvitePartner";
import type { MiniAppInviteContextResponse } from "@/lib/mini-app/api";
import type { MiniInviteLinkDirection } from "@/lib/mini-app/invite-wizard";
import miniStyles from "@/components/mini-app/mini-app.module.css";

const TERMS_CONTEXT: MiniAppInviteContextResponse = {
  kind: "terms",
  nameMaxLength: 80,
  noteMaxLength: 400,
  inviterBusinessSide: {
    principalUserId: "store-fixture",
    partnerType: "STORE",
    storeCategories: ["doors", "flooring"],
    specializations: [],
    tradeTermCategories: ["doors", "flooring"],
  },
  categoryPlan: { categories: ["doors", "flooring"], requiresIntendedType: true },
  direction: "incoming",
};

const SCENES = new Set(["step1-incoming", "step1-outgoing", "review-incoming", "review-outgoing"]);

function FixtureInner() {
  const searchParams = useSearchParams();
  if (process.env.NODE_ENV === "production") notFound();

  const scene = searchParams.get("scene") ?? "step1-incoming";
  const theme = searchParams.get("theme") === "dark" ? "dark" : "light";
  if (!SCENES.has(scene)) notFound();

  const direction: MiniInviteLinkDirection = scene.includes("outgoing") ? "outgoing" : "incoming";
  const step = scene.startsWith("review") ? 3 : 1;

  const seed = useMemo(
    () => ({
      step: step as 1 | 3,
      partnerName: "Дом материалов",
      intendedType: "MASTER" as const,
      direction,
      note: "Здравствуйте! Приглашаю к сотрудничеству в RemCard по ссылке.",
    }),
    [direction, step],
  );

  const context = useMemo(
    () => ({ ...TERMS_CONTEXT, direction }),
    [direction],
  );

  return (
    <div
      className={miniStyles.shell}
      data-theme={theme}
      data-testid={`mini-invite-direction-fixture-${scene}-${theme}`}
      style={{
        minHeight: "100vh",
        background: theme === "dark" ? "#1a1518" : "#f7f4f5",
        color: theme === "dark" ? "#f4eef1" : "#35252f",
        maxWidth: 480,
        margin: "0 auto",
      }}
    >
      <MiniAppInvitePartner
        key={`${scene}-${theme}`}
        actorUserId="fixture-store"
        platform="telegram"
        branchId={null}
        embeddedContext="default"
        partnersSearchUrl="https://prof.remcard.ru/partners"
        onBack={() => undefined}
        fixtureInviteContext={context}
        fixtureSeed={seed}
      />
    </div>
  );
}

export default function MiniInviteDirectionFixturePage() {
  return (
    <Suspense fallback={<p>Загрузка…</p>}>
      <FixtureInner />
    </Suspense>
  );
}
