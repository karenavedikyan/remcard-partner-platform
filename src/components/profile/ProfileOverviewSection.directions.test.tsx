import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileOverviewSection } from "./ProfileOverviewSection";
import { ProfileCabinetAccessProvider } from "./ProfileCabinetAccessContext";
import { ownerProfileCabinetAccess } from "@/lib/profile-cabinet-access";
import type { PartnerTaxonomyResponse, ProProfileResponse } from "@/lib/types";
import {
  partnerTaxonomyResponseFromContract,
  PARTNER_TAXONOMY_CONTRACT,
  type PartnerTaxonomyContractWire,
} from "@/test-data/repair-path/partner-taxonomy-fixture";
import { fetchPartnerTaxonomy } from "@/lib/partner-taxonomy";

vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn().mockRejectedValue(new Error("no employees fetch in test")),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(),
}));

const OWN_CONFIRMED = "own-9d955e12-aaaa-4bbb-cccc-ddddeeee0001";
const OWN_PENDING = "own-5eb27d00-bbbb-4ccc-dddd-eeeeffff0002";

function specialistBackendTaxonomy(): PartnerTaxonomyResponse {
  const wire: PartnerTaxonomyContractWire = {
    ...PARTNER_TAXONOMY_CONTRACT,
    services: [
      ...PARTNER_TAXONOMY_CONTRACT.services,
      {
        kind: "service",
        id: OWN_CONFIRMED,
        label: "Монтаж купелей и бань",
        stageIds: ["L1-7"],
        allStages: false,
        blockId: "svc-engineering",
        keywords: "купели бани",
        offered: true,
      },
    ],
    path: {
      ...PARTNER_TAXONOMY_CONTRACT.path,
      serviceBlocks: PARTNER_TAXONOMY_CONTRACT.path.serviceBlocks.map((block) =>
        block.id === "svc-engineering"
          ? { ...block, itemIds: [...block.itemIds, OWN_CONFIRMED] }
          : block,
      ),
    },
  };
  return partnerTaxonomyResponseFromContract(wire);
}

const specialistProfile: ProProfileResponse = {
  organization: null,
  programs: [],
  ownDirections: [
    {
      id: OWN_PENDING,
      kind: "SERVICE",
      name: "Монтаж фонтанов",
      status: "pending",
      stageId: null,
    },
  ],
  workingProfile: {
    productCategoryIds: [],
    serviceSpecializationIds: ["electrical", OWN_CONFIRMED, OWN_PENDING],
    navigatorStageIds: [],
    primaryDirection: null,
    effectiveProductCategoryIds: [],
    effectiveServiceSpecializationIds: ["electrical", OWN_CONFIRMED, OWN_PENDING],
    effectiveNavigatorStageIds: [],
    partnerSearchVisible: true,
    partnerSearchOptIn: true,
    partnerSearchOptInExplicit: true,
    workingDirectionsTouched: true,
    partnerWorkMode: "BOTH",
    areas: [],
    partnershipContactName: null,
    partnershipContactPhone: null,
    partnershipContactEmail: null,
  },
  user: {
    id: "u-spec",
    publicId: "RC-S",
    displayName: "Специалист",
    city: "Москва",
    specializations: [],
    role: "PRO",
    partnerType: "MASTER",
    description: null,
    catalogStatus: "DRAFT",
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
  },
};

describe("ProfileOverviewSection directions (delayed taxonomy)", () => {
  it("hides legacy labels until taxonomy loads, then shows three service chips", async () => {
    const taxonomy = specialistBackendTaxonomy();
    let resolveTaxonomy!: (value: PartnerTaxonomyResponse) => void;
    const taxonomyPromise = new Promise<PartnerTaxonomyResponse>((resolve) => {
      resolveTaxonomy = resolve;
    });
    vi.mocked(fetchPartnerTaxonomy).mockReturnValue(taxonomyPromise);

    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileOverviewSection profile={specialistProfile} onNavigateSection={() => {}} />
      </ProfileCabinetAccessProvider>,
    );

    const directionsLabel = screen.getByText("Направления");
    const directionsDd = directionsLabel.closest("div")?.querySelector("dd");
    expect(directionsDd).toBeTruthy();
    expect(directionsDd?.textContent ?? "").not.toMatch(/Категория/);
    expect(directionsDd?.textContent ?? "").not.toMatch(/Электрика/);
    expect(directionsDd?.textContent ?? "").not.toMatch(/Пока не указаны/);

    resolveTaxonomy(taxonomy);

    await waitFor(() => {
      expect(screen.getByText("Услуга: Электрик")).toBeInTheDocument();
    });

    expect(screen.getByText("Услуга: Монтаж купелей и бань")).toBeInTheDocument();
    expect(screen.getByText(/Услуга: Монтаж фонтанов/)).toHaveTextContent(/на проверке/);
    expect(screen.queryByText(/Услуга: Категория/)).toBeNull();

    const chips = directionsDd?.querySelectorAll("li") ?? [];
    expect(chips).toHaveLength(3);
  });
});