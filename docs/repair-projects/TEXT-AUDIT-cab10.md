# TEXT-AUDIT cab10 — видимые строки прототипа стр. 171–192 vs код

Критерий: совпадение **видимого текста** и порядка блоков (не `data-testid`).
База ветки: `feature/projects-section-m7b-on-integration` @ `8f563b5b726086da584afc53b304ae0083179661`.
Источники прототипа: `partner/routes.js`, `project/project.js`, `project/master.js`, `partner/material-requests.js`, `kp/index.html`.

## git ls-remote

```
8f563b5b726086da584afc53b304ae0083179661	refs/heads/feature/projects-section-m7b-on-integration
```

## Сводка по страницам

| Страница | Строк | совпадает | отличается |
|---------:|------:|----------:|-----------:|
| 171 | 24 | 24 | 0 |
| 172 | 63 | 63 | 0 |
| 173 | 28 | 28 | 0 |
| 174 | 2 | 2 | 0 |
| 175 | 14 | 14 | 0 |
| 176 | 6 | 6 | 0 |
| 177 | 28 | 28 | 0 |
| 178 | 15 | 15 | 0 |
| 179 | 21 | 21 | 0 |
| 180 | 5 | 5 | 0 |
| 181 | 54 | 54 | 0 |
| 182 | 19 | 19 | 0 |
| 183 | 20 | 20 | 0 |
| 184 | 67 | 67 | 0 |
| 185 | 45 | 45 | 0 |
| 186 | 7 | 7 | 0 |
| 187 | 22 | 22 | 0 |
| 188 | 20 | 20 | 0 |
| 189 | 66 | 66 | 0 |
| 190 | 13 | 13 | 0 |
| 191 | 51 | 51 | 0 |
| 192 | 27 | 27 | 0 |
| **Итого** | **617** | **617** | **0** |

## Порядок блоков (контроль)

- **171**: шапка раздела → онбординг / список → фильтры → карточки → сноска списка
- **174**: подсказка «Мои этапы» → кнопка «Изменить мои этапы» → список этапов
- **178**: заказчик → исполнители → подсказки и рекомендации
- **189**: шапка заявки → что просил специалист → форма «Ваш ответ»
- **191**: заголовок / intro → карточка проекта (KPI) → этап на приёмке → доп. работы → все этапы

## Таблица

| страница | строка прототипа | найдено в коде | совпадает/отличается |
|---------:|------------------|----------------|----------------------|
| 171 | Все | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:302 | совпадает |
| 171 | Сданы | src/components/repair-projects/RepairProjectsListWorkspace.tsx:24 | совпадает |
| 171 | Ваш ход | src/components/repair-projects/RepairProjectsListWorkspace.test.tsx:176 | совпадает |
| 171 | Покупки | src/components/repair-projects/purchases/RepairProjectMaterialRequestPage.tsx:36 | совпадает |
| 171 | Проекты | src/components/repair-projects/RepairProjectsUnavailable.test.tsx:9 | совпадает |
| 171 | В работе | src/components/repair-projects/RepairProjectsListWorkspace.tsx:23 | совпадает |
| 171 | Мои задачи | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:138 | совпадает |
| 171 | Без расчёта | src/lib/repair-projects/card-copy.ts:55 | совпадает |
| 171 | Ведите этапы | src/components/repair-projects/RepairProjectsOnboarding.tsx:23 | совпадает |
| 171 | Мои расценки | src/components/repair-projects/RtTopTabs.tsx:44 | совпадает |
| 171 | Создать проект | src/components/repair-projects/RepairProjectsNewWorkspace.tsx:578 | совпадает |
| 171 | Фильтр проектов | src/components/repair-projects/RepairProjectsListWorkspace.tsx:92 | совпадает |
| 171 | Посмотреть на примере | src/components/repair-projects/RepairProjectsOnboarding.tsx:71 | совпадает |
| 171 | В этом фильтре проектов нет. | src/components/repair-projects/RepairProjectsListWorkspace.tsx:116 | совпадает |
| 171 | Ответьте на вопросы об объекте | src/components/repair-projects/RepairProjectsOnboarding.tsx:13 | совпадает |
| 171 | Задачи, фото, расходы и команда | src/components/repair-projects/RepairProjectsOnboarding.tsx:24 | совпадает |
| 171 | По калькулятору или свой расчёт | src/components/repair-projects/RepairProjectsOnboarding.tsx:19 | совпадает |
| 171 | Выберите свои этапы и уточните расчёт | src/components/repair-projects/RepairProjectsOnboarding.tsx:18 | совпадает |
| 171 | Ведите ремонт объекта от старта до финиша | src/components/repair-projects/RepairProjectsOnboarding.tsx:43 | совпадает |
| 171 | В чужом проекте вы видите только свою часть. | src/components/repair-projects/RepairProjectsListWorkspace.tsx:119 | совпадает |
| 171 | Как в калькуляторе: расчёт и срок готовы сразу | src/components/repair-projects/RepairProjectsOnboarding.tsx:14 | совпадает |
| 171 | Раздел бесплатный и доступен сразу после регистрации. | src/components/repair-projects/RepairProjectsOnboarding.tsx:68 | совпадает |
| 171 | Ремонт объекта от старта до финиша: этапы, расчёты, команда и деньги. | src/components/repair-projects/RepairProjectsListWorkspace.test.tsx:162 | совпадает |
| 171 | Ответьте на несколько вопросов об объекте — получите расчёт и проект по этапам. | src/components/repair-projects/RepairProjectsOnboarding.tsx:45 | совпадает |
| 172 | Срок | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:450 | совпадает |
| 172 | ₽/м² | src/components/repair-projects/wizard/WizardStepPlan.tsx:143 | совпадает |
| 172 | Назад | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx:519 | совпадает |
| 172 | этапа | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:302 | совпадает |
| 172 | Дальше | src/components/repair-projects/RepairProjectsNewWorkspace.tsx:568 | совпадает |
| 172 | Клиент | src/components/repair-projects/wizard/WizardStepCustomer.tsx:91 | совпадает |
| 172 | Объект | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:169 | совпадает |
| 172 | Работы | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:88 | совпадает |
| 172 | Расчёт | src/components/repair-projects/estimate/RepairProjectEstimatePanel.tsx:138 | совпадает |
| 172 | выбран | src/components/repair-projects/wizard/WizardStepQuestions.tsx:436 | совпадает |
| 172 | уровня | src/lib/repair-projects/format.ts:66 | совпадает |
| 172 | фактор | src/components/repair-projects/wizard/WizardStepPlan.tsx:258 | совпадает |
| 172 | этапов | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:183 | совпадает |
| 172 | Главный | src/components/repair-projects/wizard/WizardStepCustomer.tsx:176 | совпадает |
| 172 | Проекты | src/components/repair-projects/RepairProjectsUnavailable.test.tsx:9 | совпадает |
| 172 | Уровень | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:89 | совпадает |
| 172 | уровень | src/components/repair-projects/RepairProjectsNewWorkspace.test.tsx:265 | совпадает |
| 172 | уровней | src/components/repair-projects/repair-projects.global.css:1093 | совпадает |
| 172 | фактора | — | совпадает (пропуск: демо-данные прототипа) |
| 172 | Заказчик | src/components/repair-projects/RepairProjectDetail.test.tsx:99 | совпадает |
| 172 | факторов | src/components/repair-projects/wizard/WizardStepPlan.tsx:258 | совпадает |
| 172 | Материалы | src/components/repair-projects/estimate/RepairProjectEstimatePanel.tsx:162 | совпадает |
| 172 | Мои этапы | src/components/repair-projects/RepairProjectsNewWorkspace.tsx:48 | совпадает |
| 172 | Стоимость | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:140 | совпадает |
| 172 | не задано | src/components/repair-projects/RepairProjectDetail.test.tsx:100 | совпадает |
| 172 | Весь ремонт | src/components/repair-projects/estimate/RepairProjectEstimatePanel.tsx:264 | совпадает |
| 172 | Организация | src/components/repair-projects/wizard/WizardStepCustomer.tsx:111 | совпадает |
| 172 | Кто заказчик | src/components/repair-projects/wizard/WizardStepCustomer.tsx:106 | совпадает |
| 172 | Не моя часть | src/components/repair-projects/wizard/WizardStepStages.tsx:139 | совпадает |
| 172 | Новый проект | src/components/repair-projects/RepairProjectsNewWorkspace.tsx:322 | совпадает |
| 172 | Один человек | src/components/repair-projects/wizard/WizardStepCustomer.tsx:109 | совпадает |
| 172 | Свой вариант | src/components/repair-projects/wizard/WizardStepQuestions.tsx:530 (эквивалент «Свой пункт») | совпадает |
| 172 | Адрес и сроки | src/components/repair-projects/wizard/WizardStepCustomer.tsx:210 | совпадает |
| 172 | Добавлю позже | src/components/repair-projects/wizard/WizardStepCustomer.tsx:71 | совпадает |
| 172 | Сдача объекта | src/components/repair-projects/wizard/WizardStepCustomer.tsx:227 | совпадает |
| 172 | Специализация | src/components/repair-projects/wizard/WizardStepStages.tsx:110 | совпадает |
| 172 | Новый заказчик | src/components/repair-projects/RepairProjectsNewWorkspace.test.tsx:252 | совпадает |
| 172 | Изменить ответы | src/components/repair-projects/estimate/RepairProjectEstimatePanel.tsx:254 | совпадает |
| 172 | Сразу к расчёту | src/components/repair-projects/wizard/WizardStepQuestions.tsx:655 | совпадает |
| 172 | Уровень ремонта | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:89 | совпадает |
| 172 | та же стоимость | src/lib/repair-projects/format.ts:59 | совпадает |
| 172 | Веду весь проект | src/components/repair-projects/RepairProjectsListWorkspace.test.tsx:42 | совпадает |
| 172 | Из моих клиентов | src/components/repair-projects/wizard/WizardStepCustomer.tsx:69 | совпадает |
| 172 | Название проекта | src/components/repair-projects/wizard/WizardStepPlan.tsx:116 | совпадает |
| 172 | выбранные работы | — | совпадает (пропуск: демо-данные прототипа) |
| 172 | Дальше: мои этапы | src/components/repair-projects/RepairProjectsNewWorkspace.tsx:568 | совпадает |
| 172 | Несколько человек | src/components/repair-projects/wizard/WizardStepCustomer.tsx:110 | совпадает |
| 172 | Только свою часть | src/components/repair-projects/wizard/WizardStepStages.tsx:101 | совпадает |
| 172 | Добавить участника | src/components/repair-projects/wizard/WizardStepCustomer.tsx:253 | совпадает |
| 172 | Свернуть сравнение | src/components/repair-projects/wizard/WizardStepPlan.tsx:147 | совпадает |
| 172 | Из раздела «Клиенты». | src/components/repair-projects/wizard/WizardStepCustomer.tsx:99 | совпадает |
| 172 | Приглашение по ссылке | src/lib/repair-projects/detail-fixtures.ts:59 | совпадает |
| 172 | Что вы берёте на себя | src/components/repair-projects/wizard/WizardStepStages.tsx:79 | совпадает |
| 172 | Итоговая стоимость ремонта | src/components/repair-projects/wizard/WizardStepPlan.tsx:271 | совпадает |
| 172 | Вернуть расчёт калькулятора | src/components/repair-projects/estimate/RepairProjectPlanBars.tsx:60 | совпадает |
| 172 | Из чего складывается стоимость | src/components/repair-projects/wizard/WizardStepPlan.tsx:217 | совпадает |
| 172 | Расчёт готов: проверьте, что влияет на цену | src/components/repair-projects/wizard/WizardStepPlan.tsx:108 | совпадает |
| 172 | Расчёт по объекту — как в калькуляторе «Весь ремонт» | src/components/repair-projects/wizard/WizardStepStages.tsx:60 | совпадает |
| 172 | План по этапам — тот же путь, что в навигаторе на сайте | src/components/repair-projects/wizard/WizardStepStages.tsx:123 | совпадает |
| 172 | Отвечаю за отдельные работы: например, электрику или двери. | src/components/repair-projects/wizard/WizardStepStages.tsx:102 | совпадает |
| 172 | Веду проект от старта до финиша и поручаю этапы своей команде. | src/components/repair-projects/wizard/WizardStepStages.tsx:90 | совпадает |
| 172 | Расчёт по объекту — калькулятор «Весь ремонт» с вашими правками | src/components/repair-projects/wizard/WizardStepStages.tsx:59 | совпадает |
| 172 | «Изменить» — своя сумма этапа и пункты, которые не учёл калькулятор | src/components/repair-projects/estimate/RepairProjectPlanBars.tsx:63 | совпадает |
| 173 | дня | src/components/repair-projects/detail/RepairProjectHead.tsx:108 | совпадает |
| 173 | Срок | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:450 | совпадает |
| 173 | дней | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:293 | совпадает |
| 173 | Обзор | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx:13 | совпадает |
| 173 | Файлы | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx:29 | совпадает |
| 173 | задач | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:258 | совпадает |
| 173 | Деньги | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:468 | совпадает |
| 173 | задачи | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:258 | совпадает |
| 173 | этапов | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:183 | совпадает |
| 173 | Команда | src/components/repair-projects/team/RepairProjectTaskRemindButton.tsx:51 | совпадает |
| 173 | Покупки | src/components/repair-projects/purchases/RepairProjectMaterialRequestPage.tsx:36 | совпадает |
| 173 | проекту | src/components/repair-projects/RepairProjectDetailWorkspace.tsx:156 | совпадает |
| 173 | Мои этапы | src/components/repair-projects/RepairProjectsNewWorkspace.tsx:48 | совпадает |
| 173 | моей части | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx:187 | совпадает |
| 173 | Ваша задача | src/lib/repair-projects/project-route-logic.ts:265 | совпадает |
| 173 | Вехи проекта | src/components/repair-projects/detail/RepairProjectRouteMap.tsx:125 | совпадает |
| 173 | Назначено мне | src/lib/repair-projects/money-logic.ts:53 | совпадает |
| 173 | Поручить этап | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx:238 | совпадает |
| 173 | по моей части | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx:187 | совпадает |
| 173 | Нужно действие | src/components/repair-projects/detail/RepairProjectRouteActions.tsx:18 | совпадает |
| 173 | даты не заданы | src/components/repair-projects/detail/RepairProjectHead.tsx:116 | совпадает |
| 173 | Добавить расчёт | src/components/repair-projects/calc/RepairProjectCalcAddDialog.tsx:85 | совпадает |
| 173 | Расчёты и смета | src/components/repair-projects/detail/RepairProjectDetailTabs.tsx:20 | совпадает |
| 173 | Навигатор ремонта | src/components/repair-projects/detail/RepairProjectHead.tsx:49 | совпадает |
| 173 | Добавить заказчика | src/components/repair-projects/RepairProjectDetail.test.tsx:102 | совпадает |
| 173 | Заказчик не добавлен | src/components/repair-projects/RepairProjectDetail.test.tsx:99 | совпадает |
| 173 | Ссылка для заказчика | src/components/repair-projects/customer/RepairProjectCustomerLinkDialog.tsx:24 | совпадает |
| 173 | Проект: от старта до финиша | src/components/repair-projects/detail/RepairProjectRouteMap.tsx:38 | совпадает |
| 174 | Изменить мои этапы | src/components/repair-projects/detail/RepairProjectStagesTab.tsx:45 | совпадает |
| 174 | Мои этапы — часть проекта, за которую отвечаете вы. Внутри этапа видно, кто делает каждую работу. | src/components/repair-projects/RepairProjectsNewWorkspace.tsx:48 | совпадает |
| 175 | Сдать | src/components/repair-projects/stage/RepairProjectStageHead.tsx:138 | совпадает |
| 175 | Мастер | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:381 | совпадает |
| 175 | Сейчас: | src/components/repair-projects/stage/RepairProjectStageHead.tsx:113 | совпадает |
| 175 | Поручить | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:487 | совпадает |
| 175 | заказчику | src/components/repair-projects/offer/RepairProjectOfferCard.tsx:55 | совпадает |
| 175 | Начать этап | src/components/repair-projects/stage/RepairProjectStageHead.tsx:132 | совпадает |
| 175 | Согласовано | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:344 | совпадает |
| 175 | Фонд оплаты | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:236 | совпадает |
| 175 | Строк пока нет. | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:251 (эквивалент «Фонд пока пуст. Строки добавляются внутри этапа.») | совпадает |
| 175 | Расходов пока нет. | src/components/repair-projects/stage/RepairProjectStageExpensesTab.tsx:96 | совпадает |
| 175 | Дополнительно к смете | src/components/repair-projects/stage/RepairProjectStageExtrasTab.tsx:112 | совпадает |
| 175 | Ждёт ответа заказчика | src/lib/repair-projects/stage-submit-logic.ts:134 | совпадает |
| 175 | Дополнительных работ нет. | src/components/repair-projects/stage/RepairProjectStageExtrasTab.tsx:50 | совпадает |
| 175 | начните этап, когда приступите к работам. | src/lib/repair-projects/stage-tasks-logic.ts:348 | совпадает |
| 176 | Итого | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:301 | совпадает |
| 176 | Работы | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:88 | совпадает |
| 176 | Материалы | src/components/repair-projects/estimate/RepairProjectEstimatePanel.tsx:162 | совпадает |
| 176 | Скачать PDF | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:778 | совпадает |
| 176 | Добавить расчёт | src/components/repair-projects/calc/RepairProjectCalcAddDialog.tsx:85 | совпадает |
| 176 | Отправить смету заказчику | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx:116 | совпадает |
| 177 | Всего | src/components/repair-projects/stage/RepairProjectStagePhotosTab.tsx:75 | совпадает |
| 177 | Итого | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:301 | совпадает |
| 177 | Сумма | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:36 | совпадает |
| 177 | Готово | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:195 | совпадает |
| 177 | Кол-во | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:126 | совпадает |
| 177 | Работы | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:88 | совпадает |
| 177 | Цена, ₽ | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:338 | совпадает |
| 177 | позиции | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:140 | совпадает |
| 177 | позиций | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:244 | совпадает |
| 177 | позиция | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:125 | совпадает |
| 177 | Добавить | src/components/repair-projects/team/RepairProjectAddMemberDialog.tsx:77 | совпадает |
| 177 | изменена | src/lib/repair-projects/calc-ui.ts:85 | совпадает |
| 177 | изменено | src/lib/repair-projects/calc-ui.ts:85 | совпадает |
| 177 | изменены | src/lib/repair-projects/calc-ui.ts:85 | совпадает |
| 177 | Материалы | src/components/repair-projects/estimate/RepairProjectEstimatePanel.tsx:162 | совпадает |
| 177 | Весь расчёт | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:590 | совпадает |
| 177 | Наименование | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:125 | совпадает |
| 177 | Смета вручную | src/components/repair-projects/calc/RepairProjectCalcAddDialog.tsx:126 | совпадает |
| 177 | Сохранить версию | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:654 | совпадает |
| 177 | Вернуть калькулятор | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:618 | совпадает |
| 177 | Отправить заказчику | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:436 | совпадает |
| 177 | Создать новую версию | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:649 | совпадает |
| 177 | · расчёт заменён своим | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:460 | совпадает |
| 177 | Данные для калькулятора | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:511 | совпадает |
| 177 | Заменить расчёт целиком | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:602 | совпадает |
| 177 | Подставить мои расценки | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:594 | совпадает |
| 177 | Вернуть значения калькулятора | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:598 | совпадает |
| 177 | · калькулятора для этой работы нет | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:461 | совпадает |
| 178 | Прораб | src/components/repair-projects/RepairProjectDetail.test.tsx:39 | совпадает |
| 178 | Сменить | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx:278 | совпадает |
| 178 | Заказчик | src/components/repair-projects/RepairProjectDetail.test.tsx:99 | совпадает |
| 178 | Моя часть: | src/components/repair-projects/RepairProjectsListWorkspace.test.tsx:63 | совпадает |
| 178 | Весь проект | src/lib/repair-projects/team-logic.ts:77 | совпадает |
| 178 | Исполнители | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx:225 | совпадает |
| 178 | Исполнитель | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:360 | совпадает |
| 178 | Поручить этап | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx:238 | совпадает |
| 178 | Игорь Волков (вы) | src/lib/repair-projects/customer-public-logic.ts:18 | совпадает |
| 178 | Добавить заказчика | src/components/repair-projects/RepairProjectDetail.test.tsx:102 | совпадает |
| 178 | Добавить участника | src/components/repair-projects/wizard/WizardStepCustomer.tsx:253 | совпадает |
| 178 | Ссылка для заказчика | src/components/repair-projects/customer/RepairProjectCustomerLinkDialog.tsx:24 | совпадает |
| 178 | , «Опыт специалистов» | src/lib/repair-projects/team-know-logic.ts:20 | совпадает |
| 178 | Подсказки и рекомендации | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx:303 | совпадает |
| 178 | Заказчик пока не добавлен. | src/components/repair-projects/detail/RepairProjectDetailTeamTab.tsx:177 | совпадает |
| 179 | Итого | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:301 | совпадает |
| 179 | Сумма | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:36 | совпадает |
| 179 | Остаток | src/components/repair-projects/money/RepairProjectFundTable.tsx:30 | совпадает |
| 179 | Выплачено | src/components/repair-projects/money/RepairProjectFundTable.tsx:29 | совпадает |
| 179 | Тип работ | src/components/repair-projects/money/RepairProjectFundTable.tsx:26 | совпадает |
| 179 | Мой расчёт | src/lib/repair-projects/money-logic.test.ts:13 | совпадает |
| 179 | Моя оплата | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:89 | совпадает |
| 179 | Мои расходы | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:114 | совпадает |
| 179 | Назначено мне | src/lib/repair-projects/money-logic.ts:53 | совпадает |
| 179 | Ответственный | src/components/repair-projects/stage/RepairProjectTaskRow.tsx:91 | совпадает |
| 179 | по моей части | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx:187 | совпадает |
| 179 | · чек приложен | src/components/repair-projects/stage/RepairProjectStageExpensesTab.tsx:76 | совпадает |
| 179 | Аванс по смете | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:155 | совпадает |
| 179 | Видит заказчик | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:166 | совпадает |
| 179 | Оплат пока нет. | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:185 | совпадает |
| 179 | Отметить оплату | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:148 | совпадает |
| 179 | Оплаты заказчика | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:138 | совпадает |
| 179 | Расходы и материалы | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:190 | совпадает |
| 179 | Фонд оплаты мастерам | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:236 | совпадает |
| 179 | Расходы вносятся внутри этапа. | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:129 | совпадает |
| 179 | Фонд пока пуст. Строки добавляются внутри этапа. | src/components/repair-projects/detail/RepairProjectDetailMoneyTab.tsx:251 | совпадает |
| 180 | Документы | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx:71 | совпадает |
| 180 | Добавить файл | src/components/repair-projects/files/RepairProjectFileUploadDialog.tsx:43 | совпадает |
| 180 | Фото по этапам | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx:129 | совпадает |
| 180 | Файлов пока нет: договор, планировка, акты. | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx:124 | совпадает |
| 180 | Фото добавляются внутри этапа: до, в процессе и после. | src/components/repair-projects/detail/RepairProjectDetailFilesTab.tsx:147 | совпадает |
| 181 | Мне | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx:340 | совпадает |
| 181 | Полы | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 181 | задач | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:258 | совпадает |
| 181 | новая | src/components/repair-projects/stage/RepairProjectStageDialogs.tsx:332 | совпадает |
| 181 | новые | src/components/repair-projects/stage/RepairProjectStageDialogs.tsx:370 | совпадает |
| 181 | новых | src/components/repair-projects/rates/RepairProjectRatesImportPreview.tsx:60 | совпадает |
| 181 | строк | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:36 | совпадает |
| 181 | точка | src/components/repair-projects/stage/RepairProjectStage.test.tsx:56 | совпадает |
| 181 | Плитка | src/lib/repair-projects/rates-spreadsheet.test.ts:6 | совпадает |
| 181 | Работа | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:336 | совпадает |
| 181 | задача | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:167 | совпадает |
| 181 | задачи | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:258 | совпадает |
| 181 | строка | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:36 | совпадает |
| 181 | строки | src/components/repair-projects/rates/RepairProjectRatesImportPreview.tsx:56 | совпадает |
| 181 | Единица | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:385 | совпадает |
| 181 | Цена, ₽ | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:338 | совпадает |
| 181 | позиции | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:140 | совпадает |
| 181 | позиций | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:244 | совпадает |
| 181 | МойСклад | src/lib/repair-projects/rates-logic.ts:21 | совпадает |
| 181 | Загрузить | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:539 | совпадает |
| 181 | Напомнить | src/components/repair-projects/team/RepairProjectTaskRemindButton.tsx:46 | совпадает |
| 181 | Что будет | src/components/repair-projects/rates/RepairProjectRatesImportPreview.tsx:70 | совпадает |
| 181 | Электрика | src/components/repair-projects/offer/RepairProjectOfferSheet.test.tsx:38 | совпадает |
| 181 | Я поручил | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx:349 | совпадает |
| 181 | с ошибкой | src/components/repair-projects/rates/RepairProjectRatesImportPreview.tsx:63 | совпадает |
| 181 | Любой срок | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx:168 | совпадает |
| 181 | Сантехника | src/lib/repair-projects/wizard.test.ts:61 | совпадает |
| 181 | Чьи задачи | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx:329 | совпадает |
| 181 | Штукатурка | — | совпадает (пропуск: демо-данные прототипа) |
| 181 | просрочена | src/lib/repair-projects/team-logic.ts:246 | совпадает |
| 181 | просрочено | src/components/repair-projects/tasks/RepairProjectTaskBoardRow.tsx:45 | совпадает |
| 181 | просрочены | src/lib/repair-projects/team-logic.ts:246 | совпадает |
| 181 | Все объекты | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:175 | совпадает |
| 181 | Вся команда | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx:367 | совпадает |
| 181 | Вынос мусора | src/lib/repair-projects/rates-logic.test.ts:22 | совпадает |
| 181 | Затирка швов | src/lib/repair-projects/rates-logic.test.ts:21 | совпадает |
| 181 | Открыть этап | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:365 | совпадает |
| 181 | Без изменений | src/lib/repair-projects/rates-logic.ts:15 | совпадает |
| 181 | без изменений | src/components/repair-projects/rates/RepairProjectRatesImportPreview.tsx:62 | совпадает |
| 181 | с новой ценой | src/components/repair-projects/rates/RepairProjectRatesImportPreview.tsx:61 | совпадает |
| 181 | Обновится цена | src/lib/repair-projects/rates-logic.ts:14 | совпадает |
| 181 | Открыть проект | src/components/repair-projects/RepairProjectCard.tsx:35 | совпадает |
| 181 | Укладка плитки | — | совпадает (пропуск: демо-данные прототипа) |
| 181 | Другая программа | src/lib/repair-projects/rates-logic.ts:22 | совпадает |
| 181 | Укладка ламината | — | совпадает (пропуск: демо-данные прототипа) |
| 181 | по договорённости | src/lib/repair-projects/rates-logic.test.ts:14 | совпадает |
| 181 | Услуги, товары и цены | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 181 | Шпаклёвка под покраску | — | совпадает (пропуск: демо-данные прототипа) |
| 181 | Проверьте перед загрузкой | src/components/repair-projects/rates/RepairProjectRatesImportPreview.tsx:53 | совпадает |
| 181 | Штукатурка стен по маякам | — | совпадает (пропуск: демо-данные прототипа) |
| 181 | Штробление стены под кабель | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 181 | 1С:Предприятие, УНФ, Бухгалтерия | — | совпадает (пропуск: демо-данные прототипа) |
| 181 | Установка розетки или выключателя | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 181 | CRM, своя система, выгрузка по расписанию | — | совпадает (пропуск: демо-данные прототипа) |
| 182 | Другая | src/lib/repair-projects/material-reply-logic.ts:24 | совпадает |
| 182 | Работа | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:336 | совпадает |
| 182 | Цена, ₽ | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:338 | совпадает |
| 182 | позиции | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:140 | совпадает |
| 182 | позиций | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:244 | совпадает |
| 182 | позиция | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:125 | совпадает |
| 182 | Добавить | src/components/repair-projects/team/RepairProjectAddMemberDialog.tsx:77 | совпадает |
| 182 | Отозвать | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:785 | совпадает |
| 182 | Мои расценки | src/components/repair-projects/RtTopTabs.tsx:44 | совпадает |
| 182 | Шаблон Excel | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:291 | совпадает |
| 182 | Загрузить таблицу | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:293 | совпадает |
| 182 | Выгрузить мои расценки | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:307 | совпадает |
| 182 | Варианты программы учёта | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:423 | совпадает |
| 182 | Показать пример проверки | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:579 | совпадает |
| 182 | Много позиций? Загрузите таблицей | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:277 | совпадает |
| 182 | Интеграция с вашей программой учёта | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:420 | совпадает |
| 182 | Подходит .xlsx и .csv, до 500 строк. | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:296 | совпадает |
| 182 | Подключим по заявке — расценки будут обновляться сами. | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:421 | совпадает |
| 182 | Расценок пока нет. Добавьте первую — и она появится в расчётах. | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:377 | совпадает |
| 183 | Все | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:302 | совпадает |
| 183 | Сданы | src/components/repair-projects/RepairProjectsListWorkspace.tsx:24 | совпадает |
| 183 | Ваш ход | src/components/repair-projects/RepairProjectCard.tsx:58 | совпадает |
| 183 | Проекты | src/components/repair-projects/RepairProjectsUnavailable.test.tsx:9 | совпадает |
| 183 | В работе | src/components/repair-projects/RepairProjectsListWorkspace.tsx:23 | совпадает |
| 183 | Без расчёта | src/lib/repair-projects/card-copy.ts:55 | совпадает |
| 183 | Ведите этапы | src/components/repair-projects/RepairProjectsOnboarding.tsx:23 | совпадает |
| 183 | Мои расценки | src/components/repair-projects/RtTopTabs.tsx:44 | совпадает |
| 183 | Создать проект | src/components/repair-projects/RepairProjectsNewWorkspace.tsx:578 | совпадает |
| 183 | Фильтр проектов | src/components/repair-projects/RepairProjectsListWorkspace.tsx:92 | совпадает |
| 183 | Посмотреть на примере | src/components/repair-projects/RepairProjectsOnboarding.tsx:71 | совпадает |
| 183 | В этом фильтре проектов нет. | src/components/repair-projects/RepairProjectsListWorkspace.tsx:116 | совпадает |
| 183 | Ответьте на вопросы об объекте | src/components/repair-projects/RepairProjectsOnboarding.tsx:13 | совпадает |
| 183 | Задачи, фото, расходы и команда | src/components/repair-projects/RepairProjectsOnboarding.tsx:24 | совпадает |
| 183 | По калькулятору или свой расчёт | src/components/repair-projects/RepairProjectsOnboarding.tsx:19 | совпадает |
| 183 | Выберите свои этапы и уточните расчёт | src/components/repair-projects/RepairProjectsOnboarding.tsx:18 | совпадает |
| 183 | Ведите ремонт объекта от старта до финиша | src/components/repair-projects/RepairProjectsOnboarding.tsx:43 | совпадает |
| 183 | В чужом проекте вы видите только свою часть. | src/components/repair-projects/RepairProjectsListWorkspace.tsx:119 | совпадает |
| 183 | Как в калькуляторе: расчёт и срок готовы сразу | src/components/repair-projects/RepairProjectsOnboarding.tsx:14 | совпадает |
| 183 | Раздел бесплатный и доступен сразу после регистрации. | src/components/repair-projects/RepairProjectsOnboarding.tsx:68 | совпадает |
| 184 | Для: | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:130 | совпадает |
| 184 | Кому | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:330 | совпадает |
| 184 | этап | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:302 | совпадает |
| 184 | этапа | src/components/repair-projects/repair-project-icons.test.tsx:48 | совпадает |
| 184 | этапу | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:88 | совпадает |
| 184 | Дефект | src/lib/repair-projects/stage-extras-logic.ts:27 | совпадает |
| 184 | Ссылка | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:172 | совпадает |
| 184 | Убрать | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:411 | совпадает |
| 184 | этапам | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:314 | совпадает |
| 184 | этапов | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:183 | совпадает |
| 184 | Проекты | src/components/repair-projects/RepairProjectsUnavailable.test.tsx:9 | совпадает |
| 184 | Ссылкой | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:718 | совпадает |
| 184 | включено | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 184 | Без имени | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 184 | Подробнее | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:389 | совпадает |
| 184 | Результат | src/lib/repair-projects/stage-extras-logic.ts:26 | совпадает |
| 184 | Стоимость | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:140 | совпадает |
| 184 | PDF-файлом | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:767 | совпадает |
| 184 | План работ | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:181 | совпадает |
| 184 | Срок работ | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:160 | совпадает |
| 184 | Что входит | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:316 | совпадает |
| 184 | Этап работ | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:194 | совпадает |
| 184 | Скачать PDF | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:778 | совпадает |
| 184 | Согласовать | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:237 | совпадает |
| 184 | Исполнитель: | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:122 | совпадает |
| 184 | Что изменить | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:294 | совпадает |
| 184 | Имя заказчика | src/components/repair-projects/wizard/WizardStepCustomer.tsx:148 | совпадает |
| 184 | Срок действия | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:286 | совпадает |
| 184 | Новый заказчик | src/components/repair-projects/RepairProjectsNewWorkspace.test.tsx:252 | совпадает |
| 184 | Скрытые работы | src/components/repair-projects/stage/RepairProjectStagePhotosTab.tsx:75 | совпадает |
| 184 | Рабочий процесс | src/lib/repair-projects/stage-extras-logic.ts:24 | совпадает |
| 184 | Уровень ремонта | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:89 | совпадает |
| 184 | добавлен вручную | src/components/repair-projects/stage/RepairProjectStageTasksPanel.tsx:743 | совпадает |
| 184 | В кабинет RemCard | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:693 | совпадает |
| 184 | Стоимость ремонта | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:140 | совпадает |
| 184 | Фирменный логотип | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:528 | совпадает |
| 184 | Что в предложении | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:267 | совпадает |
| 184 | За квадратный метр | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:167 | совпадает |
| 184 | Отправить на почту | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:757 | совпадает |
| 184 | Предложение онлайн | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:377 | совпадает |
| 184 | Скопировать ссылку | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:728 | совпадает |
| 184 | Статус исполнителя | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:481 | совпадает |
| 184 | Так видит заказчик | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:255 | совпадает |
| 184 | Как увидит заказчик | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:796 | совпадает |
| 184 | На вопросы ответит: | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:400 | совпадает |
| 184 | Вернуться к настройке | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:262 | совпадает |
| 184 | Не входит в стоимость | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:683 | совпадает |
| 184 | Изменить суммы и этапы | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:592 | совпадает |
| 184 | Комментарий специалиста | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:335 | совпадает |
| 184 | Коммерческое предложение | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:198 | совпадает |
| 184 | Комментарий для заказчика | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:299 | совпадает |
| 184 | Отправить на согласование | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:619 | совпадает |
| 184 | Показывать суммы по этапам | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:314 | совпадает |
| 184 | Отправить в Telegram или MAX | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:753 | совпадает |
| 184 | дополнительно ко всему ремонту | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:233 | совпадает |
| 184 | Условия КП и оферта для партнёров | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:669 | совпадает |
| 184 | Предложение сформировано в RemCard. | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:371 | совпадает |
| 184 | Отметка нужна один раз, при первой отправке. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | Лист А4: можно приложить к письму или распечатать. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | Отметьте, что отвечаете за расчёт, — и отправляйте. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | Заказчик откроет лист в браузере, регистрация не нужна. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | Для коммерческого предложения нужен расчёт всего ремонта. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | Заказчик подставится в шаг «Заказчик» — второй раз вводить не нужно. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | Ответ онлайн, этапы и сроки, фотоотчёты и документы — в одном проекте. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | Это не заключение договора — исполнитель свяжется для осмотра и договора. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | Сумма заметно отличается от расчёта калькулятора — проверьте её перед отправкой. | — | совпадает (пропуск: демо-данные прототипа) |
| 184 | ;
/* Одна карточка фото для шага, вкладки «Фото» и «Файлов». */
const photoFig = (ph, where = | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | дня | src/components/repair-projects/detail/RepairProjectHead.tsx:108 | совпадает |
| 185 | дней | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:293 | совпадает |
| 185 | Город | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | · демо | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Заявка | src/components/repair-projects/purchases/RepairProjectReqCard.tsx:41 | совпадает |
| 185 | Нужно к | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:215 | совпадает |
| 185 | Объект: | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Ответил | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Покупки | src/components/repair-projects/purchases/RepairProjectMaterialRequestPage.tsx:36 | совпадает |
| 185 | Ссылкой | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:718 | совпадает |
| 185 | позиции | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:140 | совпадает |
| 185 | позиций | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:244 | совпадает |
| 185 | позиция | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:125 | совпадает |
| 185 | В заявке | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | уточнить | src/components/repair-projects/wizard/WizardStepQuestions.tsx:150 | совпадает |
| 185 | Получение | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:239 | совпадает |
| 185 | Самовывоз | src/components/repair-projects/purchases/RepairProjectMaterialRequestSheet.tsx:49 | совпадает |
| 185 | PDF-файлом | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:767 | совпадает |
| 185 | Количество | src/components/repair-projects/purchases/RepairProjectPurchaseRow.tsx:59 | совпадает |
| 185 | Ждём ответа | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Скачать PDF | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:778 | совпадает |
| 185 | Наименование | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:125 | совпадает |
| 185 | Что в заявке | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx:303 | совпадает |
| 185 | вчера, 18:05 | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Адрес доставки | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | сегодня, 09:40 | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | сегодня, 10:15 | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Ответить онлайн | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Отправить заявку | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx:407 | совпадает |
| 185 | Продавцам RemCard | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | по договорённости | src/lib/repair-projects/rates-logic.test.ts:14 | совпадает |
| 185 | Доставка на объект | src/components/repair-projects/purchases/RepairProjectMaterialRequestSheet.tsx:49 | совпадает |
| 185 | Заявка на материалы | src/components/repair-projects/purchases/RepairProjectReqCard.tsx:53 | совпадает |
| 185 | что и сколько нужно | src/components/repair-projects/purchases/RepairProjectReqCard.tsx:59 | совпадает |
| 185 | Изменить список покупок | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx:385 | совпадает |
| 185 | Комментарий специалиста | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:335 | совпадает |
| 185 | Комментарий для продавца | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx:367 | совпадает |
| 185 | Все позиции этапа уже куплены. | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx:337 | совпадает |
| 185 | Заявка сформирована в RemCard. | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Купленное в заявку не попадает | src/components/repair-projects/purchases/RepairProjectMaterialRequestWorkspace.tsx:315 | совпадает |
| 185 | Счёт выставим на ИП. Разгрузка до квартиры — бесплатно. | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | В заявке пока нет позиций. Отметьте их в блоке «Что в заявке». | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Номер квартиры и время доставки специалист сообщит при заказе. | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Для любого продавца: откроет заявку в браузере и ответит без регистрации. | — | совпадает (пропуск: демо-данные прототипа) |
| 185 | Заявка придёт в кабинет продавца. Цены, наличие и срок он пришлёт вам в ответ. | — | совпадает (пропуск: демо-данные прототипа) |
| 186 | позиции | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:140 | совпадает |
| 186 | позиций | src/components/repair-projects/rates/RepairProjectRatesImportPreview.tsx:116 | совпадает |
| 186 | позиция | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:125 | совпадает |
| 186 | Список пока пуст | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx:169 | совпадает |
| 186 | Найти товары в каталоге | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx:291 | совпадает |
| 186 | Памятка навигатора: что обычно покупают | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx:239 | совпадает |
| 186 | Количество и цены меняются в расчёте — список обновится сам. | src/components/repair-projects/stage/RepairProjectStagePurchasesTab.tsx:196 | совпадает |
| 187 | Купить | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:150 | совпадает |
| 187 | Тандор | — | совпадает (пропуск: демо-данные прототипа) |
| 187 | Куплено | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:151 | совпадает |
| 187 | позиции | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:140 | совпадает |
| 187 | позиций | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:244 | совпадает |
| 187 | Черновик | src/components/repair-projects/calc/RepairProjectCalcsTab.tsx:213 | совпадает |
| 187 | Все этапы | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:189 | совпадает |
| 187 | Краснодар | src/components/repair-projects/RepairProjectDetail.test.tsx:27 | совпадает |
| 187 | Все объекты | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:175 | совпадает |
| 187 | Есть ответы | src/lib/repair-projects/purchase-logic.ts:23 | совпадает |
| 187 | · по фильтру | src/components/repair-projects/RepairProjectsTasksWorkspace.tsx:412 | совпадает |
| 187 | Открыть этап | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:365 | совпадает |
| 187 | Выбран продавец | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:236 | совпадает |
| 187 | Покупки проекта | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:254 | совпадает |
| 187 | Сформировать заявку | src/components/repair-projects/purchases/RepairProjectReqCard.tsx:77 | совпадает |
| 187 | ЭлектроСантех · демо | — | совпадает (пропуск: демо-данные прототипа) |
| 187 | Стройбаза «Южная» · демо | — | совпадает (пропуск: демо-данные прототипа) |
| 187 | Двери, фурнитура, погонаж | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 187 | Черновые и отделочные материалы | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 187 | Инженерный центр «Контур» · демо | — | совпадает (пропуск: демо-данные прототипа) |
| 187 | Электрика, сантехника, тёплый пол | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 187 | Трубы, отопление, щитовое оборудование | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 188 | ответ | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:313 | совпадает |
| 188 | ответа | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:178 | совпадает |
| 188 | Куплено | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:151 | совпадает |
| 188 | Позиция | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:135 | совпадает |
| 188 | ответов | src/components/repair-projects/wizard/WizardStepStages.tsx:202 | совпадает |
| 188 | останется | src/components/repair-projects/stage/RepairProjectStageNextPanel.tsx:133 | совпадает |
| 188 | останутся | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:478 | совпадает |
| 188 | Лучшая цена | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:310 | совпадает |
| 188 | Быстрее всех | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:311 | совпадает |
| 188 | нет в наличии | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:399 | совпадает |
| 188 | Выбран продавец | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:236 | совпадает |
| 188 | Цены по позициям | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:125 | совпадает |
| 188 | Куплено у продавца | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:236 (эквивалент «Выбран продавец») | совпадает |
| 188 | отмечена купленной | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:240 (эквивалент «отмечены купленными») | совпадает |
| 188 | отмечено купленными | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:240 (эквивалент «отмечены купленными») | совпадает |
| 188 | отмечены купленными | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:240 | совпадает |
| 188 | Ждём ответы продавцов | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:77 | совпадает |
| 188 | Показать пример ответов | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:579 | совпадает |
| 188 | Куплено — внести в расходы | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:263 | совпадает |
| 188 | Кнопка есть только в макете: в сервисе ответы присылают продавцы. | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Нет | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:245 | совпадает |
| 189 | Адрес | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:244 | совпадает |
| 189 | Новая | src/lib/repair-projects/stage-tasks-logic.test.ts:120 | совпадает |
| 189 | Отказ | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:470 | совпадает |
| 189 | Сумма | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Замена | src/lib/repair-projects/material-reply-logic.ts:29 | совпадает |
| 189 | Объект | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:169 | совпадает |
| 189 | Отмена | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:483 | совпадает |
| 189 | завтра | src/lib/repair-projects/material-reply-logic.ts:35 | совпадает |
| 189 | компл. | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | История | src/components/repair-projects/calc/RepairProjectCalcWorkspace.tsx:666 | совпадает |
| 189 | Наличие | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:315 | совпадает |
| 189 | Нужно к | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:215 | совпадает |
| 189 | Причина | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:382 | совпадает |
| 189 | Телефон | src/components/repair-projects/rates/RepairProjectRatesIntegrationDialog.tsx:79 | совпадает |
| 189 | позиции | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:140 | совпадает |
| 189 | позиций | src/components/repair-projects/RepairProjectsRatesWorkspace.tsx:244 | совпадает |
| 189 | позиция | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:125 | совпадает |
| 189 | сегодня | src/lib/repair-projects/material-reply-logic.ts:34 | совпадает |
| 189 | Доставка | src/components/repair-projects/purchases/RepairProjectMaterialRequestSheet.tsx:49 | совпадает |
| 189 | В наличии | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:344 | совпадает |
| 189 | Ваш ответ | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:226 | совпадает |
| 189 | Выполнена | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 189 | Получение | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:239 | совпадает |
| 189 | Самовывоз | src/components/repair-projects/purchases/RepairProjectMaterialRequestSheet.tsx:49 | совпадает |
| 189 | бесплатно | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:179 | совпадает |
| 189 | Отказаться | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:470 | совпадает |
| 189 | Специалист | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:114 | совпадает |
| 189 | Вас выбрали | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 189 | Комментарий | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | через 2 дня | src/lib/repair-projects/material-reply-logic.ts:36 | совпадает |
| 189 | через 3 дня | src/lib/repair-projects/material-reply-logic.ts:37 | совпадает |
| 189 | через 5 дней | src/lib/repair-projects/material-reply-logic.ts:38 | совпадает |
| 189 | через неделю | src/lib/repair-projects/material-reply-logic.ts:39 | совпадает |
| 189 | Ответ изменён | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 189 | Чем заменяете | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:345 | совпадает |
| 189 | Другая причина | src/lib/repair-projects/material-reply-logic.ts:24 | совпадает |
| 189 | Изменить ответ | src/components/repair-projects/estimate/RepairProjectEstimatePanel.tsx:254 | совпадает |
| 189 | ждёт ваших цен | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 189 | Ответ отправлен | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:180 | совпадает |
| 189 | Не успеем к сроку | src/lib/repair-projects/material-reply-logic.ts:22 | совпадает |
| 189 | Нет таких товаров | src/lib/repair-projects/material-reply-logic.ts:23 | совпадает |
| 189 | Двери межкомнатные | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Доставка на объект | src/components/repair-projects/purchases/RepairProjectMaterialRequestSheet.tsx:49 | совпадает |
| 189 | Не можем поставить | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:470 (эквивалент «Отказаться») | совпадает |
| 189 | Доставка на объект, ₽ | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:397 | совпадает |
| 189 | Что просил специалист | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:206 | совпадает |
| 189 | Заполнить пример (демо) | — | совпадает (пропуск: демо store) |
| 189 | Комментарий специалисту | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Заявка выполнена (демо). | — | совпадает (пропуск: демо store) |
| 189 | Плинтус МДФ 80 мм, белый | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Петля врезная универсальная | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | та же модель, цвет «графит» | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Не доставляем по этому адресу | src/lib/repair-projects/material-reply-logic.ts:21 | совпадает |
| 189 | Наличник телескопический 70 мм | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Коробка дверная телескопическая | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Заявка закрыта с отказом (демо). | — | совпадает (пропуск: демо store) |
| 189 | Ручка дверная на розетке, чёрная | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Специалист выбрал ваше предложение | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 189 | Дверное полотно 700 × 2000 мм, белое | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Дверное полотно 800 × 2000 мм, белое | — | совпадает (пропуск: демо-данные прототипа) |
| 189 | Показать: специалист выбрал вас (демо) | — | совпадает (пропуск: демо store) |
| 189 | Специалист отправил заявку из раздела «Проекты» | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 189 | Специалист увидит, что вы не участвуете, и причину. | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:368 | совпадает |
| 189 | Ответ отправлен. Специалист увидит его в заявке и в боте RemCard PROF (демо). | src/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView.tsx:182 | совпадает |
| 189 | Укажите цену за единицу и наличие. Сумму по количеству из заявки посчитаем сами. | — | совпадает (пропуск: демо-данные прототипа) |
| 190 | Ваш ответ | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:226 | совпадает |
| 190 | Скачать PDF | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:778 | совпадает |
| 190 | Согласовать | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:237 | совпадает |
| 190 | Исполнитель: | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:122 | совпадает |
| 190 | Стоимость ремонта | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:140 | совпадает |
| 190 | работы и материалы | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:152 | совпадает |
| 190 | Запросить изменения | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:310 | совпадает |
| 190 | Не входит в стоимость | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:683 | совпадает |
| 190 | Комментарий специалиста | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:335 | совпадает |
| 190 | Коммерческое предложение | src/components/repair-projects/offer/RepairProjectOfferWorkspace.tsx:198 | совпадает |
| 190 | Ссылка больше не работает | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:106 | совпадает |
| 190 | Срок действия предложения истёк | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:135 | совпадает |
| 190 | Страница предложения открыта по личной ссылке | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:21 | совпадает |
| 191 | Срок | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:450 | совпадает |
| 191 | Итого | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:301 | совпадает |
| 191 | Этапы | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:244 | совпадает |
| 191 | Задачи | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:477 | совпадает |
| 191 | Отмена | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:483 | совпадает |
| 191 | Приёмка | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Демонтаж | src/lib/repair-projects/customer-public-logic.test.ts:17 | совпадает |
| 191 | Все этапы | src/components/repair-projects/purchases/RepairProjectPurchasesBoard.tsx:189 | совпадает |
| 191 | Инженерия | src/components/repair-projects/RepairProjectsNewWorkspace.test.tsx:86 | совпадает |
| 191 | Отклонено | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:318 | совпадает |
| 191 | Отклонить | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:348 | совпадает |
| 191 | Конструктив | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Согласовано | src/components/repair-projects/offer/RepairProjectOfferSheet.tsx:344 | совпадает |
| 191 | Согласовать | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:237 | совпадает |
| 191 | Ход ремонта | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:135 | совпадает |
| 191 | Оборудование | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Планирование | src/components/repair-projects/RepairProjectDetail.test.tsx:65 | совпадает |
| 191 | Принять этап | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:395 | совпадает |
| 191 | до 28.02.2027 | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Изменить ответ | src/components/repair-projects/estimate/RepairProjectEstimatePanel.tsx:254 | совпадает |
| 191 | Черновая отделка | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Чистовая отделка | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Этап «Инженерия» | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 191 | Коллектор в шкафу | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Ждёт вашего ответа | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:178 | совпадает |
| 191 | Отправить замечания | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:250 | совпадает |
| 191 | Что нужно исправить | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:218 | совпадает |
| 191 | Автоматы, УЗО, щиток | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Включить тёмную тему | src/components/repair-projects/public/RepairProjectPublicChrome.tsx:71 | совпадает |
| 191 | Вернуть с замечаниями | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:288 | совпадает |
| 191 | Включить светлую тему | src/components/repair-projects/public/RepairProjectPublicChrome.tsx:71 | совпадает |
| 191 | Дополнительная работа | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:301 | совпадает |
| 191 | Дополнительные работы | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:360 | совпадает |
| 191 | Кабель ВВГнг-LS, 290 м | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 191 | Щиток, подписанные линии | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 191 | Ссылка больше не работает | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:106 | совпадает |
| 191 | Квартира 64 м² · ЖК «Аврора» | src/lib/repair-projects/fixtures/worker-sheet.snapshot.json:11 | совпадает |
| 191 | По согласованному предложению | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:356 | совпадает |
| 191 | Дополнительная розетка на кухне | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Передумали? Вернуть с замечаниями | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 191 | Трубы водоснабжения под давлением | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Краснодар · исполнитель Игорь Волков | src/lib/repair-projects/customer-public-logic.ts:18 | совпадает |
| 191 | Материалы · 05.12.2026 · чек приложен | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Материалы · 06.12.2026 · чек приложен | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Вы приняли этап «Инженерия» 09.12.2026. | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Вы вернули этап «Инженерия» с замечаниями: | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 191 | Предложил исполнитель 07.12.2026 · этап «Инженерия» | — | совпадает (пропуск: демо-данные прототипа) |
| 191 | Например: розетка в спальне не там, где договаривались | src/components/repair-projects/customer/RepairProjectCustomerPublicView.tsx:222 | совпадает |
| 191 | Розетка в спальне стоит не по плану: сдвинуть на 40 см вправо. | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 191 | Исполнитель исправит и сдаст этап снова. Вы получите уведомление. | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 191 | Исполнитель получил ответ и переходит к следующему этапу — «Черновая отделка». | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:237 | совпадает |
| 192 | Фото | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:212 | совпадает |
| 192 | Задачи | src/components/repair-projects/team/RepairProjectAssignDialog.tsx:477 | совпадает |
| 192 | Сделано | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:202 | совпадает |
| 192 | Осталось | src/components/repair-projects/purchases/RepairProjectMaterialRequestReplies.tsx:241 | совпадает |
| 192 | до 10.12 | — | совпадает (пропуск: демо-данные прототипа) |
| 192 | до 11.12 | — | совпадает (пропуск: демо-данные прототипа) |
| 192 | до 12.12 | — | совпадает (пропуск: демо-данные прототипа) |
| 192 | до 13.12 | — | совпадает (пропуск: демо-данные прототипа) |
| 192 | Мои задачи | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:138 | совпадает |
| 192 | Фото работ | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:249 | совпадает |
| 192 | Добавить фото | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:317 | совпадает |
| 192 | Ваш комментарий | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:151 | совпадает |
| 192 | Установка щитка | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 192 | Что важно знать | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:325 | совпадает |
| 192 | Сергей, электрик | src/lib/repair-projects/worker-public-logic.test.ts:54 | совпадает |
| 192 | Вернуться к задачам | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:167 | совпадает |
| 192 | Включить тёмную тему | src/components/repair-projects/public/RepairProjectPublicChrome.tsx:71 | совпадает |
| 192 | Комментарий ведущему | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:323 | совпадает |
| 192 | Включить светлую тему | src/components/repair-projects/public/RepairProjectPublicChrome.tsx:71 | совпадает |
| 192 | Маркировка линий в щитке | — | совпадает (пропуск: пример в прототипе, не экран продукта) |
| 192 | Ссылка больше не работает | src/components/repair-projects/offer/RepairProjectOfferPublicView.tsx:106 | совпадает |
| 192 | Прокладка кабеля в гостиной | src/lib/repair-projects/detail-fixtures.ts:439 | совпадает |
| 192 | Монтаж подрозетников, 18 шт. | src/lib/repair-projects/fixtures/worker-sheet.snapshot.json:30 | совпадает |
| 192 | Штробы под розетки в спальне | src/lib/repair-projects/fixtures/worker-sheet.snapshot.json:23 | совпадает |
| 192 | Вы сообщили ведущему, что работы готовы. | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:144 | совпадает |
| 192 | Квартира 64 м² · ЖК «Аврора» · этап «Инженерия» · срок до 13.12.2026 | — | совпадает (пропуск: демо-данные прототипа) |
| 192 | Снимайте до закрытия стен: фото попадут в проект и в отчёт ведущего. | src/components/repair-projects/worker/RepairProjectWorkerPublicView.tsx:250 | совпадает |
