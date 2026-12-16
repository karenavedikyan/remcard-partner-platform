export type SettlementAccrualType = "bonus" | "agentBonus";

export type SettlementPayoutActions = {
  canRecordCash: boolean;
  canRecordTransfer: boolean;
};

export type SettlementObligation = {
  pendingAmount?: number;
  suspendedAmount?: number;
  paidAmount?: number;
  hasIndividualTerms?: boolean;
  confirmationAt?: string | null;
  confirmationLabel?: string;
  rewardPaidAt?: string | null;
  id: string;
  orderId: string;
  accrualType: SettlementAccrualType;
  counterpartyId: string;
  counterpartyName: string;
  /** Snapshot INN for 1C reconciliation; optional from API. */
  counterpartyInn?: string | null;
  amount: number;
  basis: string;
  status: string;
  createdAt: string;
  payoutActions?: SettlementPayoutActions;
};

export type SettlementCompleted = SettlementObligation & {
  paidAt: string | null;
  direction: "receivable" | "payable";
};

/** Optional server ledger scope for org staff (typed; no copy matching). */
export type WalletReadScope = "owner" | "personal" | "org-staff-company" | "org-staff-branches" | "solo-staff";

export type SettlementsResponse = {
  receivable: SettlementObligation[];
  payable: SettlementObligation[];
  completed: SettlementCompleted[];
  coverageNote: string;
  /** Present for org staff reads when backend reports scope. Owner/personal may omit. */
  walletReadScope?: WalletReadScope;
  canSwitchBranchLedgerScope?: boolean;
};

export type SettlementPartnerGroup = {
  counterpartyId: string;
  counterpartyName: string;
  totalAmount: number;
  items: SettlementObligation[];
  /** No open rows; partner reachable via completed history when status=all. */
  completedOnly?: boolean;
};

export type SettlementsTab = "receivable" | "payable" | "completed";
