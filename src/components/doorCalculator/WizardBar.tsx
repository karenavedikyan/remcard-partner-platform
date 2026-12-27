import type { ReactNode } from 'react';

export function WizardBar({
  children,
  hint,
  hintRole,
}: {
  children: ReactNode;
  hint?: string;
  hintRole?: "status" | "alert";
}) {
  return (
    <div className="bar">
      <div className="bar__in">{children}</div>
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