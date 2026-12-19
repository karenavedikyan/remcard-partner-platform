import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectOfferWorkspace } from "@/components/repair-projects/offer/RepairProjectOfferWorkspace";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type {
  RepairProjectOfferProfile,
  RepairProjectOfferResponse,
  RepairProjectOfferDto,
  RepairProjectOfferSheet,
} from "@/lib/repair-projects/offer-types";
import "@/components/repair-projects/repair-projects.global.css";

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

const fetchRepairProjectDetail = vi.fn();
const fetchRepairProjectOffer = vi.fn();
const fetchRepairProjectOfferProfile = vi.fn();
const postRepairEstimate = vi.fn();
const postRepairProjectOfferSend = vi.fn();
const remcardFetch = vi.fn();

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
  fetchRepairProjectOffer: (...args: unknown[]) => fetchRepairProjectOffer(...args),
  fetchRepairProjectOfferProfile: (...args: unknown[]) => fetchRepairProjectOfferProfile(...args),
  postRepairEstimate: (...args: unknown[]) => postRepairEstimate(...args),
  postRepairProjectOfferSend: (...args: unknown[]) => postRepairProjectOfferSend(...args),
  patchRepairProjectOffer: vi.fn(),
  patchRepairProjectOfferProfile: vi.fn(),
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
      breakdown: [{ id: "electric", title: "Электрика", total: 500_000, work: 300_000, material: 200_000, days: 10 }],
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

describe("RepairProjectOfferWorkspace copy link", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
    fetchRepairProjectOfferProfile.mockResolvedValue(profileStub);
    postRepairEstimate.mockResolvedValue({ objectSummary: "Квартира, 60 м²" });
    remcardFetch.mockResolvedValue({
      user: { displayName: "Lead E2E", publicId: "pub", partnerType: "MASTER" },
    });
    fetchRepairProjectOffer.mockResolvedValue(offerResponse());
    postRepairProjectOfferSend.mockResolvedValue(undefined);
  });

  it("creates the public link with via=copy on first copy click when URL is empty", async () => {
    const user = userEvent.setup();
    const withToken = offerResponse({ publicToken: "tok-offer-copy" });
    fetchRepairProjectOffer
      .mockResolvedValueOnce(offerResponse())
      .mockResolvedValueOnce(withToken);

    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await waitFor(() => expect(screen.getByTestId("rt-link-copy")).toBeTruthy());

    await user.click(screen.getByTestId("rt-link-copy"));

    await waitFor(() => {
      expect(postRepairProjectOfferSend).toHaveBeenCalledWith(DETAIL_FIXTURE_ACTIVE.r.id, {
        via: "copy",
      });
    });
    await waitFor(() =>
      expect(screen.getByTestId("rt-link-copy")).toHaveTextContent("Скопировано"),
    );
    expect(screen.getByText("Ссылка на предложение скопирована.")).toBeTruthy();
  });
});