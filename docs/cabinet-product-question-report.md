# Отчёт: П7 — вопрос по товару в кабинете партнёра

## Что сделано

- Добавлен источник списка **«Вопрос по товару»** (`source=question`) в фильтр «Источник» (после «Вручную») для классического списка и PROF-таблицы.
- Строка списка: клиент, тема «товар — суть», источник **«Клиент с сайта»**, пилюли **«Новый вопрос»** / **«Отвечен»**, сумма **«—»**, выбор строк и bulk archive/trash без изменения правил для остальных источников; для вопросов этап в bulk-edit заблокирован.
- Карточка вопроса: блок статуса с пояснением, переписка (клиент слева / партнёр справа), ответ до 500 символов, `POST …/question-reply` с телом `{ text }`, история, боковая колонка «Клиент / Товар / Уведомления»; `productQuestion.bot.connected` для блока уведомлений.
- Маршрутизация: вопросы открываются в `ReceivingProductQuestionDetailHost`, не в воронке CRM и не в PROF side panel.
- P1 allowlist: `POST /api/pro/client-appeals/:id/question-reply`.

## Файлы (основные)

| Область | Пути |
|--------|------|
| Контракт K8 (черновик в репо) | `docs/tz-cursor-k8-product-question.md` |
| Типы, парсинг wire | `src/lib/clients-parity/product-question-contract.ts` |
| List/detail API | `src/lib/clients-parity/receiving-appeals-api.ts` |
| PROF-адаптер | `src/lib/clients-parity/prof-appeals-adapter.ts` |
| UI списка | `ReceivingAppealsList.tsx`, `ReceivingAppealsProfTable.tsx` |
| UI карточки | `ReceivingProductQuestionDetailView.tsx`, `ReceivingProductQuestionDetailHost.tsx`, `product-question-detail-bridge.ts` |
| Workspace | `ReceivingAppealsWorkspace.tsx` |
| Стили (390: safe-area, без горизонтальной прокрутки переписки) | `receiving.module.css` |
| Демо для тестов | `product-question-demo-fixtures.ts` |
| Прокси | `src/lib/remcard-proxy.ts` |

## Контракт API

Контракт K8 (ветка `cursor/market-product-question`): `originKind: PRODUCT_QUESTION`, объект `productQuestion` (включая `bot`), list filter `source=question`, ответ `POST …/question-reply` с `{ text }`. Описание: `docs/tz-cursor-k8-product-question.md`.

## Прототип

- Ветка **`reference/prototype-2026-11-30`**: в `partner/client-appeals.js` / `client-appeals.css` **нет** функций `renderQuestionDetail` / `isQuestionAppeal` и стилей П7 (проверено `git show reference/prototype-2026-11-30:partner/client-appeals.js`).
- Локальная копия `artifacts/catalog-reference/prototype/partner/client-appeals.js` — та же, без П7.
- PDF макета `proto-p7-vopros-po-tovaru-kabinet.pdf` в репозитории не найден.
- Верстка сверялась с текстом ТЗ и существующими паттернами receiving (detail layout, pills, panel stack).

## Проверки

База ветки: `a5db8c049e683052c6c6e251de9dc65d6f1d8ad2` (прод-SHA).

| Проверка | Результат |
|----------|-----------|
| `npx tsc --noEmit` | 0 ошибок |
| `npm run build` | OK |
| `npx vitest run` (полный) | 730 файлов OK / **18 failed** (57 тестов; падения в partners/UI, не в П7) |
| Vitest П7 (4 файла) | 8 тестов, OK |
| E2E браузер 390 / 1280 | Не выполнялся против живого бэкенда (K8 не выкатан); в CSS заданы `@media (max-width: 480px)`, `overflow-wrap`, отступ кнопки от нижнего меню через `safe-area` + `margin-bottom` |

## Расхождения с прототипом

- Нет эталонного JS/CSS/PDF П7 в доступных ветках — возможны отличия в отступах и типографике до появления макета в `reference/prototype-2026-11-30`.
- PROF-таблица: добавлен отдельный селект «Источник» (тип: сертификат / вручную / вопрос), рядом с существующим «Источник обращения» (каналы MANUAL).

## Тексты вне ТЗ (предложенные)

- При отсутствии бота: **«Бот не подключён. Подключите его в профиле, чтобы получать вопросы в мессенджере.»** со ссылкой на **`/notifications`** (настройки уведомлений кабинета).
- Уведомление после ответа: **«Ответ отправлен клиенту»**.

## Ограничения

- PR не открывался, merge и выкладка не выполнялись (по заданию).
- На проде до ответа K8 список/карточка вопросов появятся только при реальных wire-данных; KPI исключение вопросов — ответственность бэкенда по контракту.