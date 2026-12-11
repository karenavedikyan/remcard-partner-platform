import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CABINET_VISUAL_VIEWPORT_BOTTOM_VAR,
  MESSENGER_IN_APP_HTML_ATTR,
} from "@/lib/messenger-in-app-browser";
import { useMessengerCabinetChrome } from "./useMessengerCabinetChrome";

const TELEGRAM_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Telegram-iOS";

function Harness() {
  useMessengerCabinetChrome();
  return <div data-testid="harness" />;
}

describe("useMessengerCabinetChrome", () => {
  const originalUa = navigator.userAgent;

  afterEach(() => {
    Object.defineProperty(navigator, "userAgent", {
      value: originalUa,
      configurable: true,
    });
    document.documentElement.removeAttribute(MESSENGER_IN_APP_HTML_ATTR);
    document.documentElement.style.removeProperty(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR);
    delete (window as { Telegram?: unknown }).Telegram;
    delete (window as { visualViewport?: VisualViewport }).visualViewport;
  });

  it("sets html flag and syncs visual viewport bottom inset for Telegram UA", () => {
    Object.defineProperty(navigator, "userAgent", {
      value: TELEGRAM_IOS_UA,
      configurable: true,
    });
    Object.defineProperty(window, "innerHeight", { value: 844, configurable: true });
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

    expect(document.documentElement.getAttribute(MESSENGER_IN_APP_HTML_ATTR)).toBe("1");
    expect(
      document.documentElement.style.getPropertyValue(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR).trim(),
    ).toBe("114px");
  });

  it("does not set messenger flag for regular Safari UA", () => {
    Object.defineProperty(navigator, "userAgent", {
      value:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      configurable: true,
    });

    render(<Harness />);

    expect(document.documentElement.hasAttribute(MESSENGER_IN_APP_HTML_ATTR)).toBe(false);
  });
});