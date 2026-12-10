"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  getFocusableElements,
  handleDialogTabKey,
  lockBodyScroll,
  unlockBodyScroll,
} from "@/lib/dialog-focus";

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  busy?: boolean;
  sheetClassName?: string;
  children: ReactNode;
  testId?: string;
  /** SSR layout snapshots (playwright): без portal и без блокировки скролла. */
  layoutInline?: boolean;
};

function focusDialogInitial(sheet: HTMLElement): void {
  const body = sheet.querySelector(".rt-dialog-body");
  const scope = body instanceof HTMLElement ? body : sheet;
  const auto = scope.querySelector<HTMLElement>("[data-rt-autofocus]");
  if (auto) {
    auto.focus({ preventScroll: true });
    return;
  }
  const primary = scope.querySelector<HTMLElement>(".btn.primary");
  if (primary) {
    primary.focus({ preventScroll: true });
    return;
  }
  const focusables = getFocusableElements(sheet);
  const inBody =
    body instanceof HTMLElement ? focusables.filter((el) => body.contains(el)) : focusables;
  (inBody[0] ?? focusables[0])?.focus({ preventScroll: true });
}

export function RtDialog({
  open,
  title,
  onClose,
  busy = false,
  sheetClassName,
  children,
  testId = "rt-dialog",
  layoutInline = false,
}: Props) {
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || layoutInline) return;
    const active = document.activeElement;
    returnFocusRef.current = active instanceof HTMLElement ? active : null;

    const frame = window.requestAnimationFrame(() => {
      const sheet = sheetRef.current;
      if (sheet) focusDialogInitial(sheet);
    });

    return () => {
      window.cancelAnimationFrame(frame);
      const el = returnFocusRef.current;
      if (el?.isConnected) {
        el.focus({ preventScroll: true });
      }
      returnFocusRef.current = null;
    };
  }, [layoutInline, open]);

  useEffect(() => {
    if (!open || layoutInline) return;
    lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (busy) return;
        onCloseRef.current();
        return;
      }
      const sheet = sheetRef.current;
      if (sheet) handleDialogTabKey(event, sheet);
    };
    const onFocusIn = (event: FocusEvent) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const target = event.target;
      if (target instanceof Node && sheet.contains(target)) return;
      event.stopPropagation();
      getFocusableElements(sheet)[0]?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("focusin", onFocusIn, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("focusin", onFocusIn, true);
      unlockBodyScroll();
    };
  }, [busy, layoutInline, open]);

  if (!open) return null;

  const sheet = (
    <div className="rt-scope" data-rt-dialog-root>
      <div
        className="rt-dialog-backdrop"
        role="presentation"
        data-testid={`${testId}-backdrop`}
        onClick={() => {
          if (busy) return;
          onCloseRef.current();
        }}
      >
        <div
          ref={sheetRef}
          className={["rt-dialog rt-dialog-sheet", sheetClassName].filter(Boolean).join(" ")}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-testid={testId}
          onClick={(event) => event.stopPropagation()}
        >
          <header className="rt-dialog-head">
            <h2 id={titleId}>{title}</h2>
            <button
              type="button"
              className="btn icon"
              aria-label="Закрыть"
              data-testid={`${testId}-close`}
              disabled={busy}
              onClick={() => {
                if (busy) return;
                onCloseRef.current();
              }}
            >
              <RtIconByName name="x" />
            </button>
          </header>
          <div className="rt-dialog-body">{children}</div>
        </div>
      </div>
    </div>
  );

  if (layoutInline) return sheet;
  if (typeof document === "undefined") return null;

  return createPortal(sheet, document.body);
}