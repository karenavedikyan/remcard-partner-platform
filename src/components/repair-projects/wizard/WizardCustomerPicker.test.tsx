import { useState } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WizardCustomerPicker } from "@/components/repair-projects/wizard/WizardCustomerPicker";
import { WizardCliPicker } from "@/components/repair-projects/wizard/WizardCliPicker";
import type { WizardCustomerKind, WizardCustomerMode } from "@/lib/repair-projects/wizard-types";
import {
  selectWizardCliClient,
  wizardCliRadioChecked,
  wizardCliTestRow,
  wizardCliWorkspaceResult,
} from "@/components/repair-projects/wizard/wizard-cli-test-support";
import "@/components/repair-projects/repair-projects.global.css";

const fetchReceivingAppealsWorkspace = vi.fn();
const postReceivingAppealsBatch = vi.fn();
const fetchReceivingAppealDetailWire = vi.fn();
const patchReceivingAppealProfileCas = vi.fn();

vi.mock("@/lib/clients-parity/receiving-appeals-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/clients-parity/receiving-appeals-api")>();
  return {
    ...actual,
    fetchReceivingAppealsWorkspace: (...args: unknown[]) => fetchReceivingAppealsWorkspace(...args),
    postReceivingAppealsBatch: (...args: unknown[]) => postReceivingAppealsBatch(...args),
    fetchReceivingAppealDetailWire: (...args: unknown[]) => fetchReceivingAppealDetailWire(...args),
    patchReceivingAppealProfileCas: (...args: unknown[]) => patchReceivingAppealProfileCas(...args),
  };
});

const rowA = wizardCliTestRow({ id: "a1", appealTitle: "Анна", requestText: "Двери" });
const rowB = wizardCliTestRow({ id: "a2", appealTitle: "Борис", requestText: "Плитка" });
const rowArch = wizardCliTestRow({ id: "arch-1", appealTitle: "Архивный" });

function PickerHarness({ hideMasterHints }: { hideMasterHints?: boolean }) {
  const [custMode, setCustMode] = useState<WizardCustomerMode>("later");
  const [custKind, setCustKind] = useState<WizardCustomerKind>("person");
  const [members, setMembers] = useState([{ name: "", main: true }]);
  return (
    <WizardCustomerPicker
      custMode={custMode}
      custKind={custKind}
      clientAppealId=""
      members={members}
      org=""
      hideMasterHints={hideMasterHints}
      onCustMode={setCustMode}
      onCustKind={setCustKind}
      onClientAppealId={vi.fn()}
      onMembers={setMembers}
      onOrg={vi.fn()}
    />
  );
}

function StatefulCli({
  requireExplicitClient,
  onIdSpy,
}: {
  requireExplicitClient?: boolean;
  onIdSpy?: ReturnType<typeof vi.fn>;
}) {
  const [clientAppealId, setClientAppealId] = useState("");
  return (
    <WizardCliPicker
      clientAppealId={clientAppealId}
      requireExplicitClient={requireExplicitClient}
      onClientAppealId={(id) => {
        onIdSpy?.(id);
        setClientAppealId(id);
      }}
    />
  );
}

function mountCli(onId = vi.fn(), opts?: { requireExplicitClient?: boolean }) {
  return render(<StatefulCli requireExplicitClient={opts?.requireExplicitClient} onIdSpy={onId} />);
}

beforeEach(() => {
  fetchReceivingAppealsWorkspace.mockReset();
  postReceivingAppealsBatch.mockReset();
  fetchReceivingAppealDetailWire.mockReset();
  patchReceivingAppealProfileCas.mockReset();
  fetchReceivingAppealsWorkspace.mockImplementation(async (filters?: { bucket?: string }) => {
    const bucket = filters?.bucket ?? "active";
    if (bucket === "archive") return wizardCliWorkspaceResult("archive", [rowArch]);
    if (bucket === "trash") return wizardCliWorkspaceResult("trash", []);
    return wizardCliWorkspaceResult("active", [rowA, rowB]);
  });
});

describe("WizardCustomerPicker hideMasterHints", () => {
  it("shows wizard hints on master steps by default", async () => {
    const user = userEvent.setup();
    render(<PickerHarness />);
    expect(screen.getByTestId("rt-cust-hint-later")).toBeTruthy();
    await user.click(screen.getByTestId("rt-cust-mode-new"));
    expect(screen.getByTestId("rt-cust-hint-new")).toBeTruthy();
  });

  it("hides wizard hints on offer draft when hideMasterHints", async () => {
    const user = userEvent.setup();
    render(<PickerHarness hideMasterHints />);
    expect(screen.queryByTestId("rt-cust-hint-later")).toBeNull();
    await user.click(screen.getByTestId("rt-cust-mode-new"));
    expect(screen.queryByTestId("rt-cust-hint-new")).toBeNull();
  });
});

describe("WizardCliPicker", () => {
  it("loads tabs by bucket", async () => {
    mountCli();
    await waitFor(() => expect(screen.getByTestId("rt-cli-list-active")).toBeTruthy());
    expect(fetchReceivingAppealsWorkspace).toHaveBeenCalledWith({ bucket: "active" });
    const user = userEvent.setup();
    await user.click(screen.getByTestId("rt-cli-tab-archive"));
    await waitFor(() => expect(screen.getByText("Архивный")).toBeTruthy());
    expect(fetchReceivingAppealsWorkspace).toHaveBeenCalledWith({ bucket: "archive" });
  });

  it("selects client on active tab", async () => {
    const onId = vi.fn();
    mountCli(onId);
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    const user = userEvent.setup();
    await selectWizardCliClient(user, "a2");
    expect(onId).toHaveBeenCalledWith("a2");
    expect(wizardCliRadioChecked("a2")).toBe(true);
  });

  it("filters list with search when more than five rows", async () => {
    const many = Array.from({ length: 6 }, (_, i) =>
      wizardCliTestRow({ id: `m${i}`, appealTitle: `Имя ${i}`, requestText: `R ${i}` }),
    );
    fetchReceivingAppealsWorkspace.mockImplementation(async () =>
      wizardCliWorkspaceResult("active", many),
    );
    mountCli();
    await waitFor(() => expect(screen.getByTestId("rt-cli-search")).toBeTruthy());
    const user = userEvent.setup();
    await user.type(screen.getByTestId("rt-cli-search"), "R 3");
    expect(screen.getByText("Имя 3")).toBeTruthy();
    expect(document.querySelector('[data-rt-cli-row="m0"]')).toHaveAttribute("hidden");
    await user.clear(screen.getByTestId("rt-cli-search"));
    await user.type(screen.getByTestId("rt-cli-search"), "неттакого");
    expect(screen.getByText("Такого клиента в списке нет.")).not.toHaveAttribute("hidden");
  });

  it("renames via PATCH with expectedRevision and appealTitle", async () => {
    const onId = vi.fn();
    mountCli(onId);
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    const user = userEvent.setup();
    const row = document.querySelector('[data-rt-cli-row="a1"]') as HTMLElement;
    await user.click(within(row).getByRole("button", { name: /Действия: Анна/ }));
    await user.click(screen.getByTestId("rt-cli-rename"));
    await user.clear(screen.getByTestId("rt-cli-name-input"));
    await user.click(screen.getByTestId("rt-cli-save"));
    expect(screen.getByText("Напишите имя клиента.")).toBeTruthy();
    await user.type(screen.getByTestId("rt-cli-name-input"), "Новое имя");
    fetchReceivingAppealDetailWire.mockResolvedValue({
      ok: true,
      wire: { revision: 4, appeal: rowA },
    });
    patchReceivingAppealProfileCas.mockResolvedValue({ ok: true, revision: 5 });
    await user.click(screen.getByTestId("rt-cli-save"));
    await waitFor(() => expect(patchReceivingAppealProfileCas).toHaveBeenCalled());
    expect(patchReceivingAppealProfileCas).toHaveBeenCalledWith("a1", {
      expectedRevision: 4,
      appealTitle: "Новое имя",
    });
    expect(screen.getByTestId("rt-say")).toHaveTextContent("Имя клиента сохранено.");
    expect(screen.getByText("Новое имя")).toBeTruthy();
  });

  it("shows conflict message on rename 409", async () => {
    mountCli();
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    const user = userEvent.setup();
    const row = document.querySelector('[data-rt-cli-row="a1"]') as HTMLElement;
    await user.click(within(row).getByRole("button", { name: /Действия: Анна/ }));
    await user.click(screen.getByTestId("rt-cli-rename"));
    await user.clear(screen.getByTestId("rt-cli-name-input"));
    await user.type(screen.getByTestId("rt-cli-name-input"), "Конфликт");
    fetchReceivingAppealDetailWire.mockResolvedValue({
      ok: true,
      wire: { revision: 1, appeal: rowA },
    });
    patchReceivingAppealProfileCas.mockResolvedValue({
      ok: false,
      code: "CONFLICT",
      message: "Данные устарели.",
    });
    await user.click(screen.getByTestId("rt-cli-save"));
    await waitFor(() => expect(screen.getByText("Данные устарели.")).toBeTruthy());
    expect(screen.getByTestId("rt-cli-edit")).toBeTruthy();
    expect(fetchReceivingAppealDetailWire).toHaveBeenCalledTimes(1);
    expect(fetchReceivingAppealsWorkspace).toHaveBeenCalledWith({ bucket: "active" });
  });

  it.each([
    ["archive", "rt-cli-archive", "archive", "Клиент перемещён в архив. Вернуть можно во вкладке «Архив»."],
    ["trash", "rt-cli-delete", "trash", "Клиент удалён. Восстановить можно во вкладке «Корзина»."],
  ] as const)("batch $action from active", async (_label, btn, action, flash) => {
    const onId = vi.fn();
    mountCli(onId);
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    await selectWizardCliClient(userEvent.setup(), "a1");
    postReceivingAppealsBatch.mockResolvedValue({ ok: true, data: { action, updatedIds: ["a1"] } });
    const user = userEvent.setup();
    const row = document.querySelector('[data-rt-cli-row="a1"]') as HTMLElement;
    await user.click(within(row).getByRole("button", { name: /Действия: Анна/ }));
    await user.click(screen.getByTestId(btn));
    await waitFor(() => expect(postReceivingAppealsBatch).toHaveBeenCalled());
    expect(postReceivingAppealsBatch).toHaveBeenCalledWith({ action, ids: ["a1"] });
    expect(screen.getByTestId("rt-say")).toHaveTextContent(flash);
  });

  it("batch unarchive from archive", async () => {
    mountCli();
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    const user = userEvent.setup();
    await user.click(screen.getByTestId("rt-cli-tab-archive"));
    await waitFor(() => expect(screen.getByText("Архивный")).toBeTruthy());
    postReceivingAppealsBatch.mockResolvedValue({
      ok: true,
      data: { action: "unarchive", updatedIds: ["arch-1"] },
    });
    const row = document.querySelector('[data-rt-cli-row="arch-1"]') as HTMLElement;
    await user.click(within(row).getByRole("button", { name: /Действия: Архивный/ }));
    await user.click(screen.getByTestId("rt-cli-unarchive"));
    await waitFor(() => expect(postReceivingAppealsBatch).toHaveBeenCalledWith({
      action: "unarchive",
      ids: ["arch-1"],
    }));
    expect(screen.getByTestId("rt-say")).toHaveTextContent("Клиент возвращён в активные.");
  });

  it("batch trash from archive shows корзину message", async () => {
    mountCli();
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    const user = userEvent.setup();
    await user.click(screen.getByTestId("rt-cli-tab-archive"));
    await waitFor(() => expect(screen.getByText("Архивный")).toBeTruthy());
    postReceivingAppealsBatch.mockResolvedValue({
      ok: true,
      data: { action: "trash", updatedIds: ["arch-1"] },
    });
    const row = document.querySelector('[data-rt-cli-row="arch-1"]') as HTMLElement;
    await user.click(within(row).getByRole("button", { name: /Действия: Архивный/ }));
    await user.click(screen.getByTestId("rt-cli-delete"));
    await waitFor(() => expect(postReceivingAppealsBatch).toHaveBeenCalledWith({
      action: "trash",
      ids: ["arch-1"],
    }));
    expect(screen.getByTestId("rt-say")).toHaveTextContent("Клиент перемещён в корзину.");
  });

  it("restore from trash", async () => {
    const rowTrash = wizardCliTestRow({ id: "tr-1", appealTitle: "Из корзины" });
    fetchReceivingAppealsWorkspace.mockImplementation(async (filters?: { bucket?: string }) => {
      if (filters?.bucket === "trash") return wizardCliWorkspaceResult("trash", [rowTrash]);
      if (filters?.bucket === "archive") return wizardCliWorkspaceResult("archive", []);
      return wizardCliWorkspaceResult("active", [rowA, rowB]);
    });
    mountCli();
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    const user = userEvent.setup();
    await user.click(screen.getByTestId("rt-cli-tab-trash"));
    await waitFor(() => expect(screen.getByText("Из корзины")).toBeTruthy());
    postReceivingAppealsBatch.mockResolvedValue({
      ok: true,
      data: { action: "restore", updatedIds: ["tr-1"] },
    });
    await user.click(screen.getByTestId("rt-cli-restore"));
    await waitFor(() => expect(postReceivingAppealsBatch).toHaveBeenCalledWith({
      action: "restore",
      ids: ["tr-1"],
    }));
    expect(screen.getByTestId("rt-say")).toHaveTextContent("Клиент восстановлен.");
  });

  it("shows only rename when bulk write is not allowed", async () => {
    const renameOnly = wizardCliTestRow({
      id: "rn-1",
      appealTitle: "Только имя",
      p149Capabilities: {
        canSelectForBulkWrite: false,
        canPrepareCommercialProposal: true,
        canSendCommercialProposal: false,
      },
      capabilities: { canManageLeads: true, canScan: true },
    });
    fetchReceivingAppealsWorkspace.mockImplementation(async () =>
      wizardCliWorkspaceResult("active", [renameOnly]),
    );
    mountCli();
    await waitFor(() => expect(screen.getByText("Только имя")).toBeTruthy());
    const row = document.querySelector('[data-rt-cli-row="rn-1"]') as HTMLElement;
    await userEvent.setup().click(
      within(row).getByRole("button", { name: /Действия: Только имя/ }),
    );
    expect(screen.getByTestId("rt-cli-rename")).toBeTruthy();
    expect(screen.queryByTestId("rt-cli-archive")).toBeNull();
    expect(screen.queryByTestId("rt-cli-delete")).toBeNull();
  });

  it("clears success say when a later action fails", async () => {
    mountCli();
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    const user = userEvent.setup();
    postReceivingAppealsBatch.mockResolvedValueOnce({
      ok: true,
      data: { action: "archive", updatedIds: ["a1"] },
    });
    const row = document.querySelector('[data-rt-cli-row="a1"]') as HTMLElement;
    await user.click(within(row).getByRole("button", { name: /Действия: Анна/ }));
    await user.click(screen.getByTestId("rt-cli-archive"));
    await waitFor(() => expect(screen.getByTestId("rt-say")).toHaveTextContent("Клиент перемещён в архив"));
    fetchReceivingAppealsWorkspace.mockImplementation(async (filters?: { bucket?: string }) => {
      if (filters?.bucket === "archive") return wizardCliWorkspaceResult("archive", [rowA]);
      return wizardCliWorkspaceResult("active", [rowB]);
    });
    postReceivingAppealsBatch.mockResolvedValueOnce({
      ok: false,
      code: "ERROR",
      message: "Сервер недоступен.",
    });
    const rowBEl = document.querySelector('[data-rt-cli-row="a2"]') as HTMLElement;
    await user.click(within(rowBEl).getByRole("button", { name: /Действия: Борис/ }));
    await user.click(screen.getByTestId("rt-cli-archive"));
    await waitFor(() => expect(screen.getByTestId("rt-cli-list-error")).toHaveTextContent("Сервер недоступен."));
    expect(screen.queryByTestId("rt-say")).toBeNull();
  });

  it("moves selection to next active when selected client archived without requireExplicitClient", async () => {
    const onId = vi.fn();
    mountCli(onId);
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    await selectWizardCliClient(userEvent.setup(), "a1");
    postReceivingAppealsBatch.mockResolvedValue({ ok: true, data: { action: "archive", updatedIds: ["a1"] } });
    fetchReceivingAppealsWorkspace.mockImplementation(async (filters?: { bucket?: string }) => {
      if (filters?.bucket === "archive") return wizardCliWorkspaceResult("archive", [rowA]);
      return wizardCliWorkspaceResult("active", [rowB]);
    });
    const user = userEvent.setup();
    const row = document.querySelector('[data-rt-cli-row="a1"]') as HTMLElement;
    await user.click(within(row).getByRole("button", { name: /Действия: Анна/ }));
    await user.click(screen.getByTestId("rt-cli-archive"));
    await waitFor(() => expect(onId).toHaveBeenCalledWith("a2"));
  });

  it("clears selection on archive when requireExplicitClient", async () => {
    const onId = vi.fn();
    mountCli(onId, { requireExplicitClient: true });
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    await selectWizardCliClient(userEvent.setup(), "a1");
    postReceivingAppealsBatch.mockResolvedValue({ ok: true, data: { action: "archive", updatedIds: ["a1"] } });
    fetchReceivingAppealsWorkspace.mockImplementation(async (filters?: { bucket?: string }) => {
      if (filters?.bucket === "archive") return wizardCliWorkspaceResult("archive", [rowA]);
      return wizardCliWorkspaceResult("active", [rowB]);
    });
    const user = userEvent.setup();
    const row = document.querySelector('[data-rt-cli-row="a1"]') as HTMLElement;
    await user.click(within(row).getByRole("button", { name: /Действия: Анна/ }));
    await user.click(screen.getByTestId("rt-cli-archive"));
    await waitFor(() => expect(onId).toHaveBeenCalledWith(""));
  });

  it("hides row menu when list is read-only", async () => {
    fetchReceivingAppealsWorkspace.mockImplementation(async () =>
      wizardCliWorkspaceResult("active", [rowA], true),
    );
    mountCli();
    await waitFor(() => expect(screen.getByText("Анна")).toBeTruthy());
    expect(screen.queryByTestId("rt-cli-more")).toBeNull();
  });

  it("hides row menu when leads cannot be managed", async () => {
    const readRow = wizardCliTestRow({
      id: "v1",
      appealTitle: "Только просмотр",
      capabilities: { canManageLeads: false, canScan: false },
    });
    fetchReceivingAppealsWorkspace.mockImplementation(async () =>
      wizardCliWorkspaceResult("active", [readRow], false),
    );
    mountCli();
    await waitFor(() => expect(screen.getByText("Только просмотр")).toBeTruthy());
    expect(screen.queryByTestId("rt-cli-more")).toBeNull();
  });
});