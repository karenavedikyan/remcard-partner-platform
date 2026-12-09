import { describe, expect, it } from "vitest";
import {
  publicCustomerExtras,
  publicCustomerHeroSubtitle,
  publicPendingExtras,
  publicStageAwaitingCustomer,
  publicStagesDoneCount,
} from "@/lib/repair-projects/customer-public-logic";
import type { PublicRepairProjectSheet } from "@/lib/repair-projects/customer-types";

const sheet: PublicRepairProjectSheet = {
  project: { name: "Квартира", city: "Москва", state: "active", progress: 40 },
  totals: { planBase: 1_000_000, extrasAccepted: 50_000, grandTotal: 1_050_000 },
  stages: [
    {
      id: "s1",
      name: "Демонтаж",
      status: "done",
      reviewTarget: null,
      plan: { base: 100_000, extrasAccepted: 0, total: 100_000 },
      extras: [],
      photos: [],
      expenses: [],
    },
    {
      id: "s2",
      name: "Черновые",
      status: "review",
      reviewTarget: "customer",
      plan: { base: 200_000, extrasAccepted: 0, total: 200_000 },
      extras: [
        {
          id: "e1",
          title: "Шумоизоляция",
          sum: 50_000,
          status: "sent",
          sentAt: "2026-01-01T00:00:00.000Z",
          respondedAt: null,
        },
      ],
      photos: [],
      expenses: [],
    },
  ],
};

describe("customer-public-logic", () => {
  it("finds stage awaiting customer", () => {
    expect(publicStageAwaitingCustomer(sheet)?.id).toBe("s2");
  });

  it("counts done stages", () => {
    expect(publicStagesDoneCount(sheet)).toBe(1);
  });

  it("lists customer-visible extras", () => {
    expect(publicCustomerExtras(sheet)).toHaveLength(1);
  });

  it("lists sent extras with stage names", () => {
    const pending = publicPendingExtras(sheet);
    expect(pending).toHaveLength(1);
    expect(pending[0]?.stageName).toBe("Черновые");
  });

  it("formats hero subtitle with city and lead", () => {
    const subtitle = publicCustomerHeroSubtitle(
      {
        ...sheet,
        project: { ...sheet.project, city: "krasnodar", progress: 85 },
        lead: { name: "Игорь Волков" },
      },
      { krasnodar: "Краснодар" },
    );
    expect(subtitle).toBe("Краснодар · исполнитель Игорь Волков");
    expect(subtitle).not.toContain("готовность");
    expect(subtitle).not.toContain("krasnodar");
  });

  it("uses project.leadName when lead object absent", () => {
    const subtitle = publicCustomerHeroSubtitle(
      {
        ...sheet,
        project: {
          ...sheet.project,
          city: "krasnodar",
          leadName: "Игорь Волков",
        },
        lead: undefined,
      },
      { krasnodar: "Краснодар" },
    );
    expect(subtitle).toBe("Краснодар · исполнитель Игорь Волков");
  });

  it("shows only city when lead name missing", () => {
    expect(
      publicCustomerHeroSubtitle(
        { ...sheet, project: { ...sheet.project, city: "krasnodar" }, lead: undefined },
        { krasnodar: "Краснодар" },
      ),
    ).toBe("Краснодар");
  });
});