"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  copyToClipboard,
  focusAndSelectFallback,
  type CopyToClipboardOptions,
} from "./copyToClipboard";

export type CopyStatus = "idle" | "copying" | "copied" | "error";

export const COPY_SUCCESS_HOLD_MS = 3000;

export const DEFAULT_COPY_ERROR_MESSAGE =
  "Не удалось скопировать автоматически. Текст выделен: скопируйте его вручную.";

export type UseCopyToClipboardOptions = CopyToClipboardOptions & {
  /** Hold «copied» feedback before returning to idle (default 3000). */
  holdMs?: number;
  fallbackTarget?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  onCopied?: (text: string) => void;
  /** Called after a failed copy (empty text, clipboard denied, host copyFn rejected). */
  onCopyFailed?: (text: string) => void;
  errorMessage?: string;
};

export type CopyCallOptions = {
  /** Per-call error text (e.g. a resolver failure) instead of the default guidance. */
  errorMessage?: string;
};

export type UseCopyToClipboardResult = {
  status: CopyStatus;
  statusMessage: string;
  copy: (text: string, copyOptions?: CopyCallOptions) => Promise<boolean>;
  reset: () => void;
};

export function useCopyToClipboard(
  options: UseCopyToClipboardOptions = {},
): UseCopyToClipboardResult {
  const {
    copyFn,
    holdMs = COPY_SUCCESS_HOLD_MS,
    fallbackTarget,
    onCopied,
    onCopyFailed,
    errorMessage = DEFAULT_COPY_ERROR_MESSAGE,
  } = options;

  const [status, setStatus] = useState<CopyStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const optionsRef = useRef({ copyFn, holdMs, fallbackTarget, onCopied, onCopyFailed, errorMessage });
  optionsRef.current = { copyFn, holdMs, fallbackTarget, onCopied, onCopyFailed, errorMessage };

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimer(), [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    setStatus("idle");
    setStatusMessage("");
  }, [clearTimer]);

  const copy = useCallback(
    async (text: string, copyOptions: CopyCallOptions = {}) => {
      const trimmed = text;
      if (!trimmed) {
        setStatus("error");
        setStatusMessage(copyOptions.errorMessage || optionsRef.current.errorMessage);
        focusAndSelectFallback(optionsRef.current.fallbackTarget?.current);
        optionsRef.current.onCopyFailed?.(trimmed);
        return false;
      }

      clearTimer();
      setStatus("copying");
      setStatusMessage("");

      const result = await copyToClipboard(trimmed, {
        copyFn: optionsRef.current.copyFn,
      });

      if (result === "ok" || result === "fallback") {
        setStatus("copied");
        setStatusMessage("");
        optionsRef.current.onCopied?.(trimmed);
        clearTimer();
        timerRef.current = setTimeout(() => {
          setStatus("idle");
          setStatusMessage("");
          timerRef.current = null;
        }, optionsRef.current.holdMs);
        return true;
      }

      setStatus("error");
      setStatusMessage(optionsRef.current.errorMessage);
      focusAndSelectFallback(optionsRef.current.fallbackTarget?.current);
      optionsRef.current.onCopyFailed?.(trimmed);
      return false;
    },
    [clearTimer],
  );

  return { status, statusMessage, copy, reset };
}
