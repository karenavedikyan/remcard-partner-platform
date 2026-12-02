import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSessionRecoveryLoginHref,
  isAuthFlowComplete,
  mapAccessDeniedMessage,
  mapVerifyCodeError,
  messengerCodeResendHint,
  messengerCodeWaitHint,
  resolveAuthFlowFromReadiness,
  resolveDestinationAfterAuth,
  resolveReadyRegistrationAgentJoinDestination,
  resolveStepFromReadiness,
  sanitizeReturnTo,
  sessionRetryMessage,
} from "./auth-flow.ts";
import type { CabinetReadiness } from "./cabinet-readiness.ts";

const ready: CabinetReadiness = {
  nextStep: "ready",
  missingConsents: [],
  needsProfileOnboarding: false,
  canAccessCabinet: true,
  isEmployee: false,
  isAdmin: false,
};

const needsConsents: CabinetReadiness = {
  nextStep: "consents",
  missingConsents: [
    {
      kind: "TERMS",
      legalDocumentId: "d1",
      version: "1",
      url: "/terms",
      status: "missing",
    },
  ],
  needsProfileOnboarding: false,
  canAccessCabinet: false,
  isEmployee: false,
  isAdmin: false,
};

describe("sanitizeReturnTo", () => {
  it("allows safe internal paths", () => {
    assert.equal(sanitizeReturnTo("/scanner"), "/scanner");
    assert.equal(
      sanitizeReturnTo("/partners?terms=0b5d7a1e-3c2f-4f4e-9a88-1f2e3d4c5b6a"),
      "/partners?terms=0b5d7a1e-3c2f-4f4e-9a88-1f2e3d4c5b6a",
    );
    assert.equal(
      sanitizeReturnTo("/notifications?focus=0b5d7a1e-3c2f-4f4e-9a88-1f2e3d4c5b6a"),
      "/notifications?focus=0b5d7a1e-3c2f-4f4e-9a88-1f2e3d4c5b6a",
    );
    assert.equal(sanitizeReturnTo("/history/purchases/abc"), "/history/purchases/abc");
    assert.equal(sanitizeReturnTo("/invite/abc123token"), "/invite/abc123token");
  });

  it("rejects external, login loops and onboarding loops", () => {
    assert.equal(sanitizeReturnTo("https://evil.test"), null);
    assert.equal(sanitizeReturnTo("//evil.test"), null);
    assert.equal(sanitizeReturnTo("/login"), null);
    assert.equal(sanitizeReturnTo("/onboarding"), null);
    assert.equal(
      sanitizeReturnTo("/onboarding?partnerType=MASTER"),
      "/onboarding?partnerType=MASTER",
    );
    assert.equal(sanitizeReturnTo("/join/foo"), null);
  });

  it("allows /join as return target", () => {
    assert.equal(sanitizeReturnTo("/join"), "/join");
  });
});

describe("resolveStepFromReadiness", () => {
  it("routes session with pending consents to consents step", () => {
    assert.equal(resolveStepFromReadiness(needsConsents, true), "consents");
    assert.equal(resolveStepFromReadiness(ready, true), "loading_readiness");
    assert.equal(resolveStepFromReadiness(null, false), "provider");
    assert.equal(resolveStepFromReadiness(null, true), "session_retry");
  });

  it("routes employee without cabinet access to access_denied", () => {
    const employeeDenied: CabinetReadiness = {
      ...ready,
      canAccessCabinet: false,
      isEmployee: true,
    };
    assert.equal(resolveStepFromReadiness(employeeDenied, true), "access_denied");
  });
});

describe("isAuthFlowComplete", () => {
  it("detects ready cabinet access", () => {
    assert.equal(isAuthFlowComplete(ready), true);
    assert.equal(isAuthFlowComplete(needsConsents), false);
  });
});

describe("resolveAuthFlowFromReadiness", () => {
  it("shows login consents before profile onboarding for new CLIENT", () => {
    const client: CabinetReadiness = {
      nextStep: "consents",
      missingConsents: [
        {
          kind: "TERMS",
          legalDocumentId: "d1",
          version: "1",
          url: "/terms",
          status: "missing",
        },
        {
          kind: "PUBLIC_OFFER_PRO",
          legalDocumentId: "d2",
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
    assert.equal(resolveAuthFlowFromReadiness(client), "consents");
  });

  it("routes OWNER+PRO with cabinet access to complete", () => {
    const ownerPro: CabinetReadiness = {
      nextStep: "ready",
      missingConsents: [],
      needsProfileOnboarding: false,
      canAccessCabinet: true,
      isEmployee: false,
      isAdmin: true,
    };
    assert.equal(resolveAuthFlowFromReadiness(ownerPro), "complete");
    assert.equal(isAuthFlowComplete(ownerPro), true);
  });

  it("routes empty consents with denied access to access_denied", () => {
    const denied: CabinetReadiness = {
      nextStep: "ready",
      missingConsents: [],
      needsProfileOnboarding: false,
      canAccessCabinet: false,
      isEmployee: false,
      isAdmin: true,
    };
    assert.equal(resolveAuthFlowFromReadiness(denied), "access_denied");
    assert.match(mapAccessDeniedMessage(denied), /PRO/i);
  });

  it("routes to onboarding only after login consents are satisfied", () => {
    const profileOnly: CabinetReadiness = {
      nextStep: "profile",
      missingConsents: [
        {
          kind: "PUBLIC_OFFER_PRO",
          legalDocumentId: "d2",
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
    assert.equal(resolveAuthFlowFromReadiness(profileOnly), "onboarding");
  });
});

describe("resolveDestinationAfterAuth", () => {
  it("routes ready PRO to returnTo", () => {
    assert.equal(resolveDestinationAfterAuth(ready, "/scanner"), "/scanner");
    assert.equal(resolveDestinationAfterAuth(ready, "/profile"), "/profile");
    assert.equal(resolveDestinationAfterAuth(ready, "/partners"), "/partners");
  });

  it("defaults ready login without returnTo to root (agent /certificates handled on / page)", () => {
    assert.equal(resolveDestinationAfterAuth(ready, null), "/");
  });

  it("routes OWNER+PRO with cabinet access to returnTo despite isAdmin", () => {
    const ownerPro: CabinetReadiness = {
      ...ready,
      isAdmin: true,
    };
    assert.equal(resolveDestinationAfterAuth(ownerPro, "/scanner"), "/scanner");
  });

  it("routes CLIENT profile need to onboarding", () => {
    const profile: CabinetReadiness = {
      ...needsConsents,
      nextStep: "profile",
      needsProfileOnboarding: true,
      missingConsents: [],
    };
    assert.equal(resolveDestinationAfterAuth(profile, "/scanner"), "/onboarding?returnTo=%2Fscanner");
  });

  it("routes returning ready user to cabinet when registrationAgentJoin has plain join", () => {
    assert.equal(
      resolveDestinationAfterAuth(ready, "/join", { registrationAgentJoin: true }),
      "/partners",
    );
    assert.equal(
      resolveDestinationAfterAuth(ready, "/join?phase=finish", { registrationAgentJoin: true }),
      "/partners",
    );
    assert.equal(
      resolveDestinationAfterAuth(ready, "/scanner", { registrationAgentJoin: true }),
      "/scanner",
    );
  });

  it("preserves invite for ready user in agent registration auth return", () => {
    const joinReturn =
      "/join?phase=finish&invite=INVITE-QA&returnTo=%2Finvite%2FINVITE-QA";
    assert.equal(
      resolveDestinationAfterAuth(ready, joinReturn, { registrationAgentJoin: true }),
      "/invite/INVITE-QA",
    );
    assert.equal(resolveReadyRegistrationAgentJoinDestination(joinReturn), "/invite/INVITE-QA");
  });

  it("routes new registration profile user with invite to join finish", () => {
    const profile: CabinetReadiness = {
      ...needsConsents,
      nextStep: "profile",
      needsProfileOnboarding: true,
      missingConsents: [],
    };
    const joinReturn =
      "/join?phase=finish&invite=INVITE-QA&returnTo=%2Finvite%2FINVITE-QA";
    assert.equal(
      resolveDestinationAfterAuth(profile, joinReturn, { registrationAgentJoin: true }),
      joinReturn,
    );
  });

  it("rejects unsafe nested returnTo for ready agent join", () => {
    const joinReturn = "/join?phase=finish&invite=INVITE-QA&returnTo=https%3A%2F%2Fevil.test";
    assert.equal(
      resolveDestinationAfterAuth(ready, joinReturn, { registrationAgentJoin: true }),
      "/invite/INVITE-QA",
    );
    assert.equal(
      resolveReadyRegistrationAgentJoinDestination("/join?returnTo=%2F%2Fevil.test"),
      "/partners",
    );
  });

  it("routes legacy onboarding partnerType directly without returnTo loop", () => {
    const profile: CabinetReadiness = {
      ...needsConsents,
      nextStep: "profile",
      needsProfileOnboarding: true,
      missingConsents: [],
    };
    assert.equal(
      resolveDestinationAfterAuth(profile, "/onboarding?partnerType=STORE"),
      "/onboarding?partnerType=STORE",
    );
  });

  it("routes agent registration join to finish step instead of onboarding", () => {
    const profile: CabinetReadiness = {
      ...needsConsents,
      nextStep: "profile",
      needsProfileOnboarding: true,
      missingConsents: [],
    };
    assert.equal(
      resolveDestinationAfterAuth(profile, "/join", { registrationAgentJoin: true }),
      "/join?phase=finish",
    );
  });

  it("routes loginKey without draft into /join wizard, not OnboardingForm or consents", () => {
    const profileWithConsents: CabinetReadiness = {
      ...needsConsents,
      nextStep: "profile",
      needsProfileOnboarding: true,
    };
    assert.equal(
      resolveDestinationAfterAuth(profileWithConsents, "/join", { registrationJoinRestart: true }),
      "/join",
    );
    assert.equal(
      resolveDestinationAfterAuth(profileWithConsents, "/join?role=store&phase=finish", {
        registrationJoinRestart: true,
      }),
      "/join?role=store",
    );
    assert.equal(
      resolveDestinationAfterAuth(ready, "/join", { registrationJoinRestart: true }),
      "/partners",
    );
  });

  it("routes unsupported context to role notice instead of login loop", () => {
    const blocked: CabinetReadiness = {
      ...ready,
      canAccessCabinet: false,
      needsProfileOnboarding: false,
    };
    assert.equal(resolveDestinationAfterAuth(blocked, "/scanner"), "/?reason=role");
  });

  it("denies employee when backend has not granted cabinet access", () => {
    const employeeDenied: CabinetReadiness = {
      ...ready,
      canAccessCabinet: false,
      isEmployee: true,
      isAdmin: true,
    };
    assert.equal(resolveAuthFlowFromReadiness(employeeDenied), "access_denied");
    assert.equal(resolveDestinationAfterAuth(employeeDenied, "/scanner"), "/?reason=role");
  });

  it("blocks cabinet access for CLIENT without completed profile onboarding", () => {
    const clientIncomplete: CabinetReadiness = {
      ...needsConsents,
      nextStep: "profile",
      missingConsents: [],
      needsProfileOnboarding: true,
      canAccessCabinet: false,
    };
    assert.equal(isAuthFlowComplete(clientIncomplete), false);
    assert.equal(resolveAuthFlowFromReadiness(clientIncomplete), "onboarding");
  });

  it("allows employee when backend grants cabinet access", () => {
    const employeeReady: CabinetReadiness = {
      ...ready,
      canAccessCabinet: true,
      isEmployee: true,
    };
    assert.equal(isAuthFlowComplete(employeeReady), true);
    assert.equal(resolveDestinationAfterAuth(employeeReady, "/scanner"), "/scanner");
  });
});

describe("mapVerifyCodeError", () => {
  it("maps auth failures to user-facing messages", () => {
    assert.match(mapVerifyCodeError(401, { error: "x" }), /неверный/i);
    assert.match(mapVerifyCodeError(429, { retryAfter: 30 }), /30/);
    assert.match(mapVerifyCodeError(0, null), /соединение/i);
  });
});

describe("buildSessionRecoveryLoginHref", () => {
  it("passes safe final destination without onboarding wrapper", () => {
    assert.equal(
      buildSessionRecoveryLoginHref("/scanner"),
      "/login?reason=session&returnTo=%2Fscanner",
    );
    assert.equal(
      buildSessionRecoveryLoginHref("/history/purchases/abc"),
      "/login?reason=session&returnTo=%2Fhistory%2Fpurchases%2Fabc",
    );
  });

  it("rejects external and loop-prone returnTo values", () => {
    assert.equal(buildSessionRecoveryLoginHref("https://evil.test"), "/login?reason=session");
    assert.equal(
      buildSessionRecoveryLoginHref("/onboarding?returnTo=%2Fscanner"),
      "/login?reason=session",
    );
    assert.equal(buildSessionRecoveryLoginHref("/login"), "/login?reason=session");
  });
});

describe("sessionRetryMessage", () => {
  it("does not mention invalid code after session established", () => {
    assert.doesNotMatch(sessionRetryMessage("network"), /неверный/i);
    assert.doesNotMatch(sessionRetryMessage("server"), /неверный/i);
    assert.match(sessionRetryMessage("session_lost"), /войдите/i);
  });
});

describe("messenger code hints and verify errors", () => {
  it("points users back to the messenger chat", () => {
    assert.match(messengerCodeWaitHint("MAX"), /код пришёл в чат max/i);
    assert.match(messengerCodeResendHint("TELEGRAM"), /telegram/i);
    assert.match(
      mapVerifyCodeError(401, {
        error: "Код выдан для другого кабинета. Запросите новый код, начав вход на нужном сайте.",
      }),
      /другого кабинета/i,
    );
  });
});
