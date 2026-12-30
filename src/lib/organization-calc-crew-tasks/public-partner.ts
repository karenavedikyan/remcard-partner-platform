import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";

const PUBLIC_CREW_TASK_NOTE =
  "Задание составлено по расчёту. Вопросы задавайте автору расчёта.";

export function doorOfferPartnerFromCalcCrewTaskPublic(
  from: string | null,
): DoorOfferPartnerFields {
  const company = from?.trim() ?? "";
  return {
    company,
    manager: "",
    phone: "",
    messenger: "",
    email: "",
    site: "",
    address: "",
    note: PUBLIC_CREW_TASK_NOTE,
    logo: "",
  };
}