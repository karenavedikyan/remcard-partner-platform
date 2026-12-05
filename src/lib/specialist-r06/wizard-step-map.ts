/** UI last step index (5 steps: 0..4). */
export const SPECIALIST_WIZARD_LAST_UI_STEP = 4;

/**
 * R06 specialist-profile draft still persists step 1..4 (без отдельного шага «Для партнёров»).
 * В UI шаг «Для партнёров» на индексе 2; контакты — 3; проверка — 4.
 */
export function specialistWizardIndexFromApiStep(apiStep: number): number {
  const step = Math.max(1, Math.floor(apiStep));
  if (step <= 2) return step - 1;
  if (step === 3) return 3;
  return SPECIALIST_WIZARD_LAST_UI_STEP;
}

/** Обратное отображение для PATCH draft (до контракта с step 5 на бэкенде). */
export function specialistApiStepFromWizardIndex(uiStep: number): number {
  const index = Math.max(0, Math.min(SPECIALIST_WIZARD_LAST_UI_STEP, uiStep));
  if (index <= 1) return index + 1;
  if (index === 2) return 3;
  if (index === 3) return 3;
  return 4;
}