/** @vitest-environment node */
import { describe, expect, it } from "vitest";
import {
  parseContentDispositionFilename,
  proxyPathForwardsContentDisposition,
  validateProxyContentDisposition,
} from "@/lib/proxy-content-disposition";

describe("proxyPathForwardsContentDisposition", () => {
  it("includes repair project export and related file routes", () => {
    expect(
      proxyPathForwardsContentDisposition(
        "/api/pro/repair-projects/pr-1/export",
        "POST",
      ),
    ).toBe(true);
    expect(
      proxyPathForwardsContentDisposition(
        "/api/pro/repair-projects/pr-1/stages/s1/material-request/pdf",
        "GET",
      ),
    ).toBe(true);
    expect(proxyPathForwardsContentDisposition("/api/pro/repair-projects/rates/export", "GET")).toBe(
      true,
    );
    expect(proxyPathForwardsContentDisposition("/api/certificate/RC-1/pdf", "GET")).toBe(false);
    expect(proxyPathForwardsContentDisposition("/api/pro/wallet/settlements/export", "POST")).toBe(
      false,
    );
    expect(
      proxyPathForwardsContentDisposition("/api/pro/wallet/settlements/act/export", "GET"),
    ).toBe(true);
    expect(proxyPathForwardsContentDisposition("/api/auth/me", "GET")).toBe(false);
  });
});

describe("validateProxyContentDisposition", () => {
  it("accepts attachment with filename and UTF-8 star", () => {
    const header =
      'attachment; filename="report.pdf"; filename*=UTF-8\'\'%D0%BE%D1%82%D1%87%D1%91%D1%82.pdf';
    expect(validateProxyContentDisposition(header)).toBe(header);
  });

  it("rejects inline, newlines, and missing filename", () => {
    expect(validateProxyContentDisposition('inline; filename="a.pdf"')).toBeNull();
    expect(validateProxyContentDisposition("attachment; filename=\"a.pdf\"\n")).toBeNull();
    expect(validateProxyContentDisposition("attachment")).toBeNull();
  });
});

describe("parseContentDispositionFilename", () => {
  it("prefers filename*=UTF-8'' over filename with Cyrillic", () => {
    const header =
      'attachment; filename="fallback.pdf"; filename*=UTF-8\'\'%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82%20%E2%80%94%20%D0%BE%D1%82%D1%87%D1%91%D1%82%20%D0%B4%D0%BB%D1%8F%20%D0%B7%D0%B0%D0%BA%D0%B0%D0%B7%D1%87%D0%B8%D0%BA%D0%B0.pdf';
    expect(parseContentDispositionFilename(header)).toBe(
      "Проект — отчёт для заказчика.pdf",
    );
  });

  it("falls back to filename=", () => {
    expect(parseContentDispositionFilename('attachment; filename="plain.pdf"')).toBe("plain.pdf");
  });
});