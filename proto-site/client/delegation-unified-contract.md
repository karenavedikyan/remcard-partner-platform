# Unified delegation (prototype P0)

Scope: `docs/ui-v2/prototype` demo only — no production APIs.

## Principles

- No global Self/Master mode. UI follows **concrete scope** + assignment/report state.
- **Own work**: checklist, notes, QC, photos, catalog actions — **no** legacy «Приёмка работ» block.
- **Delegation**: local demo assignment per scope; completion only after owner **accept** of an executor report.
- Multiple **active assignments** per project; one **active assignee per leaf task**.

## Scopes (one modal flow)

| Label | `scopeKind` | Selection in modal |
|-------|-------------|-------------------|
| Пункты | `points` | One or more leaf checkboxes (pre-filled from task dots / multi-select) |
| Подэтапы | `l2` | One or more substages grouped by stage; current substage preselected |
| Этапы | `l1` | One or more stages; current stage preselected |
| Весь ремонт | `project` | All eligible leaves; entry via **Действия → Поручить весь ремонт** |

Collapsed **«Уточнить выбор»** (default closed on mobile) holds grouped checkboxes and named preview; top line shows scope title and «N пунктов». Assignment stores sorted `l1Ids` / `l2Ids` and task snapshot.

Excluded from a new assignment: completed tasks, tasks already assigned elsewhere, tasks with a pending report.

## State (in-memory / `RCDemoMem`)

```text
assignments[]     — { id, sig, scopeKind, l1Id, l2Id, taskIds, executor, status }
pendingReports[]  — { id, assignmentId, taskIds, comment, status }
taskDemo{}        — per-task phase: assigned | review | accepted
```

Legacy single `assignment` / `pendingReport` hydrated once via `migrateLegacyState`.

## Owner UX

- **Поручить** → modal: scope chips, eligible count, required executor, «Создать поручение».
- **Подробнее**: help/resources only (no contractor accept/remark).
- Scoped **notice** + compact **summary** on the current step when relevant.
- **Проверить** (review modal): accept or return with required reason.
- Bulk / «Отметить все»: **own** tasks only; delegated skipped.

## Demo executor

Collapsed **«Демо: действия исполнителя»** in assignment modal — simulate report / refresh only.

## Readonly / guards

`shared` projects: no mutations; no attribution leakage in HTML helpers.
