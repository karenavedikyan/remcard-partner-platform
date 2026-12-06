/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkingProfilePartnerPublicStep } from "./WorkingProfilePartnerPublicStep";
import type { ProfileDraft } from "@/lib/profile-save";
import { normalizePartnerPublicTerms } from "@/lib/partner-public-profile/fields";

vi.mock("@/components/partners/PartnerSearchResultCard", () => ({
  PartnerSearchResultCard: ({
    wizardCoverImageUrl,
    wizardPortfolioCount,
    partner,
  }: {
    wizardCoverImageUrl?: string | null;
    wizardPortfolioCount?: number;
    partner: { photoUrl?: string | null };
  }) => (
    <article
      data-testid="partner-wizard-public-preview-card"
      data-cover={wizardCoverImageUrl ?? ""}
      data-cover-count={String(wizardPortfolioCount ?? 0)}
      data-logo={partner.photoUrl ?? ""}
    />
  ),
}));

const portfolioState = {
  items: [] as { id: string; imageUrl: string; main?: boolean }[],
  uploadRejectNext: false,
};

vi.mock("@/lib/partner-portfolio-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/partner-portfolio-api")>();
  return {
    ...actual,
    fetchPartnerPortfolio: vi.fn(async () => [...portfolioState.items]),
    uploadPartnerPortfolioFile: vi.fn(async () => {
      if (portfolioState.uploadRejectNext) {
        portfolioState.uploadRejectNext = false;
        return { ok: false as const, error: "Неверный тип файла", status: 400 };
      }
      const id = `p-${portfolioState.items.length + 1}`;
      const item = { id, imageUrl: `https://cdn.test/${id}.jpg` };
      portfolioState.items.push(item);
      return { ok: true as const, item };
    }),
    setPartnerPortfolioMain: vi.fn(async (id: string) => {
      const idx = portfolioState.items.findIndex((x) => x.id === id);
      if (idx < 0) return { ok: false as const, error: "not found" };
      const [picked] = portfolioState.items.splice(idx, 1);
      portfolioState.items.unshift(picked);
      return { ok: true as const };
    }),
    deletePartnerPortfolioItem: vi.fn(async (id: string) => {
      portfolioState.items = portfolioState.items.filter((x) => x.id !== id);
      return { ok: true as const };
    }),
  };
});

vi.mock("@/lib/partner-logo-upload", () => ({
  PARTNER_LOGO_ACCEPT: "image/jpeg,image/png,image/webp",
  uploadPartnerLogoImage: vi.fn(async (file: File) => ({
    ok: true as const,
    url: `https://cdn.test/logo-${file.name}`,
  })),
}));

function baseDraft(): ProfileDraft {
  return {
    displayName: "Мастер",
    catalogCity: "Краснодар",
    city: "Краснодар",
    description: "",
    partnerType: "MASTER",
    specializations: [],
    storeCategories: [],
    organizationName: "",
    branchAddress: "",
    website: "",
    telegram: "",
    publicEmail: "",
    publicPhone: "",
    catalogPublicName: "Мастер",
    showFullName: false,
    catalogImageUrl: "",
    productCategoryIds: [],
    serviceSpecializationIds: ["tiles"],
    navigatorStageIds: [],
    primaryDirection: null,
    partnerSearchOptIn: false,
    partnerWorkMode: "",
    areas: [],
    partnershipContactName: "",
    partnershipContactPhone: "",
    partnershipContactEmail: "",
    partnerActivities: [],
    tagline: "",
    experience: "",
    team: "",
    segment: "",
    brands: [],
    partnerWorkingHours: "",
    partnerPublicTerms: normalizePartnerPublicTerms(null),
  };
}

function renderStep(draft: ProfileDraft, onChange = vi.fn()) {
  return render(
    <WorkingProfilePartnerPublicStep
      draft={draft}
      role="specialist"
      partnerType="MASTER"
      onChange={onChange}
    />,
  );
}

describe("WorkingProfilePartnerPublicStep portfolio and logo", () => {
  beforeEach(() => {
    portfolioState.items = [];
    portfolioState.uploadRejectNext = false;
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows empty portfolio state", async () => {
    renderStep(baseDraft());
    expect(await screen.findByTestId("wpp-portfolio-empty")).toHaveTextContent(
      "Пока нет фото",
    );
  });

  it("uploads three photos and updates preview cover", async () => {
    const user = userEvent.setup();
    renderStep(baseDraft());
    const input = document.querySelector(
      '[data-testid="wpp-portfolio-add"] input',
    ) as HTMLInputElement;
    const file = new File(["a"], "a.jpg", { type: "image/jpeg" });
    await user.upload(input, [file, file, file]);
    await waitFor(() => expect(screen.getAllByTestId("wpp-portfolio-item")).toHaveLength(3));
    const preview = screen.getByTestId("partner-wizard-public-preview-card");
    expect(preview.getAttribute("data-cover")).toContain("p-1");
    expect(preview.getAttribute("data-cover-count")).toBe("3");
  });

  it("sets another photo as main", async () => {
    const user = userEvent.setup();
    renderStep(baseDraft());
    const input = document.querySelector(
      '[data-testid="wpp-portfolio-add"] input',
    ) as HTMLInputElement;
    await user.upload(input, [
      new File(["1"], "1.jpg", { type: "image/jpeg" }),
      new File(["2"], "2.jpg", { type: "image/jpeg" }),
    ]);
    await waitFor(() => expect(screen.getAllByTestId("wpp-portfolio-item")).toHaveLength(2));
    await user.click(screen.getByTestId("wpp-portfolio-main-p-2"));
    await waitFor(() => {
      const preview = screen.getByTestId("partner-wizard-public-preview-card");
      expect(preview.getAttribute("data-cover")).toContain("p-2");
    });
  });

  it("removes a photo without confirm", async () => {
    const user = userEvent.setup();
    renderStep(baseDraft());
    const input = document.querySelector(
      '[data-testid="wpp-portfolio-add"] input',
    ) as HTMLInputElement;
    await user.upload(input, [new File(["1"], "1.jpg", { type: "image/jpeg" })]);
    await waitFor(() => screen.getByTestId("wpp-portfolio-item"));
    await user.click(screen.getByTestId("wpp-portfolio-remove-p-1"));
    await waitFor(() => expect(screen.queryByTestId("wpp-portfolio-item")).not.toBeInTheDocument());
  });

  it("shows server error for one failed upload and keeps existing photos", async () => {
    portfolioState.items = [{ id: "keep", imageUrl: "https://cdn.test/keep.jpg" }];
    portfolioState.uploadRejectNext = true;
    renderStep(baseDraft());
    await waitFor(() => expect(screen.getByTestId("wpp-portfolio-item")).toBeInTheDocument());
    const input = document.querySelector(
      '[data-testid="wpp-portfolio-add"] input',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["bad"], "bad.bin", { type: "application/octet-stream" })] },
    });
    expect(await screen.findByTestId("wpp-portfolio-error")).toHaveTextContent("Неверный тип");
    expect(screen.getAllByTestId("wpp-portfolio-item")).toHaveLength(1);
  });

  it("uploads, replaces and removes logo in preview", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = renderStep(baseDraft(), onChange);
    const hidden = document.querySelector(
      '[data-testid="wpp-logo"] input[type="file"]',
    ) as HTMLInputElement;
    await user.upload(hidden, new File(["l"], "logo.png", { type: "image/png" }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const url = onChange.mock.calls.at(-1)?.[0]?.catalogImageUrl as string;
    rerender(
      <WorkingProfilePartnerPublicStep
        draft={{ ...baseDraft(), catalogImageUrl: url }}
        role="specialist"
        partnerType="MASTER"
        onChange={onChange}
      />,
    );
    expect(screen.getByTestId("wpp-logo-thumb")).toBeInTheDocument();
    expect(screen.getByTestId("partner-wizard-public-preview-card").getAttribute("data-logo")).toBe(
      url,
    );
    await user.click(screen.getByTestId("wpp-logo-remove"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ catalogImageUrl: "" }));
  });

  it("hides add tile at 12 photos", async () => {
    portfolioState.items = Array.from({ length: 12 }, (_, i) => ({
      id: `p-${i}`,
      imageUrl: `https://cdn.test/${i}.jpg`,
    }));
    renderStep(baseDraft());
    await waitFor(() => expect(screen.getAllByTestId("wpp-portfolio-item")).toHaveLength(12));
    expect(screen.queryByTestId("wpp-portfolio-add")).not.toBeInTheDocument();
    expect(screen.getByTestId("wpp-portfolio-counter")).toHaveTextContent("12 из 12");
  });
});