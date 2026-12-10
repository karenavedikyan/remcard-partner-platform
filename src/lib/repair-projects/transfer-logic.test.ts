// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  repairProjectImportErrorMessage,
  repairProjectTransferLinkInvalidMessage,
  repairProjectTransferUrl,
  repairProjectXferMateCandidates,
} from "@/lib/repair-projects/transfer-logic";
import type { RepairProjectRoute } from "@/lib/repair-projects/detail-types";

describe("transfer logic", () => {
  it("builds cabinet transfer url from cabinet origin helper", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://prof.remcard.ru";
    expect(repairProjectTransferUrl("abc")).toMatch(/\/projects\?transfer=abc$/);
  });

  it("maps import error codes to prototype texts", () => {
    expect(repairProjectImportErrorMessage("import_too_large", "")).toBe("Файл больше 50 МБ.");
    expect(repairProjectImportErrorMessage("import_customer_version", "")).toMatch(/Полная/);
  });

  it("maps link states", () => {
    expect(repairProjectTransferLinkInvalidMessage("expired")).toMatch(/истёк/);
    expect(repairProjectTransferLinkInvalidMessage("transfer_wrong_partner_type")).toMatch(
      /специалист или компания/,
    );
  });

  it("filters xfer mates", () => {
    const r = {
      members: [
        {
          id: "m1",
          userId: "u2",
          role: "executor",
          status: "active",
          access: "in_remcard",
        },
      ],
      team: { members: [] },
    } as unknown as RepairProjectRoute;
    const mates = repairProjectXferMateCandidates(r, {
      userId: "u1",
      memberId: "lead",
      role: "lead",
      isLead: true,
    });
    expect(mates).toHaveLength(1);
    expect(mates[0]?.id).toBe("m1");
  });
});