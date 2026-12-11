"use client";

import { useEffect } from "react";
import {
  applyMessengerInAppHtmlFlag,
  clearCabinetVisualViewportBottomCss,
  detectMessengerInAppBrowser,
  syncCabinetVisualViewportBottomCss,
} from "@/lib/messenger-in-app-browser";

/** Telegram / MAX in-app: non-sticky top chrome + visual-viewport-aligned bottom nav. */
export function useMessengerCabinetChrome(): void {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const active = applyMessengerInAppHtmlFlag(window);

    if (!active) {
      clearCabinetVisualViewportBottomCss(window);
      return;
    }

    const sync = () => {
      syncCabinetVisualViewportBottomCss(window);
    };

    sync();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", sync);
    vv?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);

    return () => {
      vv?.removeEventListener("resize", sync);
      vv?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      if (!detectMessengerInAppBrowser(window)) {
        clearCabinetVisualViewportBottomCss(window);
      }
    };
  }, []);
}