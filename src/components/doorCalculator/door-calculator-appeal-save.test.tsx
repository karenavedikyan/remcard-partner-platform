// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import { buildDoorQuoteSaveBody } from "@/lib/organization-door-quotes/wizard-state";
import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import { doorCalculatorAppealCalcOpenHref } from "@/lib/door-calculator/appeal-calc-open-href";
import {
  readDoorQuoteBoundAppealId,
  writeDoorQuoteBoundAppealId,
} from "@/lib/organization-door-quotes/quote-appeal-session";
import { ReceivingAppealDoorCalcCard } from "@/components/clients/receiving/ReceivingAppealDoorCalcCard";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";

const sessionPayload = {
  step: 4,
  obj: { client: "Игорь Савченко", phone: "", address: "" },
  openings: [{ id: 1, room: "Комната", width: 800, height: 2000 }],
} as unknown as DoorWizardSessionPayload;

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), back: vi.fn() }),
}));

const ownerUser: AuthUser = {
  id: "owner-1",
  displayName: "Владелец",
  role: "PRO",
  partnerType: "STORE",
  partnerActivities: ["STORE"],
  city: null,
  specializations: [],
  storeCategories: ["doors"],
};

const ownerPro: ProContextSnapshot = {
  role: "ORG_OWNER",
  organization: { id: "org-1", name: "Магазин", partnerType: "STORE", storeCategories: ["doors"] },
  branches: [],
  activeBranch: null,
};

beforeEach(() => {
  pushMock.mockClear();
  sessionStorage.clear();
});

describe("door calculator appealId", () => {
  it("buildDoorQuoteSaveBody includes appealId for draft and sent saves", () => {
    const draft = buildDoorQuoteSaveBody({
      appealId: "appeal-2408",
      session: sessionPayload,
      grandTotal: 10_000,
      sent: false,
      draft: true,
    });
    expect(draft.appealId).toBe("appeal-2408");

    const sent = buildDoorQuoteSaveBody({
      appealId: "appeal-2408",
      session: sessionPayload,
      grandTotal: 10_000,
      sent: true,
    });
    expect(sent.appealId).toBe("appeal-2408");
  });

  it("persists appealId in session storage across reload", () => {
    writeDoorQuoteBoundAppealId("appeal-2408");
    expect(readDoorQuoteBoundAppealId()).toBe("appeal-2408");
  });

  it("ca-calc-new opens calculator with appealId query", async () => {
    const user = userEvent.setup();
    render(
      <CabinetPresentationProvider value={cabinetPresentationFixture(ownerUser, ownerPro)}>
        <ReceivingAppealDoorCalcCard appealId="appeal-2408" clientName="Игорь Савченко" />
      </CabinetPresentationProvider>,
    );
    await user.click(screen.getByTestId("ca-calc-new"));
    expect(pushMock).toHaveBeenCalledWith(
      doorCalculatorAppealCalcOpenHref("appeal-2408", "Игорь Савченко"),
    );
    const href = pushMock.mock.calls[0]?.[0] as string;
    expect(href).toContain("appealId=appeal-2408");
    expect(href).toContain("new=1");
  });
});