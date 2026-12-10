# Repair projects API (cabinet + navigator)

Базовый префикс кабинета: `/api/pro/repair-projects`.

## Модели

### RepairProject (фрагмент жизненного цикла)

| Поле | Тип | Описание |
| --- | --- | --- |
| `archivedAt` | `DateTime?` | Момент архивации |
| `deletedAt` | `DateTime?` | Мягкое удаление (корзина) |
| `purgeAt` | `DateTime?` | Автоудаление после 7 дней в корзине |
| `downloadForWorkers` | `boolean` | Исполнителям можно скачивать «Для заказчика» (по умолчанию `false`) |

### RepairProjectEvent

Только добавление записей (`id`, `projectId` без жёсткой связи после purge, `at`, `actorId`, `actorName`, `kind`, `meta` Json).

## Список проектов

`GET /api/pro/repair-projects?scope=active|archive|trash`

- `scope` по умолчанию `active`.
- Ответ: `projects[]`, `counts { active, archive, trash, all, action, active, done }` (для `scope=active` — счётчики фильтров «Все» / «Ваш ход» / «В работе» / «Сданы»; `archive` и `trash` — размеры вкладок).
- У карточки: `archivedAt`, `deletedAt`, `purgeAt`, `daysLeft`, `canManage` (пользователь — ведущий).

Архивные и удалённые проекты не входят в задачи и покупки (`scope=active`).

## Одиночные действия (только ведущий, иначе `403` + `code: not_lead`)

| Метод | Путь | Описание |
| --- | --- | --- |
| `POST` | `/:id/archive` | В архив |
| `POST` | `/:id/unarchive` | Вернуть из архива |
| `POST` | `/:id/trash` | В корзину (7 дней) |
| `POST` | `/:id/restore` | Из корзины |
| `DELETE` | `/:id/purge` | Удалить навсегда (только из корзины) |

## Групповые действия

`POST /api/pro/repair-projects/bulk`

```json
{ "action": "archive|unarchive|trash|restore|purge", "ids": ["…"] }
```

Ответ:

```json
{
  "done": ["id1"],
  "skipped": [{ "id": "id2", "reason": "not_lead|wrong_state|not_found" }]
}
```

## Права

`PATCH /api/pro/repair-projects/:id` — заказчик (`customer` как при создании), `address`, `workStartDate`, `workFinishDate`. Ответ: полная карточка `{ viewer, r }`.

`PATCH /api/pro/repair-projects/:id/rights`

```json
{ "downloadForWorkers": true }
```

Только ведущий.

## Журнал

`GET /api/pro/repair-projects/:id/events` → `[{ id, at, actorName, kind, meta }]`, только ведущий.

## Выгрузка

`POST /api/pro/repair-projects/:id/export`

```json
{ "version": "customer|full", "format": "pdf|zip" }
```

- Файл в ответе (`Content-Disposition`), событие в журнале.
- `full` и журнал — только ведущий; исполнитель — `customer` при `downloadForWorkers`.

## Фоновая очистка

`POST /api/cron/repair-projects-purge` (секрет) — удаляет проекты с `purgeAt < now` вместе с файлами; идемпотентен.

## Публичный доступ

При архивации/удалении гостевые ссылки возвращают `410` или `errorCode: repair_project_unavailable`.

## Копия, передача и загрузка проекта (M9)

### Поля в ответах

У проекта в `GET /:id` и в списке (для ведущего): `pendingTransfer: null | { id, kind: "member"|"link", toName, createdAt, expiresAt, token? }`.  
`token` только при `kind=link` (кабинет строит `/projects?transfer=<token>`).

### Копия

`POST /:id/copy` — только ведущий (`403` + `not_lead`). Архив/корзина: `409` + `wrong_state`. Ответ `201` `{ id }`.

### Импорт

`POST /import` — `multipart/form-data`, поле `file` (ZIP до 50 МБ). Ответ `201` `{ id }`.  
Ошибки: `413` `import_too_large`; `400` `import_not_zip`, `import_no_project_json`, `import_customer_version`, `import_unsupported_version`, `import_invalid`.

Формат выгрузки: `REPAIR_PROJECT_EXPORT_JSON_VERSION = 2`; в ZIP «Полная» в `project.json` блок `restore` для восстановления.

### Передача

| Метод | Путь | Описание |
| --- | --- | --- |
| `POST` | `/:id/transfer` | Тело `{ to: "member", memberId }` или `{ to: "link" }`. Ответ `200` — карточка с `pendingTransfer`. |
| `DELETE` | `/:id/transfer` | Отмена ожидающей передачи |
| `GET` | `/transfers/incoming` | `{ items: [{ id, projectId, projectName, fromName, createdAt }] }` |
| `POST` | `/transfers/:id/accept` | `{ projectId }` |
| `POST` | `/transfers/:id/decline` | `{ ok: true }` |
| `GET` | `/transfers/link/:token` | `{ state, projectName?, fromName?, expiresAt? }` |
| `POST` | `/transfers/link/:token/accept` | `{ projectId }` |
| `POST` | `/transfers/link/:token/decline` | `{ ok: true }` |

Коды: `transfer_pending`, `transfer_bad_member`, `transfer_own`, `transfer_wrong_partner_type`, `transfer_unavailable` (410).

### Журнал (дополнительные `kind`)

`copied`, `created` (с `copiedFrom` / `imported`), `transfer_offered`, `transfer_cancelled`, `transfer_accepted`, `transfer_declined`.