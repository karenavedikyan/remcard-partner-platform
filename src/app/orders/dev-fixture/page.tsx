import { notFound } from "next/navigation";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import { partnerOrderFixtureC2 } from "@/lib/partner-orders/fixtures";
import { PartnerOrdersWorkspace } from "@/components/partner-orders/PartnerOrdersWorkspace";

/** Локальное превью экрана заказов (только NODE_ENV !== production). */
export default function PartnerOrdersDevFixturePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const variant = CABINET_VARIANTS.c2;
  const previewItems = [
    partnerOrderFixtureC2(),
    partnerOrderFixtureC2({
      id: "po-c2-2",
      number: 11,
      title: "Балконный блок",
      stageIndex: 3,
      waitingCustomer: true,
    }),
  ];

  return (
    <main
      style={{
        boxSizing: "border-box",
        width: "100%",
        maxWidth: 1200,
        minWidth: 0,
        margin: "0 auto",
        padding: "32px clamp(16px, 4vw, 32px)",
      }}
      data-testid="partner-orders-dev-fixture"
    >
      <PartnerOrdersWorkspace variant={variant} variantId="c2" previewItems={previewItems} />
    </main>
  );
}