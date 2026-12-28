import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CABINET_VISUAL_VIEWPORT_BOTTOM_VAR,
  CABINET_VV_SYNC_HTML_ATTR,
  MESSENGER_IN_APP_HTML_ATTR,
} from "@/lib/messenger-in-app-browser";
import { useMessengerCabinetChrome } from "./useMessengerCabinetChrome";

const SAFARI_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

function Harness() {
  useMessengerCabinetChrome();
  return <div data-testid="harness" />;
}

function coarsePointerMatchMedia() {
  return (query: string) => ({
    matches: query.includes("coarse"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
    onchange: null,
  });
}

describe("useMessengerCabinetChrome", () => {
  const originalUa = navigator.userAgent;

  afterEach(() => {
    Object.defineProperty(navigator, "userAgent", {
      value: originalUa,
      configurable: true,
    });
    document.documentElement.removeAttribute(MESSENGER_IN_APP_HTML_ATTR);
    document.documentElement.removeAttribute(CABINET_VV_SYNC_HTML_ATTR);
    document.documentElement.style.removeProperty(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR);
    delete (window as { TelegramWebviewProxy?: unknown }).TelegramWebviewProxy;
    delete (window as { visualViewport?: VisualViewport }).visualViewport;
    Object.defineProperty(window, "innerWidth", { value: 1024, configurable: true, writable: true });
  });

  it("flags Safari-like mobile UA when visual viewport diverges", () => {
    Object.defineProperty(navigator, "userAgent", { value: SAFARI_IOS_UA, configurable: true });
    Object.defineProperty(window, "innerWidth", { value: 390, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 844, configurable: true });
    Object.defineProperty(window, "matchMedia", { value: coarsePointerMatchMedia(), configurable: true });
    Object.defineProperty(window, "visualViewport", {
      value: {
        height: 650,
        offsetTop: 80,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    render(<Harness />);

    expect(document.documentElement.hasAttribute(MESSENGER_IN_APP_HTML_ATTR)).toBe(false);
    expect(document.documentElement.getAttribute(CABINET_VV_SYNC_HTML_ATTR)).toBe("1");
    expect(
      document.documentElement.style.getPropertyValue(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR).trim(),
    ).toBe("114px");
  });

  it("detects TelegramWebviewProxy without Telegram UA", () => {
    Object.defineProperty(navigator, "userAgent", { value: SAFARI_IOS_UA, configurable: true });
    (window as { TelegramWebviewProxy?: object }).TelegramWebviewProxy = {};

    render(<Harness />);

    expect(document.documentElement.getAttribute(MESSENGER_IN_APP_HTML_ATTR)).toBe("1");
  });

  it("does not set flags for mobile Safari with zero viewport gap", () => {
    Object.defineProperty(navigator, "userAgent", { value: SAFARI_IOS_UA, configurable: true });
    Object.defineProperty(window, "innerWidth", { value: 390, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 844, configurable: true });
    Object.defineProperty(window, "matchMedia", { value: coarsePointerMatchMedia(), configurable: true });
    Object.defineProperty(window, "visualViewport", {
      value: {
        height: 844,
        offsetTop: 0,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    render(<Harness />);

    expect(document.documentElement.hasAttribute(MESSENGER_IN_APP_HTML_ATTR)).toBe(false);
    expect(document.documentElement.hasAttribute(CABINET_VV_SYNC_HTML_ATTR)).toBe(false);
    expect(document.documentElement.style.getPropertyValue(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR)).toBe(
      "",
    );
  });
});