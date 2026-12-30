/**
 * @vitest-environment jsdom
 * kc7: диалог «Коллеге» — тексты эталона, ссылка и превью.
 */
import "./door-calculator-vitest-mocks";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DoorColleagueOfferDialog } from "./DoorColleagueOfferDialog";
import { RemcardApiError } from "@/lib/api-client";
import { DOOR_COLLEAGUE_COPY_TOAST_TEXT } from "@/lib/organization-door-colleagues/copy-toast";
import { DEFAULT_COPY_ERROR_MESSAGE } from "@/components/ui/useCopyToClipboard";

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
        buildLinkBody={(showPrices, quoteId) => ({
          quoteId,
          title: "Двери и проёмы",
          meta: "3 проёма",
          total: 88525,
          showPrices,
          state: { v: 1 },
          offer: {
            obj: { client: "", phone: "", address: "" },
            model: { name: "Шторм-2", maker: "Тандор" },
            disc: 0,
            per: [],
            rows: [],
            goods: { sum: 0, total: 88525, none: 0, disc: 0, discAmount: 0 },
            grandTotal: 88525,
            grandNone: 0,
          },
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
    expect(postColleagueLinkMock.mock.calls[0]?.[0]?.quoteId).toBe("dq-colleague");
    expect(postColleagueLinkMock.mock.calls[0]?.[0]?.offer?.model?.name).toBe("Шторм-2");

    await user.click(screen.getByTestId("door-colleague-offer-prices"));
    await user.click(screen.getByTestId("ch-peer-look"));
    expect(onPeerLook).toHaveBeenCalledWith(false);
    expect(DOOR_COLLEAGUE_COPY_TOAST_TEXT).toMatch(/коллеги/);
  });

  it("показывает ошибку API, а не сообщение о копировании", async () => {
    postColleagueLinkMock.mockRejectedValueOnce(new RemcardApiError(400, "client обязателен"));
    const user = userEvent.setup();
    render(
      <DoorColleagueOfferDialog
        open
        quoteReady
        total={1000}
        quoteTitle="Двери и проёмы"
        buildLinkBody={(showPrices, quoteId) => ({
          quoteId,
          title: "T",
          meta: "1 проём",
          total: 1000,
          showPrices,
          state: {},
          offer: {
            obj: { client: "", phone: "", address: "" },
            model: { name: "M", maker: "X" },
            disc: 0,
            per: [],
            rows: [],
            goods: { sum: 0, total: 0, none: 0, disc: 0, discAmount: 0 },
            grandTotal: 0,
            grandNone: 0,
          },
        })}
        persistQuote={persistColleagueQuote}
        onClose={() => {}}
        onPeerLook={() => {}}
      />,
    );

    await user.click(screen.getByTestId("ch-peer-ok"));
    await waitFor(() =>
      expect(screen.getByTestId("door-colleague-offer-error")).toHaveTextContent("client обязателен"),
    );
    expect(screen.getByTestId("door-colleague-offer-error")).not.toHaveTextContent(
      DEFAULT_COPY_ERROR_MESSAGE,
    );
  });
});