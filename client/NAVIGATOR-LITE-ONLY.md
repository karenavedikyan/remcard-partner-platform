# Navigator prototype — lite-only presentation

Прототип `navigator.js` (ветка `prototype/lite-only-20261108`) показывает **только лёгкий режим** (`pageLite`).

- Сохранённые поля проекта (`ui`, `mode`, `stageModes`) **не перезаписываются** при открытии.
- Переключатели «Подробно / По шагам / Просто» (глобальные и на этапе) и выход в полный навигатор сняты с UI.
- В шапке lite — статус **«Лёгкий режим»** (`.lite-mode-label`), кнопка «Инструменты» без изменений.
- Полный макет и обработчики legacy остаются в файле, но `pageNavigator` маршрутизирует только lite (кроме setup / completion).

**Тесты:** `node docs/ui-v2/prototype/tests/navigator-lite-only.test.mjs`  
**Пакет:** `node docs/ui-v2/prototype/tests/run-accepted-and-nav-ux.mjs`

**Селекторы (регрессия):**
- `#nav-main` — основной контент lite
- `.lite-mode-label` — метка режима (не кнопка)
- `[data-n="lite-tools"]` — инструменты
- `[data-n="bulk-complete-ask"]`, `[data-n="bulk-undo"]`, `[data-n="stage-next"]` — bulk / явный переход этапа
- `.task__more` / `[data-n="task-detail"]` — детали задачи через ⋯
- Не должно быть: `[data-n="mode"]`, `[data-n="stage-mode"]`, `[data-n="ui"]` в разметке маршрута
