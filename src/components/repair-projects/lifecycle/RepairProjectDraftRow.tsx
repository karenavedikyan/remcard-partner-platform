"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { offerStatusListPhrase } from "@/lib/repair-projects/offer-ui";
import type { RepairProjectDraftListItem } from "@/lib/repair-projects/types";

const STEP_LABELS = ["Объект", "Расчёт", "Мои этапы", "Заказчик"];

type Props = {
  draft: RepairProjectDraftListItem;
  busy?: boolean;
  onResume: (draftId: string) => void;
  onDelete: (draftId: string) => void;
};

function draftStepLabel(step: number): string {
  const idx = Math.max(0, Math.min(3, step - 1));
  return STEP_LABELS[idx] ?? STEP_LABELS[0]!;
}

function offerSuffix(draft: RepairProjectDraftListItem): string {
  if (!draft.offerNumber) return "";
  const phrase = offerStatusListPhrase(draft.offerStatus);
  if (phrase) return ` · КП № ${draft.offerNumber}, ${phrase}`;
  return ` · КП № ${draft.offerNumber}`;
}

export function RepairProjectDraftRow({ draft, busy, onResume, onDelete }: Props) {
  return (
    <div className="notice rt-note rt-draft" data-testid="rt-draft-row">
      <RtIconByName name="file-pen-line" />
      <span>
        <b>
          Черновик: {draft.title}
        </b>{" "}
        · не завершён{offerSuffix(draft)}. Продолжите с шага «{draftStepLabel(draft.wizard.step)}
        ».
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