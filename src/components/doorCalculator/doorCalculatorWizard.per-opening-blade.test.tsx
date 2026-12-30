import './door-calculator-vitest-mocks';
import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import type { DoorCatalogModel } from '@/lib/doorCalculator';
import { newOpening } from '@/lib/doorCalculator/calc';
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
} from '@/lib/doorCalculator/wizardSession';
import { DoorCalculatorWizard } from './DoorCalculatorWizard';

const model: DoorCatalogModel = {
  id: 'm1',
  name: 'Скандинавия',
  maker: 'Тандор',
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

const model422: DoorCatalogModel = {
  id: '422',
  name: 'Модель 422',
  maker: 'Тандор',
  price: 8420,
  blades: [
    { w: 700, from: 691, to: 750 },
    { w: 800, from: 851, to: 940 },
  ],
  section: 'inter',
};

function mountStep4(
  opening: ReturnType<typeof newOpening>,
  opts?: { model?: DoorCatalogModel; modelId?: string; bladePrice?: number },
) {
  const m = opts?.model ?? model;
  const modelId = opts?.modelId ?? m.id;
  const bladePrice = opts?.bladePrice ?? 9800;
  clearDoorWizardSession();
  writeDoorWizardSession({
    v: 1,
    openings: [opening],
    step: 4,
    cur: 0,
    modelId,
    manual: { on: false, name: '', maker: '' },
    prices: { blade: bladePrice, box: 100 },
    pricesFor: modelId,
    disc: '',
    share: true,
    obj: { client: '', phone: '', address: '' },
    variants: [],
    vi: 0,
    calcMode: 'doors_and_install',
  });
  render(
    <DoorCalculatorWizard context="lk" catalog={[m]} catalogLoad={{ status: 'ready' }} />,
  );
}

describe('DoorCalculatorWizard — «По проёмам» и ширина полотна', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('двустворчатая: селекта «Ширина полотна» нет при широком проёме', async () => {
    mountStep4({
      ...newOpening(1),
      w: '1300',
      depth: '250',
      interKind: 'double',
      leftLeafMm: '600',
      rightLeafMm: '600',
    });
    await waitFor(() => expect(screen.getByRole('heading', { name: 'По проёмам' })).toBeTruthy());
    expect(screen.queryByText(/Ширина полотна/)).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('распашная: при неподходящем проёме полотно по стандартной сетке, не «вне диапазона» модели', async () => {
    mountStep4(
      {
        ...newOpening(1),
        w: '800',
        h: '2050',
        depth: '250',
        interKind: 'swing',
      },
      { model: model422, bladePrice: 8420 },
    );
    await waitFor(() => expect(screen.getByRole('heading', { name: 'По проёмам' })).toBeTruthy());
    const select = await waitFor(() => screen.getByRole('combobox'));
    expect(select).toHaveValue('700');
    expect(screen.getByText(/Ширина полотна · по стандартной сетке/)).toBeInTheDocument();
    expect(screen.queryByText(/проём вне диапазона/)).toBeNull();
  });

  it('распашная: селект «Ширина полотна» при проёме вне диапазона модели', async () => {
    mountStep4({
      ...newOpening(1),
      w: '1300',
      depth: '250',
      interKind: 'swing',
    });
    await waitFor(() => expect(screen.getByText(/Ширина полотна/)).toBeTruthy());
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });
});