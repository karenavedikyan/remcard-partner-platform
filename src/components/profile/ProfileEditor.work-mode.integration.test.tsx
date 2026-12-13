/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileEditor } from "./ProfileEditor";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import { ownerProfileCabinetAccess } from "@/lib/profile-cabinet-access";
import type { ProProfileResponse } from "@/lib/types";

const pushMock = vi.fn();
let mockSearchParams = new URLSearchParams("");

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: pushMock, replace: vi.fn() }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/profile",
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/lib/profile-working-save", () => ({
  persistWorkingProfileDraft: vi.fn(),
  validateWorkingProfileDraft: vi.fn(() => null),
  workingProfileMissingFields: vi.fn(() => []),
  workingProfileCabinetReady: vi.fn(() => true),
  workingProfileComplete: vi.fn(() => true),
}));

vi.mock("@/lib/profile-save", () => ({
  persistProfileDraft: vi.fn(),
  submitProfileForModerationReview: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn().mockResolvedValue({
    notes: [],
    organization: { id: "o1", name: "Shop", branches: [] },
    summary: { totalEmployees: 0, byRole: { MANAGER: 0, SELLER: 0, VIEWER: 0 }, pendingInvites: 0 },
    branches: [],
    myRole: "ORG_OWNER",
    viewer: { userId: "u1", isOrgOwner: true, canManageEmployeesByBranchId: {} },
  }),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
}));

vi.mock("./ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => <div data-testid="profile-repair-path-stub" />,
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn().mockResolvedValue({
    products: [],
    services: [{ kind: "service", id: "doors", label: "Двери" }],
    stages: [],
    path: { stages: [], blocks: [] },
  }),
}));

function masterProfile(): ProProfileResponse {
  return {
    organization: null,
    programs: [],
    user: {
      id: "u1",
      publicId: "RC1",
      displayName: "Мастер",
      city: "Казань",
      specializations: [],
      role: "PRO",
      partnerType: "MASTER",
      description: null,
      catalogStatus: "DRAFT",
      isPublic: false,
      rejectionReason: null,
      catalogDraftPending: false,
      areas: [],
      partnerActivities: [],
    },
    workingProfile: {
      effectiveServiceSpecializationIds: [],
      effectiveProductCategoryIds: [],
      effectiveNavigatorStageIds: [],
    },
    catalogPublication: null,
  } as ProProfileResponse;
}

describe("ProfileEditor specialist directions", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams("section=basics");
    pushMock.mockReset();
  });

  it("renders repair-path picker stub for MASTER on basics", async () => {
    render(
      <CookieConsentProvider>
        <ProfileEditor
          initial={masterProfile()}
          cabinetAccess={ownerProfileCabinetAccess()}
          initialSpecialistR06Gate={{ featureEnabled: true, eligible: true }}
        />
      </CookieConsentProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("profile-repair-path-stub")).toBeInTheDocument());
  });
});