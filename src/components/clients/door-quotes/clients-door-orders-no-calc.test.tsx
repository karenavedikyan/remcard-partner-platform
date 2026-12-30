// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement, type ReactNode } from "react";
import { DoorCalculatorWizard } from "@/components/doorCalculator/DoorCalculatorWizard";
import { ClientsDoorOrdersWorkspace } from "@/components/clients/door-quotes/ClientsDoorOrdersWorkspace";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import {
  doorCalculatorOrderCalcOpenHref,
  doorCalculatorQuoteOpenHref,
} from "@/lib/door-calculator/quote-open-href";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  clearDoorQuoteSessionKeys,
  readDoorQuoteActiveId,
} from "@/lib/organization-door-quotes/quote-id-session";
const postDoorQuoteMock = vi.fn(async (body: { id?: string }) => ({
  item: {
    id: body.id ?? "saved-calc",
    client: "",
    phone: "+79001112233",
    title: "Двери и проёмы",
    meta: "1 проём",
    total: 12000,
    noCalc: false,
    status: "order" as const,
    orderNo: 12,
    createdAt: "2026-12-28T10:00:00.000Z",
    updatedAt: "2026-12-29T12:00:00.000Z",
    docs: { kp: false, buy: false, task: false },
  },
  locked: false,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    onClick?: (e: { preventDefault: () => void }) => void;
    [key: string]: unknown;
  }) =>
    createElement(
      "a",
      {
        href,
        onClick: (e: { preventDefault: () => void }) => onClick?.(e),
        ...rest,
      },
      children,
    ),
}));

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/doors-calculator",
}));

type Store = {
  items: OrganizationDoorQuoteListItem[];
  nextOrderNo: number;
  canManageOrders: boolean;
};

function makeItem(
  patch: Partial<OrganizationDoorQuoteListItem> & Pick<OrganizationDoorQuoteListItem, "id">,
): OrganizationDoorQuoteListItem {
  return {
    client: "",
    phone: "",
    title: "",
    meta: "",
    total: 0,
    noCalc: false,
    status: "order",
    orderNo: null,
    createdAt: "2026-12-28T10:00:00.000Z",
    updatedAt: "2026-12-28T10:00:00.000Z",
    docs: { kp: false, buy: false, task: false },
    ...patch,
  };
}

let store: Store = {
  items: [],
  nextOrderNo: 12,
  canManageOrders: true,
};

vi.mock("@/lib/organization-door-quotes/api", () => ({
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items: [...store.items],
    canManageOrders: store.canManageOrders,
  })),
  postOrganizationDoorQuoteOrder: vi.fn(
    async (body: { client: string; phone: string; title: string; total: number }) => {
      const orderNo = store.nextOrderNo++;
      const item = makeItem({
        id: `ord-${orderNo}`,
        client: body.client,
        phone: body.phone,
        title: body.title,
        total: body.total,
        meta: "",
        noCalc: true,
        status: "order",
        orderNo,
      });
      store.items = [item, ...store.items];
      return { item };
    },
  ),
  patchOrganizationDoorQuoteOrder: vi.fn(
    async (id: string, body: { client: string; phone: string; title: string; total: number }) => {
      const idx = store.items.findIndex((x) => x.id === id);
      if (idx < 0) throw new Error("404");
      const prev = store.items[idx]!;
      const item = makeItem({
        ...prev,
        client: body.client,
        phone: body.phone,
        title: body.title,
        total: body.total,
        updatedAt: "2026-12-29T12:00:00.000Z",
        docs: { kp: false, buy: false, task: false },
      });
      store.items = store.items.map((x) => (x.id === id ? item : x));
      return { item };
    },
  ),
  postOrganizationDoorQuoteStatus: vi.fn(),
  postOrganizationDoorQuote: (body: unknown) => postDoorQuoteMock(body as { id?: string }),
  probeOrganizationDoorQuotes: vi.fn(async () => "allowed" as const),
  fetchOrganizationDoorQuote: vi.fn(async (id: string) => ({
    item: {
      id,
      client: "",
      phone: "+79001112233",
      title: "Монтаж",
      meta: "",
      total: 0,
      noCalc: true,
      status: "order" as const,
      orderNo: 12,
      createdAt: "2026-12-28T10:00:00.000Z",
      updatedAt: "2026-12-28T10:00:00.000Z",
      docs: { kp: false, buy: false, task: false },
      state: {},
    },
  })),
}));

describe("clients door orders without calc", () => {
  beforeEach(() => {
    store = { items: [], nextOrderNo: 12, canManageOrders: true };
    push.mockClear();
    postDoorQuoteMock.mockClear();
    clearDoorWizardSession();
    clearDoorQuoteSessionKeys();
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.open = true;
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function close() {
        this.open = false;
      };
    }
  });

  it("creates order with phone only, shows без расчёта row, edits from card", async () => {
    const user = userEvent.setup();
    const say = vi.fn();
    render(<ClientsDoorOrdersWorkspace reloadToken={0} onSay={say} />);

    expect(await screen.findByTestId("ch-o-empty")).toHaveTextContent(
      "Заказ появляется из просчёта: когда клиент согласился, нажмите «В заказ» во вкладке «Просчёты». Заказ без просчёта создаёт кнопка «Новый заказ».",
    );

    await user.click(await screen.findByTestId("ch-o-new"));
    const form = await screen.findByTestId("ch-o-order-form");
    await user.type(within(form).getByTestId("ch-o-form-phone"), "9001112233");
    await user.type(within(form).getByTestId("ch-o-form-title"), "Замена полотна");
    await user.click(within(form).getByTestId("ch-o-form-submit"));

    await waitFor(() => expect(say).toHaveBeenCalledWith("Заказ № 12 создан"));

    const row = await screen.findByTestId("ch-deal-ord-12");
    expect(row).toHaveTextContent("без расчёта");
    expect(row).toHaveTextContent("№ 12 · +7 (900) 111-22-33");
    expect(row).toHaveTextContent("без суммы");

    await user.click(within(row).getByTestId("ch-deal-open-ord-12"));
    const card = await screen.findByTestId("ch-o-order-card");
    expect(card).toHaveTextContent("Заказ № 12");
    expect(within(card).getByTestId("ch-o-card-sum")).toHaveTextContent("сумма не указана");
    expect(card).toHaveTextContent("Расчёта в заказе пока нет.");

    await user.click(within(card).getByTestId("ch-o-card-edit"));
    const editForm = await screen.findByTestId("ch-o-order-form");
    expect(within(editForm).getByRole("heading", { level: 2 })).toHaveTextContent("Заказ № 12");

    const title = within(editForm).getByTestId("ch-o-form-title");
    await user.clear(title);
    await user.type(title, "Замена полотна и коробки");
    await user.click(within(editForm).getByTestId("ch-o-form-submit"));

    await waitFor(() => expect(say).toHaveBeenCalledWith("Заказ № 12 изменён"));
    expect(screen.getByTestId("ch-deal-ord-12")).toHaveTextContent("Замена полотна и коробки");
  });

  it("opens calc order with from=orders and hides controls without canManageOrders", async () => {
    store.items = [
      makeItem({
        id: "calc-1",
        client: "Иван",
        title: "Двери и проёмы",
        meta: "2 проёма",
        total: 50000,
        noCalc: false,
        orderNo: 3,
        status: "order",
      }),
      makeItem({
        id: "ord-ro",
        phone: "+79001112233",
        title: "Монтаж",
        noCalc: true,
        orderNo: 5,
        status: "order",
      }),
    ];
    store.canManageOrders = false;

    const user = userEvent.setup();
    render(<ClientsDoorOrdersWorkspace reloadToken={0} />);
    await screen.findByTestId("ch-deal-calc-1");
    expect(screen.queryByTestId("ch-o-new")).toBeNull();

    await user.click(screen.getByTestId("ch-deal-open-calc-1"));
    expect(push).toHaveBeenCalledWith(doorCalculatorQuoteOpenHref("calc-1", { from: "orders" }));

    await user.click(screen.getByTestId("ch-deal-open-ord-ro"));
    const card = await screen.findByTestId("ch-o-order-card");
    expect(within(card).queryByTestId("ch-o-card-edit")).toBeNull();
    expect(within(card).queryByTestId("ch-o-done-ord-ro")).toBeNull();
  });

  it("order attach id is not stored in session after unmount", async () => {
    const model = {
      id: "i1",
      name: "Скандинавия",
      maker: "Тандор",
      price: 9800,
      blades: [{ w: 800, from: 851, to: 940 }],
      section: "inter" as const,
    };
    const session: DoorWizardSessionPayload = {
      v: 1,
      openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
      step: 4,
      cur: 0,
      modelId: "i1",
      manual: { on: false, name: "", maker: "" },
      obj: { client: "Пётр", phone: "", address: "" },
      variants: [],
      vi: 0,
      calcMode: "doors_only",
      installOnly: false,
    };
    const wizardBase = {
      context: "lk" as const,
      catalog: [model],
      catalogLoad: { status: "ready" as const },
      doorRates: [],
      doorRatesLoad: { status: "ready" as const, canEdit: true },
      accessories: [],
      accessoriesLoad: { status: "ready" as const },
    };

    clearDoorQuoteSessionKeys();
    const { unmount } = render(
      <DoorCalculatorWizard
        {...wizardBase}
        attachOrder={{
          id: "ord-a",
          orderNo: 10,
          client: "Иван",
          phone: "",
        }}
        onDetachAttachOrder={() => {}}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("door-order-attach-banner")).toBeTruthy());
    expect(readDoorQuoteActiveId()).toBeNull();
    unmount();

    writeDoorWizardSession(session);
    clearDoorQuoteSessionKeys();
    const user = userEvent.setup();
    render(<DoorCalculatorWizard {...wizardBase} attachOrder={null} />);
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());

    postDoorQuoteMock.mockClear();
    await user.click(screen.getByTestId("door-quote-save"));
    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalled());
    const body = postDoorQuoteMock.mock.calls[0]?.[0] as { id?: string; draft?: boolean };
    expect(body.id).toBeUndefined();
    expect(body.draft).toBeUndefined();
  });
});