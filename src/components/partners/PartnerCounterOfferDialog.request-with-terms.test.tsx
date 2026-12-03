import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PartnerCounterOfferDialog } from "./PartnerCounterOfferDialog";
import type { Partnership } from "@/lib/types";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", () => ({
  remcardFetch: api,
  RemcardApiError: class extends Error {
    status: number;
    body: unknown;
    constructor(status: number, message: string, body: unknown = null) {
      super(message);
      this.status = status;
      this.body = body;
    }
  },
}));

function invitedWithTerms(): Partnership {
  return {
    id: "p1",
    status: "INVITED",
    initiatedBy: "issuer",
    pendingProposedBy: null,
    note: null,
    createdAt: "",
    updatedAt: "",
    storeUserId: "me",
    proUserId: "issuer",
    terms: [
      {
        id: "t1",
        category: "doors",
        categoryLabel: "Двери",
        storePercent: 12,
        isExcluded: false,
        minMargin: null,
      },
      {
        id: "t2",
        category: "flooring",
        categoryLabel: "Напольные покрытия",
        storePercent: 0,
        isExcluded: true,
        minMargin: null,
      },
    ],
    storeUser: {
      id: "me",
      displayName: "Магазин",
      city: null,
      specializations: [],
      storeCategories: [],
      partnerType: "STORE",
    },
    proUser: {
      id: "issuer",
      displayName: "Рекомендатель",
      city: null,
      specializations: [],
      storeCategories: [],
      partnerType: "COMPANY",
    },
  } as unknown as Partnership;
}

beforeEach(() => {
  api.mockReset();
});

describe("PartnerCounterOfferDialog request-with-terms", () => {
  it("prefills recommender terms for «Изменить и предложить»", async () => {
    render(
      <PartnerCounterOfferDialog
        partnership={invitedWithTerms()}
        patchAction="counter_offer"
        busy={false}
        onClose={() => undefined}
        onSent={() => undefined}
      />,
    );
    expect(await screen.findByRole("heading", { name: "Изменить и предложить" })).toBeInTheDocument();
    expect(
      screen.getByText(/Форма предзаполнена условиями рекомендателя/),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByDisplayValue("12")).toBeInTheDocument();
    });
    expect(api).not.toHaveBeenCalled();
  });
});
