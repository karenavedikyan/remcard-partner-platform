import { createRepairProject } from "@/lib/repair-projects/api";
import { RemcardApiError } from "@/lib/api-client";
import {
  buildCreatePayload,
  validateWizardCreate,
  validateWizardOfferWho,
  validateWizardWorks,
} from "@/lib/repair-projects/wizard-mapper";
import { repairProjectAfterCreatePath, repairProjectOfferPath } from "@/lib/repair-projects/routes";
import type {
  RepairCalculatorRef,
  RepairNavigatorRef,
  RepairWizardState,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";

export const WIZARD_CREATE_LOAD_ERROR = "Не удалось загрузить данные мастера. Повторите позже.";
export const WIZARD_GENERIC_CREATE_ERROR =
  "Не удалось создать проект. Проверьте данные и повторите.";

export type WizardCreateDestination = "project" | "offer";

export type WizardCreateFlowResult =
  | { ok: true; projectId: string; projectName: string; href: string }
  | { ok: false; message: string };

export function wizardCreateHref(projectId: string, destination: WizardCreateDestination, name: string) {
  if (destination === "offer") return repairProjectOfferPath(projectId);
  return `${repairProjectAfterCreatePath(projectId)}?created=${encodeURIComponent(name)}`;
}

export type WizardCreateOptions = {
  /** Экран «Для какого заказчика КП?» на шаге «Стоимость». */
  fromOfferWho?: boolean;
};

export function validateWizardProjectCreate(
  state: RepairWizardState,
  navigator: RepairNavigatorRef | null,
  calc: RepairCalculatorRef | null,
  clients: WizardClientOption[] = [],
  options?: WizardCreateOptions,
): string | null {
  const customerError = options?.fromOfferWho
    ? validateWizardOfferWho(state, clients)
    : validateWizardCreate(state);
  if (customerError) return customerError;
  if (!navigator || !calc) return WIZARD_CREATE_LOAD_ERROR;
  return validateWizardWorks(state, navigator, calc);
}

export async function runWizardCreateFlow(
  state: RepairWizardState,
  calc: RepairCalculatorRef,
  navigator: RepairNavigatorRef,
  clients: WizardClientOption[],
  destination: WizardCreateDestination,
  options?: WizardCreateOptions,
): Promise<WizardCreateFlowResult> {
  const validationError = validateWizardProjectCreate(
    state,
    navigator,
    calc,
    clients,
    options,
  );
  if (validationError) return { ok: false, message: validationError };

  const clientLabel = clients.find((c) => c.appealId === state.clientAppealId)?.label ?? "";
  const payload = buildCreatePayload(state, calc, navigator, clientLabel);
  try {
    const created = await createRepairProject(payload);
    const name = created.name ?? payload.name ?? "Проект";
    return {
      ok: true,
      projectId: created.id,
      projectName: name,
      href: wizardCreateHref(created.id, destination, name),
    };
  } catch (caught) {
    const message =
      caught instanceof RemcardApiError && caught.status === 400
        ? caught.message || WIZARD_GENERIC_CREATE_ERROR
        : WIZARD_GENERIC_CREATE_ERROR;
    return { ok: false, message };
  }
}