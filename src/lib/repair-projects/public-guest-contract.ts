import type { PublicRepairProjectResponse } from "@/lib/repair-projects/customer-types";
import type { PublicRepairOfferResponse } from "@/lib/repair-projects/offer-public-types";
import type {
  PostPublicMaterialReplyResponse,
  PublicMaterialRequestResponse,
} from "@/lib/repair-projects/purchase-types";
import {
  assertBooleanField,
  assertNumberField,
  assertRequiredKeys,
  assertStringField,
  isRecord,
} from "@/lib/repair-projects/public-contract-utils";

function assertPublicCustomerSheet(sheet: unknown): void {
  if (!isRecord(sheet)) throw new Error("customer sheet: not object");
  assertRequiredKeys(sheet, ["project", "stages", "totals"], "customer sheet");
  if (!isRecord(sheet.project)) throw new Error("customer sheet: project");
  assertRequiredKeys(sheet.project, ["name", "city", "state", "progress"], "customer sheet.project");
  assertStringField(sheet.project, "name", "customer sheet.project");
  assertStringField(sheet.project, "city", "customer sheet.project");
  assertStringField(sheet.project, "state", "customer sheet.project");
  assertNumberField(sheet.project, "progress", "customer sheet.project");
  if ("leadName" in sheet.project && sheet.project.leadName !== null) {
    if (typeof sheet.project.leadName !== "string") throw new Error("customer sheet.project.leadName");
  }
  if ("localityName" in sheet.project && sheet.project.localityName !== null) {
    if (typeof sheet.project.localityName !== "string") {
      throw new Error("customer sheet.project.localityName");
    }
  }
  if ("lead" in sheet && sheet.lead !== null && sheet.lead !== undefined) {
    if (!isRecord(sheet.lead) || typeof sheet.lead.name !== "string") {
      throw new Error("customer sheet: lead");
    }
  }
  if (!Array.isArray(sheet.stages)) throw new Error("customer sheet: stages");
  for (const st of sheet.stages) {
    if (!isRecord(st)) throw new Error("customer sheet: stage");
    assertRequiredKeys(st, ["id", "name", "status", "reviewTarget", "plan"], "customer sheet.stage");
    assertStringField(st, "id", "customer sheet.stage");
    assertStringField(st, "name", "customer sheet.stage");
    assertStringField(st, "status", "customer sheet.stage");
  }
  if (!isRecord(sheet.totals)) throw new Error("customer sheet: totals");
  assertRequiredKeys(
    sheet.totals,
    ["planBase", "extrasAccepted", "grandTotal"],
    "customer sheet.totals",
  );
  assertNumberField(sheet.totals, "planBase", "customer sheet.totals");
  assertNumberField(sheet.totals, "extrasAccepted", "customer sheet.totals");
  assertNumberField(sheet.totals, "grandTotal", "customer sheet.totals");
}

export function assertPublicCustomerGetResponse(
  body: unknown,
): asserts body is PublicRepairProjectResponse {
  if (!isRecord(body) || !("sheet" in body)) throw new Error("customer GET: missing sheet");
  assertPublicCustomerSheet(body.sheet);
}

function assertPublicOfferSheet(sheet: unknown): void {
  if (!isRecord(sheet)) throw new Error("offer sheet: not object");
  const core = [
    "number",
    "version",
    "documentDate",
    "validDays",
    "status",
    "responsible",
    "estimate",
    "plan",
    "estimateTotal",
    "offerRepair",
    "projectTitle",
    "objectSummary",
    "segmentLabel",
    "durationLabel",
    "stageCount",
    "executorSubtitle",
    "partnerProfileHref",
  ] as const;
  assertRequiredKeys(sheet, core, "offer sheet");
  assertStringField(sheet, "number", "offer sheet");
  assertStringField(sheet, "status", "offer sheet");
  assertStringField(sheet, "projectTitle", "offer sheet");
  assertStringField(sheet, "executorSubtitle", "offer sheet");
  assertNumberField(sheet, "version", "offer sheet");
  assertNumberField(sheet, "estimateTotal", "offer sheet");
  assertNumberField(sheet, "stageCount", "offer sheet");
  if (!isRecord(sheet.estimate)) throw new Error("offer sheet: estimate");
  assertNumberField(sheet.estimate, "total", "offer sheet.estimate");
}

export function assertPublicOfferGetResponse(
  body: unknown,
): asserts body is PublicRepairOfferResponse {
  if (!isRecord(body) || !("sheet" in body)) throw new Error("offer GET: missing sheet");
  assertPublicOfferSheet(body.sheet);
}

function assertMaterialRequestSender(sender: unknown): void {
  if (!isRecord(sender)) throw new Error("material sheet.sender: not object");
  assertRequiredKeys(sender, ["name", "logoUrl"], "material sheet.sender");
  assertStringField(sender, "name", "material sheet.sender");
  if (!("logoUrl" in sender) || (sender.logoUrl !== null && typeof sender.logoUrl !== "string")) {
    throw new Error("material sheet.sender.logoUrl");
  }
}

function assertMaterialPublicSheet(sheet: unknown): void {
  if (!isRecord(sheet)) throw new Error("material sheet: not object");
  assertRequiredKeys(
    sheet,
    [
      "number",
      "date",
      "sender",
      "projectName",
      "stageName",
      "workSummary",
      "fulfillment",
      "positions",
      "disclaimer",
      "specialistName",
    ],
    "material sheet",
  );
  assertMaterialRequestSender(sheet.sender);
  assertStringField(sheet, "number", "material sheet");
  assertStringField(sheet, "projectName", "material sheet");
  assertStringField(sheet, "fulfillment", "material sheet");
  assertStringField(sheet, "disclaimer", "material sheet");
  if (!Array.isArray(sheet.positions)) throw new Error("material sheet: positions");
  for (const row of sheet.positions) {
    if (!isRecord(row)) throw new Error("material sheet: position");
    assertRequiredKeys(row, ["key", "title"], "material sheet.position");
    assertStringField(row, "key", "material sheet.position");
    assertStringField(row, "title", "material sheet.position");
  }
}

export function assertPublicMaterialRequestGetResponse(
  body: unknown,
): asserts body is PublicMaterialRequestResponse {
  if (!isRecord(body) || !("sheet" in body)) throw new Error("material GET: missing sheet");
  assertMaterialPublicSheet(body.sheet);
}

export function assertPublicMaterialReplyPostResponse(
  body: unknown,
): asserts body is PostPublicMaterialReplyResponse {
  if (!isRecord(body) || !("reply" in body)) throw new Error("material reply POST: missing reply");
  const reply = body.reply;
  if (!isRecord(reply)) throw new Error("material reply: not object");
  assertRequiredKeys(reply, ["id", "sellerName", "declined", "createdAt", "totals"], "material reply");
  assertStringField(reply, "id", "material reply");
  assertStringField(reply, "sellerName", "material reply");
  assertBooleanField(reply, "declined", "material reply");
  assertStringField(reply, "createdAt", "material reply");
  if (!isRecord(reply.totals)) throw new Error("material reply: totals");
  assertNumberField(reply.totals, "total", "material reply.totals");
}