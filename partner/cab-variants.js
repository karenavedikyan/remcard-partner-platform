/* Кабинеты партнёров по специализациям (16.12.2026).
   Специальностей много, вариантов кабинета мало: кабинет зависит от того, как партнёр работает.
   Каркас главной один на все варианты: «Сегодня» → главный список → быстрые действия → деньги.
   Вариант задаёт только наполнение: список, главную кнопку, путь работы и состав меню.
   Данные живут в памяти страницы: хранилище браузера в прототипе не используется. */

import "../share-link.js?v=1";
import { objBuild, objDealDoc, objApprovables, objCount, objSummaryText } from "../object/object-data.js?v=ob3";
import { DF_PATH, DF_V, DF_SOURCES, dfData, dfObject, dfSync, dfStage, dfSide, dfClientKp, dfBind, dfNext } from "./cab-design.js?v=df1";
import { objCreate, objHtml, objWord } from "../object/object-view.js?v=ob3";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const rub = (n) => `${Math.round(n || 0).toLocaleString("ru-RU")} ₽`;
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const base = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const dayAt = (off) => { const d = base(); d.setDate(d.getDate() + off); return d; };
const WD = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const dm = (d) => d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
const dayLabel = (off) => (off === 0 ? "сегодня" : off === 1 ? "завтра" : off === -1 ? "вчера" : `${WD[dayAt(off).getDay()].toLowerCase()}, ${dm(dayAt(off))}`);
const telHref = (p) => `tel:${String(p).replace(/[^\d+]/g, "")}`;
const mapHref = (a) => `https://yandex.ru/maps/?text=${encodeURIComponent(a)}`;
let ic = (n) => `<i data-lucide="${n}" aria-hidden="true"></i>`;

/* ───────── Варианты кабинета. Код и номер страницы не меняются: по ним ставится задача разработке. ───────── */
/* path — путь работы; todo — что делает партнёр на шаге; wait — чего ждём от заказчика; done — подпись кнопки, которая закрывает шаг.
   visit — шаги, которые видны в ленте недели; go — шаги, где дело и есть выезд; nav — четыре основных раздела меню, остальное уходит в «Ещё». */
export const CAB = {
  c1: { id: "c1", code: "С-1", page: 48, role: "specialist", format: "Объект под ключ", list: "Мои проекты", section: "Проекты", sectionIcon: "route",
    main: ["plus", "Создать проект"], path: ["Расчёт", "КП", "Этапы", "Приёмка"], nav: ["home", "routes", "calc", "wallet"],
    pins: ["cert", "scan", "client"], more: ["partner", "calc"] },
  c2: { id: "c2", code: "С-2", page: 193, role: "specialist", format: "Замер и монтаж изделия", list: "Заказы и выезды", section: "Заказы", sectionIcon: "clipboard-list", week: true, visit: [0, 3], go: [0, 3],
    item: ["заказ", "заказа", "заказов"], main: ["plus", "Новый заказ"], path: ["Замер", "Расчёт", "КП", "Монтаж", "Оплата"],
    todo: ["Замер", "Сделать расчёт", "Отправить КП клиенту", "Монтаж", "Получить оплату"], wait: { 2: "Клиент смотрит КП" },
    done: ["Замер сделан", "Расчёт готов", "КП принято", "Монтаж выполнен", "Оплата получена"],
    nav: ["home", "routes", "calc", "wallet"], pins: ["calc", "cert", "client"], more: ["scan", "partner"], muted: "Заказы по шагам: замер, расчёт, КП, монтаж и оплата." },
  c3: { id: "c3", code: "С-3", page: 218, role: "specialist", format: "Работы на объекте", list: "Заказы и объекты", section: "Заказы", sectionIcon: "clipboard-list",
    item: ["заказ", "заказа", "заказов"], main: ["calculator", "Расчёт"], mainNav: "calc", path: ["Расчёт", "КП", "Материалы", "Работа", "Оплата"],
    todo: ["Сделать расчёт", "Отправить КП заказчику", "Отправить заявку на материалы", "Работа на объекте", "Получить оплату"], wait: { 1: "Заказчик смотрит КП", 2: "Магазин готовит ответ по материалам" },
    done: ["Расчёт готов", "КП принято", "Материалы куплены", "Работа сдана", "Оплата получена"],
    nav: ["home", "routes", "calc", "wallet"], pins: ["new", "mat", "cert"], more: ["scan", "client", "partner"], muted: "Заказы и объекты: расчёт, КП, материалы, работа и оплата." },
  c4: { id: "c4", code: "С-4", page: 219, role: "specialist", format: "Проект и документы", list: "Заказы", section: "Заказы", sectionIcon: "file-text", objPage: true,
    item: ["заказ", "заказа", "заказов"], main: ["plus", "Новый заказ"], path: ["Задание", "Договор", "Проект", "Сдача"],
    todo: ["Отправить задание заказчику", "Отправить договор заказчику", "Приложить материалы и отправить заказчику", "Сдать работу и получить оплату"],
    wait: { 0: "Заказчик смотрит задание", 1: "Заказчик подписывает договор", 2: "Заказчик смотрит материалы", 3: "Заказчик подписывает акт" },
    done: ["Задание согласовано", "Договор подписан", "Проект согласован", "Работа сдана, оплата получена"],
    nav: ["home", "routes", "clients", "wallet"], pins: ["client", "cert", "partner"], more: ["scan", "calc"], muted: "Заказ — объект заказчика: помещения, материалы и согласование по одной ссылке.", clientsMuted: "Клиенты и их заказы: кто ждёт вашего ответа и что у заказчика." },
  c5: { id: "c5", code: "С-5", page: 220, role: "specialist", format: "Выезды и разовые услуги", list: "Выезды", section: "Выезды", sectionIcon: "map-pin", week: true, visit: [0, 1], go: [1],
    item: ["выезд", "выезда", "выездов"], main: ["plus", "Новый выезд"], path: ["Заявка", "Выезд", "Отчёт", "Оплата"],
    todo: ["Подтвердить заявку", "Выезд", "Отправить отчёт", "Получить оплату"], wait: { 3: "Клиент оплачивает" },
    done: ["Заявка подтверждена", "Выезд выполнен", "Отчёт отправлен", "Оплата получена"],
    nav: ["home", "routes", "clients", "wallet"], pins: ["client", "cert", "scan"], more: ["partner", "calc"], muted: "Заявки и выезды: выезд, отчёт или акт, оплата." },
  /* Магазин и компания: кабинет на заказах, исполнителях и расценках раздела «Установка» (partner/orders.js). Нарисованы для дверей. */
  m3: { id: "m3", code: "М-3", page: 227, role: "store", format: "Под размер и под заказ", list: "Заказы по стадиям", section: "Заказы", sectionKey: "install", sectionIcon: "clipboard-list", week: true,
    main: ["plus", "Новый заказ"], path: ["Замер", "КП", "Заказ поставщику", "Доставка", "Установка"], nav: ["home", "install", "calc", "wallet"], navMore: "lead",
    pins: ["calc", "scan", "client"], more: ["cert", "partner"], drawnFor: "Двери" },
  k2: { id: "k2", code: "К-2", page: 222, role: "company", format: "Монтаж и сервис", list: "Заказы, исполнители, загрузка", section: "Заказы", sectionKey: "install", sectionIcon: "clipboard-list", week: true,
    main: ["plus", "Новый заказ"], path: ["Заказ", "Исполнитель", "Монтаж", "Оплата исполнителю"], nav: ["home", "install", "calc", "wallet"], navMore: "lead",
    pins: ["calc", "client", "partner"], more: ["cert", "scan"], drawnFor: "Двери" },
  k3: { id: "k3", code: "К-3", page: 223, role: "company", format: "Производство на заказ", list: "Заказы по стадиям изготовления", section: "Заказы", sectionKey: "install", sectionIcon: "clipboard-list", week: true,
    main: ["plus", "Новый заказ"], path: ["Замер", "КП", "Производство", "Доставка", "Монтаж"], nav: ["home", "install", "calc", "wallet"], navMore: "lead",
    pins: ["calc", "scan", "client"], more: ["cert", "partner"], drawnFor: "Двери" },
  /* С-4 и К-4: заказ — это объект заказчика (objPage). Исполнитель создаёт помещения, прикладывает материалы и отправляет на согласование;
     шаг пути закрывается, когда заказчик всё согласовал. К-4: тот же путь и те же шаги, что у С-4 (одна модель заказа), плюс ответственный сотрудник у каждого заказа и загрузка сотрудников на главной. */
  k4: { id: "k4", code: "К-4", page: 224, role: "company", format: "Проектное бюро, студия", list: "Заказы и загрузка сотрудников", section: "Заказы", sectionIcon: "file-text", team: true, objPage: true,
    item: ["заказ", "заказа", "заказов"], main: ["plus", "Новый заказ"], path: ["Задание", "Договор", "Проект", "Сдача"],
    todo: ["Отправить задание заказчику", "Отправить договор заказчику", "Приложить материалы и отправить заказчику", "Сдать работу и получить оплату"],
    wait: { 0: "Заказчик смотрит задание", 1: "Заказчик подписывает договор", 2: "Заказчик смотрит материалы", 3: "Заказчик подписывает акт" },
    done: ["Задание согласовано", "Договор подписан", "Проект согласован", "Работа сдана, оплата получена"],
    nav: ["home", "routes", "clients", "wallet"], navMore: ["team", "calc", "recommendations", "scanner", "partners", "procurement", "care", "profile"],
    pins: ["client", "cert", "partner"], more: ["scan", "calc"], muted: "Заказ — объект заказчика: помещения, материалы и согласование по одной ссылке. У каждого заказа — ответственный.", clientsMuted: "Клиенты студии и их заказы: кто ждёт ответа и что у заказчика." },
};
const NAV_MORE = ["calc", "partners", "clients", "recommendations", "procurement", "care", "profile"];
const NAV_MORE_LEAD = ["clients", "goods", "scanner", "recommendations", "partners", "team", "routes", "procurement", "care", "profile"];

/* ───────── Специальности справочника (roles-data.js) по вариантам. j — типовые заказы и цена; house — работы на участке и в доме. ───────── */
const J = (v, j, x = {}) => ({ v, j, ...x });
const SPEC = {
  /* Магазин и компания: специализация внутри варианта. Пока одна — двери. */
  /* К-4: специализации студии и бюро. team — сотрудники: [имя, должность]; первый — руководитель. */
  k4: J("k4", [["Дизайн-проект квартиры 64 м²", 192000], ["Планировочное решение, 3 варианта", 35000], ["Визуализация гостиной", 28000], ["Авторский надзор, 3 месяца", 90000], ["Комплектация квартиры 64 м²", 85000]],
    { name: "Дизайн-студия", team: [["Алексей Смирнов", "руководитель"], ["Мария Левина", "дизайнер"], ["Ольга Тихонова", "визуализатор"], ["Дарья Юдина", "комплектатор"]] , flow: "design" }),
  k4b: J("k4", [["Проект дома 140 м²", 210000], ["Рабочие чертежи перепланировки", 48000], ["Проект электрики и сантехники", 56000], ["Конструктивный раздел", 75000], ["Смета на дом 140 м²", 32000]],
    { name: "Проектное бюро", house: 1, team: [["Алексей Смирнов", "руководитель"], ["Денис Орехов", "архитектор"], ["Игорь Савин", "конструктор"], ["Нина Комарова", "инженер"]] }),
  k4c: J("k4", [["Согласование перепланировки", 95000], ["Техническое заключение", 28000], ["Проект перепланировки", 42000], ["Узаконивание перепланировки", 120000], ["Технический план", 18000]],
    { name: "Согласования", team: [["Алексей Смирнов", "руководитель"], ["Вера Зотова", "юрист"], ["Нина Комарова", "инженер"], ["Тимур Алиев", "кадастровый инженер"]] }),
  m3: { v: "m3", live: "install", name: "Салон дверей" }, k2: { v: "k2", live: "install", name: "Служба установки дверей" }, k3: { v: "k3", live: "install", name: "Производство дверей" },
  7: { v: "c1", live: "routes" }, 32: { v: "c1", live: "routes" },
  25: { v: "c2", live: "orders", type: "doors" },
  40: J("c2", [["Замер, 4 окна", 0], ["Монтаж 3 окон", 54000], ["Остекление балкона", 86000], ["Откосы и подоконники, 2 окна", 14000]]),
  24: J("c2", [["Замер, 3 комнаты", 0], ["Натяжной потолок, 42 м²", 37800], ["Потолок с подсветкой, 18 м²", 32400], ["Потолок в ванной, 6 м²", 7200]], { calc: ["ceiling"] }),
  26: J("c2", [["Замер кухни", 0], ["Сборка кухни, 3,2 м", 28000], ["Сборка шкафа-купе", 9500], ["Навеска шкафов и техники", 7000]]),
  38: J("c2", [["Замер под шкаф", 0], ["Шкаф в прихожую", 84000], ["Гардеробная, 6 м²", 156000], ["Тумба под раковину", 32000]]),
  37: J("c2", [["Замер проёма", 0], ["Лестница на второй этаж", 280000], ["Ограждение лестницы", 96000], ["Обшивка ступеней", 74000]], { house: 1 }),
  41: J("c2", [["Замер", 0], ["Подоконники из массива, 3 шт.", 36000], ["Стеллаж в гостиную", 58000], ["Реечная перегородка", 42000]]),
  42: J("c2", [["Замер, 5 окон", 0], ["Рулонные шторы, 4 окна", 26000], ["Карнизы и шторы в гостиную", 48000], ["Жалюзи на балкон", 12500]]),
  43: J("c2", [["Замер душевой", 0], ["Душевое ограждение", 68000], ["Стеклянная перегородка", 92000], ["Зеркало в прихожую", 18000]]),
  44: J("c2", [["Замер участка", 0], ["Откатные ворота с автоматикой", 185000], ["Забор из профлиста, 40 м", 136000], ["Калитка с замком", 38000]], { house: 1 }),
  65: J("c2", [["Замер столешницы", 0], ["Столешница из кварца", 124000], ["Подоконники из камня, 3 шт.", 54000], ["Ступени из гранита", 98000]]),
  36: J("c3", [["Камин в гостиную", 240000], ["Печь для бани", 165000], ["Барбекю на участке", 132000], ["Ремонт дымохода", 28000]], { g: "Стройка", house: 1 }),
  54: J("c2", [["Замер", 0], ["Навес для автомобиля", 148000], ["Козырёк над входом", 36000], ["Ограждение балкона", 44000]], { house: 1 }),
  /* С-3 · отделка */
  19: J("c3", [["Штукатурка стен, 120 м²", 96000], ["Штукатурка откосов, 8 окон", 24000], ["Шпаклёвка под покраску, 85 м²", 51000], ["Выравнивание стен в ванной", 18000]], { g: "Отделка", calc: ["plaster"] }),
  20: J("c3", [["Плитка в ванной, 14 м²", 39200], ["Керамогранит в коридоре, 32 м²", 67200], ["Фартук на кухне, 4 м²", 12000], ["Плитка в санузле, 9 м²", 25200]], { g: "Отделка", calc: ["tile"] }),
  21: J("c3", [["Покраска стен, 140 м²", 63000], ["Покраска потолков, 64 м²", 28800], ["Шпаклёвка и покраска, 90 м²", 72000], ["Покраска фасада дома", 110000]], { g: "Отделка", calc: ["paint"] }),
  22: J("c3", [["Поклейка обоев, 48 м²", 28800], ["Обои в двух комнатах, 76 м²", 41800], ["Фотообои в гостиной", 9500], ["Снятие старых обоев, 60 м²", 7200]], { g: "Отделка", calc: ["wallpaper"] }),
  23: J("c3", [["Ламинат, 54 м²", 32400], ["Стяжка пола, 64 м²", 51200], ["Паркетная доска, 38 м²", 45600], ["Плинтус, 70 м", 14000]], { g: "Отделка", calc: ["laminate", "screed", "baseboard"] }),
  46: J("c3", [["Декоративная штукатурка, 36 м²", 79200], ["Микроцемент в ванной, 18 м²", 63000], ["Венецианская штукатурка, 22 м²", 77000], ["Лепной декор в гостиной", 34000]], { g: "Отделка" }),
  59: J("c3", [["Реставрация паркета, 40 м²", 88000], ["Реставрация дверей, 5 шт.", 45000], ["Восстановление лепнины", 60000], ["Реставрация ванны", 9000]], { g: "Отделка" }),
  12: J("c3", [["Перегородки из ГКЛ, 28 м²", 42000], ["Потолок из ГКЛ, 36 м²", 57600], ["Короба и ниши", 18000], ["Обшивка стен, 60 м²", 48000]], { g: "Отделка" }),
  /* С-3 · стройка */
  11: J("c3", [["Кладка стен из блока, 85 м²", 127500], ["Перегородки из кирпича, 30 м²", 54000], ["Облицовка фасада кирпичом", 210000], ["Кладка забора, 24 м", 96000]], { g: "Стройка", house: 1 }),
  64: J("c3", [["Терраса из доски, 24 м²", 84000], ["Каркас перегородок, 40 м²", 48000], ["Обрешётка кровли", 65000], ["Обшивка вагонкой, 50 м²", 45000]], { g: "Стройка", house: 1 }),
  13: J("c3", [["Фундаментная плита, 96 м²", 288000], ["Стяжка в гараже, 40 м²", 36000], ["Отмостка вокруг дома, 48 м", 72000], ["Бетонная лестница", 85000]], { g: "Стройка", house: 1 }),
  28: J("c3", [["Кровля из металлочерепицы, 180 м²", 252000], ["Ремонт мягкой кровли, 40 м²", 36000], ["Водосток, 46 м", 32200], ["Утепление кровли, 120 м²", 84000]], { g: "Стройка", house: 1 }),
  29: J("c3", [["Мокрый фасад, 160 м²", 304000], ["Сайдинг, 120 м²", 132000], ["Покраска фасада, 140 м²", 77000], ["Отделка цоколя, 28 м²", 50400]], { g: "Стройка", house: 1 }),
  45: J("c3", [["Утепление стен, 110 м²", 99000], ["Шумоизоляция квартиры, 64 м²", 115200], ["Утепление мансарды, 70 м²", 70000], ["Гидроизоляция подвала", 54000]], { g: "Стройка", house: 1 }),
  /* С-3 · инженерия */
  15: J("c3", [["Электрика в квартире, 86 точек", 129000], ["Сборка щита, 24 модуля", 28000], ["Замена проводки, 2 комнаты", 46000], ["Подключение техники на кухне", 12000]], { g: "Инженерия", calc: ["electrical"] }),
  14: J("c3", [["Сантехника в ванной, 6 точек", 27000], ["Разводка труб, 12 точек", 43200], ["Установка инсталляции и унитаза", 12500], ["Замена стояков", 32000]], { g: "Инженерия" }),
  39: J("c3", [["Отопление дома, 12 радиаторов", 168000], ["Тёплый пол, 48 м²", 62400], ["Замена радиаторов, 5 шт.", 30000], ["Обвязка котла", 45000]], { g: "Инженерия", house: 1, calc: ["warmfloor"] }),
  17: J("c3", [["Монтаж 3 кондиционеров", 42000], ["Вентиляция в квартире", 96000], ["Трасса под кондиционер, 2 шт.", 18000], ["Обслуживание кондиционеров, 4 шт.", 12000]], { g: "Инженерия" }),
  16: J("c3", [["Слаботочка в квартире, 40 точек", 52000], ["Интернет и ТВ, 12 розеток", 18000], ["Домофон и доступ", 26000], ["Акустика в гостиной", 34000]], { g: "Инженерия" }),
  18: J("c3", [["Подключение газового котла", 38000], ["Газ в дом, ввод и разводка", 120000], ["Замена газовой колонки", 14000], ["Подключение плиты", 4500]], { g: "Инженерия", house: 1 }),
  47: J("c3", [["Умный дом, 3 комнаты", 145000], ["Сценарии света в гостиной", 48000], ["Трековое освещение, 18 м", 27000], ["Управление шторами и климатом", 62000]], { g: "Инженерия" }),
  57: J("c3", [["Видеонаблюдение, 6 камер", 54000], ["Охранная сигнализация", 32000], ["Интернет на участке", 18000], ["Домофон с видеопанелью", 22000]], { g: "Инженерия", house: 1 }),
  53: J("c3", [["Септик для дома", 165000], ["Водоснабжение от скважины", 98000], ["Дренаж участка, 60 м", 132000], ["Фильтры и водоподготовка", 56000]], { g: "Инженерия", house: 1 }),
  /* С-3 · участок */
  49: J("c3", [["Чаша бассейна 8×4 м", 780000], ["Сауна в доме, 6 м²", 320000], ["Оборудование бассейна", 240000], ["Хаммам, 5 м²", 410000]], { g: "Участок", house: 1 }),
  50: J("c3", [["Ландшафт участка, 6 соток", 360000], ["Газон, 250 м²", 100000], ["Дорожки и освещение", 145000], ["Подпорная стенка, 18 м", 126000]], { g: "Участок", house: 1 }),
  62: J("c3", [["Мощение двора, 80 м²", 176000], ["Парковка на 2 машины", 98000], ["Отмостка и водоотвод", 64000], ["Площадка под беседку", 42000]], { g: "Участок", house: 1 }),
  55: J("c3", [["Посадка деревьев, 12 шт.", 48000], ["Живая изгородь, 30 м", 66000], ["Уход за садом, сезон", 90000], ["Цветники у дома", 28000]], { g: "Участок", house: 1 }),
  56: J("c3", [["Автополив газона, 4 сотки", 96000], ["Капельный полив теплицы", 18000], ["Полив сада, 6 зон", 124000], ["Обслуживание системы полива", 12000]], { g: "Участок", house: 1 }),
  /* С-4 */
  1: J("c4", [["Дизайн-проект квартиры 64 м²", 192000], ["Планировочное решение, 3 варианта", 35000], ["Визуализация гостиной", 28000], ["Авторский надзор, 3 месяца", 90000]], { flow: "design" }),
  2: J("c4", [["Проект дома 140 м²", 210000], ["Рабочие чертежи перепланировки", 48000], ["Проект электрики и сантехники", 56000], ["Конструктивный раздел", 75000]]),
  3: J("c4", [["Смета на ремонт квартиры 64 м²", 18000], ["Смета на дом 140 м²", 32000], ["Проверка сметы подрядчика", 9000], ["Ведомость материалов", 12000]], { calc: ["all"], pins: ["calc", "client", "cert"] }),
  58: J("c4", [["Комплектация квартиры 64 м²", 85000], ["Подбор отделочных материалов", 28000], ["Подбор мебели и света", 45000], ["Декор гостиной", 32000]]),
  4: J("c4", [["Согласование перепланировки", 95000], ["Техническое заключение", 28000], ["Проект перепланировки", 42000], ["Узаконивание перепланировки", 120000]]),
  5: J("c4", [["Договор подряда на ремонт", 12000], ["Претензия подрядчику", 8000], ["Проверка договора с застройщиком", 9000], ["Сопровождение приёмки квартиры", 15000]]),
  60: J("c4", [["Разрешение на строительство", 38000], ["Уведомление о начале стройки", 12000], ["Ввод дома в эксплуатацию", 45000], ["Технический план", 18000]], { house: 1 }),
  61: J("c4", [["Технический план дома", 18000], ["Межевание участка, 6 соток", 14000], ["Вынос границ в натуру", 9000], ["Акт обследования", 7000]], { house: 1 }),
  6: J("c4", [["Топосъёмка участка, 8 соток", 16000], ["Вынос осей дома", 12000], ["Исполнительная съёмка", 14000], ["Съёмка фасадов", 18000]], { house: 1 }),
  63: J("c4", [["Геология участка, 3 скважины", 36000], ["Заключение по грунтам", 14000], ["Геология под дом 140 м²", 42000], ["Обследование фундамента", 25000]], { house: 1 }),
  /* С-5 · контроль: результат — отчёт */
  8: J("c5", [["Приёмка этапа: электрика", 6000], ["Проверка стяжки и штукатурки", 5000], ["Контроль скрытых работ", 6000], ["Еженедельный выезд на объект", 4500]], { g: "Контроль" }),
  51: J("c5", [["Приёмка квартиры 64 м²", 7000], ["Приёмка квартиры 42 м²", 5500], ["Повторная приёмка", 3500], ["Приёмка дома 140 м²", 14000]], { g: "Контроль" }),
  52: J("c5", [["Обмер квартиры 64 м²", 6000], ["Тепловизионное обследование", 8000], ["Обследование перед ремонтом", 5000], ["Обмер дома 140 м²", 12000]], { g: "Контроль" }),
  9: J("c3", [["Пусконаладка котла", 9000], ["Наладка вентиляции", 12000], ["Настройка умного дома", 8000], ["Балансировка отопления", 10000]], { g: "Инженерия" }),
  /* С-5 · разовые услуги: результат — акт */
  27: J("c5", [["Уборка после ремонта, 64 м²", 12800], ["Мойка окон, 8 шт.", 4800], ["Уборка дома 140 м²", 25000], ["Химчистка мебели", 6000]], { g: "Разовые услуги", act: 1 }),
  48: J("c5", [["Вывоз мусора, контейнер 8 м³", 9000], ["Вывоз мусора, газель", 4500], ["Вывоз с погрузкой, 2 рейса", 12000], ["Контейнер на объект, неделя", 14000]], { g: "Разовые услуги", act: 1 }),
  66: J("c5", [["Подъём материалов, 2 т", 8000], ["Переезд, 2 грузчика", 6000], ["Разгрузка машины с плиткой", 4500], ["Подъём дверей и мебели", 5000]], { g: "Разовые услуги", act: 1 }),
  10: J("c5", [["Демонтаж перегородок, 18 м²", 16200], ["Демонтаж плитки, 30 м²", 12000], ["Демонтаж пола, 54 м²", 21600], ["Разнорабочие на день, 2 человека", 8000]], { g: "Разовые услуги", act: 1 }),
  31: J("c5", [["Котлован под дом", 48000], ["Траншея под коммуникации, 60 м", 30000], ["Планировка участка", 24000], ["Копка под септик", 15000]], { g: "Разовые услуги", act: 1, house: 1 }),
  30: J("c5", [["Скважина на воду, 40 м", 120000], ["Скважина 25 м", 75000], ["Обустройство скважины", 65000], ["Чистка скважины", 18000]], { g: "Разовые услуги", act: 1, house: 1 }),
};
/* Порядок в переключателе: как в файле структуры. */
const ORDER = {
  c1: [7, 32],
  c2: [25, 40, 24, 26, 38, 37, 41, 42, 43, 44, 65, 54],
  c3: [19, 20, 21, 22, 23, 46, 59, 12, 11, 36, 64, 13, 28, 29, 45, 15, 14, 39, 17, 9, 16, 18, 47, 57, 53, 49, 50, 62, 55, 56],
  c4: [1, 2, 3, 58, 4, 5, 60, 61, 6, 63],
  c5: [8, 51, 52, 27, 48, 66, 10, 31, 30],
  m3: ["m3"], k2: ["k2"], k3: ["k3"], k4: ["k4", "k4b", "k4c"],
};
const FIRST = { c1: 7, c2: 25, c3: 20, c4: 1, c5: 8, m3: "m3", k2: "k2", k3: "k3", k4: "k4" };
const specName = (id) => SPEC[id]?.name || globalThis.RCRoles?.roles?.[id]?.[0] || `Специальность ${id}`;
/* Номер специальности справочника — число; специализация магазина и компании — код варианта. */
const specId = (id) => (/^\d+$/.test(String(id)) ? Number(id) : String(id));

/* ───────── Демонстрационные данные ───────── */
const PEOPLE = [["Ирина Соколова", "+7 918 111 22 33"], ["Олег Петров", "+7 918 222 33 44"], ["Марина Ким", "+7 918 333 44 55"], ["Сергей Орлов", "+7 918 444 55 66"], ["Анна Белова", "+7 918 555 66 77"], ["Павел Назаров", "+7 918 666 77 88"], ["Елена Громова", "+7 918 999 00 11"]];
const FLATS = ["ул. Красная, 120, кв. 45", "ул. Северная, 255, кв. 12", "ул. Ставропольская, 80, кв. 3", "ЖК «Аврора», корп. 2, кв. 118", "ул. Тургенева, 14, кв. 9", "ЖК «Парус», кв. 204", "ул. Московская, 59, кв. 31"];
const HOUSES = ["пос. Северный, ул. Садовая, 7", "ст. Елизаветинская, ул. Степная, 21", "пос. Знаменский, ул. Лесная, 3", "КП «Зелёная роща», участок 48", "пос. Российский, ул. Ратной Славы, 30", "пос. Южный, ул. Мира, 12", "хут. Ленина, ул. Садовая, 15"];
/* Шаблон списка: [номер типового заказа, шаг пути, день, время, ждём ли заказчика, доля оплаты от цены, сотрудник (только К-4)]. */
const TPL = {
  c2: [[0, 0, 0, "10:00"], [1, 3, 0, "15:30", 0, 0.3], [2, 1, null, ""], [3, 2, null, "", 1], [1, 3, 1, "09:00", 0, 0.3], [2, 4, -1, "", 0, 0.5], [0, 0, 3, "11:00"]],
  c3: [[0, 3, 0, "", 0, 0.4], [1, 2, null, ""], [2, 0, null, ""], [3, 1, null, "", 1], [1, 4, -2, "", 0, 0.5], [2, 1, null, "", 1]],
  c4: [[0, 2, 3, "", 0, 0.5], [1, 2, null, "", 1, 0.5], [2, 0, null, ""], [3, 1, null, "", 1], [1, 3, 0, "", 0, 0.5], [2, 2, null, "", 1, 0.5]],
  k4: [[0, 2, 3, "", 0, 0.5, 1], [1, 2, null, "", 1, 0.5, 1], [2, 2, 1, "", 0, 0.5, 2], [3, 1, null, "", 1, 0, 0], [4, 0, null, "", 0, 0, 3], [1, 3, 0, "", 0, 0.5, 2], [2, 2, null, "", 1, 0.5, 2], [4, 2, 5, "", 0, 0.5, 3], [0, 0, null, "", 0, 0, 0]],
  c5: [[0, 1, 0, "10:00"], [1, 1, 0, "15:30"], [2, 0, 1, "09:00"], [3, 2, -1, ""], [1, 3, -2, "", 1, 0.5], [0, 1, 2, "11:00"], [2, 1, 4, "14:00"]],
};
/* Дизайнер и студия: по проекту на каждый этап пути. [название, этап, ждём клиента, срок, сотрудник]. */
const DF_TPL = [["Дизайн-проект квартиры 64 м²", 5, 0, 3, 1], ["Дизайн-проект студии 38 м²", 0, 0, null, 0], ["Дизайн-проект квартиры 82 м²", 1, 0, 2, 1], ["Интерьер дома 140 м²", 2, 1, null, 0],
  ["Дизайн-проект квартиры 56 м²", 3, 1, null, 2], ["Дизайн-проект квартиры 71 м²", 4, 0, 1, 2], ["Дизайн-проект двушки 58 м²", 6, 0, 5, 3], ["Дизайн-проект квартиры 90 м²", 7, 1, null, 3]];
function seed(id) {
  const sp = SPEC[id], addrs = sp.house ? HOUSES : FLATS;
  if (sp.flow) return DF_TPL.map(([title, stage, wait, day, emp], n) => {
    const [client, phone] = PEOPLE[n % PEOPLE.length];
    return { id: `i${n + 1}`, no: 31 + n, title, sum: 0, paid: 0, client: n === 7 ? "Вера Орлова" : client, phone, addr: `Краснодар, ${addrs[n % addrs.length]}`, stage, day, time: "", wait: !!wait, closed: false, ...(sp.team ? { emp } : {}) };
  });
  return TPL[sp.v].map(([j, stage, day, time, wait, paid, emp], n) => {
    const [title, sum] = sp.j[j % sp.j.length], [client, phone] = PEOPLE[n % PEOPLE.length];
    return { id: `i${n + 1}`, no: 31 + n, title, sum, paid: Math.round((sum * (paid || 0)) / 500) * 500, client, phone, addr: `Краснодар, ${addrs[n % addrs.length]}`, stage, day, time: time || "", wait: !!wait, closed: false, ...(sp.team ? { emp: emp || 0 } : {}) };
  });
}

/* ───────── Состояние ───────── */
const store = new Map();
function st(key) {
  if (!store.has(key)) store.set(key, { spec: 0, items: {}, pins: {}, day: 0, stage: "all", emp: "all", all: false, seq: 40, open: "", from: "", client: "", ctab: "mine" });
  return store.get(key);
}
/* Пустой набор данных («Новый партнёр») ведёт свой список: в нём нет демонстрационных заказов. */
const itemsOf = (s, id, empty) => (s.items[(empty ? "e" : "") + id] ||= empty ? [] : seed(id));

/* Специальность, выбранная в панели макета (0 — не выбрана: кабинет строится по типу специалиста). */
export const cabSpecOf = (key) => st(key).spec;
export function cabSetSpec(key, id) { const s = st(key); s.spec = SPEC[id] ? specId(id) : 0; s.day = 0; s.stage = "all"; s.emp = "all"; s.all = false; s.open = ""; s.from = ""; s.client = ""; s.ctab = "mine"; return s.spec; }
/* Ссылка: cab=c3 открывает вариант на первой специальности группы, cab=20 — конкретную специальность. */
export const cabParamId = (value) => (CAB[value] ? FIRST[value] : SPEC[value] ? specId(value) : 0);
export function cabInfo(id) {
  const sp = SPEC[id];
  if (!sp) return null;
  const v = sp.flow ? { ...CAB[sp.v], ...DF_V, flow: sp.flow } : CAB[sp.v];
  return { id: specId(id), v, sp, name: specName(id), live: sp.live || "", type: sp.type || "renovation", calc: sp.calc || [], doc: sp.v === "c5" ? (sp.act ? "акт" : "отчёт") : "" };
}
/* Меню варианта: четыре основных раздела, остальные — «Ещё». */
export const cabNav = (v) => ({ main: v.nav, more: (Array.isArray(v.navMore) ? v.navMore : v.navMore === "lead" ? NAV_MORE_LEAD : NAV_MORE).filter((k) => !v.nav.includes(k)) });

/* Переключатель «Специализация» в панели макета. current — номер специальности или 0. */
export function cabSpecControl(role, current) {
  const groups = Object.values(CAB).filter((v) => v.role === role);
  if (!groups.length) return "";
  const opt = (id) => `<option value="${id}" ${String(current) === String(id) ? "selected" : ""}>${esc(specName(id))}</option>`;
  /* У магазина и компании общий кабинет остаётся в списке: к нему можно вернуться. */
  const none = role === "specialist" ? (current ? "" : '<option value="" selected>По типу специалиста</option>') : `<option value="" ${current ? "" : "selected"}>Общий кабинет</option>`;
  return `<label>Специализация<select data-control="cab-spec" data-testid="cab-spec" aria-label="Специализация в макете">${none}${groups.map((v) => `<optgroup label="${v.code} · ${esc(v.format)}">${ORDER[v.id].map(opt).join("")}</optgroup>`).join("")}</select></label>`;
}

/* ───────── Объект заказа (С-4, К-4) ─────────
   У каждого заказа — объект: помещения, комплектация, файлы и документы. Экран объекта — общий компонент object-view.js,
   тот же, что на странице для заказчика. Что за исполнителем и чего ждём, считается из согласований объекта. */
/* ───────── Дела: что за партнёром и чего ждём ───────── */
let ENV = null, obSeq = 0;
const meName = () => (typeof document === "undefined" ? "" : document.querySelector(".workspace strong")?.textContent.trim() || "");
const DEAL_KEY = /^doc:(tz|deal|act)$/;
function objOf(c, o) {
  if (!o.obj) {
    o.obj = objCreate({ id: `cab${++obSeq}`, data: c.v.flow ? dfObject(o) : objBuild({ title: o.title, addr: o.addr, stage: o.stage, sent: o.wait, closed: o.closed, blank: !!o.blank }), view: "studio", host: "cab", base: "../object/",
      change: (top) => { objSync(c, o); ENV?.refresh(); if (top) window.scrollTo(0, 0); }, notify: (m) => ENV?.notify(c.v.flow ? objWord(m) : m) });
    objSync(c, o);
  }
  return o.obj;
}
function objSync(c, o) {
  if (c.v.flow) return dfSync(o);
  const d = o.obj.d, path = pathOf(c), list = objApprovables(d), n = objCount(list), of = (st, ready) => list.filter((a) => a.status === st && (!ready || a.ready));
  const say = (rows, one, many) => (rows.length === 1 ? `${one}: ${rows[0].name}` : `${many}: ${rows.length}`);
  d.stage = o.closed ? path.length : o.stage;
  o.cnt = n; o.hot = !o.closed && n.note > 0; o.todo = "";
  /* Шаг закрывается, когда заказчик согласовал всё. На шаге «Проект» согласовывать должно быть что: помещение, раздел или документ. */
  o.can = !o.closed && n.total > 0 && n.ok === n.total && (path[o.stage] !== "Проект" || list.some((a) => !DEAL_KEY.test(a.key)));
  if (o.closed) { o.wait = false; return; }
  const note = of("note"), ready = of("work", true), wait = of("wait");
  o.wait = !note.length && !ready.length && !n.work && wait.length > 0;
  if (note.length) o.todo = say(note, "Исправить замечание", "Исправить замечания заказчика");
  else if (ready.length) o.todo = say(ready, "Отправить заказчику", "Отправить заказчику на согласование");
  else if (o.wait) o.todo = say(wait, "Ждём ответ заказчика", "Ждём ответ заказчика");
  else if (o.can) o.todo = o.stage >= path.length - 1 ? "Закрыть заказ и получить оплату" : `Всё согласовано: закрыть шаг «${path[o.stage]}»`;
}
const srcOf = (p) => (/^(blob:|data:|https?:)/.test(p) ? p : `../object/${p}`);


const pathOf = (c) => (c.v.flow ? DF_PATH : c.doc === "акт" ? c.v.path.map((x) => (x === "Отчёт" ? "Акт" : x)) : c.v.path);
const stageName = (c, o) => (o.closed ? (o.df?.lost ? "Отказ" : "Закрыт") : pathOf(c)[o.stage]);
const isVisit = (c, o) => !o.closed && !!c.v.visit?.includes(o.stage) && o.day != null;
const isGo = (c, o) => isVisit(c, o) && !!c.v.go?.includes(o.stage);
const todoText = (c, o) => {
  if (c.v.objPage) objOf(c, o);
  if (o.wait && (o.todo || c.v.wait?.[o.stage])) return o.todo || c.v.wait[o.stage];
  let t = o.todo || c.v.todo[o.stage];
  if (c.doc === "акт") t = t.replace("Отправить отчёт", "Подписать акт");
  if (isGo(c, o) && o.time) t += ` в ${o.time}`;
  if (/оплату$/.test(t) && o.sum) t += ` ${rub(Math.max(0, o.sum - o.paid))}`;
  return t;
};
/* Сотрудники варианта (К-4): у заказа есть ответственный. */
const teamOf = (c) => (c.v.team && c.sp.team) || null;
const empShort = (name) => { const [a, b] = String(name).split(" "); return b ? `${a} ${b[0]}.` : a; };
const empOf = (c, o) => { const t = teamOf(c); return t ? t[o.emp] || t[0] : null; };
const empTag = (c, o) => { const e = empOf(c, o); return e ? ` · ${empShort(e[0])}` : ""; };
const subText = (c, o) => `${o.title} · ${o.client}${empTag(c, o)}${o.day != null && o.day > 0 ? ` · ${isVisit(c, o) ? "выезд" : "срок"}: ${dayLabel(o.day)}` : ""}`;
function todos(c, list) {
  if (c.v.objPage) list.forEach((o) => objOf(c, o));
  const live = list.filter((o) => !o.closed);
  /* Замечания заказчика — первыми. */
  const rank = (o) => (o.hot ? -1e5 : 0) + (isGo(c, o) && o.day === 0 ? 0 : 1) * 1e4 + (o.day === 0 && o.time ? parseInt(o.time, 10) : 99) * 10 - o.stage;
  const mine = live.filter((o) => !o.wait && !(isGo(c, o) && o.day > 0)).sort((a, b) => rank(a) - rank(b));
  return { live, mine, wait: live.filter((o) => o.wait), today: live.filter((o) => isGo(c, o) && o.day === 0) };
}
const stageChip = (c, o) => `<span class="cv-stage${o.closed ? " is-closed" : o.wait ? " is-wait" : ""}">${esc(stageName(c, o))}</span>`;

/* ───────── Общие блоки каркаса ───────── */
/* Главная кнопка варианта: одна, под заголовком главной. */
export function cabMainButton(c, live) {
  const [icon, label] = c.v.main;
  const attr = c.v.id === "c1" ? 'data-rt-action="home-new"' : live === "orders" || live === "install" ? 'data-or-action="new:"' : c.v.mainNav ? `data-action="nav:${c.v.mainNav}"` : 'data-cv-action="new"';
  return `<div class="spec-main" data-testid="spec-main" data-rt-scope><button type="button" class="btn primary" ${attr} data-testid="cv-main">${ic(icon)}<span>${esc(label)}</span></button></div>`;
}
/* Быстрые действия: до трёх закреплённых партнёром и настройка «Закрепить». Один блок на все варианты. */
const ACTIONS = {
  calc: ["calculator", "Расчёт", 'data-action="nav:calc"'],
  cert: ["ticket-plus", "Создать сертификат", 'data-action="action:recommend"'],
  scan: ["scan-line", "Принять сертификат", 'data-action="action:scan"'],
  client: ["user-plus", "Добавить клиента", 'data-action="nav:clients"'],
  partner: ["handshake", "Найти партнёра", 'data-action="nav:partners"'],
  new: ["plus", "Новый заказ", 'data-cv-action="new"'],
  mat: ["package", "Заявка на материалы", 'data-cv-action="list:2"'],
};
const pinKey = (c) => `${c.v.id}:${c.sp.pins ? c.id : ""}`;
const pinsOf = (s, c) => s.pins[pinKey(c)] || c.sp.pins || c.v.pins;
const pinChoices = (c) => [...new Set([...(c.sp.pins || []), ...c.v.pins, ...c.v.more])];
export function cabQuick(key, c) {
  const s = st(key), q = (id) => { const [icon, title, attr] = ACTIONS[id]; return `<button type="button" class="rt-hm-q" ${attr} data-testid="cv-q-${id}"><span class="rt-ico">${ic(icon)}</span><strong>${title}</strong></button>`; };
  return `<div class="rt-hm-quick cv-quick" data-testid="cv-quick" role="group" aria-label="Быстрые действия">${pinsOf(s, c).map(q).join("")}<button type="button" class="rt-hm-q cv-pin" data-cv-action="pin" data-testid="cv-pin"><span class="rt-ico">${ic("pin")}</span><strong>Закрепить</strong></button></div>`;
}
/* Деньги одной строкой: по работе и бонусы RemCard (отдельная программа). */
export function cabMoney(left, certs = 0) {
  return `<div class="rt-hm-foot" data-testid="cv-money"><div class="rt-hm-cell">${ic("wallet")}<span><small>${esc(left.label)}</small><strong>${esc(left.text)}</strong></span><button type="button" class="linkbtn" data-action="nav:wallet">Кошелёк</button></div><div class="rt-hm-cell" data-testid="rt-home-bonus">${ic("ticket")}<span><small>Бонусы RemCard · отдельная программа</small><strong>Сертификатов: ${certs} · начислено 0 ₽</strong></span><button type="button" class="linkbtn" data-action="nav:wallet">Кошелёк</button></div></div>`;
}

/* ───────── Главная варианта ───────── */
const hello = (name) => { const h = new Date().getHours(); return `${h < 5 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер"}, ${esc(String(name || "").split(" ")[0])}`; };
const openOrder = (key, c, empty) => { const s = st(key); return (c.v.objPage && s.open && itemsOf(s, c.id, empty).find((o) => o.id === s.open)) || null; };
export function cabTitle(c, page, name, key, empty) {
  if (page === "routes") return esc(openOrder(key, c, empty)?.title || c.v.section);
  if (page === "clients") return esc((c.v.objPage && st(key).client) || "Клиенты");
  return c.v.week ? `Сегодня, ${dm(base())}` : hello(name);
}
export function cabMuted(key, c, page, empty) {
  if (page === "routes") { const o = openOrder(key, c, empty); return o ? `${c.v.flow ? "Проект" : "Заказ"} № ${o.no} · ${o.client}${empTag(c, o)}` : c.v.muted; }
  if (page === "clients") { const s = st(key), own = itemsOf(s, c.id, empty).filter((o) => o.client === s.client); return s.client ? `${own[0]?.phone || ""} · ${c.v.flow ? "проектов" : "заказов"}: ${own.length}` : c.v.clientsMuted || ""; }
  if (!c.v.week) return `Сегодня ${new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}.`;
  const n = todos(c, itemsOf(st(key), c.id, empty)).today.length;
  return `Выездов сегодня: ${n}`;
}
/* Кнопка «назад» в шапке страницы: из открытого заказа и из карточки клиента. */
export function cabBack(key, c, page, empty) {
  if (!c.v.objPage) return "";
  const s = st(key), o = page === "routes" && openOrder(key, c, empty);
  if (!o && !(page === "clients" && s.client)) return "";
  const label = o ? (s.from === "clients" && s.client ? `К клиенту: ${s.client}` : s.from === "home" ? "На главную" : c.v.flow ? "Ко всем проектам" : "Ко всем заказам") : "Ко всем клиентам";
  return `<button type="button" class="ca-back" data-cv-action="back" data-testid="cv-back">${ic("arrow-left")} ${esc(label)}</button>`;
}
const row = (c, o, waiting) => `<button type="button" class="rt-hm-row${waiting ? " is-wait" : ""}" data-cv-action="open:${o.id}" data-testid="cv-todo"><span class="rt-hm-dot${o.hot ? " cv-hot" : ""}">${ic(waiting ? "hourglass" : o.hot ? "message-circle" : "circle-dot")}</span><span class="rt-hm-row-text"><strong>${esc(todoText(c, o))}</strong><small>${esc(subText(c, o))}</small></span>${ic("chevron-right")}</button>`;
const visitRow = (c, o) => `<button type="button" class="rt-hm-row cv-visit" data-cv-action="open:${o.id}" data-testid="cv-visit"><span class="cv-time">${esc(o.time || "—")}</span><span class="rt-hm-row-text"><strong>${esc(o.title)}</strong><small>${stageChip(c, o)}${esc(o.client)} · ${esc(o.addr.replace(/^Краснодар, /, ""))}</small></span>${ic("chevron-right")}</button>`;
/* Карточка заказа-объекта: обложка, шаг, что сейчас и сколько согласовано. */
function objCard(c, o) {
  const x = objOf(c, o), n = o.cnt, pics = x.d.rooms.filter((r) => r.cover), cover = pics[o.no % (pics.length || 1)]?.cover, p = n.total ? Math.round((n.ok / n.total) * 100) : 0;
  return `<button type="button" class="rt-hm-route cv-item cv-ocard" data-cv-action="open:${o.id}" data-testid="cv-item">
    <span class="cv-ocard-pic">${cover ? `<img src="${esc(srcOf(cover))}" alt="" loading="lazy" width="320" height="240">` : ic(c.v.sectionIcon)}</span>
    <span class="cv-ocard-b"><span class="rt-hm-route-top"><strong>${esc(o.title)}</strong>${stageChip(c, o)}</span>
      <small>${esc(o.client)}${esc(empTag(c, o))}${o.day != null && o.day > 0 ? ` · срок: ${dayLabel(o.day)}` : ""}</small>
      ${o.closed ? "" : `<span class="cv-ocard-do${o.hot ? " is-note" : o.wait ? " is-wait" : ""}">${ic(o.hot ? "message-circle" : o.wait ? "hourglass" : "circle-dot")}<span>${esc(todoText(c, o))}</span></span>`}
      <span class="cv-ocard-ok">${c.v.flow ? `<span class="rt-bar rt-bar--thin" role="img" aria-label="Этап ${Math.min(o.stage + 1, DF_PATH.length)} из ${DF_PATH.length}"><span style="width:${o.closed ? 100 : ((o.stage + 1) / DF_PATH.length) * 100}%"></span></span><small>этап ${Math.min(o.stage + 1, DF_PATH.length)} из ${DF_PATH.length}</small>` : `<span class="rt-bar rt-bar--thin" role="img" aria-label="Согласовано ${n.ok} из ${n.total}"><span style="width:${Math.max(4, p)}%"></span></span><small>согласовано ${n.ok} из ${n.total}</small>`}</span></span></button>`;
}
const card = (c, o) => { if (c.v.objPage) return objCard(c, o); const n = pathOf(c).length, p = o.closed ? 100 : Math.round(((o.stage + (o.wait ? 0.5 : 0)) / n) * 100);
  return `<button type="button" class="rt-hm-route cv-item" data-cv-action="open:${o.id}" data-testid="cv-item"><span class="rt-hm-route-top"><strong>${esc(o.title)}</strong>${stageChip(c, o)}</span><span class="rt-bar rt-bar--thin" role="img" aria-label="Шаг ${Math.min(o.stage + 1, n)} из ${n}"><span style="width:${Math.max(6, p)}%"></span></span><small>${esc(o.client)}${esc(empTag(c, o))}${o.sum ? ` · ${rub(o.sum)}` : ""}${o.day != null && o.day > 0 ? ` · срок: ${dayLabel(o.day)}` : ""}</small></button>`; };
/* Загрузка сотрудников: сколько заказов в работе у каждого и ближайший срок. Строка открывает «Заказы» этого сотрудника. */
function teamLoad(c, list) {
  const live = list.filter((o) => !o.closed);
  return `<div class="rt-hm-list cv-team" data-testid="cv-team">${teamOf(c).map(([name, post], n) => {
    const own = live.filter((o) => (o.emp || 0) === n), days = own.map((o) => o.day).filter((d) => d != null && d >= 0), near = days.length ? Math.min(...days) : null;
    return `<button type="button" class="rt-hm-row cv-emp" data-cv-action="emp-list:${n}" data-testid="cv-emp"><span class="cv-ava" aria-hidden="true">${esc(name.split(" ").map((x) => x[0]).join("").slice(0, 2))}</span><span class="rt-hm-row-text"><strong>${esc(name)}</strong><small>${esc(post)}${near != null ? ` · срок: ${dayLabel(near)}` : ""}</small></span><b class="cv-emp-n">${own.length}</b>${ic("chevron-right")}</button>`;
  }).join("")}</div>`;
}
function weekStrip(c, s, list) {
  const cells = Array.from({ length: 7 }, (_, n) => n).map((off) => {
    const d = dayAt(off), on = list.filter((o) => isVisit(c, o) && o.day === off);
    return `<button type="button" class="or-wd ${off === s.day ? "is-on" : ""} ${off === 0 ? "is-today" : ""}" data-cv-action="day:${off}" aria-pressed="${off === s.day}" aria-label="${dm(d)}, выездов: ${on.length}"><small>${WD[d.getDay()]}</small><strong>${d.getDate()}</strong><span class="or-dots">${on.slice(0, 3).map(() => '<span class="or-dot" style="background:var(--accent)"></span>').join("")}</span></button>`;
  }).join("");
  return `<div class="or-week-days cv-week" data-testid="cv-week">${cells}</div>`;
}
function moneyOf(c, list) {
  const got = list.reduce((a, o) => a + o.paid, 0), left = list.filter((o) => !o.closed).reduce((a, o) => a + Math.max(0, o.sum - o.paid), 0);
  return { label: `Деньги по ${c.v.id === "c5" ? "выездам" : c.v.flow ? "проектам" : "заказам"}`, text: `Получено ${rub(got)} · осталось получить ${rub(left)}` };
}
/* Главная С-4 и К-4: слева главное дело с картинкой и словами заказчика, справа остальные дела; ниже заказы сеткой во всю ширину. */
function focusHome(config, c, s, list, t) {
  const v = c.v, top = t.mine[0], team = teamOf(c);
  let hero = `<div class="rt-hm-hero-main"><p class="rt-hero-eyebrow">Сегодня</p><h2>Срочных дел нет</h2><p class="rt-hm-hero-sub">${ic("check")}<span>Можно принять новый ${v.item[0]}.</span></p></div>`, pic = "";
  if (top) {
    const d = objOf(c, top).d, all = objApprovables(d), notes = all.filter((a) => a.status === "note"), ready = all.filter((a) => a.status === "work" && a.ready);
    const a = notes[0] || (ready.length === 1 ? ready[0] : null), room = a && a.key.startsWith("room:") ? d.rooms.find((r) => `room:${r.id}` === a.key) : null;
    const covers = d.rooms.filter((r) => r.cover);
    pic = room?.cover || covers[top.no % (covers.length || 1)]?.cover || "";
    const note = notes[0];
    hero = `<div class="rt-hm-hero-main"><p class="rt-hero-eyebrow">${note ? `Главное сейчас · замечание ${v.flow ? "клиента" : "заказчика"}` : "Главное сейчас"}</p><h2>${esc(todoText(c, top))}</h2>
      ${note ? `<blockquote class="cv-fc-quote" data-testid="cv-hero-quote">«${esc(note.remark)}»<small>${esc(top.client)}${note.date ? `, ${esc(note.date)}` : ""}</small></blockquote>` : ""}
      <p class="rt-hm-hero-sub">${ic(v.sectionIcon)}<span>${esc(subText(c, top))}</span></p>
      <div class="row cv-hero-acts"><button type="button" class="btn primary" data-cv-action="open:${top.id}${a ? `:${a.key}` : ""}" data-testid="cv-hero-open">${ic("arrow-right")} Открыть</button></div></div>`;
  }
  const money = cabMoney(moneyOf(c, list), config.certs || 0);
  /* Заказов ещё нет: один блок с первым шагом, без пустых списков. */
  if (!t.live.length) return `<div class="rt-home rt-hm cv-home cv-focus" data-testid="cv-home" data-cab-code="${v.code}" data-cab-page="${v.page}">
    <section class="panel rt-hm-hero cv-fc-hero no-pic" data-testid="cv-today"><div class="rt-hm-hero-main"><p class="rt-hero-eyebrow">С чего начать</p><h2>${v.flow ? "Добавьте первое обращение" : "Создайте первый заказ"}</h2><p class="rt-hm-hero-sub">${ic(v.sectionIcon)}<span>${v.flow ? "Замер, КП, договор, помещения и согласования будут в одном проекте." : "Задание, договор, помещения и согласование с заказчиком будут в одном месте."}</span></p>
      <div class="row cv-hero-acts"><button type="button" class="btn primary" data-cv-action="new" data-testid="cv-hero-new">${ic("plus")} ${esc(v.main[1])}</button></div></div></section>
    ${cabQuick(config.key, c)}
    ${cabMoney(moneyOf(c, list), config.certs || 0)}</div>`;
  const rows = t.mine.slice(1), shown = s.all ? rows : rows.slice(0, 3), cards = t.live.slice(0, team ? 4 : 6);
  const orders = `<section class="panel stack" data-testid="cv-list"><div class="row between"><h2>${esc(v.section)}</h2><button type="button" class="linkbtn" data-action="nav:routes" data-testid="cv-all">Все · ${t.live.length}</button></div>
      ${cards.length ? `<div class="cv-fc-grid">${cards.map((o) => card(c, o)).join("")}</div>` : `<p class="muted cv-none">Здесь появятся ваши ${esc(v.section.toLowerCase())}.</p>`}</section>`;
  return `<div class="rt-home rt-hm cv-home cv-focus" data-testid="cv-home" data-cab-code="${v.code}" data-cab-page="${v.page}">
    <div class="cv-fc-top">
      <section class="panel rt-hm-hero cv-fc-hero${pic ? "" : " no-pic"}" data-testid="cv-today">${pic ? `<span class="cv-fc-pic"><img src="${esc(srcOf(pic))}" alt="" width="480" height="360"></span>` : ""}${hero}</section>
      <section class="panel stack rt-today" id="cv-todos" data-testid="cv-todos"><div class="row between"><h2>Следующие дела</h2>${rows.length ? `<span class="cv-fc-n">${rows.length}</span>` : ""}</div>
        <div class="rt-hm-list">${shown.map((o) => row(c, o)).join("") || '<p class="muted">Других дел нет.</p>'}</div>
        ${rows.length > 3 ? `<button type="button" class="rt-tg-more" data-cv-action="all">${s.all ? `${ic("chevron-up")} Свернуть` : `${ic("chevron-down")} Показать ещё ${rows.length - 3}`}</button>` : ""}
        ${t.wait.length ? `<details class="rt-hm-wait" data-testid="cv-wait"${rows.length <= 2 ? " open" : ""}><summary>${ic("hourglass")}<span>Ждём ${v.flow ? "клиента" : "заказчика"} · ${t.wait.length}</span>${ic("chevron-down")}</summary><div class="rt-hm-list">${t.wait.map((o) => row(c, o, true)).join("")}</div></details>` : ""}</section>
    </div>
    ${team ? `<div class="cv-fc-low">${orders}<div class="cv-fc-side"><section class="panel stack" data-testid="cv-team-box"><div class="row between"><h2>Загрузка сотрудников</h2></div>${teamLoad(c, list)}</section>${money}</div></div>` : orders}
    ${cabQuick(config.key, c)}
    ${team ? "" : money}</div>`;
}
export function renderCabHome(config) {
  ic = config.icon || ic;
  const c = config.cab, s = st(config.key), list = itemsOf(s, c.id, config.empty), t = todos(c, list), top = t.mine[0], v = c.v;
  const stat = (n, label, attr) => `<button type="button" class="rt-hm-stat" ${attr}><strong>${n}</strong><span>${label}</span></button>`;
  const notes = t.live.reduce((a, o) => a + (o.cnt?.note || 0), 0);
  const third = v.objPage ? stat(notes, plural(notes, ...(v.flow ? ["замечание клиента", "замечания клиента", "замечаний клиента"] : ["замечание заказчика", "замечания заказчика", "замечаний заказчика"])), 'data-cv-scroll="cv-todos"') : v.week ? stat(t.today.length, plural(t.today.length, "выезд сегодня", "выезда сегодня", "выездов сегодня"), 'data-cv-action="day:0"') : stat(config.empty ? 0 : 2, config.empty ? "новых обращений" : "новых обращения", 'data-action="nav:clients"');
  const visitTop = top && isGo(c, top);
  const hero = top
    ? `<p class="rt-hero-eyebrow">${visitTop ? `Ближайший выезд · ${dayLabel(top.day)}` : "Главное сейчас"}</p><h2>${visitTop ? `${top.time ? `${esc(top.time)} · ` : ""}${esc(top.title)}` : esc(todoText(c, top))}</h2><p class="rt-hm-hero-sub">${ic(visitTop ? "map-pin" : v.sectionIcon)}<span>${visitTop ? `${esc(top.addr.replace(/^Краснодар, /, ""))} · ${esc(top.client)}` : esc(subText(c, top))}</span></p><div class="row cv-hero-acts"><button type="button" class="btn" data-cv-action="open:${top.id}" data-testid="cv-hero-open">${ic("arrow-right")} Открыть</button>${visitTop ? `<a class="btn" href="${telHref(top.phone)}">${ic("phone")} Позвонить</a><a class="btn" href="${mapHref(top.addr)}" target="_blank" rel="noopener">${ic("navigation")} Маршрут</a>` : ""}</div>`
    : `<p class="rt-hero-eyebrow">Сегодня</p><h2>Срочных дел нет</h2><p class="rt-hm-hero-sub">${ic("check")}<span>Можно принять новый ${v.item[0]}.</span></p>`;
  const rows = t.mine.slice(1), shown = s.all ? rows : rows.slice(0, 4);
  const dayItems = list.filter((o) => isVisit(c, o) && o.day === s.day).sort((a, b) => a.time.localeCompare(b.time));
  const main = teamOf(c)
    ? teamLoad(c, list)
    : v.week
    ? `${weekStrip(c, s, list)}<div class="rt-hm-list" data-testid="cv-day">${dayItems.map((o) => visitRow(c, o)).join("") || `<p class="muted cv-none">${s.day === 0 ? "Сегодня" : `${dm(dayAt(s.day))}:`} выездов нет.</p>`}</div>`
    : t.live.length ? `<div class="rt-hm-routes">${t.live.slice(0, 4).map((o) => card(c, o)).join("")}</div>` : `<p class="muted cv-none">Здесь появятся ваши ${v.item[2] === "заказов" ? "заказы" : "выезды"}.</p>`;
  const add = v.mainNav ? `<button type="button" class="rt-hm-new" data-cv-action="new" data-testid="cv-new">${ic("plus")} Новый заказ</button>` : `<button type="button" class="rt-hm-new" data-cv-action="new" data-testid="cv-new">${ic("plus")} ${esc(v.main[1])}</button>`;
  if (v.objPage) return focusHome(config, c, s, list, t);
  return `<div class="rt-home rt-hm cv-home" data-testid="cv-home" data-cab-code="${v.code}" data-cab-page="${v.page}">
    <section class="panel rt-hm-hero" data-testid="cv-today"><div class="rt-hm-hero-main">${hero}</div>
      <div class="rt-hm-stats">${stat(t.mine.length, plural(t.mine.length, "дело за вами", "дела за вами", "дел за вами"), 'data-cv-scroll="cv-todos"')}${stat(t.wait.length, "ждём заказчика", 'data-cv-scroll="cv-todos"')}${third}</div></section>
    <div class="rt-hm-cols">
      <section class="panel stack rt-today" id="cv-todos" data-testid="cv-todos"><div class="row between"><h2>Дела на сегодня</h2></div>
        <div class="rt-hm-list">${shown.map((o) => row(c, o)).join("") || '<p class="muted">Других дел на сегодня нет.</p>'}</div>
        ${rows.length > 4 ? `<button type="button" class="rt-tg-more" data-cv-action="all">${s.all ? `${ic("chevron-up")} Свернуть` : `${ic("chevron-down")} Показать ещё ${rows.length - 4}`}</button>` : ""}
        ${t.wait.length ? `<details class="rt-hm-wait" data-testid="cv-wait"><summary>${ic("hourglass")}<span>Ждём заказчика · ${t.wait.length}</span>${ic("chevron-down")}</summary><div class="rt-hm-list">${t.wait.map((o) => row(c, o, true)).join("")}</div></details>` : ""}</section>
      <section class="panel stack" data-testid="cv-list"><div class="row between"><h2>${esc(teamOf(c) ? "Загрузка сотрудников" : v.list)}</h2><button type="button" class="linkbtn" data-action="nav:routes" data-testid="cv-all">${teamOf(c) ? "Заказы" : "Все"} · ${t.live.length}</button></div>
        ${main}${add}</section>
    </div>
    ${cabQuick(config.key, c)}
    ${cabMoney(moneyOf(c, list), config.certs || 0)}</div>`;
}

/* ───────── Раздел варианта: весь список с отбором по шагам пути ───────── */
export function renderCabList(config) {
  ic = config.icon || ic;
  const c = config.cab, s = st(config.key), list = itemsOf(s, c.id, config.empty), path = pathOf(c);
  if (c.v.objPage) { list.forEach((o) => objOf(c, o)); const o = list.find((x) => x.id === s.open); if (o) return workspace(c, o); s.open = ""; }
  const team = teamOf(c), mineOf = (o) => !team || s.emp === "all" || (o.emp || 0) === Number(s.emp);
  const live = list.filter((o) => !o.closed && mineOf(o)), closed = list.filter((o) => o.closed && mineOf(o)), everyone = list.filter((o) => !o.closed);
  const empChip = (id, label, n) => `<button type="button" class="or-chip-b or-fchip ${String(s.emp) === String(id) ? "is-on" : ""}" aria-pressed="${String(s.emp) === String(id)}" data-cv-action="emp:${id}" data-testid="cv-emp-${id}">${esc(label)}<b>${n}</b></button>`;
  const chip = (id, label, n) => `<button type="button" class="or-chip-b or-fchip ${String(s.stage) === String(id) ? "is-on" : ""}" aria-pressed="${String(s.stage) === String(id)}" data-cv-action="stage:${id}" data-testid="cv-stage-${id}">${esc(label)}<b>${n}</b></button>`;
  const shown = s.stage === "all" ? live : s.stage === "closed" ? closed : live.filter((o) => o.stage === Number(s.stage));
  const sorted = [...shown].sort((a, b) => (a.day ?? 99) - (b.day ?? 99) || a.stage - b.stage);
  return `<div class="stack cv-section" data-testid="cv-section" data-cab-code="${c.v.code}" data-cab-page="${c.v.page}">
    <div class="or-pipe-head${c.v.flow ? " df-filter" : ""}"><div class="or-filter" role="group" aria-label="Шаг пути" data-testid="cv-stages">${chip("all", "Все", live.length)}${path.map((p, n) => chip(n, p, live.filter((o) => o.stage === n).length)).join("")}${chip("closed", "Закрыты", closed.length)}</div><button type="button" class="btn primary" data-cv-action="new" data-testid="cv-list-new">${ic("plus")}<span>${esc(c.v.mainNav ? "Новый заказ" : c.v.main[1])}</span></button></div>
    ${team ? `<div class="or-pipe-head cv-emps"><div class="or-filter" role="group" aria-label="Сотрудник" data-testid="cv-emps">${empChip("all", "Все сотрудники", everyone.length)}${team.map(([name], n) => empChip(n, empShort(name), everyone.filter((o) => (o.emp || 0) === n).length)).join("")}</div></div>` : ""}
    ${sorted.length ? `<div class="cv-grid" data-testid="cv-grid">${sorted.map((o) => card(c, o)).join("")}</div>` : `<p class="muted cv-none">${c.v.objPage && !list.length ? (c.v.flow ? "Проектов пока нет. Добавьте первое обращение." : "Заказов пока нет. Создайте первый: задание, договор, помещения и согласование будут в одном месте.") : `На этом шаге ${c.v.item[2]} нет.`}</p>`}</div>`;
}

/* ───────── Рабочее место заказа (С-4, К-4) ─────────
   Заказ открывается экраном, а не окном. Сверху — шаги, заказчик, деньги и что сейчас за исполнителем; ниже — ссылка для заказчика
   и сам объект: помещения, комплектация, файлы. «Как видит заказчик» показывает тот же объект его глазами на этом же месте. */
function workspace(c, o) {
  const x = objOf(c, o), path = pathOf(c), team = teamOf(c), lead = empOf(c, o), me = meName();
  x.who = { studio: me, lead: lead ? `${lead[0]}, ${String(lead[1]).toLowerCase()}` : me || "Исполнитель", phone: "+7 918 444 55 66" };
  objSync(c, o);
  const wrap = (html) => `<div class="stack cv-ws" data-testid="cv-ws" data-cab-code="${c.v.code}" data-cab-page="${c.v.page}" data-order="${o.id}">${html}</div>`;
  /* Шапка заказа и ссылка — на обзоре; в помещении, комплектации и файлах остаётся только работа. */
  if (x.view === "client" || x.tab !== "overview") return wrap(objHtml(x));
  const df = c.v.flow ? dfData(o) : null;
  if (df?.view === "client") return wrap(dfClientKp(o));
  const steps = path.map((p, n) => `<li class="${(o.closed && !df?.lost) || n < o.stage ? "is-done" : n === o.stage ? "is-now" : ""}"><span>${(o.closed && !df?.lost) || n < o.stage ? ic("check") : n + 1}</span><em>${esc(p)}</em></li>`).join("");
  const when = o.day != null ? ` · срок: ${dayLabel(o.day)}` : "";
  const now = o.closed ? `<p class="cv-ws-do is-ok" data-testid="cv-ws-do">${ic("check")}<span>${df?.lost ? `Отказ: ${esc(df.lost.toLowerCase())}.` : df ? "Проект сдан. Материалы остаются у клиента по ссылке." : "Заказ сдан. Материалы остаются у заказчика по ссылке."}</span></p>`
    : `<p class="cv-ws-do${o.hot ? " is-note" : o.wait ? " is-wait" : ""}" data-testid="cv-ws-do">${ic(o.hot ? "message-circle" : o.wait ? "hourglass" : "circle-dot")}<span>${esc(todoText(c, o))}</span></p>`;
  const url = `https://remcard.ru/object/${c.v.id}-${o.id}-7f3k`;
  return wrap(`<section class="panel stack cv-ws-top" data-testid="cv-ws-top">
      <ol class="cv-path${df ? " cv-path--long" : ""}" aria-label="Путь работы">${steps}</ol>
      ${now}
      <div class="cv-ws-meta"><span>${ic("map-pin")}${esc(o.addr.replace(/^Краснодар, /, ""))}${esc(when)}</span>${o.sum ? `<span>${ic("wallet")}${rub(o.sum)} · оплачено ${rub(o.paid)}</span>` : ""}
        ${team ? `<label class="cv-ws-emp"><span>Ответственный</span><select data-cv-emp="${o.id}" data-testid="cv-card-emp" ${o.closed ? "disabled" : ""}>${team.map(([name, post], n) => `<option value="${n}" ${n === (o.emp || 0) ? "selected" : ""}>${esc(name)} · ${esc(post)}</option>`).join("")}</select></label>` : ""}</div>
      <div class="row cv-card-acts">${o.can ? `<button type="button" class="btn primary" data-cv-action="next:${o.id}" data-testid="cv-next">${ic("check")} ${esc(df ? (o.stage >= path.length - 1 ? "Закрыть проект" : `Перейти к этапу «${path[o.stage + 1]}»`) : c.v.done[o.stage])}</button>` : ""}${!df ? `<button type="button" class="btn" data-ob-view="client" data-ob-for="${x.id}" data-testid="cv-as-client">${ic("eye")} Как видит заказчик</button>` : df.lost || o.stage < 2 ? "" : o.stage === 2 ? `<button type="button" class="btn" data-df="client" data-df-id="${o.id}" data-testid="df-as-client">${ic("eye")} Как видит клиент</button>` : `<button type="button" class="btn" data-ob-view="client" data-ob-for="${x.id}" data-testid="cv-as-client">${ic("eye")} Как видит клиент</button>`}${o.phone ? `<a class="btn" href="${telHref(o.phone)}">${ic("phone")} Позвонить</a>` : ""}${o.addr && !/уточняется/.test(o.addr) ? `<a class="btn" href="${mapHref(o.addr)}" target="_blank" rel="noopener">${ic("navigation")} Маршрут</a>` : ""}</div></section>
    ${df ? dfStage(o) : ""}
    ${df && (df.lost || o.stage < 2 || (o.stage === 2 && df.kp.status !== "sent")) ? "" : `<section class="cv-ws-share" data-testid="cv-obj">${window.rcShare.html({ id: "cv-obj-share", url, title: df ? "Ссылка для клиента" : "Ссылка для заказчика", sub: df && o.stage === 2 ? "Клиент откроет КП и ответит." : o.closed ? `${df ? "Проект" : "Заказ"} сдан: всё согласовано.` : df ? objWord(objSummaryText(o.cnt)) : objSummaryText(o.cnt), text: `Здравствуйте. Материалы по «${o.title}»: ${url}` })}</section>`}
    ${!df || (o.stage >= 3 && !df.lost) ? objHtml(x) : ""}
    ${df ? dfSide(o) : ""}`);
}

/* ───────── Раздел «Клиенты» (С-4, К-4) ─────────
   Клиент — это заказчик со своими заказами: видно, где его замечания и где ждём ответа. Обращения по сертификатам — вторая вкладка. */
const clientsOf = (list) => { const m = new Map(); list.forEach((o) => { const k = o.client; (m.get(k) || m.set(k, { name: k, phone: o.phone, orders: [] }).get(k)).orders.push(o); }); return [...m.values()]; };
const ava = (name) => `<span class="cv-ava" aria-hidden="true">${esc(String(name).split(" ").map((w) => w[0]).join("").slice(0, 2))}</span>`;
const cntOf = (orders, k) => orders.filter((o) => !o.closed).reduce((a, o) => a + (o.cnt?.[k] || 0), 0);
export function renderCabClients(config) {
  ic = config.icon || ic;
  const c = config.cab, s = st(config.key), list = itemsOf(s, c.id, config.empty);
  list.forEach((o) => objOf(c, o));
  const all = clientsOf(list), who = all.find((x) => x.name === s.client);
  const wrap = (html) => `<div class="stack cv-clients" data-testid="cv-clients" data-cab-code="${c.v.code}" data-cab-page="${c.v.page}">${html}</div>`;
  if (who) {
    const rows = who.orders.filter((o) => !o.closed).flatMap((o) => objApprovables(o.obj.d).filter((a) => ["note", "wait"].includes(a.status)).map((a) => ({ o, a })))
      .sort((p, q) => (p.a.status === "note" ? 0 : 1) - (q.a.status === "note" ? 0 : 1));
    return wrap(`<div class="row cv-card-acts"><a class="btn" href="${telHref(who.phone)}" data-testid="cv-cl-call">${ic("phone")} Позвонить</a><button type="button" class="btn primary" data-cv-action="new:${esc(who.name)}" data-testid="cv-cl-new">${ic("plus")} ${esc(c.v.main[1])}</button></div>
      <section class="panel stack" data-testid="cv-cl-asks"><h2>Согласования</h2>
        ${rows.length ? `<div class="rt-hm-list">${rows.map(({ o, a }) => `<button type="button" class="rt-hm-row${a.status === "wait" ? " is-wait" : ""}" data-cv-action="open:${o.id}:${a.key}" data-testid="cv-cl-ask"><span class="rt-hm-dot${a.status === "note" ? " cv-hot" : ""}">${ic(a.status === "note" ? "message-circle" : "hourglass")}</span><span class="rt-hm-row-text"><strong>${esc(a.name)}${a.status === "note" ? `: «${esc(a.remark)}»` : ""}</strong><small>${a.status === "note" ? "замечание заказчика" : "ждём ответ заказчика"} · ${esc(a.date || "")} · ${esc(o.title)}</small></span>${ic("chevron-right")}</button>`).join("")}</div>` : '<p class="muted cv-none">Замечаний нет, ответа заказчика не ждём.</p>'}</section>
      <section class="stack" data-testid="cv-cl-orders"><h2>${esc(c.v.section)}</h2><div class="cv-grid">${who.orders.map((o) => card(c, o)).join("")}</div></section>`);
  }
  s.client = "";
  const tab = (id, label, n) => `<button type="button" class="or-tab ${s.ctab === id ? "is-on" : ""}" role="tab" aria-selected="${s.ctab === id}" data-cv-action="ctab:${id}" data-testid="cv-ctab-${id}">${label}${n != null ? ` · ${n}` : ""}</button>`;
  const tabs = `<div class="or-tabs cv-ctabs" role="tablist" aria-label="Клиенты">${tab("mine", "Мои клиенты", all.length)}${tab("appeals", "Обращения по сертификатам")}</div>`;
  if (s.ctab === "appeals" && !config.onList) return wrap(`<div class="cv-appeals" data-testid="cv-appeals">${config.appeals?.() || ""}</div>`);
  if (s.ctab === "appeals") return wrap(`${tabs}<div class="cv-appeals" data-testid="cv-appeals">${config.appeals?.() || ""}</div>`);
  const rank = (x) => (cntOf(x.orders, "note") ? 0 : x.orders.some((o) => !o.closed && !o.wait) ? 1 : 2);
  const line = (x) => { const live = x.orders.filter((o) => !o.closed).length, note = cntOf(x.orders, "note"), wait = cntOf(x.orders, "wait");
    return `<button type="button" class="rt-hm-row cv-client" data-cv-action="client:${esc(x.name)}" data-testid="cv-client">${ava(x.name)}<span class="rt-hm-row-text"><strong>${esc(x.name)}</strong><small>${[`${x.orders.length} ${plural(x.orders.length, ...c.v.item)}${live < x.orders.length ? `, в работе: ${live}` : ""}`, wait ? `ждём ответа: ${wait}` : ""].filter(Boolean).join(" · ")}</small></span>${note ? `<b class="cv-note-n" data-testid="cv-client-notes">${note} ${plural(note, "замечание", "замечания", "замечаний")}</b>` : ""}${ic("chevron-right")}</button>`; };
  return wrap(`${tabs}<div class="or-pipe-head"><span></span><button type="button" class="btn primary" data-cv-action="new" data-testid="cv-cl-add">${ic("plus")}<span>${esc(c.v.main[1])}</span></button></div>
    ${all.length ? `<section class="panel" data-testid="cv-cl-list"><div class="rt-hm-list">${[...all].sort((a, b) => rank(a) - rank(b)).map(line).join("")}</div></section>` : '<p class="muted cv-none">Клиент появится с первым ${c.v.flow ? "обращением" : "заказом"}.</p>'}`);
}
/* Ссылка order=i1 открывает заказ сразу. */
export const cabClientsTab = (key) => st(key).ctab;
export function cabOpenOrder(key, id) { const s = st(key); s.open = String(id || ""); s.from = ""; }

/* ───────── Карточка, новая запись и «Закрепить» — общие окна ───────── */
function itemDialog(env, c, o) {
  const path = pathOf(c), when = o.day != null ? `${dayLabel(o.day)}${o.time ? `, ${o.time}` : ""}` : "";
  const steps = path.map((p, n) => `<li class="${o.closed || n < o.stage ? "is-done" : n === o.stage ? "is-now" : ""}"><span>${o.closed || n < o.stage ? ic("check") : n + 1}</span>${esc(p)}</li>`).join("");
  const calcStep = !o.closed && path[o.stage] === "Расчёт";
  const next = o.closed ? "" : `<button type="button" class="btn ${calcStep ? "" : "primary"}" data-cv-action="next:${o.id}" data-testid="cv-next">${ic("check")} ${esc(c.doc === "акт" ? c.v.done[o.stage].replace("Отчёт отправлен", "Акт подписан") : c.v.done[o.stage])}</button>`;
  env.openDialog(o.title, `<div class="stack cv-card" data-testid="cv-card">
    <p class="cv-card-who"><strong>${esc(o.client)}</strong> · <a href="${telHref(o.phone)}">${esc(o.phone)}</a></p>
    <p class="muted cv-card-where">${esc(o.addr)}${when ? ` · ${esc(when)}` : ""}</p>
    ${teamOf(c) ? `<label class="or-f cv-card-emp"><span>Ответственный</span><select data-cv-emp="${o.id}" data-testid="cv-card-emp" ${o.closed ? "disabled" : ""}>${teamOf(c).map(([name, post], n) => `<option value="${n}" ${n === (o.emp || 0) ? "selected" : ""}>${esc(name)} · ${esc(post)}</option>`).join("")}</select></label>` : ""}
    <ol class="cv-path" aria-label="Путь работы">${steps}</ol>
    ${o.wait && !o.closed && c.v.wait?.[o.stage] ? `<p class="cv-card-wait">${ic("hourglass")} ${esc(c.v.wait[o.stage])}</p>` : ""}
    ${o.sum ? `<p class="cv-card-sum"><span>Сумма <b>${rub(o.sum)}</b></span><span>оплачено <b>${rub(o.paid)}</b></span></p>` : ""}
    <div class="row cv-card-acts">${calcStep ? `<button type="button" class="btn primary" data-action="nav:calc" data-cv-close>${ic("calculator")} Открыть калькулятор</button>` : ""}${next}<a class="btn" href="${mapHref(o.addr)}" target="_blank" rel="noopener">${ic("navigation")} Маршрут</a></div></div>`);
}
function newDialog(env, c, s, client = "") {
  const days = [0, 1, 2, 3, 4, 5, 6].map((off) => `<option value="${off}">${off < 2 ? dayLabel(off) : `${WD[dayAt(off).getDay()].toLowerCase()}, ${dm(dayAt(off))}`}</option>`).join("");
  const title = c.v.mainNav ? "Новый заказ" : c.v.main[1];
  if (c.v.flow) {
    env.openDialog(title, `<form class="stack cv-form" data-cv-form="new" data-testid="cv-form" novalidate>
    <div class="or-grid2 cv-f-who"><label class="or-f"><span>Клиент</span><input name="client" placeholder="Например, Ирина" autocomplete="off" data-testid="cv-f-client"></label>
      <label class="or-f"><span>Телефон</span><input name="phone" type="tel" inputmode="tel" placeholder="+7 ___ ___ __ __" autocomplete="off"></label></div>
    <label class="or-f"><span>Что за объект</span><input name="title" placeholder="Дизайн-проект квартиры 64 м²" autocomplete="off" data-testid="cv-f-title"></label>
    <label class="or-f"><span>Что сказал клиент</span><textarea name="msg" rows="3" data-testid="cv-f-msg"></textarea></label>
    <div class="or-grid2"><label class="or-f"><span>Откуда</span><select name="source">${DF_SOURCES.map((x) => `<option>${x}</option>`).join("")}</select></label>
      <label class="or-f"><span>Адрес</span><input name="addr" placeholder="Если уже известен" autocomplete="off"></label></div>
    ${teamOf(c) ? `<label class="or-f"><span>Ответственный</span><select name="emp" data-testid="cv-f-emp">${teamOf(c).map(([name, post], n) => `<option value="${n}" ${String(s.emp) === String(n) ? "selected" : ""}>${esc(name)} · ${esc(post)}</option>`).join("")}</select></label>` : ""}
    <p class="cv-err" role="alert" hidden>Напишите, что за объект.</p>
    <div class="row cv-form-acts"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="cv-f-save">Сохранить</button></div></form>`);
  } else env.openDialog(title, `<form class="stack cv-form" data-cv-form="new" data-testid="cv-form" novalidate>
    <div class="or-chips" data-testid="cv-form-jobs">${c.sp.j.map(([name]) => `<button type="button" class="or-chip-b" data-cv-action="job:${esc(name)}">${esc(name)}</button>`).join("")}</div>
    <label class="or-f"><span>Что сделать</span><input name="title" placeholder="${esc(c.sp.j[1][0])}" autocomplete="off" data-testid="cv-f-title"></label>
    <div class="or-grid2 cv-f-who"><label class="or-f"><span>Клиент</span><input name="client" placeholder="Например, Ирина" autocomplete="off" data-testid="cv-f-client"></label>
      <label class="or-f"><span>Телефон</span><input name="phone" type="tel" inputmode="tel" placeholder="+7 ___ ___ __ __" autocomplete="off"></label></div>
    <label class="or-f"><span>Адрес</span><input name="addr" placeholder="Улица, дом, квартира" autocomplete="off"></label>
    <div class="or-grid2"><label class="or-f"><span>${c.v.week ? "День выезда" : "Срок"}</span><select name="day"><option value="">Без даты</option>${days}</select></label>
      <label class="or-f"><span>Время</span><input name="time" type="time"></label></div>
    ${teamOf(c) ? `<label class="or-f"><span>Ответственный</span><select name="emp" data-testid="cv-f-emp">${teamOf(c).map(([name, post], n) => `<option value="${n}" ${String(s.emp) === String(n) ? "selected" : ""}>${esc(name)} · ${esc(post)}</option>`).join("")}</select></label>` : ""}
    <p class="cv-err" role="alert" hidden>Напишите, что нужно сделать.</p>
    <div class="row cv-form-acts"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="cv-f-save">Сохранить</button></div></form>`);
  if (c.v.week) { const d = document.querySelector('dialog[open] [name="day"]'); if (d) d.value = String(s.day); }
  /* Новый заказ из карточки клиента: имя и телефон уже подставлены. */
  const known = client && itemsOf(s, c.id, env.empty?.()).find((o) => o.client === client);
  if (known) { const f = document.querySelector("dialog[open] [data-cv-form]"); f.elements.client.value = known.client; f.elements.phone.value = known.phone; }
}
function pinDialog(env, c, s) {
  const chosen = pinsOf(s, c), nav = cabNav(c.v).main.map((k) => env.navLabel(k)).join(", ");
  env.openDialog("Закрепить", `<form class="stack cv-pins" data-cv-form="pins" data-testid="cv-pins">
    <div class="stack"><h3>Быстрые действия на главной</h3><p class="muted">До трёх. Главная кнопка «${esc(c.v.main[1])}» остаётся всегда.</p>
      <div class="cv-pin-list">${pinChoices(c).map((id) => `<label class="check"><input type="checkbox" name="pin" value="${id}" ${chosen.includes(id) ? "checked" : ""}>${ACTIONS[id][1]}</label>`).join("")}</div></div>
    <div class="stack cv-pin-nav"><h3>Нижняя панель на телефоне</h3><p class="muted">Сейчас: ${esc(nav)}.</p><button type="button" class="btn" data-cv-action="pin-nav" data-testid="cv-pin-nav">${ic("settings-2")} Настроить панель</button></div>
    <div class="row cv-form-acts"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="submit" class="btn primary" data-testid="cv-pins-save">Сохранить</button></div></form>`);
  const sync = () => { const boxes = [...document.querySelectorAll('dialog[open] [name="pin"]')], full = boxes.filter((b) => b.checked).length >= 3; boxes.forEach((b) => { b.disabled = full && !b.checked; }); };
  document.querySelector("dialog[open] .cv-pin-list")?.addEventListener("change", sync);
  sync();
}

/* Расчёт из раздела «Калькулятор» становится заказом на следующем после расчёта шаге. Вернёт false, если в пути варианта расчёта нет. */
export function cabAddFromCalc(key, c, sum, empty) {
  const at = pathOf(c).indexOf("Расчёт");
  if (at < 0 || c.live) return false;
  const s = st(key);
  s.seq += 1;
  itemsOf(s, c.id, empty).unshift({ id: `n${s.seq}`, no: s.seq, title: sum.title || "Расчёт", sum: Math.round(sum.total || 0), paid: 0, client: sum.client || "Новый клиент", phone: "+7 918 000 00 00", addr: "Краснодар, адрес уточняется", stage: at + 1, day: null, time: "", wait: false, closed: false });
  s.stage = "all";
  return true;
}
export const cabHasCalc = (c) => !c.live && pathOf(c).includes("Расчёт");

let bound = false;
/* env: key(), cab(), refresh(), notify(m), openDialog(title, html), closeDialog(), openNavEditor(), navLabel(key), go(page). */
export function hydrateCab(env) {
  ENV = env;
  if (bound) return;
  bound = true;
  const dfFind = (id) => { const c = env.cab(); return c?.v.flow ? itemsOf(st(env.key()), c.id, env.empty?.()).find((o) => o.id === id) : null; };
  dfBind({ find: dfFind, notify: (m) => env.notify(m), refresh: () => { const c = env.cab(); itemsOf(st(env.key()), c.id, env.empty?.()).forEach((o) => { if (o.obj) objSync(c, o); }); env.refresh(); },
    spec: (o) => { Object.assign(o.obj, { tab: "spec", room: "" }); env.refresh(); window.scrollTo(0, 0); } });
  /* Переход по меню закрывает открытый заказ и карточку клиента: раздел открывается со списка. */
  document.addEventListener("click", (ev) => { if (ev.target.closest?.('[data-action^="nav:"]')) { const s = st(env.key()); s.open = ""; s.from = ""; s.client = ""; } }, true);
  document.addEventListener("click", (ev) => {
    const scroll = ev.target.closest?.("[data-cv-scroll]");
    if (scroll) return document.getElementById(scroll.dataset.cvScroll)?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (ev.target.closest?.("[data-cv-close]")) env.closeDialog();
    const el = ev.target.closest?.("[data-cv-action]");
    const c = env.cab();
    if (!el || !c) return;
    const s = st(env.key()), [act, ...rest] = el.dataset.cvAction.split(":"), arg = rest.join(":"), list = c.live ? [] : itemsOf(s, c.id, env.empty?.());
    if (act === "pin") return pinDialog(env, c, s);
    if (act === "pin-nav") { env.closeDialog(); return env.openNavEditor(); }
    if (c.live) return;
    if (act === "day") { s.day = Number(arg) || 0; return env.refresh(); }
    if (act === "all") { s.all = !s.all; return env.refresh(); }
    if (act === "stage") { s.stage = arg; return env.refresh(); }
    if (act === "emp") { s.emp = arg; return env.refresh(); }
    if (act === "emp-list") { s.emp = arg; s.stage = "all"; return env.go("routes"); }
    if (act === "list") { s.stage = arg; return env.go("routes"); }
    if (act === "new") return newDialog(env, c, s, arg);
    if (act === "ctab") { s.ctab = arg; return env.refresh(); }
    if (act === "client") { s.client = arg; env.go("clients"); return window.scrollTo(0, 0); }
    if (act === "back") {
      const to = s.open ? (s.from === "clients" && s.client ? "clients" : s.from === "home" ? "home" : "routes") : "clients";
      if (s.open) s.open = ""; else s.client = "";
      s.from = ""; env.go(to); return window.scrollTo(0, 0);
    }
    if (act === "job") { const input = document.querySelector('dialog[open] [name="title"]'); if (input) { input.value = arg; input.focus(); } return; }
    const o = list.find((x) => x.id === rest[0]);
    if (!o) return;
    if (act === "open") {
      if (!c.v.objPage) return itemDialog(env, c, o);
      /* Заказ-объект открывается экраном. Из списка согласований — сразу на нужном помещении, разделе или документе. */
      const x = objOf(c, o), [, kind, sub] = rest;
      Object.assign(x, { view: "studio", asking: "", tab: kind === "room" ? "rooms" : kind === "spec" ? "spec" : kind === "doc" ? "files" : "overview", room: kind === "room" ? sub : "", open: kind === "spec" ? sub : "" });
      s.from = el.closest(".cv-clients") ? "clients" : el.closest(".cv-home") ? "home" : "";
      s.open = o.id; env.closeDialog?.(); env.go("routes");
      return window.scrollTo(0, 0);
    }
    if (act === "next" && c.v.flow) {
      objOf(c, o);
      if (o.stage >= DF_PATH.length - 1) { o.closed = true; o.obj.d.stage = DF_PATH.length; } else dfNext(o);
      objSync(c, o); env.refresh(); window.scrollTo(0, 0);
      return env.notify(o.closed ? `«${o.title}»: проект сдан.` : `«${o.title}»: этап «${DF_PATH[o.stage]}».`);
    }
    if (act === "next") {
      const was = pathOf(c)[o.stage];
      if (o.stage >= pathOf(c).length - 1) { o.closed = true; o.paid = o.sum; } else { o.stage += 1; }
      o.wait = false;
      if (c.v.objPage) {
        /* Следующий шаг приносит свой документ: договор после задания, акт на сдаче. */
        const d = objOf(c, o).d, need = o.closed ? "" : pathOf(c)[o.stage] === "Договор" ? "deal" : pathOf(c)[o.stage] === "Сдача" ? "act" : "";
        if (need && !d.docs.some((x) => x.id === need)) d.docs.push(objDealDoc(need));
        objSync(c, o); env.refresh();
        return env.notify(o.closed ? `«${o.title}»: сдан, оплата получена.` : `«${o.title}»: шаг «${was}» закрыт, дальше — «${pathOf(c)[o.stage]}».`);
      }
      env.refresh();
      env.notify(o.closed ? `«${o.title}»: закрыт, оплата получена.` : `«${o.title}»: шаг «${was}» закрыт, дальше — «${pathOf(c)[o.stage]}».`);
      return itemDialog(env, c, o);
    }
  });
  /* Смена ответственного в карточке заказа (К-4). */
  document.addEventListener("change", (ev) => {
    const sel = ev.target.closest?.("[data-cv-emp]"), c = env.cab();
    if (!sel || !c || c.live || !teamOf(c)) return;
    const o = itemsOf(st(env.key()), c.id, env.empty?.()).find((x) => x.id === sel.dataset.cvEmp);
    if (!o) return;
    o.emp = Number(sel.value) || 0;
    env.refresh();
    env.notify(`«${o.title}»: ответственный — ${teamOf(c)[o.emp][0]}.`);
  });
  document.addEventListener("submit", (ev) => {
    const form = ev.target.closest?.("[data-cv-form]");
    const c = env.cab();
    if (!form || !c) return;
    ev.preventDefault();
    const s = st(env.key()), data = new FormData(form);
    if (form.dataset.cvForm === "pins") {
      s.pins[pinKey(c)] = data.getAll("pin").filter((id) => ACTIONS[id]).slice(0, 3);
      env.closeDialog(); env.refresh();
      return env.notify("Быстрые действия сохранены в этом просмотре.");
    }
    const title = String(data.get("title") || "").trim();
    if (!title) { form.querySelector(".cv-err").hidden = false; return form.querySelector('[name="title"]').focus(); }
    const day = data.get("day") === "" ? null : Number(data.get("day"));
    const known = c.sp.j.find(([name]) => name === title);
    s.seq += 1;
    itemsOf(s, c.id, env.empty?.()).unshift({ id: `n${s.seq}`, no: s.seq, title, sum: known ? known[1] : 0, paid: 0, client: String(data.get("client") || "").trim() || "Новый клиент", phone: String(data.get("phone") || "").trim() || "+7 918 000 00 00", addr: `Краснодар, ${String(data.get("addr") || "").trim() || "адрес уточняется"}`, stage: 0, day, time: String(data.get("time") || ""), wait: false, closed: false, blank: true, msg: String(data.get("msg") || "").trim(), source: String(data.get("source") || ""), ...(teamOf(c) ? { emp: Number(data.get("emp")) || 0 } : {}) });
    if (day != null && day >= 0 && day < 7) s.day = day;
    s.stage = "all";
    env.closeDialog();
    /* Заказ-объект сразу открывается: дальше — задание, договор, помещения. */
    if (c.v.objPage) { const o = itemsOf(s, c.id, env.empty?.())[0]; objOf(c, o); s.from = ""; s.open = o.id; env.go("routes"); window.scrollTo(0, 0); } else env.refresh();
    env.notify(`${c.v.item[0][0].toUpperCase()}${c.v.item[0].slice(1)} добавлен: «${title}».`);
  });
}

/* ───────── Матрица «роль → вариант кабинета» (страница cabinet-matrix.html) ─────────
   Один источник для матрицы и для кабинета: у специалиста строки собираются из CAB и ORDER, названия берутся из справочника.
   PLAN — состав вариантов магазина и компании (кто входит). Нарисованный вариант есть и в CAB: оттуда берутся путь, кнопка и ссылка.
   М-1, М-2 и К-1 отдельной главной не имеют: это общий кабинет роли (решения 22.12.2026), страницы 54 и 60.
   wave — волна разработки по умолчанию (1, 2, 3; 0 — позже); порядок строк внутри волны — порядок работы. */
const ROLE_NAME = { specialist: "Специалист", store: "Магазин", company: "Компания" };
const WAVE = { c1: 1, c3: 1, m1: 1, c2: 2, m3: 2, k2: 2, k1: 3, m2: 3, c4: 0, c5: 0, k3: 0, k4: 0 };
const PLAN = [
  { id: "m1", code: "М-1", page: 54, role: "store", format: "Товар с полки", goods: ["construction", "tools", "plumbing", "electrical", "heating", "climate", "smart_home", "paint", "decor", "handles", "textile", "garden"],
    list: "Раздел «Клиенты»: обращения, заказы, заявки", main: "Проверить сертификат", path: ["Обращение", "Расчёт и КП", "Оплата", "Отгрузка"], shared: "общий кабинет магазина" },
  { id: "m2", code: "М-2", page: 54, role: "store", format: "Отделка с расчётом", goods: ["tiles", "flooring", "wallpaper", "ceilings", "lighting"],
    list: "Раздел «Клиенты»: вкладка «Заказы» — расчёты и КП", main: "Калькулятор по профилю", path: ["Расчёт", "КП", "Продажа"], shared: "общий кабинет магазина" },
  { id: "m3", code: "М-3", page: 227, role: "store", format: "Под размер и под заказ", goods: ["doors", "windows", "gates", "furniture", "kitchen", "curtains", "fireplaces", "bath_sauna", "pools"],
    list: "Заказы по стадиям", main: "Новый заказ", path: ["Замер", "КП", "Заказ поставщику", "Доставка"] },
  { id: "k1", code: "К-1", page: 60, role: "company", format: "Ремонт и строительство под ключ", who: ["Компания-подрядчик"],
    list: "Раздел «Проекты» и «Сегодня по проектам»", main: "Создать проект", path: ["Расчёт", "КП", "Этапы", "Приёмка"], shared: "общий кабинет компании" },
  { id: "k2", code: "К-2", page: 222, role: "company", format: "Монтаж и сервис", who: ["Установка дверей", "Установка окон", "Монтаж потолков", "Климат", "Инженерные сети"],
    list: "Заказы, исполнители, загрузка", main: "Новый заказ", path: ["Заказ", "Исполнитель", "Монтаж", "Оплата исполнителю"] },
  { id: "k3", code: "К-3", page: 223, role: "company", format: "Производство на заказ", who: ["Кухни", "Мебель", "Окна", "Двери", "Лестницы", "Изделия из камня"],
    list: "Заказы по стадиям изготовления", main: "Новый заказ", path: ["Замер", "КП", "Производство", "Доставка", "Монтаж"] },
  { id: "k4", code: "К-4", page: 224, role: "company", format: "Проектное бюро, студия", who: ["Дизайн-студия", "Проектное бюро", "Согласования"],
    list: "Заказы и загрузка сотрудников", main: "Новый заказ", path: ["Задание", "Договор", "Проект", "Сдача"] },
];
/* Строки матрицы в порядке разработки. href — от корня прототипа; у ненарисованного варианта ссылка ведёт на общий кабинет роли. */
export function cabMatrix() {
  const goods = globalThis.RCRoles?.goods || {};
  const whoOf = (p) => p.who || p.goods.map((g) => goods[g]?.[0] || g);
  const drawn = Object.values(CAB).map((v) => ({ id: v.id, code: v.code, page: v.page, role: v.role, format: v.format, who: v.drawnFor ? whoOf(PLAN.find((p) => p.id === v.id)) : ORDER[v.id].map(specName), list: v.list, main: v.main[1], path: v.path, drawn: true, drawnFor: v.drawnFor || "",
    href: `./partner/index.html?role=${v.role}&open=home&cab=${v.id}&dataset=demo&proto_page=${v.page}` }));
  /* shared — отдельной главной у варианта нет: это общий кабинет роли (решение 22.12.2026). */
  const plan = PLAN.filter((p) => !CAB[p.id]).map((p) => ({ ...p, who: whoOf(p), drawn: !!p.shared, drawnFor: p.shared || "", href: `./partner/index.html?role=${p.role}&open=home&dataset=demo${p.shared ? `&proto_page=${p.page}` : ""}` }));
  const order = Object.keys(WAVE);
  return [...drawn, ...plan].map((r) => ({ ...r, roleName: ROLE_NAME[r.role], wave: WAVE[r.id] })).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
