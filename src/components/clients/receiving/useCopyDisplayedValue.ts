"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { copyToClipboard } from "@/components/ui/copyToClipboard";

/** @deprecated Prefer CopyButton; kept for multi-key copy feedback in receiving tables. */
export function useCopyDisplayedValue() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current != null) clearTimeout(timerRef.current);
    },
    [],
  );

  const copy = useCallback(async (key: string, text: string) => {
    const value = text.trim();
    if (!value || value === "—") return false;
    const result = await copyToClipboard(value);
    if (result === "ok" || result === "fallback") {
      setCopiedKey(key);
      if (timerRef.current != null) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? null : cur));
        timerRef.current = null;
      }, 1600);
      return true;
    }
    return false;
  }, []);

  return { copy, copiedKey };
}
