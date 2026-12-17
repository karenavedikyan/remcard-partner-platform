"use client";

import { useEffect, useState } from "react";
import { remcardFetch } from "@/lib/api-client";
import type { PartnerSearchResult } from "@/lib/types";

export function usePartnerSearch(active: boolean, query: string, debounceMs = 280) {
  const [hits, setHits] = useState<PartnerSearchResult[]>([]);

  useEffect(() => {
    if (!active || query.trim().length < 2) {
      setHits([]);
      return;
    }
    const ac = new AbortController();
    const t = window.setTimeout(() => {
      void remcardFetch<{ partners: PartnerSearchResult[] }>(
        `/api/partnership/search?q=${encodeURIComponent(query.trim())}&limit=8`,
        { signal: ac.signal },
      )
        .then((data) => setHits(data.partners ?? []))
        .catch(() => {});
    }, debounceMs);
    return () => {
      ac.abort();
      window.clearTimeout(t);
    };
  }, [active, query, debounceMs]);

  return hits;
}