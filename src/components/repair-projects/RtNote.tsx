import type { ReactNode } from "react";
import { RtIconInfo } from "@/components/repair-projects/RepairProjectIcons";

type Props = {
  children: ReactNode;
};

export function RtNote({ children }: Props) {
  return (
    <p className="notice rt-note">
      <RtIconInfo />
      <span>{children}</span>
    </p>
  );
}