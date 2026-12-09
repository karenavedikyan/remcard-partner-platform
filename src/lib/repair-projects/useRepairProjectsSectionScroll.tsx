"use client";

import { useEffect } from "react";
import { scrollRepairProjectsSectionToTop } from "@/lib/repair-projects/scroll-section";

export function useRepairProjectsSectionScroll(...deps: unknown[]): void {
  useEffect(() => {
    scrollRepairProjectsSectionToTop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller supplies navigation deps
  }, deps);
}