/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DoorColleaguePublicView } from "./DoorColleaguePublicView";
import { assertPublicDoorColleagueGetResponse } from "@/lib/organization-door-colleagues/contract";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import { writeDoorQuoteClientsFlash } from "@/lib/organization-door-quotes/copy";

const fetchPublicMock = vi.fn();
const acceptMock = vi.fn();
const routerPush = vi.fn();

vi.mock("@/lib/organization-door-colleagues/api", () => ({
  fetchPublicDoorColleague: (token: string) => fetchPublicMock(token),
  postOrganizationDoorColleagueAccept: (body: unknown) => acceptMock(body),
  postOrganizationDoorColleagueLink: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush, replace: vi.fn(), back: vi.fn() }),
}));

vi.mock("@/lib/organization-door-quotes/copy", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/organization-door-quotes/copy")>();
  return {
    ...actual,
    writeDoorQuoteClientsFlash: vi.fn(),
  };
});

function sessionFixture(): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2100" }],
    step: 4,
    cur: 0,
    modelId: null,
    prices: {},
    pricesFor: null,
    disc: "",
    share: true,
    obj: { client: "", phone: "", address: "" },
    manual: { on: false, name: "", maker: "" },
    variants: [],
    vi: 0,
    calcMode: "install_only",
  };
}

describe("door colleague public page", () => {
  afterEach(() => {
    cleanup();
    fetchPublicMock.mockReset();
    acceptMock.mockReset();
    routerPush.mockReset();
  });

  it("показывает отправителя и принимает расчёт в кабинет", async () => {
    const payload = assertPublicDoorColleagueGetResponse({
      from: { name: "ООО Ремдвери" },
      title: "Двери и проёмы",
      meta: "2 проёма",
      total: 54900,
      showPrices: true,
      state: sessionFixture(),
    });
    fetchPublicMock.mockResolvedValue(payload);
    acceptMock.mockResolvedValue({
      item: {
        id: "dq-in",
        client: "",
        phone: "",
        title: "Двери и проёмы",
        meta: "2 проёма",
        total: 54900,
        noCalc: false,
        status: "incoming",
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        archivedAt: null,
        deletedAt: null,
        purgeAt: null,
        daysLeft: null,
        author: null,
        responsible: null,
        docs: { kp: false, buy: false, task: false },
      },
    });

    const user = userEvent.setup();
    render(<DoorColleaguePublicView token="tok-peer" />);

    await waitFor(() =>
      expect(screen.queryByTestId("door-colleague-public-loading")).not.toBeInTheDocument(),
    );

    expect(screen.getByTestId("door-colleague-public-from")).toHaveTextContent("ООО Ремдвери");
    expect(screen.getByTestId("door-colleague-public-title")).toHaveTextContent("Двери и проёмы");
    expect(screen.getByTestId("door-colleague-accept")).toBeInTheDocument();

    await user.click(screen.getByTestId("door-colleague-accept"));
    await waitFor(() => expect(acceptMock).toHaveBeenCalledWith({ token: "tok-peer" }));
    expect(writeDoorQuoteClientsFlash).toHaveBeenCalled();
    expect(routerPush).toHaveBeenCalledWith("/clients?tab=quotes");
  });
});