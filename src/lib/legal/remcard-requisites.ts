/**
 * RemCard contract-party requisites for authenticated partners only.
 * Do not import from public/unauthenticated routes or opengraph metadata.
 */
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
      value:
        "Краснодарский край, г. Краснодар, ул. Красных Партизан, д. 1/3, корп. 8, кв. 68",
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
