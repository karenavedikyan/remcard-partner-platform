import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileDirectionsPicker } from "./ProfileDirectionsPicker";
import {
  partnerTaxonomyResponseFromContract,
  PARTNER_TAXONOMY_CONTRACT,
  type PartnerTaxonomyContractWire,
} from "@/test-data/repair-path/partner-taxonomy-fixture";

const OWN_CONFIRMED = "own-9d955e12-aaaa-4bbb-cccc-ddddeeee0001";
const OWN_PENDING = "own-5eb27d00-bbbb-4ccc-dddd-eeeeffff0002";

function specialistBackendTaxonomy() {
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

describe("ProfileDirectionsPicker (backend-shaped specialist profile)", () => {
  it("counts three selections without raw own- ids in the picker UI", async () => {
    const taxonomy = specialistBackendTaxonomy();
    const loadTaxonomy = vi.fn(async () => taxonomy);
    const { container } = render(
      <ProfileDirectionsPicker
        specialistMode
        omitNavigatorStagesAndPrimary
        productCategoryIds={[]}
        serviceSpecializationIds={["electrical", OWN_CONFIRMED, OWN_PENDING]}
        navigatorStageIds={[]}
        primaryDirection={null}
        ownDirections={[
          {
            id: OWN_PENDING,
            kind: "SERVICE",
            name: "Монтаж фонтанов",
            status: "pending",
            stageId: null,
          },
        ]}
        loadTaxonomy={loadTaxonomy}
        onChangeProducts={vi.fn()}
        onChangeServices={vi.fn()}
        onChangeStages={vi.fn()}
        onChangePrimary={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/^Выбрано: 3/);
    });

    const picked = container.querySelector(".rm-picked");
    expect(picked).toBeTruthy();
    const tagLabels = [...(picked?.querySelectorAll(".rm-tag") ?? [])].map((el) => el.textContent ?? "");
    expect(tagLabels).toHaveLength(3);
    expect(tagLabels.join(" ")).toMatch(/Электрик/);
    expect(tagLabels.join(" ")).toMatch(/Монтаж купелей и бань/);
    expect(tagLabels.join(" ")).toMatch(/Монтаж фонтанов/);
    expect(tagLabels.join(" ")).toMatch(/на проверке/);
    expect(container.textContent).not.toMatch(/own-/);
  });
});