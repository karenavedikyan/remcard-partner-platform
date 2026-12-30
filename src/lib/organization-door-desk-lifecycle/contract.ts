import type {
  DoorDeskBulkResponse,
  DoorDeskLifecycleFields,
} from "@/lib/organization-door-desk-lifecycle/types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function readNullableString(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v !== "string") throw new Error("lifecycle.string");
  return v;
}

function readNullableDays(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("lifecycle.daysLeft");
  return v;
}

export function readDoorDeskLifecycleFields(raw: Record<string, unknown>): DoorDeskLifecycleFields {
  return {
    archivedAt: readNullableString(raw.archivedAt),
    deletedAt: readNullableString(raw.deletedAt),
    purgeAt: readNullableString(raw.purgeAt),
    daysLeft: readNullableDays(raw.daysLeft),
  };
}

export function assertDoorDeskBulkResponse(body: unknown): asserts body is DoorDeskBulkResponse {
  if (!isRecord(body)) throw new Error("doorDesk.bulk: not object");
  if (!Array.isArray(body.done)) throw new Error("doorDesk.bulk: done");
  if (!Array.isArray(body.skipped)) throw new Error("doorDesk.bulk: skipped");
  for (const item of body.skipped) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.reason !== "string") {
      throw new Error("doorDesk.bulk: skipped item");
    }
  }
}