import type {
  SiteClientLeadAssignmentRow,
  SiteClientLeadAssignmentStatus,
  SiteClientLeadRepliesResponse,
  SiteClientLeadsListResponse,
} from "@/lib/site-client-leads/types";

function assertString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`INVALID_SITE_CLIENT_LEAD:${field}`);
  }
  return value;
}

function assertNullableString(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== "string") throw new Error("INVALID_SITE_CLIENT_LEAD:nullable_string");
  return value;
}

function parseClientUser(raw: unknown): { displayName: string } | null {
  if (raw == null) return null;
  if (typeof raw !== "object") throw new Error("INVALID_SITE_CLIENT_LEAD:clientUser");
  const displayName = (raw as { displayName?: unknown }).displayName;
  if (displayName == null) return null;
  if (typeof displayName !== "string") {
    throw new Error("INVALID_SITE_CLIENT_LEAD:clientUser.displayName");
  }
  const trimmed = displayName.trim();
  if (!trimmed) return null;
  return { displayName: trimmed };
}

function parseLead(raw: unknown): SiteClientLeadAssignmentRow["lead"] {
  if (!raw || typeof raw !== "object") throw new Error("INVALID_SITE_CLIENT_LEAD:lead");
  const o = raw as Record<string, unknown>;
  return {
    id: assertString(o.id, "lead.id"),
    createdAt: assertString(o.createdAt, "lead.createdAt"),
    category: assertNullableString(o.category),
    stage: assertNullableString(o.stage),
    comment: assertNullableString(o.comment),
    addressCity: assertNullableString(o.addressCity),
    contactVia: assertNullableString(o.contactVia),
    clientUserId: assertNullableString(o.clientUserId),
    clientUser: parseClientUser(o.clientUser),
  };
}

function parseAssignment(raw: unknown): SiteClientLeadAssignmentRow {
  if (!raw || typeof raw !== "object") throw new Error("INVALID_SITE_CLIENT_LEAD:assignment");
  const o = raw as Record<string, unknown>;
  const status = o.status;
  const ALLOWED_STATUSES = new Set([
    "NEW",
    "SENT",
    "ACCEPTED",
    "IN_PROGRESS",
    "SOLD",
    "REFUSED",
    "THINKING",
  ]);
  if (typeof status !== "string" || !ALLOWED_STATUSES.has(status)) {
    throw new Error("INVALID_SITE_CLIENT_LEAD:assignment.status");
  }
  return {
    id: assertString(o.id, "assignment.id"),
    status: status as SiteClientLeadAssignmentStatus,
    refuseReason: assertNullableString(o.refuseReason),
    createdAt: assertString(o.createdAt, "assignment.createdAt"),
    lead: parseLead(o.lead),
  };
}

export function assertSiteClientLeadsListResponse(raw: unknown): SiteClientLeadsListResponse {
  if (!raw || typeof raw !== "object") throw new Error("INVALID_SITE_CLIENT_LEAD:list");
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.assignments)) throw new Error("INVALID_SITE_CLIENT_LEAD:assignments");
  const total = o.total;
  if (typeof total !== "number" || !Number.isFinite(total)) {
    throw new Error("INVALID_SITE_CLIENT_LEAD:total");
  }
  return {
    assignments: o.assignments.map(parseAssignment),
    total,
  };
}

export function assertSiteClientLeadRepliesResponse(raw: unknown): SiteClientLeadRepliesResponse {
  if (!raw || typeof raw !== "object") throw new Error("INVALID_SITE_CLIENT_LEAD:replies");
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.replies)) throw new Error("INVALID_SITE_CLIENT_LEAD:replies_array");
  const replies = o.replies.map((row) => {
    if (!row || typeof row !== "object") throw new Error("INVALID_SITE_CLIENT_LEAD:reply");
    const r = row as Record<string, unknown>;
    return {
      id: assertString(r.id, "reply.id"),
      createdAt: assertString(r.createdAt, "reply.createdAt"),
      text: assertString(r.text, "reply.text"),
      isMine: r.isMine === true,
    };
  });
  return { replies };
}