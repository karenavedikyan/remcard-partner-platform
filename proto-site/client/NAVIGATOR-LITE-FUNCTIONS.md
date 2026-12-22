# Navigator lite — retained functions (styled)

Branch `prototype/lite-functions-styled-20261108` from `74e5560`.

## Restored in lite UI (no full/list/steps/focus switches)

| Function | Where in lite | Honest limits |
|----------|----------------|---------------|
| Start date + forecast + stage-day total | Sidebar **Календарь** panel + **Инструменты → Календарь** modal | Modal saves start only on **Сохранить**; Cancel/backdrop does not write. Shared: date read-only. |
| Active timer overview | Calendar panel + modal list | Derived from existing `p.timers` + `NAV.timerConfigs`. |
| Weekly task plan + day summary | **План на неделю** panel | `goto-task` jumps to L1+L2 in lite (no `stageModes` write). |
| Navigator level + achievements | **Уровень и достижения** panel + level pill in header | Same `D.achievements` / `totals()` as before; not wallet tiers. |
| Saving tips / common mistakes | **Знания** in sidebar when tips «Показывать рядом»; **Инструменты → Знания** when «По запросу» | Same `D.savingTips` / `D.commonMistakes`; critical warnings/QC always visible. |
| Participation profile | Header `<select data-n="profile">` | Participation setting only; does not change render mode. Shared: label only. |
| Room-only scope | Notice + **Показать весь объект** (`room-all`) | Clears `roomType` only. |
| Current-step focus | **FAB** при ширине ≤760px; на desktop — **Инструменты → Текущий шаг** | `focusL1` + `liteSkipIntro` (без записи intro). |
| Wallet | Single **Деньги** card | One budget card; no extra tiers. |

## Controls / routes

- **Инструменты** — unchanged grouped modal (no «Подробный режим»).
- **Search / Menu** — header icons (same handlers as legacy ctx strip).
- All bulk/task/meta flows unchanged from `74e5560` acceptance.

## Tests

```bash
node docs/ui-v2/prototype/tests/navigator-lite-functions.test.mjs
node docs/ui-v2/prototype/tests/run-accepted-and-nav-ux.mjs
```
