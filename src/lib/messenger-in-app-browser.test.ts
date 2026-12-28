import { describe, expect, it } from "vitest";
import {
  CABINET_MOBILE_MAX_WIDTH_PX,
  CABINET_VISUAL_VIEWPORT_BOTTOM_VAR,
  CABINET_VV_SYNC_HTML_ATTR,
  MESSENGER_IN_APP_BOOT_SCRIPT,
  MESSENGER_IN_APP_HTML_ATTR,
  MESSENGER_IN_APP_UA_PATTERNS,
  applyCabinetChromeHtmlFlags,
  hasMessengerInAppStaticSignals,
  hasTelegramWebAppUrlMarkers,
  isMessengerInAppBrowserUserAgent,
  isMessengerInAppReferrer,
  isMobileCoarsePointerCabinet,
  readVisualViewportLayoutBottomInset,
  readVisualViewportLayoutGap,
  resolveCabinetChromeState,
} from "./messenger-in-app-browser";

const TELEGRAM_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Telegram-iOS";
const SAFARI_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

function mockWin(overrides: Record<string, unknown> = {}): Window & typeof globalThis {
  const matchMedia = (query: string) => ({
    matches: query.includes("coarse"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  return {
    innerWidth: 390,
    innerHeight: 844,
    scrollY: 0,
    navigator: { userAgent: SAFARI_IOS_UA },
    location: { href: "https://prof.remcard.ru/", hash: "", search: "" },
    document: {
      referrer: "",
      documentElement: {
        setAttribute: () => undefined,
        removeAttribute: () => undefined,
      },
    },
    matchMedia,
    visualViewport: { offsetTop: 0, height: 844 },
    ...overrides,
  } as unknown as Window & typeof globalThis;
}

describe("isMessengerInAppBrowserUserAgent", () => {
  it("matches Telegram iOS in-app UA", () => {
    expect(isMessengerInAppBrowserUserAgent(TELEGRAM_IOS_UA)).toBe(true);
  });

  it("does not match mobile Safari without messenger token", () => {
    expect(isMessengerInAppBrowserUserAgent(SAFARI_IOS_UA)).toBe(false);
  });
});

describe("hasTelegramWebAppUrlMarkers", () => {
  it("detects tgWebApp in hash", () => {
    expect(hasTelegramWebAppUrlMarkers("#tgWebAppData=abc", "")).toBe(true);
  });

  it("detects tgWebApp in search", () => {
    expect(hasTelegramWebAppUrlMarkers("", "?tgWebAppVersion=7")).toBe(true);
  });

  it("ignores unrelated query strings", () => {
    expect(hasTelegramWebAppUrlMarkers("", "?theme=dark")).toBe(false);
  });
});

describe("isMessengerInAppReferrer", () => {
  it("detects t.me referrer", () => {
    expect(isMessengerInAppReferrer("https://t.me/remcard/123")).toBe(true);
  });

  it("detects telegram.org referrer", () => {
    expect(isMessengerInAppReferrer("https://web.telegram.org/k/")).toBe(true);
  });

  it("ignores prof.remcard.ru", () => {
    expect(isMessengerInAppReferrer("https://prof.remcard.ru/login")).toBe(false);
  });
});

describe("hasMessengerInAppStaticSignals", () => {
  it("detects TelegramWebviewProxy on Safari UA", () => {
    const win = mockWin({ TelegramWebviewProxy: {} });
    expect(hasMessengerInAppStaticSignals(win)).toBe(true);
  });

  it("detects TelegramWebview on Android WebView", () => {
    const win = mockWin({ TelegramWebview: {}, navigator: { userAgent: "Android" } });
    expect(hasMessengerInAppStaticSignals(win)).toBe(true);
  });

  it("detects TelegramGameProxy", () => {
    const win = mockWin({ TelegramGameProxy: { receiveEvent: () => undefined } });
    expect(hasMessengerInAppStaticSignals(win)).toBe(true);
  });

  it("detects Telegram.WebApp bridge", () => {
    const win = mockWin({ Telegram: { WebApp: {} } });
    expect(hasMessengerInAppStaticSignals(win)).toBe(true);
  });

  it("does not flag plain mobile Safari", () => {
    expect(hasMessengerInAppStaticSignals(mockWin())).toBe(false);
  });
});

describe("readVisualViewportLayoutGap", () => {
  it("detects offsetTop gap", () => {
    const win = mockWin({ visualViewport: { offsetTop: 40, height: 800 } });
    expect(readVisualViewportLayoutGap(win).hasDiscrepancy).toBe(true);
  });

  it("detects height delta above threshold", () => {
    const win = mockWin({
      innerHeight: 844,
      visualViewport: { offsetTop: 0, height: 840 },
    });
    expect(readVisualViewportLayoutGap(win).hasDiscrepancy).toBe(true);
  });

  it("reports no discrepancy when gap is zero", () => {
    const win = mockWin({
      innerHeight: 844,
      visualViewport: { offsetTop: 0, height: 844 },
    });
    expect(readVisualViewportLayoutGap(win).hasDiscrepancy).toBe(false);
  });
});

describe("resolveCabinetChromeState", () => {
  it("enables vv bottom sync without messenger flag when visual viewport diverges on mobile Safari", () => {
    const win = mockWin({
      visualViewport: { offsetTop: 80, height: 700 },
    });
    const state = resolveCabinetChromeState(win);
    expect(state.staticMessenger).toBe(false);
    expect(state.messengerInApp).toBe(false);
    expect(state.vvBottomSync).toBe(true);
  });

  it("enables vv bottom only path without static messenger when gap on mobile", () => {
    const state = resolveCabinetChromeState(
      mockWin({ visualViewport: { offsetTop: 0, height: 800 } }),
    );
    expect(state.vvBottomSync).toBe(true);
    expect(state.messengerInApp).toBe(false);
  });

  it("leaves desktop Safari unchanged when gap is zero", () => {
    const win = mockWin({
      innerWidth: 1386,
      matchMedia: () => ({
        matches: false,
        media: "",
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
    const state = resolveCabinetChromeState(win);
    expect(state.messengerInApp).toBe(false);
    expect(state.vvBottomSync).toBe(false);
  });

  it("leaves mobile Safari unchanged when visual viewport matches layout", () => {
    const state = resolveCabinetChromeState(
      mockWin({ visualViewport: { offsetTop: 0, height: 844 } }),
    );
    expect(state.messengerInApp).toBe(false);
    expect(state.vvBottomSync).toBe(false);
  });

  it("uses static signal without viewport gap on desktop", () => {
    const win = mockWin({
      innerWidth: 1440,
      TelegramWebviewProxy: {},
      matchMedia: () => ({
        matches: false,
        media: "",
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
    const state = resolveCabinetChromeState(win);
    expect(state.staticMessenger).toBe(true);
    expect(state.messengerInApp).toBe(true);
    expect(state.vvBottomSync).toBe(false);
  });
});

describe("applyCabinetChromeHtmlFlags", () => {
  it("sets vv sync html attribute only when mobile gap is present without static messenger", () => {
    const attrs: Record<string, string | null> = {};
    const win = mockWin({
      visualViewport: { offsetTop: 50, height: 750 },
      document: {
        referrer: "",
        documentElement: {
          setAttribute: (name: string, value: string) => {
            attrs[name] = value;
          },
          removeAttribute: (name: string) => {
            attrs[name] = null;
          },
        },
      },
    });
    applyCabinetChromeHtmlFlags(win);
    expect(attrs[MESSENGER_IN_APP_HTML_ATTR]).toBeNull();
    expect(attrs[CABINET_VV_SYNC_HTML_ATTR]).toBe("1");
  });

  it("clears attributes when gap is zero on mobile Safari", () => {
    const attrs: Record<string, string | null> = {
      [MESSENGER_IN_APP_HTML_ATTR]: "1",
      [CABINET_VV_SYNC_HTML_ATTR]: "1",
    };
    const win = mockWin({
      visualViewport: { offsetTop: 0, height: 844 },
      document: {
        referrer: "",
        documentElement: {
          setAttribute: (name: string, value: string) => {
            attrs[name] = value;
          },
          removeAttribute: (name: string) => {
            attrs[name] = null;
          },
        },
      },
    });
    applyCabinetChromeHtmlFlags(win);
    expect(attrs[MESSENGER_IN_APP_HTML_ATTR]).toBeNull();
    expect(attrs[CABINET_VV_SYNC_HTML_ATTR]).toBeNull();
  });
});

describe("readVisualViewportLayoutBottomInset", () => {
  it("returns gap between layout and visual viewport bottom", () => {
    const win = mockWin({
      innerHeight: 800,
      visualViewport: { offsetTop: 100, height: 600 },
    });
    expect(readVisualViewportLayoutBottomInset(win)).toBe(100);
  });
});

describe("MESSENGER_IN_APP_BOOT_SCRIPT", () => {
  it("includes UA patterns, Telegram globals, tgWebApp and vv sync attr", () => {
    for (const pat of MESSENGER_IN_APP_UA_PATTERNS) {
      expect(MESSENGER_IN_APP_BOOT_SCRIPT).toContain(pat);
    }
    expect(MESSENGER_IN_APP_BOOT_SCRIPT).toContain("TelegramWebviewProxy");
    expect(MESSENGER_IN_APP_BOOT_SCRIPT).toContain("tgWebApp");
    expect(MESSENGER_IN_APP_BOOT_SCRIPT).toContain(CABINET_VV_SYNC_HTML_ATTR);
    expect(MESSENGER_IN_APP_BOOT_SCRIPT).toContain(String(CABINET_MOBILE_MAX_WIDTH_PX));
    expect(MESSENGER_IN_APP_BOOT_SCRIPT).not.toContain("if(staticM||(mobile&&gap))");
  });
});

describe("CABINET_VISUAL_VIEWPORT_BOTTOM_VAR", () => {
  it("is a valid custom property name", () => {
    expect(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR).toMatch(/^--/);
  });
});

describe("isMobileCoarsePointerCabinet", () => {
  it("is false above mobile width", () => {
    const win = mockWin({ innerWidth: CABINET_MOBILE_MAX_WIDTH_PX + 1 });
    expect(isMobileCoarsePointerCabinet(win)).toBe(false);
  });
});