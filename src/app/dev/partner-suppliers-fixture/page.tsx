import { notFound } from "next/navigation";
import styles from "@/components/partner-1c-catalog/Partner1cCatalog.module.css";
import { PartnerSuppliersApplyFixture } from "./PartnerSuppliersApplyFixture";
import { PartnerSuppliersCatalogFixture } from "./PartnerSuppliersCatalogFixture";
import { PartnerSuppliersListFixture } from "./PartnerSuppliersListFixture";
import type { SupplierModerationStatus } from "@/lib/partner-supplier-card/types";

type Props = {
  searchParams: Promise<{ view?: string; status?: string; scenario?: string; theme?: string }>;
};

function asStatus(raw: string | undefined): SupplierModerationStatus {
  if (
    raw === "APPROVED" ||
    raw === "DRAFT" ||
    raw === "PENDING" ||
    raw === "REVISED" ||
    raw === "REJECTED" ||
    raw === "REVOKED"
  ) {
    return raw;
  }
  return "DRAFT";
}

function asScenario(raw: string | undefined): "default" | "error" | "success" | "server-error" {
  if (raw === "error" || raw === "success" || raw === "server-error") return raw;
  return "default";
}

function asTheme(raw: string | undefined): "light" | "dark" {
  return raw === "dark" ? "dark" : "light";
}

/** Превью вкладки «Поставщики» и каталога поставщика на фикстурах (только dev). */
export default async function PartnerSuppliersFixturePage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const { view, status, scenario, theme: themeRaw } = await searchParams;
  const catalog = view === "catalog";
  const apply = view === "apply";
  const theme = asTheme(themeRaw);

  return (
    <main
      data-theme={theme}
      data-testid={`partner-suppliers-fixture-${theme}`}
      style={{
        boxSizing: "border-box",
        width: "100%",
        maxWidth: 1310,
        minWidth: 0,
        margin: "0 auto",
        padding: "16px",
        overflowX: "clip",
        background: theme === "dark" ? "#171a17" : "#f6f5f3",
        color: theme === "dark" ? "#f0f1ec" : "#252923",
        minHeight: "100vh",
      }}
    >
      <div className={`stack pc-section ${styles.catalogScope}`}>
        {apply ? (
          <PartnerSuppliersApplyFixture status={asStatus(status)} scenario={asScenario(scenario)} />
        ) : catalog ? (
          <PartnerSuppliersCatalogFixture />
        ) : (
          <PartnerSuppliersListFixture />
        )}
      </div>
    </main>
  );
}
