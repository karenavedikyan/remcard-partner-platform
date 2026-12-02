import { notFound } from "next/navigation";
import { Partner1cCatalogWorkspace } from "@/components/partner-1c-catalog/Partner1cCatalogWorkspace";
import {
  fetchPartnerCatalogSnapshot,
  snapshotForAudience,
  stripCostFromModels,
  type PartnerCatalogSnapshot,
} from "@/lib/partner-1c-catalog/api";
import {
  accessDeniedNotice,
  catalogApiErrorNotice,
  demoCatalogNotice,
} from "@/lib/partner-1c-catalog/snapshot-load";
import { defaultPublicationState } from "@/lib/partner-1c-catalog/models";
import { buildPartnerModels } from "@/lib/partner-1c-catalog/models";
import { optovikFixtureProducts } from "@/lib/partner-1c-catalog/fixtures";
import { partner1cCatalogFeatureEnabled } from "@/lib/partner-1c-catalog/constants";
import { emptyCatalogListUiAccess } from "@/lib/partner-1c-catalog/catalog-access";
import {
  adaptNavigatorCabinetModelDetail,
  fixtureNavigatorCabinetModelDetailWithApiBranches,
} from "@/lib/partner-1c-catalog/navigator-model-detail";
import { catalogBranchesFromNavigator } from "@/lib/partner-1c-catalog/branches";
import type { NavigatorCabinetBranchOption, NavigatorCabinetModelDetail } from "@/lib/partner-1c-catalog/navigator-types";
import meta3 from "@/lib/partner-1c-catalog/fixtures/cabinet-meta-branches-real.json";
import meta10 from "@/lib/partner-1c-catalog/fixtures/cabinet-meta-branches-real-10.json";
import realDetail3 from "@/lib/partner-1c-catalog/fixtures/cabinet-model-detail-real-3branches.json";
import realDetail10 from "@/lib/partner-1c-catalog/fixtures/cabinet-model-detail-real-10branches.json";

type Props = {
  searchParams: Promise<{
    role?: string;
    branchStock?: string;
    model?: string;
    branchSet?: string;
    scenario?: string;
  }>;
};

export default async function CatalogDevFixturePage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production" || !partner1cCatalogFeatureEnabled()) {
    notFound();
  }

  const { role, branchStock, model: modelId, branchSet, scenario } = await searchParams;
  const employee = role === "employee";
  let models = employee
    ? stripCostFromModels(buildPartnerModels(optovikFixtureProducts()))
    : buildPartnerModels(optovikFixtureProducts());

  const baseSnap = fetchPartnerCatalogSnapshot(null);
  let branches = baseSnap.branches;
  let publication = baseSnap.publication;

  const realMeta: NavigatorCabinetBranchOption[] | null =
    branchSet === "real3"
      ? (meta3 as NavigatorCabinetBranchOption[])
      : branchSet === "real10"
        ? (meta10 as NavigatorCabinetBranchOption[])
        : null;
  if (realMeta) {
    branches = catalogBranchesFromNavigator(realMeta);
    publication = defaultPublicationState(branches.map((b) => b.id));
  }

  const captureBranchStock =
    branchStock === "known" || branchStock === "unknown" ? branchStock : null;
  const openId = modelId?.trim() || "p004";
  if (branchSet === "real3" || branchSet === "real10") {
    const dto = (branchSet === "real3" ? realDetail3 : realDetail10) as NavigatorCabinetModelDetail;
    const detailed = adaptNavigatorCabinetModelDetail(dto, { manage: !employee });
    models = models.map((m) => (m.id === openId ? detailed : m));
  } else if (captureBranchStock) {
    const dto = fixtureNavigatorCabinetModelDetailWithApiBranches(captureBranchStock);
    const detailed = adaptNavigatorCabinetModelDetail(dto, { manage: !employee });
    models = models.map((m) => (m.id === openId ? detailed : m));
  }

  const access = emptyCatalogListUiAccess(employee ? "employee-fixture" : "owner-fixture");
  access.canSeeOwnerEconomics = !employee;
  let snap: PartnerCatalogSnapshot = snapshotForAudience({
    ...baseSnap,
    manage: !employee,
    models,
    branches,
    publication,
    access,
  });

  if (scenario === "real733") {
    snap = {
      ...snap,
      source: "real",
      notice: null,
      listMeta: {
        totalModels: 733,
        totalVariants: 4762,
        page: 1,
        pageSize: 40,
        hasMore: true,
        counts: { live: 476, hidden: 200, nophoto: 41, noprice: 16, placeholder: 0 },
      },
      organizationId: "org-optovik-fixture",
    };
  } else if (scenario === "api-error") {
    snap = {
      ...snap,
      source: "real",
      models: [],
      notice: catalogApiErrorNotice({ httpStatus: 502, message: "Bad Gateway" }),
      listMeta: null,
    };
  } else if (scenario === "demo-reason") {
    snap = {
      ...snap,
      source: "fixture",
      notice: demoCatalogNotice(),
    };
  } else if (scenario === "nophoto390") {
    const nophotoModels = buildPartnerModels([
      {
        id: "nophoto-demo",
        cat: "hardware",
        name: "Ламинат без фото",
        price: 3200,
        unit: "м²",
        imgs: [],
        seller: "optovik",
        avail: "in",
        cabinetStatus: "nophoto",
      },
      {
        id: "placeholder-demo",
        cat: "hardware",
        name: "Плинтус на сайте без фото",
        price: 450,
        unit: "шт",
        imgs: [],
        seller: "optovik",
        avail: "in",
        cabinetStatus: "placeholder",
        showWithoutPhoto: true,
      },
    ]);
    snap = {
      ...snap,
      manage: true,
      models: [...nophotoModels, ...models.slice(0, 6)],
      source: "fixture",
      listMeta: {
        totalModels: nophotoModels.length + 6,
        totalVariants: null,
        page: 1,
        pageSize: 40,
        hasMore: false,
        counts: { live: 4, hidden: 1, nophoto: 2, noprice: 0, placeholder: 1 },
      },
    };
  } else if (scenario === "denied") {
    snap = {
      ...snap,
      source: "real",
      models: [],
      notice: accessDeniedNotice({
        enabled: true,
        canAccess: false,
        organizationId: "org-optovik-fixture",
        code: "FORBIDDEN",
        error: "Нет права catalog",
      }),
    };
  }

  return (
    <main style={{ maxWidth: 1310, margin: "0 auto", padding: "24px 16px", overflowX: "clip" }}>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ margin: "8px 0" }}>Каталог (fixture)</h1>
        <p className="muted" style={{ margin: 0 }}>
          {employee ? "Сотрудник" : "Владелец"} · ?role=employee для вида сотрудника
        </p>
      </header>
      <Partner1cCatalogWorkspace snapshot={snap} />
    </main>
  );
}