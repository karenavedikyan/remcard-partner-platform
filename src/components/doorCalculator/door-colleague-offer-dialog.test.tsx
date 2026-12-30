/**
 * @vitest-environment jsdom
 * kc7: диалог «Коллеге» — тексты эталона, ссылка и превью.
 */
import "./door-calculator-vitest-mocks";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DoorColleagueOfferDialog } from "./DoorColleagueOfferDialog";
import { DOOR_COLLEAGUE_COPY_TOAST_TEXT } from "@/lib/organization-door-colleagues/copy-toast";

const postColleagueLinkMock = vi.fn(async () => ({ token: "tok-colleague-test" }));
const persistColleagueQuote = vi.fn(async () => "dq-colleague");

vi.mock("@/lib/organization-door-colleagues/api", () => ({
  postOrganizationDoorColleagueLink: (body: unknown) => postColleagueLinkMock(body),
  fetchPublicDoorColleague: vi.fn(),
  postOrganizationDoorColleagueAccept: vi.fn(),
}));

describe("door colleague offer dialog", () => {
  beforeEach(() => {
    postColleagueLinkMock.mockClear();
    persistColleagueQuote.mockClear();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn(async () => undefined) },
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("показывает тексты эталона и копирует ссылку", async () => {
    const user = userEvent.setup();
    const onPeerLook = vi.fn();
    render(
      <DoorColleagueOfferDialog
        open
        quoteReady
        total={88525}
        quoteTitle="Двери и проёмы"
        buildLinkBody={(showPrices) => ({
          title: "Двери и проёмы",
          meta: "3 проёма",
          total: 88525,
          showPrices,
          state: { v: 1 },
        })}
        persistQuote={persistColleagueQuote}
        onClose={() => {}}
        onPeerLook={onPeerLook}
      />,
    );

    expect(screen.getByText("Передать коллеге")).toBeInTheDocument();
    expect(screen.getByText(/Коллега откроет копию/)).toBeInTheDocument();
    expect(screen.getByText("Показать цены для клиента")).toBeInTheDocument();
    expect(screen.getByTestId("ch-peer-look")).toHaveTextContent("Посмотреть глазами коллеги");

    await user.click(screen.getByTestId("ch-peer-ok"));
    await waitFor(() => expect(persistColleagueQuote).toHaveBeenCalled());
    await waitFor(() => expect(postColleagueLinkMock).toHaveBeenCalled());
    expect(postColleagueLinkMock.mock.calls[0]?.[0]?.showPrices).toBe(true);

    await user.click(screen.getByTestId("door-colleague-offer-prices"));
    await user.click(screen.getByTestId("ch-peer-look"));
    expect(onPeerLook).toHaveBeenCalledWith(false);
    expect(DOOR_COLLEAGUE_COPY_TOAST_TEXT).toMatch(/коллеги/);
  });
});