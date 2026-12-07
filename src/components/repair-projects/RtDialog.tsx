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
};

export function RtDialog({
  open,
  title,
  onClose,
  busy = false,
  sheetClassName,
  children,
  testId = "rt-dialog",
}: Props) {
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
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
  }, [open, busy]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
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
          <header className="rt-dialog-head row between">
            <h2 id={titleId}>{title}</h2>
            <button
              type="button"
              className="btn icon ghost"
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
    </div>,
    document.body,
  );
}