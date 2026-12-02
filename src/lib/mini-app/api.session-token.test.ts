import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import {
  classifyMiniAppBootstrapFailure,
  miniAppExchangeSession,
  miniAppVerifyLoginCode,
} from "./api";
import {
  clearMiniAppSessionToken,
  getMiniAppSessionToken,
} from "./session-token";

vi.mock("@/lib/api-client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api-client")>("@/lib/api-client");
  return {
    ...actual,
    remcardFetch: vi.fn(),
    remcardFetchWithMeta: vi.fn(),
  };
});

import { remcardFetch } from "@/lib/api-client";

describe("mini-app api sessionToken capture", () => {
  beforeEach(() => {
    clearMiniAppSessionToken();
    sessionStorage.clear();
    vi.mocked(remcardFetch).mockReset();
  });

  afterEach(() => {
    clearMiniAppSessionToken();
    sessionStorage.clear();
  });

  it("stores sessionToken from POST /session", async () => {
    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
    vi.mocked(remcardFetch).mockResolvedValue({
      status: "ok",
      platform: "max",
      sessionToken: "session-from-exchange",
      sessionTokenExpiresAt: expiresAt,
    });
    const result = await miniAppExchangeSession("max", "init", {
      embeddedContext: "cross_site_iframe",
    });
    expect(result).toEqual({ status: "ok", platform: "max" });
    expect(getMiniAppSessionToken()).toBe("session-from-exchange");
  });

  it("stores sessionToken from POST /auth/verify-code", async () => {
    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
    vi.mocked(remcardFetch).mockResolvedValue({
      status: "ok",
      platform: "max",
      sessionToken: "session-from-otp",
      sessionTokenExpiresAt: expiresAt,
    });
    const result = await miniAppVerifyLoginCode("max", "init", "123456", {
      embeddedContext: "cross_site_iframe",
    });
    expect(result).toEqual({ status: "ok", platform: "max" });
    expect(getMiniAppSessionToken()).toBe("session-from-otp");
  });

  it("clears token on MINI_SESSION_MISSING bootstrap failure", () => {
    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
    sessionStorage.setItem(
      "remcard.mini-app.sessionToken.v1",
      JSON.stringify({ token: "stale", expiresAt }),
    );
    expect(getMiniAppSessionToken()).toBe("stale");
    const classified = classifyMiniAppBootstrapFailure(
      new RemcardApiError(401, "Нет сессии", { code: "MINI_SESSION_MISSING" }),
    );
    expect(classified?.status).toBe("session_missing");
    expect(getMiniAppSessionToken()).toBeNull();
  });
});
