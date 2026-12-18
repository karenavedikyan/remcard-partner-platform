import { buildWizardOfferWireBody } from "@/lib/repair-projects/draft-api";
import type { RepairProjectWizardSnapshot } from "@/lib/repair-projects/draft-types";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
import { buildCreatePayload } from "@/lib/repair-projects/wizard-mapper";
import type {
  CreateRepairProjectBody,
  RepairCalculatorRef,
  RepairNavigatorRef,
  RepairWizardState,
  WizardClientOption,
} from "@/lib/repair-projects/wizard-types";

export const WIZARD_DRAFT_SAVE_ERROR =
  "Не удалось сохранить черновик. Изменения останутся на экране.";

/** Тело PUT drafts/:id — то же, что wizard/offer, без draftProjectId. */
export function buildWizardDraftPutWireBody(input: {
  create: CreateRepairProjectBody;
  wizard: RepairProjectWizardSnapshot;
}): Record<string, unknown> {
  return buildWizardOfferWireBody({ ...input, draftProjectId: undefined });
}

export function buildWizardDraftPutInputFromState(
  state: RepairWizardState,
  calc: RepairCalculatorRef,
  navigator: RepairNavigatorRef,
  clients: WizardClientOption[],
): { create: CreateRepairProjectBody; wizard: RepairProjectWizardSnapshot } {
  const clientLabel =
    clients.find((c) => c.appealId === state.clientAppealId)?.label ?? "";
  return {
    create: buildCreatePayload(state, calc, navigator, clientLabel),
    wizard: wizardSnapshotFromState(state),
  };
}

export function createWizardDraftSaveQueue() {
  let tail: Promise<void> = Promise.resolve();
  return {
    enqueue(runSave: () => Promise<void>) {
      tail = tail.then(runSave, runSave);
    },
    flush(): Promise<void> {
      return tail;
    },
  };
}