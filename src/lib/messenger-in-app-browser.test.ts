import { describe, expect, it } from "vitest";
import {
  CABINET_VISUAL_VIEWPORT_BOTTOM_VAR,
  MESSENGER_IN_APP_BOOT_SCRIPT,
  MESSENGER_IN_APP_HTML_ATTR,
  MESSENGER_IN_APP_UA_PATTERNS,
  detectMessengerInAppBrowser,
  isMessengerInAppBrowserUserAgent,
  readVisualViewportLayoutBottomInset,
} from "./messenger-in-app-browser";

const TELEGRAM_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Telegram-iOS";

describe("isMessengerInAppBrowserUserAgent", () => {
  it("matches Telegram iOS in-app UA", () => {
    expect(isMessengerInAppBrowserUserAgent(TELEGRAM_IOS_UA)).toBe(true);
  });

  it("matches MAX iOS UA", () => {
    expect(isMessengerInAppBrowserUserAgent("Mozilla/5.0 MAX-iOS/1.0")).toBe(true);
  });

  it("does not match desktop Safari", () => {
    expect(
      isMessengerInAppBrowserUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      ),
    ).toBe(false);
  });

  it("does not match mobile Safari without messenger token", () => {
    expect(
      isMessengerInAppBrowserUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);
  });
});

describe("detectMessengerInAppBrowser", () => {
  it("detects via Telegram.WebApp bridge without UA", () => {
    const win = {
      navigator: { userAgent: "Mozilla/5.0 Safari" },
      Telegram: { WebApp: {} },
    } as unknown as Window & typeof globalThis;
    expect(detectMessengerInAppBrowser(win)).toBe(true);
  });

  it("detects via MAX WebApp bridge", () => {
    const win = {
      navigator: { userAgent: "Mozilla/5.0 Safari" },
      WebApp: {},
    } as unknown as Window & typeof globalThis;
    expect(detectMessengerInAppBrowser(win)).toBe(true);
  });
});

describe("readVisualViewportLayoutBottomInset", () => {
  it("returns gap between layout and visual viewport bottom", () => {
    const win = {
      innerHeight: 800,
      visualViewport: { offsetTop: 100, height: 600 },
    } as unknown as Window & typeof globalThis;
    expect(readVisualViewportLayoutBottomInset(win)).toBe(100);
  });

  it("clamps negative inset to zero", () => {
    const win = {
      innerHeight: 800,
      visualViewport: { offsetTop: 0, height: 820 },
    } as unknown as Window & typeof globalThis;
    expect(readVisualViewportLayoutBottomInset(win)).toBe(0);
  });
});

describe("MESSENGER_IN_APP_BOOT_SCRIPT", () => {
  it("includes every UA pattern and html attribute", () => {
    for (const pat of MESSENGER_IN_APP_UA_PATTERNS) {
      expect(MESSENGER_IN_APP_BOOT_SCRIPT).toContain(pat);
    }
    expect(MESSENGER_IN_APP_BOOT_SCRIPT).toContain(MESSENGER_IN_APP_HTML_ATTR);
    expect(MESSENGER_IN_APP_BOOT_SCRIPT).toContain("Telegram.WebApp");
  });
});

describe("CABINET_VISUAL_VIEWPORT_BOTTOM_VAR", () => {
  it("is a valid custom property name", () => {
    expect(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR).toMatch(/^--/);
  });
});