"use client";

import { useEffect, type ReactNode } from "react";
import { STAGE_VIEW_ONLY_MESSAGE } from "@/lib/repair-projects/team-rights-logic";

type Props = {
  children: ReactNode;
  onBlocked?: (message: string) => void;
};

function isAllowedClick(target: HTMLElement): boolean {
  if (target.closest('[data-testid^="rt-stage-tab-"]')) return true;
  const summary = target.closest("summary");
  if (summary) {
    const details = summary.parentElement;
    if (
      details?.matches(
        "details.rt-step, details.rt-step-more, details.rt-more, details.rt-memo, details[data-testid='rt-sub']",
      )
    ) {
      return true;
    }
  }
  return false;
}

export function RtViewOnlyGuard({ children, onBlocked }: Props) {
  useEffect(() => {
    const notify = () => {
      onBlocked?.(STAGE_VIEW_ONLY_MESSAGE);
    };

    const guard = (e: Event) => {
      const box = (e.target as HTMLElement | null)?.closest?.('[data-testid="rt-viewonly"]');
      if (!box) return;
      const stop = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
        notify();
      };
      if (e.type !== "click") {
        stop();
        return;
      }
      const target = e.target as HTMLElement;
      if (isAllowedClick(target)) return;
      if (
        target.closest("input, select, textarea, label, button, a[href], [role='button']")
      ) {
        stop();
      }
    };

    for (const ev of ["click", "change", "submit"] as const) {
      document.addEventListener(ev, guard, true);
    }
    return () => {
      for (const ev of ["click", "change", "submit"] as const) {
        document.removeEventListener(ev, guard, true);
      }
    };
  }, [onBlocked]);

  return (
    <div className="rt-viewonly" data-testid="rt-viewonly">
      {children}
    </div>
  );
}