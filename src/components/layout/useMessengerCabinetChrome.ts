"use client";

import { useEffect } from "react";
import {
  applyCabinetChromeHtmlFlags,
  clearCabinetVisualViewportBottomCss,
  resolveCabinetChromeState,
  syncCabinetVisualViewportBottomCss,
} from "@/lib/messenger-in-app-browser";

/** In-app / visual-viewport gap: non-sticky top (when flagged) + bottom aligned to visual viewport. */
export function useMessengerCabinetChrome(): void {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const sync = () => {
      const state = applyCabinetChromeHtmlFlags(window);
      if (state.vvBottomSync || state.messengerInApp) {
        syncCabinetVisualViewportBottomCss(window);
      } else {
        clearCabinetVisualViewportBottomCss(window);
      }
    };

    sync();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", sync);
    vv?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("scroll", sync, { passive: true });

    return () => {
      vv?.removeEventListener("resize", sync);
      vv?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("scroll", sync);
      const state = resolveCabinetChromeState(window);
      if (!state.vvBottomSync && !state.messengerInApp) {
        clearCabinetVisualViewportBottomCss(window);
      }
    };
  }, []);
}