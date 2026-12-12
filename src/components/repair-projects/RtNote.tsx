import type { ReactNode } from "react";
import { RtIconInfo } from "@/components/repair-projects/RepairProjectIcons";

type Props = {
  children: ReactNode;
  "data-testid"?: string;
};

export function RtNote({ children, "data-testid": testId }: Props) {
  return (
    <p className="notice rt-note" data-testid={testId}>
      <RtIconInfo />
      <span>{children}</span>
    </p>
  );
}