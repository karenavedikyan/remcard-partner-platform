import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Partner1cCatalogWorkspace } from "./Partner1cCatalogWorkspace";
import { fetchPartnerCatalogSnapshot } from "@/lib/partner-1c-catalog/api";
import { fixtureOptovikOwnerProContext } from "@/lib/employee-workspace-data/fixtures";
import {
  accessDeniedNotice,
  catalogApiErrorNotice,
  emptyCatalogNotice,
} from "@/lib/partner-1c-catalog/snapshot-load";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

describe("Partner1cCatalogWorkspace data states", () => {
  it("shows demo notice for fixture source", () => {
    const snap = fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
    render(<Partner1cCatalogWorkspace snapshot={snap} canReload={false} />);
    expect(screen.getByTestId("pc-catalog-demo-notice")).toBeTruthy();
    expect(screen.getByTestId("pc-page-intro")).toHaveTextContent(
      "Ваши товары из 1С на сайте RemCard и заявки клиентов",
    );
  });

  it("shows error with retry", () => {
    const base = fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
    render(
      <Partner1cCatalogWorkspace
        canReload={false}
        snapshot={{
          ...base,
          source: "real",
          models: [],
          notice: catalogApiErrorNotice({ httpStatus: 503, message: "Service Unavailable" }),
        }}
      />,
    );
    expect(screen.getByTestId("pc-catalog-error")).toBeTruthy();
    expect(screen.getByTestId("pc-catalog-retry")).toBeTruthy();
  });

  it("shows empty catalog without list", () => {
    const base = fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
    render(
      <Partner1cCatalogWorkspace
        canReload={false}
        snapshot={{
          ...base,
          source: "real",
          models: [],
          notice: emptyCatalogNotice("org-empty"),
        }}
      />,
    );
    expect(screen.getByTestId("pc-catalog-onboarding")).toBeTruthy();
    expect(screen.getByTestId("pc-own-add-manual")).toBeTruthy();
    expect(screen.queryByTestId("pc-list")).toBeNull();
    expect(screen.queryByTestId("pc-tab-items")).toBeNull();
  });

  it("shows access reason on fixture notice", () => {
    const base = fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
    render(
      <Partner1cCatalogWorkspace
        canReload={false}
        snapshot={{
          ...base,
          source: "real",
          models: [],
          notice: accessDeniedNotice({
            enabled: true,
            canAccess: false,
            organizationId: "org-733",
            code: "FORBIDDEN",
          }),
        }}
      />,
    );
    expect(screen.getByTestId("pc-catalog-demo-notice")).toHaveTextContent("org-733");
  });
});