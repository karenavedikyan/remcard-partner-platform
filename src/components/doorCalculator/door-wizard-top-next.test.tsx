import './door-calculator-vitest-mocks';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DoorCalculatorWizard } from './DoorCalculatorWizard';

describe('DoorCalculatorWizard top next', () => {
  it('top «Далее» on steps 1–3 mirrors bottom next availability and action', async () => {
    const user = userEvent.setup();
    render(<DoorCalculatorWizard />);

    const topNext = () => screen.getByTestId('wz-next-top');
    const barNext = () => screen.getByTestId('door-wizard-bar-next');

    expect(topNext()).toBeEnabled();
    await user.click(topNext());
    expect(screen.getByPlaceholderText('900')).toBeInTheDocument();
    expect(topNext()).toBeEnabled();
    expect(barNext()).toBeEnabled();

    await user.click(topNext());
    expect(screen.getByRole('heading', { name: /Какая модель/i })).toBeInTheDocument();
    expect(barNext()).toBeDisabled();
    expect(topNext()).toBeDisabled();

    await user.click(screen.getByText('Вне каталога'));
    expect(barNext()).toBeEnabled();
    expect(topNext()).toBeEnabled();

    await user.click(barNext());
    expect(screen.queryByTestId('wz-next-top')).toBeNull();
    expect(screen.getByTestId('door-calc-step4-head')).toBeInTheDocument();
  });
});