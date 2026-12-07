import type { ReactNode } from "react";

type Props = {
  pressed?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  testId?: string;
};

export function RtPick({ pressed, onClick, children, className = "", disabled, testId }: Props) {
  return (
    <button
      type="button"
      className={`rt-pick${pressed ? " is-on" : ""}${className ? ` ${className}` : ""}`}
      aria-pressed={pressed ? "true" : "false"}
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
    >
      {children}
    </button>
  );
}