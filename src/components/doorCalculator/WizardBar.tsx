import type { ReactNode } from 'react';

export function WizardBar({
  children,
  hint,
  hintRole,
  layout = "default",
}: {
  children: ReactNode;
  hint?: string;
  hintRole?: "status" | "alert";
  /** Три или четыре действия на шаге расчёта; buy — закупка */
  layout?: "default" | "triple" | "quad" | "buy";
}) {
  const layoutClass =
    layout === "triple"
      ? " bar__in--triple"
      : layout === "quad"
        ? " bar__in--quad"
        : layout === "buy"
          ? " bar__in--buy"
          : "";
  const layoutTestId =
    layout === "triple"
      ? "door-bar-triple"
      : layout === "quad"
        ? "door-bar-quad"
        : layout === "buy"
          ? "door-bar-buy"
          : undefined;
  return (
    <div className="bar">
      <div className={`bar__in${layoutClass}`} data-testid={layoutTestId}>
        {children}
      </div>
      {hint ? (
        <div
          className={`bar__h${hintRole === "alert" ? " bar__h--warn" : ""}`}
          role={hintRole}
          data-testid={hintRole === "alert" ? "door-quote-bar-error" : undefined}
        >
          {hint}
        </div>
      ) : null}
    </div>
  );
}