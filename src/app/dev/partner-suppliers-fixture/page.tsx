import { notFound } from "next/navigation";
import styles from "@/components/partner-1c-catalog/Partner1cCatalog.module.css";
import { PartnerSuppliersApplyFixture } from "./PartnerSuppliersApplyFixture";
import { PartnerSuppliersCatalogFixture } from "./PartnerSuppliersCatalogFixture";
import { PartnerSuppliersListFixture } from "./PartnerSuppliersListFixture";

type Props = {
  searchParams: Promise<{ view?: string }>;
};

/** Превью вкладки «Поставщики» и каталога поставщика на фикстурах (только dev). */
export default async function PartnerSuppliersFixturePage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const { view } = await searchParams;
  const catalog = view === "catalog";
  const apply = view === "apply";

  return (
    <main
      data-theme="light"
      style={{
        boxSizing: "border-box",
        width: "100%",
        maxWidth: 1310,
        minWidth: 0,
        margin: "0 auto",
        padding: "16px",
        overflowX: "clip",
      }}
    >
      <div className={`stack pc-section ${styles.catalogScope}`}>
        {apply ? (
          <PartnerSuppliersApplyFixture />
        ) : catalog ? (
          <PartnerSuppliersCatalogFixture />
        ) : (
          <PartnerSuppliersListFixture />
        )}
      </div>
    </main>
  );
}