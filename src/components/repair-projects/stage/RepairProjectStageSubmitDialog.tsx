"use client";

import { type FormEvent, useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import type { RepairProjectRoute, RepairProjectRouteStage } from "@/lib/repair-projects/detail-types";
import type { RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import {
  submitChecklist,
  submitNoticeText,
  submitTargetLabel,
  type StageSubmitDialogResult,
} from "@/lib/repair-projects/stage-submit-logic";

type Props = {
  open: boolean;
  busy?: boolean;
  route: RepairProjectRoute;
  stage: RepairProjectRouteStage;
  viewer: RepairProjectViewer;
  onClose: () => void;
  onSubmit: (comment: string) => Promise<StageSubmitDialogResult>;
};

export function RepairProjectStageSubmitDialog({
  open,
  busy,
  route,
  stage,
  viewer,
  onClose,
  onSubmit,
}: Props) {
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const to = submitTargetLabel(route, viewer);
  const rows = submitChecklist(stage);

  useEffect(() => {
    if (!open) {
      setError(null);
      setComment("");
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = await onSubmit(comment.trim());
    if (result.ok) {
      setComment("");
      onClose();
    } else {
      setError(result.error);
    }
  };

  return (
    <RtDialog open={open} title={`Сдать этап ${to}`} onClose={onClose} busy={busy}>
      <form className="stack rt-dialog" data-testid="rt-submit-dialog" onSubmit={(e) => void handleSubmit(e)}>
        <div className="rt-checklist">
          {rows.map((row) => (
            <div key={row.id} className={row.tone === "ok" ? "is-ok" : "is-warn"}>
              <RtIconByName name={row.tone === "ok" ? "circle-check" : "triangle-alert"} />
              <span>{row.text}</span>
            </div>
          ))}
        </div>
        <label className="field">
          Комментарий
          <textarea
            name="comment"
            rows={3}
            placeholder="Что сделано и на что обратить внимание"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </label>
        <p className="notice rt-note">
          <RtIconByName name="info" />
          <span>{submitNoticeText(route, viewer)}</span>
        </p>
        {error ? (
          <p className="error" role="alert" data-testid="rt-submit-error">
            {error}
          </p>
        ) : null}
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose}>
            Отмена
          </RtButton>
          <RtButton type="submit" variant="primary" data-testid="rt-submit-save" disabled={busy}>
            Сдать этап
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}