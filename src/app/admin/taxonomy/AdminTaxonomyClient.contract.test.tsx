import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pendingList from "@/test-data/repair-path/admin-taxonomy-proposals-pending.json";
import renamedProposal from "@/test-data/repair-path/admin-taxonomy-proposal-renamed.json";
import decisionRenamed from "@/test-data/repair-path/admin-decision-response.json";
import { partnerTaxonomyResponseFromContract } from "@/test-data/repair-path/partner-taxonomy-fixture";
import { AdminTaxonomyClient } from "./AdminTaxonomyClient";

const taxonomy = partnerTaxonomyResponseFromContract();
const SERVICE_ID = "8370afd6-0dfa-403f-87df-23dc40806137";
const PRODUCT_ID = "fad0e671-137f-4cc4-b8fb-468db0cfca7a";
const STAGE_ID = "stage-proposal-uuid";

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => taxonomy),
}));

const remcardFetch = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...actual,
    remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  };
});

function mockTaxonomyFetch(overrides?: {
  onDecision?: (id: string) => unknown;
}) {
  remcardFetch.mockImplementation(async (path: string, options?: { method?: string; body?: unknown }) => {
    const url = String(path);
    if (url.includes("/decision") && options?.method === "POST") {
      const id = url.split("/taxonomy-proposals/")[1]?.split("/")[0] ?? "";
      if (overrides?.onDecision) return overrides.onDecision(id);
      if (id === SERVICE_ID) return decisionRenamed;
      throw new Error("unexpected decision");
    }
    if (url.includes(`/taxonomy-proposals/${STAGE_ID}`) && !url.includes("decision")) {
      return {
        ...pendingList.items[1],
        id: STAGE_ID,
        number: "TX-004",
        kind: "STAGE",
        originalName: "Свой этап",
        similar: [],
        stageId: null,
      };
    }
    if (url.includes(`/taxonomy-proposals/${SERVICE_ID}`) && !url.includes("decision")) {
      return pendingList.items.find((i) => i.id === SERVICE_ID);
    }
    if (url.includes("?status=")) {
      const status = new URL(url, "http://local").searchParams.get("status");
      if (status === "added") {
        return { counts: { pending: 2, added: 1, rejected: 0 }, items: [renamedProposal] };
      }
      if (status === "rejected") {
        return {
          counts: { pending: 0, added: 0, rejected: 1 },
          items: [
            {
              ...pendingList.items[1],
              status: "rejected",
              finalName: null,
              rejectReason: "это не вид работ",
              decidedAt: "2026-12-13T22:00:00.000Z",
            },
          ],
        };
      }
      return pendingList;
    }
    return pendingList;
  });
}

describe("AdminTaxonomyClient contract", () => {
  beforeEach(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
    mockTaxonomyFetch();
  });

  afterEach(() => {
    remcardFetch.mockReset();
  });

  it("does not mount dialog until a proposal is opened", async () => {
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    expect(document.querySelector("dialog")).toBeNull();
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => expect(screen.getByTestId("tax-card")).toBeTruthy());
    expect(document.querySelector("dialog")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Закрыть" }));
    await waitFor(() => expect(document.querySelector("dialog")).toBeNull());
  });

  it("loads list with status query and renders columns", async () => {
    render(<AdminTaxonomyClient />);
    await waitFor(() => expect(screen.getByTestId(`tax-row-${SERVICE_ID}`)).toBeTruthy());
    expect(remcardFetch.mock.calls.some((c) => String(c[0]).includes("?status=pending"))).toBe(true);
    const row = screen.getByTestId(`tax-row-${SERVICE_ID}`);
    expect(row.textContent).toContain("Монтаж бассейнов");
    expect(row.textContent).toContain("TX-002");
    expect(row.textContent).toContain("похоже на:");
    expect(row.textContent).toContain("Партнёр A");
    expect(row.textContent).toContain("На проверке");
  });

  it("refetches with added filter when tile changes", async () => {
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId("tile-taxonomy-added"));
    await user.click(screen.getByTestId("tile-taxonomy-added"));
    await waitFor(() =>
      expect(remcardFetch.mock.calls.some((c) => String(c[0]).includes("?status=added"))).toBe(true),
    );
    await waitFor(() => expect(screen.getByText("Название исправлено")).toBeTruthy());
    expect(screen.getByText("Монтаж бассейнов и купелей")).toBeTruthy();
  });

  it("opens pending card with form controls", async () => {
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => expect(screen.getByTestId("tax-card")).toBeTruthy());
    expect(screen.getByTestId("tax-name")).toBeTruthy();
    expect(screen.getByTestId("tax-stage")).toBeTruthy();
    expect(screen.getByTestId("tax-summary").textContent).toContain("Подтвердить");
    expect(screen.getByTestId("tax-similar").textContent).toContain("Монтажник дверей");
  });

  it("shows validation for empty reject reason", async () => {
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => screen.getByTestId("tax-no"));
    await user.click(screen.getByTestId("tax-no"));
    await waitFor(() =>
      expect(screen.getByTestId("tax-error").textContent).toContain("причину отказа"),
    );
  });

  it("shows validation for short catalog name on add", async () => {
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => screen.getByTestId("tax-ok"));
    await user.clear(screen.getByTestId("tax-name"));
    await user.type(screen.getByTestId("tax-name"), "а");
    await user.selectOptions(screen.getByTestId("tax-stage"), "L1-7");
    await user.click(screen.getByTestId("tax-ok"));
    await waitFor(() =>
      expect(screen.getByTestId("tax-error").textContent).toContain("от 2 до 80 символов"),
    );
  });

  it("shows validation when stage missing on add", async () => {
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => screen.getByTestId("tax-ok"));
    await user.selectOptions(screen.getByTestId("tax-stage"), "");
    await user.click(screen.getByTestId("tax-ok"));
    await waitFor(() =>
      expect(screen.getByTestId("tax-error").textContent).toContain("Выберите этап"),
    );
  });

  it("shows decide notice after successful rename add", async () => {
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => screen.getByTestId("tax-ok"));
    await user.selectOptions(screen.getByTestId("tax-stage"), "L1-7");
    await user.click(screen.getByTestId("tax-ok"));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("Название исправлено"),
    );
    expect(screen.getByRole("status").textContent).toContain("2 партнёра получили");
  });

  it("shows approved decide notice from server status", async () => {
    mockTaxonomyFetch({
      onDecision: () => ({
        ok: true,
        status: "approved",
        finalName: "Монтаж бассейнов",
        stageId: "L1-7",
        mergedInto: null,
      }),
    });
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => screen.getByTestId("tax-ok"));
    await user.selectOptions(screen.getByTestId("tax-stage"), "L1-7");
    await user.click(screen.getByTestId("tax-ok"));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("добавлен в общий список"),
    );
  });

  it("shows merged decide notice from server status", async () => {
    mockTaxonomyFetch({
      onDecision: () => ({
        ok: true,
        status: "merged",
        finalName: "Монтажник дверей",
        stageId: "L1-7",
        mergedInto: { kind: "service", id: "doors", label: "Монтажник дверей" },
      }),
    });
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => screen.getByTestId("tax-ok"));
    await user.click(screen.getByTestId("tax-similar").querySelector("button")!);
    await user.selectOptions(screen.getByTestId("tax-stage"), "L1-7");
    await user.click(screen.getByTestId("tax-ok"));
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Дубль:"));
  });

  it("shows server error text on failed decision", async () => {
    mockTaxonomyFetch({
      onDecision: () => {
        throw new Error("Конфликт: заявка уже обработана");
      },
    });
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${SERVICE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${SERVICE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => screen.getByTestId("tax-ok"));
    await user.selectOptions(screen.getByTestId("tax-stage"), "L1-7");
    await user.click(screen.getByTestId("tax-ok"));
    await waitFor(() =>
      expect(screen.getByTestId("tax-error").textContent).toContain("Конфликт"),
    );
  });

  it("STAGE pending: reject only, no add button", async () => {
    remcardFetch.mockImplementation(async (path: string) => {
      const url = String(path);
      if (url.includes("?status=")) {
        return {
          ...pendingList,
          items: [
            {
              ...pendingList.items[1],
              id: STAGE_ID,
              number: "TX-004",
              kind: "STAGE",
              originalName: "Свой этап",
              similar: [],
            },
          ],
        };
      }
      if (url.includes(STAGE_ID)) {
        return {
          ...pendingList.items[1],
          id: STAGE_ID,
          number: "TX-004",
          kind: "STAGE",
          originalName: "Свой этап",
          similar: [],
        };
      }
      return pendingList;
    });
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId(`tax-row-${STAGE_ID}`));
    await user.click(within(screen.getByTestId(`tax-row-${STAGE_ID}`)).getByText("Рассмотреть"));
    await waitFor(() => screen.getByTestId("tax-card"));
    expect(screen.queryByTestId("tax-ok")).toBeNull();
    expect(screen.queryByTestId("tax-name")).toBeNull();
    expect(screen.getByTestId("tax-no")).toBeTruthy();
    expect(screen.getByTestId("tax-summary").textContent).toContain("можно только отклонить");
  });

  it("empty filter shows placeholder text", async () => {
    remcardFetch.mockImplementation(async (path: string) => {
      if (String(path).includes("?status=rejected")) {
        return { counts: { pending: 0, added: 0, rejected: 0 }, items: [] };
      }
      return pendingList;
    });
    const user = userEvent.setup();
    render(<AdminTaxonomyClient />);
    await waitFor(() => screen.getByTestId("tile-taxonomy-rejected"));
    await user.click(screen.getByTestId("tile-taxonomy-rejected"));
    await waitFor(() => expect(screen.getByText("Заявок с таким статусом нет.")).toBeTruthy());
  });
});