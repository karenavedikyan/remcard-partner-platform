// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { useRepairProjectWizardCreate } from "@/components/repair-projects/wizard/useRepairProjectWizardCreate";

const runWizardCreateFlow = vi.fn();
const routerPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
}));

vi.mock("@/lib/repair-projects/wizard-create-flow", () => ({
  runWizardCreateFlow: (...args: unknown[]) => runWizardCreateFlow(...args),
}));

const calc = { kinds: {} } as RepairCalculatorRef;
const navigator = { stages: [] } as unknown as RepairNavigatorRef;

describe("useRepairProjectWizardCreate", () => {
  beforeEach(() => {
    runWizardCreateFlow.mockReset();
    routerPush.mockReset();
  });

  it("shows handout for offer destination when recipients exist", async () => {
    const handout = [
      {
        kind: "link" as const,
        displayName: "Сергей",
        workerUrl: "https://example/w",
        parts: [],
      },
    ];
    runWizardCreateFlow.mockResolvedValue({
      ok: true,
      projectId: "pr-1",
      href: "/projects/pr-1/offer",
      projectName: "Тест",
      handout,
    });
    const onHandout = vi.fn();
    const { result } = renderHook(() =>
      useRepairProjectWizardCreate({
        getState: () => freshWizardState(),
        setError: () => {},
        onHandout,
        calc,
        navigator,
        clients: [],
      }),
    );
    await act(async () => {
      await result.current.createProject("offer");
    });
    expect(onHandout).toHaveBeenCalledWith({
      handout,
      href: "/projects/pr-1/offer",
      projectName: "Тест",
    });
    expect(routerPush).not.toHaveBeenCalled();
  });
});