"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DISCOUNTS } from "@/lib/partner-1c-catalog/constants";
import {
  branchCountCaption,
  branchesForModelPanel,
  testIdSuffix,
  type CatalogBranch,
} from "@/lib/partner-1c-catalog/branches";
import {
  branchPrice,
  formatBranchStockLabel,
  markup,
  mkPct,
  mkTone,
  modelIssuesForDisplay,
  modelOnlyIssueNophoto,
  modelStatus,
  modelVisibleOnSite,
  presentIn,
  rulePrice,
  type PublicationState,
} from "@/lib/partner-1c-catalog/models";
import { blank, matched, modelProps } from "@/lib/partner-1c-catalog/lk";
import type { FilterState, PartnerCatalogModel } from "@/lib/partner-1c-catalog/types";
import { num, plural, rub } from "@/lib/partner-1c-catalog/text";
import {
  PcIconAlert,
  PcIconArrowLeft,
  PcIconEye,
  PcIconEyeOff,
  PcIconExternal,
  PcIconLock,
} from "./Partner1cIcons";
import { StatusPill } from "./status";
import styles from "./Partner1cCatalog.module.css";
import { clonePublication } from "./publication";

type Props = {
  model: PartnerCatalogModel;
  publication: PublicationState;
  catalogBranches: CatalogBranch[];
  manage: boolean;
  showCost: boolean;
  priceType: string;
  filter: FilterState;
  onBack: () => void;
  onPublication: (pub: PublicationState) => void;
  onToggleHidden: () => void;
  onSetShowWithoutPhoto?: (enable: boolean) => Promise<void>;
  actionError?: string | null;
};

function skuCost(m: PartnerCatalogModel, price: number | null) {
  if (m.cost == null || price == null || !m.price) return null;
  return Math.round(((price * m.cost) / m.price / 10)) * 10;
}

function signed(n: number) {
  return `${n < 0 ? "−" : "+"}${num(Math.abs(n))}`;
}

function BranchPriceMeta({
  pub,
  m,
  branchId,
  here,
  showMarkup,
}: {
  pub: PublicationState;
  m: PartnerCatalogModel;
  branchId: string;
  here: boolean;
  showMarkup: boolean;
}) {
  const suffix = testIdSuffix(branchId);
  const own = pub.branchPrice.get(m.id)?.[branchId];
  const pct = pub.branchPct[branchId] ?? 0;
  const effective = branchPrice(pub, m, branchId);
  const x = markup(effective, m.cost);
  const source =
    own != null ? "своя цена" : pct ? `правило филиала: ${signed(pct)} % к цене 1С` : "как в 1С";
  return (
    <div className="pc-brmeta" data-testid={`pc-branch-meta-${suffix}`}>
      <span data-testid={`pc-branch-source-${suffix}`}>{source}</span>
      {showMarkup && here && x ? (
        <span
          className={x.rub < 0 ? "pc-brloss" : undefined}
          data-testid={`pc-branch-markup-${suffix}`}
        >
          наценка <b className={`pc-mk pc-mk--${mkTone(x)}`}>{mkPct(x)}</b> · {signed(x.rub)} ₽
          {x.rub < 0 ? " · ниже закупки" : ""}
        </span>
      ) : null}
    </div>
  );
}

export function Partner1cModelDetail({
  model: m,
  publication: pub,
  catalogBranches,
  manage,
  showCost,
  priceType,
  filter,
  onBack,
  onPublication,
  onToggleHidden,
  onSetShowWithoutPhoto,
  actionError,
}: Props) {
  const [shot, setShot] = useState(0);
  const st = modelStatus(pub, m);
  const issues = modelIssuesForDisplay(m, st);
  const onlyNophoto = modelOnlyIssueNophoto(m);
  const isPlaceholder = st === "placeholder";
  const onSite = modelVisibleOnSite(st);
  const money = manage && showCost;
  const mk = m.price != null && m.cost != null ? markup(m.price, m.cost) : null;
  const panelBranches = useMemo(
    () => branchesForModelPanel(catalogBranches, m.detailBranches),
    [catalogBranches, m.detailBranches],
  );
  const catalogBranchIds = catalogBranches.map((b) => b.id);
  const onBranches = presentIn(pub, m, catalogBranchIds);

  const fitKeys = useMemo(
    () => new Set(matched(m.item, filter).map((k) => k.key)),
    [m, filter],
  );
  const partial =
    filter.q.trim() !== "" ||
    filter.min !== "" ||
    filter.max !== "" ||
    filter.avail.length > 0 ||
    Object.keys(filter.facets).length > 0;

  const issueText = {
    nophoto:
      "В 1С к позиции не прикреплено фото. Добавьте фото в карточку номенклатуры — после следующего обмена товар можно будет опубликовать.",
    noprice: `В 1С не задана цена типа «${priceType}». Установите цену — после следующего обмена товар можно будет опубликовать.`,
  };

  const setBranchOn = (branchId: string, on: boolean) => {
    const next = clonePublication(pub);
    const off = new Set(next.branchOff.get(m.id) || []);
    if (on) off.delete(branchId);
    else off.add(branchId);
    if (catalogBranchIds.length > 0 && off.size >= catalogBranchIds.length) return;
    if (off.size) next.branchOff.set(m.id, off);
    else next.branchOff.delete(m.id);
    onPublication(next);
  };

  const setBranchPrice = (branchId: string, raw: string) => {
    const next = clonePublication(pub);
    const prices = { ...(next.branchPrice.get(m.id) || {}) };
    const digits = raw.replace(/[^\d]/g, "").slice(0, 9);
    if (!digits) delete prices[branchId];
    else prices[branchId] = parseInt(digits, 10);
    if (Object.keys(prices).length) next.branchPrice.set(m.id, prices);
    else next.branchPrice.delete(m.id);
    onPublication(next);
  };

  const clientHref = `/preview/client-catalog/p/${m.id}`;

  return (
    <div className={`stack pc-section ${styles.catalogScope}`} data-testid="pc-model-view">
      <button type="button" className="linkbtn pc-back" onClick={onBack}>
        <PcIconArrowLeft /> Ко всем товарам
      </button>
      <section className="panel pc-model">
        <div className="pc-gallery">
          {m.imgs.length ? (
            <>
              <Image
                className="pc-shot"
                src={m.imgs[Math.min(shot, m.imgs.length - 1)]!}
                alt={m.name}
                width={340}
                height={480}
                unoptimized
              />
              {m.imgs.length > 1 ? (
                <div className="pc-shots">
                  {m.imgs.map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      className={i === shot ? "selected" : ""}
                      onClick={() => setShot(i)}
                      aria-label={`Фото ${i + 1}`}
                    >
                      <Image src={src} alt="" width={52} height={72} unoptimized />
                    </button>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <div className="pc-shot pc-shot--none">
              <span>Фото из 1С не пришло</span>
            </div>
          )}
        </div>
        <div className="stack pc-model-info">
          <div>
            <span className="eyebrow">{m.section}</span>
            <h2>{m.name}</h2>
            <p className="muted">{m.variant}</p>
          </div>
          <div className="row">
            <StatusPill code={st} />
            <span className="pill">
              {m.skus.length} {plural(m.skus.length, "вариант", "варианта", "вариантов")}
            </span>
            <span className="pill">
              {catalogBranchIds.length === 0
                ? "нет филиалов"
                : branchCountCaption(onBranches.length, catalogBranchIds.length, "list-stock")}
            </span>
          </div>
          <div className="pc-price">
            {m.price == null ? (
              <span className="muted">Цена не задана</span>
            ) : (
              <>
                {rub(m.price)}
                <small> / {m.unit}</small>
              </>
            )}
            <span className="small">
              {`тип цены: ${priceType}`}
              {money && mk && m.cost != null
                ? ` · закупка ${rub(m.cost)} · наценка ${mkPct(mk)}`
                : ""}
            </span>
          </div>
          {issues.map((code) => (
            <p key={code} className="notice accent">
              {issueText[code as keyof typeof issueText]}
            </p>
          ))}
          {actionError ? (
            <p className="notice accent" role="alert" data-testid="pc-model-action-error">
              {actionError}
            </p>
          ) : null}
          {onlyNophoto && !isPlaceholder && onSetShowWithoutPhoto ? (
            <section
              className="panel stack pc-nophoto-offer"
              data-testid="pc-nophoto-offer"
            >
              <h3>Можно показать без фото</h3>
              <p className="small">
                Клиенты увидят серую заглушку «Фото скоро появится», цену и наличие. Решаете вы.
              </p>
              <button
                type="button"
                className="btn primary"
                data-testid="pc-enable-without-photo"
                onClick={() => void onSetShowWithoutPhoto(true)}
              >
                Показывать без фото
              </button>
            </section>
          ) : null}
          {!issues.length || isPlaceholder ? (
            <div className="row pc-model-pub-actions">
              {onSite ? (
                <>
                  {isPlaceholder && onSetShowWithoutPhoto ? (
                    <button
                      type="button"
                      className="btn"
                      data-testid="pc-disable-without-photo"
                      onClick={() => void onSetShowWithoutPhoto(false)}
                    >
                      <PcIconEyeOff /> Убрать с сайта
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={onToggleHidden}>
                      <PcIconEyeOff /> Скрыть с сайта
                    </button>
                  )}
                  <Link
                    className="btn"
                    href={clientHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="pc-model-client-link"
                  >
                    <PcIconExternal /> Как видит клиент
                  </Link>
                </>
              ) : !issues.length ? (
                <button type="button" className="btn primary" onClick={onToggleHidden}>
                  <PcIconEye /> Показать на сайте
                </button>
              ) : null}
            </div>
          ) : null}
          {m.desc ? <p className="small">{m.desc}</p> : null}
        </div>
      </section>

      {money && m.price != null ? (
        <section className="panel stack pc-money" data-testid="pc-money">
          <div className="row between">
            <h3>Закупка и наценка</h3>
            <span className="pill pc-status">
              <PcIconLock />
              видно только вам
            </span>
          </div>
          {mk && m.cost != null ? (
            <>
              <div className="pc-figs">
                <div>
                  <span>Цена на сайте</span>
                  <strong>{rub(m.price)}</strong>
                </div>
                <div>
                  <span>Закупка у поставщика</span>
                  <strong>{rub(m.cost)}</strong>
                </div>
                <div>
                  <span>Наценка</span>
                  <strong className={`pc-mk pc-mk--${mkTone(mk)}`}>{mkPct(mk)}</strong>
                </div>
                <div>
                  <span>Доход с единицы</span>
                  <strong>{rub(mk.rub)}</strong>
                </div>
              </div>
              <div className="pc-table-wrap">
                <table className="pc-table pc-disc">
                  <thead>
                    <tr>
                      <th>Скидка клиенту</th>
                      <th>Цена со скидкой</th>
                      <th>Ваш доход с единицы</th>
                      <th>Наценка</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DISCOUNTS.map((d) => {
                      const p = Math.round(m.price! * (1 - d / 100));
                      const x = markup(p, m.cost);
                      return (
                        <tr key={d} className={x && x.rub < 0 ? "is-loss" : ""}>
                          <td>{d} %</td>
                          <td data-l="Цена со скидкой">{rub(p)}</td>
                          <td data-l="Ваш доход с единицы">
                            {x && x.rub < 0 ? `−${rub(-x.rub)}` : x ? rub(x.rub) : "—"}
                          </td>
                          <td data-l="Наценка">
                            {x ? (
                              <b className={`pc-mk pc-mk--${mkTone(x)}`}>{mkPct(x)}</b>
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="small">
                Без убытка можно дать скидку до <strong>{mk.room} %</strong>. Закупочная цена приходит
                из 1С и видна только вам: на сайте и клиентам она не показывается. Расчёт предварительный
                — без учёта скидки по сертификату RemCard и вознаграждений партнёрам.
              </p>
            </>
          ) : (
            <p className="notice">
              <PcIconAlert />
              <span>
                В 1С нет закупочной цены этой позиции — наценка и доход не считаются. Они появятся после
                следующего обмена, когда цена закупки будет заполнена.
              </span>
            </p>
          )}
        </section>
      ) : null}

      {manage && catalogBranchIds.length > 0 ? (
        <section className="panel stack pc-brs" data-testid="pc-model-branches">
          <div className="row between">
            <h3>Филиалы и цены</h3>
            <span className="small">
              {branchCountCaption(onBranches.length, catalogBranchIds.length, "detail-part")}
            </span>
          </div>
          <div className="pc-brlist">
            {panelBranches.map((branch) => {
              const branchId = branch.id;
              const suffix = testIdSuffix(branchId);
              const inCatalog = catalogBranchIds.includes(branchId);
              const here = inCatalog && onBranches.includes(branchId);
              const own = pub.branchPrice.get(m.id)?.[branchId];
              const rule = rulePrice(pub, m, branchId);
              const p = branchPrice(pub, m, branchId);
              return (
                <div
                  key={branchId}
                  className={`pc-brrow ${here ? "" : "is-off"}`}
                  data-testid={`pc-model-branch-${suffix}`}
                >
                  <label className="pc-check">
                    <input
                      type="checkbox"
                      data-testid={`pc-branch-on-${suffix}`}
                      checked={here}
                      disabled={!manage || !inCatalog}
                      onChange={(e) => setBranchOn(branchId, e.target.checked)}
                    />
                    <span>
                      <strong>{branch.label}</strong>
                      <small>{formatBranchStockLabel(m, here, branchId)}</small>
                    </span>
                  </label>
                  {m.price != null && manage && inCatalog ? (
                    <label className="pc-brprice">
                      <span>Цена в филиале, ₽</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        data-testid={`pc-branch-price-${suffix}`}
                        value={own != null ? own : ""}
                        placeholder={rule != null ? num(rule) : ""}
                        disabled={!here}
                        onChange={(e) => setBranchPrice(branchId, e.target.value)}
                      />
                    </label>
                  ) : m.price != null ? (
                    <div className="pc-brprice">
                      <span>Цена в филиале</span>
                      <strong>{p != null ? rub(p) : "—"}</strong>
                    </div>
                  ) : null}
                  {m.price != null ? (
                    <BranchPriceMeta
                      pub={pub}
                      m={m}
                      branchId={branchId}
                      here={here}
                      showMarkup={money}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
          <p className="small">
            {manage
              ? "По умолчанию товар представлен во всех филиалах по цене из 1С. Снимите отметку, если в филиале его нет, или укажите свою цену для филиала — пустое поле означает цену по правилу филиала. Изменения демонстрационные и в 1С не передаются."
              : "Филиалы и цены настраивает владелец кабинета."}
          </p>
        </section>
      ) : manage && catalogBranchIds.length === 0 ? (
        <section className="panel stack pc-brs" data-testid="pc-model-branches-empty">
          <p className="muted small">Нет филиалов в организации — блок «Филиалы и цены» недоступен.</p>
        </section>
      ) : null}

      <section className="panel stack">
        <div className="row between">
          <h3>Варианты из 1С</h3>
          <span className="small">одна модель на сайте — несколько позиций номенклатуры</span>
        </div>
        <div className="pc-table-wrap">
          <table className="pc-table">
            <thead>
              <tr>
                <th>Позиция в 1С</th>
                <th>Размер</th>
                <th>Цвет</th>
                <th>Цена</th>
                {money ? (
                  <>
                    <th>Закупка</th>
                    <th>Наценка</th>
                  </>
                ) : null}
                <th>Остаток</th>
              </tr>
            </thead>
            <tbody>
              {m.skus.map((k) => {
                const c = money ? skuCost(m, k.price) : null;
                const x = c != null && k.price != null ? markup(k.price, c) : null;
                const outside = partial && fitKeys.size > 0 && !fitKeys.has(k.key);
                return (
                  <tr key={k.key} className={outside ? "is-outside" : ""}>
                    <td>
                      {k.name1c}
                      {outside ? <span className="pc-outside"> вне фильтра</span> : null}
                      <small>
                        Арт. {k.art} · GUID …{k.guid}
                      </small>
                    </td>
                    <td data-l="Размер">{k.size || "—"}</td>
                    <td data-l="Цвет">{k.color || "—"}</td>
                    <td data-l="Цена">{k.price == null ? "—" : rub(k.price)}</td>
                    {money ? (
                      <>
                        <td data-l="Закупка">{c == null ? "—" : rub(c)}</td>
                        <td data-l="Наценка">
                          {x ? <b className={`pc-mk pc-mk--${mkTone(x)}`}>{mkPct(x)}</b> : "—"}
                        </td>
                      </>
                    ) : null}
                    <td data-l="Остаток">
                      {k.stock == null ? "нет данных" : k.stock === 0 ? "0" : num(k.stock)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="small">
          Клиент выбирает размер и цвет на сайте — в заявку попадает конкретная позиция 1С. «Нет
          данных» по остатку не означает ноль: такой вариант показывается как «Под заказ».
        </p>
      </section>

      <section className="panel stack" data-testid="pc-model-props">
        <div className="row between">
          <h3>Свойства из 1С</h3>
          <span className="small">по ним товар находят в фильтрах — в кабинете и на сайте</span>
        </div>
        <dl className="pc-specs">
          {(
            [
              ["Раздел", m.group ? `${m.section} · ${m.group}` : m.section] as [string, string],
              ...(m.brand ? ([["Бренд", m.brand]] as [string, string][]) : []),
              ...modelProps(m.item).map(([key, vals]) => [key, vals.join(", ")] as [string, string]),
            ] as [string, string][]
          ).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="small">
          Названия и значения свойств приходят из 1С и здесь не редактируются. Пустое свойство в
          фильтр не попадает и не считается значением «нет».
        </p>
      </section>
    </div>
  );
}