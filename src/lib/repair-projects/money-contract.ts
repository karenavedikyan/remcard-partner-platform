import type { RepairProjectFilesResponse } from "@/lib/repair-projects/files-types";
import type { RepairProjectMoneyResponse } from "@/lib/repair-projects/money-types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Свёрка полей ответа с serializeMoneyTab (navigator). */
export function assertMoneyTabContract(body: unknown): asserts body is RepairProjectMoneyResponse {
  if (!isRecord(body)) throw new Error("money: not an object");
  if (typeof body.disclaimer !== "string") throw new Error("money: disclaimer");
  if (!isRecord(body.summary)) throw new Error("money: summary");
  const s = body.summary;
  for (const key of [
    "plan",
    "planLabel",
    "received",
    "receivedRemaining",
    "spent",
    "fundAssigned",
    "fundPaid",
    "fundRemaining",
    "myAssigned",
    "myPaid",
    "myRemainder",
  ] as const) {
    if (!(key in s)) throw new Error(`money: summary.${key}`);
  }
  if (typeof s.planLabel !== "string") throw new Error("money: summary.planLabel");
  if (typeof s.spent !== "number") throw new Error("money: summary.spent");
  if (!Array.isArray(body.expenses)) throw new Error("money: expenses");
  for (const e of body.expenses) {
    if (!isRecord(e) || typeof e.id !== "string" || typeof e.stageId !== "string") {
      throw new Error("money: expense row");
    }
  }
  if (body.customerPayments !== undefined) {
    if (!Array.isArray(body.customerPayments)) throw new Error("money: customerPayments");
    for (const p of body.customerPayments) {
      if (!isRecord(p) || typeof p.id !== "string" || typeof p.sum !== "number") {
        throw new Error("money: payment row");
      }
    }
  }
  if (body.fund !== undefined) {
    if (!isRecord(body.fund) || !Array.isArray(body.fund.rows)) throw new Error("money: fund");
  }
  if (body.myPay !== undefined) {
    if (!isRecord(body.myPay) || !Array.isArray(body.myPay.rows)) throw new Error("money: myPay");
  }
}

export function assertFilesContract(body: unknown): asserts body is RepairProjectFilesResponse {
  if (!isRecord(body)) throw new Error("files: not an object");
  if (!Array.isArray(body.documents)) throw new Error("files: documents");
  if (!Array.isArray(body.stagePhotos)) throw new Error("files: stagePhotos");
  for (const d of body.documents) {
    if (!isRecord(d) || typeof d.id !== "string" || typeof d.showToCustomer !== "boolean") {
      throw new Error("files: document");
    }
  }
  for (const p of body.stagePhotos) {
    if (!isRecord(p) || typeof p.id !== "string" || typeof p.stageId !== "string") {
      throw new Error("files: stagePhoto");
    }
  }
}