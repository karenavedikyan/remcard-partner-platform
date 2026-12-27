/**
 * @vitest-environment jsdom
 * У-2а: итог на экране шага «Результат» совпадает с предложением для всех видов дверей.
 */
import "./door-calculator-vitest-mocks";
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement, type ReactNode } from 'react';
import type { DoorCatalogModel, DoorInterKind } from '@/lib/doorCalculator';
import { newOpening } from '@/lib/doorCalculator/calc';
import { buildOfferPayload, encodeOfferPayload } from '@/lib/doorCalculator/offer';
import { clearDoorWizardSession, writeDoorWizardSession } from '@/lib/doorCalculator/wizardSession';
import { DoorCalculatorWizard } from './DoorCalculatorWizard';
import { DoorOfferPage } from './DoorOfferPage';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => createElement('a', { href, ...rest }, children),
}));

const model: DoorCatalogModel = {
  id: 'i1',
  name: 'Скандинавия',
  maker: 'Тандор',
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

const prices = {
  blade: 9800,
  box: 1200,
  d100: 890,
  nal: 580,
  hinge: 210,
  handle: 1500,
  lock: 900,
  coupe: 3500,
};

function parseRub(text: string | null | undefined): number {
  if (!text) return NaN;
  return Number(text.replace(/[^\d]/g, ''));
}

async function mountResultStep(kind: DoorInterKind) {
  const openings = [
    {
      ...newOpening(1),
      w: '900',
      depth: '250',
      interKind: kind,
      leftLeafMm: kind === 'double' ? '600' : '',
      rightLeafMm: kind === 'double' ? '700' : '',
    },
  ];
  const obj = { client: 'Клиент', phone: '', address: '' };

  clearDoorWizardSession();
  writeDoorWizardSession({
    v: 1,
    openings,
    step: 4,
    cur: 0,
    modelId: 'i1',
    manual: { on: false, name: '', maker: '' },
    prices,
    pricesFor: 'i1',
    disc: '',
    share: true,
    obj,
    variants: [],
    vi: 0,
    calcMode: 'doors_and_install',
  });

  render(
    <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: 'ready' }} />,
  );
  await waitFor(() => expect(document.querySelector('.sumc__total')).toBeTruthy());
  const screenTotal = parseRub(
    document.querySelector('.sumc__total')?.textContent ?? undefined,
  );
  cleanup();

  const payload = buildOfferPayload(
    openings,
    model,
    prices,
    '',
    true,
    obj,
    {},
    true,
  );
  window.location.hash = encodeOfferPayload(payload);
  render(<DoorOfferPage context="lk" initialPartner={emptyPartner()} />);
  await waitFor(() => expect(document.querySelector('.tot .big')).toBeTruthy());
  const offerTotal = parseRub(
    document.querySelector('.tot .big span:last-child')?.textContent ?? undefined,
  );
  cleanup();

  expect(offerTotal).toBe(screenTotal);
}

function emptyPartner() {
  return {
    company: '',
    manager: '',
    phone: '',
    messenger: '',
    email: '',
    site: '',
    address: '',
    note: '',
    logo: '',
  };
}

describe('door calculator U-2a offer totals', () => {
  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
  });

  const kinds: DoorInterKind[] = ['swing', 'double', 'hidden', 'sliding'];

  it.each(kinds)('PDF-предложение = экран для %s', async (kind) => {
    await mountResultStep(kind);
  });
});