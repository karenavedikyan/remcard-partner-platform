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