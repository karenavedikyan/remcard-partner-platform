import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RepairProjectOfferWorkspace } from "@/components/repair-projects/offer/RepairProjectOfferWorkspace";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type {
  RepairProjectOfferProfile,
  RepairProjectOfferResponse,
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

const fetchRepairProjectDetail = vi.fn();
const fetchRepairProjectOffer = vi.fn();
const fetchRepairProjectOfferProfile = vi.fn();
const postRepairEstimate = vi.fn();
const remcardFetch = vi.fn();
const patchRepairProjectOffer = vi.fn();
const uploadRepairProjectOfferLogo = vi.fn();
const deleteRepairProjectOfferLogo = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: vi.fn().mockRejectedValue(new Error("NOT_FOUND")),
}));

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
  fetchRepairProjectOffer: (...args: unknown[]) => fetchRepairProjectOffer(...args),
  fetchRepairProjectOfferProfile: (...args: unknown[]) => fetchRepairProjectOfferProfile(...args),
  postRepairEstimate: (...args: unknown[]) => postRepairEstimate(...args),
  patchRepairProjectOffer: (...args: unknown[]) => patchRepairProjectOffer(...args),
  patchRepairProjectOfferProfile: vi.fn(),
  postRepairProjectOfferSend: vi.fn(),
  postRepairProjectOfferRevoke: vi.fn(),
  postRepairProjectOfferContact: vi.fn(),
  deleteRepairProjectOfferContact: vi.fn(),
  postRepairProjectOfferStaff: vi.fn(),
  uploadRepairProjectOfferLogo: (...args: unknown[]) => uploadRepairProjectOfferLogo(...args),
  deleteRepairProjectOfferLogo: (...args: unknown[]) => deleteRepairProjectOfferLogo(...args),
  fetchCalculatorRef: vi.fn().mockResolvedValue({ cities: [], kinds: {}, locality: {} }),
  fetchNavigatorRef: vi.fn(),
  fetchWizardClients: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  RemcardApiError: class RemcardApiError extends Error {},
}));

vi.mock("@/lib/repair-projects/offer-pdf", () => ({
  downloadOfferSheetPdf: vi.fn(),
  offerPdfDownloadFilename: (n: string) => `КП-${n}.pdf`,
  pickOfferSheetElement: () => null,
}));

const profileStub: RepairProjectOfferProfile = {
  execLegal: "",
  inn: null,
  logoUrl: "https://example.com/profile-logo.png",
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

function baseSheet(overrides: Partial<RepairProjectOfferSheet> = {}): RepairProjectOfferSheet {
  return {
    number: "КП-014",
    version: 1,
    documentDate: "2026-12-08",
    validDays: 14,
    comment: null,
    showStageSums: true,
    status: "draft",
    recipientName: null,
    responsible: "Lead E2E",
    executorName: "ООО РемСтрой",
    logoSource: "profile",
    contacts: [],
    logoUrl: "https://example.com/profile-logo.png",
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
      breakdown: [],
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
    ...overrides,
  };
}

function offerResponse(sheet: Partial<RepairProjectOfferSheet> = {}): RepairProjectOfferResponse {
  return {
    offer: {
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
    },
    sheet: baseSheet(sheet),
  };
}

describe("RepairProjectOfferWorkspace brand block", () => {
  beforeEach(() => {
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
    fetchRepairProjectOfferProfile.mockResolvedValue(profileStub);
    postRepairEstimate.mockResolvedValue({ objectSummary: "Квартира, 60 м²" });
    remcardFetch.mockImplementation(async (path: string) => {
      if (path === "/api/auth/me") {
        return { user: { displayName: "Lead E2E", publicId: "pub", partnerType: "COMPANY" } };
      }
      if (path === "/api/pro/context") {
        return { role: "ORG_OWNER", organization: { id: "o1", name: "Org", partnerType: "COMPANY" } };
      }
      return null;
    });
    patchRepairProjectOffer.mockImplementation(async (_id, body) => {
      const current = fetchRepairProjectOffer.mock.results.at(-1)?.value as RepairProjectOfferResponse;
      return Promise.resolve(current);
    });
  });

  it.each([
    ["profile", "Название и логотип — из профиля."],
    ["offer", "Название — из профиля. Логотип — свой, для предложений."],
    [null, "Название — из профиля. Логотипа нет: на листе инициалы."],
  ] as const)("shows source label for logoSource=%s", async (logoSource, label) => {
    fetchRepairProjectOffer.mockResolvedValue(
      offerResponse({
        logoSource,
        logoUrl: logoSource === null ? null : "https://example.com/logo.png",
      }),
    );
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    expect(await screen.findByTestId("rt-offer-brand-src")).toHaveTextContent(label);
  });

  it("shows edit profile link with returnTo and focus=logo for owner", async () => {
    fetchRepairProjectOffer.mockResolvedValue(offerResponse({ logoSource: "profile" }));
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    const link = await screen.findByTestId("rt-offer-brand-edit");
    expect(link.getAttribute("href")).toContain("focus=logo");
    expect(link.getAttribute("href")).toContain(
      `returnTo=${encodeURIComponent(`/projects/${DETAIL_FIXTURE_ACTIVE.r.id}/offer`)}`,
    );
  });

  it("hides edit profile link for org staff workplace", async () => {
    remcardFetch.mockImplementation(async (path: string) => {
      if (path === "/api/auth/me") {
        return { user: { displayName: "Staff", role: "CLIENT", partnerType: null } };
      }
      if (path === "/api/pro/context") {
        return {
          role: "ORG_EMPLOYEE",
          organization: { id: "o1", name: "Org", partnerType: "COMPANY" },
          partnerCabinet: { kind: "COMPANY", source: "org-context" },
        };
      }
      return null;
    });
    fetchRepairProjectOffer.mockResolvedValue(offerResponse({ logoSource: "profile" }));
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await screen.findByTestId("rt-offer-brand");
    expect(screen.queryByTestId("rt-offer-brand-edit")).toBeNull();
  });

  it("reloads offer and shows message after logo upload without showLogo patch", async () => {
    const user = userEvent.setup();
    const initial = offerResponse({ logoSource: "profile" });
    const after = offerResponse({ logoSource: "offer", logoUrl: "https://example.com/own.png" });
    fetchRepairProjectOffer.mockResolvedValueOnce(initial).mockResolvedValueOnce(after);
    uploadRepairProjectOfferLogo.mockResolvedValue({
      logoUrl: "https://example.com/own.png",
      profile: profileStub,
    });
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await screen.findByTestId("rt-offer-brand");
    const input = screen.getByTestId("rt-offer-logo-file");
    const file = new File(["x"], "logo.png", { type: "image/png" });
    await user.upload(input, file);
    await waitFor(() =>
      expect(screen.getByText(/Свой логотип добавлен: он будет во всех ваших предложениях/)).toBeTruthy(),
    );
    expect(patchRepairProjectOffer).not.toHaveBeenCalled();
    expect(fetchRepairProjectOffer.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("reloads offer after logo delete with profile fallback message", async () => {
    const initial = offerResponse({ logoSource: "offer", logoUrl: "https://example.com/own.png" });
    const after = offerResponse({
      logoSource: "profile",
      logoUrl: "https://example.com/profile-logo.png",
    });
    fetchRepairProjectOffer.mockResolvedValueOnce(initial).mockResolvedValueOnce(after);
    deleteRepairProjectOfferLogo.mockResolvedValue(profileStub);
    render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
    await screen.findByTestId("rt-offer-logo-del");
    await userEvent.click(screen.getByTestId("rt-offer-logo-del"));
    await waitFor(() =>
      expect(screen.getByText("Свой логотип убран: на листе снова логотип из профиля.")).toBeTruthy(),
    );
  });
});