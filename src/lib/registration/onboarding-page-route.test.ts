import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CabinetReadiness } from "../cabinet-readiness.ts";
import { resolveOnboardingPageAction } from "./onboarding-page-route.ts";

const loginConsents: CabinetReadiness["missingConsents"] = [
  {
    kind: "PERSONAL_DATA",
    legalDocumentId: "privacy",
    version: "1",
    url: "/privacy",
    status: "missing",
  },
  {
    kind: "TERMS",
    legalDocumentId: "terms",
    version: "1",
    url: "/terms",
    status: "missing",
  },
];

describe("resolveOnboardingPageAction", () => {
  it("sends new partner with pending consents to join redirect before consents screen", () => {
    const readiness: CabinetReadiness = {
      nextStep: "profile",
      missingConsents: [
        ...loginConsents,
        {
          kind: "PUBLIC_OFFER_PRO",
          legalDocumentId: "offer",
          version: "1",
          url: "/legal/public-offer-pro",
          status: "missing",
        },
      ],
      needsProfileOnboarding: true,
      canAccessCabinet: false,
      isEmployee: false,
      isAdmin: false,
    };
    assert.deepEqual(resolveOnboardingPageAction(readiness, "/"), { type: "join_redirect" });
  });

  it("shows login consents only when profile is already ready", () => {
    const readiness: CabinetReadiness = {
      nextStep: "consents",
      missingConsents: loginConsents,
      needsProfileOnboarding: false,
      canAccessCabinet: false,
      isEmployee: false,
      isAdmin: false,
    };
    assert.deepEqual(resolveOnboardingPageAction(readiness, "/invite/ABC"), {
      type: "consents",
      returnTo: "/invite/ABC",
    });
    assert.deepEqual(resolveOnboardingPageAction(readiness, null), {
      type: "consents",
      returnTo: "/join",
    });
  });

  it("routes ready cabinet user to returnTo", () => {
    const readiness: CabinetReadiness = {
      nextStep: "ready",
      missingConsents: [],
      needsProfileOnboarding: false,
      canAccessCabinet: true,
      isEmployee: false,
      isAdmin: false,
    };
    assert.deepEqual(resolveOnboardingPageAction(readiness, "/partners"), {
      type: "cabinet",
      href: "/partners",
    });
    assert.deepEqual(resolveOnboardingPageAction(readiness, null), {
      type: "cabinet",
      href: "/",
    });
  });

  it("falls back to home when profile is ready but cabinet is denied", () => {
    const readiness: CabinetReadiness = {
      nextStep: "ready",
      missingConsents: [],
      needsProfileOnboarding: false,
      canAccessCabinet: false,
      isEmployee: false,
      isAdmin: false,
    };
    assert.deepEqual(resolveOnboardingPageAction(readiness, "/"), { type: "home" });
  });
});
