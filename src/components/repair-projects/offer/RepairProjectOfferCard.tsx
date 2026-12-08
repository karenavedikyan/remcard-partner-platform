"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RemcardApiError } from "@/lib/api-client";
import { fetchRepairProjectOffer } from "@/lib/repair-projects/api";
import { OFFER_STATUS, offerMade } from "@/lib/repair-projects/offer-ui";
import type { RepairProjectOfferDto } from "@/lib/repair-projects/offer-types";
import { formatRub } from "@/lib/repair-projects/format";
import { repairProjectOfferPath } from "@/lib/repair-projects/routes";

type Props = {
  projectId: string;
  onError?: (message: string) => void;
};

export function RepairProjectOfferCard({ projectId, onError }: Props) {
  const [offer, setOffer] = useState<RepairProjectOfferDto | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchRepairProjectOffer(projectId);
        if (cancelled) return;
        setOffer(data.offer);
      } catch (caught) {
        if (!cancelled) {
          onError?.(caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить КП");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, onError]);

  if (!offer) return null;

  const made = offerMade(offer);
  const st = OFFER_STATUS[offer.status];

  return (
    <>
      <div className="rt-kpcard" data-testid="rt-offer-card">
        <span className="rt-ico">
          <RtIconByName name="file-text" />
        </span>
        <div>
          <strong>Коммерческое предложение{made ? ` № ${offer.number}` : ""}</strong>
          <small>
            {made && offer.status !== "draft"
              ? st[0]
              : "Лист с вашим логотипом и контактами: стоимость, срок и этапы с суммами. Отправьте заказчику на согласование — в кабинет RemCard, ссылкой или PDF-файлом."}
          </small>
        </div>
        {made && offer.status !== "draft" ? <RtPill tone={st[1]}>{st[0]}</RtPill> : null}
        <Link
          href={repairProjectOfferPath(projectId)}
          className={`btn${made ? "" : " primary"}`}
          data-testid="rt-offer-open"
        >
          <RtIconByName name={made ? "eye" : "file-plus-2"} />
          {made ? "Открыть КП" : "Сформировать КП"}
        </Link>
      </div>
      {offer.offerStale ? (
        <p className="notice accent rt-note" data-testid="rt-offer-stale">
          <RtIconByName name="triangle-alert" />
          <span>
            План изменился после отправки: у заказчика{" "}
            {offer.sentTotal != null ? formatRub(offer.sentTotal) : "—"}, сейчас{" "}
            {formatRub(offer.offerRepair)}. Отправьте новую версию.
          </span>
        </p>
      ) : null}
      {offer.amountWarning ? (
        <p className="notice rt-note" data-testid="rt-offer-diff">
          <RtIconByName name="triangle-alert" />
          <span>Сумма заметно отличается от расчёта калькулятора — проверьте её перед отправкой.</span>
        </p>
      ) : null}
    </>
  );
}