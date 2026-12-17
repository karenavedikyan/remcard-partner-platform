import { createRepairProject } from "@/lib/repair-projects/api";
import { postWizardOfferFromMaster } from "@/lib/repair-projects/draft-api";
import { RemcardApiError } from "@/lib/api-client";
import {
  buildCreatePayload,
  validateWizardCreate,
  validateWizardOfferWho,
  validateWizardWorks,
} from "@/lib/repair-projects/wizard-mapper";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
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
  | {
      ok: true;
      projectId: string;
      projectName: string;
      href: string;
      handout?: import("@/lib/repair-projects/wizard-types").RepairProjectCreateHandoutRow[];
    }
  | { ok: false; message: string; focusStep3?: boolean };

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
  if (options?.fromOfferWho) {
    const customerError = validateWizardOfferWho(state, clients);
    if (customerError) return customerError;
    if (!navigator || !calc) return WIZARD_CREATE_LOAD_ERROR;
    return null;
  }
  const customerError = validateWizardCreate(state);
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
  const wizard = wizardSnapshotFromState(state);

  try {
    if (destination === "offer" && options?.fromOfferWho) {
      const wire = await postWizardOfferFromMaster({
        draftProjectId: state.draftProjectId ?? undefined,
        create: payload,
        wizard,
      });
      const name = payload.name ?? wire.projectId;
      return {
        ok: true,
        projectId: wire.projectId,
        projectName: name,
        href: wizardCreateHref(wire.projectId, "offer", name),
      };
    }

    if (state.draftProjectId && destination === "project") {
      const created = await createRepairProject({
        ...payload,
        draftProjectId: state.draftProjectId,
      });
      const name = created.name ?? payload.name ?? "Проект";
      return {
        ok: true,
        projectId: created.id,
        projectName: name,
        href: wizardCreateHref(created.id, "project", name),
        handout: created.handout,
      };
    }

    const created = await createRepairProject(payload);
    const name = created.name ?? payload.name ?? "Проект";
    return {
      ok: true,
      projectId: created.id,
      projectName: name,
      href: wizardCreateHref(created.id, destination, name),
      handout: created.handout,
    };
  } catch (caught) {
    const message =
      caught instanceof RemcardApiError && caught.status === 400
        ? caught.message || WIZARD_GENERIC_CREATE_ERROR
        : WIZARD_GENERIC_CREATE_ERROR;
    const focusStep3 =
      caught instanceof RemcardApiError &&
      caught.status === 400 &&
      Boolean(payload.assignments?.length);
    return { ok: false, message, focusStep3 };
  }
}