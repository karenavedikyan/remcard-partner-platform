import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  PartnerSearchResultCard,
  searchResultCoverTone,
  searchResultDirectionLabels,
  searchResultMonogram,
  searchResultTypeLabel,
} from "./PartnerSearchResultCard";
import type { PartnerSearchResult } from "@/lib/types";

vi.mock("@/components/partners/PartnerSearchResultCardFacts", () => ({
  PartnerSearchResultCardFacts: ({ partnerUserId }: { partnerUserId: string }) => (
    <div data-testid="agent-inline-terms">{partnerUserId}</div>
  ),
}));

const cssPath = path.join(__dirname, "PartnerSearchResultCard.module.css");
const css = readFileSync(cssPath, "utf8");

const partner = (overrides: Partial<PartnerSearchResult> = {}): PartnerSearchResult => ({
  id: "p-1",
  displayName: "Студия света",
  city: "Краснодар",
  photoUrl: null,
  description: null,
  specializations: [],
  badges: [],
  storeCategories: [],
  branches: [],
  rating: null,
  ratingCount: 0,
  partnershipStatus: null,
  partnerType: "STORE",
  partnerTypeLabel: "Магазин",
  workingProductLabels: ["Свет", "Розетки"],
  workingServiceLabels: [],
  workingStageLabels: ["Чистовая отделка"],
  ...overrides,
});

describe("PartnerSearchResultCard P5b presentation", () => {
  it("scopes pc-card layout with identity/chips/facts/foot and ≥44px targets", () => {
    expect(css).toContain(".pcCard");
    expect(css).toContain(".pcHead");
    expect(css).toContain(".pcChips");
    expect(css).toContain(".pcFacts");
    expect(css).toContain(".pcFoot");
    expect(css).toContain(".pcProfileLink");
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).toMatch(/\.pcProfileLink\s*\{[^}]*min-height:\s*44px;/s);
    expect(css).toMatch(/\.pcFoot\s*:global\(button\)\s*\{[^}]*min-height:\s*44px;/s);
    expect(css).toMatch(/@media\s*\(max-width:\s*560px\)/);
    expect(css).not.toMatch(/\.pcCard[^}]*!important/s);
  });

  it("maps canonical type, cover tone, monogram and real direction labels", () => {
    expect(searchResultTypeLabel(partner())).toBe("Магазин");
    expect(searchResultCoverTone(partner())).toBe("store");
    expect(searchResultCoverTone(partner({ partnerTypeLabel: null, partnerType: "MASTER" }))).toBe(
      "specialist",
    );
    expect(searchResultMonogram("Студия света")).toBe("СС");
    expect(searchResultDirectionLabels(partner())).toEqual([
      "Свет",
      "Розетки",
      "Чистовая отделка",
    ]);
    expect(
      searchResultDirectionLabels(
        partner({
          workingProductLabels: [],
          workingServiceLabels: [],
          workingStageLabels: [],
          specializations: [],
          storeCategories: [],
          navigatorStageIds: [],
        }),
      ),
    ).toEqual([]);
  });

  it("renders head → tagline/chips/stages → terms facts → primary invite", async () => {
    const onInvite = vi.fn();
    const long = partner({
      displayName:
        "Очень длинное название магазина освещения и электротехники для переноса на 320",
      city: "Краснодарский край, станица Динская, очень длинный адресный хвост",
      workingProductLabels: [
        "Светильники потолочные встраиваемые длинная подпись",
        "Кабель и проводка",
      ],
    });

    render(
      <PartnerSearchResultCard
        partner={long}
        title={long.displayName}
        showPublishedTerms
        inviteDisabled={false}
        onInvite={onInvite}
      />,
    );

    const card = screen.getByTestId("agent-partner-search-result-card");
    expect(card).toHaveAttribute("data-partner-id", "p-1");
    expect(card).toHaveAttribute("data-cover-tone", "store");
    expect(screen.getByTestId("agent-partner-search-result-type")).toHaveTextContent("Магазин");
    expect(screen.getByTestId("agent-partner-search-result-monogram")).toHaveTextContent(
      searchResultMonogram(long.displayName),
    );
    expect(screen.getByTestId("agent-partner-search-result-name")).toHaveTextContent(
      long.displayName,
    );
    expect(screen.getByTestId("agent-partner-search-result-type")).toHaveTextContent(long.city!);
    const directions = screen.getByTestId("agent-partner-search-result-directions");
    expect(directions).toHaveTextContent("Светильники потолочные встраиваемые длинная подпись");
    expect(directions).toHaveTextContent("Кабель и проводка");
    expect(screen.getByTestId("agent-partner-search-result-stages")).toHaveTextContent(
      "Чистовая отделка",
    );
    expect(screen.getByTestId("agent-inline-terms")).toHaveTextContent("p-1");

    const invite = screen.getByRole("button", { name: "Сотрудничать" });
    expect(invite).toHaveAttribute("data-testid", "agent-partner-search-result-invite");
    await userEvent.click(invite);
    expect(onInvite).toHaveBeenCalledTimes(1);
  });

  it("shows existing partnership status in the footer badge slot", () => {
    render(
      <PartnerSearchResultCard
        partner={partner({ partnershipStatus: "ACTIVE" })}
        title="Студия света"
        showPublishedTerms={false}
        inviteDisabled={false}
        onInvite={() => undefined}
      />,
    );
    expect(screen.queryByTestId("agent-partner-search-result-invite")).toBeNull();
    expect(screen.getByTestId("agent-partner-search-result-status")).toHaveTextContent("Активно");
    expect(screen.queryByTestId("agent-partner-search-result-invite-blocked")).toBeNull();
  });
});
