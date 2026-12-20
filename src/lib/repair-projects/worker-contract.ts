import type { PublicWorkerSheet, PublicWorkerViewer } from "@/lib/repair-projects/worker-types";
import {
  assertBooleanField,
  assertNumberField,
  assertRequiredKeys,
  assertStringField,
  isRecord,
} from "@/lib/repair-projects/public-contract-utils";

/** Свёрка GET `{ sheet }` с публичным листом мастера (navigator / integration). */
export function assertPublicWorkerSheet(body: unknown): asserts body is PublicWorkerSheet {
  if (!isRecord(body)) throw new Error("worker sheet: not object");
  assertRequiredKeys(
    body,
    [
      "state",
      "worker",
      "lead",
      "opened",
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

  if (body.state !== "wait" && body.state !== "work") {
    throw new Error("worker sheet: state");
  }

  if (!isRecord(body.opened)) throw new Error("worker sheet: opened");
  if (!("customer" in body.opened) || !("amount" in body.opened)) {
    throw new Error("worker sheet: opened keys");
  }
  if (body.opened.customer !== null) {
    if (!isRecord(body.opened.customer)) throw new Error("worker sheet: opened.customer");
    assertRequiredKeys(body.opened.customer, ["title", "phone"], "worker sheet.opened.customer");
    assertStringField(body.opened.customer, "title", "worker sheet.opened.customer");
    if (body.opened.customer.phone !== null && typeof body.opened.customer.phone !== "string") {
      throw new Error("worker sheet: opened.customer.phone");
    }
  }
  if (body.opened.amount !== null) {
    if (!isRecord(body.opened.amount)) throw new Error("worker sheet: opened.amount");
    assertRequiredKeys(body.opened.amount, ["assigned", "by"], "worker sheet.opened.amount");
    assertNumberField(body.opened.amount, "assigned", "worker sheet.opened.amount");
    assertStringField(body.opened.amount, "by", "worker sheet.opened.amount");
  }

  if (!isRecord(body.worker)) throw new Error("worker sheet: worker");
  assertRequiredKeys(body.worker, ["name", "roleLabel", "title"], "worker sheet.worker");
  assertStringField(body.worker, "name", "worker sheet.worker");
  assertStringField(body.worker, "title", "worker sheet.worker");
  if (body.worker.roleLabel !== null && typeof body.worker.roleLabel !== "string") {
    throw new Error("worker sheet: worker.roleLabel");
  }

  if (!isRecord(body.lead)) throw new Error("worker sheet: lead");
  assertRequiredKeys(body.lead, ["name"], "worker sheet.lead");
  assertStringField(body.lead, "name", "worker sheet.lead");

  if (body.project !== null) {
    if (!isRecord(body.project)) throw new Error("worker sheet: project");
    assertRequiredKeys(
      body.project,
      ["title", "name", "area", "progress", "address"],
      "worker sheet.project",
    );
    assertStringField(body.project, "title", "worker sheet.project");
    assertStringField(body.project, "name", "worker sheet.project");
    assertNumberField(body.project, "area", "worker sheet.project");
    assertNumberField(body.project, "progress", "worker sheet.project");
    if (body.project.address !== null && typeof body.project.address !== "string") {
      throw new Error("worker sheet: project.address");
    }
  }

  if (body.stage !== null) {
    if (!isRecord(body.stage)) throw new Error("worker sheet: stage");
    assertRequiredKeys(body.stage, ["id", "name", "deadline"], "worker sheet.stage");
    assertStringField(body.stage, "id", "worker sheet.stage");
    if (body.stage.name !== null && typeof body.stage.name !== "string") {
      throw new Error("worker sheet: stage.name");
    }
    if (body.stage.deadline !== null && typeof body.stage.deadline !== "string") {
      throw new Error("worker sheet: stage.deadline");
    }
  }

  if (!Array.isArray(body.tasks)) throw new Error("worker sheet: tasks");
  for (const t of body.tasks) {
    if (!isRecord(t)) throw new Error("worker sheet: task row");
    assertRequiredKeys(t, ["id", "title", "dueDate", "done", "skipped"], "worker sheet.task");
    assertStringField(t, "id", "worker sheet.task");
    assertStringField(t, "title", "worker sheet.task");
    if (t.dueDate !== null && typeof t.dueDate !== "string") throw new Error("worker sheet: task.dueDate");
    assertBooleanField(t, "done", "worker sheet.task");
    assertBooleanField(t, "skipped", "worker sheet.task");
  }

  if (!isRecord(body.photos)) throw new Error("worker sheet: photos");
  assertRequiredKeys(body.photos, ["count"], "worker sheet.photos");
  assertNumberField(body.photos, "count", "worker sheet.photos");
  if (Array.isArray(body.photos)) throw new Error("worker sheet: photos must be object");

  if (body.comment !== null && typeof body.comment !== "string") throw new Error("worker sheet: comment");
  assertBooleanField(body, "sent", "worker sheet");

  if (!isRecord(body.progress)) throw new Error("worker sheet: progress");
  assertRequiredKeys(body.progress, ["total", "done", "open", "percent"], "worker sheet.progress");
  assertNumberField(body.progress, "total", "worker sheet.progress");
  assertNumberField(body.progress, "done", "worker sheet.progress");
  assertNumberField(body.progress, "open", "worker sheet.progress");
  assertNumberField(body.progress, "percent", "worker sheet.progress");
}

export function assertPublicWorkerViewer(value: unknown): asserts value is PublicWorkerViewer | null {
  if (value === null) return;
  if (!isRecord(value)) throw new Error("worker viewer: not object");
  assertRequiredKeys(value, ["displayName", "canClaim", "claimed"], "worker viewer");
  assertStringField(value, "displayName", "worker viewer");
  assertBooleanField(value, "canClaim", "worker viewer");
  assertBooleanField(value, "claimed", "worker viewer");
}

export function assertPublicWorkerGetResponse(
  body: unknown,
): asserts body is { sheet: PublicWorkerSheet; viewer: PublicWorkerViewer | null } {
  if (!isRecord(body) || !("sheet" in body)) throw new Error("worker GET: missing sheet");
  if (!("viewer" in body)) throw new Error("worker GET: missing viewer");
  assertPublicWorkerSheet(body.sheet);
  assertPublicWorkerViewer(body.viewer);
}

export function assertWorkerLinkResponse(body: unknown): asserts body is {
  publicToken: string | null;
  publicUrl: string | null;
  tokenRevokedAt: string | null;
  workerLinkSentAt: string | null;
} {
  if (!isRecord(body)) throw new Error("workerLink: not object");
  assertRequiredKeys(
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