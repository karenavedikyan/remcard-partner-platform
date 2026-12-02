import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PartnersHub } from "./PartnersHub";
import type { Partnership } from "@/lib/types";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: async () => ({ products: [], services: [], stages: [] }),
}));
vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn(),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
}));
import { remcardFetch } from "@/lib/api-client";

const ME = "me";

function row(
  id: string,
  counterparty: string,
  direction: "incoming" | "outgoing",
  extra: Partial<{ reverseStatus: string | null }> = {},
): Partnership {
  const incoming = direction === "incoming";
  return {
    id, status: "ACTIVE", initiatedBy: ME, note: null, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
    storeUserId: incoming ? ME : counterparty, proUserId: incoming ? counterparty : ME,
    terms: [{ id: `${id}-t`, category: "doors", categoryLabel: "Двери", storePercent: 10, isExcluded: false }],
    storeUser: { id: incoming ? ME : counterparty, displayName: incoming ? "Мы" : `Партнёр ${counterparty}`, organizationName: incoming ? "Мы" : `Партнёр ${counterparty}`, partnerType: "COMPANY", city: "Москва" },
    proUser: { id: incoming ? counterparty : ME, displayName: incoming ? `Партнёр ${counterparty}` : "Мы", organizationName: incoming ? `Партнёр ${counterparty}` : "Мы", partnerType: "COMPANY", city: "Москва" },
    directionInfo: {
      direction, issuerUserId: incoming ? counterparty : ME, receiverUserId: incoming ? ME : counterparty,
      legacyInverted: false, counterpartyUserId: counterparty, reversePartnershipId: null,
      reverseStatus: extra.reverseStatus ?? null,
    },
  } as unknown as Partnership;
}

function mockList(rows: Partnership[]) {
  vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
    if (path.includes("/api/partnership/list")) {
      return { partnerships: rows, listCounts: { active: rows.length, archive: 0, hidden: 0 } };
    }
    if (path.includes("certificate-policy")) throw new Error("policy not needed");
    if (path.includes("/api/pro/profile")) return { user: { id: ME, displayName: "Я", partnerType: "COMPANY" } };
    throw new Error(`unexpected fetch ${path}`);
  });
}

function mount(audience: "business-company-r04" | "specialist-r04" | "agent-r04") {
  return render(
    <PartnersHub
      meId={ME}
      initialProfile={{ user: { id: ME, displayName: "Я", partnerType: "COMPANY" } } as never}
      variant="agent-r04"
      agentPresentation="overview"
      partnersAudience={audience}
    />,
  );
}

beforeEach(() => {
  vi.mocked(remcardFetch).mockReset();
});

describe("PartnersHub direction tabs", () => {
  it("splits rows by direction, labels the tabs without counts and shows a direction badge on each row", async () => {
    mockList([row("in-1", "A", "incoming"), row("in-2", "B", "incoming"), row("out-1", "A", "outgoing")]);
    mount("business-company-r04");
    const tabs = await screen.findByTestId("partner-direction-tabs");
    expect(within(tabs).getByTestId("partner-direction-tab-incoming").textContent).toBe("Нас рекомендуют");
    expect(within(tabs).getByTestId("partner-direction-tab-outgoing").textContent).toBe("Мы рекомендуем");
    await waitFor(() => expect(screen.getAllByTestId("partner-row-direction").length).toBeGreaterThan(0));
    const incomingBadges = screen.getAllByTestId("partner-row-direction");
    expect(incomingBadges.every((badge) => badge.getAttribute("data-direction-glyph") === "↓")).toBe(true);
    await userEvent.click(screen.getByTestId("partner-direction-tab-outgoing"));
    await waitFor(() => {
      const badges = screen.getAllByTestId("partner-row-direction");
      expect(badges.every((badge) => badge.getAttribute("data-direction-glyph") === "↑")).toBe(true);
    });
  });

  it("uses the specialist wording", async () => {
    mockList([row("in-1", "A", "incoming")]);
    mount("specialist-r04");
    const tabs = await screen.findByTestId("partner-direction-tabs");
    expect(within(tabs).getByTestId("partner-direction-tab-incoming")).toHaveTextContent("Меня рекомендуют");
    expect(within(tabs).getByTestId("partner-direction-tab-outgoing")).toHaveTextContent("Я рекомендую");
  });

  it("shows no direction tabs for an agent", async () => {
    mockList([row("out-1", "A", "outgoing")]);
    mount("agent-r04");
    await screen.findByTestId("agent-active-collection");
    expect(screen.queryByTestId("partner-direction-tabs")).toBeNull();
  });
  it("opens invite from a search cooperation line without a direction switcher", async () => {
    mockList([]);
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.includes("/api/partnership/list")) {
        return { partnerships: [], listCounts: { active: 0, archive: 0, hidden: 0 } };
      }
      if (path.includes("/api/partnership/search")) {
        return {
          partners: [
            {
              id: "A",
              displayName: "Партнёр A",
              city: "Москва",
              photoUrl: null,
              description: null,
              specializations: [],
              badges: [],
              storeCategories: ["doors"],
              branches: [],
              rating: null,
              ratingCount: 0,
              partnershipStatus: null,
              partnerType: "COMPANY",
              canReceiveCertificates: true,
              partnershipDirections: { outgoing: null, incoming: null },
            },
          ],
          nextCursor: null,
        };
      }
      if (path.includes("certificate-policy")) {
        return {
          general: {
            effective: {
              validityDays: 30,
              purchaseLimit: 1,
              minimumPurchaseAmount: null,
              promotionsCompatible: false,
              exclusionsText: null,
            },
          },
        };
      }
      if (path.includes("/api/pro/profile")) {
        return {
          user: {
            id: ME,
            displayName: "Я",
            partnerType: "COMPANY",
            partnerActivities: ["COMPANY"],
            storeCategories: ["doors"],
          },
          organization: { id: "org", name: "Мы", catalogStatus: "APPROVED" },
        };
      }
      if (path.includes("taxonomy")) return { products: [], services: [], stages: [] };
      throw new Error(`unexpected fetch ${path}`);
    });
    render(
      <PartnersHub
        meId={ME}
        initialProfile={
          {
            user: {
              id: ME,
              displayName: "Я",
              partnerType: "COMPANY",
              partnerActivities: ["COMPANY"],
              storeCategories: ["doors"],
            },
            organization: { id: "org", name: "Мы", catalogStatus: "APPROVED" },
          } as never
        }
        variant="agent-r04"
        agentModalSurface="find"
        forcedTab="find"
        partnersAudience="business-company-r04"
      />,
    );
    expect(await screen.findByTestId("partner-cooperation-start-incoming")).toHaveTextContent("Пригласить");
    expect(screen.getByTestId("partner-cooperation-start-outgoing")).toHaveTextContent("Рекомендовать");
    await userEvent.click(screen.getByTestId("partner-cooperation-start-incoming"));
    expect(await screen.findByTestId("partner-invite-direction-context")).toHaveTextContent(
      'Клиенты «Партнёр A» → «Мы»',
    );
    expect(screen.queryByTestId("partner-invite-direction")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("sends the displayed version with accept so a stale click cannot accept a changed offer", async () => {
    const invited = { ...row("in-1", "A", "incoming"), status: "INVITED", initiatedBy: "A", updatedAt: "2026-02-03T04:05:06.789Z" } as Partnership;
    const calls: Array<{ path: string; init?: { method?: string; body?: unknown } }> = [];
    vi.mocked(remcardFetch).mockImplementation(async (path: string, init?: { method?: string; body?: unknown }) => {
      calls.push({ path, init });
      if (path.includes("/api/partnership/list")) return { partnerships: [invited], listCounts: { active: 1, archive: 0, hidden: 0 } };
      if (path === "/api/partnership/in-1" && init?.method === "PATCH") return { ok: true };
      if (path.includes("certificate-policy")) throw new Error("policy not needed");
      if (path.includes("/api/pro/profile")) return { user: { id: ME, displayName: "Я", partnerType: "COMPANY" } };
      throw new Error(`unexpected fetch ${path}`);
    });
    mount("business-company-r04");
    const accept = (await screen.findAllByTestId("partner-action-accept"))[0]!;
    await userEvent.click(accept);
    await waitFor(() => expect(calls.some((c) => c.init?.method === "PATCH")).toBe(true));
    const patch = calls.find((c) => c.init?.method === "PATCH")!;
    expect(patch.init?.body).toEqual({ action: "accept", expectedUpdatedAt: "2026-02-03T04:05:06.789Z" });
  });
});
