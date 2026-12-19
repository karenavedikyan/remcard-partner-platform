"use client";

import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { OfferQrMock } from "@/components/repair-projects/offer/offer-qr";
import {
  offerCondRows,
  offerCondSum,
  offerExclusionLines,
  planRow,
} from "@/lib/repair-projects/offer-plan";
import { addDaysIso, offerPublicUrl } from "@/lib/repair-projects/offer-ui";
import { offerTrimmed } from "@/lib/repair-projects/offer-null";
import type { RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";
import {
  daysRu,
  durationRange,
  fmt,
  formatRub,
  pluralRu,
  signRub,
} from "@/lib/repair-projects/format";

type Props = {
  sheet: RepairProjectOfferSheet;
  projectName: string;
  objectSummary: string;
  address: string;
  partnerPageLabel: string;
  onOpenTerms?: () => void;
};

function condUnit(c: { unit: "rub" | "pct"; off: boolean }): string {
  return c.unit === "pct" ? (c.off ? "% от стоимости" : "% к работам") : "₽";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDocDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}

export function RepairProjectOfferSheetView({
  sheet,
  projectName,
  objectSummary,
  address,
  partnerPageLabel,
  onOpenTerms,
}: Props) {
  const executorName = sheet.executorName;
  const e = sheet.estimate;
  const p = sheet.plan;
  const S = sheet.showStageSums;
  const breakdown = e.breakdown ?? [];
  const rows = breakdown.map((b) => ({ b, v: planRow(p, b) }));
  const conds = offerCondRows(p, e).filter((c) => c.on && c.sum);
  const allConds = offerCondRows(p, e);
  const adds = allConds.filter((x) => x.on && x.sum > 0);
  const offs = allConds.filter((x) => x.on && x.sum < 0);
  const save = -offs.reduce((a, x) => a + x.sum, 0);
  const repair = sheet.offerRepair;
  const condSumVal = offerCondSum(p, e);
  const baseStages = repair - condSumVal;
  const turnkey = repair + e.furniture + e.appliance;
  const extras = e.furniture || e.appliance;
  const maxB = Math.max(...rows.map((x) => x.v.total), 1);
  const mine = (e.input.custom ?? []).filter((x) => x.on !== false);
  const validUntil = addDaysIso(sheet.documentDate, sheet.validDays);
  const docLabel = formatDocDate(sheet.documentDate);
  const token = sheet.publicToken;
  const linkLabel = token ? offerPublicUrl(token).replace(/^https:\/\//, "") : "remcard.ru/kp/…";
  const showLogo = Boolean(sheet.logoUrl);
  const execLegal = offerTrimmed(sheet.execLegal);
  const execLine =
    execLegal !== "" ? `${execLegal}${sheet.inn ? `, ИНН ${sheet.inn}` : ""}` : "";
  const commentText = offerTrimmed(sheet.comment);

  const includes = [
    `Работы и материалы по ${rows.length} ${pluralRu(rows.length, "этапу", "этапам", "этапам")}`,
    `Уровень ремонта «${e.segment ?? ""}»`,
    "Поэтапная сдача работ и отчёты в RemCard",
  ];
  const exclusionLines =
    (sheet.exclusions?.length ?? 0) > 0 ? sheet.exclusions : offerExclusionLines(p, e);

  return (
    <article className="rt-kp" data-testid="rt-kp-sheet">
      <header className="rt-kp-head">
        <span className="rt-kp-brand">
          {showLogo ? (
            <span className="rt-kp-logo is-file">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sheet.logoUrl!} alt="" />
            </span>
          ) : (
            <span className="rt-kp-logo">{initials(executorName)}</span>
          )}
          <span>
            <strong>{executorName}</strong>
          </span>
        </span>
        <div className="rt-kp-meta">
          <b>Коммерческое предложение</b>
          <span>
            № {sheet.number}
            {sheet.version > 1 ? ` · версия ${sheet.version}` : ""} от {docLabel}
          </span>
          <span>Действует до {validUntil}</span>
        </div>
      </header>

      <p className="rt-kp-exec" data-testid="rt-kp-exec">
        Исполнитель: <b>{executorName}</b>
        {execLine ? `, ${execLine}` : ""}
      </p>

      <section className="rt-kp-hero">
        <div className="rt-kp-title">
          {sheet.recipientName ? (
            <small data-rt-kp-to>
              Для: <b>{sheet.recipientName}</b>
            </small>
          ) : null}
          <h2>{projectName}</h2>
          <p>
            {objectSummary}
            {address ? ` · ${address}` : ""}
          </p>
        </div>
        <div className="rt-kp-price">
          <small>Стоимость ремонта</small>
          {save ? (
            <span className="rt-kp-save" data-testid="rt-kp-save">
              <s>{formatRub(repair + save)}</s>
              <b>
                <RtIconByName name="badge-percent" />
                Ваша выгода {formatRub(save)}
              </b>
            </span>
          ) : null}
          <strong>{formatRub(repair)}</strong>
          <span>
            работы и материалы
            {extras ? ` · под ключ ${formatRub(turnkey)}` : ""}
          </span>
        </div>
        <div className="rt-kp-chips">
          <span className="rt-kp-chip">
            <RtIconByName name="calendar-days" />
            <span>
              <small>Срок работ</small>
              <b>{durationRange(e.dmin, e.dmax)}</b>
            </span>
          </span>
          <span className="rt-kp-chip">
            <RtIconByName name="ruler" />
            <span>
              <small>За квадратный метр</small>
              <b>{formatRub(Math.round(repair / (Number(e.input.area) || 1)))}</b>
            </span>
          </span>
          <span className="rt-kp-chip">
            <RtIconByName name="layers" />
            <span>
              <small>Уровень ремонта</small>
              <b>«{e.segment ?? ""}»</b>
            </span>
          </span>
          <span className="rt-kp-chip">
            <RtIconByName name="list-checks" />
            <span>
              <small>План работ</small>
              <b>
                {rows.length} {pluralRu(rows.length, "этап", "этапа", "этапов")}
              </b>
            </span>
          </span>
        </div>
      </section>

      <table className={`rt-kp-table ${S ? "" : "is-nosum"}`}>
        <thead>
          <tr>
            <th className="n">№</th>
            <th>Этап работ</th>
            {S ? <th className="s">Стоимость</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ b, v }, k) => (
            <tr key={b.id}>
              <td className="n">
                <i>{k + 1}</i>
              </td>
              <td>
                <b>{b.title}</b>
                <small>{daysRu(b.days)}</small>
                {S ? (
                  <span className="rt-kp-bar" aria-hidden="true">
                    <i style={{ width: `${Math.max(2, Math.round((v.total / maxB) * 100))}%` }} />
                  </span>
                ) : null}
                {v.items.length ? (
                  <ul className="rt-kp-sub">
                    {v.items.map((x) => (
                      <li key={x.label}>
                        <span>{x.label}</span>
                        {S ? <span>{formatRub(x.sum)}</span> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </td>
              {S ? <td className="s">{formatRub(v.total)}</td> : null}
            </tr>
          ))}
          {mine.map((x, k) => (
            <tr key={`mine-${k}`}>
              <td className="n">
                <i>{rows.length + k + 1}</i>
              </td>
              <td>
                <b>{x.label}</b>
                <small>дополнительно ко всему ремонту</small>
              </td>
              {S ? <td className="s">{formatRub(x.sum)}</td> : null}
            </tr>
          ))}
        </tbody>
        <tfoot>
          {conds.length ? (
            <>
              <tr className="is-sub">
                <td colSpan={S ? 2 : 1} className={S ? undefined : "l"}>
                  Этапы работ
                </td>
                <td className="s">{formatRub(baseStages)}</td>
              </tr>
              {adds.map((x) => (
                <tr key={x.id} className="is-cond">
                  <td colSpan={S ? 2 : 1}>
                    {x.label}
                    {x.unit === "pct" ? ` · ${fmt(x.value)} ${condUnit(x)}` : ""}
                  </td>
                  <td className="s">{signRub(x.sum)}</td>
                </tr>
              ))}
              {offs.length ? (
                <>
                  {adds.length ? (
                    <tr className="is-sub">
                      <td colSpan={S ? 2 : 1}>Стоимость без скидки</td>
                      <td className="s">{formatRub(repair + save)}</td>
                    </tr>
                  ) : null}
                  {offs.map((x) => (
                    <tr key={x.id} className="is-benefit">
                      <td colSpan={S ? 2 : 1}>
                        <span className="rt-kp-benefit" data-testid="rt-kp-benefit">
                          <RtIconByName name="badge-percent" />
                          {x.id === "discount" ? "Ваша скидка" : x.label}
                          {x.unit === "pct" ? ` · ${fmt(x.value)} %` : ""}
                        </span>
                      </td>
                      <td className="s">{signRub(x.sum)}</td>
                    </tr>
                  ))}
                </>
              ) : null}
            </>
          ) : null}
          <tr className={extras ? "" : "is-total"}>
            <td colSpan={S ? 2 : 1} className={S ? undefined : "l"}>
              Ремонт: работы и материалы
            </td>
            <td className="s">{formatRub(repair)}</td>
          </tr>
          {e.furniture ? (
            <tr>
              <td colSpan={S ? 2 : 1}>Мебель</td>
              <td className="s">{formatRub(e.furniture)}</td>
            </tr>
          ) : null}
          {e.appliance ? (
            <tr>
              <td colSpan={S ? 2 : 1}>Техника</td>
              <td className="s">{formatRub(e.appliance)}</td>
            </tr>
          ) : null}
          {extras ? (
            <tr className="is-total">
              <td colSpan={S ? 2 : 1}>Итого под ключ</td>
              <td className="s">{formatRub(turnkey)}</td>
            </tr>
          ) : null}
          <tr className="is-reserve">
            <td colSpan={S ? 2 : 1}>
              Резерв на непредвиденные работы, {e.reservePercent} % — в стоимость не включён
            </td>
            <td className="s">{formatRub(Math.round((repair * e.reservePercent) / 100))}</td>
          </tr>
        </tfoot>
      </table>

      <div className="rt-kp-two">
        <div>
          <h3>Что входит</h3>
          <ul>
            {includes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Не входит в стоимость</h3>
          <ul className="is-x">
            {exclusionLines.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>

      {commentText ? (
        <div className="rt-kp-note" data-rt-kp-note>
          <h3>Комментарий специалиста</h3>
          <p>{commentText}</p>
        </div>
      ) : null}

      {sheet.status === "approved" ? (
        <p className="rt-kp-stamp" data-testid="rt-kp-stamp">
          <RtIconByName name="circle-check" />
          <span>
            Согласовано заказчиком
            {sheet.recipientName ? `: ${sheet.recipientName}` : ""}
            {sheet.approvedAt ? ` · ${formatDocDate(sheet.approvedAt.slice(0, 10))}` : ""}
          </span>
        </p>
      ) : null}

      <section className="rt-kp-rc" data-testid="rt-kp-rc">
        <span className="rt-rc-brand" role="img" aria-label="RemCard — навигатор ремонта">
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <rect width="36" height="36" rx="10" fill="currentColor" />
            <path
              d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z"
              fill="none"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </svg>
          <span>
            <b>
              remcard<i>.</i>
            </b>
            <small>навигатор ремонта</small>
          </span>
        </span>
        <p>
          <b>Предложение сформировано в RemCard.</b> Ответ онлайн, этапы и сроки, фотоотчёты и
          документы — в одном проекте.
        </p>
        <div className="rt-kp-rc-qr">
          <OfferQrMock seed={`${sheet.number}${sheet.version}`} />
          <span>
            <small>Предложение онлайн</small>
            <b>{linkLabel}</b>
          </span>
        </div>
      </section>

      <div className="rt-kp-fine" data-testid="rt-kp-fine">
        {(sheet.offerFine ?? []).map((para) => (
          <p key={para.slice(0, 40)}>{para}</p>
        ))}
        <p>
          <button type="button" className="rt-kp-link" data-testid="rt-kp-terms" onClick={onOpenTerms}>
            Подробнее
          </button>{" "}
          — на странице специалиста в RemCard: {partnerPageLabel}
        </p>
      </div>

      <footer className="rt-kp-foot">
        <div className="rt-kp-contacts" data-testid="rt-kp-contacts">
          <b>{executorName}</b>
          {sheet.responsible && sheet.responsible !== executorName ? (
            <span className="rt-kp-resp" data-testid="rt-kp-resp">
              На вопросы ответит: <b>{sheet.responsible}</b>
            </span>
          ) : null}
          {(sheet.contacts ?? []).map((x) => (
            <span key={x.id}>{x.value}</span>
          ))}
        </div>
      </footer>
    </article>
  );
}