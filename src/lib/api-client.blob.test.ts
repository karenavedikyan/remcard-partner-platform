/** @vitest-environment node */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/client-csrf", () => ({
  withCsrfHeaders: async (headers: Record<string, string>) => {
    headers["x-csrf-token"] = "test";
  },
}));

import { remcardFetchBlob } from "@/lib/api-client";

describe("remcardFetchBlob", () => {
  beforeEach(() => {
    vi.stubGlobal("window", undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses filename from UTF-8 content-disposition star", async () => {
  const header =
    'attachment; filename="x.pdf"; filename*=UTF-8\'\'%D0%9A%D0%B2%D0%B0%D1%80%D1%82%D0%B8%D1%80%D0%B0%20%E2%80%94%20%D0%BE%D1%82%D1%87%D1%91%D1%82%20%D0%B4%D0%BB%D1%8F%20%D0%B7%D0%B0%D0%BA%D0%B0%D0%B7%D1%87%D0%B8%D0%BA%D0%B0.pdf';
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(new Blob(["%PDF"]), {
          status: 200,
          headers: { "content-disposition": header },
        }),
      ),
    );
    const { filename } = await remcardFetchBlob("/api/pro/repair-projects/p1/export", {
      method: "POST",
      body: { version: "customer", format: "pdf" },
    });
    expect(filename).toBe("Квартира — отчёт для заказчика.pdf");
  });
});