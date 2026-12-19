import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RepairProjectOfferWorkspace } from "@/components/repair-projects/offer/RepairProjectOfferWorkspace";
import {
  BACKEND_GET_DETAIL_WIRE_DRAFT,
  BACKEND_GET_OFFER_WIRE_DRAFT,
  BACKEND_WIZARD_DRAFT_ID,
} from "@/lib/repair-projects/backend-draft-wire.fixtures";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type {
  RepairProjectOfferProfile,
  RepairProjectOfferResponse,
  RepairProjectOfferDto,
  RepairProjectOfferSheet,
} from "@/lib/repair-projects/offer-types";
import "@/components/repair-projects/repair-projects.global.css";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    className?: string;
    "data-testid"?: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/ui/CopyButton", () => ({
  CopyButton: () => null,
}));

const fetchRepairProjectWizardDraft = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
}));

const fetchRepairProjectDetail = vi.fn();
const fetchRepairProjectOffer = vi.fn();
const fetchRepairProjectOfferProfile = vi.fn();
const postRepairEstimate = vi.fn();
const remcardFetch = vi.fn();

const fetchCalculatorRef = vi.fn();
const fetchNavigatorRef = vi.fn();
const fetchWizardClients = vi.fn();

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
  fetchRepairProjectOffer: (...args: unknown[]) => fetchRepairProjectOffer(...args),
  fetchRepairProjectOfferProfile: (...args: unknown[]) => fetchRepairProjectOfferProfile(...args),
  postRepairEstimate: (...args: unknown[]) => postRepairEstimate(...args),
  fetchCalculatorRef: () => fetchCalculatorRef(),
  fetchNavigatorRef: (...args: unknown[]) => fetchNavigatorRef(...args),
  fetchWizardClients: () => fetchWizardClients(),
  patchRepairProjectOffer: vi.fn(),
  patchRepairProjectOfferProfile: vi.fn(),
  postRepairProjectOfferSend: vi.fn(),
  postRepairProjectOfferRevoke: vi.fn(),
  postRepairProjectOfferContact: vi.fn(),
  deleteRepairProjectOfferContact: vi.fn(),
  postRepairProjectOfferStaff: vi.fn(),
  uploadRepairProjectOfferLogo: vi.fn(),
  deleteRepairProjectOfferLogo: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  RemcardApiError: class RemcardApiError extends Error {},
}));

const downloadOfferSheetPdf = vi.fn();

vi.mock("@/lib/repair-projects/offer-pdf", () => ({
  downloadOfferSheetPdf: (...args: unknown[]) => downloadOfferSheetPdf(...args),
  offerPdfDownloadFilename: (n: string) => `КП-${n}.pdf`,
  pickOfferSheetElement: (el: HTMLElement | null) =>
    el?.querySelector("article.rt-kp") ?? (el?.classList.contains("rt-kp") ? el : null),
}));

function sheetStub(): RepairProjectOfferSheet {
  return {
    number: "КП-014",
    version: 1,
    documentDate: "2026-12-08",
    validDays: 14,
    comment: null,
    showStageSums: true,
    showLogo: false,
    status: "draft",
    recipientName: null,
    responsible: "Lead E2E",
    executorName: "Lead E2E",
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
    offerFine: ["Текст."],
    offerTermsSections: [],
    offerTermsFooter: "",
    approvedAt: null,
    changesText: null,
    publicToken: null,
    tokenRevokedAt: null,
  };
}

function offerDto(overrides: Partial<RepairProjectOfferDto> = {}): RepairProjectOfferDto {
  return {
    id: "offer-1",
    number: "КП-014",
    version: 1,
    documentDate: "2026-12-08",
    validDays: 14,
    comment: null,
    showStageSums: true,
    showLogo: false,
    status: "draft",
    sentTotal: null,
    recipientName: null,
    responsibleKey: null,
    contactIds: [],
    publicToken: null,
    tokenRevokedAt: null,
    approvedAt: null,
    changesText: null,
    touched: false,
    offerRepair: 1_000_000,
    offerStale: false,
    updatedAt: "2026-12-08T10:00:00.000Z",
    amountWarning: false,
    eventLog: [],
    ...overrides,
  };
}

const profileStub: RepairProjectOfferProfile = {
  execLegal: "",
  inn: null,
  logoUrl: null,
  contacts: [],
  staff: [],
  defaultResponsibleKey: null,
  offerAckVersion: "1",
  offerAckAt: "2026-12-01T00:00:00.000Z",
  offerAckText: "Я отвечаю за расчёт.",
  offerTermsVersion: "1",
  nextOfferSeq: 15,
  updatedAt: "2026-12-08T00:00:00.000Z",
};

function offerResponse(overrides: Partial<RepairProjectOfferDto> = {}): RepairProjectOfferResponse {
  return { offer: offerDto(overrides), sheet: sheetStub() };
}

describe("RepairProjectOfferWorkspace", () => {
  beforeEach(() => {
    downloadOfferSheetPdf.mockReset();
    downloadOfferSheetPdf.mockResolvedValue(undefined);
    fetchRepairProjectWizardDraft.mockReset();
    fetchRepairProjectWizardDraft.mockRejectedValue(new Error("NOT_FOUND"));
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
    fetchRepairProjectOffer.mockResolvedValue(offerResponse());
    fetchRepairProjectOfferProfile.mockResolvedValue(profileStub);
    postRepairEstimate.mockResolvedValue({ objectSummary: "Квартира, 60 м²" });
    remcardFetch.mockResolvedValue({
      user: { displayName: "Lead E2E", publicId: "pub", partnerType: "MASTER" },
    });
    fetchCalculatorRef.mockResolvedValue({
      cities: [{ id: "krasnodar", label: "Краснодар" }],
      kinds: { foreman: { works: [] } },
      locality: { otherCityId: "other" },
      reservePercent: 10,
    });
    fetchNavigatorRef.mockResolvedValue({ stages: [] });
    fetchWizardClients.mockResolvedValue([]);
  });

  it("shows server eventLog in rt-offer-log", async () => {
    fetchRepairProjectOffer.mockResolvedValue(
      offerResponse({
        eventLog: [
          { text: "Отправлено заказчику", at: "2026-12-08T12:30:00.000Z" },
          { text: "Ссылка отозвана", at: "2026-12-07T09:00:00.000Z" },
        ],
      }),
    );
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-log")).toBeTruthy());
    expect(screen.getByText("Отправлено заказчику")).toBeTruthy();
    expect(screen.getByText("Ссылка отозвана")).toBeTruthy();
  });

  it("shows rt-offer-diff when amountWarning is true", async () => {
    fetchRepairProjectOffer.mockResolvedValue(offerResponse({ amountWarning: true }));
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-diff")).toBeTruthy());
    expect(
      screen.getByText(/Сумма заметно отличается от расчёта калькулятора/),
    ).toBeTruthy();
  });

  it("hides rt-offer-diff when amountWarning is false", async () => {
    fetchRepairProjectOffer.mockResolvedValue(offerResponse({ amountWarning: false }));
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer")).toBeTruthy());
    expect(screen.queryByTestId("rt-offer-diff")).toBeNull();
  });

  it("back link leads to project with project name", async () => {
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-back")).toBeTruthy());
    const back = screen.getByTestId("rt-offer-back");
    expect(back.getAttribute("href")).toBe(`/projects/${DETAIL_FIXTURE_ACTIVE.r.id}`);
    expect(back.textContent).toContain(DETAIL_FIXTURE_ACTIVE.r.name);
  });

  it("shows draft panel when backend sets wizardDraft / wizardIncomplete flags", async () => {
    fetchRepairProjectDetail.mockResolvedValue(BACKEND_GET_DETAIL_WIRE_DRAFT);
    fetchRepairProjectOffer.mockResolvedValue(BACKEND_GET_OFFER_WIRE_DRAFT);
    fetchRepairProjectWizardDraft.mockResolvedValue({
      projectId: BACKEND_WIZARD_DRAFT_ID,
      wizard: {
        step: 2,
        answers: {
          custMode: "later",
          obj: { objectType: "apartment", scope: "full", city: "krasnodar", area: 64 },
        },
      },
    });
    render(<RepairProjectOfferWorkspace projectId={BACKEND_WIZARD_DRAFT_ID} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-note")).toBeTruthy());
    expect(screen.getByTestId("rt-offer-continue")).toHaveTextContent("Продолжить: мои этапы");
    const back = screen.getByTestId("rt-offer-back");
    expect(back.getAttribute("href")).toBe(`/projects/new?draft=${BACKEND_WIZARD_DRAFT_ID}`);
    expect(back.textContent).toContain("Расчёт");
    await waitFor(() => expect(screen.getByTestId("rt-offer-draft-cust")).toBeTruthy());
  });

  it("does not GET drafts/:id for a regular project offer page", async () => {
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer")).toBeTruthy());
    expect(fetchRepairProjectWizardDraft).not.toHaveBeenCalled();
  });

  it("hides draft panel for finished project without drafts/:id", async () => {
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer")).toBeTruthy());
    expect(screen.queryByTestId("rt-offer-draft-note")).toBeNull();
  });

  it("downloads PDF via shared offer-pdf helper (not window.print)", async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => undefined);
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(screen.getByTestId("rt-offer-pdf")).toBeTruthy());
    await user.click(screen.getByTestId("rt-offer-pdf"));
    await waitFor(() => expect(downloadOfferSheetPdf).toHaveBeenCalledTimes(1));
    const [source, number] = downloadOfferSheetPdf.mock.calls[0] as [HTMLElement, string];
    expect(source.querySelector("article.rt-kp")).toBeTruthy();
    expect(number).toBe("КП-014");
    expect(printSpy).not.toHaveBeenCalled();
    printSpy.mockRestore();
  });
});