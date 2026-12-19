import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectsPeopleWorkspace } from "@/components/repair-projects/RepairProjectsPeopleWorkspace";
import { RepairProjectsPersonWorkspace } from "@/components/repair-projects/RepairProjectsPersonWorkspace";
import { RepairProjectsRatesWorkspace } from "@/components/repair-projects/RepairProjectsRatesWorkspace";
import { resetRepairProjectsListMetaForTests } from "@/lib/repair-projects/repair-projects-viewer-mode";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/lib/repair-projects/useRepairProjectsSectionScroll", () => ({
  useRepairProjectsSectionScroll: () => {},
}));

const hang = () => new Promise(() => {});

const fetchRepairProjects = vi.fn();
const fetchRepairProjectsPeople = vi.fn();
const fetchRepairProjectRates = vi.fn();

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...orig,
    fetchRepairProjects: (...args: unknown[]) => fetchRepairProjects(...args),
    fetchRepairProjectsPeople: (...args: unknown[]) => fetchRepairProjectsPeople(...args),
    fetchRepairProjectRates: (...args: unknown[]) => fetchRepairProjectRates(...args),
  };
});

describe("lead pages show chrome while list loads", () => {
  beforeEach(() => {
    resetRepairProjectsListMetaForTests();
    fetchRepairProjects.mockImplementation(hang);
    fetchRepairProjectsPeople.mockImplementation(hang);
    fetchRepairProjectRates.mockImplementation(hang);
  });

  it("RepairProjectsPeopleWorkspace", () => {
    render(<RepairProjectsPeopleWorkspace pageEyebrow="Специалист" />);
    expect(screen.getByTestId("routes-section")).toBeTruthy();
    expect(screen.getByTestId("rt-top")).toBeTruthy();
    expect(screen.getByText("Загрузка…")).toBeTruthy();
  });

  it("RepairProjectsPersonWorkspace", () => {
    render(<RepairProjectsPersonWorkspace pageEyebrow="Специалист" personKey="p:1" />);
    expect(screen.getByTestId("routes-section")).toBeTruthy();
    expect(screen.getByTestId("rt-top")).toBeTruthy();
    expect(screen.getByText("Загрузка…")).toBeTruthy();
  });

  it("RepairProjectsRatesWorkspace", () => {
    render(<RepairProjectsRatesWorkspace pageEyebrow="Специалист" />);
    expect(screen.getByTestId("routes-section")).toBeTruthy();
    expect(screen.getByTestId("rt-top")).toBeTruthy();
    expect(screen.getByTestId("rt-rates")).toBeTruthy();
  });
});