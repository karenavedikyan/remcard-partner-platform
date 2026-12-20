import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertPublicCustomerGetResponse,
  assertPublicMaterialReplyPostResponse,
  assertPublicMaterialRequestGetResponse,
  assertPublicOfferGetResponse,
} from "@/lib/repair-projects/public-guest-contract";
import { assertPublicWorkerGetResponse } from "@/lib/repair-projects/worker-contract";

const fixtures = path.join(import.meta.dirname, "fixtures");

function load(name: string): unknown {
  return JSON.parse(readFileSync(path.join(fixtures, name), "utf8"));
}

describe("public guest API contracts (soft keys)", () => {
  it("accepts integration-shaped worker GET", () => {
    expect(() => assertPublicWorkerGetResponse(load("worker-sheet.snapshot.json"))).not.toThrow();
  });

  it("allows extra top-level sheet keys on worker GET", () => {
    const body = load("worker-sheet.snapshot.json") as {
      sheet: Record<string, unknown>;
      viewer: unknown;
    };
    expect(() =>
      assertPublicWorkerGetResponse({
        viewer: body.viewer ?? null,
        sheet: { ...body.sheet, telemetryVersion: 2 },
      }),
    ).not.toThrow();
  });

  it("rejects worker GET when project.progress missing", () => {
    const body = load("worker-sheet.snapshot.json") as {
      sheet: { project: Record<string, unknown> };
    };
    const { progress: _, ...project } = body.sheet.project;
    expect(() =>
      assertPublicWorkerGetResponse({ viewer: null, sheet: { ...body.sheet, project } }),
    ).toThrow(/project\.progress|missing progress/);
  });

  it("accepts customer progress sheet fixture", () => {
    expect(() => assertPublicCustomerGetResponse(load("customer-sheet.snapshot.json"))).not.toThrow();
  });

  it("allows customer sheet with future project field", () => {
    const body = load("customer-sheet.snapshot.json") as {
      sheet: { project: Record<string, unknown> };
    };
    expect(() =>
      assertPublicCustomerGetResponse({
        sheet: {
          ...body.sheet,
          project: { ...body.sheet.project, regionLabel: "ЮФО" },
        },
      }),
    ).not.toThrow();
  });

  it("accepts public offer sheet fixture", () => {
    expect(() => assertPublicOfferGetResponse(load("offer-sheet-public.snapshot.json"))).not.toThrow();
  });

  it("accepts public material request fixture", () => {
    expect(() =>
      assertPublicMaterialRequestGetResponse(load("material-request-public.snapshot.json")),
    ).not.toThrow();
  });

  it("accepts material seller reply POST fixture", () => {
    expect(() =>
      assertPublicMaterialReplyPostResponse(load("material-reply-post.snapshot.json")),
    ).not.toThrow();
  });
});