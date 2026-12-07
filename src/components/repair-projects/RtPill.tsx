import type { ReactNode } from "react";

type Props = {
  tone?: "" | "accent" | "good";
  children: ReactNode;
  testId?: string;
};

export function RtPill({ tone = "", children, testId }: Props) {
  const toneClass = tone ? ` ${tone}` : "";
  return (
    <span className={`pill${toneClass}`} data-testid={testId}>
      {children}
    </span>
  );
}