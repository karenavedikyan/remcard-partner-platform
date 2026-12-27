'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { decodeOfferPayload } from '@/lib/doorCalculator/offer';
import type { OfferPayload } from '@/lib/doorCalculator/types';
import type { DoorOfferPartnerFields } from '@/lib/door-calculator/partner-offer';
import { bindDoorOfferBrowserPrint } from '@/lib/door-calculator/offer-print';
import {
  DEFAULT_DOOR_SELLER_REQUEST_PRIVACY,
  readDoorSellerRequestPrivacy,
  writeDoorSellerRequestPrivacy,
} from '@/lib/doorCalculator/door-seller-request-privacy';
import './door-offer.css';

const SITE_PARTNER = {
  company: 'RemCard',
  manager: 'Консультант RemCard',
  phone: '+7 495 000-00-00',
  messenger: 'remcard.ru',
  email: 'hello@remcard.ru',
  site: 'remcard.ru',
  address: 'Россия',
  note: 'Предложение рассчитано по данным замера. Окончательная стоимость подтверждается при оформлении заказа.',
  logo: '',
};

function rub(n: number) {
  return `${Math.round(n).toLocaleString('ru-RU')} ₽`;
}

type DoorOfferPageProps = {
  context?: 'site' | 'lk';
  initialPartner?: DoorOfferPartnerFields | null;
};

export function DoorOfferPage({ context = 'lk', initialPartner = null }: DoorOfferPageProps = {}) {
  const calculatorHref = context === 'lk' ? '/doors-calculator' : '/calculators/doors';
  const [data, setData] = useState<OfferPayload | null>(null);
  const [partner, setPartner] = useState<DoorOfferPartnerFields>(
    initialPartner ?? (context === 'lk' ? emptyPartner() : SITE_PARTNER),
  );

  useEffect(() => {
    if (initialPartner) setPartner(initialPartner);
  }, [initialPartner]);

  useEffect(() => {
    const h = typeof window !== 'undefined' ? window.location.hash.slice(1) : '';
    if (h) setData(decodeOfferPayload(h));
  }, []);

  useEffect(() => {
    if (context !== 'lk' || !data) return;
    const host = document.querySelector('[data-testid="door-offer-page"]');
    return bindDoorOfferBrowserPrint(host instanceof HTMLElement ? host : null);
  }, [context, data]);

  const isSellerRequest = data?.doc === 'seller_request';
  const [showCustomer, setShowCustomer] = useState(true);
  const [showPartner, setShowPartner] = useState(true);

  useEffect(() => {
    if (!data || data.doc !== 'seller_request') return;
    const quoteId = data.quoteId?.trim() ?? '';
    const stored = quoteId ? readDoorSellerRequestPrivacy(quoteId) : null;
    if (stored) {
      setShowCustomer(stored.showCustomer);
      setShowPartner(stored.showPartner);
      return;
    }
    setShowCustomer(data.showCustomerInDoc ?? true);
    setShowPartner(data.showPartnerInDoc ?? !(data.hideMe ?? false));
  }, [data]);

  const totals = useMemo(() => {
    if (!data || data.doc === 'seller_request') return null;
    // В «Только установка» товаров нет, но итоги услуг считаются так же.
    if (data.goods || data.services) {
      const goods = data.goods ?? { sum: 0, total: 0, none: 0, disc: 0, discAmount: 0 };
      const services = data.services;
      return {
        goodsSum: goods.sum,
        goodsTotal: goods.total,
        goodsNone: goods.none,
        goodsDisc: goods.disc,
        goodsDsc: goods.discAmount,
        servicesSum: services?.sum ?? 0,
        servicesTotal: services?.total ?? 0,
        servicesNone: services?.none ?? 0,
        grandTotal: data.grandTotal ?? goods.total + (services?.total ?? 0),
        grandNone: data.grandNone ?? goods.none + (services?.none ?? 0),
        hasServices: Boolean(services),
      };
    }
    let sum = 0;
    let none = 0;
    data.rows.forEach((r) => {
      if (r[2] == null) none++;
      else sum += r[1] * r[2];
    });
    const dp = Math.min(Math.max(+(data.disc || 0), 0), 100);
    const dsc = Math.round((sum * dp) / 100);
    const total = sum - dsc;
    return {
      goodsSum: sum,
      goodsTotal: total,
      goodsNone: none,
      goodsDisc: dp,
      goodsDsc: dsc,
      servicesSum: 0,
      servicesTotal: 0,
      servicesNone: 0,
      grandTotal: total,
      grandNone: none,
      hasServices: false,
    };
  }, [data]);

  if (!data || (!isSellerRequest && !totals)) {
    return (
      <OfferShell context={context}>
        <p>Загрузка предложения… Откройте страницу из калькулятора дверей.</p>
        <Link href={calculatorHref}>К калькулятору</Link>
      </OfferShell>
    );
  }

  const ds = new Date().toLocaleDateString('ru-RU');
  const o = data.obj;

  const offerTotals = totals;

  if (isSellerRequest) {
    const purchaseLines = data.purchaseLines ?? [];
    const sellerQuoteId = data.quoteId?.trim() ?? '';
    const persistSellerPrivacy = (next: { showCustomer: boolean; showPartner: boolean }) => {
      if (sellerQuoteId) writeDoorSellerRequestPrivacy(sellerQuoteId, next);
    };
    return (
      <OfferShell context={context}>
        <div className="screen" data-testid="door-seller-request-doc">
          <div className="screen__bar">
            <Link href={calculatorHref} className="back">
              ← К калькулятору
            </Link>
            <button type="button" className="btn" onClick={() => window.print()}>
              Сохранить как PDF
            </button>
          </div>
          <main>
            <div className="page-scale">
              <article className="page">
                <h1>Заявка продавцу</h1>
                <div className="meta">от {ds}</div>
                <div className="box">
                  <small>Кому</small>
                  <b data-testid="door-seller-request-to">{data.seller?.trim() || 'Не указан'}</b>
                </div>
                <h3>Проёмы</h3>
                <table className="openings-table">
                  <thead>
                    <tr>
                      <th>№</th>
                      <th>Проём</th>
                      <th>Размер, мм</th>
                      <th>Состав</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.per.map((p) => (
                      <tr key={p.n}>
                        <td>{p.n}</td>
                        <td>
                          <b>{p.room || 'Проём'}</b>
                          <br />
                          {p.type}
                        </td>
                        <td>{p.size}</td>
                        <td>{p.lines.join(', ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <h3>Позиции</h3>
                <table className="spec-table" data-testid="door-seller-request-lines">
                  <thead>
                    <tr>
                      <th>Позиция</th>
                      <th className="r">Кол-во</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchaseLines.map((line) => (
                      <tr key={line.k}>
                        <td>{line.name}</td>
                        <td className="r">
                          {line.qty} {line.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <section className="offer-privacy">
                  <div className="offer-privacy__head">
                    <h3>Заказчик</h3>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      data-testid="door-seller-request-toggle-customer"
                      onClick={() => {
                        setShowCustomer((v) => {
                          const next = !v;
                          persistSellerPrivacy({
                            showCustomer: next,
                            showPartner,
                          });
                          return next;
                        });
                      }}
                    >
                      {showCustomer ? 'Скрыть' : 'Показать'}
                    </button>
                  </div>
                  {showCustomer ? (
                    <div className="box" data-testid="door-seller-request-customer">
                      <b>{o.client || 'Не указан'}</b>
                      {o.phone}
                      {o.address ? (
                        <>
                          <br />
                          {o.address}
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </section>
                <section className="offer-privacy">
                  <div className="offer-privacy__head">
                    <h3>Ваши данные</h3>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      data-testid="door-seller-request-toggle-partner"
                      onClick={() => {
                        setShowPartner((v) => {
                          const next = !v;
                          persistSellerPrivacy({
                            showCustomer,
                            showPartner: next,
                          });
                          return next;
                        });
                      }}
                    >
                      {showPartner ? 'Скрыть' : 'Показать'}
                    </button>
                  </div>
                  {showPartner ? (
                    <div className="box" data-testid="door-seller-request-partner">
                      <b>{partner.company || '—'}</b>
                      <br />
                      {partner.manager ? `Менеджер: ${partner.manager}` : null}
                      {partner.phone ? (
                        <>
                          <br />
                          {partner.phone}
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </section>
                <p className="note">
                  Заявка — запрос цен и наличия, не заказ. Цены покупателя и работы в документ не
                  входят.
                </p>
              </article>
            </div>
          </main>
        </div>
      </OfferShell>
    );
  }

  if (!offerTotals) {
    return (
      <OfferShell context={context}>
        <p>Загрузка предложения… Откройте страницу из калькулятора дверей.</p>
        <Link href={calculatorHref}>К калькулятору</Link>
      </OfferShell>
    );
  }

  return (
    <OfferShell context={context}>
      <div className="screen">
        <div className="screen__bar">
          <Link href={calculatorHref} className="back">
            ← К калькулятору
          </Link>
          <button type="button" className="btn" id="print" onClick={() => window.print()}>
            Сохранить как PDF
          </button>
        </div>
        <aside className="edit">
          <h2>Профиль партнёра</h2>
          <p className="note">
            {context === 'lk'
              ? 'Данные из профиля организации. Изменения здесь не сохраняются в профиль.'
              : 'На сайте — фирменный вид RemCard. В кабинете подставятся данные организации.'}
          </p>
          {(
            [
              ['company', 'Название компании'],
              ['manager', 'Менеджер'],
              ['phone', 'Телефон'],
              ['messenger', 'Мессенджер'],
              ['email', 'E-mail'],
              ['site', 'Сайт'],
              ['address', 'Адрес'],
            ] as const
          ).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                value={partner[k]}
                onChange={(e) => setPartner({ ...partner, [k]: e.target.value })}
              />
            </label>
          ))}
          <label>
            Примечание в конце
            <textarea
              rows={3}
              value={partner.note}
              onChange={(e) => setPartner({ ...partner, note: e.target.value })}
            />
          </label>
        </aside>
      </div>
      <main>
        <div className="page-scale">
        <article className="page">
          <div className="hd">
            <div className="logo">
              {partner.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={partner.logo} alt="" />
              ) : (
                (partner.company || '?').slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="hd__c">
              <b>{partner.company || '—'}</b>
              <span>{[partner.phone, partner.site].filter(Boolean).join(' · ') || '—'}</span>
            </div>
            <div className="hd__r">
              <span className="rcb">
                <svg width="32" height="32" viewBox="0 0 36 36" aria-hidden>
                  <rect width="36" height="36" rx="10" fill="var(--offer-brand)" />
                  <path
                    d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="rcb__t">
                  <b>
                    remcard<span>.</span>
                  </b>
                  <small>калькулятор ремонта</small>
                </span>
              </span>
            </div>
          </div>
          <h1>Коммерческое предложение</h1>
          <div className="meta">№ КП от {ds}</div>
          <div className="two">
            <div className="box">
              <small>Заказчик</small>
              <b>{o.client || 'Не указан'}</b>
              {o.phone}
              {o.address ? (
                <>
                  <br />
                  {o.address}
                </>
              ) : null}
            </div>
            {data.installOnly ? (
              <div className="box">
                <small>Исполнитель</small>
                <b>{data.executor?.company || partner.company || '—'}</b>
                {data.executor?.phone || partner.phone}
              </div>
            ) : (
              <div className="box">
                <small>Модель двери</small>
                <b>{data.model.name}</b>
                {data.model.maker}
                <br />
                Менеджер: {partner.manager}
              </div>
            )}
          </div>
          <h3>Проёмы</h3>
          <table className="openings-table">
            <thead>
              <tr>
                <th>№</th>
                <th>Проём</th>
                <th>Размер, мм</th>
                <th>Состав</th>
              </tr>
            </thead>
            <tbody>
              {data.per.map((p) => (
                <tr key={p.n}>
                  <td>{p.n}</td>
                  <td>
                    <b>{p.room || 'Проём'}</b>
                    <br />
                    {p.type}
                  </td>
                  <td>{p.size}</td>
                  <td>{p.lines.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="openings-cards" aria-label="Проёмы">
            {data.per.map((p) => (
              <article key={p.n} className="opening-card">
                <header className="opening-card__head">
                  <span className="opening-card__num">№ {p.n}</span>
                  <div className="opening-card__title">
                    <b>{p.room || 'Проём'}</b>
                    <span>{p.type}</span>
                  </div>
                </header>
                <dl className="opening-card__rows">
                  <div>
                    <dt>Размер, мм</dt>
                    <dd>{p.size}</dd>
                  </div>
                  <div>
                    <dt>Состав</dt>
                    <dd>{p.lines.join(', ')}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
          {!data.installOnly && data.rows.length ? (
            <>
              <h3>{data.services ? 'Товары' : 'Спецификация'}</h3>
              <table className="spec-table">
                <thead>
                  <tr>
                    <th>Позиция</th>
                    <th className="r">Кол-во</th>
                    <th className="r">Цена за шт.</th>
                    <th className="r">Сумма</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r, i) => {
                    const pr = r[2] == null;
                    return (
                      <tr key={`${r[0]}-${i}`}>
                        <td>{r[0]}</td>
                        <td className="r">{r[1]} шт</td>
                        <td className="r">
                          {pr ? <span className="na">по запросу</span> : rub(r[2]!)}
                        </td>
                        <td className="r">{pr ? '—' : rub(r[1] * r[2]!)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          ) : null}
          {data.services?.rows.length ? (
            <>
              <h3>Услуги</h3>
              <table className="spec-table">
                <thead>
                  <tr>
                    <th>Работа</th>
                    <th className="r">Кол-во</th>
                    <th className="r">Цена</th>
                    <th className="r">Сумма</th>
                  </tr>
                </thead>
                <tbody>
                  {data.services.rows.map((r, i) => {
                    return (
                      <tr key={`${r.name}-${i}`}>
                        <td>{r.name}</td>
                        <td className="r">{r.qtyLabel}</td>
                        <td className="r">
                          {r.price != null ? (
                            rub(r.price)
                          ) : r.sum == null ? (
                            <span className="na">по запросу</span>
                          ) : (
                            ''
                          )}
                        </td>
                        <td className="r">{r.sum == null ? '—' : rub(r.sum)}</td>
                      </tr>
                    );
                  })}
                  {data.services.adjShowSeparate && data.services.adjPct > 0 ? (
                    <tr>
                      <td>
                        {data.services.adjMode === 'discount' ? 'Скидка' : 'Надбавка'}{' '}
                        {data.services.adjPct} %
                      </td>
                      <td className="r" colSpan={2} />
                      <td className="r">
                        {data.services.adjAmount < 0 ? '− ' : data.services.adjAmount > 0 ? '+ ' : ''}
                        {rub(Math.abs(data.services.adjAmount))}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </>
          ) : null}
          <div className="tot">
            {offerTotals.hasServices ? (
              <>
                {!data.installOnly ? (
                  <div>
                    <span>Товары</span>
                    <b>{rub(offerTotals.goodsTotal)}</b>
                  </div>
                ) : null}
                <div>
                  <span>Услуги</span>
                  <b>{rub(offerTotals.servicesTotal)}</b>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span>Стоимость без скидки</span>
                  <b>{rub(offerTotals.goodsSum)}</b>
                </div>
                {offerTotals.goodsDsc ? (
                  <div>
                    <span>Скидка {offerTotals.goodsDisc} %</span>
                    <b>− {rub(offerTotals.goodsDsc)}</b>
                  </div>
                ) : null}
              </>
            )}
            <div className="big">
              <span>Итого</span>
              <span>{rub(offerTotals.grandTotal)}</span>
            </div>
            {offerTotals.goodsDsc && !offerTotals.hasServices ? (
              <div className="save">
                <span>Ваша выгода</span>
                <span>{rub(offerTotals.goodsDsc)}</span>
              </div>
            ) : null}
            {offerTotals.grandNone ? (
              <div style={{ fontSize: 11, color: '#8a5a12' }}>
                Цена по {offerTotals.grandNone} поз. уточняется, в итог не включена.
              </div>
            ) : null}
          </div>
          {data.services ? (
            <div className="offer-signatures">
              <div>Согласовано до начала работ: ______</div>
              <div>Работы принял: ______</div>
            </div>
          ) : null}
          <div className="ct">
            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>{partner.note}</div>
            <div className="ct__in">
              <b>Как с нами связаться</b>
              {partner.manager ? (
                <span>
                  <em>Менеджер:</em> {partner.manager}
                </span>
              ) : null}
              {partner.phone ? (
                <span>
                  <em>Телефон:</em> {partner.phone}
                </span>
              ) : null}
              {partner.messenger ? (
                <span>
                  <em>Мессенджер:</em> {partner.messenger}
                </span>
              ) : null}
              {partner.email ? (
                <span>
                  <em>E-mail:</em> {partner.email}
                </span>
              ) : null}
              {partner.site ? (
                <span>
                  <em>Сайт:</em> {partner.site}
                </span>
              ) : null}
              {partner.address ? (
                <span>
                  <em>Адрес:</em> {partner.address}
                </span>
              ) : null}
            </div>
            <div className="ft">
              <span>{partner.company}</span>
              <span>Калькулятор дверей RemCard</span>
            </div>
          </div>
        </article>
        </div>
      </main>
    </OfferShell>
  );
}

function emptyPartner(): DoorOfferPartnerFields {
  return {
    company: '',
    manager: '',
    phone: '',
    messenger: '',
    email: '',
    site: '',
    address: '',
    note: SITE_PARTNER.note,
    logo: '',
  };
}

function OfferShell({ children, context = 'lk' }: { children: ReactNode; context?: 'site' | 'lk' }) {
  return (
    <div
      className={context === 'lk' ? 'door-offer ctx-lk' : 'door-offer'}
      data-testid="door-offer-page"
    >
      {children}
    </div>
  );
}