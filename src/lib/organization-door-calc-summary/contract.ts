import type {
  DoorCalcSummaryBySourceRow,
  DoorCalcSummaryEmployeeRow,
  DoorCalcSummaryPeriod,
  DoorCalcSummaryResponse,
} from "@/lib/organization-door-calc-summary/types";

const PERIODS = new Set<DoorCalcSummaryPeriod>(["all", "0", "7", "30"]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function assertFiniteNumber(obj: Record<string, unknown>, key: string, label: string): number {
  const n = obj[key];
  if (typeof n !== "number" || !Number.isFinite(n)) {
    throw new Error(`${label}.${key}`);
  }
  return n;
}

function assertShare(v: unknown, label: string): number | null {
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error(label);
  }
  return v;
}

function assertPeriod(v: unknown): DoorCalcSummaryPeriod {
  if (typeof v !== "string" || !PERIODS.has(v as DoorCalcSummaryPeriod)) {
    throw new Error("doorCalcSummary.period");
  }
  return v as DoorCalcSummaryPeriod;
}

function assertBySourceRow(raw: unknown): DoorCalcSummaryBySourceRow {
  if (!isRecord(raw)) throw new Error("doorCalcSummary.bySources");
  const source = raw.source;
  if (typeof source !== "string") throw new Error("doorCalcSummary.bySources.source");
  return {
    source,
    appeals: assertFiniteNumber(raw, "appeals", "doorCalcSummary.bySources"),
    calculations: assertFiniteNumber(raw, "calculations", "doorCalcSummary.bySources"),
    orders: assertFiniteNumber(raw, "orders", "doorCalcSummary.bySources"),
    ordersSum: assertFiniteNumber(raw, "ordersSum", "doorCalcSummary.bySources"),
  };
}

function assertEmployeeRow(raw: unknown): DoorCalcSummaryEmployeeRow {
  if (!isRecord(raw)) throw new Error("doorCalcSummary.employee");
  const userId = raw.userId;
  const name = raw.name;
  if (typeof userId !== "string" || typeof name !== "string") {
    throw new Error("doorCalcSummary.employee");
  }
  return {
    userId,
    name,
    calculations: assertFiniteNumber(raw, "calculations", "doorCalcSummary.employee"),
    orders: assertFiniteNumber(raw, "orders", "doorCalcSummary.employee"),
    ordersSum: assertFiniteNumber(raw, "ordersSum", "doorCalcSummary.employee"),
    ordersShare: assertShare(raw.ordersShare, "doorCalcSummary.employee.ordersShare"),
  };
}

export function assertDoorCalcSummaryResponse(raw: unknown): DoorCalcSummaryResponse {
  if (!isRecord(raw)) throw new Error("doorCalcSummary");
  const period = assertPeriod(raw.period);
  if (!isRecord(raw.appeals)) throw new Error("doorCalcSummary.appeals");
  if (!isRecord(raw.calculations)) throw new Error("doorCalcSummary.calculations");
  if (!isRecord(raw.orders)) throw new Error("doorCalcSummary.orders");
  if (!isRecord(raw.documents)) throw new Error("doorCalcSummary.documents");
  if (!Array.isArray(raw.employees)) throw new Error("doorCalcSummary.employees");
  if (!Array.isArray(raw.bySources)) throw new Error("doorCalcSummary.bySources");

  const sellerRequests = raw.documents.sellerRequests;
  const crewTasks = raw.documents.crewTasks;
  if (!isRecord(sellerRequests) || !isRecord(crewTasks)) {
    throw new Error("doorCalcSummary.documents");
  }

  return {
    period,
    appeals: {
      total: assertFiniteNumber(raw.appeals, "total", "doorCalcSummary.appeals"),
      new: assertFiniteNumber(raw.appeals, "new", "doorCalcSummary.appeals"),
      appealsWithCalculation: assertFiniteNumber(
        raw.appeals,
        "appealsWithCalculation",
        "doorCalcSummary.appeals",
      ),
      appealsWithCalculationShare: assertShare(
        raw.appeals.appealsWithCalculationShare,
        "doorCalcSummary.appeals.appealsWithCalculationShare",
      ),
    },
    calculations: {
      count: assertFiniteNumber(raw.calculations, "count", "doorCalcSummary.calculations"),
      sum: assertFiniteNumber(raw.calculations, "sum", "doorCalcSummary.calculations"),
      clientThinking: assertFiniteNumber(raw.calculations, "clientThinking", "doorCalcSummary.calculations"),
      lost: assertFiniteNumber(raw.calculations, "lost", "doorCalcSummary.calculations"),
      quoteToOrderShare: assertShare(
        raw.calculations.quoteToOrderShare,
        "doorCalcSummary.calculations.quoteToOrderShare",
      ),
    },
    orders: {
      count: assertFiniteNumber(raw.orders, "count", "doorCalcSummary.orders"),
      sum: assertFiniteNumber(raw.orders, "sum", "doorCalcSummary.orders"),
      inWork: assertFiniteNumber(raw.orders, "inWork", "doorCalcSummary.orders"),
      completed: assertFiniteNumber(raw.orders, "completed", "doorCalcSummary.orders"),
      withoutCalc: assertFiniteNumber(raw.orders, "withoutCalc", "doorCalcSummary.orders"),
    },
    documents: {
      proposalsToClients: assertFiniteNumber(
        raw.documents,
        "proposalsToClients",
        "doorCalcSummary.documents",
      ),
      ...("proposalsFromCalcShare" in raw.documents
        ? {
            proposalsFromCalcShare: assertShare(
              raw.documents.proposalsFromCalcShare,
              "doorCalcSummary.documents.proposalsFromCalcShare",
            ),
          }
        : {}),
      sellerRequests: {
        count: assertFiniteNumber(sellerRequests, "count", "doorCalcSummary.sellerRequests"),
        sum: assertFiniteNumber(sellerRequests, "sum", "doorCalcSummary.sellerRequests"),
        waiting: assertFiniteNumber(sellerRequests, "waiting", "doorCalcSummary.sellerRequests"),
      },
      crewTasks: {
        count: assertFiniteNumber(crewTasks, "count", "doorCalcSummary.crewTasks"),
        sum: assertFiniteNumber(crewTasks, "sum", "doorCalcSummary.crewTasks"),
        unassigned: assertFiniteNumber(crewTasks, "unassigned", "doorCalcSummary.crewTasks"),
        inWork: assertFiniteNumber(crewTasks, "inWork", "doorCalcSummary.crewTasks"),
      },
    },
    employees: raw.employees.map(assertEmployeeRow),
    bySources: raw.bySources.map(assertBySourceRow),
  };
}