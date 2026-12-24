import type {
  RepairProjectDetailResponse,
  RepairProjectRouteTask,
} from "@/lib/repair-projects/detail-types";

/** Флаги прав на контрактных фикстурах (бэкенд всегда отдаёт boolean). */
export const REPAIR_PROJECT_VIEWER_RIGHTS_ON = {
  canSeeMoney: true,
  canViewQuotes: true,
} as const;
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

const taskBase = (
  task: Omit<
    RepairProjectRouteTask,
    "sum" | "note" | "stepId" | "nestedSubStageId"
  > &
    Partial<Pick<RepairProjectRouteTask, "sum" | "note" | "stepId" | "nestedSubStageId" | "isCustom">>,
): RepairProjectRouteTask => ({
  sum: null,
  note: null,
  stepId: null,
  nestedSubStageId: null,
  ...task,
});

/** Contract sample: project with active stage (section 7). */
export const DETAIL_FIXTURE_ACTIVE: RepairProjectDetailResponse = {
  viewer: {
    userId: "srvfixed",
    memberId: "cmxdibkpf0003215rx8uyizh3",
    role: "lead",
    isLead: true,
    canSeeMoney: true,
    canViewQuotes: true,
  },
  r: {
    id: "cmxdibkpf0001215rfxcu1sfv",
    name: "Квартира 60 м² · Краснодар",
    type: "flat",
    area: 60,
    address: null,
    city: "krasnodar",
    scope: "whole",
    roomScope: "whole",
    roomType: null,
    state: "draft",
    role: "Веду весь проект",
    obj: {
      area: 60,
      city: "krasnodar",
      rooms: 2,
      scope: "full",
      stage: "pre-finish",
      options: [],
      segment: "comfort",
      objectType: "apartment-new",
    },
    estimate: { total: 1_147_500, min: 860_625, max: 1_434_375, dmin: 38, dmax: 69 },
    plan: { own: {}, items: {}, conds: {}, condsOwn: [], exclOff: [], exclOwn: [] },
    estimateTotal: 1_118_457,
    start: "2027-02-01",
    finish: "2027-06-01",
    customer: {
      kind: "person",
      title: "Иван Петров",
      members: [{ main: true, name: "Иван Петров", access: "Приглашение по ссылке" }],
    },
    stages: [
      {
        id: "cmxdibkpk0005215rg89hfuxo",
        stageL1Id: "L1-0",
        name: "Диагностика",
        status: "active",
        workIds: ["survey", "inspect"],
        sortOrder: 0,
        startDate: "2026-12-01",
        finishDate: "2026-12-10",
        progress: 39,
        tasks: [
          taskBase({
            id: "t1",
            title: "Проверить входную дверь",
            done: true,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: "survey",
          }),
          taskBase({
            id: "t2",
            title: "Осмотреть вводы электрики, водоснабжения и канализации",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: "2026-12-09",
            workId: "survey",
          }),
          taskBase({
            id: "t3",
            title: "Проверить вентиляцию в санузлах и кухне",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: "survey",
          }),
        ],
      },
      {
        id: "cmxdibkq30017215rm6svy1bx",
        stageL1Id: "L1-1",
        name: "Планирование",
        status: "todo",
        workIds: ["design", "plan", "estimate"],
        sortOrder: 1,
        startDate: null,
        finishDate: null,
        progress: 0,
        tasks: [
          taskBase({
            id: "t4",
            title: "Выполнить обмерный план с фактическими размерами",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: "design",
          }),
        ],
      },
    ],
    members: [
      {
        id: "cmxdibkpf0003215rx8uyizh3",
        userId: "srvfixed",
        role: "lead",
        status: "active",
        displayName: "Игорь Волков",
      },
    ],
    progress: 4,
    actions: [
      {
        text: "Ваша задача (срок: 2026-12-09): Осмотреть вводы электрики, водоснабжения и канализации",
        cta: "Открыть этап",
        act: "stage:L1-0:tasks",
        tag: "Срок: 2026-12-09",
      },
    ],
  },
};

export const DETAIL_FIXTURE_FRESH: RepairProjectDetailResponse = {
  viewer: DETAIL_FIXTURE_ACTIVE.viewer,
  r: {
    ...DETAIL_FIXTURE_ACTIVE.r,
    id: "fresh-project",
    address: null,
    start: null,
    finish: null,
    customer: null,
    progress: 0,
    state: "draft",
    stages: DETAIL_FIXTURE_ACTIVE.r.stages.map((st) => ({
      ...st,
      status: "todo" as const,
      startDate: null,
      finishDate: null,
      progress: 0,
      tasks: st.tasks.map((t) => ({ ...t, done: false })),
    })),
    actions: [
      {
        text: "В проекте пока нет заказчика",
        cta: "Добавить заказчика",
        act: "view:cust",
      },
    ],
  },
};

/** Navigator L1-0 with L2 steps for stage-tasks grouping tests (M1.4). */
export const NAVIGATOR_FIXTURE_STAGE_TASKS: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-0",
      title: "Диагностика",
      icon: "search",
      works: [
        { id: "survey", name: "Обследование", calc: [] },
        { id: "inspect", name: "Инспекция", calc: [] },
      ],
      steps: [
        {
          id: "L2-survey",
          title: "Обследование объекта",
          description: "Чек-лист осмотра",
          duration: "2",
        },
        {
          id: "L2-report",
          title: "Отчёт заказчику",
          duration: "1",
        },
      ],
    },
  ],
};

/** Stage with subs, step binding and plan sums (M1.4). */
export const DETAIL_FIXTURE_STAGE_TASKS: RepairProjectDetailResponse = {
  viewer: DETAIL_FIXTURE_ACTIVE.viewer,
  r: {
    ...DETAIL_FIXTURE_ACTIVE.r,
    stages: [
      {
        id: "cmxdibkpk0005215rg89hfuxo",
        stageL1Id: "L1-0",
        name: "Диагностика",
        status: "active",
        workIds: ["survey", "inspect"],
        sortOrder: 0,
        startDate: "2026-12-01",
        finishDate: null,
        progress: 50,
        subs: [
          {
            id: "sub-vents",
            title: "Вентиляция",
            parentStepL2Id: "L2-survey",
            parentSubStageId: null,
            sortOrder: 0,
          },
        ],
        tasks: [
          taskBase({
            id: "st-t1",
            title: "Проверить дверь",
            done: true,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: "survey",
            stepId: "L2-survey",
            sum: 5_000,
          }),
          taskBase({
            id: "st-t2",
            title: "Осмотреть вводы",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: "2026-12-09",
            workId: "survey",
            stepId: "L2-survey",
            sum: 12_000,
            note: "С фотоотчётом",
          }),
          taskBase({
            id: "st-t3",
            title: "Проверить вентиляцию",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: "survey",
            stepId: "L2-survey",
            nestedSubStageId: "sub-vents",
            sum: 3_000,
          }),
          taskBase({
            id: "st-t4",
            title: "Сформировать отчёт",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: "inspect",
            stepId: "L2-report",
            sum: 8_000,
          }),
          taskBase({
            id: "st-skip",
            title: "Пропущенный шаг целиком",
            done: false,
            skipped: true,
            responsibleMemberId: null,
            dueDate: null,
            workId: null,
            stepId: "L2-report",
            sum: 1_000,
          }),
          taskBase({
            id: "st-own",
            title: "Своя задача без шага",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: null,
            isCustom: true,
            sum: 2_000,
          }),
        ],
      },
    ],
  },
};

/** Navigator L1-7 (инженерия) — L2 steps from reference stagesL1 (appendix Б). */
export const NAVIGATOR_FIXTURE_APP_B: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [
        { id: "electrical", name: "Электромонтаж", calc: [] },
        { id: "plumbing", name: "Сантехника", calc: [] },
      ],
      steps: [
        {
          id: "L2-7-1",
          title: "Электромонтаж (скрытый)",
          description: "Схема разводки, электрощит, штробление",
          duration: "5–10 дней",
        },
        {
          id: "L2-7-2",
          title: "Водоснабжение (ХВС/ГВС)",
          description: "Коллекторная разводка, опрессовка",
          duration: "3–5 дней",
        },
        {
          id: "L2-7-3",
          title: "Канализация",
          duration: "2–4 дня",
        },
      ],
    },
  ],
};

/** Engineering stage L1-7 for grouping / skipped-step tests (appendix Б). */
export const DETAIL_FIXTURE_APP_B: RepairProjectDetailResponse = {
  viewer: DETAIL_FIXTURE_ACTIVE.viewer,
  r: {
    ...DETAIL_FIXTURE_ACTIVE.r,
    stages: [
      {
        id: "stg-eng-7",
        stageL1Id: "L1-7",
        name: "Инженерия",
        status: "active",
        workIds: ["electrical", "plumbing"],
        sortOrder: 6,
        startDate: "2027-03-01",
        finishDate: null,
        progress: 35,
        subs: [
          {
            id: "sub-top-custom",
            title: "Слаботочка",
            parentStepL2Id: null,
            parentSubStageId: null,
            sortOrder: 0,
          },
          {
            id: "sub-nested-custom",
            title: "Домофон",
            parentStepL2Id: null,
            parentSubStageId: "sub-top-custom",
            sortOrder: 0,
          },
          {
            id: "sub-l2-elec",
            title: "Щитовая",
            parentStepL2Id: "L2-7-1",
            parentSubStageId: null,
            sortOrder: 0,
          },
        ],
        tasks: [
          taskBase({
            id: "b-t1",
            title: "Составить схему разводки",
            done: true,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: "electrical",
            stepId: "L2-7-1",
            sum: 15_000,
          }),
          taskBase({
            id: "b-t2",
            title: "Проложить кабели ВВГнг-LS",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: "2027-03-12",
            workId: "electrical",
            stepId: "L2-7-1",
            sum: 45_000,
          }),
          taskBase({
            id: "b-t3",
            title: "Смонтировать щит",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: "electrical",
            stepId: "L2-7-1",
            nestedSubStageId: "sub-l2-elec",
            sum: 22_000,
          }),
          taskBase({
            id: "b-t4",
            title: "Установить шаровые краны",
            done: false,
            skipped: true,
            responsibleMemberId: null,
            dueDate: null,
            workId: "plumbing",
            stepId: "L2-7-2",
            sum: 8_000,
          }),
          taskBase({
            id: "b-t5",
            title: "Проверить соединения давлением",
            done: false,
            skipped: true,
            responsibleMemberId: null,
            dueDate: null,
            workId: "plumbing",
            stepId: "L2-7-2",
            sum: 5_000,
          }),
          taskBase({
            id: "b-t6",
            title: "Прокладка кабеля слаботочки",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: null,
            stepId: "sub-top-custom",
            sum: 12_000,
          }),
          taskBase({
            id: "b-t7",
            title: "Монтаж домофона",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: null,
            stepId: null,
            nestedSubStageId: "sub-nested-custom",
            sum: 6_000,
          }),
          taskBase({
            id: "b-own",
            title: "Своя задача без шага",
            done: false,
            skipped: false,
            responsibleMemberId: "cmxdibkpf0003215rx8uyizh3",
            dueDate: null,
            workId: null,
            sum: 3_000,
          }),
          taskBase({
            id: "b-skip-null",
            title: "Пропущенная своя",
            done: false,
            skipped: true,
            responsibleMemberId: null,
            dueDate: null,
            workId: null,
            sum: 1_000,
          }),
        ],
      },
    ],
  },
};

const LEAD_MEMBER_ID = "cmxdibkpf0003215rx8uyizh3";
const PAVEL_MEMBER_ID = "cmember-pavel-nesterov";
const SEVER_MEMBER_ID = "cmember-sever-brigade";

/** Навигатор для карты проекта (несколько L1). */
export const NAVIGATOR_FIXTURE_ROUTE_MAP: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    { id: "L1-0", title: "Диагностика", icon: "search", works: [] },
    { id: "L1-7", title: "Инженерия", icon: "zap", works: [] },
    { id: "L1-8", title: "Черновая отделка", icon: "paint-roller", works: [] },
  ],
};

/** Проект с этапами me / mix / team для знаков «кто делает». */
export const DETAIL_FIXTURE_OWN_SHARED: RepairProjectDetailResponse = {
  viewer: DETAIL_FIXTURE_ACTIVE.viewer,
  r: {
    ...DETAIL_FIXTURE_ACTIVE.r,
    id: "pr-own-shared",
    state: "active",
    teamRights: { view: true, edit: false },
    stages: [
      {
        id: "st-own-me",
        stageL1Id: "L1-0",
        name: "Диагностика",
        status: "done",
        workIds: ["survey"],
        sortOrder: 0,
        startDate: "2026-11-01",
        finishDate: "2026-11-10",
        progress: 100,
        tasks: [
          taskBase({
            id: "om1",
            title: "Обмеры",
            done: true,
            skipped: false,
            responsibleMemberId: LEAD_MEMBER_ID,
            dueDate: null,
            workId: "survey",
          }),
        ],
      },
      {
        id: "st-own-mix",
        stageL1Id: "L1-7",
        name: "Инженерия",
        status: "active",
        workIds: ["electric"],
        sortOrder: 1,
        startDate: "2026-12-01",
        finishDate: "2026-12-20",
        progress: 40,
        tasks: [
          taskBase({
            id: "om2",
            title: "Розетки",
            done: false,
            skipped: false,
            responsibleMemberId: LEAD_MEMBER_ID,
            dueDate: null,
            workId: "electric",
          }),
          taskBase({
            id: "om3",
            title: "Щит",
            done: false,
            skipped: false,
            responsibleMemberId: PAVEL_MEMBER_ID,
            dueDate: null,
            workId: "electric",
          }),
        ],
      },
      {
        id: "st-own-team",
        stageL1Id: "L1-8",
        name: "Черновая отделка",
        status: "todo",
        workIds: ["plaster"],
        sortOrder: 2,
        startDate: "2027-01-01",
        finishDate: "2027-01-15",
        progress: 0,
        tasks: [
          taskBase({
            id: "om4",
            title: "Штукатурка",
            done: false,
            skipped: false,
            responsibleMemberId: SEVER_MEMBER_ID,
            dueDate: null,
            workId: "plaster",
          }),
          taskBase({
            id: "om5",
            title: "Стяжка",
            done: false,
            skipped: false,
            responsibleMemberId: SEVER_MEMBER_ID,
            dueDate: null,
            workId: "plaster",
          }),
        ],
      },
    ],
    members: [
      {
        id: LEAD_MEMBER_ID,
        userId: "srvfixed",
        role: "lead",
        status: "active",
        displayName: "Игорь Волков",
      },
      {
        id: PAVEL_MEMBER_ID,
        userId: "u-pavel",
        role: "executor",
        status: "active",
        displayName: "Павел Нестеров",
      },
      {
        id: SEVER_MEMBER_ID,
        userId: null,
        role: "executor",
        status: "active",
        displayName: "Андрей Ковалёв",
      },
    ],
  },
};

/** Чужой этап L1-8 у ведущего: режим «только просмотр». */
const FOREIGN_TEAM_STAGE = {
  ...DETAIL_FIXTURE_OWN_SHARED.r.stages.find((s) => s.stageL1Id === "L1-8")!,
  status: "active" as const,
};

export const DETAIL_FIXTURE_FOREIGN_VIEW: RepairProjectDetailResponse = {
  viewer: DETAIL_FIXTURE_OWN_SHARED.viewer,
  r: {
    ...DETAIL_FIXTURE_OWN_SHARED.r,
    id: "pr-foreign-view",
    teamRights: { view: true, edit: false },
    stages: [FOREIGN_TEAM_STAGE],
  },
};

/** Чужой этап: изменения включены. */
export const DETAIL_FIXTURE_FOREIGN_EDIT: RepairProjectDetailResponse = {
  ...DETAIL_FIXTURE_FOREIGN_VIEW,
  r: {
    ...DETAIL_FIXTURE_FOREIGN_VIEW.r,
    id: "pr-foreign-edit",
    teamRights: { view: true, edit: true },
  },
};

/** Чужой этап: просмотр отключён. */
export const DETAIL_FIXTURE_FOREIGN_HIDDEN: RepairProjectDetailResponse = {
  ...DETAIL_FIXTURE_FOREIGN_VIEW,
  r: {
    ...DETAIL_FIXTURE_FOREIGN_VIEW.r,
    id: "pr-foreign-hidden",
    teamRights: { view: false, edit: false },
  },
};

export const NAVIGATOR_FIXTURE_FOREIGN_STAGE: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [{ id: "L1-8", title: "Черновая отделка", icon: "paint-roller", works: [] }],
};

/** Исполнитель в чужом проекте — без группы «Делают другие». */
export const DETAIL_FIXTURE_OWN_EXECUTOR: RepairProjectDetailResponse = {
  viewer: {
    userId: "u-pavel",
    memberId: PAVEL_MEMBER_ID,
    role: "executor",
    isLead: false,
    canSeeMoney: true,
    canViewQuotes: true,
  },
  r: {
    ...DETAIL_FIXTURE_OWN_SHARED.r,
    id: "pr-own-exec",
    stages: [
      {
        id: "st-exec",
        stageL1Id: "L1-7",
        name: "Инженерия",
        status: "active",
        workIds: ["electric"],
        sortOrder: 0,
        startDate: "2026-12-01",
        finishDate: "2026-12-20",
        progress: 20,
        tasks: [
          taskBase({
            id: "ex1",
            title: "Щит",
            done: false,
            skipped: false,
            responsibleMemberId: PAVEL_MEMBER_ID,
            dueDate: null,
            workId: "electric",
          }),
        ],
      },
    ],
  },
};