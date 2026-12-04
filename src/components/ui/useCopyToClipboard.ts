"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  copyToClipboard,
  focusAndSelectFallback,
  type CopyToClipboardOptions,
} from "./copyToClipboard";

export type CopyStatus = "idle" | "copying" | "copied" | "error";

export const COPY_SUCCESS_HOLD_MS = 3000;

/** When a fallback field was focused and selected. */
export const DEFAULT_COPY_ERROR_MESSAGE =
  "Не удалось скопировать автоматически. Текст выделен: скопируйте его вручную.";

/** When there is no fallback field to select. */
export const DEFAULT_COPY_ERROR_MESSAGE_NO_SELECTION =
  "Не удалось скопировать автоматически. Выделите текст и скопируйте его вручную.";

export type FallbackFieldRef = RefObject<HTMLInputElement | HTMLTextAreaElement | null>;

export function resolveCopyErrorMessage(
  fallbackTarget: FallbackFieldRef | undefined,
  explicit?: string,
): string {
  if (explicit) return explicit;
  if (fallbackTarget?.current) return DEFAULT_COPY_ERROR_MESSAGE;
  return DEFAULT_COPY_ERROR_MESSAGE_NO_SELECTION;
}

export type UseCopyToClipboardOptions = CopyToClipboardOptions & {
  /** Hold «copied» / «error» feedback before returning to idle (default 3000). */
  holdMs?: number;
  fallbackTarget?: FallbackFieldRef;
  onCopied?: (text: string) => void;
  /** Called after a failed copy (empty text, clipboard denied, host copyFn rejected). */
  onCopyFailed?: (text: string) => void;
  /** Overrides the default guidance (which depends on whether a fallback field exists). */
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
    errorMessage,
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

  const scheduleIdle = useCallback(() => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      setStatus("idle");
      setStatusMessage("");
      timerRef.current = null;
    }, optionsRef.current.holdMs);
  }, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    setStatus("idle");
    setStatusMessage("");
  }, [clearTimer]);

  const fail = useCallback(
    (text: string, callErrorMessage?: string) => {
      const field = optionsRef.current.fallbackTarget?.current ?? null;
      focusAndSelectFallback(field);
      const message = resolveCopyErrorMessage(
        optionsRef.current.fallbackTarget,
        callErrorMessage || optionsRef.current.errorMessage,
      );
      setStatus("error");
      setStatusMessage(message);
      optionsRef.current.onCopyFailed?.(text);
      scheduleIdle();
      return false as const;
    },
    [scheduleIdle],
  );

  const copy = useCallback(
    async (text: string, copyOptions: CopyCallOptions = {}) => {
      const trimmed = text;
      if (!trimmed) {
        return fail(trimmed, copyOptions.errorMessage);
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
        scheduleIdle();
        return true;
      }

      return fail(trimmed, copyOptions.errorMessage);
    },
    [clearTimer, fail, scheduleIdle],
  );

  return { status, statusMessage, copy, reset };
}
