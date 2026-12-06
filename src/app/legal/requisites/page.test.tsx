import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  REGISTRATION_ADDRESS_FALLBACK,
  remcardRequisites,
  resolveRemcardRequisiteFields,
} from "@/lib/legal/remcard-requisites";

const sessionUser = vi.hoisted(() => ({ value: null as unknown }));
const requirePro = vi.hoisted(() => vi.fn(async () => sessionUser.value));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

vi.mock("@/lib/session", () => ({
  getSessionUser: async () => sessionUser.value,
  requireProPageUser: requirePro,
}));

vi.mock("@/lib/auth-config", () => ({
  getLegalSiteUrl: () => "https://remcard.ru",
}));

vi.mock("@/components/layout/CabinetShell", () => ({
  CabinetShell: ({ children }: { children: ReactNode }) => <main data-testid="cabinet-shell">{children}</main>,
}));

vi.mock("@/components/auth/SessionGate", () => ({
  SessionGate: ({ returnTo }: { returnTo?: string }) => (
    <div data-testid="session-gate" data-return-to={returnTo ?? ""} />
  ),
}));

vi.mock("@/components/ui/PageHeading", () => ({
  PageHeading: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

vi.mock("@/components/ui/Panel", () => ({
  Panel: ({ children }: { children: ReactNode }) => <section>{children}</section>,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    target?: string;
    rel?: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import LegalRequisitesPage, { metadata } from "./page";

describe("/legal/requisites", () => {
  beforeEach(() => {
    sessionUser.value = null;
    requirePro.mockClear();
    requirePro.mockImplementation(async () => sessionUser.value);
  });

  it("sends unauthenticated users to login via SessionGate", async () => {
    sessionUser.value = null;
    render(await LegalRequisitesPage());
    const gate = screen.getByTestId("session-gate");
    expect(gate).toHaveAttribute("data-return-to", "/legal/requisites");
    expect(requirePro).not.toHaveBeenCalled();
  });

  it("shows all six requisite rows and the public-offer link for an authenticated partner", async () => {
    sessionUser.value = {
      id: "u1",
      role: "PRO",
      staffRole: null,
      isBlocked: false,
    };
    requirePro.mockResolvedValue(sessionUser.value);

    render(await LegalRequisitesPage());

    expect(screen.getByRole("heading", { name: remcardRequisites.title })).toBeInTheDocument();
    expect(screen.getByTestId("cabinet-shell")).toBeInTheDocument();

    const fields = screen.getByTestId("remcard-requisites-fields");
    for (const field of resolveRemcardRequisiteFields()) {
      expect(within(fields).getByText(field.label)).toBeInTheDocument();
      expect(within(fields).getByText(field.value)).toBeInTheDocument();
    }

    const offer = screen.getByRole("link", { name: remcardRequisites.offerLinkLabel });
    expect(offer).toHaveAttribute("href", "https://remcard.ru/legal/public-offer-pro");
    expect(screen.getByTestId("remcard-requisites-footnote")).toHaveTextContent(
      remcardRequisites.footnote,
    );
  });

  it("reads the registration address from server env, with fallback", () => {
    const withEnv = resolveRemcardRequisiteFields({ REMCARD_REQUISITES_REGISTRATION_ADDRESS: "г. Тест, ул. Пример, 1" });
    expect(withEnv.find((f) => f.label === "Адрес регистрации")?.value).toBe("г. Тест, ул. Пример, 1");
    const without = resolveRemcardRequisiteFields({});
    expect(without.find((f) => f.label === "Адрес регистрации")?.value).toBe(REGISTRATION_ADDRESS_FALLBACK);
    expect(without).toHaveLength(6);
  });

  it("exposes noindex metadata", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
