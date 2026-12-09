"use client";

import {
  declinedMaterialReplies,
  formatDeclinedMaterialReplyLine,
} from "@/lib/repair-projects/material-reply-logic";
import type { MaterialRequestReplyDto } from "@/lib/repair-projects/purchase-types";

type Props = {
  replies: MaterialRequestReplyDto[];
};

export function RepairProjectMaterialRequestDeclinedRows({ replies }: Props) {
  const declined = declinedMaterialReplies(replies);
  if (!declined.length) return null;

  return (
    <ul className="rt-rp-declined" data-testid="rt-reply-declined">
      {declined.map((reply) => (
        <li key={reply.id}>{formatDeclinedMaterialReplyLine(reply)}</li>
      ))}
    </ul>
  );
}