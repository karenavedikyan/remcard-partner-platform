import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertFilesContract,
  assertMoneyTabContract,
} from "@/lib/repair-projects/money-contract";
import { leadMoneyStatCards } from "@/lib/repair-projects/money-logic";
import type { RepairProjectMoneyResponse } from "@/lib/repair-projects/money-types";

const leadFixture = JSON.parse(
  readFileSync(
    join(__dirname, "fixtures/money-tab-lead.snapshot.json"),
    "utf8",
  ),
) as unknown;

describe("money backend contract (navigator serializeMoneyTab)", () => {
  it("lead snapshot matches assertMoneyTabContract", () => {
    assertMoneyTabContract(leadFixture);
    const money = leadFixture as RepairProjectMoneyResponse;
    const cards = leadMoneyStatCards(money);
    expect(cards[0]?.label).toBe("План / смета");
    expect(cards[1]?.value).toContain("10");
  });

  it("executor-shaped body passes contract", () => {
    const execBody = {
      disclaimer: "d",
      summary: {
        plan: null,
        planLabel: "Мой расчёт",
        received: null,
        receivedRemaining: null,
        spent: 500,
        fundAssigned: null,
        fundPaid: null,
        fundRemaining: null,
        myAssigned: 20000,
        myPaid: 5000,
        myRemainder: 15000,
      },
      expenses: [
        {
          id: "e2",
          stageId: "st1",
          stageName: "S",
          title: "B",
          sum: 500,
          date: "2026-12-02",
          kind: "m",
          showToCustomer: false,
          hasBill: false,
          authorMemberId: "exec-m",
          authorName: "Exec",
        },
      ],
      myPay: {
        rows: [],
        totals: { assigned: 0, paid: 0, remainder: 0 },
      },
    };
    assertMoneyTabContract(execBody);
  });

  it("files response shape", () => {
    assertFilesContract({
      documents: [
        {
          id: "d1",
          name: "Договор.pdf",
          kind: "Документ",
          date: "2026-12-11",
          url: "/f.pdf",
          contentType: "application/pdf",
          showToCustomer: true,
          authorMemberId: "m1",
          createdAt: "2026-12-11T10:00:00.000Z",
        },
      ],
      stagePhotos: [
        {
          id: "p1",
          stageId: "st1",
          stageName: "Этап",
          title: "До",
          url: "/p.jpg",
          category: "before",
          showToCustomer: false,
          authorName: "Lead",
          createdAt: "2026-12-11T10:00:00.000Z",
        },
      ],
    });
  });
});