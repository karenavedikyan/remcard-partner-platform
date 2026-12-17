import type {
  RepairProjectBulkResponse,
  RepairProjectEventDto,
  RepairProjectLifecycleFields,
  RepairProjectRightsPatchResponse,
} from "@/lib/repair-projects/lifecycle-types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export function assertRepairProjectLifecycleFields(
  row: unknown,
  ctx: string,
): asserts row is RepairProjectLifecycleFields {
  if (!isRecord(row)) throw new Error(`${ctx}: not object`);
  for (const key of ["archivedAt", "deletedAt", "purgeAt"] as const) {
    const val = row[key];
    if (val !== null && val !== undefined && typeof val !== "string") {
      throw new Error(`${ctx}.${key}`);
    }
  }
  if (typeof row.downloadForWorkers !== "boolean") {
    throw new Error(`${ctx}.downloadForWorkers`);
  }
}

export function assertRepairProjectBulkResponse(
  body: unknown,
): asserts body is RepairProjectBulkResponse {
  if (!isRecord(body)) throw new Error("bulk: not object");
  if (!Array.isArray(body.done)) throw new Error("bulk: done");
  if (!Array.isArray(body.skipped)) throw new Error("bulk: skipped");
  for (const item of body.skipped) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.reason !== "string") {
      throw new Error("bulk: skipped item");
    }
  }
}

export function assertRepairProjectRightsPatchResponse(
  body: unknown,
): asserts body is RepairProjectRightsPatchResponse {
  if (!isRecord(body) || body.ok !== true) throw new Error("rights: ok");
  for (const key of [
    "downloadForWorkers",
    "leadSeesTeamWork",
    "leadEditsTeamWork",
  ] as const) {
    if (typeof body[key] !== "boolean") throw new Error(`rights: ${key}`);
  }
}

export function assertRepairProjectEventsResponse(
  body: unknown,
): asserts body is RepairProjectEventDto[] {
  if (!Array.isArray(body)) throw new Error("events: not array");
  for (const e of body) {
    if (!isRecord(e) || typeof e.id !== "string" || typeof e.at !== "string") {
      throw new Error("events: row");
    }
    if (typeof e.actorName !== "string" || typeof e.kind !== "string") {
      throw new Error("events: row fields");
    }
    if (e.meta !== null && e.meta !== undefined && !isRecord(e.meta)) {
      throw new Error("events: meta");
    }
  }
}