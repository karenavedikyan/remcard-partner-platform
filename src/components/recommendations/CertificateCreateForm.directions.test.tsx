import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CertificateCreateForm } from "./CertificateCreateForm";
import { blockedPartnerHref } from "./BlockedPartnersNotice";
import { getAuthMe, remcardFetch } from "@/lib/api-client";
import type { AvailablePartner, BlockedPartner } from "@/lib/certificate-types";

vi.mock("./CertificateResultView", () => ({ CertificateResultView: () => <div /> }));
vi.mock("@/lib/specialist-certificates/api", () => ({ patchSpecialistIssuerCertificate: vi.fn() }));
vi.mock("@/components/partners/PartnerInviteDialog", () => ({
  PartnerInviteDialog: (props: { target: { displayName: string }; initialDirection?: string }) => (
    <div
      data-testid="partner-direct-invite-dialog"
      data-direction={props.initialDirection ?? ""}
    >
      invite:{props.target.displayName}
    </div>
  ),
}));
vi.mock("@/lib/api-client", () => ({
  getAuthMe: vi.fn(),
  remcardFetch: vi.fn(),
  RemcardApiError: class RemcardApiError extends Error {},
}));

const partner: AvailablePartner = {
  partnershipId: "row-out",
  storeUserId: "store-ok",
  storeName: "Готовый Магазин",
  city: "Москва",
  isSelfScan: false,
  programReady: true,
  categories: [
    { category: "doors", categoryLabel: "Двери", poolPercent: 0, discountPercent: 0, issuerPercent: 0, issuable: false },
    { category: "flooring", categoryLabel: "Напольные покрытия", poolPercent: 10, discountPercent: 5, issuerPercent: 5, issuable: true },
  ],
};

const blocked: BlockedPartner[] = [
  {
    partnerUserId: "b1",
    partnershipId: null,
    reversePartnershipId: "rev-1",
    storeName: "Только встречное",
    partnerType: "STORE",
    reason: "DIRECTION_NOT_AGREED",
    nextStep: "invite_reciprocal",
    message: "Направление не согласовано: у вас нет договорённости на выдачу этому партнёру.",
    status: null,
  },
  {
    partnerUserId: "b2",
    partnershipId: "row-paused",
    reversePartnershipId: null,
    storeName: "На паузе",
    partnerType: "COMPANY",
    reason: "DIRECTION_PAUSED",
    nextStep: "resume_partnership",
    message: "Направление приостановлено.",
    status: "PAUSED",
  },
];

function manyBlocked(count: number): BlockedPartner[] {
  return Array.from({ length: count }, (_, i) => ({
    partnerUserId: `many-${i}`,
    partnershipId: `row-many-${i}`,
    reversePartnershipId: null,
    storeName: `Нужны условия ${i + 1}`,
    partnerType: "STORE",
    reason: "DIRECTION_NOT_AGREED" as const,
    nextStep: "invite_reciprocal" as const,
    message: "msg",
    status: null,
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  vi.mocked(getAuthMe).mockResolvedValue({
    user: { id: "u1", role: "PRO", displayName: "T" },
  } as Awaited<ReturnType<typeof getAuthMe>>);
  vi.mocked(remcardFetch).mockImplementation(async (path) => {
    if (path === "/api/store/certificate/available-partners") {
      return {
        partners: [partner],
        blockedPartners: blocked,
        certificateRecommendationIssuerReady: true,
        certificateRecommendationIssuerMissing: [],
      };
    }
    if (path === "/api/pro/context") {
      return { organization: null, activeBranch: null, role: "SOLO", branches: [] };
    }
    if (path === "/api/pro/profile") {
      return {
        user: {
          id: "u1",
          displayName: "Мы",
          partnerType: "STORE",
          partnerActivities: ["STORE"],
          storeCategories: ["doors"],
          specializations: [],
        },
        organization: { id: "org", name: "Мы", catalogStatus: "APPROVED" },
        programs: [],
      };
    }
    throw new Error(`unexpected ${String(path)}`);
  });
});

describe("CertificateCreateForm directed picker", () => {
  it("splits ready and needs sections with counters, chips and actions", async () => {
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());

    expect(screen.getByTestId("certificate-ready-count")).toHaveTextContent("1");
    expect(screen.getByTestId("certificate-needs-count")).toHaveTextContent("2");
    expect(screen.getByText("Можно выдать сейчас")).toBeVisible();
    expect(screen.getByText("Нужны условия партнёра")).toBeVisible();
    expect(screen.getByText("Условия согласованы")).toBeVisible();

    const notice = screen.getByTestId("certificate-blocked-partners");
    expect(screen.queryByText("Почему не видно партнёра")).toBeNull();
    const first = within(notice).getByTestId("certificate-blocked-b1");
    expect(first).toHaveAttribute("data-reason", "DIRECTION_NOT_AGREED");
    expect(within(first).getByText("Условий нет")).toBeVisible();
    expect(
      within(first).getByRole("button", { name: "Предложить условия" }),
    ).toBeVisible();
    const second = within(notice).getByTestId("certificate-blocked-b2");
    expect(within(second).getByText("Ждёт вашего решения")).toBeVisible();
    expect(within(second).getByRole("link", { name: "Посмотреть условия" })).toHaveAttribute(
      "href",
      "/partners?terms=row-paused",
    );
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  });

  it("shows review_pending as «Ждём ответа» with «Открыть приглашение»", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path) => {
      if (path === "/api/store/certificate/available-partners") {
        return {
          partners: [partner],
          blockedPartners: [
            {
              partnerUserId: "pending-1",
              partnershipId: "row-pending",
              reversePartnershipId: null,
              storeName: "Ждёт ответа",
              partnerType: "STORE",
              reason: "DIRECTION_PENDING",
              nextStep: "review_pending",
              message: "Приглашение ожидает ответа партнёра.",
              status: "INVITED",
            },
          ],
          certificateRecommendationIssuerReady: true,
          certificateRecommendationIssuerMissing: [],
        };
      }
      return { organization: null, activeBranch: null, role: "SOLO", branches: [] };
    });
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());
    const item = within(screen.getByTestId("certificate-blocked-partners")).getByTestId(
      "certificate-blocked-pending-1",
    );
    expect(within(item).getByText("Ждём ответа")).toBeVisible();
    expect(within(item).getByRole("link", { name: "Открыть приглашение" })).toHaveAttribute(
      "href",
      "/partners?terms=row-pending",
    );
  });

  it("does not render the needs section when nothing is blocked", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path) => {
      if (path === "/api/store/certificate/available-partners") {
        return {
          partners: [partner],
          certificateRecommendationIssuerReady: true,
          certificateRecommendationIssuerMissing: [],
        };
      }
      return { organization: null, activeBranch: null, role: "SOLO", branches: [] };
    });
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());
    expect(screen.queryByTestId("certificate-blocked-partners")).toBeNull();
    expect(screen.getByTestId("certificate-ready-count")).toHaveTextContent("1");
  });

  it("collapses needs after three rows and expands on «Показать ещё»", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path) => {
      if (path === "/api/store/certificate/available-partners") {
        return {
          partners: [partner],
          blockedPartners: manyBlocked(5),
          certificateRecommendationIssuerReady: true,
          certificateRecommendationIssuerMissing: [],
        };
      }
      return { organization: null, activeBranch: null, role: "SOLO", branches: [] };
    });
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());
    expect(screen.getByTestId("certificate-needs-count")).toHaveTextContent("5");
    expect(screen.getByText("Нужны условия 1")).toBeVisible();
    expect(screen.getByText("Нужны условия 3")).toBeVisible();
    expect(screen.queryByText("Нужны условия 4")).toBeNull();
    await userEvent.click(screen.getByTestId("certificate-needs-more"));
    expect(screen.getByText("Нужны условия 5")).toBeVisible();
    expect(screen.getByTestId("certificate-needs-more")).toHaveTextContent("Свернуть");
  });

  it("filters both sections by search and reveals collapsed needs rows", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path) => {
      if (path === "/api/store/certificate/available-partners") {
        return {
          partners: [partner],
          blockedPartners: manyBlocked(5),
          certificateRecommendationIssuerReady: true,
          certificateRecommendationIssuerMissing: [],
        };
      }
      return { organization: null, activeBranch: null, role: "SOLO", branches: [] };
    });
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());
    await userEvent.type(screen.getByTestId("specialist-cert-partner-search"), "Нужны условия 5");
    expect(screen.queryByText("Готовый Магазин")).toBeNull();
    expect(screen.getByTestId("certificate-ready-count")).toHaveTextContent("0");
    expect(screen.getByText("Нужны условия 5")).toBeVisible();
    expect(screen.getByTestId("certificate-needs-count")).toHaveTextContent("1");
  });

  it("opens invite dialog with INVITER_ISSUES from «Предложить условия»", async () => {
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());
    await userEvent.click(screen.getByRole("button", { name: "Предложить условия" }));
    await waitFor(() => expect(screen.getByTestId("partner-direct-invite-dialog")).toBeVisible());
    expect(screen.getByTestId("partner-direct-invite-dialog")).toHaveAttribute(
      "data-direction",
      "INVITER_ISSUES",
    );
  });

  it("hides deleted partners from needs and never offers them actions", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path) => {
      if (path === "/api/store/certificate/available-partners") {
        return {
          partners: [
            partner,
            {
              partnershipId: null,
              storeUserId: "store-ghost",
              storeName: "Удалённый пользователь",
              city: null,
              isSelfScan: false,
              programReady: false,
              programMissing: ["city", "categories"],
              categories: [],
            },
          ],
          blockedPartners: [
            ...blocked,
            {
              partnerUserId: "ghost-blocked",
              partnershipId: null,
              reversePartnershipId: null,
              storeName: "Удалённый пользователь",
              partnerType: "STORE",
              reason: "DIRECTION_NOT_AGREED",
              nextStep: "invite_reciprocal",
              message: "x",
              status: null,
            },
          ],
          certificateRecommendationIssuerReady: true,
          certificateRecommendationIssuerMissing: [],
        };
      }
      return { organization: null, activeBranch: null, role: "SOLO", branches: [] };
    });
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());
    expect(screen.getByTestId("certificate-needs-count")).toHaveTextContent("2");
    expect(screen.queryByText("Удалённый пользователь")).toBeNull();
    expect(screen.queryByTestId("certificate-blocked-ghost-blocked")).toBeNull();
    expect(screen.queryByTestId("certificate-blocked-program-store-ghost")).toBeNull();
  });

  it("explains a 0% category while the positive category stays usable", async () => {
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());
    await userEvent.click(screen.getAllByRole("checkbox")[0]!);
    const note = await screen.findByText(/Согласовано 0%: по этой категории сертификат не выдаётся/);
    expect(note).toBeVisible();
    expect(screen.getAllByText(/Напольные покрытия/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Согласованный процент:/)).toHaveTextContent("10%");
  });
});

describe("CertificateCreateForm all-zero partner", () => {
  it("keeps 0% categories (not excluded), makes the partner unselectable and explains it separately", async () => {
    const zeroPartner: AvailablePartner = {
      partnershipId: "row-zero",
      storeUserId: "store-zero",
      storeName: "Нулевой Магазин",
      city: "Москва",
      isSelfScan: false,
      programReady: true,
      categories: [
        { category: "doors", categoryLabel: "Двери", poolPercent: 0, discountPercent: 0, issuerPercent: 0, issuable: false },
        { category: "tools", categoryLabel: "Инструмент", poolPercent: 0, discountPercent: 0, issuerPercent: 0, issuable: false },
      ],
    };
    vi.mocked(remcardFetch).mockImplementation(async (path) => {
      if (path === "/api/store/certificate/available-partners") {
        return {
          partners: [partner, zeroPartner],
          blockedPartners: [
            {
              partnerUserId: "store-zero",
              partnershipId: "row-zero",
              reversePartnershipId: null,
              storeName: "Нулевой Магазин",
              partnerType: "STORE",
              reason: "NO_ISSUABLE_CATEGORIES",
              nextStep: "review_terms",
              message: "По всем категориям согласовано 0% — выдать сертификат нельзя. Пересмотрите условия сотрудничества.",
              status: "ACTIVE",
            },
          ],
          certificateRecommendationIssuerReady: true,
          certificateRecommendationIssuerMissing: [],
        };
      }
      return { organization: null, activeBranch: null, role: "SOLO", branches: [] };
    });
    render(<CertificateCreateForm />);
    await waitFor(() => expect(screen.getByText("Готовый Магазин")).toBeVisible());
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    const notice = screen.getByTestId("certificate-blocked-partners");
    const item = within(notice).getByTestId("certificate-blocked-store-zero");
    expect(item).toHaveAttribute("data-reason", "NO_ISSUABLE_CATEGORIES");
    expect(within(item).getByText("Ждёт вашего решения")).toBeVisible();
    expect(within(item).getByRole("link", { name: "Посмотреть условия" })).toHaveAttribute(
      "href",
      "/partners?terms=row-zero",
    );
  });
});

describe("blockedPartnerHref", () => {
  const base = blocked[1]!;
  it("uses the invite entry when no row exists to open", () => {
    expect(blockedPartnerHref(blocked[0]!, "/partners?x=1")).toBe("/partners?x=1");
    expect(blockedPartnerHref({ ...base, nextStep: "reinvite" }, "/partners?x=1")).toBe(
      "/partners?x=1",
    );
  });
  it("opens the exact row otherwise", () => {
    expect(blockedPartnerHref(base, "/p")).toBe("/partners?terms=row-paused");
    expect(
      blockedPartnerHref(
        { ...base, partnershipId: null, reversePartnershipId: "r" },
        "/p",
      ),
    ).toBe("/partners?terms=r");
    expect(
      blockedPartnerHref(
        {
          ...base,
          partnershipId: null,
          reversePartnershipId: null,
          nextStep: "review_pending",
        },
        "/p",
      ),
    ).toBe("/partners");
  });
});
