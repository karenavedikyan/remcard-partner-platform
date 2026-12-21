import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import { CabinetVariantProvider } from "@/lib/cabinet-variants/useCabinetVariant";
import type { ProProfileResponse } from "@/lib/types";
import { ProfileCabinetVariantSection } from "./ProfileCabinetVariantSection";

const persistMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/cabinet-variants/persist", () => ({
  persistCabinetVariantOverride: persistMock,
}));

function masterProfile(
  cabinetVariantOverride: string | null = null,
): ProProfileResponse {
  return {
    organization: null,
    programs: [],
    user: {
      id: "u1",
      publicId: "RC1",
      displayName: "Иван",
      city: "Москва",
      specializations: ["doors"],
      role: "PRO",
      partnerType: "MASTER",
      partnerActivities: ["SERVICE"],
      description: null,
      catalogStatus: "PENDING",
      isPublic: false,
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
      showFullName: false,
      cabinetVariantOverride,
    },
  };
}

function renderSection(
  profile: ProProfileResponse,
  onProfileUpdated = vi.fn(),
) {
  return render(
    <CabinetVariantProvider
      initialPartnerType={profile.user.partnerType}
      initialSpecializations={profile.user.specializations}
      initialOverride={profile.user.cabinetVariantOverride ?? null}
    >
      <ProfileCabinetVariantSection profile={profile} onProfileUpdated={onProfileUpdated} />
    </CabinetVariantProvider>,
  );
}

describe("ProfileCabinetVariantSection", () => {
  afterEach(() => {
    persistMock.mockReset();
  });

  it("saves selected variant via PUT /api/pro/cabinet-variant", async () => {
    const user = userEvent.setup();
    const onProfileUpdated = vi.fn();
    persistMock.mockResolvedValue({ cabinetVariantOverride: "c3" });

    renderSection(masterProfile(), onProfileUpdated);

    await user.click(screen.getByLabelText(/С-3 · Работы на объекте/));

    await waitFor(() => {
      expect(persistMock).toHaveBeenCalledWith("c3");
    });
    expect(onProfileUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        user: expect.objectContaining({ cabinetVariantOverride: "c3" }),
      }),
    );
  });

  it("shows network error and keeps previous selection", async () => {
    const user = userEvent.setup();
    persistMock.mockRejectedValue(new RemcardApiError(503, "Сервер недоступен"));

    renderSection(masterProfile());

    await user.click(screen.getByLabelText(/С-4 · Проект и документы/));

    expect(await screen.findByRole("alert")).toHaveTextContent("Сервер недоступен");
    expect(screen.getByLabelText(/Автоматически/i)).toBeChecked();
  });

  it("dispatches cabinet refresh event after successful save", async () => {
    const user = userEvent.setup();
    persistMock.mockResolvedValue({ cabinetVariantOverride: null });
    const listener = vi.fn();
    window.addEventListener("remcard:cabinet-presentation-changed", listener);

    renderSection(masterProfile("c2"));
    await user.click(screen.getByLabelText(/Автоматически/i));

    await waitFor(() => {
      expect(listener).toHaveBeenCalled();
    });
    window.removeEventListener("remcard:cabinet-presentation-changed", listener);
  });

  it("shows effective automatic variant while override is null", async () => {
    renderSection(masterProfile(null));
    await act(async () => {});
    expect(screen.getByTestId("cabinet-variant-effective")).toHaveTextContent("С-2");
  });
});