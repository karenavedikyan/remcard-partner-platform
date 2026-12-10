"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Props = {
  testId?: string;
  className?: string;
  summaryClassName?: string;
  summaryLabel: ReactNode;
  summaryAriaLabel?: string;
  menuClassName?: string;
  disabled?: boolean;
  children: ReactNode;
  onItemSelect?: () => void;
  /** For layout snapshots: menu open on first paint. */
  defaultOpen?: boolean;
};

export function RtMoreMenu({
  testId = "rt-more",
  className = "rt-more",
  summaryClassName = "btn",
  summaryLabel,
  summaryAriaLabel,
  menuClassName,
  disabled,
  children,
  onItemSelect,
  defaultOpen = false,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const root = rootRef.current;
      if (root && !root.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [close, open]);

  return (
    <div
      ref={rootRef}
      className={`${className}${open ? " is-open" : ""}`}
      data-testid={testId}
      data-open={open || undefined}
    >
      <button
        type="button"
        className={["rt-more-trigger", summaryClassName].filter(Boolean).join(" ")}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        aria-label={summaryAriaLabel}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
      >
        {summaryLabel}
      </button>
      {open ? (
        <div
          id={menuId}
          className={["rt-more-menu", menuClassName].filter(Boolean).join(" ")}
          role="menu"
          onClick={() => {
            onItemSelect?.();
            close();
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}