# PARITY-AUDIT cab8 — прототип стр. 171–192 vs код

База кода: ветка `feature/projects-section-m7b-on-integration` @ `e0acd8c65a25a39c8ae54e798ee65317e4c0969e` (рабочая сверка на коммите parity).
Эталон прототипа: `reference/prototype-2026-12-09` (`partner/routes.js`, `project/project.js`, `project/master.js`, `partner/material-requests.js`).

## git ls-remote

```
70e59fa967cc6436407bf84533ea5dd509131611	refs/heads/audit/cab8-parity
e0acd8c65a25a39c8ae54e798ee65317e4c0969e	коммит (база сверки cab8 на feature/projects-section-m7b-on-integration)
0fe18c39ece5b5e1e88978a66ed69cc226d2a39e	refs/heads/feature/projects-section-m7b-on-integration
0308d08da07da3a31e9953e4132bbcdd101ec607	refs/heads/reference/prototype-2026-12-09
```

## Сводка по страницам (число строк таблицы)

| Страница | Строк |
|---------:|------:|
| 171 | 46 |
| 172 | 47 |
| 173 | 22 |
| 174 | 10 |
| 175 | 17 |
| 176 | 9 |
| 177 | 13 |
| 178 | 10 |
| 179 | 8 |
| 180 | 9 |
| 181 | 15 |
| 182 | 75 |
| 183 | 34 |
| 184 | 34 |
| 185 | 90 |
| 186 | 9 |
| 187 | 13 |
| 188 | 17 |
| 189 | 30 |
| 190 | 14 |
| 191 | 18 |
| 192 | 17 |
| **Итого** | **557** |

## Таблица сверки

| страница | элемент | в прототипе | в коде | статус | предлагаемая правка |
|---------:|---------|-------------|--------|--------|---------------------|
| 171 | Onboarding заголовок | Ведите ремонт объекта от старта до финиша | src/components/repair-projects/RepairProjectsOnboarding.tsx | совпало | — |
| 171 | Верхние вкладки | Проекты \| Мои задачи \| Покупки \| Мои расценки | src/components/repair-projects/RtTopTabs.tsx | совпало | — |
| 171 | Карточка: индикатор «Ваш ход» | data-testid="rt-card-act" | src/components/repair-projects/RepairProjectCard.tsx | совпало | — |
| 171 | Кнопка «Создать проект» | data-testid="rt-new" | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 171 | Маркер es-show-demo | data-testid="es-show-demo" | нет | расхождение | добавить es-show-demo |
| 171 | Маркер rt-cond | data-testid="rt-cond" | нет | расхождение | добавить rt-cond |
| 171 | Маркер rt-cond-add | data-testid="rt-cond-add" | нет | расхождение | добавить rt-cond-add |
| 171 | Маркер rt-cond-form | data-testid="rt-cond-form" | нет | расхождение | добавить rt-cond-form |
| 171 | Маркер rt-cond-own-add | data-testid="rt-cond-own-add" | нет | расхождение | добавить rt-cond-own-add |
| 171 | Маркер rt-cond-own-kind | data-testid="rt-cond-own-kind" | нет | расхождение | добавить rt-cond-own-kind |
| 171 | Маркер rt-cond-own-label | data-testid="rt-cond-own-label" | нет | расхождение | добавить rt-cond-own-label |
| 171 | Маркер rt-cond-own-value | data-testid="rt-cond-own-value" | нет | расхождение | добавить rt-cond-own-value |
| 171 | Маркер rt-conds | data-testid="rt-conds" | нет | расхождение | добавить rt-conds |
| 171 | Маркер rt-conds-sum | data-testid="rt-conds-sum" | нет | расхождение | добавить rt-conds-sum |
| 171 | Маркер rt-empty | data-testid="rt-empty" | src/components/repair-projects/RepairProjectsOnboarding.tsx | совпало | — |
| 171 | Маркер rt-excl | data-testid="rt-excl" | нет | расхождение | добавить rt-excl |
| 171 | Маркер rt-excl-add | data-testid="rt-excl-add" | нет | расхождение | добавить rt-excl-add |
| 171 | Маркер rt-excl-item | data-testid="rt-excl-item" | нет | расхождение | добавить rt-excl-item |
| 171 | Маркер rt-excl-own | data-testid="rt-excl-own" | нет | расхождение | добавить rt-excl-own |
| 171 | Маркер rt-excl-toggle | data-testid="rt-excl-toggle" | нет | расхождение | добавить rt-excl-toggle |
| 171 | Маркер rt-list | data-testid="rt-list" | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 171 | Маркер rt-new | data-testid="rt-new" | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 171 | Маркер rt-pf-set | data-testid="rt-pf-set" | нет | расхождение | добавить rt-pf-set |
| 171 | Маркер rt-pfs-${k} | data-testid="rt-pfs-${k}" | нет | расхождение | добавить rt-pfs-${k} |
| 171 | Маркер rt-plan-custom | data-testid="rt-plan-custom" | нет | расхождение | добавить rt-plan-custom |
| 171 | Маркер rt-plan-edit | data-testid="rt-plan-edit" | нет | расхождение | добавить rt-plan-edit |
| 171 | Маркер rt-plan-editor | data-testid="rt-plan-editor" | нет | расхождение | добавить rt-plan-editor |
| 171 | Маркер rt-plan-item | data-testid="rt-plan-item" | нет | расхождение | добавить rt-plan-item |
| 171 | Маркер rt-plan-item-add | data-testid="rt-plan-item-add" | нет | расхождение | добавить rt-plan-item-add |
| 171 | Маркер rt-plan-own-reset | data-testid="rt-plan-own-reset" | нет | расхождение | добавить rt-plan-own-reset |
| 171 | Маркер rt-plan-save | data-testid="rt-plan-save" | нет | расхождение | добавить rt-plan-save |
| 171 | Маркер rt-plan-save-next | data-testid="rt-plan-save-next" | нет | расхождение | добавить rt-plan-save-next |
| 171 | Маркер rt-plan-stages | data-testid="rt-plan-stages" | нет | расхождение | добавить rt-plan-stages |
| 171 | Маркер rt-planbar | data-testid="rt-planbar" | нет | расхождение | добавить rt-planbar |
| 171 | Маркер rt-stage-planfact | data-testid="rt-stage-planfact" | нет | расхождение | добавить rt-stage-planfact |
| 171 | Маршрут приложения | /projects | src/app/projects/page.tsx | совпало | — |
| 171 | Подпись списка | В чужом проекте вы видите только свою часть | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 171 | Пусто (onboarding) | data-testid="rt-empty" | src/components/repair-projects/RepairProjectsOnboarding.tsx | совпало | — |
| 171 | Состояние загрузки | скелет списка (демо без testid) | src/components/repair-projects/RepairProjectsListSkeleton.tsx | совпало | — |
| 171 | Состояние ошибки | повтор загрузки | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 171 | Список карточек | data-testid="rt-list" | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 171 | Тёмная тема | data-theme на html (кабинет) | не найдено «data-theme» в src/components/layout/ThemeToggle.tsx | расхождение | src/components/layout/ThemeToggle.tsx |
| 171 | Фильтры списка | Все \| Ваш ход \| В работе \| Сданы | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 171 | Шапка: eyebrow/title/description | Проекты + «Ремонт объекта от старта до финиша…» | src/lib/repair-projects/copy.ts | совпало | — |
| 171 | Ширина 1386px | десктопная сетка (≥1386px) | src/components/repair-projects/repair-projects.global.css | совпало | — |
| 171 | Ширина 390px | адаптив rt-section (≤680px) | src/components/repair-projects/repair-projects.global.css | совпало | — |
| 172 | data-rt-view | new | src/components/repair-projects/RepairProjectsNewWorkspace.tsx | совпало | — |
| 172 | Вопросы объекта (wq) | renderQuestion в routes.js | src/components/repair-projects/RepairProjectsNewWorkspace.tsx | совпало | — |
| 172 | Загрузка справочников | Загрузка мастера… | src/components/repair-projects/RepairProjectsNewWorkspace.tsx | совпало | — |
| 172 | Маркер rt-actions | data-testid="rt-actions" | нет | расхождение | добавить rt-actions |
| 172 | Маркер rt-assign | data-testid="rt-assign" | нет | расхождение | добавить rt-assign |
| 172 | Маркер rt-calc-${c.id} | data-testid="rt-calc-${c.id}" | нет | расхождение | добавить rt-calc-${c.id} |
| 172 | Маркер rt-calc-add | data-testid="rt-calc-add" | нет | расхождение | добавить rt-calc-add |
| 172 | Маркер rt-done | data-testid="rt-done" | нет | расхождение | добавить rt-done |
| 172 | Маркер rt-done-money | data-testid="rt-done-money" | нет | расхождение | добавить rt-done-money |
| 172 | Маркер rt-done-next | data-testid="rt-done-next" | нет | расхождение | добавить rt-done-next |
| 172 | Маркер rt-est-reset | data-testid="rt-est-reset" | нет | расхождение | добавить rt-est-reset |
| 172 | Маркер rt-estimate | data-testid="rt-estimate" | нет | расхождение | добавить rt-estimate |
| 172 | Маркер rt-facts | data-testid="rt-facts" | нет | расхождение | добавить rt-facts |
| 172 | Маркер rt-finish-field | data-testid="rt-finish-field" | нет | расхождение | добавить rt-finish-field |
| 172 | Маркер rt-fund | data-testid="rt-fund" | нет | расхождение | добавить rt-fund |
| 172 | Маркер rt-know-panel | data-testid="rt-know-panel" | нет | расхождение | добавить rt-know-panel |
| 172 | Маркер rt-legend | data-testid="rt-legend" | нет | расхождение | добавить rt-legend |
| 172 | Маркер rt-line-${st.id} | data-testid="rt-line-${st.id}" | нет | расхождение | добавить rt-line-${st.id} |
| 172 | Маркер rt-map | data-testid="rt-map" | нет | расхождение | добавить rt-map |
| 172 | Маркер rt-miles | data-testid="rt-miles" | нет | расхождение | добавить rt-miles |
| 172 | Маркер rt-now | data-testid="rt-now" | нет | расхождение | добавить rt-now |
| 172 | Маркер rt-now-next | data-testid="rt-now-next" | нет | расхождение | добавить rt-now-next |
| 172 | Маркер rt-now-open | data-testid="rt-now-open" | нет | расхождение | добавить rt-now-open |
| 172 | Маркер rt-now-submit | data-testid="rt-now-submit" | нет | расхождение | добавить rt-now-submit |
| 172 | Маркер rt-path | data-testid="rt-path" | нет | расхождение | добавить rt-path |
| 172 | Маркер rt-pf-add | data-testid="rt-pf-add" | нет | расхождение | добавить rt-pf-add |
| 172 | Маркер rt-pf-fact | data-testid="rt-pf-fact" | нет | расхождение | добавить rt-pf-fact |
| 172 | Маркер rt-pf-more | data-testid="rt-pf-more" | нет | расхождение | добавить rt-pf-more |
| 172 | Маркер rt-pf-open | data-testid="rt-pf-open" | нет | расхождение | добавить rt-pf-open |
| 172 | Маркер rt-pf-plan | data-testid="rt-pf-plan" | нет | расхождение | добавить rt-pf-plan |
| 172 | Маркер rt-pf-row | data-testid="rt-pf-row" | нет | расхождение | добавить rt-pf-row |
| 172 | Маркер rt-planfact | data-testid="rt-planfact" | нет | расхождение | добавить rt-planfact |
| 172 | Маркер rt-route | data-testid="rt-route" | нет | расхождение | добавить rt-route |
| 172 | Маркер rt-stage-${st.id} | data-testid="rt-stage-${st.id}" | нет | расхождение | добавить rt-stage-${st.id} |
| 172 | Маркер rt-tab-${k} | data-testid="rt-tab-${k}" | нет | расхождение | добавить rt-tab-${k} |
| 172 | Маркер rt-track | data-testid="rt-track" | нет | расхождение | добавить rt-track |
| 172 | Маркер rt-track-here | data-testid="rt-track-here" | нет | расхождение | добавить rt-track-here |
| 172 | Маркер rt-wiz-create | data-testid="rt-wiz-create" | src/components/repair-projects/RepairProjectsNewWorkspace.tsx | совпало | — |
| 172 | Маркер rt-wiz-est | data-testid="rt-wiz-est" | нет | расхождение | добавить rt-wiz-est |
| 172 | Маркер rt-wiz-next | data-testid="rt-wiz-next" | src/components/repair-projects/RepairProjectsNewWorkspace.tsx | совпало | — |
| 172 | Маркер rt-wiz-picked | data-testid="rt-wiz-picked" | нет | расхождение | добавить rt-wiz-picked |
| 172 | Маркер rt-wizard | data-testid="rt-wizard" | src/components/repair-projects/RepairProjectsNewWorkspace.tsx | совпало | — |
| 172 | Маршрут | /projects/new | src/app/projects/new/page.tsx | совпало | — |
| 172 | Мастер (wizard) | data-testid="rt-wizard" | src/components/repair-projects/RepairProjectsNewWorkspace.tsx | совпало | — |
| 172 | Ошибка мастера | .rt-error-panel | src/components/repair-projects/RepairProjectsNewWorkspace.tsx | совпало | — |
| 172 | План расчёта | estimate breakdown | не найдено «breakdown» в src/lib/repair-projects/project-estimate.ts | расхождение | src/lib/repair-projects/project-estimate.ts |
| 172 | Тёмная тема / 390 / 1386 | как 171 | src/components/repair-projects/repair-projects.global.css | совпало | — |
| 173 | Eyebrow | Навигатор ремонта | src/components/repair-projects/detail/RepairProjectHead.tsx | совпало | — |
| 173 | Блок «Сейчас» | data-testid="rt-now" | src/components/repair-projects/detail/RepairProjectRouteNow.tsx | совпало | — |
| 173 | Вехи проекта | data-testid="rt-miles" | src/components/repair-projects/detail/RepairProjectRouteMap.tsx | совпало | — |
| 173 | Вкладка «Покупки» (не сдан) | rt-tab-buy | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx | совпало | — |
| 173 | Вкладки проекта | Обзор \| Мои этапы \| Расчёты и смета | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx | совпало | — |
| 173 | Действия обзора | RepairProjectRouteActions | src/components/repair-projects/detail/RepairProjectRouteActions.tsx | совпало | — |
| 173 | Завершённый проект | data-testid="rt-done" | не найдено «rt-done» в src/components/repair-projects/detail/RepairProjectRouteNow.tsx | расхождение | src/components/repair-projects/detail/RepairProjectRouteNow.tsx |
| 173 | Загрузка детали | rt-detail-skeleton | src/components/repair-projects/RepairProjectDetailSkeleton.tsx | совпало | — |
| 173 | Карта этапов | data-testid="rt-track" | src/components/repair-projects/detail/RepairProjectRouteMap.tsx | совпало | — |
| 173 | Кольцо прогресса | rt-ring / готово % | не найдено «rt-ring» в src/components/repair-projects/detail/RepairProjectHead.tsx | расхождение | src/components/repair-projects/detail/RepairProjectHead.tsx |
| 173 | Легенда карты | data-testid="rt-legend" | src/components/repair-projects/detail/RepairProjectRouteMap.tsx | совпало | — |
| 173 | Маркер rt-actions | data-testid="rt-actions" | нет | расхождение | добавить rt-actions |
| 173 | Маркер rt-map | data-testid="rt-map" | src/components/repair-projects/detail/RepairProjectRouteMap.tsx | совпало | — |
| 173 | Маркер rt-miles | data-testid="rt-miles" | src/components/repair-projects/detail/RepairProjectRouteMap.tsx | совпало | — |
| 173 | Маркер rt-stage-${st.id} | data-testid="rt-stage-${st.id}" | нет | расхождение | добавить rt-stage-${st.id} |
| 173 | Маршрут | /projects/[id]?tab=overview | src/components/repair-projects/RepairProjectDetailWorkspace.tsx | совпало | — |
| 173 | Метка «Вы здесь» | data-testid="rt-track-here" | src/components/repair-projects/detail/RepairProjectRouteMap.tsx | совпало | — |
| 173 | Ошибка детали | не найден / запрещено | src/components/repair-projects/RepairProjectDetailWorkspace.tsx | совпало | — |
| 173 | План/факт (обзор) | RepairProjectRoutePlanFact | src/components/repair-projects/detail/RepairProjectRoutePlanFact.tsx | совпало | — |
| 173 | Тёмная тема / 390 / 1386 | общие стили | src/components/repair-projects/repair-projects.global.css | совпало | — |
| 173 | Факты KPI | data-testid="rt-facts" | src/components/repair-projects/detail/RepairProjectHead.tsx | совпало | — |
| 173 | Шапка проекта | data-testid="rt-route" | src/components/repair-projects/detail/RepairProjectHead.tsx | совпало | — |
| 174 | Вкладка «Мои этапы» | data-testid="rt-tab-stages" | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx | совпало | — |
| 174 | Кнопка «Изменить мои этапы» | Изменить мои этапы (прототип) | не найдено «Изменить мои этапы» в src/components/repair-projects/detail/RepairProjectStagesTab.tsx | расхождение | src/components/repair-projects/detail/RepairProjectStagesTab.tsx |
| 174 | Маркер rt-calc-${c.id} | data-testid="rt-calc-${c.id}" | нет | расхождение | добавить rt-calc-${c.id} |
| 174 | Пояснение списка | Мои этапы — часть проекта… | src/components/repair-projects/detail/RepairProjectStagesTab.tsx | совпало | — |
| 174 | Прогресс задач на карточке | N из M задач | src/components/repair-projects/detail/RepairProjectStagesTab.tsx | совпало | — |
| 174 | Ссылка на этап | repairProjectStagePath | src/components/repair-projects/detail/RepairProjectStagesTab.tsx | совпало | — |
| 174 | Статусы этапа | STAGE_STATUS_LABELS | src/lib/repair-projects/project-route-logic.ts | совпало | — |
| 174 | Строка этапа | data-testid="rt-stage- | src/components/repair-projects/detail/RepairProjectStagesTab.tsx | совпало | — |
| 174 | Тело вкладки | data-testid="rt-tab-body-stages" | не найдено «rt-tab-body-stages» в src/components/repair-projects/detail/RepairProjectStagesTab.tsx | расхождение | src/components/repair-projects/detail/RepairProjectStagesTab.tsx |
| 174 | Тёмная тема / 390 / 1386 | общие rt-section | src/components/repair-projects/repair-projects.global.css | совпало | — |
| 175 | Блок «Что дальше» | data-testid="rt-next" | src/components/repair-projects/stage/RepairProjectStageNextPanel.tsx | совпало | — |
| 175 | Вкладки этапа | Задачи · Фото · Покупки | не найдено «rt-stage-tab-tasks» в src/components/repair-projects/stage/RepairProjectStageTabs.tsx | расхождение | src/components/repair-projects/stage/RepairProjectStageTabs.tsx |
| 175 | Кнопка «Начать этап» | data-testid="rt-stage-start" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Маркер rt-exp-kind | data-testid="rt-exp-kind" | нет | расхождение | добавить rt-exp-kind |
| 175 | Маркер rt-path-hint | data-testid="rt-path-hint" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Маркер rt-stage-assign | data-testid="rt-stage-assign" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Маркер rt-stage-body-${s.stageTab} | data-testid="rt-stage-body-${s.stageTab}" | нет | расхождение | добавить rt-stage-body-${s.stageTab} |
| 175 | Маркер rt-stage-page | data-testid="rt-stage-page" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Маркер rt-stage-pause | data-testid="rt-stage-pause" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Маркер rt-stage-start | data-testid="rt-stage-start" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Маркер rt-stage-submit | data-testid="rt-stage-submit" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Маркер rt-stage-tab-${k} | data-testid="rt-stage-tab-${k}" | нет | расхождение | добавить rt-stage-tab-${k} |
| 175 | Маршрут этапа | /projects/.../stages/[stageL1Id] | src/app/projects/[id]/stages/[stageL1Id]/page.tsx | совпало | — |
| 175 | Панель задач | data-testid="rt-stage-body-tasks" | src/components/repair-projects/stage/RepairProjectStageTasksPanel.tsx | совпало | — |
| 175 | Поручить | data-testid="rt-stage-assign" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Сдача этапа | data-testid="rt-stage-submit" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 175 | Шапка этапа | data-testid="rt-stage-page" | src/components/repair-projects/stage/RepairProjectStageHead.tsx | совпало | — |
| 176 | Вкладка расчётов | data-testid="rt-tab-calcs" | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx | совпало | — |
| 176 | Добавить расчёт | data-testid="rt-calc-add" | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx | совпало | — |
| 176 | Маркер rt-calc-add | data-testid="rt-calc-add" | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx | совпало | — |
| 176 | Отправить смету | Отправить смету заказчику | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx | совпало | — |
| 176 | Показать заказчику на строке | showToggle calc-show | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx | совпало | — |
| 176 | Пояснение расчётов | Расчёт привязан к этапу | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx | совпало | — |
| 176 | Пусто расчётов | Расчётов по работам пока нет | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx | совпало | — |
| 176 | Смета по проекту | Смета по проекту / материалы-работы-итого | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx | совпало | — |
| 176 | Список расчётов | data-testid="rt-calc- | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx | совпало | — |
| 177 | Группы строк | data-testid="rt-group- | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx | совпало | — |
| 177 | Маркер rt-calc-lines | data-testid="rt-calc-lines" | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx | совпало | — |
| 177 | Маркер rt-calc-page | data-testid="rt-calc-page" | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx | совпало | — |
| 177 | Маркер rt-calc-send | data-testid="rt-calc-send" | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx | совпало | — |
| 177 | Маркер rt-group-${k} | data-testid="rt-group-${k}" | нет | расхождение | добавить rt-group-${k} |
| 177 | Маркер rt-group-sum-${k} | data-testid="rt-group-sum-${k}" | нет | расхождение | добавить rt-group-sum-${k} |
| 177 | Маркер rt-line-add-${k} | data-testid="rt-line-add-${k}" | нет | расхождение | добавить rt-line-add-${k} |
| 177 | Маркер rt-mode-calc | data-testid="rt-mode-calc" | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx | совпало | — |
| 177 | Маркер rt-mode-own | data-testid="rt-mode-own" | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx | совпало | — |
| 177 | Маркер rt-pick-${c} | data-testid="rt-pick-${c}" | нет | расхождение | добавить rt-pick-${c} |
| 177 | Показать заказчику | rt-show toggle | src/components/repair-projects/calc/RtShowToggle.tsx | совпало | — |
| 177 | Статусы расчёта | CALC_STATUS в прототипе | src/lib/repair-projects/calc-ui.ts | совпало | — |
| 177 | Страница расчёта | data-testid="rt-calc-page" | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx | совпало | — |
| 178 | Блок «Заказчик» | Заказчик | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx | совпало | — |
| 178 | Вкладка «Команда» | data-testid="rt-tab-team" | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx | совпало | — |
| 178 | Диалог поручения | data-testid="rt-assign-fund-sum" | src/components/repair-projects/team/RepairProjectAssignDialog.tsx | совпало | — |
| 178 | Добавить заказчика | Добавить заказчика | не найдено «Добавить заказчика» в src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx | расхождение | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx |
| 178 | Исполнители | Исполнители / команда | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx | совпало | — |
| 178 | Маркер rt-assign | data-testid="rt-assign" | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx | совпало | — |
| 178 | Маркер rt-know-panel | data-testid="rt-know-panel" | нет | расхождение | добавить rt-know-panel |
| 178 | Поручить (проект) | data-testid="rt-assign" | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx | совпало | — |
| 178 | Ссылка для заказчика | Ссылка для заказчика | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx | совпало | — |
| 178 | Ссылка мастеру | worker link | не найдено «rt-worker-link» в src/components/repair-projects/team/RepairProjectWorkerLinkDialog.tsx | расхождение | src/components/repair-projects/team/RepairProjectWorkerLinkDialog.tsx |
| 179 | Вкладка «Деньги» | data-testid="rt-tab-money" | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx | совпало | — |
| 179 | Загрузка денег | data-testid="rt-money-loading" | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx | совпало | — |
| 179 | Маркер rt-fund | data-testid="rt-fund" | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx | совпало | — |
| 179 | Оплаты заказчика | data-testid="rt-customer-payment-row" | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx | совпало | — |
| 179 | Ошибка загрузки денег | Не удалось загрузить | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx | совпало | — |
| 179 | План/факт | план и факт по проекту | не найдено «План» в src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx | расхождение | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx |
| 179 | Статистика денег | RepairProjectMoneyStats | src/components/repair-projects/money/RepairProjectMoneyStats.tsx | совпало | — |
| 179 | Фонд оплаты | data-testid="rt-fund" | src/components/repair-projects/money/RepairProjectFundTable.tsx | совпало | — |
| 180 | Вкладка «Файлы» | data-testid="rt-tab-files" | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx | совпало | — |
| 180 | Добавить файл | Добавить файл | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx | совпало | — |
| 180 | Документы | data-testid="rt-documents" | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx | совпало | — |
| 180 | Заголовок «Документы» | Документы | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx | совпало | — |
| 180 | Загрузка файлов | data-testid="rt-files-loading" | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx | совпало | — |
| 180 | Ошибка вкладки | Не удалось загрузить вкладку «Файлы» | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx | совпало | — |
| 180 | Показать заказчику (файл) | RepairProjectShowCustomerToggle | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx | совпало | — |
| 180 | Пусто файлов | Файлов пока нет | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx | совпало | — |
| 180 | Фото по этапам | data-testid="rt-stage-photos" | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx | совпало | — |
| 181 | data-rt-view=tasks | tasks | не найдено «data-rt-view="tasks"» в src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | расхождение | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx |
| 181 | Доска задач | data-testid="rt-tasks" | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | совпало | — |
| 181 | Маркер rt-imp-row | data-testid="rt-imp-row" | нет | расхождение | добавить rt-imp-row |
| 181 | Маркер rt-rate-import-apply | data-testid="rt-rate-import-apply" | нет | расхождение | добавить rt-rate-import-apply |
| 181 | Маркер rt-rate-import-cancel | data-testid="rt-rate-import-cancel" | нет | расхождение | добавить rt-rate-import-cancel |
| 181 | Маркер rt-rate-preview | data-testid="rt-rate-preview" | нет | расхождение | добавить rt-rate-preview |
| 181 | Маркер rt-task-group | data-testid="rt-task-group" | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | совпало | — |
| 181 | Маркер rt-task-more | data-testid="rt-task-more" | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | совпало | — |
| 181 | Маркер rt-task-remind | data-testid="rt-task-remind" | нет | расхождение | добавить rt-task-remind |
| 181 | Маркер rt-task-reset | data-testid="rt-task-reset" | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | совпало | — |
| 181 | Маркер rt-taskfilters | data-testid="rt-taskfilters" | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | совпало | — |
| 181 | Маркер rt-tasks | data-testid="rt-tasks" | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | совпало | — |
| 181 | Маршрут | /projects/tasks | src/app/projects/tasks/page.tsx | совпало | — |
| 181 | Пусто задач | открытых задач нет | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | совпало | — |
| 181 | Статус/ошибка | data-testid="rt-tasks-say" | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx | совпало | — |
| 182 | Импорт таблицы | spreadsheet | не найдено «parseRates» в src/lib/repair-projects/rates-spreadsheet.ts | расхождение | src/lib/repair-projects/rates-spreadsheet.ts |
| 182 | Маркер routes-section | data-testid="routes-section" | нет | расхождение | добавить routes-section |
| 182 | Маркер rt-assign-all | data-testid="rt-assign-all" | нет | расхождение | добавить rt-assign-all |
| 182 | Маркер rt-assign-form | data-testid="rt-assign-form" | нет | расхождение | добавить rt-assign-form |
| 182 | Маркер rt-assign-save | data-testid="rt-assign-save" | нет | расхождение | добавить rt-assign-save |
| 182 | Маркер rt-assign-tasks | data-testid="rt-assign-tasks" | нет | расхождение | добавить rt-assign-tasks |
| 182 | Маркер rt-client-block | data-testid="rt-client-block" | нет | расхождение | добавить rt-client-block |
| 182 | Маркер rt-fact-dialog | data-testid="rt-fact-dialog" | нет | расхождение | добавить rt-fact-dialog |
| 182 | Маркер rt-fact-kind-${k} | data-testid="rt-fact-kind-${k}" | нет | расхождение | добавить rt-fact-kind-${k} |
| 182 | Маркер rt-fact-save | data-testid="rt-fact-save" | нет | расхождение | добавить rt-fact-save |
| 182 | Маркер rt-fact-sum | data-testid="rt-fact-sum" | нет | расхождение | добавить rt-fact-sum |
| 182 | Маркер rt-fact-title | data-testid="rt-fact-title" | нет | расхождение | добавить rt-fact-title |
| 182 | Маркер rt-home | data-testid="rt-home" | нет | расхождение | добавить rt-home |
| 182 | Маркер rt-home-all | data-testid="rt-home-all" | нет | расхождение | добавить rt-home-all |
| 182 | Маркер rt-home-bonus | data-testid="rt-home-bonus" | нет | расхождение | добавить rt-home-bonus |
| 182 | Маркер rt-home-cert | data-testid="rt-home-cert" | нет | расхождение | добавить rt-home-cert |
| 182 | Маркер rt-home-kpis | data-testid="rt-home-kpis" | нет | расхождение | добавить rt-home-kpis |
| 182 | Маркер rt-home-main | data-testid="rt-home-main" | нет | расхождение | добавить rt-home-main |
| 182 | Маркер rt-home-main-go | data-testid="rt-home-main-go" | нет | расхождение | добавить rt-home-main-go |
| 182 | Маркер rt-home-money | data-testid="rt-home-money" | нет | расхождение | добавить rt-home-money |
| 182 | Маркер rt-home-new | data-testid="rt-home-new" | нет | расхождение | добавить rt-home-new |
| 182 | Маркер rt-home-quick | data-testid="rt-home-quick" | нет | расхождение | добавить rt-home-quick |
| 182 | Маркер rt-home-route | data-testid="rt-home-route" | нет | расхождение | добавить rt-home-route |
| 182 | Маркер rt-home-routes | data-testid="rt-home-routes" | нет | расхождение | добавить rt-home-routes |
| 182 | Маркер rt-home-start | data-testid="rt-home-start" | нет | расхождение | добавить rt-home-start |
| 182 | Маркер rt-home-wait | data-testid="rt-home-wait" | нет | расхождение | добавить rt-home-wait |
| 182 | Маркер rt-integ | data-testid="rt-integ" | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 182 | Маркер rt-integ-${k} | data-testid="rt-integ-${k}" | нет | расхождение | добавить rt-integ-${k} |
| 182 | Маркер rt-integ-contact | data-testid="rt-integ-contact" | нет | расхождение | добавить rt-integ-contact |
| 182 | Маркер rt-integ-dialog | data-testid="rt-integ-dialog" | нет | расхождение | добавить rt-integ-dialog |
| 182 | Маркер rt-integ-done | data-testid="rt-integ-done" | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 182 | Маркер rt-integ-save | data-testid="rt-integ-save" | нет | расхождение | добавить rt-integ-save |
| 182 | Маркер rt-kp-sheet | data-testid="rt-kp-sheet" | нет | расхождение | добавить rt-kp-sheet |
| 182 | Маркер rt-next | data-testid="rt-next" | нет | расхождение | добавить rt-next |
| 182 | Маркер rt-node-plan-clear | data-testid="rt-node-plan-clear" | нет | расхождение | добавить rt-node-plan-clear |
| 182 | Маркер rt-node-plan-dialog | data-testid="rt-node-plan-dialog" | нет | расхождение | добавить rt-node-plan-dialog |
| 182 | Маркер rt-node-plan-mat | data-testid="rt-node-plan-mat" | нет | расхождение | добавить rt-node-plan-mat |
| 182 | Маркер rt-node-plan-save | data-testid="rt-node-plan-save" | нет | расхождение | добавить rt-node-plan-save |
| 182 | Маркер rt-node-plan-sum | data-testid="rt-node-plan-sum" | нет | расхождение | добавить rt-node-plan-sum |
| 182 | Маркер rt-offer-ack | data-testid="rt-offer-ack" | нет | расхождение | добавить rt-offer-ack |
| 182 | Маркер rt-planbar | data-testid="rt-planbar" | нет | расхождение | добавить rt-planbar |
| 182 | Маркер rt-rate-demo | data-testid="rt-rate-demo" | нет | расхождение | добавить rt-rate-demo |
| 182 | Маркер rt-rate-export | data-testid="rt-rate-export" | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 182 | Маркер rt-rate-file | data-testid="rt-rate-file" | нет | расхождение | добавить rt-rate-file |
| 182 | Маркер rt-rate-import | data-testid="rt-rate-import" | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 182 | Маркер rt-rate-template | data-testid="rt-rate-template" | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 182 | Маркер rt-rates | data-testid="rt-rates" | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 182 | Маркер rt-rates-list | data-testid="rt-rates-list" | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 182 | Маркер rt-req-sheet | data-testid="rt-req-sheet" | нет | расхождение | добавить rt-req-sheet |
| 182 | Маркер rt-stage-plan-clear | data-testid="rt-stage-plan-clear" | нет | расхождение | добавить rt-stage-plan-clear |
| 182 | Маркер rt-stage-plan-dialog | data-testid="rt-stage-plan-dialog" | нет | расхождение | добавить rt-stage-plan-dialog |
| 182 | Маркер rt-stage-plan-mat | data-testid="rt-stage-plan-mat" | нет | расхождение | добавить rt-stage-plan-mat |
| 182 | Маркер rt-stage-plan-save | data-testid="rt-stage-plan-save" | нет | расхождение | добавить rt-stage-plan-save |
| 182 | Маркер rt-stage-plan-sum | data-testid="rt-stage-plan-sum" | нет | расхождение | добавить rt-stage-plan-sum |
| 182 | Маркер rt-sub-del-dialog | data-testid="rt-sub-del-dialog" | нет | расхождение | добавить rt-sub-del-dialog |
| 182 | Маркер rt-sub-del-save | data-testid="rt-sub-del-save" | нет | расхождение | добавить rt-sub-del-save |
| 182 | Маркер rt-sub-del-to | data-testid="rt-sub-del-to" | нет | расхождение | добавить rt-sub-del-to |
| 182 | Маркер rt-sub-name | data-testid="rt-sub-name" | нет | расхождение | добавить rt-sub-name |
| 182 | Маркер rt-sub-rename-dialog | data-testid="rt-sub-rename-dialog" | нет | расхождение | добавить rt-sub-rename-dialog |
| 182 | Маркер rt-sub-rename-save | data-testid="rt-sub-rename-save" | нет | расхождение | добавить rt-sub-rename-save |
| 182 | Маркер rt-submit-save | data-testid="rt-submit-save" | нет | расхождение | добавить rt-submit-save |
| 182 | Маркер rt-task-del | data-testid="rt-task-del" | нет | расхождение | добавить rt-task-del |
| 182 | Маркер rt-task-dialog | data-testid="rt-task-dialog" | нет | расхождение | добавить rt-task-dialog |
| 182 | Маркер rt-task-place | data-testid="rt-task-place" | нет | расхождение | добавить rt-task-place |
| 182 | Маркер rt-task-save | data-testid="rt-task-save" | нет | расхождение | добавить rt-task-save |
| 182 | Маркер rt-terms | data-testid="rt-terms" | нет | расхождение | добавить rt-terms |
| 182 | Маркер rt-today | data-testid="rt-today" | нет | расхождение | добавить rt-today |
| 182 | Маркер rt-who-find | data-testid="rt-who-find" | нет | расхождение | добавить rt-who-find |
| 182 | Маркер rt-who-link | data-testid="rt-who-link" | нет | расхождение | добавить rt-who-link |
| 182 | Маркер rt-wizard | data-testid="rt-wizard" | нет | расхождение | добавить rt-wizard |
| 182 | Маркер rt-work-dialog | data-testid="rt-work-dialog" | нет | расхождение | добавить rt-work-dialog |
| 182 | Маркер rt-work-save | data-testid="rt-work-save" | нет | расхождение | добавить rt-work-save |
| 182 | Маршрут | /projects/rates | src/app/projects/rates/page.tsx | совпало | — |
| 182 | Пусто расценок | .rt-lines-empty | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 182 | Список расценок | data-testid="rt-rates-list" | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx | совпало | — |
| 183 | Eyebrow «Компания» | Компания | src/lib/repair-projects/copy.ts | совпало | — |
| 183 | Маркер es-show-demo | data-testid="es-show-demo" | нет | расхождение | добавить es-show-demo |
| 183 | Маркер rt-cond | data-testid="rt-cond" | нет | расхождение | добавить rt-cond |
| 183 | Маркер rt-cond-add | data-testid="rt-cond-add" | нет | расхождение | добавить rt-cond-add |
| 183 | Маркер rt-cond-form | data-testid="rt-cond-form" | нет | расхождение | добавить rt-cond-form |
| 183 | Маркер rt-cond-own-add | data-testid="rt-cond-own-add" | нет | расхождение | добавить rt-cond-own-add |
| 183 | Маркер rt-cond-own-kind | data-testid="rt-cond-own-kind" | нет | расхождение | добавить rt-cond-own-kind |
| 183 | Маркер rt-cond-own-label | data-testid="rt-cond-own-label" | нет | расхождение | добавить rt-cond-own-label |
| 183 | Маркер rt-cond-own-value | data-testid="rt-cond-own-value" | нет | расхождение | добавить rt-cond-own-value |
| 183 | Маркер rt-conds | data-testid="rt-conds" | нет | расхождение | добавить rt-conds |
| 183 | Маркер rt-conds-sum | data-testid="rt-conds-sum" | нет | расхождение | добавить rt-conds-sum |
| 183 | Маркер rt-empty | data-testid="rt-empty" | нет | расхождение | добавить rt-empty |
| 183 | Маркер rt-excl | data-testid="rt-excl" | нет | расхождение | добавить rt-excl |
| 183 | Маркер rt-excl-add | data-testid="rt-excl-add" | нет | расхождение | добавить rt-excl-add |
| 183 | Маркер rt-excl-item | data-testid="rt-excl-item" | нет | расхождение | добавить rt-excl-item |
| 183 | Маркер rt-excl-own | data-testid="rt-excl-own" | нет | расхождение | добавить rt-excl-own |
| 183 | Маркер rt-excl-toggle | data-testid="rt-excl-toggle" | нет | расхождение | добавить rt-excl-toggle |
| 183 | Маркер rt-list | data-testid="rt-list" | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 183 | Маркер rt-new | data-testid="rt-new" | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 183 | Маркер rt-pf-set | data-testid="rt-pf-set" | нет | расхождение | добавить rt-pf-set |
| 183 | Маркер rt-pfs-${k} | data-testid="rt-pfs-${k}" | нет | расхождение | добавить rt-pfs-${k} |
| 183 | Маркер rt-plan-custom | data-testid="rt-plan-custom" | нет | расхождение | добавить rt-plan-custom |
| 183 | Маркер rt-plan-edit | data-testid="rt-plan-edit" | нет | расхождение | добавить rt-plan-edit |
| 183 | Маркер rt-plan-editor | data-testid="rt-plan-editor" | нет | расхождение | добавить rt-plan-editor |
| 183 | Маркер rt-plan-item | data-testid="rt-plan-item" | нет | расхождение | добавить rt-plan-item |
| 183 | Маркер rt-plan-item-add | data-testid="rt-plan-item-add" | нет | расхождение | добавить rt-plan-item-add |
| 183 | Маркер rt-plan-own-reset | data-testid="rt-plan-own-reset" | нет | расхождение | добавить rt-plan-own-reset |
| 183 | Маркер rt-plan-save | data-testid="rt-plan-save" | нет | расхождение | добавить rt-plan-save |
| 183 | Маркер rt-plan-save-next | data-testid="rt-plan-save-next" | нет | расхождение | добавить rt-plan-save-next |
| 183 | Маркер rt-plan-stages | data-testid="rt-plan-stages" | нет | расхождение | добавить rt-plan-stages |
| 183 | Маркер rt-planbar | data-testid="rt-planbar" | нет | расхождение | добавить rt-planbar |
| 183 | Маркер rt-stage-planfact | data-testid="rt-stage-planfact" | нет | расхождение | добавить rt-stage-planfact |
| 183 | Маршрут | /projects (компания) | src/lib/repair-projects/copy.ts | совпало | — |
| 183 | Остальной UI списка | как стр. 171 | src/components/repair-projects/RepairProjectsListWorkspace.tsx | совпало | — |
| 184 | Блок «Не входит» | exclusions / estimate plan | src/lib/repair-projects/offer-plan.ts | совпало | — |
| 184 | Лист КП | data-testid="rt-kp-sheet" | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx | совпало | — |
| 184 | Маркер rt-exec-inn | data-testid="rt-exec-inn" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-exec-legal | data-testid="rt-exec-legal" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer | data-testid="rt-offer" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-ack | data-testid="rt-offer-ack" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-ask | data-testid="rt-offer-ask" | нет | расхождение | добавить rt-offer-ask |
| 184 | Маркер rt-offer-cust | data-testid="rt-offer-cust" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-diff | data-testid="rt-offer-diff" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-edit | data-testid="rt-offer-edit" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-exec | data-testid="rt-offer-exec" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-legal | data-testid="rt-offer-legal" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-log | data-testid="rt-offer-log" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-logo | data-testid="rt-offer-logo" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-logo-box | data-testid="rt-offer-logo-box" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-logo-del | data-testid="rt-offer-logo-del" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-logo-file | data-testid="rt-offer-logo-file" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-ok | data-testid="rt-offer-ok" | нет | расхождение | добавить rt-offer-ok |
| 184 | Маркер rt-offer-pdf | data-testid="rt-offer-pdf" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-preview | data-testid="rt-offer-preview" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-preview-off | data-testid="rt-offer-preview-off" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-send | data-testid="rt-offer-send" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-send-cabinet | data-testid="rt-offer-send-cabinet" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-set | data-testid="rt-offer-set" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-stale | data-testid="rt-offer-stale" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-offer-status | data-testid="rt-offer-status" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 184 | Маркер rt-own-tag | data-testid="rt-own-tag" | нет | расхождение | добавить rt-own-tag |
| 184 | Маркер rt-photo | data-testid="rt-photo" | нет | расхождение | добавить rt-photo |
| 184 | Маркер rt-timer | data-testid="rt-timer" | нет | расхождение | добавить rt-timer |
| 184 | Маркер rt-timer-start | data-testid="rt-timer-start" | нет | расхождение | добавить rt-timer-start |
| 184 | Маркер rt-timer-stop | data-testid="rt-timer-stop" | нет | расхождение | добавить rt-timer-stop |
| 184 | Маршрут | /projects/[id]/offer | src/app/projects/[id]/offer/page.tsx | совпало | — |
| 184 | Статусы КП | draft/sent/approved/changes | src/lib/repair-projects/offer-ui.ts | совпало | — |
| 184 | Страница КП | data-testid="rt-offer-page" | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx | совпало | — |
| 185 | data-rt-view=request | request | src/components/repair-projects/purchases/RepairProjectMaterialRequestPage.tsx | совпало | — |
| 185 | Вкладки заявки | Заявка \| Ответы | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Лист заявки | reqSheet | src/components/repair-projects/purchases/RepairProjectMaterialRequestSheet.tsx | совпало | — |
| 185 | Маркер ${tid} | data-testid="${tid}" | нет | расхождение | добавить ${tid} |
| 185 | Маркер ${x ?  | data-testid="${x ? " | нет | расхождение | добавить ${x ?  |
| 185 | Маркер rt-add-task | data-testid="rt-add-task" | нет | расхождение | добавить rt-add-task |
| 185 | Маркер rt-bulk | data-testid="rt-bulk" | нет | расхождение | добавить rt-bulk |
| 185 | Маркер rt-bulk-bar | data-testid="rt-bulk-bar" | нет | расхождение | добавить rt-bulk-bar |
| 185 | Маркер rt-custom | data-testid="rt-custom" | нет | расхождение | добавить rt-custom |
| 185 | Маркер rt-custom-add | data-testid="rt-custom-add" | нет | расхождение | добавить rt-custom-add |
| 185 | Маркер rt-custom-item | data-testid="rt-custom-item" | нет | расхождение | добавить rt-custom-item |
| 185 | Маркер rt-exp-like | data-testid="rt-exp-like" | нет | расхождение | добавить rt-exp-like |
| 185 | Маркер rt-exp-take | data-testid="rt-exp-take" | нет | расхождение | добавить rt-exp-take |
| 185 | Маркер rt-extras | data-testid="rt-extras" | нет | расхождение | добавить rt-extras |
| 185 | Маркер rt-extras-panel | data-testid="rt-extras-panel" | нет | расхождение | добавить rt-extras-panel |
| 185 | Маркер rt-hint | data-testid="rt-hint" | нет | расхождение | добавить rt-hint |
| 185 | Маркер rt-hint-add | data-testid="rt-hint-add" | нет | расхождение | добавить rt-hint-add |
| 185 | Маркер rt-hint-form | data-testid="rt-hint-form" | нет | расхождение | добавить rt-hint-form |
| 185 | Маркер rt-hint-save | data-testid="rt-hint-save" | нет | расхождение | добавить rt-hint-save |
| 185 | Маркер rt-know | data-testid="rt-know" | нет | расхождение | добавить rt-know |
| 185 | Маркер rt-know-${k} | data-testid="rt-know-${k}" | нет | расхождение | добавить rt-know-${k} |
| 185 | Маркер rt-know-line | data-testid="rt-know-line" | нет | расхождение | добавить rt-know-line |
| 185 | Маркер rt-know-open | data-testid="rt-know-open" | нет | расхождение | добавить rt-know-open |
| 185 | Маркер rt-more | data-testid="rt-more" | нет | расхождение | добавить rt-more |
| 185 | Маркер rt-opt-all | data-testid="rt-opt-all" | нет | расхождение | добавить rt-opt-all |
| 185 | Маркер rt-opt-count | data-testid="rt-opt-count" | нет | расхождение | добавить rt-opt-count |
| 185 | Маркер rt-photos-head | data-testid="rt-photos-head" | нет | расхождение | добавить rt-photos-head |
| 185 | Маркер rt-reco | data-testid="rt-reco" | нет | расхождение | добавить rt-reco |
| 185 | Маркер rt-reco-add | data-testid="rt-reco-add" | нет | расхождение | добавить rt-reco-add |
| 185 | Маркер rt-reco-done | data-testid="rt-reco-done" | нет | расхождение | добавить rt-reco-done |
| 185 | Маркер rt-reco-empty | data-testid="rt-reco-empty" | нет | расхождение | добавить rt-reco-empty |
| 185 | Маркер rt-reco-hidden | data-testid="rt-reco-hidden" | нет | расхождение | добавить rt-reco-hidden |
| 185 | Маркер rt-reco-hide | data-testid="rt-reco-hide" | нет | расхождение | добавить rt-reco-hide |
| 185 | Маркер rt-reco-how | data-testid="rt-reco-how" | нет | расхождение | добавить rt-reco-how |
| 185 | Маркер rt-reco-item | data-testid="rt-reco-item" | нет | расхождение | добавить rt-reco-item |
| 185 | Маркер rt-reco-line | data-testid="rt-reco-line" | нет | расхождение | добавить rt-reco-line |
| 185 | Маркер rt-reco-open | data-testid="rt-reco-open" | нет | расхождение | добавить rt-reco-open |
| 185 | Маркер rt-reco-own | data-testid="rt-reco-own" | нет | расхождение | добавить rt-reco-own |
| 185 | Маркер rt-reco-own-add | data-testid="rt-reco-own-add" | нет | расхождение | добавить rt-reco-own-add |
| 185 | Маркер rt-reco-own-del | data-testid="rt-reco-own-del" | нет | расхождение | добавить rt-reco-own-del |
| 185 | Маркер rt-reco-own-step | data-testid="rt-reco-own-step" | нет | расхождение | добавить rt-reco-own-step |
| 185 | Маркер rt-reco-own-title | data-testid="rt-reco-own-title" | нет | расхождение | добавить rt-reco-own-title |
| 185 | Маркер rt-reco-restore | data-testid="rt-reco-restore" | нет | расхождение | добавить rt-reco-restore |
| 185 | Маркер rt-reco-screen | data-testid="rt-reco-screen" | нет | расхождение | добавить rt-reco-screen |
| 185 | Маркер rt-reco-skip | data-testid="rt-reco-skip" | нет | расхождение | добавить rt-reco-skip |
| 185 | Маркер rt-req | data-testid="rt-req" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Маркер rt-req-edit | data-testid="rt-req-edit" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Маркер rt-req-log | data-testid="rt-req-log" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Маркер rt-req-noqty | data-testid="rt-req-noqty" | нет | расхождение | добавить rt-req-noqty |
| 185 | Маркер rt-req-pdf | data-testid="rt-req-pdf" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Маркер rt-req-pick | data-testid="rt-req-pick" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Маркер rt-req-sellers | data-testid="rt-req-sellers" | нет | расхождение | добавить rt-req-sellers |
| 185 | Маркер rt-req-send | data-testid="rt-req-send" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Маркер rt-req-send-sellers | data-testid="rt-req-send-sellers" | нет | расхождение | добавить rt-req-send-sellers |
| 185 | Маркер rt-req-set | data-testid="rt-req-set" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Маркер rt-req-status | data-testid="rt-req-status" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 185 | Маркер rt-req-tab-${k} | data-testid="rt-req-tab-${k}" | нет | расхождение | добавить rt-req-tab-${k} |
| 185 | Маркер rt-sel-all | data-testid="rt-sel-all" | нет | расхождение | добавить rt-sel-all |
| 185 | Маркер rt-sel-box | data-testid="rt-sel-box" | нет | расхождение | добавить rt-sel-box |
| 185 | Маркер rt-sel-cancel | data-testid="rt-sel-cancel" | нет | расхождение | добавить rt-sel-cancel |
| 185 | Маркер rt-sel-count | data-testid="rt-sel-count" | нет | расхождение | добавить rt-sel-count |
| 185 | Маркер rt-sel-done | data-testid="rt-sel-done" | нет | расхождение | добавить rt-sel-done |
| 185 | Маркер rt-sel-skip | data-testid="rt-sel-skip" | нет | расхождение | добавить rt-sel-skip |
| 185 | Маркер rt-sel-start | data-testid="rt-sel-start" | нет | расхождение | добавить rt-sel-start |
| 185 | Маркер rt-sel-who | data-testid="rt-sel-who" | нет | расхождение | добавить rt-sel-who |
| 185 | Маркер rt-skipped-steps | data-testid="rt-skipped-steps" | нет | расхождение | добавить rt-skipped-steps |
| 185 | Маркер rt-step | data-testid="rt-step" | нет | расхождение | добавить rt-step |
| 185 | Маркер rt-step-alldone | data-testid="rt-step-alldone" | нет | расхождение | добавить rt-step-alldone |
| 185 | Маркер rt-step-client | data-testid="rt-step-client" | нет | расхождение | добавить rt-step-client |
| 185 | Маркер rt-step-exp | data-testid="rt-step-exp" | нет | расхождение | добавить rt-step-exp |
| 185 | Маркер rt-step-hints | data-testid="rt-step-hints" | нет | расхождение | добавить rt-step-hints |
| 185 | Маркер rt-step-own | data-testid="rt-step-own" | нет | расхождение | добавить rt-step-own |
| 185 | Маркер rt-step-photo-add | data-testid="rt-step-photo-add" | нет | расхождение | добавить rt-step-photo-add |
| 185 | Маркер rt-step-photos | data-testid="rt-step-photos" | нет | расхождение | добавить rt-step-photos |
| 185 | Маркер rt-step-rc | data-testid="rt-step-rc" | нет | расхождение | добавить rt-step-rc |
| 185 | Маркер rt-step-restore | data-testid="rt-step-restore" | нет | расхождение | добавить rt-step-restore |
| 185 | Маркер rt-step-skipped | data-testid="rt-step-skipped" | нет | расхождение | добавить rt-step-skipped |
| 185 | Маркер rt-step-timers | data-testid="rt-step-timers" | нет | расхождение | добавить rt-step-timers |
| 185 | Маркер rt-step-who | data-testid="rt-step-who" | нет | расхождение | добавить rt-step-who |
| 185 | Маркер rt-sub | data-testid="rt-sub" | нет | расхождение | добавить rt-sub |
| 185 | Маркер rt-sub-who | data-testid="rt-sub-who" | нет | расхождение | добавить rt-sub-who |
| 185 | Маркер rt-subs | data-testid="rt-subs" | нет | расхождение | добавить rt-subs |
| 185 | Маркер rt-task-open | data-testid="rt-task-open" | нет | расхождение | добавить rt-task-open |
| 185 | Маркер rt-task-restore | data-testid="rt-task-restore" | нет | расхождение | добавить rt-task-restore |
| 185 | Маркер rt-task-row | data-testid="rt-task-row" | нет | расхождение | добавить rt-task-row |
| 185 | Маркер rt-task-skip | data-testid="rt-task-skip" | нет | расхождение | добавить rt-task-skip |
| 185 | Маркер rt-tasks-head | data-testid="rt-tasks-head" | нет | расхождение | добавить rt-tasks-head |
| 185 | Маркер rt-work-add | data-testid="rt-work-add" | нет | расхождение | добавить rt-work-add |
| 185 | Маршрут | .../request | src/app/projects/[id]/stages/[stageL1Id]/request/page.tsx | совпало | — |
| 185 | Отправить заявку | send sellers | src/lib/repair-projects/purchase-logic.ts | совпало | — |
| 186 | Вкладка покупок этапа | data-testid="rt-stage-tab-buy" | не найдено «rt-stage-tab-buy» в src/components/repair-projects/stage/RepairProjectStageTabs.tsx | расхождение | src/components/repair-projects/stage/RepairProjectStageTabs.tsx |
| 186 | Доска покупок | rt-buy-calc / rt-buy-memo | не найдено «rt-buy-head» в src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | расхождение | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx |
| 186 | Карточка заявки | RepairProjectReqCard | src/components/repair-projects/purchases/RepairProjectReqCard.tsx | совпало | — |
| 186 | Маркер rt-buy-calc | data-testid="rt-buy-calc" | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx | совпало | — |
| 186 | Маркер rt-buy-head | data-testid="rt-buy-head" | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx | совпало | — |
| 186 | Маркер rt-buy-memo | data-testid="rt-buy-memo" | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx | совпало | — |
| 186 | Маркер rt-buy-memo-add | data-testid="rt-buy-memo-add" | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx | совпало | — |
| 186 | Маркер rt-buy-own | data-testid="rt-buy-own" | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx | совпало | — |
| 186 | Тело покупок | data-testid="rt-stage-body-buy" | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx | совпало | — |
| 187 | data-rt-view=buys | buys | не найдено «data-rt-view="buys"» в src/components/repair-projects/RepairProjectsPurchasesWorkspace.tsx | расхождение | src/components/repair-projects/RepairProjectsPurchasesWorkspace.tsx |
| 187 | Маркер rt-buys | data-testid="rt-buys" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маркер rt-buys-${k} | data-testid="rt-buys-${k}" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маркер rt-buys-filters | data-testid="rt-buys-filters" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маркер rt-buys-proj | data-testid="rt-buys-proj" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маркер rt-buys-req | data-testid="rt-buys-req" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маркер rt-buys-reset | data-testid="rt-buys-reset" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маркер rt-buys-stage | data-testid="rt-buys-stage" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маркер rt-buys-stage-open | data-testid="rt-buys-stage-open" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маркер rt-buys-sum | data-testid="rt-buys-sum" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Маршрут | /projects/purchases | src/app/projects/purchases/page.tsx | совпало | — |
| 187 | Сводка | data-testid="rt-buys-sum" | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx | совпало | — |
| 187 | Фильтры покупок | todo/done | не найдено «buyFilter» в src/lib/repair-projects/purchase-logic.ts | расхождение | src/lib/repair-projects/purchase-logic.ts |
| 188 | Вкладка ответов | data-testid="rt-req-tab-replies" | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx | совпало | — |
| 188 | Выбор продавца | choose reply | src/lib/repair-projects/material-reply-logic.ts | совпало | — |
| 188 | Маркер rt-replies | data-testid="rt-replies" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-reply-bought | data-testid="rt-reply-bought" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-reply-card | data-testid="rt-reply-card" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-reply-choose | data-testid="rt-reply-choose" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-reply-demo | data-testid="rt-reply-demo" | нет | расхождение | добавить rt-reply-demo |
| 188 | Маркер rt-reply-empty | data-testid="rt-reply-empty" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-reply-expenses | data-testid="rt-reply-expenses" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-reply-pick | data-testid="rt-reply-pick" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-reply-table | data-testid="rt-reply-table" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-reply-unpick | data-testid="rt-reply-unpick" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Маркер rt-req-card | data-testid="rt-req-card" | нет | расхождение | добавить rt-req-card |
| 188 | Маркер rt-req-open | data-testid="rt-req-open" | нет | расхождение | добавить rt-req-open |
| 188 | Маршрут | ?view=replies | не найдено «view=replies» в src/lib/repair-projects/routes.ts | расхождение | src/lib/repair-projects/routes.ts |
| 188 | Пусто ответов | data-testid="rt-reply-empty" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 188 | Сравнение | data-testid="rt-replies" | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx | совпало | — |
| 189 | Chrome гостя | data-testid="pj-public" | src/components/repair-projects/public/RepairProjectPublicChrome.tsx | совпало | — |
| 189 | Загрузка | rt-mr-public-loading | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx | совпало | — |
| 189 | Маркер (прототип магазина) pc-mr-chosen | data-testid="pc-mr-chosen" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-days | data-testid="pc-mr-days" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-decline | data-testid="pc-mr-decline" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-decline-ok | data-testid="pc-mr-decline-ok" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-delivery | data-testid="pc-mr-delivery" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-demo-chosen | data-testid="pc-mr-demo-chosen" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-done | data-testid="pc-mr-done" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-edit | data-testid="pc-mr-edit" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-fill | data-testid="pc-mr-fill" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-form | data-testid="pc-mr-form" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-from | data-testid="pc-mr-from" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-note | data-testid="pc-mr-note" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-price-${i} | data-testid="pc-mr-price-${i}" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-send | data-testid="pc-mr-send" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-sent | data-testid="pc-mr-sent" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-status | data-testid="pc-mr-status" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-stock-${i} | data-testid="pc-mr-stock-${i}" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-sub-${i} | data-testid="pc-mr-sub-${i}" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-total | data-testid="pc-mr-total" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-mr-view | data-testid="pc-mr-view" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маркер (прототип магазина) pc-order-${esc(o.id)} | data-testid="pc-order-${esc(o.id)}" | нет прямого аналога | расхождение | прототип — встроенный каталог магазина, код — публичная ссылка |
| 189 | Маршрут кабинета | нет /store/.../mr — публичная /m/:token | не найдено «/m/» в src/app/m/[token]/page.tsx | расхождение | src/app/m/[token]/page.tsx |
| 189 | Отклонить заявку | rt-mr-decline | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx | совпало | — |
| 189 | Отозвана | rt-mr-public-revoked | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx | совпало | — |
| 189 | Ошибка | rt-mr-public-error | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx | совпало | — |
| 189 | Переключатель темы | data-testid="button-theme" | src/components/repair-projects/public/RepairProjectPublicChrome.tsx | совпало | — |
| 189 | Прототип: экран магазина | partner:store:goods-mr (каталог) | src/app/m/[token]/page.tsx | расхождение | стр. 189 в прототипе — кабинет магазина; в проде гостевой /m/:token (M7b) |
| 189 | Форма ответа | data-testid="rt-mr-form" | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx | совпало | — |
| 190 | Footer дисклеймер | RemCard — сервис | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Загрузка | kp-loading | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Запросить изменения | data-testid="kp-ask" | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Истёк срок | kp-expired | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Корень | data-testid="kp-public" | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Лист КП | rt-kp-sheet | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx | совпало | — |
| 190 | Маршрут | /kp/[token] | src/app/kp/[token]/page.tsx | совпало | — |
| 190 | Ответ заказчика | data-testid="kp-answer" | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Отозвано | kp-revoked | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Ошибка | kp-error | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Печать | data-testid="kp-print" | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Согласовать | data-testid="kp-ok" | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 190 | Тема / chrome | button-theme + pj-public | src/components/repair-projects/public/RepairProjectPublicChrome.tsx | совпало | — |
| 190 | Устаревшая версия | data-testid="kp-old" | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx | совпало | — |
| 191 | Вернуть с замечаниями | data-testid="pj-return" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Доп. работы | data-testid="pj-extra" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Заголовок «Ход ремонта» | Ход ремонта | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Загрузка | rt-guest-loading | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-accept | data-testid="pj-accept" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-extra | data-testid="pj-extra" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-extra-no | data-testid="pj-extra-no" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-extra-ok | data-testid="pj-extra-ok" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-return | data-testid="pj-return" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-revoked | data-testid="pj-revoked" | нет | расхождение | сверить pj-revoked с customer/worker public |
| 191 | Маркер pj-send-return | data-testid="pj-send-return" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-stage | data-testid="pj-stage" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-steps | data-testid="pj-steps" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маркер pj-summary | data-testid="pj-summary" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Маршрут | /p/[token] | src/app/p/[token]/page.tsx | совпало | — |
| 191 | Отозвано | rt-guest-revoked | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Ошибка | rt-guest-error | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 191 | Принять этап | data-testid="pj-accept" | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx | совпало | — |
| 192 | Загрузка | mw-loading | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Задачи | data-testid="mw-tasks" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Комментарий | data-testid="mw-comment" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маркер mw-comment | data-testid="mw-comment" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маркер mw-photo | data-testid="mw-photo" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маркер mw-photos | data-testid="mw-photos" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маркер mw-revoked | data-testid="mw-revoked" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маркер mw-sent | data-testid="mw-sent" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маркер mw-submit | data-testid="mw-submit" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маркер mw-tasks | data-testid="mw-tasks" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маркер pj-summary | data-testid="pj-summary" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Маршрут | /w/[token] | src/app/w/[token]/page.tsx | совпало | — |
| 192 | Отозвано | mw-revoked | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Отправлено | mw-sent | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Ошибка | mw-error | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Сообщить готово | data-testid="mw-submit" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
| 192 | Фото | data-testid="mw-photos" | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx | совпало | — |
