import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const workspaceProps = vi.hoisted(() => ({
  personKey: "" as string,
  returnTo: "" as string,
}));

const sessionUser = vi.hoisted(() => ({ value: { id: "u1" } as { id: string } | null }));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
}));

vi.mock("@/lib/session", () => ({
  requireProPageUser: vi.fn(async (returnPath: string) => {
    workspaceProps.returnTo = returnPath;
    return sessionUser.value;
  }),
}));

vi.mock("@/lib/cabinet-presentation/server", () => ({
  fetchCabinetPresentationServer: vi.fn(async () => ({
    presentation: { navMode: "pro" as const },
  })),
}));

vi.mock("@/lib/repair-projects/access", () => ({
  repairProjectsNavVisible: () => true,
}));

vi.mock("@/lib/repair-projects/copy", () => ({
  repairProjectsPageEyebrow: () => "Проекты",
}));

vi.mock("@/components/layout/CabinetShell", () => ({
  CabinetShell: ({
    children,
    returnTo,
  }: {
    children: React.ReactNode;
    returnTo?: string;
  }) => (
    <div data-testid="cabinet-shell" data-return-to={returnTo ?? ""}>
      {children}
    </div>
  ),
}));

vi.mock("@/components/repair-projects/RepairProjectsPersonWorkspace", () => ({
  RepairProjectsPersonWorkspace: ({
    personKey,
  }: {
    pageEyebrow: string;
    personKey: string;
  }) => {
    workspaceProps.personKey = personKey;
    return <div data-testid="person-workspace" data-person-key={personKey} />;
  },
}));

import ProjectsPersonPage from "@/app/projects/people/[key]/page";

describe("ProjectsPersonPage", () => {
  beforeEach(() => {
    sessionUser.value = { id: "u1" };
    workspaceProps.personKey = "";
    workspaceProps.returnTo = "";
  });

  it("decodes encoded route key before workspace lookup", async () => {
    const ui = await ProjectsPersonPage({
      params: Promise.resolve({ key: "user%3Aabc" }),
    });
    render(ui);
    expect(workspaceProps.personKey).toBe("user:abc");
    expect(screen.getByTestId("person-workspace")).toHaveAttribute(
      "data-person-key",
      "user:abc",
    );
    expect(workspaceProps.returnTo).toBe("/projects/people/user%3Aabc");
  });
});