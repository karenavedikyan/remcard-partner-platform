import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearMiniAppSessionToken,
  getMiniAppSessionToken,
  MINI_APP_SESSION_TOKEN_HEADER,
  MINI_APP_SESSION_TOKEN_STORAGE_KEY,
  rememberMiniAppSessionTokenFromBody,
  setMiniAppSessionToken,
} from "./session-token";
import { buildMiniAppExtraHeaders } from "./mini-app-request-headers";

describe("mini-app session token", () => {
  beforeEach(() => {
    clearMiniAppSessionToken();
    sessionStorage.clear();
  });

  afterEach(() => {
    clearMiniAppSessionToken();
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it("exposes the agreed header name", () => {
    expect(MINI_APP_SESSION_TOKEN_HEADER).toBe("x-remcard-mini-app-token");
  });

  it("stores token in memory and sessionStorage", () => {
    const expiresAt = new Date(Date.now() + 60_000).toISOString();
    setMiniAppSessionToken("tok-abc", expiresAt);
    expect(getMiniAppSessionToken()).toBe("tok-abc");
    const raw = sessionStorage.getItem(MINI_APP_SESSION_TOKEN_STORAGE_KEY);
    expect(raw).toContain("tok-abc");
    expect(raw).not.toMatch(/Authorization/i);
  });

  it("restores from sessionStorage when memory is empty", () => {
    const expiresAt = new Date(Date.now() + 60_000).toISOString();
    sessionStorage.setItem(
      MINI_APP_SESSION_TOKEN_STORAGE_KEY,
      JSON.stringify({ token: "from-storage", expiresAt }),
    );
    expect(getMiniAppSessionToken()).toBe("from-storage");
  });

  it("returns null and clears when expired", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00.000Z"));
    setMiniAppSessionToken("old", "2026-01-01T11:00:00.000Z");
    expect(getMiniAppSessionToken()).toBeNull();
    expect(sessionStorage.getItem(MINI_APP_SESSION_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("rememberMiniAppSessionTokenFromBody ignores missing fields", () => {
    rememberMiniAppSessionTokenFromBody({ status: "ok", platform: "max" });
    expect(getMiniAppSessionToken()).toBeNull();
    rememberMiniAppSessionTokenFromBody({
      sessionToken: "body-tok",
      sessionTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    });
    expect(getMiniAppSessionToken()).toBe("body-tok");
  });

  it("buildMiniAppExtraHeaders includes token for all platforms when present", () => {
    const expiresAt = new Date(Date.now() + 60_000).toISOString();
    setMiniAppSessionToken("hdr-tok", expiresAt);
    const headers = buildMiniAppExtraHeaders("max", "cross_site_iframe");
    expect(headers[MINI_APP_SESSION_TOKEN_HEADER]).toBe("hdr-tok");
    expect(headers["x-remcard-mini-app-platform"]).toBe("max");
    expect(headers["x-remcard-mini-app-embedded"]).toBe("1");

    const telegram = buildMiniAppExtraHeaders("telegram", "default");
    expect(telegram[MINI_APP_SESSION_TOKEN_HEADER]).toBe("hdr-tok");
    expect(telegram["x-remcard-mini-app-embedded"]).toBeUndefined();
  });

  it("omits token header when none stored", () => {
    const headers = buildMiniAppExtraHeaders("max", "default");
    expect(headers[MINI_APP_SESSION_TOKEN_HEADER]).toBeUndefined();
  });
});
