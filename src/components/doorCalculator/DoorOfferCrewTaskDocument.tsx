"use client";

import Link from "next/link";
import type { OfferPayload } from "@/lib/doorCalculator/types";
import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";
import { DoorOfferContactBlock } from "./DoorOfferContactBlock";
import { DoorOfferDocumentHeader } from "./DoorOfferDocumentHeader";
import { DoorOfferCrewTaskRemcardBar } from "./DoorOfferCrewTaskRemcardBar";
import { sellerInitials } from "./sellerInitials";

function rub(n: number) {
  return `${Math.round(n).toLocaleString("ru-RU")} ₽`;
}

export type DoorOfferCrewTaskDocumentProps = {
  data: OfferPayload;
  partner: DoorOfferPartnerFields;
  /** When set, shows the cabinet toolbar with a back link to the calculator. */
  calculatorHref?: string;
  embedded?: boolean;
};

export function DoorOfferCrewTaskDocument({
  data,
  partner,
  calculatorHref,
  embedded = false,
}: DoorOfferCrewTaskDocumentProps) {
  const services = data.services;
  const executor = data.crewTaskExecutor?.trim() ?? "";
  const meta = data.crewTaskMeta?.trim() ?? "";
  const o = data.obj;
  const objectLine = [o.address, o.client, o.phone].filter(Boolean).join(" · ");
  const ds = new Date().toLocaleDateString("ru-RU");

  return (
    <>
      {embedded ? null : calculatorHref ? (
        <div className="screen screen--seller" data-testid="door-crew-task-doc">
          <div className="screen__bar">
            <Link href={calculatorHref} className="back">
              ← К калькулятору
            </Link>
            <button type="button" className="btn" id="print" onClick={() => window.print()}>
              Сохранить как PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="screen screen--seller" data-testid="door-crew-task-doc">
          <div className="screen__bar screen__bar--end">
            <button type="button" className="btn" id="print" onClick={() => window.print()}>
              Сохранить как PDF
            </button>
          </div>
        </div>
      )}
      <main>
        <div className="page-scale">
          <article className="page page--seller-request">
            <DoorOfferDocumentHeader
              partner={partner}
              showSender
              remcardSubtitle="расчёт и монтаж для ремонта"
            />
            <h1>Задание монтажникам</h1>
            <div className="meta">от {ds}</div>
            {executor ? (
              <div className="box box--to">
                <div className="tologo" aria-hidden>
                  {sellerInitials(executor)}
                </div>
                <div className="box--to__body">
                  <small>Кому</small>
                  <b data-testid="door-crew-task-to">{executor}</b>
                  {meta ? <span>{meta}</span> : null}
                </div>
              </div>
            ) : (
              <div className="box">
                <small>Исполнитель</small>
                <b>Не указан</b>
              </div>
            )}
            {objectLine ? (
              <div className="box" data-testid="door-crew-task-object">
                <small>{o.address ? "Объект" : "Заказчик"}</small>
                <b>{o.address || o.client || o.phone}</b>
              </div>
            ) : null}
            <p className="note">
              Задание составлено по расчёту. Вопросы задавайте автору расчёта.
            </p>
            <h3>Работы</h3>
            <table className="spec-table spec-table--full" data-testid="door-crew-task-lines">
              <thead>
                <tr>
                  <th>Работа</th>
                  <th className="r">Объём</th>
                  <th className="r">Оплата за ед.</th>
                  <th className="r">Сумма</th>
                </tr>
              </thead>
              <tbody>
                {(services?.rows ?? []).map((row) => (
                  <tr key={row.name}>
                    <td>{row.name}</td>
                    <td className="r">{row.qtyLabel || `${row.qty} ${row.unit}`}</td>
                    <td className="r">{row.price == null ? "—" : rub(row.price)}</td>
                    <td className="r">{row.sum == null ? "—" : rub(row.sum)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="tot">
              <div className="big">
                <span>К оплате за работу</span>
                <span>{rub(services?.total ?? data.grandTotal ?? 0)}</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>
                Цены для клиента и сумма заказа в задании не показываются.
              </div>
            </div>
            <DoorOfferContactBlock partner={partner} />
            <div className="ct ct--seller-request">
              <DoorOfferCrewTaskRemcardBar />
            </div>
          </article>
        </div>
      </main>
    </>
  );
}