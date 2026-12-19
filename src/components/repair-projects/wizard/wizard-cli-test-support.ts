import { within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import {
  mapProfAppealListItemWire,
  type ProfAppealListRow,
} from "@/lib/clients-parity/prof-appeals-adapter";
import type { ReceivingAppealListItemWire } from "@/lib/clients-parity/prof-appeals-adapter";

const P149 = {
  canSelectForBulkWrite: true,
  canPrepareCommercialProposal: true,
  canSendCommercialProposal: false,
} as const;

export function wizardCliTestRow(
  over: Partial<ReceivingAppealListItemWire> & { id: string },
): ProfAppealListRow {
  const { id, ...rest } = over;
  return mapProfAppealListItemWire({
    appealTitle: rest.appealTitle ?? `Клиент ${id}`,
    clientDisplayName: rest.clientDisplayName ?? "Клиент",
    requestText: rest.requestText ?? "Запрос",
    stageKey: "ws_work",
    stageLabel: "В работе",
    certificatePromoCode: null,
    erpDocumentNumber: null,
    externalRefs: [],
    manualSourceKey: "phone",
    manualSourceLabel: rest.manualSourceLabel ?? "Звонок",
    responsible: null,
    receivingBranchId: null,
    originKind: rest.originKind ?? "MANUAL",
    createdAt: "2026-11-10T10:00:00.000Z",
    updatedAt: "2026-11-10T10:00:00.000Z",
    remCard: { inCabinet: false },
    capabilities: rest.capabilities ?? { canManageLeads: true, canScan: true },
    p149Capabilities: { ...P149 },
    id,
    ...rest,
  });
}

export function wizardCliWorkspaceResult(
  bucket: "active" | "archive" | "trash",
  rows: ProfAppealListRow[],
  readOnly = false,
) {
  return {
    ok: true as const,
    data: {
      readOnly,
      profAppeals: rows,
      appeals: rows,
      tab: bucket,
    },
  };
}

export async function selectWizardCliClient(user: UserEvent, appealId: string): Promise<void> {
  const row = document.querySelector(`[data-rt-cli-row="${appealId}"]`);
  if (!row) throw new Error(`CLI row not found: ${appealId}`);
  const pick = (row as HTMLElement).querySelector(".rt-cli-pick");
  if (!pick) throw new Error(`CLI pick label not found: ${appealId}`);
  await user.click(pick);
}

export function wizardCliRadioChecked(appealId: string): boolean {
  const row = document.querySelector(`[data-rt-cli-row="${appealId}"]`);
  if (!row) return false;
  const input = within(row as HTMLElement).getByTestId("rt-cli-pick") as HTMLInputElement;
  return input.checked;
}