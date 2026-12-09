"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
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
};

export function RepairProjectReqCard({
  request,
  todoLeft,
  stageDone,
  canOpen,
  onOpen,
}: Props) {
  const made = Boolean(request?.touched);
  const live = materialRequestLive(request);
  if (!made && (!todoLeft || stageDone)) return null;

  const compareReplies = request?.status === "replied";
  const [pillLabel, pillTone] = request
    ? MATERIAL_REQUEST_STATUS[request.status] ?? ["Заявка", ""]
    : ["", ""];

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
          variant={compareReplies || !made ? "primary" : "default"}
          data-testid="rt-req-open"
          onClick={onOpen}
        >
          <RtIconByName name={compareReplies ? "scale" : made ? "eye" : "file-plus-2"} />
          {compareReplies ? "Сравнить ответы" : made ? "Открыть заявку" : "Сформировать заявку"}
        </RtButton>
      ) : null}
    </div>
  );
}