import { describe, expect, it } from "vitest";
import { formatCatalogUpstreamErrorMessage } from "./snapshot-load";

describe("formatCatalogUpstreamErrorMessage", () => {
  it("detects missing backend URL", () => {
    expect(
      formatCatalogUpstreamErrorMessage({
        status: 503,
        message: "Test backend is not configured",
        configured: false,
      }),
    ).toContain("не настроен");
  });

  it("detects backend unavailable", () => {
    expect(
      formatCatalogUpstreamErrorMessage({
        status: 503,
        message: "fetch failed",
        configured: true,
      }),
    ).toContain("недоступен");
  });

  it("uses HTTP status for long or json bodies", () => {
    expect(
      formatCatalogUpstreamErrorMessage({
        status: 502,
        message: "upstream body",
        configured: true,
      }),
    ).toBe("upstream body (код 502)");
    expect(
      formatCatalogUpstreamErrorMessage({
        status: 404,
        message: '{"error":"x"}',
        configured: true,
      }),
    ).toBe("Ответ API с кодом 404");
  });
});