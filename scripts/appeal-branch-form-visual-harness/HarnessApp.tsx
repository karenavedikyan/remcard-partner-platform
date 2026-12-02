import { ReceivingAppealProfDrawerForm } from "@/components/clients/receiving/ReceivingAppealProfDrawerForm";
import { parseProfAppealDetailWire, type ReceivingAppealListItemWire } from "@/lib/clients-parity/prof-appeals-adapter";
import type { ReceivingAppealDetailWire } from "@/lib/clients-parity/receiving-appeals-api";
import styles from "@/components/clients/receiving/receiving.module.css";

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

const wire: ReceivingAppealDetailWire = {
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
  branchOptions: [
    { id: "b1", label: "Филиал Север" },
    { id: "b2", label: "Филиал Юг" },
    { id: "b3", label: "Филиал Восток" },
  ],
};

const detail = parseProfAppealDetailWire(wire)!;

export function HarnessApp() {
  return (
    <div className={styles.clientsScope} data-testid="appeal-branch-form-harness">
      <dialog className={styles.profSidePanel} open data-testid="ca-prof-side-panel">
        <div className="prof-side-shell">
          <header className="prof-side-header editor-head">
            <h2>Отделка квартиры</h2>
            <p className="help">Анна Смирнова · № 2408 · Филиал Север</p>
          </header>
          <div className="prof-side-scroll editor-body">
            <ReceivingAppealProfDrawerForm detail={detail} />
          </div>
        </div>
      </dialog>
    </div>
  );
}
