import type { PublicWorkerSheet } from "@/lib/repair-projects/worker-types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function assertExactKeys(obj: Record<string, unknown>, allowed: readonly string[], label: string) {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) throw new Error(`${label}: unknown key ${key}`);
  }
}

/** Свёрка GET `{ sheet }` с `buildWorkerPublicSheet` (navigator M6). */
export function assertPublicWorkerSheet(body: unknown): asserts body is PublicWorkerSheet {
  if (!isRecord(body)) throw new Error("worker sheet: not object");
  assertExactKeys(
    body,
    [
      "worker",
      "lead",
      "project",
      "stage",
      "tasks",
      "photos",
      "comment",
      "sent",
      "progress",
    ],
    "worker sheet",
  );
  if (!isRecord(body.worker) || typeof body.worker.name !== "string") {
    throw new Error("worker sheet: worker");
  }
  assertExactKeys(body.worker, ["name", "roleLabel", "title"], "worker sheet.worker");
  if (typeof body.worker.title !== "string") throw new Error("worker sheet: worker.title");
  if (body.worker.roleLabel !== null && typeof body.worker.roleLabel !== "string") {
    throw new Error("worker sheet: worker.roleLabel");
  }
  if (!isRecord(body.lead) || typeof body.lead.name !== "string") throw new Error("worker sheet: lead");
  assertExactKeys(body.lead, ["name"], "worker sheet.lead");
  if (!isRecord(body.project)) throw new Error("worker sheet: project");
  assertExactKeys(body.project, ["title", "name", "area"], "worker sheet.project");
  if (typeof body.project.title !== "string" || typeof body.project.name !== "string") {
    throw new Error("worker sheet: project fields");
  }
  if (typeof body.project.area !== "number") throw new Error("worker sheet: project.area");
  if (body.stage !== null) {
    if (!isRecord(body.stage) || typeof body.stage.id !== "string") throw new Error("worker sheet: stage");
    assertExactKeys(body.stage, ["id", "name", "deadline"], "worker sheet.stage");
    if (body.stage.name !== null && typeof body.stage.name !== "string") {
      throw new Error("worker sheet: stage.name");
    }
    if (body.stage.deadline !== null && typeof body.stage.deadline !== "string") {
      throw new Error("worker sheet: stage.deadline");
    }
  }
  if (!Array.isArray(body.tasks)) throw new Error("worker sheet: tasks");
  for (const t of body.tasks) {
    if (!isRecord(t) || typeof t.id !== "string" || typeof t.title !== "string") {
      throw new Error("worker sheet: task row");
    }
    if (t.dueDate !== null && typeof t.dueDate !== "string") throw new Error("worker sheet: task.dueDate");
    if (typeof t.done !== "boolean" || typeof t.skipped !== "boolean") {
      throw new Error("worker sheet: task flags");
    }
    assertExactKeys(t, ["id", "title", "dueDate", "done", "skipped"], "worker sheet.task");
  }
  if (!isRecord(body.photos) || typeof body.photos.count !== "number") {
    throw new Error("worker sheet: photos.count");
  }
  assertExactKeys(body.photos, ["count"], "worker sheet.photos");
  if (body.comment !== null && typeof body.comment !== "string") throw new Error("worker sheet: comment");
  if (typeof body.sent !== "boolean") throw new Error("worker sheet: sent");
  if (!isRecord(body.progress)) throw new Error("worker sheet: progress");
  assertExactKeys(body.progress, ["total", "done", "open"], "worker sheet.progress");
  for (const k of ["total", "done", "open"] as const) {
    if (typeof body.progress[k] !== "number") throw new Error(`worker sheet: progress.${k}`);
  }
}

export function assertPublicWorkerGetResponse(
  body: unknown,
): asserts body is { sheet: PublicWorkerSheet } {
  if (!isRecord(body) || !("sheet" in body)) throw new Error("worker GET: missing sheet");
  assertPublicWorkerSheet(body.sheet);
}

export function assertWorkerLinkResponse(body: unknown): asserts body is {
  publicToken: string | null;
  publicUrl: string | null;
  tokenRevokedAt: string | null;
  workerLinkSentAt: string | null;
} {
  if (!isRecord(body)) throw new Error("workerLink: not object");
  assertExactKeys(
    body,
    ["publicToken", "publicUrl", "tokenRevokedAt", "workerLinkSentAt"],
    "workerLink",
  );
  if (body.publicToken !== null && typeof body.publicToken !== "string") {
    throw new Error("workerLink: publicToken");
  }
  if (body.publicUrl !== null && typeof body.publicUrl !== "string") throw new Error("workerLink: publicUrl");
  if (body.tokenRevokedAt !== null && typeof body.tokenRevokedAt !== "string") {
    throw new Error("workerLink: tokenRevokedAt");
  }
  if (body.workerLinkSentAt !== null && typeof body.workerLinkSentAt !== "string") {
    throw new Error("workerLink: workerLinkSentAt");
  }
}