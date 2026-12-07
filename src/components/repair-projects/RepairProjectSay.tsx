import type { ReactNode } from "react";
import { RtIconInfo } from "@/components/repair-projects/RepairProjectIcons";

type Props = {
  children: ReactNode;
};

export function RepairProjectSay({ children }: Props) {
  if (!children) return null;
  return (
    <p className="notice" role="status" data-testid="rt-say">
      <RtIconInfo />
      <span>{children}</span>
    </p>
  );
}