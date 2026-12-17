"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { draftRowBodyText } from "@/lib/repair-projects/draft-row-logic";
import type { RepairProjectDraftListItem } from "@/lib/repair-projects/types";

type Props = {
  draft: RepairProjectDraftListItem;
  busy?: boolean;
  onResume: (draftId: string) => void;
  onDelete: (draftId: string) => void;
};

export function RepairProjectDraftRow({ draft, busy, onResume, onDelete }: Props) {
  return (
    <div className="notice rt-note rt-draft" data-testid="rt-draft-row">
      <RtIconByName name="file-pen-line" />
      <span>
        <b>
          Черновик: {draft.title}
        </b>{" "}
        · {draftRowBodyText(draft)}
      </span>
      <span className="row">
        <RtButton
          type="button"
          variant="primary"
          className="rt-btn-sm"
          data-testid="rt-draft-resume"
          disabled={busy}
          onClick={() => onResume(draft.id)}
        >
          Продолжить
        </RtButton>
        <RtButton
          type="button"
          variant="ghost"
          className="rt-btn-sm"
          data-testid="rt-draft-del"
          disabled={busy}
          onClick={() => onDelete(draft.id)}
        >
          Удалить черновик
        </RtButton>
      </span>
    </div>
  );
}