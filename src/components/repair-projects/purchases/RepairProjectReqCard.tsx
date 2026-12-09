"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { materialRequestHasCompare } from "@/lib/repair-projects/material-reply-logic";
import {
  MATERIAL_REQUEST_STATUS,
  materialRequestBrief,
  materialRequestLive,
} from "@/lib/repair-projects/purchase-logic";
import type { MaterialRequestDto } from "@/lib/repair-projects/purchase-types";

type Props = {
  request: MaterialRequestDto | null;
  todoLeft: number;
  stageDone: boolean;
  canOpen: boolean;
  onOpen: () => void;
  onCompare?: () => void;
};

export function RepairProjectReqCard({
  request,
  todoLeft,
  stageDone,
  canOpen,
  onOpen,
  onCompare,
}: Props) {
  const made = Boolean(request?.touched);
  const live = materialRequestLive(request);
  const compare =
    live &&
    request &&
    materialRequestHasCompare(request.status) &&
    request.replies.some((r) => !r.declined);
  if (!made && (!todoLeft || stageDone)) return null;

  const [pillLabel, pillTone] = request
    ? MATERIAL_REQUEST_STATUS[request.status] ?? ["Заявка", ""]
    : ["", ""];

  const activeCount = request?.replies.filter((r) => !r.declined).length ?? 0;

  return (
    <div className="rt-kpcard" data-testid="rt-req-card">
      <span className="rt-ico">
        <RtIconByName name="clipboard-list" />
      </span>
      <div>
        <strong>
          Заявка на материалы
          {made && request ? ` № ${request.number}` : ""}
        </strong>
        <small>
          {live && request
            ? materialRequestBrief(request)
            : "Лист с разбивкой: что и сколько нужно по этапу. Отправьте продавцам RemCard или PDF-файлом — на почту и в мессенджер."}
        </small>
      </div>
      {live && request ? (
        <RtPill tone={pillTone as "" | "accent" | "good"}>{pillLabel}</RtPill>
      ) : null}
      {canOpen ? (
        <RtButton
          type="button"
          variant={made && !compare ? "default" : "primary"}
          data-testid="rt-req-open"
          onClick={compare && onCompare ? onCompare : onOpen}
        >
          <RtIconByName name={compare ? "scale" : made ? "eye" : "file-plus-2"} />
          {compare
            ? `Сравнить ответы${activeCount ? ` · ${activeCount}` : ""}`
            : made
              ? "Открыть заявку"
              : "Сформировать заявку"}
        </RtButton>
      ) : null}
    </div>
  );
}