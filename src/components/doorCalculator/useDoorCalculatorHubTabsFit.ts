"use client";

import { useLayoutEffect, type RefObject } from "react";
import { doorCalculatorHubTabsEdge, doorCalculatorHubTabsFit } from "./doorCalculatorHubTabsFit";

type TabLike = { id: string; count?: number };

export function useDoorCalculatorHubTabsFit(
  tablistRef: RefObject<HTMLDivElement | null>,
  active: string,
  tabs: TabLike[],
): void {
  const tabsKey = tabs.map((t) => `${t.id}:${t.count ?? ""}`).join("|");

  useLayoutEffect(() => {
    const el = tablistRef.current;
    if (!el) return;

    const onScroll = () => doorCalculatorHubTabsEdge(el);
    const onResize = () => doorCalculatorHubTabsFit(el);

    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    const ro =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => doorCalculatorHubTabsFit(el))
        : null;
    ro?.observe(el);
    for (const child of el.children) {
      if (child instanceof HTMLElement) ro?.observe(child);
    }

    doorCalculatorHubTabsFit(el);

    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [tablistRef, active, tabsKey]);
}