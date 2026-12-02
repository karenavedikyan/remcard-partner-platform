import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PartnerLinkInvitePanel } from "./PartnerLinkInvitePanel";
import type { ProProfileResponse } from "@/lib/types";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  RemcardApiError: class extends Error {},
}));

function profileWithoutDirections(): ProProfileResponse {
  return {
    user: {
      id: "owner-1",
      publicId: "RC1",
      displayName: "Аурум",
      city: "Краснодар",
      specializations: [],
      role: "PRO",
      partnerType: "STORE",
      description: null,
      catalogStatus: "APPROVED",
      isPublic: true,
      rejectionReason: null,
      badges: [],
      photoUrl: null,
      storeCategories: [],
      areas: [],
      website: null,
      telegram: null,
      whatsapp: null,
      instagram: null,
      vk: null,
      max: null,
      yandex: null,
      publicEmail: null,
      publicPhone: null,
      showFullName: true,
    },
    organization: {
      id: "org-1",
      name: "Аурум Дорс",
      catalogStatus: "APPROVED",
      partnerType: "STORE",
      branchCount: 1,
    },
    workingProfile: {
      productCategoryIds: [],
      serviceSpecializationIds: [],
      navigatorStageIds: [],
      primaryDirection: null,
      effectiveProductCategoryIds: [],
      effectiveServiceSpecializationIds: [],
      partnerSearchVisible: false,
      partnerSearchOptIn: false,
      partnerSearchOptInExplicit: false,
      workingDirectionsTouched: false,
      partnerWorkMode: null,
      areas: [],
      partnershipContactName: null,
      partnershipContactPhone: null,
      partnershipContactEmail: null,
    },
    programs: [],
  };
}

function profileWithWorkingDirections(): ProProfileResponse {
  const base = profileWithoutDirections();
  return {
    ...base,
    workingProfile: {
      ...base.workingProfile!,
      productCategoryIds: ["doors", "flooring"],
      effectiveProductCategoryIds: ["doors", "flooring"],
    },
  };
}

describe("PartnerLinkInvitePanel working directions gate", () => {
  it("blocks invite creation without working directions and offers profile CTA", async () => {
    const user = userEvent.setup();
    remcardFetch.mockResolvedValue({
      active: { items: [], nextCursor: null },
      archive: { items: [], nextCursor: null },
      activeLimit: 50,
    });

    render(
      <PartnerLinkInvitePanel
        meProfile={profileWithoutDirections()}
        wizard
        showSectionTitle={false}
      />,
    );

    await user.type(screen.getByLabelText(/Имя или название партнёра/i), "Партнёр");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /Предполагаемый тип партнёра/i }),
      "MASTER",
    );
    await user.click(screen.getByRole("button", { name: /Далее: сообщение/i }));
    await user.click(screen.getByRole("button", { name: /Далее: проверить/i }));

    expect(await screen.findByTestId("link-invite-terms-empty")).toHaveTextContent(
      /Заполните направления работы в профиле/,
    );
    expect(screen.getByRole("button", { name: "Открыть профиль" })).toBeInTheDocument();
    expect(screen.queryByText(/Подтверждаю общие условия/i)).toBeNull();
    expect(screen.getByRole("button", { name: /Создать приглашение/i })).toBeDisabled();
  });

  it("shows one percent row per working direction category", async () => {
    const user = userEvent.setup();
    remcardFetch.mockResolvedValue({
      active: { items: [], nextCursor: null },
      archive: { items: [], nextCursor: null },
      activeLimit: 50,
    });

    render(
      <PartnerLinkInvitePanel
        meProfile={profileWithWorkingDirections()}
        wizard
        showSectionTitle={false}
      />,
    );

    await user.type(screen.getByLabelText(/Имя или название партнёра/i), "Партнёр");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /Предполагаемый тип партнёра/i }),
      "AGENT",
    );
    await user.click(screen.getByRole("button", { name: /Далее: сообщение/i }));
    await user.click(screen.getByRole("button", { name: /Далее: проверить/i }));

    expect(await screen.findByTestId("link-invite-category-doors")).toBeInTheDocument();
    expect(screen.getByTestId("link-invite-category-flooring")).toBeInTheDocument();
    expect(screen.queryByTestId("link-invite-terms-empty")).toBeNull();
  });

  it("prefers tradeTermCategories from inviterBusinessSide over empty storeCategories", async () => {
    const user = userEvent.setup();
    remcardFetch.mockResolvedValue({
      active: { items: [], nextCursor: null },
      archive: { items: [], nextCursor: null },
      activeLimit: 50,
      inviterBusinessSide: {
        principalUserId: "owner-pro",
        partnerType: "STORE",
        storeCategories: [],
        specializations: [],
        tradeTermCategories: ["doors", "flooring"],
      },
    });

    render(
      <PartnerLinkInvitePanel
        meProfile={profileWithoutDirections()}
        wizard
        showSectionTitle={false}
      />,
    );

    await waitFor(() => expect(remcardFetch).toHaveBeenCalled());
    await user.type(screen.getByLabelText(/Имя или название партнёра/i), "Test");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /Предполагаемый тип партнёра/i }),
      "MASTER",
    );
    await user.click(screen.getByRole("button", { name: /Далее: сообщение/i }));
    await user.click(screen.getByRole("button", { name: /Далее: проверить/i }));

    expect(await screen.findByTestId("link-invite-category-doors")).toBeInTheDocument();
    expect(screen.getByTestId("link-invite-category-flooring")).toBeInTheDocument();
  });
});
