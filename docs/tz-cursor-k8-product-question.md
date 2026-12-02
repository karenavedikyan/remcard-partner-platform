# K8 — вопрос по товару (контракт для кабинета П7)

Синхронизировано с веткой бэкенда `cursor/market-product-question` (кабинет П7).

## Модель

- `originKind`: `PRODUCT_QUESTION` на записи `ClientAppealRecord` (list + detail).
- KPI receiving не включают вопросы — считает K8.

### Объект `productQuestion` на appeal

```ts
type ProductQuestionThreadMessage = {
  id: string;
  at: string;
  authorLabel: string;
  side: "client" | "partner";
  text: string;
};

type ProductQuestionWire = {
  status: "new" | "answered";
  productTitle: string;
  productPublicUrl: string;
  summary: string;
  thread: ProductQuestionThreadMessage[];
  bot?: { connected: boolean; channel?: "telegram" | "max" };
};
```

### List GET

- Query: `source=question` (наряду с `cert`, `manual`, `all`).

### Ответ продавца

`POST /api/pro/client-appeals/{id}/question-reply`

Request: `{ "text": "…" }` (до 500 символов).

Response: обновлённое detail-окружение (appeal с `productQuestion`, revision, history).