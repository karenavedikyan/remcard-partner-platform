/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { buildOfferPayload, encodeOfferPayload } from '@/lib/doorCalculator/offer';
import type { OfferPayload } from '@/lib/doorCalculator/types';
import { newOpening } from '@/lib/doorCalculator/calc';
import { DoorOfferPage } from './DoorOfferPage';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

function sellerRequestPayload(seller: string): OfferPayload {
  const model = {
    id: 'manual',
    manual: true,
    name: 'Линия',
    maker: '',
    price: 0,
    blades: null,
  };
  const base = buildOfferPayload(
    [{ ...newOpening(1), w: '900', depth: '250' }],
    model,
    { blade: 1 },
    0,
    true,
    { client: 'Иван', phone: '+7 900', address: 'Москва' },
  );
  return {
    ...base,
    doc: 'seller_request',
    seller,
    quoteId: 'dq-brand-test',
    purchaseLines: [{ k: 'box', name: 'Короб', qty: 2, unit: 'шт' }],
    rows: [],
    services: undefined,
    goods: undefined,
    grandTotal: undefined,
    grandNone: undefined,
    disc: 0,
  };
}

const partner = {
  company: 'ООО Дверной Центр',
  manager: 'Пётр Смирнов',
  phone: '+7 861 111-11-11',
  messenger: 'Telegram',
  email: 'sales@doors.example',
  site: 'doors.example',
  address: 'Краснодар',
  note: '',
  logo: '',
};

function mountSellerRequest(seller = 'Оптовик Север') {
  const payload = sellerRequestPayload(seller);
  window.location.hash = encodeOfferPayload(payload);
  return render(<DoorOfferPage context="lk" initialPartner={partner} />);
}

describe('DoorOfferPage — фирменная заявка продавцу', () => {
  it('рендерит шапку, «Кому», контакты и полосу RemCard без цен', async () => {
    mountSellerRequest('Оптовик Север');
    const page = screen.getByTestId('door-offer-page');

    const header = within(page).getByTestId('door-offer-doc-header');
    expect(header.querySelector('.hd__c b')?.textContent).toBe('ООО Дверной Центр');
    expect(within(page).getByText('расчёт и закупка для ремонта')).toBeTruthy();
    expect(page.querySelector('.door-offer .hd--rc')).toBeNull();
    expect(page.querySelector('.door-offer .tologo')?.textContent).toBe('ОС');
    expect(within(page).getByTestId('door-seller-request-to').textContent).toBe('Оптовик Север');
    const footer = within(page).getByTestId('door-seller-request-footer');
    expect(footer.classList.contains('ct')).toBe(true);
    const note = footer.querySelector('.seller-request-note');
    const contacts = within(footer).getByTestId('door-offer-contact-block');
    const bar = within(footer).getByTestId('door-seller-request-remcard-bar');
    expect(note?.compareDocumentPosition(contacts) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(contacts.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(page).getByText('Как с нами связаться')).toBeTruthy();
    expect(within(page).getByText(/Заявка составлена в RemCard/)).toBeTruthy();
    expect(page.textContent).not.toMatch(/Цена за шт|₽/);
  });

  it('заявка из закупок без расчёта: без проёмов и без блока заказчика', () => {
    const payload: OfferPayload = {
      obj: { client: '', phone: '', address: '' },
      model: { name: 'Сборная заявка', maker: '' },
      disc: 0,
      per: [],
      rows: [],
      doc: 'seller_request',
      seller: 'Поставщик',
      quoteId: '',
      showCustomerInDoc: false,
      purchaseLines: [{ k: 'm1', name: 'Короб', qty: 7, unit: 'шт' }],
    };
    window.location.hash = encodeOfferPayload(payload);
    render(<DoorOfferPage context="lk" initialPartner={partner} />);
    const page = screen.getByTestId('door-offer-page');
    expect(within(page).queryByText('Проёмы')).toBeNull();
    expect(within(page).queryByRole('table', { name: /проём/i })).toBeNull();
    expect(within(page).queryByTestId('door-seller-request-customer')).toBeNull();
    expect(within(page).queryByTestId('door-seller-request-toggle-customer')).toBeNull();
    expect(within(page).getByTestId('door-seller-request-lines').textContent).toMatch(/Короб/);
    expect(within(page).getByTestId('door-seller-request-lines').textContent).toMatch(/7 шт/);
  });

  it('нижний блок заявки прижат одним margin-top:auto', () => {
    mountSellerRequest();
    const page = screen.getByTestId('door-offer-page');
    const article = page.querySelector('.page--seller-request');
    const footer = within(page).getByTestId('door-seller-request-footer');
    expect(article?.querySelectorAll(':scope > .ct').length).toBe(1);
    expect(footer).toBe(article?.querySelector(':scope > .ct'));
    const css = readFileSync(
      path.join(process.cwd(), 'src/components/doorCalculator/door-offer.css'),
      'utf8',
    );
    expect(css).not.toMatch(/\.seller-request-note\{margin-top:auto\}/);
    expect(css).toMatch(/\.ct--seller-request \.seller-request-note\{[\s\S]*margin:0 0 8px/);
    expect(css).toMatch(/\.door-offer \.ft\.ft--rc\{[\s\S]*margin-top:12px;padding-top:10px/);
    expect(css).toMatch(
      /@media\(max-width:480px\)[\s\S]*\.door-offer \.page--seller-request \.hd--rc \.hd__r\{[^}]*padding-left:0/,
    );
  });

  it('при скрытых «Ваши данные» убирает отправителя и контакты, оставляет знак RemCard и полосу', async () => {
    const user = userEvent.setup();
    mountSellerRequest('Поставщик');
    const page = screen.getByTestId('door-offer-page');

    await user.click(within(page).getByTestId('door-seller-request-toggle-partner'));

    expect(page.querySelector('.door-offer .hd--rc')).toBeTruthy();
    expect(page.querySelector('.door-offer .hd__c')).toBeNull();
    const footer = within(page).getByTestId('door-seller-request-footer');
    expect(within(footer).queryByTestId('door-offer-contact-block')).toBeNull();
    expect(footer.querySelector('.seller-request-note')).toBeTruthy();
    const bar = within(footer).getByTestId('door-seller-request-remcard-bar');
    expect(
      footer.querySelector('.seller-request-note')!.compareDocumentPosition(bar) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(page).getByText('расчёт и закупка для ремонта')).toBeTruthy();
  });

  it('шапка коммерческого предложения не меняется', () => {
    const model = {
      id: 'manual',
      manual: true,
      name: 'Линия',
      maker: '',
      price: 0,
      blades: null,
    };
    const payload = buildOfferPayload(
      [{ ...newOpening(1), w: '900', depth: '250' }],
      model,
      { blade: 1000 },
      0,
      true,
      { client: '', phone: '', address: '' },
    );
    window.location.hash = encodeOfferPayload(payload);
    render(<DoorOfferPage context="lk" initialPartner={partner} />);

    const page = screen.getByTestId('door-offer-page');
    expect(within(page).getByText('Коммерческое предложение')).toBeTruthy();
    expect(within(page).getByText('калькулятор ремонта')).toBeTruthy();
    expect(page.querySelector('.door-offer .hd--rc')).toBeNull();
    expect(within(page).queryByTestId('door-seller-request-remcard-bar')).toBeNull();
    expect(within(page).getByTestId('door-offer-contact-block')).toBeTruthy();
  });
});