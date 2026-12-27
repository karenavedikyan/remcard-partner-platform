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

function mountStep4(opening: ReturnType<typeof newOpening>) {
  clearDoorWizardSession();
  writeDoorWizardSession({
    v: 1,
    openings: [opening],
    step: 4,
    cur: 0,
    modelId: 'm1',
    manual: { on: false, name: '', maker: '' },
    prices: { blade: 9800, box: 100 },
    pricesFor: 'm1',
    disc: '',
    share: true,
    obj: { client: '', phone: '', address: '' },
    variants: [],
    vi: 0,
    calcMode: 'doors_and_install',
  });
  render(
    <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: 'ready' }} />,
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