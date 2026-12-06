/**
 * RemCard contract-party requisites for authenticated partners only.
 * Do not import from public/unauthenticated routes or opengraph metadata.
 */
/**
 * Full registration address is NOT stored in this (public) repository.
 * It is read on the server from REMCARD_REQUISITES_REGISTRATION_ADDRESS
 * (never NEXT_PUBLIC_*). Without it the page shows a fallback.
 */
const REGISTRATION_ADDRESS_PLACEHOLDER = "__REGISTRATION_ADDRESS__";

export const REGISTRATION_ADDRESS_FALLBACK =
  "Краснодарский край, г. Краснодар (полный адрес — по запросу на remcardofficial@gmail.com)";

export const remcardRequisites = {
  title: "Реквизиты RemCard",
  fields: [
    {
      label: "Сторона договора",
      value: "Индивидуальный предприниматель Аведикян Карен Самвелович",
    },
    {
      label: "ИНН",
      value: "645305757070",
    },
    {
      label: "ОГРНИП",
      value: "320645100007871",
    },
    {
      label: "Адрес регистрации",
      value: REGISTRATION_ADDRESS_PLACEHOLDER,
    },
    {
      label: "E-mail для претензий и юридически значимых сообщений",
      value: "remcardofficial@gmail.com",
    },
    {
      label: "Телефон",
      value: "+7 (918) 636-00-88",
    },
  ],
  footnote:
    "Реквизиты стороны по Оферте для партнёров. Полный адрес не публикуется на сайте и предоставляется только партнёрам и по письменному запросу.",
  offerLinkLabel: "Оферта для партнёров",
  offerPath: "/legal/public-offer-pro",
} as const;

export type RemcardRequisiteField = { label: string; value: string };

/** Server-side only: resolves the registration address from env. */
export function resolveRemcardRequisiteFields(
  env: Record<string, string | undefined> = process.env,
): RemcardRequisiteField[] {
  const address = env.REMCARD_REQUISITES_REGISTRATION_ADDRESS?.trim() || REGISTRATION_ADDRESS_FALLBACK;
  return remcardRequisites.fields.map((field) =>
    field.value === REGISTRATION_ADDRESS_PLACEHOLDER ? { label: field.label, value: address } : { ...field },
  );
}
