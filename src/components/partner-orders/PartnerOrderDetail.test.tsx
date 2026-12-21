import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import { partnerOrderFixtureC3 } from "@/lib/partner-orders/fixtures";
import { REPAIR_PROJECTS_PURCHASES_HREF } from "@/lib/repair-projects/routes";
import { PartnerOrderDetail } from "./PartnerOrderDetail";

describe("PartnerOrderDetail", () => {
  beforeEach(() => {
    cleanup();
  });

  it("c3 на шаге «Материалы» показывает ссылку на заявку", () => {
    render(
      <PartnerOrderDetail
        variant={CABINET_VARIANTS.c3}
        order={partnerOrderFixtureC3({ stageIndex: 2 })}
        onBack={() => undefined}
        onAdvance={() => undefined}
        onRetreat={() => undefined}
        onClose={() => undefined}
      />,
    );
    const link = screen.getByTestId("partner-order-materials-link");
    expect(link).toHaveAttribute("href", REPAIR_PROJECTS_PURCHASES_HREF);
  });

  it("c3 на шаге КП не показывает ссылку на материалы", () => {
    render(
      <PartnerOrderDetail
        variant={CABINET_VARIANTS.c3}
        order={partnerOrderFixtureC3({ stageIndex: 1 })}
        onBack={() => undefined}
        onAdvance={() => undefined}
        onRetreat={() => undefined}
        onClose={() => undefined}
      />,
    );
    expect(screen.queryByTestId("partner-order-materials-link")).not.toBeInTheDocument();
  });
});