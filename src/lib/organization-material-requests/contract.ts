import type {
  OrganizationMaterialRequestDetailResponse,
  OrganizationMaterialRequestListItem,
  OrganizationMaterialRequestsListResponse,
  OrganizationMaterialRequestsNewCountResponse,
  OrganizationMaterialRequestReplyResponse,
  OrganizationMaterialRequestSellerStatus,
} from "@/lib/organization-material-requests/types";

const SELLER_STATUSES = new Set<OrganizationMaterialRequestSellerStatus>([
  "new",
  "replied",
  "chosen",
  "done",
  "declined",
]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function assertString(obj: Record<string, unknown>, key: string, label: string): void {
  if (typeof obj[key] !== "string" || !String(obj[key]).trim()) {
    throw new Error(`${label}.${key}`);
  }
}

function assertNumber(obj: Record<string, unknown>, key: string, label: string): void {
  if (typeof obj[key] !== "number" || !Number.isFinite(obj[key] as number)) {
    throw new Error(`${label}.${key}`);
  }
}

function assertSellerStatus(v: unknown): OrganizationMaterialRequestSellerStatus {
  if (typeof v !== "string" || !SELLER_STATUSES.has(v as OrganizationMaterialRequestSellerStatus)) {
    throw new Error("sellerStatus");
  }
  return v as OrganizationMaterialRequestSellerStatus;
}

function assertListItem(raw: unknown): OrganizationMaterialRequestListItem {
  if (!isRecord(raw)) throw new Error("materialRequests.item");
  assertString(raw, "id", "materialRequests.item");
  assertString(raw, "number", "materialRequests.item");
  assertString(raw, "sentAt", "materialRequests.item");
  const sellerStatus = assertSellerStatus(raw.sellerStatus);
  if (raw.fulfillment !== "delivery" && raw.fulfillment !== "pickup") {
    throw new Error("materialRequests.item.fulfillment");
  }
  assertNumber(raw, "positionCount", "materialRequests.item");
  assertString(raw, "projectName", "materialRequests.item");
  assertString(raw, "stageL1Id", "materialRequests.item");
  assertString(raw, "specialistName", "materialRequests.item");
  const specialistPhone =
    raw.specialistPhone === null || raw.specialistPhone === undefined
      ? null
      : typeof raw.specialistPhone === "string"
        ? raw.specialistPhone
        : (() => {
            throw new Error("materialRequests.item.specialistPhone");
          })();
  const replyTotal =
    raw.replyTotal === null || raw.replyTotal === undefined
      ? null
      : typeof raw.replyTotal === "number" && Number.isFinite(raw.replyTotal)
        ? raw.replyTotal
        : (() => {
            throw new Error("materialRequests.item.replyTotal");
          })();
  return {
    id: raw.id as string,
    number: raw.number as string,
    sentAt: raw.sentAt as string,
    sellerStatus,
    fulfillment: raw.fulfillment,
    positionCount: raw.positionCount as number,
    projectName: raw.projectName as string,
    stageL1Id: raw.stageL1Id as string,
    specialistName: raw.specialistName as string,
    specialistPhone,
    replyTotal,
  };
}

export function assertOrganizationMaterialRequestsListResponse(
  body: unknown,
): asserts body is OrganizationMaterialRequestsListResponse {
  if (!isRecord(body) || !Array.isArray(body.items)) throw new Error("materialRequests list");
  body.items.forEach(assertListItem);
  assertNumber(body, "newCount", "materialRequests list");
}

export function assertOrganizationMaterialRequestsNewCountResponse(
  body: unknown,
): asserts body is OrganizationMaterialRequestsNewCountResponse {
  if (!isRecord(body)) throw new Error("materialRequests newCount");
  assertNumber(body, "newCount", "materialRequests newCount");
}

export function assertOrganizationMaterialRequestDetailResponse(
  body: unknown,
): asserts body is OrganizationMaterialRequestDetailResponse {
  if (!isRecord(body) || !isRecord(body.item)) throw new Error("materialRequests detail");
  const item = body.item;
  assertString(item, "id", "materialRequests.detail");
  assertString(item, "number", "materialRequests.detail");
  assertSellerStatus(item.status);
  if (typeof item.canReply !== "boolean") throw new Error("materialRequests.detail.canReply");
  if (!isRecord(item.sheet)) throw new Error("materialRequests.detail.sheet");
  if (!isRecord(item.specialist)) throw new Error("materialRequests.detail.specialist");
  assertString(item.specialist, "name", "materialRequests.detail.specialist");
  if (typeof item.chosenForUs !== "boolean") throw new Error("materialRequests.detail.chosenForUs");
  if (item.reply !== null && !isRecord(item.reply)) throw new Error("materialRequests.detail.reply");
}

export function assertOrganizationMaterialRequestReplyResponse(
  body: unknown,
): asserts body is OrganizationMaterialRequestReplyResponse {
  if (!isRecord(body) || !isRecord(body.reply)) throw new Error("materialRequests reply");
  assertString(body.reply, "id", "materialRequests.reply");
}