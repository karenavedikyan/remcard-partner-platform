import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectOfferSheetView } from "@/components/repair-projects/offer/RepairProjectOfferSheet";
import type { RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";

function sheetFixture(overrides: Partial<RepairProjectOfferSheet> = {}): RepairProjectOfferSheet {
  return {
    number: "КП-001",
    version: 1,
    documentDate: "2026-12-08",
    validDays: 14,
    comment: null,
    showStageSums: true,
    showLogo: false,
    status: "draft",
    recipientName: null,
    responsible: "Специалист",
    executorName: "Специалист",
    logoSource: null,
    hasProfileLogo: false,
    contacts: [],
    logoUrl: null,
    execLegal: null,
    inn: null,
    estimate: {
      total: 1_000_000,
      min: 900_000,
      max: 1_100_000,
      works: 600_000,
      materials: 400_000,
      furniture: 0,
      appliance: 0,
      turnkey: 1_000_000,
      reservePercent: 10,
      dmin: 30,
      dmax: 60,
      segment: "Комфорт",
      breakdown: [
        {
          id: "electric",
          title: "Электрика",
          total: 500_000,
          work: 300_000,
          material: 200_000,
          days: 10,
        },
      ],
      input: { area: 64, custom: [] },
      exclusions: [],
    },
    plan: { own: {}, items: {}, conds: {}, condsOwn: [], exclOff: [], exclOwn: [] },
    estimateTotal: 1_000_000,
    offerRepair: 1_000_000,
    offerStale: false,
    sentTotal: null,
    planTouched: false,
    exclusions: [],
    reservePercent: 10,
    offerFine: ["Юридический текст с сервера."],
    offerTermsSections: [],
    offerTermsFooter: "",
    approvedAt: null,
    changesText: null,
    publicToken: null,
    tokenRevokedAt: null,
    ...overrides,
  };
}

describe("RepairProjectOfferSheetView", () => {
  it("renders with null comment, contacts, execLegal and empty recipient", () => {
    render(
      <RepairProjectOfferSheetView
        sheet={sheetFixture()}
        projectName="Квартира на Ленина"
        objectSummary="Квартира, 64 м²"
        address=""
        partnerPageLabel="remcard.ru/pro/partners/demo"
      />,
    );
    expect(screen.getByTestId("rt-kp-sheet")).toBeTruthy();
    expect(screen.queryByText("Комментарий специалиста")).toBeNull();
    expect(screen.getByTestId("rt-kp-exec").textContent).toContain("Исполнитель");
    expect(screen.getByTestId("rt-kp-exec").textContent).not.toContain("ИНН");
  });

  it("shows logo when logoUrl is set even if showLogo is false", () => {
    const { container } = render(
      <RepairProjectOfferSheetView
        sheet={sheetFixture({
          showLogo: false,
          logoUrl: "https://example.com/logo.png",
          logoSource: "profile",
        })}
        projectName="Квартира"
        objectSummary=""
        address=""
        partnerPageLabel="remcard.ru"
      />,
    );
    expect(container.querySelector(".rt-kp-logo.is-file img")).toBeTruthy();
  });

  it("uses executorName in header and exec line", () => {
    render(
      <RepairProjectOfferSheetView
        sheet={sheetFixture({ executorName: "ООО РемСтрой" })}
        projectName="Квартира"
        objectSummary=""
        address=""
        partnerPageLabel="remcard.ru"
      />,
    );
    const exec = screen.getByTestId("rt-kp-exec").textContent ?? "";
    expect(exec).toContain("ООО РемСтрой");
    expect(screen.getByTestId("rt-kp-sheet").textContent).toContain("ООО РемСтрой");
  });

  it("marks uploaded logo with is-file for 52×52 contain layout", () => {
    const { container } = render(
      <RepairProjectOfferSheetView
        sheet={sheetFixture({ logoUrl: "https://example.com/logo.png", logoSource: "offer" })}
        projectName="Квартира"
        objectSummary=""
        address=""
        partnerPageLabel="remcard.ru"
      />,
    );
    const logo = container.querySelector(".rt-kp-logo.is-file img");
    expect(logo).toBeTruthy();
    expect(logo?.getAttribute("src")).toBe("https://example.com/logo.png");
    expect(container.querySelector(".rt-kp-logo.is-file")).toBeTruthy();
  });

  it("keeps initials logo without is-file", () => {
    const { container } = render(
      <RepairProjectOfferSheetView
        sheet={sheetFixture({ executorName: "Исполнитель Один", logoUrl: null })}
        projectName="Квартира"
        objectSummary=""
        address=""
        partnerPageLabel="remcard.ru"
      />,
    );
    const logo = container.querySelector(".rt-kp-logo:not(.is-file)");
    expect(logo?.textContent).toBe("ИО");
    expect(container.querySelector(".rt-kp-logo.is-file")).toBeNull();
  });

  it("shows comment block when comment is set", () => {
    render(
      <RepairProjectOfferSheetView
        sheet={sheetFixture({ comment: " Начнём в декабре " })}
        projectName="Квартира"
        objectSummary=""
        address=""
        partnerPageLabel="remcard.ru"
      />,
    );
    expect(screen.getByText("Начнём в декабре")).toBeTruthy();
  });
});