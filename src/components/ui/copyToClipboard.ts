/**
 * Shared clipboard helper for the cabinet.
 * Prefer {@link CopyButton} / {@link useCopyToClipboard} in UI — do not call this from view code.
 */

export type CopyToClipboardResult = "ok" | "fallback" | "error";

export type CopyToClipboardOptions = {
  /** Prefer host/mini-app clipboard when provided. `false` → treat as failure. */
  copyFn?: (text: string) => Promise<boolean>;
};

async function tryClipboardApi(value: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function execCommandCopyFallback(value: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const ta = document.createElement("textarea");
  ta.value = value;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.left = "0";
  ta.style.top = "0";
  ta.style.width = "2em";
  ta.style.height = "2em";
  ta.style.padding = "0";
  ta.style.border = "none";
  ta.style.outline = "none";
  ta.style.boxShadow = "none";
  ta.style.background = "transparent";
  ta.style.opacity = "0";
  document.body.appendChild(ta);

  ta.removeAttribute("readonly");
  try {
    ta.focus({ preventScroll: true });
  } catch {
    try {
      ta.focus();
    } catch {
      /* ignore */
    }
  }
  try {
    ta.select();
  } catch {
    /* ignore */
  }
  try {
    ta.setSelectionRange(0, value.length);
  } catch {
    /* ignore */
  }

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }

  document.body.removeChild(ta);

  if (previousFocus && typeof previousFocus.focus === "function") {
    try {
      previousFocus.focus({ preventScroll: true });
    } catch {
      try {
        previousFocus.focus();
      } catch {
        /* ignore */
      }
    }
  }

  return ok;
}

function tryExecCommandCopy(value: string): CopyToClipboardResult {
  try {
    return execCommandCopyFallback(value) ? "fallback" : "error";
  } catch {
    return "error";
  }
}

/**
 * Copy `text` via optional host `copyFn`, Clipboard API, then `execCommand("copy")` fallback.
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
    let hostOk = false;
    try {
      hostOk = await options.copyFn(value);
    } catch {
      hostOk = false;
    }
    if (hostOk) return "ok";
    if (await tryClipboardApi(value)) return "ok";
    return tryExecCommandCopy(value);
  }

  if (await tryClipboardApi(value)) return "ok";
  return tryExecCommandCopy(value);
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
