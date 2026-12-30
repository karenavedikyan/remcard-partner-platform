export type DoorCalcSummaryPeriod = "all" | "0" | "7" | "30";

export type DoorCalcSummaryEmployeeRow = {
  userId: string;
  name: string;
  calculations: number;
  orders: number;
  ordersSum: number;
  ordersShare: number | null;
};

export type DoorCalcSummaryBySourceRow = {
  source: string;
  appeals: number;
  calculations: number;
  orders: number;
  ordersSum: number;
};

export type DoorCalcSummaryResponse = {
  period: DoorCalcSummaryPeriod;
  appeals: {
    total: number;
    new: number;
    appealsWithCalculation: number;
    appealsWithCalculationShare: number | null;
  };
  calculations: {
    count: number;
    sum: number;
    clientThinking: number;
    lost: number;
    quoteToOrderShare: number | null;
  };
  orders: {
    count: number;
    sum: number;
    inWork: number;
    completed: number;
    withoutCalc: number;
  };
  documents: {
    proposalsToClients: number;
    proposalsFromCalcShare?: number | null;
    sellerRequests: { count: number; sum: number; waiting: number };
    crewTasks: { count: number; sum: number; unassigned: number; inWork: number };
  };
  employees: DoorCalcSummaryEmployeeRow[];
  bySources: DoorCalcSummaryBySourceRow[];
};