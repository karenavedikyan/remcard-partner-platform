"use client";

import { RepairProjectKpBrand } from "@/components/repair-projects/RepairProjectKpBrand";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import type { MaterialRequestSender } from "@/lib/repair-projects/purchase-types";

function formatDocDateRu(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}

type Props = {
  sender: MaterialRequestSender;
  number: string;
  /** ISO date (YYYY-MM-DD) or null */
  documentDate: string | null;
  projectName: string;
  stageName: string;
  fulfillment: "delivery" | "pickup";
  needDate: string | null;
};

export function MaterialRequestSheetHeader({
  sender,
  number,
  documentDate,
  projectName,
  stageName,
  fulfillment,
  needDate,
}: Props) {
  const docLabel = documentDate ? formatDocDateRu(documentDate) : null;
  return (
    <header className="rt-kp-head">
      <RepairProjectKpBrand name={sender.name} logoUrl={sender.logoUrl} />
      <div className="rt-kp-meta">
        <b>Заявка на материалы</b>
        <span>
          № {number}
          {docLabel ? ` от ${docLabel}` : ""}
        </span>
        <span>
          {projectName} · {stageName}
        </span>
        <span>{fulfillment === "delivery" ? "Доставка на объект" : "Самовывоз"}</span>
        {needDate ? <span>Нужно к {formatIsoDateRu(needDate) ?? needDate}</span> : null}
      </div>
    </header>
  );
}