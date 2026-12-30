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
import { DoorOfferContactBlock } from './DoorOfferContactBlock';
import { DoorOfferRequestQr } from './DoorOfferRequestQr';
import { DoorOfferDocumentHeader } from './DoorOfferDocumentHeader';
import { DoorOfferOpenings } from './DoorOfferOpenings';
import { DoorOfferPrivacyToggle } from './DoorOfferPrivacyToggle';
import { DoorOfferSellerRemcardBar } from './DoorOfferSellerRemcardBar';
import { DoorOfferCrewTaskRemcardBar } from './DoorOfferCrewTaskRemcardBar';
import { sellerInitials } from './sellerInitials';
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
  const isCrewTask = data?.doc === 'crew_task';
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
    if (!data || data.doc === 'seller_request' || data.doc === 'crew_task') return null;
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

  if (!data || (!isSellerRequest && !isCrewTask && !totals)) {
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

  if (isCrewTask) {
    const services = data.services;
    const executor = data.crewTaskExecutor?.trim() ?? '';
    const taskTitle = data.crewTaskTitle?.trim() || data.model?.name || 'Задание';
    const meta = data.crewTaskMeta?.trim() ?? '';
    const objectLine = [o.address, o.client, o.phone].filter(Boolean).join(' · ');
    return (
      <OfferShell context={context}>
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
                  <small>{o.address ? 'Объект' : 'Заказчик'}</small>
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
                      <td className="r">{row.price == null ? '—' : rub(row.price)}</td>
                      <td className="r">{row.sum == null ? '—' : rub(row.sum)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="tot">
                <div className="big">
                  <span>К оплате за работу</span>
                  <span>{rub(services?.total ?? data.grandTotal ?? 0)}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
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
      </OfferShell>
    );
  }

  if (isSellerRequest) {
    const purchaseLines = data.purchaseLines ?? [];
    const sellerQuoteId = data.quoteId?.trim() ?? '';
    const persistSellerPrivacy = (next: { showCustomer: boolean; showPartner: boolean }) => {
      if (sellerQuoteId) writeDoorSellerRequestPrivacy(sellerQuoteId, next);
    };
    return (
      <OfferShell context={context}>
        <div className="screen screen--seller" data-testid="door-seller-request-doc">
          <div className="screen__bar">
            <Link href={calculatorHref} className="back">
              ← К калькулятору
            </Link>
            <button type="button" className="btn" id="print" onClick={() => window.print()}>
              Сохранить как PDF
            </button>
          </div>
        </div>
        <main>
          <div className="page-scale">
            <article className="page page--seller-request">
              <DoorOfferDocumentHeader
                partner={partner}
                showSender={showPartner}
                remcardSubtitle="расчёт и закупка для ремонта"
              />
              <h1>Заявка продавцу</h1>
              <div className="meta">от {ds}</div>
              {data.seller?.trim() ? (
                <div className="box box--to">
                  <div className="tologo" aria-hidden>
                    {sellerInitials(data.seller)}
                  </div>
                  <div className="box--to__body">
                    <small>Кому</small>
                    <b data-testid="door-seller-request-to">{data.seller.trim()}</b>
                  </div>
                </div>
              ) : (
                <div className="box">
                  <small>Кому</small>
                  <b data-testid="door-seller-request-to">Не указан</b>
                </div>
              )}
              {data.per.length > 0 ? (
                <>
                  <h3>Проёмы</h3>
                  <DoorOfferOpenings openings={data.per} />
                </>
              ) : null}
              <h3>Позиции</h3>
              <table className="spec-table spec-table--full" data-testid="door-seller-request-lines">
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
              {sellerQuoteId ? (
                <section className="offer-privacy">
                  <div className="offer-privacy__head">
                    <h3>Заказчик</h3>
                    <DoorOfferPrivacyToggle
                      visible={showCustomer}
                      testId="door-seller-request-toggle-customer"
                      onToggle={() => {
                        setShowCustomer((v) => {
                          const next = !v;
                          persistSellerPrivacy({
                            showCustomer: next,
                            showPartner,
                          });
                          return next;
                        });
                      }}
                    />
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
              ) : null}
              <section className="offer-privacy">
                <div className="offer-privacy__head">
                  <h3>Ваши данные</h3>
                  <DoorOfferPrivacyToggle
                    visible={showPartner}
                    testId="door-seller-request-toggle-partner"
                    onToggle={() => {
                      setShowPartner((v) => {
                        const next = !v;
                        persistSellerPrivacy({
                          showCustomer,
                          showPartner: next,
                        });
                        return next;
                      });
                    }}
                  />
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
              <div className="ct ct--seller-request" data-testid="door-seller-request-footer">
                <p className="note seller-request-note">
                  Заявка — запрос цен и наличия, не заказ. Цены покупателя и работы в документ не
                  входят.
                </p>
                <div className="ct__row">
                  {showPartner ? <DoorOfferContactBlock partner={partner} /> : null}
                  {data.link?.trim() ? <DoorOfferRequestQr link={data.link.trim()} /> : null}
                </div>
                <DoorOfferSellerRemcardBar />
              </div>
            </article>
          </div>
        </main>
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
          <DoorOfferDocumentHeader
            partner={partner}
            remcardSubtitle="калькулятор ремонта"
          />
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
          <DoorOfferOpenings openings={data.per} />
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
            <DoorOfferContactBlock partner={partner} />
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