"use client";

import { Fragment } from "react";
import { MaterialRequestSheetHeader } from "@/components/repair-projects/purchases/MaterialRequestSheetHeader";
import type { MaterialRequestDto, PurchaseRow } from "@/lib/repair-projects/purchase-types";

type Props = {
  request: MaterialRequestDto;
  projectName: string;
  stageName: string;
  itemsByKey: Map<string, PurchaseRow>;
  specialistName: string;
};

export function RepairProjectMaterialRequestSheet({
  request,
  projectName,
  stageName,
  itemsByKey,
  specialistName,
}: Props) {
  const groups = new Map<string, Array<{ title: string; qty: string }>>();
  for (const line of request.lines) {
    const item = itemsByKey.get(line.key);
    if (!item) continue;
    const group =
      item.source === "calc" ? item.calcTitle ?? "Из расчёта" : "Дополнительно";
    const qty =
      line.qty?.trim() ||
      (line.qtyNumber != null ? String(line.qtyNumber) : item.qty) ||
      "—";
    const list = groups.get(group) ?? [];
    list.push({ title: item.title, qty });
    groups.set(group, list);
  }

  const documentDate = request.sentAt ? request.sentAt.slice(0, 10) : null;

  return (
    <article className="rt-kp rt-req-sheet" data-testid="rt-req-sheet">
      <MaterialRequestSheetHeader
        sender={request.sender}
        number={request.number}
        documentDate={documentDate}
        projectName={projectName}
        stageName={stageName}
        fulfillment={request.fulfillment}
        needDate={request.needDate}
      />
      <table className="rt-req-table">
        <tbody>
          {[...groups.entries()].map(([group, rows]) => (
            <Fragment key={group}>
              <tr className="rt-req-group">
                <td colSpan={2}>
                  <b>{group}</b>
                </td>
              </tr>
              {rows.map((r) => (
                <tr key={`${group}-${r.title}`}>
                  <td>{r.title}</td>
                  <td className="s">
                    <em>{r.qty}</em>
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
      {request.comment ? (
        <div className="rt-kp-note">
          <h3>Комментарий</h3>
          <p>{request.comment}</p>
        </div>
      ) : null}
      <footer className="rt-kp-foot">
        <div className="rt-kp-contacts">
          <b>{specialistName}</b>
        </div>
        <p className="small">
          RemCard деньги не принимает: цены, наличие и срок указывает продавец. Заявка — запрос цен
          и наличия, а не заказ.
        </p>
      </footer>
    </article>
  );
}