import { useState } from "react";
import { ProfileTeamPermissionMatrix } from "@/components/profile/ProfileTeamPermissionMatrix";
import { ReceivingAppealProfDrawerForm } from "@/components/clients/receiving/ReceivingAppealProfDrawerForm";
import { flagsFromActionIds } from "@/lib/prof-i-permissions";
import {
  parseProfAppealDetailWire,
  type ReceivingAppealListItemWire,
} from "@/lib/clients-parity/prof-appeals-adapter";
import type { ReceivingAppealDetailWire } from "@/lib/clients-parity/receiving-appeals-api";
import receivingStyles from "@/components/clients/receiving/receiving.module.css";
import teamStyles from "@/components/profile/ProfileTeamPermissions.module.css";

const LIST_ITEM: ReceivingAppealListItemWire = {
  id: "appeal-2408",
  appealTitle: "Отделка квартиры",
  clientDisplayName: "Анна Смирнова",
  requestText: "Двери и замер",
  stageKey: "ws_work",
  stageLabel: "В работе",
  certificatePromoCode: null,
  erpDocumentNumber: "ERP-102",
  externalRefs: [],
  manualSourceKey: "phone",
  manualSourceLabel: "Звонок",
  responsible: { userId: "u1", displayLabel: "Мария" },
  receivingBranchId: "b1",
  receivingBranchLabel: "Филиал Север",
  createdByLabel: "Иван П.",
  originKind: "MANUAL",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  remCard: { inCabinet: true },
  capabilities: { canManageLeads: true, canScan: true },
  p149Capabilities: {
    canSelectForBulkWrite: true,
    canPrepareCommercialProposal: true,
    canSendCommercialProposal: false,
  },
};

function detailWire(withBranchOptions: boolean): ReceivingAppealDetailWire {
  return {
    revision: 3,
    appeal: {
      ...LIST_ITEM,
      clientCity: "Москва",
      privateNotes: "",
      budgetHint: "до 200 тыс.",
      clientContact: "+7 900 000-00-00",
    },
    history: [],
    workingStages: [],
    refusalReasons: [],
    capabilities: { canManageLeads: true, canScan: true },
    responsibleOptions: [
      { userId: "u1", displayLabel: "Мария" },
      { userId: "u2", displayLabel: "Пётр" },
    ],
    ...(withBranchOptions
      ? {
          branchOptions: [
            { id: "b1", label: "Филиал Север" },
            { id: "b2", label: "Филиал Юг" },
            { id: "b3", label: "Филиал Восток" },
          ],
        }
      : { branchOptions: undefined }),
  };
}

const editableDetail = parseProfAppealDetailWire(detailWire(true))!;
const readonlyDetail = parseProfAppealDetailWire(detailWire(false))!;

export function HarnessApp() {
  const [perms, setPerms] = useState(() =>
    flagsFromActionIds(["clients", "appeal-branch", "scan", "sale", "own"]),
  );
  const scene = new URLSearchParams(window.location.search).get("scene") ?? "matrix";

  if (scene === "form-editable") {
    return (
      <div className={receivingStyles.clientsScope} data-testid="appeal-branch-editable">
        <dialog className={receivingStyles.profSidePanel} open>
          <div className="prof-side-shell">
            <header className="prof-side-header editor-head">
              <h2>Отделка квартиры</h2>
              <p className="help">canChangeAppealBranch → select</p>
            </header>
            <div className="prof-side-scroll editor-body">
              <ReceivingAppealProfDrawerForm detail={editableDetail} />
            </div>
          </div>
        </dialog>
      </div>
    );
  }

  if (scene === "form-readonly") {
    return (
      <div className={receivingStyles.clientsScope} data-testid="appeal-branch-readonly">
        <dialog className={receivingStyles.profSidePanel} open>
          <div className="prof-side-shell">
            <header className="prof-side-header editor-head">
              <h2>Отделка квартиры</h2>
              <p className="help">без canChangeAppealBranch → readonly</p>
            </header>
            <div className="prof-side-scroll editor-body">
              <ReceivingAppealProfDrawerForm detail={readonlyDetail} />
            </div>
          </div>
        </dialog>
      </div>
    );
  }

  return (
    <div
      className={teamStyles.wizardPanel}
      style={{ maxWidth: 560, margin: "24px auto", padding: 16 }}
      data-testid="appeal-branch-perm-matrix"
    >
      <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Права сотрудника</h2>
      <ProfileTeamPermissionMatrix value={perms} onChange={setPerms} idPrefix="harness" />
    </div>
  );
}
