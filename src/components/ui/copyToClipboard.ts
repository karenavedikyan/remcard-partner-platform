/**
 * Shared clipboard helper for the cabinet.
 * Prefer {@link CopyButton} / {@link useCopyToClipboard} in UI — do not call this from view code.
 */

export type CopyToClipboardResult = "ok" | "fallback" | "error";

export type CopyToClipboardOptions = {
  /** Prefer host/mini-app clipboard when provided. `false` → treat as failure. */
  copyFn?: (text: string) => Promise<boolean>;
};

/**
 * Copy `text` via Clipboard API, optional host `copyFn`, then `execCommand("copy")` fallback.
 * Returns `"ok"` on success, `"fallback"` when the off-DOM execCommand path was used,
 * `"error"` when nothing worked.
 */
export async function copyToClipboard(
  text: string,
  options: CopyToClipboardOptions = {},
): Promise<CopyToClipboardResult> {
  const value = text;
  if (!value) return "error";

  if (options.copyFn) {
    try {
      const ok = await options.copyFn(value);
      return ok ? "ok" : "error";
    } catch {
      return "error";
    }
  }

  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return "ok";
    }
  } catch {
    // fall through to execCommand
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok ? "fallback" : "error";
  } catch {
    return "error";
  }
}

export function focusAndSelectFallback(
  target: HTMLInputElement | HTMLTextAreaElement | null | undefined,
): void {
  if (!target) return;
  try {
    target.focus({ preventScroll: true });
  } catch {
    try {
      target.focus();
    } catch {
      /* ignore */
    }
  }
  try {
    target.select();
  } catch {
    /* ignore */
  }
}
