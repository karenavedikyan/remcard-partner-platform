// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { mapRepairProjectDetailResponse } from "@/lib/repair-projects/detail-mapper";

const activeFixture = JSON.parse(
  readFileSync(
    path.join(process.cwd(), "scripts/fixtures/repair-project-detail-active.json"),
    "utf8",
  ),
) as Record<string, unknown>;

describe("mapRepairProjectDetailResponse", () => {
  it("maps live active detail fixture without lifecycle fields", () => {
    const mapped = mapRepairProjectDetailResponse(activeFixture);
    expect(mapped.r.id).toBe("cmxdibkpf0001215rfxcu1sfv");
    expect(mapped.r.archivedAt).toBeUndefined();
    expect(mapped.r.deletedAt).toBeUndefined();
  });

  it("preserves archivedAt and deletedAt from backend", () => {
    const mapped = mapRepairProjectDetailResponse({
      ...activeFixture,
      r: {
        ...(activeFixture.r as Record<string, unknown>),
        archivedAt: "2026-12-05T12:00:00.000Z",
        deletedAt: null,
      },
    });
    expect(mapped.r.archivedAt).toBe("2026-12-05T12:00:00.000Z");
    expect(mapped.r.deletedAt).toBeNull();
  });
});