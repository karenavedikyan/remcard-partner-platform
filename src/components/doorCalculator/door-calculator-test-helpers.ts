import { screen, waitFor } from '@testing-library/react';
import { expect } from 'vitest';

/** Шаг 4 в кабинете: шапка над полосой шагов; на сайте — заголовок «Расчёт готов». */
export function queryDoorCalcStep4Ready() {
  return (
    screen.queryByTestId('door-calc-step4-head') ??
    screen.queryByRole('heading', { name: /Расчёт готов/i })
  );
}

export async function waitForDoorCalcStep4() {
  await waitFor(() => expect(queryDoorCalcStep4Ready()).toBeTruthy());
}