/**
 * @vitest-environment jsdom
 * РВ-1: закупка, оплата монтажникам, прибыль и задание из расчёта.
 */
import './door-calculator-vitest-mocks';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newOpening } from '@/lib/doorCalculator/calc';
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from '@/lib/doorCalculator';
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from '@/lib/doorCalculator/wizardSession';
import {
  fetchDoorQuoteMock,
  postDoorQuoteMock,
  probeDoorQuotesMock,
} from './door-calculator-vitest-mocks';
import { doorWizardSessionToSaveState } from '@/lib/organization-door-quotes/wizard-state';
import { waitForDoorCalcStep4 } from './door-calculator-test-helpers';
import { DoorCalculatorWizard } from './DoorCalculatorWizard';
import { ClientsDoorCrewTasksWorkspace } from '@/components/clients/door-quotes/ClientsDoorCrewTasksWorkspace';
import type {
  OrganizationCalcCrewTaskListItem,
  OrganizationCalcCrewTaskSaveBody,
} from '@/lib/organization-calc-crew-tasks/types';

const QUOTE_ID = 'dq-rv1';
const TASK_ID = 't-rv1';

const postCrewTaskMock = vi.fn();
let deskTasks: OrganizationCalcCrewTaskListItem[] = [];

function taskFromBody(body: OrganizationCalcCrewTaskSaveBody): OrganizationCalcCrewTaskListItem {
  const executor = body.executor?.trim() ?? '';
  const place = body.place?.trim() ?? '';
  const total = body.works.reduce((s, w) => s + w.qty * w.price, 0);
  return {
    id: TASK_ID,
    quoteId: body.quoteId ?? null,
    orderNo: null,
    executor,
    title: body.title?.trim() || 'Двери и проёмы',
    client: body.client?.trim() ?? '',
    place,
    context: place,
    works: body.works,
    total,
    status: executor ? 'work' : 'new',
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

vi.mock('@/lib/organization-calc-crew-tasks/api', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/organization-calc-crew-tasks/api')>();
  return {
    ...actual,
    postOrganizationCalcCrewTask: async (body: OrganizationCalcCrewTaskSaveBody) => {
      postCrewTaskMock(body);
      const item = taskFromBody(body);
      deskTasks = [item];
      return { item };
    },
    fetchOrganizationCalcCrewTasks: vi.fn(async () => ({ items: deskTasks })),
    fetchOrganizationCalcCrewTasksForDesk: vi.fn(async () => ({ items: deskTasks })),
  };
});

vi.mock('@/lib/open-deferred-document-tab', () => ({
  openBlankDocumentTab: () => ({ closed: false, close: () => {} }),
  assignDocumentTabUrl: vi.fn(),
  closeDocumentTab: vi.fn(),
  DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE: 'blocked',
}));

const MOCK_RATES = [
  { code: 'inst_swing', name: 'Установка распашной', unit: 'шт', price: 10_000 },
] as const;

const model: DoorCatalogModel = {
  id: 'i1',
  name: 'Скандинавия',
  maker: 'Тандор',
  price: 9800,
  purchasePrice: 6100,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

const accessories: DoorAccessoryCatalogItem[] = [
  { kind: 'box', name: 'Короб тест', price: 1200, purchasePrice: 780 },
];

const prices = {
  blade: 9800,
  box: 1200,
  hinge: 210,
  nal: 580,
  d100: 890,
  handle: 1500,
  lock: 900,
};

function session(): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: '900', h: '2100', depth: '250', room: 'Гостиная' }],
    step: 4,
    cur: 0,
    modelId: 'i1',
    manual: { on: false, name: '', maker: '' },
    prices,
    pricesFor: 'i1',
    accessoryPicks: { box: 'Короб тест' },
    disc: '',
    share: true,
    obj: { client: 'Клиент', phone: '', address: '' },
    variants: [],
    vi: 0,
    calcMode: 'doors_and_install',
    services: {
      addons: { measure: false, trip: false, lift: false, liftFloors: 1 },
      customLines: [],
      priceOverrides: {},
      priceTouched: [],
      adjMode: 'discount',
      adjPct: '',
      adjShowSeparate: false,
    },
  };
}

describe('door result views RV-1', () => {
  beforeEach(() => {
    deskTasks = [];
    probeDoorQuotesMock.mockResolvedValue('allowed');
    fetchDoorQuoteMock.mockImplementation(async (id: string) => ({
      item: {
        id,
        client: 'Клиент',
        title: 'Двери и проёмы',
        meta: '1 проём',
        total: 10000,
        status: 'draft' as const,
        orderNo: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        state: doorWizardSessionToSaveState(session()),
      },
    }));
    postDoorQuoteMock.mockImplementation(async (body: { state?: Record<string, unknown> }) => ({
      locked: false,
      item: {
        id: QUOTE_ID,
        client: 'Клиент',
        title: 'Двери и проёмы',
        meta: '1 проём',
        total: 10000,
        status: 'quote',
        orderNo: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        state: body.state,
      },
    }));
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    postCrewTaskMock.mockClear();
    postDoorQuoteMock.mockClear();
  });

  it('purchase and crew pays yield profit; task posts executor and works and lists on Задания', async () => {
    clearDoorWizardSession();
    writeDoorWizardSession(session());
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: 'ready' }}
        accessories={accessories}
        accessoriesLoad={{ status: 'ready' }}
        doorRates={[...MOCK_RATES]}
        doorRatesLoad={{ status: 'ready', canEdit: true }}
        initialQuoteId={QUOTE_ID}
      />,
    );
    await waitForDoorCalcStep4();
    const user = userEvent.setup();

    await user.click(screen.getByTestId('door-result-view-buy'));
    for (const input of screen.getAllByTestId('door-purchase-unit')) {
      fireEvent.change(input, { target: { value: '100' } });
    }
    fireEvent.change(within(screen.getByTestId('door-purchase-row-box')).getByTestId('door-purchase-unit'), {
      target: { value: '400' },
    });

    await user.click(screen.getByTestId('door-result-view-crew'));
    await screen.findByTestId('door-crew-row-inst_swing');
    for (const input of screen.getAllByTestId('door-crew-unit')) {
      fireEvent.change(input, { target: { value: '2500' } });
    }

    await user.click(screen.getByTestId('door-result-view-profit'));
    await waitFor(() =>
      expect(screen.getByTestId('door-result-view-profit')).toHaveAttribute('aria-pressed', 'true'),
    );
    await waitFor(() => {
      const miss = screen.queryByTestId('door-profit-missing');
      if (miss) throw new Error(String(miss.textContent));
      expect(screen.getByTestId('ch-profit')).toBeTruthy();
    });
    expect(screen.getByTestId('door-profit-value').textContent).toMatch(/%/);

    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalled(), { timeout: 5000 });
    await user.click(screen.getByTestId('door-result-view-crew'));
    await waitFor(() => expect(screen.getByTestId('door-crew-task-open-bar')).toBeEnabled());
    await user.click(screen.getByTestId('door-crew-task-open-bar'));
    const dialog = await screen.findByTestId('door-crew-task-dialog');
    await user.type(within(dialog).getByTestId('door-crew-task-who'), 'Бригада');
    await waitFor(() =>
      expect(within(dialog).getByTestId('door-crew-task-open')).not.toBeDisabled(),
    );
    await user.click(within(dialog).getByTestId('door-crew-task-open'));

    await waitFor(() => expect(postCrewTaskMock).toHaveBeenCalled());
    const body = postCrewTaskMock.mock.calls[0]?.[0] as OrganizationCalcCrewTaskSaveBody;
    expect(body.executor).toBe('Бригада');
    expect(body.quoteId).toBe(QUOTE_ID);
    expect(body.works.some((w) => w.name.includes('Установка') && w.price === 2500)).toBe(true);
    expect(body.works.every((w) => !('k' in w))).toBe(true);

    render(<ClientsDoorCrewTasksWorkspace />);
    await waitFor(() => expect(screen.getByTestId(`ch-task-${TASK_ID}`)).toBeTruthy());
    expect(screen.getByTestId('calc-tasks-embed')).toBeTruthy();
  });
});