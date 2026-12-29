"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { doorCalculatorFeatureVisible } from "@/lib/door-calculator/access";

const MOVED_TABS = new Set(["quotes", "orders", "buys"]);

export function ClientsLegacyDoorDeskRedirect() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const presentation = useCabinetPresentation();

  useEffect(() => {
    const tab = searchParams?.get("tab");
    if (!tab || !MOVED_TABS.has(tab)) return;
    if (!presentation || !doorCalculatorFeatureVisible(presentation)) return;
    const rest = new URLSearchParams(searchParams?.toString() ?? "");
    rest.delete("tab");
    const qs = rest.toString();
    const target = qs
      ? `/doors-calculator?tab=${encodeURIComponent(tab)}&${qs}`
      : `/doors-calculator?tab=${encodeURIComponent(tab)}`;
    router.replace(target);
  }, [searchParams, router, presentation]);

  return null;
}