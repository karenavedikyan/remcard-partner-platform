import { PageHeading } from "@/components/ui/PageHeading";

export function PartnerOrdersUnavailable() {
  return (
    <>
      <PageHeading
        eyebrow="СПЕЦИАЛИСТ"
        title="Заказы"
        description="Экран заказов доступен для форматов С-2, С-4 и С-5 после настройки направления в профиле."
        compact
      />
      <p data-testid="partner-orders-unavailable">
        Заказы по шагам появятся, когда в профиле выбрано подходящее направление работы.
      </p>
    </>
  );
}