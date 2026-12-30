/**
 * @vitest-environment jsdom
 * Кл-1к: ссылка клиенту копируется после сохранения; в снимке нет закупки и прибыли.
 */
import "./door-calculator-vitest-mocks";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildOfferPayload } from "@/lib/doorCalculator/offer";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import {
  doorClientOfferSnapshotForApi,
  sanitizeDoorClientOfferSnapshot,
} from "@/lib/doorCalculator/door-client-offer";
import { DoorClientOfferDialog } from "./DoorClientOfferDialog";
import { DOOR_CLIENT_OFFER_COPY_TOAST_TEXT } from "@/lib/organization-door-offers/copy-toast";
import { postDoorOfferLinkMock } from "./door-calculator-vitest-mocks";

const postDoorQuotePersist = vi.fn(async () => "dq-client-link");

const model: DoorCatalogModel = {
  id: "m1",
  name: "Тест",
  maker: "Тандор",
  price: 10000,
  purchasePrice: 6100,
  blades: [{ w: 800, from: 800, to: 900 }],
  section: "inter",
};

function sampleOffer() {
  const obj = { client: "Анна", phone: "", address: "" };
  const base = buildOfferPayload(
    [{ ...newOpening(1), w: "900", h: "2100" }],
    model,
    { blade: 10000, box: 1200 },
    "",
    true,
    obj,
  );
  return doorClientOfferSnapshotForApi({
    ...base,
    purchaseLines: [{ name: "Короб", qty: 1, unit: "шт" }],
    doc: "seller_request",
    quoteId: "hidden",
  });
}

describe("door client offer link", () => {
  beforeEach(() => {
    postDoorQuotePersist.mockClear();
    postDoorOfferLinkMock.mockClear();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn(async () => undefined) },
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("sanitizeDoorClientOfferSnapshot убирает закупку и служебные поля", () => {
    const clean = sanitizeDoorClientOfferSnapshot({
      ...sampleOffer(),
      purchaseLines: [{ name: "x", qty: 1, unit: "шт" }],
      doc: "crew_task",
      crewTaskExecutor: "Бригада",
    });
    expect(clean.purchaseLines).toBeUndefined();
    expect(clean.doc).toBeUndefined();
    expect(clean.crewTaskExecutor).toBeUndefined();
    expect(clean.rows.length).toBeGreaterThan(0);
    const withPartner = sanitizeDoorClientOfferSnapshot({
      ...sampleOffer(),
      partner: { company: "ООО Тест", manager: "", phone: "", messenger: "", email: "", site: "", address: "", note: "", logo: "" },
    });
    expect(withPartner.partner?.company).toBe("ООО Тест");
  });

  it("копирует ссылку после сохранения расчёта; API получает снимок без закупки", async () => {
    const user = userEvent.setup();
    render(
      <DoorClientOfferDialog
        open
        quoteId={null}
        quoteReady
        total={50000}
        quoteTitle="Двери и проёмы"
        initialWho="Анна"
        baseObj={{ client: "", phone: "", address: "" }}
        buildOffer={() => sampleOffer()}
        persistQuote={postDoorQuotePersist}
        onClose={() => {}}
      />,
    );

    await user.click(screen.getByTestId("ch-client-ok"));

    await waitFor(() => expect(postDoorQuotePersist).toHaveBeenCalledWith("Анна"));
    await waitFor(() => expect(postDoorOfferLinkMock).toHaveBeenCalledTimes(1));

    const offer = postDoorOfferLinkMock.mock.calls[0]?.[1]?.offer as Record<string, unknown>;
    expect(offer.purchaseLines).toBeUndefined();
    expect(offer.doc).toBeUndefined();

    expect(DOOR_CLIENT_OFFER_COPY_TOAST_TEXT).toMatch(/Просчёты/);
  });
});