# Отчёт: дата регистрации партнёра в админке (кабинет)

## Что изменено

- В тип `PartnerRegistryItem` (`src/lib/prof-admin-partners-api.ts`) добавлено опциональное поле `createdAt` (ISO-строка) и тип сортировки `PartnerRegistrySort` (`registered_desc` | `registered_asc`).
- Колонка «Регистрация» в реестре (`AdminPartnersRegistryList.tsx`): под меткой «Активный/Демо» выводится дата `дд.мм.гггг` в `Europe/Moscow`; если `createdAt` нет (до выката бэкенда) — ячейка пустая. На 390 px / card-виде дата показывается в карточке строки.
- Рядом с фильтрами добавлен select «Сначала новые» / «Сначала старые» (`sort=registered_desc|registered_asc`); по умолчанию параметр `sort` не передаётся (прежний серверный порядок).
- В карточке партнёра (`AdminPartnersPartnerDetailDialog.tsx`) добавлен блок сведений со строкой «Дата регистрации» (дата и время, MSK); при отсутствии поля значение пустое.
- Текст подсказки под таблицей не менялся.
- Метка «Активный/Демо», фильтры, права, прочие API и тексты не менялись.

## Файлы

| Область | Пути |
|--------|------|
| API-типы | `src/lib/prof-admin-partners-api.ts` |
| Форматирование даты | `src/app/admin/partners/partnerRegistryPresentation.ts` |
| Реестр / клиент / карточка | `AdminPartnersRegistryList.tsx`, `AdminPartnersClient.tsx`, `AdminPartnersPartnerDetailDialog.tsx` |
| Стили | `AdminPartners.module.css` |
| Тесты | `partnerRegisteredAt.test.ts`, `AdminPartnersRegisteredAt.test.tsx` |

## Проверки

База ветки: `f084478a81ac5790ee8ef2dc3344196022087171` (`fix/p7-question-reply-csrf`).

| Проверка | Результат |
|----------|-----------|
| `npx tsc --noEmit` | 0 ошибок |
| `NODE_OPTIONS=--max-old-space-size=6144 npx next build` | OK |
| `npx vitest run src/app/admin/partners` | 29 файлов / 131 тест, OK |

## Порядок выката

Сначала бэкенд (поле `createdAt` и `sort` в `/api/admin/partners/registry`), затем кабинет. До выката бэкенда кабинет показывает пустую ячейку даты и не передаёт `sort` при значении «По умолчанию».
