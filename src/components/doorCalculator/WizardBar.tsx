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
  /** Три действия на шаге расчёта: «Назад», «В просчёты», PDF; buy — закупка */
  layout?: "default" | "triple" | "buy";
}) {
  return (
    <div className="bar">
      <div
        className={`bar__in${
          layout === "triple" ? " bar__in--triple" : layout === "buy" ? " bar__in--buy" : ""
        }`}
        data-testid={
          layout === "triple" ? "door-bar-triple" : layout === "buy" ? "door-bar-buy" : undefined
        }
      >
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