import type {
  RepairProjectDetailResponse,
  RepairProjectRoute,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function optionalLifecycleTimestamp(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string") return value;
  throw new Error("detail.r lifecycle timestamp must be ISO string or null");
}

function assertTeamMemberPersonKeys(members: unknown, ctx: string): void {
  if (!Array.isArray(members)) return;
  for (let i = 0; i < members.length; i++) {
    const m = members[i];
    if (!isRecord(m)) throw new Error(`${ctx}[${i}]`);
    if (typeof m.personKey !== "string") {
      throw new Error(`${ctx}[${i}].personKey`);
    }
  }
}

/** GET /api/pro/repair-projects/:id — сохраняет archivedAt / deletedAt с бэкенда. */
export function mapRepairProjectDetailResponse(body: unknown): RepairProjectDetailResponse {
  if (!isRecord(body) || !isRecord(body.r) || !isRecord(body.viewer)) {
    throw new Error("detail: invalid envelope");
  }
  const r = body.r as RepairProjectRoute;
  const team = r.team;
  if (team?.members?.length) {
    assertTeamMemberPersonKeys(team.members, "detail.r.team.members");
  }
  return {
    viewer: body.viewer as RepairProjectViewer,
    r: {
      ...r,
      archivedAt: optionalLifecycleTimestamp(r.archivedAt),
      deletedAt: optionalLifecycleTimestamp(r.deletedAt),
    },
  };
}