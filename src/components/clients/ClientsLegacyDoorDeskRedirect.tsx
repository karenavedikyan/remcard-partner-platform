"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const MOVED_TABS = new Set(["quotes", "orders", "buys"]);

export function ClientsLegacyDoorDeskRedirect() {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const tab = searchParams?.get("tab");
    if (!tab || !MOVED_TABS.has(tab)) return;
    const rest = new URLSearchParams(searchParams?.toString() ?? "");
    rest.delete("tab");
    const qs = rest.toString();
    const target = qs
      ? `/doors-calculator?tab=${encodeURIComponent(tab)}&${qs}`
      : `/doors-calculator?tab=${encodeURIComponent(tab)}`;
    router.replace(target);
  }, [searchParams, router]);

  return null;
}