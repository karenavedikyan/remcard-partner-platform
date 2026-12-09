/**
 * GET /api/pro/repair-projects/:id/money — remcard-navigator money/serialize.ts (M4.2).
 */

export type RepairProjectMoneySummary = {
  plan: number | null;
  planLabel: string;
  received: number | null;
  receivedRemaining: number | null;
  spent: number;
  fundAssigned: number | null;
  fundPaid: number | null;
  fundRemaining: number | null;
  myAssigned: number | null;
  myPaid: number | null;
  myRemainder: number | null;
};

export type RepairProjectCustomerPayment = {
  id: string;
  sum: number;
  date: string;
  comment: string | null;
};

export type RepairProjectMoneyExpense = {
  id: string;
  stageId: string;
  stageName: string;
  title: string;
  sum: number;
  date: string;
  kind: string;
  showToCustomer: boolean;
  hasBill: boolean;
  authorMemberId: string;
  authorName: string;
};

export type RepairProjectFundRow = {
  id: string;
  stageId: string;
  stageL1Id: string;
  stageName: string;
  workLabel: string;
  stepId: string | null;
  responsibleMemberId: string;
  who: string;
  assignedSum: number;
  paidSum: number;
  remainder: number;
};

export type RepairProjectFundTotals = {
  assigned: number;
  paid: number;
  remainder: number;
};

export type RepairProjectMoneyResponse = {
  disclaimer: string;
  summary: RepairProjectMoneySummary;
  customerPayments?: RepairProjectCustomerPayment[];
  expenses: RepairProjectMoneyExpense[];
  fund?: {
    rows: RepairProjectFundRow[];
    totals: RepairProjectFundTotals;
  };
  myPay?: {
    rows: RepairProjectFundRow[];
    totals: RepairProjectFundTotals;
  };
};

export type PostRepairProjectCustomerPaymentBody = {
  sum: number;
  date: string;
  comment?: string | null;
};

export type PatchRepairProjectCustomerPaymentBody = {
  sum?: number;
  date?: string;
  comment?: string | null;
};

export type PatchRepairProjectFundBody = {
  assignedSum?: number;
  paidSum?: number;
};

export type PostRepairProjectFundBody = {
  stageId: string;
  responsibleMemberId: string;
  workLabel: string;
  assignedSum?: number;
  paidSum?: number;
  stepId?: string | null;
};