/** Book page reviewer chrome. See PROTOTYPE-PAGES.md */
const PAGE_DEFS = [
  { n: 1, id: "hub", title: "Общий вход прототипа", zone: "hub", rel: "index.html" },
  { n: 2, id: "client:home", title: "Клиент · главная", zone: "client", clientPath: "", r2: false },
  { n: 3, id: "client:concierge", title: "Клиент · консьерж", zone: "client", clientPath: "concierge", r2: false },
  { n: 4, id: "client:login", title: "Клиент · вход", zone: "client", clientPath: "login", r2: false },
  { n: 5, id: "client:me", title: "Клиент · кабинет", zone: "client", clientPath: "me", r2: false },
  { n: 6, id: "client:me-purchases", title: "Клиент · покупки", zone: "client", clientPath: "me/purchases", r2: false },
  { n: 7, id: "client:me-card", title: "Клиент · карта", zone: "client", clientPath: "me/card", r2: false },
  { n: 8, id: "client:me-reviews", title: "Клиент · отзывы", zone: "client", clientPath: "me/reviews", r2: false },
  { n: 9, id: "client:me-favorites", title: "Клиент · избранное", zone: "client", clientPath: "me/favorites", r2: false },
  { n: 10, id: "client:me-notices", title: "Клиент · уведомления", zone: "client", clientPath: "me/notices", r2: false },
  { n: 11, id: "client:me-profile", title: "Клиент · профиль", zone: "client", clientPath: "me/profile", r2: false },
  { n: 12, id: "client:me-privacy", title: "Клиент · приватность", zone: "client", clientPath: "me/privacy", r2: false },
  { n: 13, id: "client:me-enquiry", title: "Клиент · обращение", zone: "client", clientPath: "me/enquiry", r2: false, tocOpen: "Личный кабинет → обращение (демо: #/me/enquiry/l1)" },
  { n: 14, id: "client:calc", title: "Клиент · калькулятор", zone: "client", clientPath: "calc", r2: false },
  { n: 15, id: "client:estimate", title: "Клиент · смета", zone: "client", clientPath: "estimate", r2: false },
  { n: 16, id: "client:calc-materials", title: "Клиент · материалы калькулятора", zone: "client", clientPath: "calc/materials", r2: false },
  { n: 17, id: "client:calc-materials-detail", title: "Клиент · материал (объект)", zone: "client", clientPath: "calc/materials", r2: false, tocOpen: "Калькулятор материалов → объект (ID в URL)" },
  { n: 18, id: "client:catalog", title: "Клиент · каталог", zone: "client", clientPath: "catalog", r2: false },
  { n: 19, id: "client:catalog-product", title: "Клиент · товар каталога", zone: "client", clientDemoHash: "#/catalog/p/p004", r2: false },
  { n: 20, id: "client:catalog-service", title: "Клиент · услуга каталога", zone: "client", clientDemoHash: "#/catalog/s/tiler", r2: false },
  { n: 21, id: "client:catalog-kit", title: "Клиент · комплект (R2)", zone: "client", clientPath: "catalog/kit", r2: true, tocOpen: "Релиз 2 · комплект в каталоге (ID в URL)" },
  { n: 22, id: "client:catalog-list", title: "Клиент · список каталога", zone: "client", clientPath: "catalog/list", r2: false },
  { n: 23, id: "client:catalog-detail", title: "Клиент · карточка каталога", zone: "client", clientPath: "catalog", r2: false, tocOpen: "Каталог → карточка по ID (демо: #/catalog/s1)" },
  { n: 24, id: "client:releases", title: "Клиент · релизы", zone: "client", clientPath: "releases", r2: false },
  { n: 25, id: "client:care", title: "Клиент · забота (R2)", zone: "client", clientPath: "care", r2: true },
  { n: 26, id: "client:care-detail", title: "Клиент · услуга заботы (R2)", zone: "client", clientPath: "care", r2: true, tocOpen: "Забота → услуга (алиас #/service/:id)" },
  { n: 27, id: "client:navigator", title: "Клиент · навигатор", zone: "client", clientPath: "navigator", r2: false },
  { n: 28, id: "client:projects-calculations", title: "Клиент · расчёты проектов", zone: "client", clientPath: "projects/calculations", r2: false },
  { n: 29, id: "client:cert", title: "Клиент · сертификат", zone: "client", clientPath: "cert", r2: false },
  { n: 30, id: "client:cert-code", title: "Клиент · сертификат по коду", zone: "client", clientDemoHash: "#/cert/RC-CITY-M8V2", r2: false },
  { n: 31, id: "client:legal-privacy", title: "Клиент · legal privacy", zone: "client", clientPath: "legal/privacy", r2: false },
  { n: 32, id: "client:legal-terms", title: "Клиент · legal terms", zone: "client", clientPath: "legal/terms", r2: false },
  { n: 33, id: "client:legal-cookies", title: "Клиент · legal cookies", zone: "client", clientPath: "legal/cookies", r2: false },
  { n: 34, id: "client:about", title: "Клиент · о проекте", zone: "client", clientPath: "about", r2: false },
  { n: 35, id: "client:contacts", title: "Клиент · контакты", zone: "client", clientPath: "contacts", r2: false },
  {
    n: 36,
    id: "client:vacancies",
    title: "Книга §36 · зарезервировано",
    zone: "client",
    r2: false,
    bookReserved: true,
    tocHidden: true,
    clientRetired: true,
  },
  { n: 37, id: "client:install", title: "Клиент · установка PWA", zone: "client", clientPath: "install", r2: false },
  { n: 38, id: "admin:overview", title: "Админ · обзор", zone: "admin", adminView: "overview" },
  { n: 39, id: "admin:partners", title: "Админ · партнёры", zone: "admin", adminView: "partners" },
  { n: 40, id: "admin:clients", title: "Админ · клиенты", zone: "admin", adminView: "clients" },
  { n: 41, id: "admin:team", title: "Админ · команда", zone: "admin", adminView: "team" },
  { n: 42, id: "admin:tasks", title: "Админ · задачи", zone: "admin", adminView: "tasks" },
  { n: 43, id: "admin:analytics", title: "Админ · аналитика", zone: "admin", adminView: "analytics" },
  { n: 44, id: "admin:results", title: "Админ · результаты", zone: "admin", adminView: "results" },
  { n: 45, id: "admin:notifications", title: "Админ · уведомления", zone: "admin", adminView: "notifications" },
  { n: 46, id: "admin:settings", title: "Админ · настройки", zone: "admin", adminView: "settings" },
  { n: 47, id: "partner:registration", title: "Партнёр · регистрация и вход", zone: "partner", partnerMode: "registration" },
  { n: 48, id: "partner:specialist:home", title: "С-1 · Кабинет специалиста · объект под ключ · главная", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home" },
  { n: 49, id: "partner:specialist:partners", title: "Кабинет специалиста · партнёры", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "partners" },
  { n: 50, id: "partner:specialist:recommendations", title: "Кабинет специалиста · сертификаты", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "recommendations" },
  { n: 51, id: "partner:specialist:procurement", title: "Кабинет специалиста · закупки (R2)", zone: "partner", r2: true, partnerRole: "specialist", partnerSection: "procurement" },
  { n: 52, id: "partner:specialist:care", title: "Кабинет специалиста · забота (R2)", zone: "partner", r2: true, partnerRole: "specialist", partnerSection: "care" },
  { n: 53, id: "partner:specialist:profile", title: "Кабинет специалиста · профиль", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "profile" },
  { n: 54, id: "partner:store:home", title: "Кабинет магазина · главная", zone: "partner", r2: false, partnerRole: "store", partnerSection: "home" },
  { n: 55, id: "partner:store:recommendations", title: "Кабинет магазина · сертификаты", zone: "partner", r2: false, partnerRole: "store", partnerSection: "recommendations" },
  { n: 56, id: "partner:store:partners", title: "Кабинет магазина · партнёры", zone: "partner", r2: false, partnerRole: "store", partnerSection: "partners" },
  { n: 57, id: "partner:store:procurement", title: "Кабинет магазина · закупки (R2)", zone: "partner", r2: true, partnerRole: "store", partnerSection: "procurement" },
  { n: 58, id: "partner:store:care", title: "Кабинет магазина · забота (R2)", zone: "partner", r2: true, partnerRole: "store", partnerSection: "care" },
  { n: 59, id: "partner:store:profile", title: "Кабинет магазина · профиль", zone: "partner", r2: false, partnerRole: "store", partnerSection: "profile" },
  { n: 60, id: "partner:company:home", title: "Кабинет компании · главная", zone: "partner", r2: false, partnerRole: "company", partnerSection: "home" },
  { n: 61, id: "partner:company:recommendations", title: "Кабинет компании · сертификаты", zone: "partner", r2: false, partnerRole: "company", partnerSection: "recommendations" },
  { n: 62, id: "partner:company:partners", title: "Кабинет компании · партнёры", zone: "partner", r2: false, partnerRole: "company", partnerSection: "partners" },
  { n: 63, id: "partner:company:team", title: "Кабинет компании · сотрудники", zone: "partner", r2: false, partnerRole: "company", partnerSection: "team" },
  { n: 64, id: "partner:company:procurement", title: "Кабинет компании · закупки (R2)", zone: "partner", r2: true, partnerRole: "company", partnerSection: "procurement" },
  { n: 65, id: "partner:company:care", title: "Кабинет компании · забота (R2)", zone: "partner", r2: true, partnerRole: "company", partnerSection: "care" },
  { n: 66, id: "partner:company:profile", title: "Кабинет компании · профиль", zone: "partner", r2: false, partnerRole: "company", partnerSection: "profile" },
  { n: 67, id: "partner:agent:home", title: "Кабинет агента · главная", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "home" },
  { n: 68, id: "partner:agent:partners", title: "Кабинет агента · партнёры", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "partners" },
  { n: 69, id: "partner:agent:recommendations", title: "Кабинет агента · сертификаты", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "recommendations" },
  { n: 70, id: "partner:agent:procurement", title: "Кабинет агента · закупки (R2)", zone: "partner", r2: true, partnerRole: "agent", partnerSection: "procurement" },
  { n: 71, id: "partner:agent:care", title: "Кабинет агента · забота (R2)", zone: "partner", r2: true, partnerRole: "agent", partnerSection: "care" },
  { n: 72, id: "partner:agent:profile", title: "Кабинет агента · профиль", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "profile" },
  { n: 73, id: "partner:employee:home", title: "Кабинет сотрудника · главная", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "home" },
  { n: 74, id: "partner:employee:partners", title: "Кабинет сотрудника · партнёры", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "partners", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя." },
  { n: 75, id: "partner:employee:team", title: "Кабинет сотрудника · сотрудники", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "team", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя." },
  { n: 76, id: "partner:employee:procurement", title: "Кабинет сотрудника · закупки (R2)", zone: "partner", r2: true, partnerRole: "employee", partnerSection: "procurement", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя." },
  { n: 77, id: "partner:employee:care", title: "Кабинет сотрудника · забота (R2)", zone: "partner", r2: true, partnerRole: "employee", partnerSection: "care", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя." },
  { n: 78, id: "partner:employee:profile", title: "Кабинет сотрудника · профиль", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "profile" },
  { n: 79, id: "partner:specialist:clients-list", title: "Кабинет специалиста · Клиенты", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "list" },
  { n: 80, id: "partner:specialist:clients-detail", title: "Кабинет специалиста · Обращение", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "detail", tocOpen: "Раздел «Клиенты» → строка обращения" },
  { n: 81, id: "partner:specialist:clients-scan", title: "Кабинет специалиста · Сканировать сертификат", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "scan", tocOpen: "«Клиенты» или «Сканер» → «Сканировать сертификат»" },
  { n: 82, id: "partner:specialist:clients-manual", title: "Кабинет специалиста · Добавить клиента", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "manual", tocOpen: "«Клиенты» → «Добавить клиента»" },
  { n: 83, id: "partner:specialist:clients-settings", title: "Кабинет специалиста · Этапы и причины", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "settings", tocOpen: "«Клиенты» → «Этапы и причины»" },
  { n: 84, id: "partner:specialist:clients-purchase", title: "Кабинет специалиста · Покупка", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "purchase", tocOpen: "Карточка обращения → покупка" },
  { n: 85, id: "partner:specialist:clients-analytics", title: "Кабинет специалиста · Аналитика", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "analytics", tocOpen: "«Клиенты» → «Аналитика»" },
  { n: 86, id: "partner:specialist:clients-observer-partner", title: "Кабинет специалиста · Клиенты у партнёра", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "observer-partner", tocOpen: "Вкладка «Мои клиенты у партнёров» → партнёр" },
  { n: 87, id: "partner:specialist:clients-observer-client", title: "Кабинет специалиста · Статус направления", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "clients", clientAppealsView: "observer-client", tocOpen: "Список направлений → клиент" },
  { n: 88, id: "partner:store:clients-list", title: "Кабинет магазина · Клиенты", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "list" },
  { n: 89, id: "partner:store:clients-detail", title: "Кабинет магазина · Обращение", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "detail", tocOpen: "Раздел «Клиенты» → строка обращения" },
  { n: 90, id: "partner:store:clients-scan", title: "Кабинет магазина · Сканировать сертификат", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "scan", tocOpen: "«Клиенты» или «Сканер» → «Сканировать сертификат»" },
  { n: 91, id: "partner:store:clients-manual", title: "Кабинет магазина · Добавить клиента", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "manual", tocOpen: "«Клиенты» → «Добавить клиента»" },
  { n: 92, id: "partner:store:clients-settings", title: "Кабинет магазина · Этапы и причины", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "settings", tocOpen: "«Клиенты» → «Этапы и причины»" },
  { n: 93, id: "partner:store:clients-purchase", title: "Кабинет магазина · Покупка", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "purchase", tocOpen: "Карточка обращения → покупка" },
  { n: 94, id: "partner:store:clients-analytics", title: "Кабинет магазина · Аналитика", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "analytics", tocOpen: "«Клиенты» → «Аналитика»" },
  { n: 95, id: "partner:store:clients-observer-partner", title: "Кабинет магазина · Клиенты у партнёра", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "observer-partner", tocOpen: "Вкладка «Мои клиенты у партнёров» → партнёр" },
  { n: 96, id: "partner:store:clients-observer-client", title: "Кабинет магазина · Статус направления", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", clientAppealsView: "observer-client", tocOpen: "Список направлений → клиент" },
  { n: 97, id: "partner:company:clients-list", title: "Кабинет компании · Клиенты", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "list" },
  { n: 98, id: "partner:company:clients-detail", title: "Кабинет компании · Обращение", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "detail", tocOpen: "Раздел «Клиенты» → строка обращения" },
  { n: 99, id: "partner:company:clients-scan", title: "Кабинет компании · Сканировать сертификат", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "scan", tocOpen: "«Клиенты» или «Сканер» → «Сканировать сертификат»" },
  { n: 100, id: "partner:company:clients-manual", title: "Кабинет компании · Добавить клиента", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "manual", tocOpen: "«Клиенты» → «Добавить клиента»" },
  { n: 101, id: "partner:company:clients-settings", title: "Кабинет компании · Этапы и причины", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "settings", tocOpen: "«Клиенты» → «Этапы и причины»" },
  { n: 102, id: "partner:company:clients-purchase", title: "Кабинет компании · Покупка", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "purchase", tocOpen: "Карточка обращения → покупка" },
  { n: 103, id: "partner:company:clients-analytics", title: "Кабинет компании · Аналитика", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "analytics", tocOpen: "«Клиенты» → «Аналитика»" },
  { n: 104, id: "partner:company:clients-observer-partner", title: "Кабинет компании · Клиенты у партнёра", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "observer-partner", tocOpen: "Вкладка «Мои клиенты у партнёров» → партнёр" },
  { n: 105, id: "partner:company:clients-observer-client", title: "Кабинет компании · Статус направления", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", clientAppealsView: "observer-client", tocOpen: "Список направлений → клиент" },
  {
    n: 106,
    id: "partner:agent:clients-list",
    title: "Кабинет агента · Мои клиенты у партнёров",
    zone: "partner",
    r2: false,
    partnerRole: "agent",
    partnerSection: "clients",
    clientAppealsView: "list",
    tocOpen: "Единственный режим «Клиенты» для агента: список партнёров (read-only)",
  },
  {
    n: 107,
    id: "partner:agent:clients-detail",
    title: "Кабинет агента · Обращение",
    zone: "partner",
    r2: false,
    partnerRole: "agent",
    partnerSection: "clients",
    clientAppealsView: "detail",
    tocOpen: "У агента недоступно: только «Мои клиенты у партнёров» (стр. 106, 113–114)",
  },
  {
    n: 108,
    id: "partner:agent:clients-scan",
    title: "Кабинет агента · Сканировать сертификат",
    zone: "partner",
    r2: false,
    partnerRole: "agent",
    partnerSection: "clients",
    clientAppealsView: "scan",
    tocOpen: "У агента недоступно: только «Мои клиенты у партнёров» (стр. 106, 113–114)",
  },
  {
    n: 109,
    id: "partner:agent:clients-manual",
    title: "Кабинет агента · Добавить клиента",
    zone: "partner",
    r2: false,
    partnerRole: "agent",
    partnerSection: "clients",
    clientAppealsView: "manual",
    tocOpen: "У агента недоступно: только «Мои клиенты у партнёров» (стр. 106, 113–114)",
  },
  {
    n: 110,
    id: "partner:agent:clients-settings",
    title: "Кабинет агента · Этапы и причины",
    zone: "partner",
    r2: false,
    partnerRole: "agent",
    partnerSection: "clients",
    clientAppealsView: "settings",
    tocOpen: "У агента недоступно: только «Мои клиенты у партнёров» (стр. 106, 113–114)",
  },
  {
    n: 111,
    id: "partner:agent:clients-purchase",
    title: "Кабинет агента · Покупка",
    zone: "partner",
    r2: false,
    partnerRole: "agent",
    partnerSection: "clients",
    clientAppealsView: "purchase",
    tocOpen: "У агента недоступно: только «Мои клиенты у партнёров» (стр. 106, 113–114)",
  },
  {
    n: 112,
    id: "partner:agent:clients-analytics",
    title: "Кабинет агента · Аналитика",
    zone: "partner",
    r2: false,
    partnerRole: "agent",
    partnerSection: "clients",
    clientAppealsView: "analytics",
    tocOpen: "У агента недоступно: только «Мои клиенты у партнёров» (стр. 106, 113–114)",
  },
  { n: 113, id: "partner:agent:clients-observer-partner", title: "Кабинет агента · Клиенты у партнёра", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "clients", clientAppealsView: "observer-partner", tocOpen: "Вкладка «Мои клиенты у партнёров» → партнёр" },
  { n: 114, id: "partner:agent:clients-observer-client", title: "Кабинет агента · Статус направления", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "clients", clientAppealsView: "observer-client", tocOpen: "Список направлений → клиент" },
  { n: 115, id: "partner:employee:clients-list", title: "Кабинет сотрудника · Клиенты", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "list", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя." },
  { n: 116, id: "partner:employee:clients-detail", title: "Кабинет сотрудника · Обращение", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "detail", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. Раздел «Клиенты» → строка обращения" },
  { n: 117, id: "partner:employee:clients-scan", title: "Кабинет сотрудника · Сканировать сертификат", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "scan", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. «Клиенты» или «Сканер» → «Сканировать сертификат»" },
  { n: 118, id: "partner:employee:clients-manual", title: "Кабинет сотрудника · Добавить клиента", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "manual", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. «Клиенты» → «Добавить клиента»" },
  { n: 119, id: "partner:employee:clients-settings", title: "Кабинет сотрудника · Этапы и причины", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "settings", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. «Клиенты» → «Этапы и причины»" },
  { n: 120, id: "partner:employee:clients-purchase", title: "Кабинет сотрудника · Покупка", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "purchase", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. Карточка обращения → покупка" },
  { n: 121, id: "partner:employee:clients-analytics", title: "Кабинет сотрудника · Аналитика", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "analytics", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. «Клиенты» → «Аналитика»" },
  { n: 122, id: "partner:employee:clients-observer-partner", title: "Кабинет сотрудника · Клиенты у партнёра", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "observer-partner", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. Вкладка «Мои клиенты у партнёров» → партнёр" },
  { n: 123, id: "partner:employee:clients-observer-client", title: "Кабинет сотрудника · Статус направления", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "clients", clientAppealsView: "observer-client", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. Список направлений → клиент" },
  { n: 124, id: "partner:store:settlements-accruals", title: "Кабинет магазина · кошелёк · Взаиморасчёты (обзор)", zone: "partner", r2: false, partnerRole: "store", partnerSection: "settlements", walletTemplate: "accruals" },
  { n: 125, id: "partner:store:settlements-requisites", title: "Кабинет магазина · кошелёк · Реквизиты", zone: "partner", r2: false, partnerRole: "store", partnerSection: "settlements", walletTemplate: "requisites", tocOpen: "Кошелёк → вкладка «Реквизиты»" },
  { n: 126, id: "partner:store:settlements-master-ledger", title: "Кабинет магазина · кошелёк · Реестр и сверка", zone: "partner", r2: false, partnerRole: "store", partnerSection: "settlements", walletTemplate: "master-ledger", tocOpen: "Кошелёк → «Реестр, сверка и Excel»" },
  { n: 127, id: "partner:company:settlements-accruals", title: "Кабинет компании · кошелёк · Взаиморасчёты (обзор)", zone: "partner", r2: false, partnerRole: "company", partnerSection: "settlements", walletTemplate: "accruals" },
  { n: 128, id: "partner:company:settlements-requisites", title: "Кабинет компании · кошелёк · Реквизиты", zone: "partner", r2: false, partnerRole: "company", partnerSection: "settlements", walletTemplate: "requisites", tocOpen: "Кошелёк → вкладка «Реквизиты»" },
  { n: 129, id: "partner:company:settlements-master-ledger", title: "Кабинет компании · кошелёк · Реестр и сверка", zone: "partner", r2: false, partnerRole: "company", partnerSection: "settlements", walletTemplate: "master-ledger", tocOpen: "Кошелёк → «Реестр, сверка и Excel»" },
  { n: 130, id: "partner:employee:settlements-accruals", title: "Кабинет сотрудника · кошелёк · Взаиморасчёты (обзор)", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "settlements", walletTemplate: "accruals", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя." },
  { n: 131, id: "partner:employee:settlements-requisites", title: "Кабинет сотрудника · кошелёк · Реквизиты", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "settlements", walletTemplate: "requisites", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. Кошелёк → вкладка «Реквизиты»" },
  { n: 132, id: "partner:employee:settlements-master-ledger", title: "Кабинет сотрудника · кошелёк · Реестр и сверка", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "settlements", walletTemplate: "master-ledger", tocOpen: "В базовом ЛК сотрудника только «Главная» и «Профиль»; экран по демо-правам работодателя. Кошелёк → «Реестр, сверка и Excel»" },
  { n: 133, id: "partner:agent:bonus-accruals", title: "Кабинет агента · кошелёк · Взаиморасчёты (обзор)", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "bonus", walletTemplate: "accruals" },
  { n: 134, id: "partner:agent:bonus-requisites", title: "Кабинет агента · кошелёк · Реквизиты", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "bonus", walletTemplate: "requisites", tocOpen: "Кошелёк → вкладка «Реквизиты»" },
  { n: 135, id: "partner:agent:bonus-agent-registry", title: "Кабинет агента · кошелёк · Реестр начислений агента", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "bonus", walletTemplate: "agent-registry", tocOpen: "Кошелёк агента → «Реестр начислений агента»" },
  { n: 136, id: "partner:specialist:bonus-accruals", title: "Кабинет специалиста · кошелёк · Взаиморасчёты (обзор)", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "bonus", walletTemplate: "accruals" },
  { n: 137, id: "partner:specialist:bonus-requisites", title: "Кабинет специалиста · кошелёк · Реквизиты", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "bonus", walletTemplate: "requisites", tocOpen: "Кошелёк → вкладка «Реквизиты»" },
  { n: 138, id: "partner:legacy", title: "Партнёр · legacy", zone: "standalone", rel: "partner/legacy.html" },
  {
    n: 139,
    id: "partner:certificate-guest",
    title: "Гостевой сертификат",
    zone: "standalone",
    rel: "partner/certificate.html",
    cabinetEmbed: true,
  },
  {
    n: 140,
    id: "partner:recommendation-guest",
    title: "Гостевая рекомендация",
    zone: "standalone",
    rel: "partner/recommendation.html",
    cabinetEmbed: true,
  },
  {
    n: 141,
    id: "partner:assignment-guest",
    title: "Поручение исполнителю",
    zone: "standalone",
    rel: "partner/assignment.html",
    r2: true,
    tocOpen: "В R1 скрыто. В R2 — Клиенты → Объекты и поручения → выбранный объект → 141",
  },
  {
    n: 142,
    id: "partner:observer-guest",
    title: "Наблюдение за объектом",
    zone: "standalone",
    rel: "partner/observer.html",
    r2: true,
    tocOpen: "В R1 скрыто. В R2 — Клиенты → Объекты и поручения → выбранный объект → 142",
  },
  {
    n: 143,
    id: "partner:cooperation-detail",
    title: "Деталь сотрудничества",
    zone: "standalone",
    rel: "partner/partner-cooperation-detail.html",
    cabinetEmbed: true,
  },
  {
    n: 144,
    id: "partner:purchase-detail",
    title: "Деталь покупки",
    zone: "standalone",
    rel: "partner/partner-purchase-detail.html",
    cabinetEmbed: true,
  },
  {
    n: 145,
    id: "partner:reward-receipt",
    title: "Квитанция вознаграждения",
    zone: "standalone",
    rel: "partner/partner-reward-receipt.html",
    cabinetEmbed: true,
  },
  {
    n: 146,
    id: "partner:scan-transaction",
    title: "Сканер · эталон",
    zone: "standalone",
    rel: "partner/partner-scan-transaction.html",
    cabinetEmbed: true,
  },
  {
    n: 147,
    id: "partner:wallet-history",
    title: "История кошелька",
    zone: "standalone",
    rel: "partner/partner-wallet-history.html",
    cabinetEmbed: true,
  },
  {
    n: 148,
    id: "partner:invitation-links",
    title: "Партнёры · ссылки-приглашения",
    zone: "standalone",
    cabinetEmbed: true,
  },
  {
    n: 149,
    id: "partner:client-appeal-edit",
    title: "Клиенты · редактирование обращений",
    zone: "standalone",
    rel: "clients-edit-prototype/index.html",
  },
  { n: 150, id: "mini:home", title: "Мини-кабинет в ботах · главная", zone: "standalone", rel: "partner/mini-app/index.html", miniScreen: "home" },
  { n: 151, id: "mini:branch-pick", title: "Мини-кабинет в ботах · выбор филиала", zone: "standalone", rel: "partner/mini-app/index.html", miniScreen: "branch-pick" },
  { n: 152, id: "mini:scan", title: "Мини-кабинет в ботах · проверка QR", zone: "standalone", rel: "partner/mini-app/index.html", miniScreen: "scan", miniScreenPrefixes: ["card-info"] },
  { n: 153, id: "mini:cert-create", title: "Мини-кабинет в ботах · создание сертификата", zone: "standalone", rel: "partner/mini-app/index.html", miniScreen: "cert-create", miniScreenPrefixes: ["cert-"] },
  { n: 154, id: "mini:cert-ready", title: "Мини-кабинет в ботах · сертификат готов", zone: "standalone", rel: "partner/mini-app/index.html", miniScreen: "cert-ready" },
  { n: 155, id: "mini:invite", title: "Мини-кабинет в ботах · приглашение партнёра по ссылке", zone: "standalone", rel: "partner/mini-app/index.html", miniScreen: "invite", miniScreenPrefixes: ["invite-"] },
  { n: 156, id: "mini:wallet", title: "Мини-кабинет в ботах · кошелёк: мне должны / я должен", zone: "standalone", rel: "partner/mini-app/index.html", miniScreen: "wallet", miniScreenPrefixes: ["wallet-"] },
  { n: 157, id: "mini:full-cabinet", title: "Мини-кабинет в ботах · переход в полный кабинет", zone: "standalone", rel: "partner/mini-app/index.html", miniScreen: "full-cabinet" },
  { n: 158, id: "client:catalog-orders", title: "Клиент · мои заявки продавцам", zone: "client", clientPath: "catalog/orders", r2: false, tocOpen: "Список покупок → «Отправить продавцам» → «Мои заявки»" },
  { n: 159, id: "partner:store:goods", title: "Кабинет магазина · каталог товаров из 1С", zone: "partner", r2: false, partnerRole: "store", partnerSection: "goods" },
  { n: 160, id: "partner:company:goods", title: "Кабинет компании · каталог · товары из 1С", zone: "partner", r2: false, partnerRole: "company", partnerSection: "goods", goodsView: "items" },
  { n: 161, id: "partner:company:goods-model", title: "Кабинет компании · каталог · карточка модели", zone: "partner", r2: false, partnerRole: "company", partnerSection: "goods", goodsView: "model" },
  { n: 162, id: "partner:company:goods-orders", title: "Кабинет магазина и компании · Клиенты · обращения: сайт, мастер, сертификат, вручную", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", deskTab: "appeals" },
  { n: 163, id: "partner:company:goods-order", title: "Кабинет магазина и компании · Клиенты · обращение с сайта: заявка и расчёт", zone: "partner", r2: false, partnerRole: "company", partnerSection: "clients", deskTab: "appeals", deskOpen: '[data-ca-action="open:DEMO-REQ-S1039"]' },
  { n: 164, id: "partner:company:goods-exchange", title: "Кабинет компании · каталог · обмен с 1С", zone: "partner", r2: false, partnerRole: "company", partnerSection: "goods", goodsView: "exchange" },
  { n: 165, id: "partner:employee:goods", title: "Кабинет сотрудника · каталог товаров", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "goods", tocOpen: "Только при праве «Каталог» у сотрудника" },
  { n: 166, id: "partner:company:goods-site", title: "Кабинет компании · каталог · вид на сайте", zone: "partner", r2: false, partnerRole: "company", partnerSection: "goods", goodsView: "site" },
  { n: 167, id: "partner:company:goods-suppliers", title: "Кабинет компании · каталог · поставщики", zone: "partner", r2: false, partnerRole: "company", partnerSection: "goods", goodsView: "suppliers" },
  { n: 168, id: "partner:company:goods-supplier", title: "Кабинет компании · каталог · каталог поставщика", zone: "partner", r2: false, partnerRole: "company", partnerSection: "goods", goodsView: "supplier" },
  { n: 169, id: "partner:company:goods-supplier-apply", title: "Кабинет компании · каталог · заявка на статус поставщика", zone: "partner", r2: false, partnerRole: "company", partnerSection: "goods", goodsView: "apply" },
  { n: 170, id: "admin:suppliers", title: "Админ · поставщики", zone: "admin", adminView: "suppliers" },
  { n: 171, id: "partner:specialist:routes", title: "Кабинет специалиста · Проекты", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "list" },
  { n: 172, id: "partner:specialist:routes-new", title: "Кабинет специалиста · Проекты · новый проект", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "new" },
  { n: 173, id: "partner:specialist:routes-overview", title: "Кабинет специалиста · Проект · обзор", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "overview" },
  { n: 174, id: "partner:specialist:routes-stages", title: "Кабинет специалиста · Проект · мои этапы", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "stages" },
  { n: 175, id: "partner:specialist:routes-stage", title: "Кабинет специалиста · Проект · этап", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "stage" },
  { n: 176, id: "partner:specialist:routes-calcs", title: "Кабинет специалиста · Проект · расчёты и смета", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "calcs" },
  { n: 177, id: "partner:specialist:routes-calc", title: "Кабинет специалиста · Проект · расчёт (калькулятор и свой расчёт)", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "calc" },
  { n: 178, id: "partner:specialist:routes-team", title: "Кабинет специалиста · Проект · команда", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "team" },
  { n: 179, id: "partner:specialist:routes-money", title: "Кабинет специалиста · Проект · деньги и фонд оплаты", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "money" },
  { n: 180, id: "partner:specialist:routes-files", title: "Кабинет специалиста · Проект · файлы", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "files" },
  { n: 181, id: "partner:specialist:routes-tasks", title: "Кабинет специалиста · Проекты · мои задачи", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "tasks" },
  { n: 182, id: "partner:specialist:routes-rates", title: "Кабинет специалиста · Проекты · мои расценки", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "rates" },
  { n: 183, id: "partner:company:routes", title: "Кабинет компании · Проекты", zone: "partner", r2: false, partnerRole: "company", partnerSection: "routes", routesView: "list" },
  { n: 184, id: "partner:specialist:routes-offer", title: "Кабинет специалиста · Проект · коммерческое предложение", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "offer" },
  { n: 185, id: "partner:specialist:routes-request", title: "Кабинет специалиста · Проект · заявка на материалы", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "request" },
  { n: 186, id: "partner:specialist:routes-buy", title: "Кабинет специалиста · Проект · покупки", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "buy" },
  { n: 187, id: "partner:specialist:routes-buys", title: "Кабинет специалиста · Проекты · покупки по всем проектам", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "buys" },
  { n: 188, id: "partner:specialist:routes-replies", title: "Кабинет специалиста · Проект · ответы продавцов на заявку", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "replies" },
  { n: 189, id: "partner:store:goods-mr", title: "Кабинет магазина и компании · Клиенты · обращение мастера: заявка на материалы", zone: "partner", r2: false, partnerRole: "store", partnerSection: "clients", deskTab: "appeals", deskOpen: '[data-ca-action="open:DEMO-REQ-M031"]' },
  { n: 190, id: "site:kp-public", title: "Сайт · коммерческое предложение по ссылке (для заказчика)", zone: "standalone", rel: "kp/index.html" },
  { n: 191, id: "site:project-public", title: "Сайт · ход ремонта по ссылке (для заказчика): принять этап, доп. работы", zone: "standalone", rel: "project/index.html" },
  { n: 192, id: "site:project-master", title: "Сайт · мои задачи по ссылке (для мастера без регистрации)", zone: "standalone", rel: "project/master.html" },
  { n: 193, id: "partner:specialist:orders-home", title: "С-2 · Кабинет специалиста · замер и монтаж изделия · главная (календарь заказов)", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", ordersView: "home" },
  { n: 194, id: "partner:specialist:orders-new", title: "Кабинет специалиста · Заказы · новый заказ", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", ordersView: "new" },
  { n: 195, id: "partner:specialist:orders-order", title: "Кабинет специалиста · Заказы · карточка заказа", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", ordersView: "order" },
  { n: 196, id: "partner:specialist:orders-totals", title: "Кабинет специалиста · Заказы · итоги (получил, отдал, осталось себе)", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", ordersView: "totals" },
  { n: 197, id: "partner:specialist:orders-mode", title: "Кабинет специалиста · Заказы · вопрос «Как вы работаете?»", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", ordersView: "mode" },
  { n: 198, id: "partner:specialist:orders-assign", title: "Кабинет специалиста · Заказы · входящее поручение от партнёра", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", ordersView: "assign" },
  { n: 199, id: "door-calc:measure", title: "Калькулятор дверей · шаг «Замер»: вид двери и поля для установки", zone: "standalone", rel: "door-calc/wizard.html", query: "?ctx=lk&as=inst&demo=1&step=2" },
  { n: 200, id: "door-calc:calc", title: "Калькулятор дверей · шаг «Расчёт»: товары, услуги, исполнитель и оплата", zone: "standalone", rel: "door-calc/wizard.html", query: "?ctx=lk&as=inst&mode=both&demo=1&step=4" },
  { n: 201, id: "door-calc:sheet", title: "Калькулятор дверей · лист установщика (документ для исполнителя)", zone: "standalone", rel: "door-calc/sheet.html" },
  { n: 203, id: "partner:store:install-rates", title: "Кабинет магазина · Установка · расценки на услуги (набор «Установка дверей»)", zone: "partner", r2: false, partnerRole: "store", partnerSection: "install", installView: "rates" },
  { n: 204, id: "partner:store:install-team", title: "Кабинет магазина · Установка · служба сервиса: исполнители и загрузка", zone: "partner", r2: false, partnerRole: "store", partnerSection: "install", installView: "team" },
  { n: 205, id: "partner:store:install-orders", title: "Кабинет магазина · Установка · заказы: календарь и фильтр по исполнителю", zone: "partner", r2: false, partnerRole: "store", partnerSection: "install", installView: "orders" },
  { n: 206, id: "partner:store:install-does", title: "Кабинет магазина · вопрос «Что вы делаете?»", zone: "partner", r2: false, partnerRole: "store", partnerSection: "install", installView: "does" },
  { n: 207, id: "partner:employee:install-assign", title: "Кабинет сотрудника · поручение на установку и своя оплата", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "install", installView: "assign" },
  { n: 208, id: "partner:store:install-order", title: "Кабинет магазина · Установка · карточка заказа: исполнитель и поручение", zone: "partner", r2: false, partnerRole: "store", partnerSection: "install", installView: "order" },
  { n: 209, id: "partner:specialist:orders-pipe", title: "Кабинет специалиста · Проекты мастера по дверям: заказы от замера до оплаты", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", ordersView: "pipe" },
  { n: 210, id: "admin:taxonomy", title: "Админ · справочник: заявки на свои варианты", zone: "admin", adminView: "taxonomy" },
  { n: 211, id: "client:calc-ceiling", title: "Клиент · калькулятор натяжных потолков", zone: "client", clientDemoHash: "#/calc/materials/ceiling", r2: false },
  { n: 212, id: "partner:specialist:calc", title: "Кабинет специалиста · Калькулятор ремонта", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "calc", calcTab: "calc" },
  { n: 213, id: "partner:specialist:calc-journal", title: "Кабинет специалиста · Калькулятор ремонта · мои расчёты", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "calc", calcTab: "journal" },
  { n: 214, id: "partner:company:calc", title: "Кабинет компании · Калькулятор ремонта", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "calc" },
  { n: 215, id: "partner:store:calc", title: "Кабинет магазина · Калькулятор ремонта", zone: "partner", r2: false, partnerRole: "store", partnerSection: "calc", calcTab: "calc" },
  { n: 216, id: "partner:agent:calc", title: "Кабинет агента · Калькулятор", zone: "partner", r2: false, partnerRole: "agent", partnerSection: "calc", calcTab: "calc", tocOpen: "У агента недоступно: раздела «Калькулятор» на этом этапе нет (решение 15.12.2026)" },
  { n: 217, id: "partner:employee:calc", title: "Кабинет сотрудника · Калькулятор ремонта", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "calc", calcTab: "calc" },
  /* Кабинеты по специализациям (16.12.2026). Код варианта не меняется: С-1 — стр. 48, С-2 — стр. 193. */
  { n: 218, id: "partner:specialist:cab-c3", title: "С-3 · Кабинет специалиста · работы на объекте · главная", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", cabCode: "c3" },
  { n: 219, id: "partner:specialist:cab-c4", title: "С-4 · Кабинет специалиста · проект и документы · главная", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", cabCode: "c4" },
  { n: 220, id: "partner:specialist:cab-c5", title: "С-5 · Кабинет специалиста · выезды и разовые услуги · главная", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "home", cabCode: "c5" },
  /* Кабинеты магазина и компании по специализациям. М-3, К-2, К-3 нарисованы для дверей. Номера 221 (К-1) и 226 (М-2) сняты: это общий кабинет роли, страницы 60 и 54 (решение 22.12.2026). */
  { n: 222, id: "partner:company:cab-k2", title: "К-2 · Кабинет компании · монтаж и сервис · служба установки дверей", zone: "partner", r2: false, partnerRole: "company", partnerSection: "home", cabCode: "k2" },
  { n: 223, id: "partner:company:cab-k3", title: "К-3 · Кабинет компании · производство на заказ · производство дверей", zone: "partner", r2: false, partnerRole: "company", partnerSection: "home", cabCode: "k3" },
  { n: 224, id: "partner:company:cab-k4", title: "К-4 · Кабинет компании · проектное бюро, студия · главная", zone: "partner", r2: false, partnerRole: "company", partnerSection: "home", cabCode: "k4" },
  { n: 225, id: "partner:store:clients-orders", title: "Кабинет магазина и компании · Калькулятор ремонта · заказы", zone: "partner", r2: false, partnerRole: "store", partnerSection: "calc", calcTab: "orders" },
  { n: 227, id: "partner:store:cab-m3", title: "М-3 · Кабинет магазина · под размер и под заказ · салон дверей", zone: "partner", r2: false, partnerRole: "store", partnerSection: "home", cabCode: "m3" },
  { n: 228, id: "partner:specialist:routes-people", title: "Кабинет специалиста · Проекты · команда: у кого какие проекты", zone: "partner", r2: false, partnerRole: "specialist", partnerSection: "routes", routesView: "people" },
  { n: 229, id: "partner:employee:routes", title: "Кабинет сотрудника · Проекты: порученные этапы", zone: "partner", r2: false, partnerRole: "employee", partnerSection: "routes", routesView: "list" },
  { n: 230, id: "site:object-public", title: "Сайт · страница объекта для заказчика (С-4, К-4): помещения, чертежи, комплектация, согласование", zone: "standalone", rel: "object/index.html" },
  { n: 231, id: "door-calc:doors", title: "Кабинет компании · Калькулятор дверей · шаг «Двери»: модель на весь объект и другая модель для проёма", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "calc", calcId: "doors", calcDemo: 3 },
  { n: 232, id: "partner:company:goods-pick", title: "Кабинет компании · каталог · выбор модели для расчёта дверей", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "calc", calcId: "doors", calcDemo: 3, calcAsk: true },
  { n: 233, id: "partner:company:clients-quotes", title: "Кабинет магазина и компании · Калькулятор ремонта · просчёты", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "quotes" },
  { n: 234, id: "partner:company:clients-buys", title: "Кабинет магазина и компании · Калькулятор ремонта · закупки", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "buys" },
  { n: 235, id: "partner:company:buy-seller-view", title: "Заявка продавцу · ответ продавца по ссылке", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "buys", calcOpen: '[data-testid^="ch-sv-open-"]' },
  { n: 236, id: "partner:company:goods-trim", title: "Кабинет компании · каталог · погонаж к дверям", zone: "partner", r2: false, partnerRole: "company", partnerSection: "goods", goodsView: "trim" },
  { n: 237, id: "door-calc:acc-pick", title: "Калькулятор дверей · расчёт: поиск погонажа и фурнитуры в каталоге", zone: "standalone", rel: "door-calc/wizard.html", query: "?ctx=lk&as=inst&mode=both&demo=1&step=4&ak=1" },
  { n: 238, id: "partner:company:calc-tasks", title: "Кабинет магазина и компании · Калькулятор ремонта · задания монтажникам", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "tasks" },
  { n: 239, id: "partner:company:calc-stats", title: "Кабинет магазина и компании · Калькулятор ремонта · сводка", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "stats" },
  { n: 240, id: "partner:company:calc-buy-merge", title: "Заявка продавцу · сборная из нескольких заказов и с нуля", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "buys", calcOpen: '[data-testid="cd-b-new"]' },
  { n: 241, id: "partner:company:calc-order-new", title: "Кабинет магазина и компании · Калькулятор ремонта · новый заказ без просчёта", zone: "partner", r2: false, partnerRole: "company", partnerSection: "calc", calcTab: "orders", calcOpen: '[data-testid="cd-o-new"]' },
];
// TOTAL 238 (номера 1–241; номер 202 снят: экран «Расчёт» убран 12.12.2026; 221 и 226 сняты: К-1 и М-2 — общий кабинет роли, 22.12.2026)
// 216 — служебная: у агента раздела «Калькулятор» на этом этапе нет (решение 15.12.2026)

/**
 * Статус страницы относительно кода на проде. Обновлять при каждом выпуске.
 * todo: на проде нет, нужно сделать. wip: пишет Cursor, не принято.
 * change: на проде есть, но прототип ушёл вперёд, нужна доработка.
 * na: служебная страница прототипа, в продукте её нет. Без записи: раздел есть на проде.
 */
const PAGE_STATUS_DATE = "25.12.2026";
const PAGE_STATUS_DEFS = {
  todo: { label: "Нужно сделать", tag: "Сделать" },
  wip: { label: "В работе", tag: "В работе" },
  change: { label: "Частично на проде", tag: "Частично на проде" },
  done: { label: "На проде", tag: "На проде" },
  na: { label: "Служебные", tag: "" },
};
const PAGE_STATUS_ORDER = ["todo", "wip", "change", "done"];
const R2_NOTE = "Релиз 2: в коде нет";
const SUPPLIER_NOTE = "П. 16 плана: бэкенд пишет Cursor (не принят), экраны не начаты";
const CALC_NOTE = "Сервис установки: услуги в калькуляторе дверей, на проде нет. Согласуется в прототипе (блок 2 «Калькулятор дверей»)";
const SERVICE_NOTE = "Сервис установки: служба сервиса магазина и компании, на проде нет. Согласуется в прототипе (блок 3 «Служба сервиса»)";
const INSTALL_NOTE = "Сервис установки: новый раздел, на проде нет. Согласуется в прототипе (блок 1 «Заказы»)";
const ROUTES_NOTE = "Проекты: новый раздел, на проде нет. Согласуется в прототипе, выпуск этапами М1–М5";
const ORDERS_NOTE = "Этап 2 каталога, заявки клиентов: в коде нет";
const FRESH_NOTE = "Раздел на проде. Согласовано 29.12.2026, на проде с 29.12.2026 (пометка и цифра на проде глазами не проверены): новым считается обращение в статусе «Новое обращение» без ответственного. Такие обращения стоят вверху списка с пометкой «Новое», их число показывает вкладка «Обращения». Пометка и цифра пропадают, когда назначен ответственный или сменён статус.";
const AGENT_NA_NOTE = "У агента раздел недоступен, отдельной страницы нет";
const PAGE_STATUS = {
  60: ["change", "Меню, главная плитками и заявки клиентов с сайта на проде (23.12). Под входом настоящего партнёра заявки не проверялись; в тестовом входе на проде загружаются"],
  54: ["change", "Меню, главная плитками и заявки клиентов с сайта на проде (23.12). Под входом настоящего партнёра заявки не проверялись; в тестовом входе на проде загружаются"],
  1: ["na", "Вход в прототип, в продукте такой страницы нет"],
  47: ["change", "Сервис установки, решение 11.12.2026: у специалиста шаг «Чем вы занимаетесь?» — выбор формата «Ремонт под ключ — от А до Я» и/или «Отдельные виды работ». Согласуется в прототипе"],
  48: ["change", "На проде с 21.12: главная С-1 с проектами и блоком «Сегодня»; вид с прототипом не совпадает полностью"],
  49: ["change", "Формат работы в витрине партнёров: метка «Под ключ · от А до Я», фильтр «Формат работы», поиск по работам, входящим в «под ключ», строка «Как работает» в профиле. Согласуется в прототипе"],
  18: ["change", "На проде общий каталог с фильтром «Продавец»; переключателя «Под ключ · Отдельные работы» нет"],
  19: ["change", "На проде блок «Где купить»; заявки продавцу нет"],
  21: ["todo", R2_NOTE],
  22: ["change", "Этап 2 каталога: «Отправить продавцам» и заявки"],
  23: ["change", "П. 15 и 18 плана: собственные фильтры продавца, ссылка на каталог продавца"],
  24: ["na", "Справочная страница прототипа"],
  25: ["todo", R2_NOTE],
  26: ["todo", R2_NOTE],
  36: ["na", "Номер зарезервирован"],
  42: ["todo", "Релиз 2: в кабинете администратора на проде раздела нет"],
  44: ["todo", "В кабинете администратора на проде раздела нет"],
  51: ["todo", R2_NOTE],
  52: ["todo", R2_NOTE],
  57: ["todo", R2_NOTE],
  58: ["todo", R2_NOTE],
  64: ["todo", R2_NOTE],
  65: ["todo", R2_NOTE],
  70: ["todo", R2_NOTE],
  71: ["todo", R2_NOTE],
  76: ["todo", R2_NOTE],
  77: ["todo", R2_NOTE],
  79: ["change", FRESH_NOTE],
  80: ["change", FRESH_NOTE],
  88: ["change", FRESH_NOTE],
  89: ["change", FRESH_NOTE],
  97: ["change", FRESH_NOTE],
  98: ["change", FRESH_NOTE],
  107: ["na", AGENT_NA_NOTE],
  108: ["na", AGENT_NA_NOTE],
  109: ["na", AGENT_NA_NOTE],
  110: ["na", AGENT_NA_NOTE],
  111: ["na", AGENT_NA_NOTE],
  112: ["na", AGENT_NA_NOTE],
  138: ["na", "Прежняя версия кабинета в прототипе"],
  141: ["todo", R2_NOTE],
  142: ["todo", R2_NOTE],
  158: ["todo", ORDERS_NOTE],
  159: ["change", "П. 8, 9 и 15 плана: маркер «ниже закупки», счётчики и фильтры по признакам, собственные фильтры. Товары без 1С, 28.12.2026: кнопки «Загрузить из файла» и «Добавить вручную» на пустом каталоге и над вкладками; добавленные товары стоят в обычном каталоге (решение 28.12). С 28.12.2026 на проде (под входом проверены кнопки, форма, шаблон и проверка файла; добавление товара на проде не выполнялось)"],
  160: ["change", "П. 8, 9 и 15 плана: маркер «ниже закупки», счётчики и фильтры по признакам, собственные фильтры. Товары без 1С, 28.12.2026: кнопки «Загрузить из файла» и «Добавить вручную» на пустом каталоге и над вкладками; добавленные товары стоят в обычном каталоге (решение 28.12). С 28.12.2026 на проде (под входом проверены кнопки, форма, шаблон и проверка файла; добавление товара на проде не выполнялось)"],
  161: ["change", "В прототипе в карточке двери есть кнопка «Рассчитать с этой дверью», а при выборе модели для расчёта — выбор цвета; размер берётся из замера. На проде этого нет, 24.12.2026."],
  162: ["todo", "Этап 2 каталога, заявки клиентов: в коде нет. На согласовании с 29.12.2026, в прототипе: заявка с сайта и заявка мастера приходят в «Обращения» со своим источником («Сайт», «Мастер»); отдельной вкладки «Заявки» нет. В карточке обращения — «Открыть заявку» (товары, переписка, ответ) и блок «Расчёты» с кнопкой «Посчитать»: клиент и источник переходят в расчёт. В коде и на проде заявки по-прежнему во вкладке «Заявки»."],
  163: ["todo", "Этап 2 каталога, заявки клиентов: в коде нет. На согласовании с 29.12.2026, в прототипе: заявка с сайта и заявка мастера приходят в «Обращения» со своим источником («Сайт», «Мастер»); отдельной вкладки «Заявки» нет. В карточке обращения — «Открыть заявку» (товары, переписка, ответ) и блок «Расчёты» с кнопкой «Посчитать»: клиент и источник переходят в расчёт. В коде и на проде заявки по-прежнему во вкладке «Заявки»."],
  164: ["todo", "Обмен с 1С: вкладки в кабинете на проде нет"],
  165: ["change", "П. 9 плана: счётчики и фильтры по признакам"],
  166: ["change", "На проде есть вкладка «Вид на сайте» и страница каталога продавца; с прототипом не сверено"],
  167: ["change", "Экраны поставщиков есть в коде на проде (вкладка «Поставщики», заявка на статус); с прототипом не сверены, под входом не проверялись"],
  168: ["change", "Экраны поставщиков есть в коде на проде (вкладка «Поставщики», заявка на статус); с прототипом не сверены, под входом не проверялись"],
  169: ["change", "Экраны поставщиков есть в коде на проде (вкладка «Поставщики», заявка на статус); с прототипом не сверены, под входом не проверялись"],
  170: ["change", "Поставщики: в коде есть /admin/suppliers; полнота с прототипом не сверена"],
  171: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  172: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  173: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  174: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  175: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  176: ["change", "Проекты на проде; входа в раздел «Калькулятор» кабинета нет, самого раздела на проде нет"],
  177: ["change", "Проекты на проде; входа в раздел «Калькулятор» кабинета нет, самого раздела на проде нет"],
  178: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  179: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  180: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  181: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  182: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  183: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  184: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  185: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  186: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  187: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  188: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  189: ["change", "Выкачено 22–23.12: заявки на материалы у магазина в «Клиенты → Заявки», выбор продавцов RemCard у специалиста; под входом не проверялось На согласовании с 29.12.2026, в прототипе: заявка с сайта и заявка мастера приходят в «Обращения» со своим источником («Сайт», «Мастер»); отдельной вкладки «Заявки» нет. В карточке обращения — «Открыть заявку» (товары, переписка, ответ) и блок «Расчёты» с кнопкой «Посчитать»: клиент и источник переходят в расчёт. В коде и на проде заявки по-прежнему во вкладке «Заявки»."],
  190: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  191: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  192: ["done", "Проекты на проде (выкаты 15–21.12); построчно со страницей прототипа в этой пометке не сверялось"],
  193: ["change", "На проде частично (23.12: кнопка нового заказа, меню, главная, карточка заказа). Нет: замер и расчёт в заказе, расценки, поручения, «Требует внимания», календарь «Месяц» и «Список»"],
  194: ["change", "На проде с 23.12 страница нового заказа."],
  195: ["change", "На проде частично (23.12: кнопка нового заказа, меню, главная, карточка заказа). Нет: замер и расчёт в заказе, расценки, поручения, «Требует внимания», календарь «Месяц» и «Список»"],
  196: ["change", "На проде с 23.12 страница нового заказа."],
  197: ["todo", "Отдельного вопроса нет: вариант кабинета выбирается в профиле"],
  198: ["todo", INSTALL_NOTE],
  199: ["todo", CALC_NOTE],
  200: ["todo", CALC_NOTE],
  201: ["todo", CALC_NOTE],
  203: ["todo", SERVICE_NOTE],
  204: ["todo", SERVICE_NOTE],
  205: ["change", "На проде частично (23.12: доступ и меню, главная, карточка заказа, автовыбор варианта). Нет: замер и расчёт в заказе, расценки, исполнители и загрузка, «Требует внимания», календарь «Месяц» и «Список»"],
  206: ["todo", SERVICE_NOTE],
  207: ["todo", SERVICE_NOTE],
  208: ["change", "На проде частично (23.12: доступ и меню, главная, карточка заказа, автовыбор варианта). Нет: замер и расчёт в заказе, расценки, исполнители и загрузка, «Требует внимания», календарь «Месяц» и «Список»"],
  209: ["todo", "Сервис установки: «Проекты» мастера по дверям — его заказы по цепочке «замер → расчёт → монтаж → оплата»; на проде нет. Согласуется в прототипе"],
  210: ["change", "Свои варианты видов работ: в коде есть /admin/taxonomy с действиями «подтвердить, исправить, отклонить»; полнота с прототипом не сверена (в прототипе ещё «заменить на существующий пункт» и уведомления)"],
  211: ["todo", "Натяжные потолки, 15.12.2026: новый калькулятор (чертёж комнат, виды сметы, позиции из каталога поставщиков). В коде и на проде нет. Согласуется в прототипе"],
  212: ["todo", "Раздел «Калькулятор» в кабинете партнёра, 15.12.2026: тот же калькулятор, что на сайте, в режиме мастера; лента «Мои / Все», виды «Клиенту / Закупка / Монтажникам / Прибыль», кнопки «Клиенту», «Коллеге», «В проект», журнал «Мои расчёты». С 24.12.2026 калькулятор дверей на широком экране занимает одно окно: над ним одна строка (вкладки и лента калькуляторов), заголовок раздела, виды и панель итога появляются вместе с итогом; каждый шаг мастера умещается в окно без прокрутки страницы, «Далее» стоит и сверху рядом с «Назад», и снизу; итог разбит на вкладки «Товары / Услуги / По проёмам / Заказчик». На узком экране шаги идут лентой вниз, как раньше. В коде и на проде нет. Согласуется в прототипе. 29.12.2026 в прототипе, на согласовании: в виде «Монтажникам» кнопка «Задание монтажникам» открывает документ в фирменном стиле (шапка отправителя, знак RemCard, блок «Кому» с логотипом или инициалами исполнителя, работы с объёмом и оплатой, полоса RemCard внизу). В коде и на проде вида «Монтажникам» и задания нет. QR-код в КП, заявке продавцу и задании монтажникам (внизу справа от контактов, ведёт на страницу документа по ссылке): согласовано 29.12.2026, в прототипе; ссылка в прототипе условная; в заявке продавцу вместо адреса подпись «наведите камеру телефона» (решение 29.12.2026). В коде и на проде QR-кода в этих документах нет На согласовании с 29.12.2026, в прототипе: раздел в меню, на главной и в нижнем меню называется «Калькулятор ремонта»; если по профилю партнёра расчёт один — по направлению («Калькулятор дверей», «Калькулятор плитки»). В коде и на проде раздел называется «Калькулятор»."],
  213: ["todo", "Раздел «Калькулятор» в кабинете партнёра, 15.12.2026: тот же калькулятор, что на сайте, в режиме мастера; лента «Мои / Все», виды «Клиенту / Закупка / Монтажникам / Прибыль», кнопки «Клиенту», «Коллеге», «В проект», журнал «Мои расчёты». С 24.12.2026 калькулятор дверей на широком экране занимает одно окно: над ним одна строка (вкладки и лента калькуляторов), заголовок раздела, виды и панель итога появляются вместе с итогом; каждый шаг мастера умещается в окно без прокрутки страницы, «Далее» стоит и сверху рядом с «Назад», и снизу; итог разбит на вкладки «Товары / Услуги / По проёмам / Заказчик». На узком экране шаги идут лентой вниз, как раньше. В коде и на проде нет. Согласуется в прототипе. 29.12.2026 в прототипе, на согласовании: в виде «Монтажникам» кнопка «Задание монтажникам» открывает документ в фирменном стиле (шапка отправителя, знак RemCard, блок «Кому» с логотипом или инициалами исполнителя, работы с объёмом и оплатой, полоса RemCard внизу). В коде и на проде вида «Монтажникам» и задания нет. QR-код в КП, заявке продавцу и задании монтажникам (внизу справа от контактов, ведёт на страницу документа по ссылке): согласовано 29.12.2026, в прототипе; ссылка в прототипе условная; в заявке продавцу вместо адреса подпись «наведите камеру телефона» (решение 29.12.2026). В коде и на проде QR-кода в этих документах нет"],
  214: ["todo", "Раздел «Калькулятор» в кабинете партнёра, 15.12.2026: тот же калькулятор, что на сайте, в режиме мастера; лента «Мои / Все», виды «Клиенту / Закупка / Монтажникам / Прибыль», кнопки «Клиенту», «Коллеге», «В проект», журнал «Мои расчёты». С 24.12.2026 калькулятор дверей на широком экране занимает одно окно: над ним одна строка (вкладки и лента калькуляторов), заголовок раздела, виды и панель итога появляются вместе с итогом; каждый шаг мастера умещается в окно без прокрутки страницы, «Далее» стоит и сверху рядом с «Назад», и снизу; итог разбит на вкладки «Товары / Услуги / По проёмам / Заказчик». На узком экране шаги идут лентой вниз, как раньше. В коде и на проде нет. Согласуется в прототипе С 25.12.2026 в общем кабинете магазина и компании в нижней панели есть кнопка «В просчёты»: расчёт сохраняется в «Клиенты» → «Просчёты» (страница 233) и позже становится заказом (страница 225). Заявка продавцу из вида «Закупка» сохраняется в «Клиенты» → «Закупки» (страница 234). Продавец отвечает по ссылке ценами, наличием и счётом (страница 235). В документе «Заявка продавцу» у разделов «Заказчик» и «Ваши данные» есть кнопка «Скрыть»: данные клиента и свои данные убираются из заявки, остаются проёмы, позиции и количество; по умолчанию данные показаны. На телефоне картинка проёма помещается в экран целиком. С 27.12.2026 на проде: кнопка «В просчёты» в калькуляторе дверей (проверено под входом 27.12). С 27.12.2026 на проде также: черновик расчёта дверей сохраняется сам, вкладка «Мои расчёты», шаг «Расчёт готов» помещается на 360 px (черновик и «Мои расчёты» проверены под входом 27.12). С 28.12.2026 на проде: «Заявка продавцу», «Закупки» и страница продавца (путь до «Получена» проверен под входом 28.12). 28.12.2026 выкачено исправление (З-7): цена полотна из счёта продавца переносится в «Открыть расчёт», окно «Заявка продавцу» после копирования ссылки закрывается с сообщением; под входом проверены перенос цены и вид кнопки, копирование на проде не нажималось. 29.12.2026 в прототипе, на согласовании: в виде «Монтажникам» кнопка «Задание монтажникам» открывает документ в фирменном стиле (шапка отправителя, знак RemCard, блок «Кому» с логотипом или инициалами исполнителя, работы с объёмом и оплатой, полоса RemCard внизу). В коде и на проде вида «Монтажникам» и задания нет. QR-код в КП, заявке продавцу и задании монтажникам (внизу справа от контактов, ведёт на страницу документа по ссылке): согласовано 29.12.2026, в прототипе; ссылка в прототипе условная; в заявке продавцу вместо адреса подпись «наведите камеру телефона» (решение 29.12.2026). В коде и на проде QR-кода в этих документах нет На согласовании с 29.12.2026, в прототипе: раздел в меню, на главной и в нижнем меню называется «Калькулятор ремонта»; если по профилю партнёра расчёт один — по направлению («Калькулятор дверей», «Калькулятор плитки»). В коде и на проде раздел называется «Калькулятор»."],
  215: ["todo", "Раздел «Калькулятор» в кабинете партнёра, 15.12.2026: тот же калькулятор, что на сайте, в режиме мастера; лента «Мои / Все», виды «Клиенту / Закупка / Монтажникам / Прибыль», кнопки «Клиенту», «Коллеге», «В проект», журнал «Мои расчёты». С 24.12.2026 калькулятор дверей на широком экране занимает одно окно: над ним одна строка (вкладки и лента калькуляторов), заголовок раздела, виды и панель итога появляются вместе с итогом; каждый шаг мастера умещается в окно без прокрутки страницы, «Далее» стоит и сверху рядом с «Назад», и снизу; итог разбит на вкладки «Товары / Услуги / По проёмам / Заказчик». На узком экране шаги идут лентой вниз, как раньше. В коде и на проде нет. Согласуется в прототипе. 29.12.2026 в прототипе, на согласовании: в виде «Монтажникам» кнопка «Задание монтажникам» открывает документ в фирменном стиле (шапка отправителя, знак RemCard, блок «Кому» с логотипом или инициалами исполнителя, работы с объёмом и оплатой, полоса RemCard внизу). В коде и на проде вида «Монтажникам» и задания нет. QR-код в КП, заявке продавцу и задании монтажникам (внизу справа от контактов, ведёт на страницу документа по ссылке): согласовано 29.12.2026, в прототипе; ссылка в прототипе условная; в заявке продавцу вместо адреса подпись «наведите камеру телефона» (решение 29.12.2026). В коде и на проде QR-кода в этих документах нет На согласовании с 29.12.2026, в прототипе: раздел в меню, на главной и в нижнем меню называется «Калькулятор ремонта»; если по профилю партнёра расчёт один — по направлению («Калькулятор дверей», «Калькулятор плитки»). В коде и на проде раздел называется «Калькулятор»."],
  216: ["na", "У агента раздела «Калькулятор» на этом этапе нет (решение 15.12.2026), отдельной страницы нет"],
  217: ["todo", "Раздел «Калькулятор» в кабинете партнёра, 15.12.2026: тот же калькулятор, что на сайте, в режиме мастера; лента «Мои / Все», виды «Клиенту / Закупка / Монтажникам / Прибыль», кнопки «Клиенту», «Коллеге», «В проект», журнал «Мои расчёты». С 24.12.2026 калькулятор дверей на широком экране занимает одно окно: над ним одна строка (вкладки и лента калькуляторов), заголовок раздела, виды и панель итога появляются вместе с итогом; каждый шаг мастера умещается в окно без прокрутки страницы, «Далее» стоит и сверху рядом с «Назад», и снизу; итог разбит на вкладки «Товары / Услуги / По проёмам / Заказчик». На узком экране шаги идут лентой вниз, как раньше. В коде и на проде нет. Согласуется в прототипе. 29.12.2026 в прототипе, на согласовании: в виде «Монтажникам» кнопка «Задание монтажникам» открывает документ в фирменном стиле (шапка отправителя, знак RemCard, блок «Кому» с логотипом или инициалами исполнителя, работы с объёмом и оплатой, полоса RemCard внизу). В коде и на проде вида «Монтажникам» и задания нет. QR-код в КП, заявке продавцу и задании монтажникам (внизу справа от контактов, ведёт на страницу документа по ссылке): согласовано 29.12.2026, в прототипе; ссылка в прототипе условная; в заявке продавцу вместо адреса подпись «наведите камеру телефона» (решение 29.12.2026). В коде и на проде QR-кода в этих документах нет На согласовании с 29.12.2026, в прототипе: раздел в меню, на главной и в нижнем меню называется «Калькулятор ремонта»; если по профилю партнёра расчёт один — по направлению («Калькулятор дверей», «Калькулятор плитки»). В коде и на проде раздел называется «Калькулятор»."],
  218: ["change", "На проде частично (23.12: кнопка нового заказа, меню, главная, карточка заказа). Нет: замер и расчёт в заказе, расценки, поручения, «Требует внимания», календарь «Месяц» и «Список»"],
  219: ["change", "На проде частично (23.12: меню и кнопки). Заказа как объекта заказчика нет (на паузе до кастдева)"],
  220: ["change", "На проде частично (23.12: кнопка нового заказа, меню, главная, карточка заказа). Нет: замер и расчёт в заказе, расценки, поручения, «Требует внимания», календарь «Месяц» и «Список»"],
  222: ["change", "На проде частично (23.12: доступ и меню, главная, карточка заказа, автовыбор варианта). Нет: замер и расчёт в заказе, расценки, исполнители и загрузка, «Требует внимания», календарь «Месяц» и «Список»"],
  223: ["change", "На проде частично (23.12: доступ и меню, главная, карточка заказа, автовыбор варианта). Нет: замер и расчёт в заказе, расценки, исполнители и загрузка, «Требует внимания», календарь «Месяц» и «Список»"],
  224: ["todo", "К-4, 22.12.2026: кабинет проектного бюро и студии. Заказ — объект заказчика, как у С-4 (помещения, комплектация, файлы, согласование); у каждого заказа ответственный сотрудник, на главной — загрузка сотрудников. В коде и на проде нет. Нарисован в прототипе, ждёт согласования."],
  225: ["change", "На проде с 22–23.12: меню и главная плитками, заявки на материалы и клиентов с сайта. С 27.12.2026 на проде вкладки «Просчёты» и «Заказы» для просчётов по дверям («В заказ» и «Выполнен» проверены под входом 27.12). Нет: кнопка «Калькулятор». С 25.12.2026 в прототипе «Заказы» есть и у компании: заказ появляется из просчёта кнопкой «В заказ», получает номер, закрывается кнопкой «Выполнен»; строка открывает расчёт. Согласовано 28.12.2026, в прототипе: в расчёте, открытом из «Заказов», над вкладками кнопка «‹ Все заказы» — возвращает к списку заказов; на проде с 29.12.2026 (проверена под входом на компьютере). На согласовании с 29.12.2026, в прототипе: раздел разделён по-новому. В «Клиентах» остаются «Обращения» и «У партнёров»; просчёты, заказы, закупки, задания монтажникам и сводка — вкладки «Калькулятора». В списках галочки и действия с выбранными: состояние, ответственный, скачать, в архив, удалить (корзина на 30 дней; удаляет владелец и сотрудник с правом «Удаление»). В коде и на проде этого нет. На проде с 29.12.2026: кнопка «Новый заказ» во вкладке «Заказы» — заказ без просчёта (страница 241, пока без «Добавить расчёт»). На проде с 29.12.2026: «Расчёт», «Просчёты», «Заказы», «Закупки» — вкладки раздела «Калькулятор дверей» (проверено под входом на компьютере); в «Клиентах» этих вкладок нет, старые адреса открывают новое место. «Задания», «Сводка», групповые действия и корзина — только в прототипе."],
  227: ["change", "На проде частично (23.12: доступ и меню, главная, карточка заказа, автовыбор варианта). Нет: замер и расчёт в заказе, расценки, исполнители и загрузка, «Требует внимания», календарь «Месяц» и «Список»"],
  228: ["done", "На проде: «Команда» по проектам, все сотрудники партнёра (выкат 20.12)"],
  63: ["change", "Права «Создавать проекты», «Все проекты компании», «Цены и КП» и «Заказы» на проде с 28.12. «Заявки» пока только в прототипе"],
  59: ["change", "Права «Создавать проекты», «Все проекты компании», «Цены и КП» и «Заказы» на проде с 28.12. «Заявки» пока только в прототипе"],
  115: ["change", "Права «Создавать проекты», «Все проекты компании», «Цены и КП» и «Заказы» на проде с 28.12. «Заявки» пока только в прототипе"],
  66: ["change", "Права «Создавать проекты», «Все проекты компании», «Цены и КП» и «Заказы» на проде с 28.12. «Заявки» пока только в прототипе"],
  229: ["change", "Права «Создавать проекты», «Все проекты компании», «Цены и КП» и «Заказы» на проде с 28.12. «Заявки» пока только в прототипе"],
  230: ["todo", "С-4 и К-4, 22.12.2026: страница объекта по ссылке для заказчика. Помещения с визуализациями и чертежами, комплектация со сметой, файлы; заказчик согласует или пишет замечание. Наполняет страницу исполнитель в кабинете (С-4, К-4), в заказе. В коде и на проде нет. Нарисована в прототипе, ждёт согласования."],
  231: ["change", "Модель выбирают одну на весь объект, а у проёма, которому нужна другая, отмечают «Другая модель». Выбор идёт в разделе «Каталог» кабинета; размеры берутся из замера, модель без нужного размера выбрать нельзя. На проде с 25.12.2026 калькулятор дверей в кабинете берёт двери из каталога партнёра (их видят все действующие сотрудники), межкомнатные и входные показываются отдельно, на телефоне карточки умещаются в экран, PDF предложения выходит без шапки и меню кабинета, одна модель на расчёт; на шаге 3 коробка, добор, наличник, петли, ручка и замок выбираются из каталога партнёра (выкачено 25.12.2026, под входом не проверено). С 26.12.2026 на проде шаг замера, услуги в итоге и предложении и «Мои расценки» внутри калькулятора (под входом не проверено). С 26.12.2026 коробка, доборы и наличник подставляются из комплектов каталога по цвету и покрытию двери с ценой каждой позиции (под входом не проверено). С 26.12.2026 комплекты привязываются к дверям на вкладке погонажа (страница 236); по цвету и покрытию без привязки погонаж не подставляется. Остального на проде нет. С 27.12.2026 на проде: на шаге выбора модели поиск по названию, цвету и производителю и фильтры (производитель, покрытие, цена), а погонаж и фурнитура в расчёте выбираются на отдельном экране с поиском и фото (страница 237); под входом не проверено. Поиска по артикулу в коде нет. Нарисовано в прототипе 24.12.2026"],
  232: ["todo", "Каталог в режиме выбора модели для расчёта: на весь объект или другой для одного проёма. На экране одно действие — «Выбрать» у модели; рядом только поиск и кнопка «Фильтры», управление каталогом скрыто. Сверху модели, подходящие по размерам из замера всем проёмам; ниже серым — модели без нужного размера, с подписью, для какого проёма размера нет (для части проёмов такую модель можно выбрать, для всех — нельзя). Цвет выбирают в карточке модели. Ссылки «Вернуться в расчёт» и «Указать вручную». На проде такого режима нет. Нарисовано в прототипе 24.12.2026, ждёт согласования"],
  233: ["change", "Вкладка «Просчёты» раздела «Клиенты», 25.12.2026: расчёты для клиентов, которые ещё думают. Сюда попадает расчёт по кнопке «В просчёты» в калькуляторе и расчёт, отправленный клиенту. В строке клиент, что считали, сумма, состояние («Не отправлен», «Клиент думает», «Отказ») и действия «В заказ» и «Отказ»; строка открывает расчёт. «В заказ» переносит просчёт во вкладку «Заказы» с номером. С 27.12.2026 на проде для просчётов по дверям: сохранение из калькулятора, «В заказ», «Отказ», открытие расчёта (под входом 27.12 проверены сохранение и «В заказ»; «Отказ» и открытие расчёта не проверены). Нет: другие калькуляторы и отправка расчёта клиенту из этой вкладки С 27.12.2026 на проде в калькуляторе дверей вкладка «Мои расчёты»: «Все», «Черновики», «Просчёты», «Клиенту», «В работе»; черновики видит только автор. Нет: другие калькуляторы, «Коллеге», «От коллег», «В проект» (вкладка проверена под входом 27.12). С 28.12.2026 над списком и на пустом экране стоит кнопка «Новый расчёт». Она открывает калькулятор с начала; незаконченный расчёт остаётся черновиком в «Моих расчётах». Когда калькулятор у партнёра один, он открывается сразу, когда несколько — под кнопкой список. Кнопки «Калькулятор» в строке вкладок на этой вкладке нет. Строка «Незаконченные расчёты: N» (28.12.2026): видна на вкладке, когда в «Моих расчётах» есть черновики; стоит под фильтрами над списком, а на пустом экране над текстом; открывает «Мои расчёты» с фильтром «Черновики». Без черновиков строки нет. С 28.12.2026 на проде для калькулятора дверей: строка «Незаконченные расчёты: N» (проверена под входом 28.12) и кнопка «Новый расчёт». Исправлено и проверено на проде 28.12: кнопка открывает первый шаг, даже если в этой вкладке уже открывали расчёт. Список калькуляторов под кнопкой — только в прототипе. Согласовано 28.12.2026, в прототипе: в расчёте, открытом из «Просчётов», над вкладками кнопка «‹ Все просчёты» — возвращает к списку просчётов; на проде с 29.12.2026 (проверена под входом на компьютере). На согласовании с 29.12.2026, в прототипе: раздел разделён по-новому. В «Клиентах» остаются «Обращения» и «У партнёров»; просчёты, заказы, закупки, задания монтажникам и сводка — вкладки «Калькулятора». В списках галочки и действия с выбранными: состояние, ответственный, скачать, в архив, удалить (корзина на 30 дней; удаляет владелец и сотрудник с правом «Удаление»). В коде и на проде этого нет. На проде с 29.12.2026: «Расчёт», «Просчёты», «Заказы», «Закупки» — вкладки раздела «Калькулятор дверей» (проверено под входом на компьютере); в «Клиентах» этих вкладок нет, старые адреса открывают новое место. «Задания», «Сводка», групповые действия и корзина — только в прототипе."],
  234: ["todo", "Вкладка «Закупки» раздела «Клиенты», 25.12.2026: все заявки продавцам из вида «Закупка» калькулятора. Отбор по продавцу и по состоянию. Состояния: «Не отправлена», «Ждёт счёта», «Счёт выставлен», «Оплачена», «Отгружена», «Получена», «Отменена» — те же шаги, что у заказа поставщику в каталоге. Строка открывает карточку заявки: позиции, после ответа продавца — его цены, наличие, срок и счёт, одно следующее действие («Оплачена», «Получена») и «Открыть расчёт». Счёт и отгрузку ставит продавец на своей странице по ссылке (страница 235). Видит только владелец кабинета. С 28.12.2026 на проде; путь до «Получена» проверен под входом 28.12. 28.12.2026 выкачено исправление (З-7): цена полотна из счёта продавца переносится в «Открыть расчёт», окно «Заявка продавцу» после копирования ссылки закрывается с сообщением; под входом проверены перенос цены и вид кнопки, копирование на проде не нажималось. Согласовано 28.12.2026, в прототипе: в расчёте, открытом из карточки заявки кнопкой «Открыть расчёт», над вкладками кнопка «‹ Все закупки» — возвращает к списку закупок; в коде и на проде кнопки нет (в самой карточке заявки на проде есть «← К закупкам»). Согласовано 29.12.2026, в прототипе: бланк «Заявка продавцу» в фирменном виде — в шапке логотип отправителя (или плитка с инициалами) и знак RemCard, в блоке «Кому» логотип продавца (у продавца из RemCard — его знак, у вписанного от руки — инициалы), внизу полоса «Заявка составлена в RemCard»; если свои данные скрыты, знак RemCard стоит в шапке слева. В окне «Заявка продавцу» под полем — продавцы RemCard, нажатие подставляет имя. На проде с 29.12.2026: шапка, знак RemCard, плитка с инициалами продавца в блоке «Кому» и полоса внизу; логотипов продавцов RemCard и списка продавцов под полем в коде и на проде нет. Решение 29.12.2026: ссылка на заявку готовится сразу (QR-код в документе работает всегда), а «Отправлена» заявка становится, когда скопирована ссылка или продавец открыл страницу по ссылке; на проде с 29.12.2026 (проверено на живой заявке); в окне кабинета ссылка по-прежнему показывается после «Скопировать ссылку». На согласовании с 29.12.2026, в прототипе: раздел разделён по-новому. В «Клиентах» остаются «Обращения» и «У партнёров»; просчёты, заказы, закупки, задания монтажникам и сводка — вкладки «Калькулятора». В списках галочки и действия с выбранными: состояние, ответственный, скачать, в архив, удалить (корзина на 30 дней; удаляет владелец и сотрудник с правом «Удаление»). В коде и на проде этого нет. На проде с 29.12.2026: «Расчёт», «Просчёты», «Заказы», «Закупки» — вкладки раздела «Калькулятор дверей» (проверено под входом на компьютере); в «Клиентах» этих вкладок нет, старые адреса открывают новое место. «Задания», «Сводка», групповые действия и корзина — только в прототипе. С 29.12.2026 на проде в документе заявки продавцу есть QR-код (на проде глазами не проверен)."],
  235: ["todo", "Страница продавца по ссылке из заявки, 25.12.2026 (в прототипе открывается окном поверх кабинета покупателя, кнопки «Ответ (демо)» и «Как видит продавец (демо)»). Вход не нужен. Продавец видит позиции и количество без цен покупателя, ставит цену и наличие («В наличии», «Под заказ», «Нет») по каждой позиции, срок поставки, прикладывает счёт и отправляет ответ; без счёта ответ не уходит. У покупателя заявка переходит в «Счёт выставлен» с суммой продавца, счёт открывается из карточки; цены продавца становятся закупочными в расчёте, если он открыт в калькуляторе. После оплаты продавец на той же странице отмечает «Отгружено». Не нарисовано: частичная поставка, отказ продавца от всей заявки, настоящий файл счёта (в продукте файл счёта настоящий). С 28.12.2026 на проде; путь до «Получена» проверен под входом 28.12. 28.12.2026 выкачено исправление (З-7): цена полотна из счёта продавца переносится в «Открыть расчёт», окно «Заявка продавцу» после копирования ссылки закрывается с сообщением; под входом проверены перенос цены и вид кнопки, копирование на проде не нажималось. Решение 29.12.2026: ссылка на заявку готовится сразу (QR-код в документе работает всегда), а «Отправлена» заявка становится, когда скопирована ссылка или продавец открыл страницу по ссылке; на проде с 29.12.2026 (проверено на живой заявке); в окне кабинета ссылка по-прежнему показывается после «Скопировать ссылку». На согласовании с 29.12.2026, в прототипе: раздел разделён по-новому. В «Клиентах» остаются «Обращения» и «У партнёров»; просчёты, заказы, закупки, задания монтажникам и сводка — вкладки «Калькулятора». В списках галочки и действия с выбранными: состояние, ответственный, скачать, в архив, удалить (корзина на 30 дней; удаляет владелец и сотрудник с правом «Удаление»). В коде и на проде этого нет."],
  236: ["change", "Погонаж к дверям, 26.12.2026: комплекты погонажа партнёр привязывает к моделям и цветам дверей; названия папок 1С могут быть любыми. Согласовано 26.12. С 26.12.2026 на проде: путь папок из обмена с 1С, вкладка комплектов в кабинете и подбор по привязанным комплектам (под входом не проверено; пути папок заполняются со следующего обмена, на настоящей выгрузке 1С не проверено). С 27.12.2026 на проде: загрузка выгрузки 1С файлами и погонаж из «Комплектующих» (под входом не проверено; в выгрузке нет фото, двери без фото не видны без «Показывать без фото»)"],
  237: ["done", "27.12.2026: если коробка, добор, наличник или фурнитура не подобрались к двери сами, в расчёте сверху видно «Не подобрано: N позиций» и кнопка «Подобрать» — экран поиска по каталогу открывается по очереди для каждой такой позиции. У любой строки есть «Найти в каталоге» или «Заменить». В поиске: строка «Название, цвет или размер», сначала позиции, похожие по цвету двери, переключатель «Весь каталог», «Нет в каталоге» — цену вписывают в расчёте. В списке у каждой позиции фото из каталога; у позиции без фото — заглушка того же размера. Согласовано 27.12.2026 и с 27.12.2026 на проде (фото из каталога, выбор из строки и подбор подряд); под входом не проверено"],
  238: ["todo", "На согласовании с 29.12.2026, в прототипе: вкладка «Задания» раздела «Калькулятор» — задания монтажникам. Задание появляется из расчёта (вид «Монтажникам» → «Задание монтажникам») или создаётся с нуля кнопкой «Новое задание»: исполнитель, работы, объём, оплата, по желанию заказ. Состояния: «Не назначено», «В работе», «Выполнено». Строка открывает карточку: работы, оплата, «Открыть задание» (бланк) и «Скопировать ссылку». Видит только владелец кабинета. В коде и на проде нет."],
  239: ["todo", "На согласовании с 29.12.2026, в прототипе: вкладка «Сводка» раздела «Калькулятор». Путь «Обращения → Просчёты → Заказы» с долями перехода, сколько сделано КП, заявок продавцам и заданий монтажникам, таблицы по источникам обращений и по сотрудникам; отбор по периоду. Записи из корзины не считаются. Видит только владелец кабинета. В коде и на проде нет."],
  240: ["todo", "На согласовании с 29.12.2026, в прототипе: «Новая заявка» во вкладке «Закупки». «Из заказов и просчётов» — отметить несколько, позиции раскладываются по продавцам, одинаковые складываются в одну строку; у покупателя по строке видно, сколько в какой заказ, продавец видит только общее количество. «С нуля» — продавец и позиции вручную или из каталога, по желанию заказ. Неотправленные заявки одному продавцу можно объединить галочками. В коде и на проде нет."],
  241: ["change", "На проде с 29.12.2026: «Новый заказ», короткая форма и карточка заказа без расчёта с «Изменить» и «Выполнен» (под входом проверены кнопка и форма; заказ не создавался). Нет на проде: «Добавить расчёт». В прототипе: «Новый заказ» во вкладке «Заказы» — заказ без просчёта. Короткая форма: клиент, телефон, что делаем, сумма (сумму можно указать позже); нужен клиент или телефон и «что делаем». Заказ получает номер и помету «без расчёта», открывается карточкой: «Изменить», «Выполнен», «Добавить расчёт». «Добавить расчёт» открывает калькулятор, кнопка «В заказ №» возвращает итог в заказ — сумма заказа становится суммой расчёта, дальше доступны КП, заявка продавцу и задание. Кнопку видят владелец и сотрудник с правом «Заказы». В «Сводке» такие заказы считаются в «Заказах» отдельной строкой и не входят в долю перехода из просчётов; «Сводка» только в прототипе."],
};
for (const p of PAGE_DEFS) {
  const st = PAGE_STATUS[p.n];
  p.status = st ? st[0] : "done";
  p.statusNote = st ? st[1] : "";
}


(function protoPageNumbering() {
  if (typeof window === "undefined" || window.__protoPageNumberingBooted) return;
  window.__protoPageNumberingBooted = true;

  const UI_MARK = "data-proto-page-ui";
  const CLIENT_ROUTE_MATCHERS = [
    (r) => (/^catalog\/p\/[^/]+$/.test(r) ? "client:catalog-product" : null),
    (r) => (/^catalog\/s\/[^/]+$/.test(r) ? "client:catalog-service" : null),
    (r) => (/^catalog\/kit\/[^/]+$/.test(r) ? "client:catalog-kit" : null),
    (r) => (r === "catalog/list" ? "client:catalog-list" : null),
    (r) => (r === "catalog/orders" ? "client:catalog-orders" : null),
    (r) => (/^catalog\/[^/]+$/.test(r) && !["catalog/list", "catalog/orders"].includes(r) ? "client:catalog-detail" : null),
    (r) => (r === "catalog" ? "client:catalog" : null),
    (r) => (/^me\/enquiry\/[^/]+$/.test(r) ? "client:me-enquiry" : null),
    (r) => (/^me\/purchases$/.test(r) ? "client:me-purchases" : null),
    (r) => (/^me\/card$/.test(r) ? "client:me-card" : null),
    (r) => (/^me\/reviews$/.test(r) ? "client:me-reviews" : null),
    (r) => (/^me\/favorites$/.test(r) ? "client:me-favorites" : null),
    (r) => (/^me\/notices$/.test(r) ? "client:me-notices" : null),
    (r) => (/^me\/profile$/.test(r) ? "client:me-profile" : null),
    (r) => (/^me\/privacy$/.test(r) ? "client:me-privacy" : null),
    (r) => (r === "me" ? "client:me" : null),
    (r) => (r === "calc/materials/ceiling" ? "client:calc-ceiling" : null),
    (r) => (/^calc\/materials\/[^/]+$/.test(r) ? "client:calc-materials-detail" : null),
    (r) => (r === "calc/materials" ? "client:calc-materials" : null),
    (r) => (r === "calc" ? "client:calc" : null),
    (r) => (r === "estimate" ? "client:estimate" : null),
    (r) => (/^care\/[^/]+$/.test(r) ? "client:care-detail" : null),
    (r) => (r === "care" ? "client:care" : null),
    (r) => (/^cert\/[^/]+$/.test(r) ? "client:cert-code" : null),
    (r) => (r === "cert" ? "client:cert" : null),
    (r) => (r === "concierge" ? "client:concierge" : null),
    (r) => (r === "login" ? "client:login" : null),
    (r) => (r === "navigator" ? "client:navigator" : null),
    (r) => (r === "projects/calculations" ? "client:projects-calculations" : null),
    (r) => (r === "releases" ? "client:releases" : null),
    (r) => (r === "legal/privacy" ? "client:legal-privacy" : null),
    (r) => (r === "legal/terms" ? "client:legal-terms" : null),
    (r) => (r === "legal/cookies" ? "client:legal-cookies" : null),
    (r) => (r === "about" ? "client:about" : null),
    (r) => (r === "contacts" ? "client:contacts" : null),
    (r) => (r === "install" ? "client:install" : null),
    (r) => (r === "" || r === "home" ? "client:home" : null),
  ];
  const KNOWN_RELS = [
    "index.html",
    "client/index.html",
    "admin/index.html",
    "partner/index.html",
    "partner/roles.html",
    ...PAGE_DEFS.filter((p) => p.rel && p.zone === "standalone").map((p) => p.rel),
  ];

  function protoRootDir() {
    const src = document.currentScript?.src;
    if (!src) return new URL("./", location.href);
    const u = new URL(src, location.href);
    u.search = "";
    u.hash = "";
    u.pathname = u.pathname.replace(/\/prototype-numbering\.js$/, "/");
    return u;
  }

  let ROOT = protoRootDir();

  function hubUrl(rel) {
    return new URL(String(rel || "").replace(/^\//, ""), ROOT).href;
  }

  function pathnameRel() {
    const rootPath = ROOT.pathname;
    const path = location.pathname || "";
    if (path.startsWith(rootPath)) {
      const rel = decodeURIComponent(path.slice(rootPath.length).replace(/^\//, ""));
      return rel || "index.html";
    }
    for (const k of KNOWN_RELS) {
      if (path === k || path.endsWith("/" + k)) return k;
    }
    const tail = path.split("/").filter(Boolean).slice(-2).join("/");
    return tail || "index.html";
  }

  const CLIENT_RETIRED_ROUTES = new Set(["vacancies"]);

  function redirectRetiredClientRoute(route) {
    if (!CLIENT_RETIRED_ROUTES.has(route)) return false;
    try {
      const base = `${location.pathname || ""}${location.search || ""}`;
      if ((location.hash || "").replace(/^#\/?/, "").split("?")[0].replace(/^\/+/, "") === route) {
        history.replaceState(null, "", `${base}#/`);
      }
    } catch (_) {}
    return true;
  }

  function normalizeClientRoute(rawHash) {
    let route = (rawHash || "").replace(/^#\/?/, "").split("?")[0];
    route = route.replace(/^\/+/, "").replace(/\/+$/, "");
    if (redirectRetiredClientRoute(route)) route = "";
    if (route === "services") return "care";
    const service = route.match(/^service\/(.+)$/);
    if (service) return `care/${service[1]}`;
    return route;
  }

  function matchClientPage(route) {
    for (const pick of CLIENT_ROUTE_MATCHERS) {
      const id = pick(route);
      if (id) return PAGE_DEFS.find((p) => p.id === id) || null;
    }
    return null;
  }

  function readPrototypeRelease() {
    const sel = document.querySelector('[data-testid="prototype-release"]');
    if (sel?.value) return Number(sel.value) === 2 ? 2 : 1;
    try {
      if (window.rcDemoMemory?.getItem?.("rc_release") === "2") return 2;
    } catch (_) {}
    if (new URLSearchParams(location.search).get("rc_demo_release") === "2") return 2;
    return 1;
  }

  function readAdminView() {
    const go =
      document.querySelector('[data-action="go"][aria-current="page"]') ||
      document.querySelector('[data-action="go"][aria-selected="true"]') ||
      document.querySelector('[data-action="go"].is-active[data-view]');
    if (go) {
      const v = go.getAttribute("data-view");
      if (v) return v;
    }
    const shell = document.querySelector("[data-admin-screen], main[data-view], #app[data-view]");
    const sv = shell?.getAttribute("data-admin-screen") || shell?.getAttribute("data-view");
    if (sv) return sv;
    const hashView = (location.hash || "").slice(1).split("?")[0].replace(/^\/+/, "");
    const ADMIN_VIEWS = [
      "overview",
      "partners",
      "clients",
      "team",
      "tasks",
      "analytics",
      "results",
      "notifications",
      "settings",
    ];
    if (hashView && ADMIN_VIEWS.includes(hashView)) return hashView;
    return "overview";
  }

  function partnerContext() {
    const rel = pathnameRel();
    if (!["partner/index.html", "partner/roles.html"].includes(rel)) return null;
    const qs = new URLSearchParams(location.search);
    const cabinetBtn = document.querySelector('[data-testid="view-cabinet"]');
    const openFromQs = qs.get("open");
    if (cabinetBtn) {
      if (cabinetBtn.getAttribute("aria-pressed") !== "true") return { mode: "registration" };
    } else if (!document.querySelector(".cabinet-shell, aside.sidebar, .mobile-navigation, .nav-btn")) {
      if (!openFromQs) return { mode: "registration" };
    }
    const roleEl = document.querySelector('[data-testid="scenario-role"]');
    const role = (roleEl && roleEl.value) || qs.get("role") || "store";
    let section = "home";
    const currentNav = document.querySelector(".nav-btn[aria-current='page'], .sidebar .nav-btn[aria-current='page']");
    if (currentNav) {
      const act = currentNav.getAttribute("data-action") || "";
      const m = act.match(/^nav:(.+)$/);
      if (m) section = m[1];
      /* Раздел без своего пункта меню (расчёт, сканер в кабинете специалиста): настоящий раздел записан на подсвеченной кнопке. */
      const real = currentNav.getAttribute("data-nav-real");
      if (real) section = real;
    }
    if (section === "links") section = "partners";
    if (section === "wallet" || section === "history") {
      section = ["agent", "specialist"].includes(role) ? "bonus" : "settlements";
    }
    return { mode: "cabinet", role, section };
  }

  function readClientAppealsView() {
    if (document.querySelector('[data-testid="ca-observer-partner-page"]')) return "observer-partner";
    if (document.querySelector('[data-testid="ca-observer-client-page"]')) return "observer-client";
    if (document.querySelector('[data-testid="ca-observer-partners-list"]')) return "list";
    const root = document.querySelector("[data-ca-root]");
    if (!root) return null;
    if (root.querySelector(".ca-scan")) return "scan";
    if (root.querySelector(".ca-manual-form")) return "manual";
    if (root.querySelector(".ca-settings-grid")) return "settings";
    if (root.querySelector(".ca-purchase")) return "purchase";
    if (root.querySelector(".ca-funnel")) return "analytics";
    if (root.querySelector(".ca-detail-layout")) return "detail";
    const back = document.querySelector('[data-testid="ca-clients-back"]');
    if (back) {
      const act = back.getAttribute("data-ca-action") || "";
      if (act === "nav:observer-list") return "observer-partner";
      if (act === "nav:observer-partner") return "observer-client";
      if (act === "nav:detail") return "purchase";
      if (act === "nav:list" || act === "nav:cabinet") return "detail";
    }
    return "list";
  }

  /** Раздел «Каталог» партнёра: подстраница по открытому экрану (см. partner/product-catalog.js). */
  function readGoodsView() {
    if (document.querySelector('[data-testid="pc-pick-bar"]')) return "pick";
    if (document.querySelector('[data-testid="pc-model-view"]')) return "model";
    if (document.querySelector('[data-testid="pc-mr-view"]')) return "mr";
    if (document.querySelector('[data-testid="pc-order-view"]')) return "order";
    if (document.querySelector('[data-testid="pc-supplier-view"]')) return "supplier";
    if (document.querySelector('[data-testid="pc-me-page"]')) return "apply";
    const tab = document.querySelector('[data-testid^="pc-tab-"][aria-selected="true"]');
    const id = tab ? (tab.getAttribute("data-testid") || "").replace("pc-tab-", "") : "";
    return id === "trim" || id === "orders" || id === "exchange" || id === "site" || id === "suppliers" ? id : null;
  }

  /** Раздел «Проекты»: подстраница по открытому экрану (см. partner/routes.js, атрибут data-rt-page). */
  function readRoutesView() {
    return document.querySelector('[data-testid="routes-section"]')?.getAttribute("data-rt-page") || null;
  }

  /** Кабинет монтажника: экран раздела «Заказы» (см. partner/orders.js, атрибут data-or-page). */
  function readOrdersView() {
    return document.querySelector('[data-testid="orders-section"]')?.getAttribute("data-or-page") || null;
  }

  function readWalletTemplate() {
    const shell = document.querySelector('[data-testid="wallet-shell"]');
    if (!shell) return null;
    const panel = shell.getAttribute("data-wallet-panel") || "";
    if (panel === "master-ledger" || document.querySelector("[data-testid='settlement-demo'].is-master-ledger")) {
      return "master-ledger";
    }
    if (panel === "agent-registry") return "agent-registry";
    if (panel === "requisites" || shell.getAttribute("data-wallet-tab") === "requisites") return "requisites";
    return "accruals";
  }

  function resolvePartnerCabinetPage(ctx) {
    const { role, section } = ctx;
    /* Кабинет по специализации: номер страницы варианта записан на самом экране (главная и список варианта). */
    const cabPage = Number(document.querySelector(".cv-home[data-cab-page], .cv-section[data-cab-page], .or-install[data-cab-page]")?.getAttribute("data-cab-page"));
    if (cabPage && (section === "home" || section === "routes" || section === "install") && byN.get(cabPage)) return byN.get(cabPage);
    /* Служба сервиса (стр. 203–208): экран раздела «Установка» читается из data-or-page="in-…"; компания использует страницы магазина. */
    const inView = readOrdersView();
    if (inView && inView.indexOf("in-") === 0) {
      const emp = role === "employee";
      return byId.get(`partner:${emp ? "employee" : "store"}:install-${inView.slice(3)}`) || byId.get(emp ? "partner:employee:install-assign" : "partner:store:install-orders");
    }
    if (section === "calc") {
      const tab = document.querySelector("[data-ch-root]")?.getAttribute("data-ch-tab");
      /* Калькулятор дверей внутри раздела: шаг «Двери» — отдельная страница (см. door-calc/wizard.js, класс wz--3). */
      let doorsStep = false;
      try { doorsStep = tab !== "journal" && !!document.querySelector('[data-testid="ch-frame"]')?.contentDocument?.querySelector(".wz--3"); } catch (_) { doorsStep = false; }
      if (doorsStep) return byId.get("door-calc:doors");
      /* Вкладки общего кабинета магазина и компании (29.12.2026): просчёты, заказы, закупки, задания, сводка. */
      const deskPage = { quotes: "partner:company:clients-quotes", orders: "partner:store:clients-orders", buys: "partner:company:clients-buys", tasks: "partner:company:calc-tasks", stats: "partner:company:calc-stats" }[tab];
      if (deskPage) return byId.get(deskPage);
      return (tab === "journal" && byId.get(`partner:${role}:calc-journal`)) || byId.get(`partner:${role}:calc`) || byId.get("partner:specialist:calc");
    }
    if (section === "home") {
      const view = readOrdersView();
      if (view) return byId.get(`partner:${role}:orders-${view}`) || byId.get(`partner:${role}:orders-home`) || byId.get(`partner:${role}:home`);
    }
    if (section === "clients" || section === "scanner") {
      /* Общий кабинет магазина и компании: вкладки «Заказы» и «Заявки» раздела «Клиенты» (см. partner/lead-desk.js). */
      const desk = section === "clients" ? document.querySelector('[data-testid="ld-clients"]')?.getAttribute("data-ld-tab") : "";
      if (desk === "quotes") return byId.get("partner:company:clients-quotes");
      if (desk === "buys") return byId.get("partner:company:clients-buys");
      if (desk === "orders") return byId.get("partner:store:clients-orders");
      if (desk === "requests") {
        const gv = readGoodsView();
        return byId.get(gv === "mr" ? "partner:store:goods-mr" : gv === "order" ? "partner:company:goods-order" : "partner:company:goods-orders");
      }
      const view = readClientAppealsView() || (section === "scanner" ? "scan" : "list");
      /* Обращение с сайта или от мастера (29.12.2026): карточка с заявкой; список с источниками — стр. 162. */
      const reqOrigin = view === "detail" ? document.querySelector('[data-testid="ca-request-card"]')?.getAttribute("data-ca-origin") : "";
      if (reqOrigin) return byId.get(reqOrigin === "master" ? "partner:store:goods-mr" : "partner:company:goods-order");
      if (view === "list" && desk != null && new URLSearchParams(location.search).get("proto_page") === "162") return byId.get("partner:company:goods-orders");
      return byId.get(`partner:${role}:clients-${view}`) || byId.get(`partner:${role}:clients-list`);
    }
    if (section === "bonus" || section === "settlements") {
      const tpl = readWalletTemplate() || "accruals";
      return byId.get(`partner:${role}:${section}-${tpl}`) || byId.get(`partner:${role}:${section}-accruals`);
    }
    if (section === "routes") {
      /* «Проекты» мастера по дверям (стр. 209) и открытые из них карточка, форма и поручение (стр. 194, 195, 198). */
      const ov = readOrdersView();
      if (ov) return byId.get(`partner:${role}:orders-${ov}`) || byId.get(`partner:${role}:orders-pipe`);
      const view = readRoutesView();
      return (view && view !== "list" && byId.get(`partner:${role}:routes-${view}`)) || byId.get(`partner:${role}:routes`) || byId.get(`partner:${role}:home`);
    }
    if (section === "goods") {
      const view = readGoodsView();
      return (view && byId.get(`partner:${role}:goods-${view}`)) || (view === "pick" && byId.get("partner:company:goods-pick")) || (view === "mr" && byId.get("partner:store:goods-mr")) || byId.get(`partner:${role}:goods`) || byId.get(`partner:${role}:home`);
    }
    return byId.get(`partner:${role}:${section}`) || byId.get(`partner:${role}:home`);
  }

  const MINI_APP_REL = "partner/mini-app/index.html";

  /** Мини-кабинет в ботах: экран берётся из hash `#screen=<id>&…` (см. partner/mini-app/mini-core.js). */
  function resolveMiniAppPage() {
    const pages = PAGE_DEFS.filter((p) => p.rel === MINI_APP_REL);
    let screen = "";
    try {
      screen = new URLSearchParams((location.hash || "").replace(/^#/, "")).get("screen") || "";
    } catch (_) {}
    if (!screen) screen = "home";
    const exact = pages.find((p) => p.miniScreen === screen);
    if (exact) return exact;
    const byPrefix = pages.find((p) => (p.miniScreenPrefixes || []).some((x) => screen === x || screen.startsWith(x)));
    return byPrefix || pages[0];
  }

  function resolveCurrentPage() {
    if (document.querySelector("dialog[open] remcard-invitations-preview")) return byN.get(148);
    /* Страница продавца по ссылке из заявки: в прототипе открыта окном поверх кабинета покупателя (partner/calc-hub.js, sellerView). */
    if (document.querySelector('dialog[open] [data-testid="ch-dialog-sv"]')) return byId.get("partner:company:buy-seller-view");
    /* Новая заявка продавцу: сборная из заказов или с нуля (partner/calc-hub.js, окна cd-buy-*). */
    if (document.querySelector('dialog[open] [data-testid="cd-buy-new"], dialog[open] [data-testid="cd-buy-from"], dialog[open] [data-testid="cd-buy-merge"], dialog[open] [data-testid="cd-buy-blank"]')) return byId.get("partner:company:calc-buy-merge");
    /* Заказ без просчёта: окно «Новый заказ», карточка такого заказа и выбор калькулятора (partner/calc-hub.js, окна cd-order-*). */
    if (document.querySelector('dialog[open] [data-testid="cd-order-new"], dialog[open] [data-testid="cd-order-card"], dialog[open] [data-testid="cd-order-calc"]')) return byId.get("partner:company:calc-order-new");
    const embedded = window.__protoCabinetEmbeddedPage;
    if (embedded?.n && byN.get(embedded.n)) return byN.get(embedded.n);
    const rel = pathnameRel();
    if (rel === "index.html") return byId.get("hub");
    if (rel === "client/index.html") {
      return matchClientPage(normalizeClientRoute(location.hash)) || byId.get("client:home");
    }
    if (rel === "admin/index.html") {
      const view = readAdminView();
      return byAdminView.get(view) || byId.get("admin:overview");
    }
    if (rel === "partner/index.html" || rel === "partner/roles.html") {
      const ctx = partnerContext();
      if (!ctx || ctx.mode === "registration") return byId.get("partner:registration");
      return resolvePartnerCabinetPage(ctx);
    }
    if (rel === MINI_APP_REL) return resolveMiniAppPage();
    /* Калькулятор дверей в кабинете: страница по шагу мастера (см. door-calc/wizard.js, класс wz--N). На сайте для клиентов калькулятор не менялся. */
    if (rel === "door-calc/wizard.html") {
      if (new URLSearchParams(location.search).get("ctx") !== "lk") return byId.get("hub");
      return byId.get(document.querySelector(".wz--ak") ? "door-calc:acc-pick" : document.querySelector(".wz--4") ? "door-calc:calc" : document.querySelector(".wz--3") ? "door-calc:doors" : "door-calc:measure");
    }
    const standalone = PAGE_DEFS.find((p) => p.zone === "standalone" && p.rel === rel);
    if (standalone) return standalone;
    return byId.get("hub");
  }

  const byId = new Map(PAGE_DEFS.map((p) => [p.id, p]));
  const byN = new Map(PAGE_DEFS.map((p) => [p.n, p]));
  const byAdminView = new Map(PAGE_DEFS.filter((p) => p.adminView).map((p) => [p.adminView, p]));

  function partnerNavAction(section, page) {
    if (section === "bonus" || section === "settlements") return "wallet";
    if (section === "clients" && page?.clientAppealsView === "scan") return "scanner";
    return section;
  }

  function closeActiveAppDialogs() {
    document.querySelectorAll(`dialog[open]:not([${UI_MARK}])`).forEach((dlg) => {
      try {
        if (typeof dlg.close === "function") dlg.close();
      } catch (_) {}
    });
  }

  const PARTNER_DEEP_OPEN = new Set(["clients", "care", "procurement"]);
  const CABINET_EMBED_OPEN = {
    139: "home",
    140: "home",
    141: "clients",
    142: "clients",
    143: "partners",
    144: "wallet",
    145: "wallet",
    146: "clients",
    147: "wallet",
    148: "partners",
  };

  function readLaunchRole() {
    const rel = pathnameRel();
    if (rel === "partner/index.html" || rel === "partner/roles.html") {
      const roleEl = document.querySelector('[data-testid="scenario-role"]');
      if (roleEl?.value) return roleEl.value;
      const fromQs = new URLSearchParams(location.search).get("role");
      if (fromQs) return fromQs;
    }
    const fromQs = new URLSearchParams(location.search).get("role");
    return fromQs || "store";
  }

  function cabinetEmbedHref(page) {
    const role = page.partnerRole || readLaunchRole();
    const open = CABINET_EMBED_OPEN[page.n] || "home";
    const params = new URLSearchParams({ role, open, proto_standalone: String(page.n) });
    if (page.n === 144 && new URLSearchParams(location.search).get("purchase") != null) {
      params.set("purchase", new URLSearchParams(location.search).get("purchase"));
    }
    return `${hubUrl("partner/index.html")}?${params}`;
  }

  function pageHref(page) {
    if (page.miniScreen) return `${hubUrl(page.rel)}#screen=${encodeURIComponent(page.miniScreen)}`;
    if (page.zone === "standalone" && page.cabinetEmbed && CABINET_EMBED_OPEN[page.n]) {
      return cabinetEmbedHref(page);
    }
    if (page.rel && page.zone !== "partner") return `${hubUrl(page.rel)}${page.query || ""}`;
    if (page.zone === "partner" && page.partnerMode === "registration") return hubUrl("partner/index.html");
    if (page.partnerRole) {
      const params = new URLSearchParams({ role: page.partnerRole });
      const section = page.partnerSection || "home";
      if (page.installView) {
        params.set("open", "install");
        params.set("in_view", page.installView);
        params.set("dataset", "demo");
        params.set("proto_page", String(page.n));
      } else if (page.cabCode) {
        params.set("open", "home");
        params.set("cab", page.cabCode);
        params.set("dataset", "demo");
        params.set("proto_page", String(page.n));
      } else if (section === "calc") {
        params.set("open", "calc");
        params.set("dataset", "demo");
        if (page.calcTab && page.calcTab !== "calc") params.set("ch_tab", page.calcTab);
        if (page.calcId) params.set("ch_calc", page.calcId);
        if (page.calcDemo) params.set("ch_demo", String(page.calcDemo));
        if (page.calcAsk) params.set("ch_ask", "1");
        params.set("proto_page", String(page.n));
      } else if (page.ordersView) {
        params.set("open", "orders");
        params.set("or_view", page.ordersView);
        params.set("dataset", "demo");
        params.set("proto_page", String(page.n));
      } else if (page.r2 && PARTNER_DEEP_OPEN.has(section)) {
        params.set("open", section);
      } else {
        params.set("open", section === "goods" || section === "routes" ? section : "clients");
        if (section === "goods" || section === "routes" || page.deskTab) params.set("dataset", "demo");
        if (page.routesView) params.set("rt_view", page.routesView);
        params.set("proto_page", String(page.n));
      }
      return `${hubUrl("partner/index.html")}?${params}`;
    }
    if (page.zone === "client") {
      if (page.clientRetired || page.bookReserved) return hubUrl("client/index.html");
      if (page.clientDemoHash) {
        const h = page.clientDemoHash.startsWith("#") ? page.clientDemoHash : `#/${page.clientDemoHash}`;
        return `${hubUrl("client/index.html")}${h}`;
      }
      if (page.clientPath != null) {
        const path = page.clientPath ? `/${page.clientPath}` : "";
        return `${hubUrl("client/index.html")}#${path}`;
      }
    }
    if (page.adminView) return `${hubUrl("admin/index.html")}#${page.adminView}`;
    return hubUrl("index.html");
  }

  let deferredProtoTarget = null;

  function partnerCabinetReadyForNav(page) {
    const cabinetBtn = document.querySelector('[data-testid="view-cabinet"]');
    if (!cabinetBtn || cabinetBtn.getAttribute("aria-pressed") !== "true") return false;
    if (!page?.partnerSection || page.installView) return true;
    const navKey = partnerNavAction(page.partnerSection, page);
    return !!document.querySelector(`[data-action="nav:${navKey}"]`);
  }

  function applyPartnerCabinetNav(page) {
    const roleEl = document.querySelector('[data-testid="scenario-role"]');
    const cabinetBtn = document.querySelector('[data-testid="view-cabinet"]');
    if (roleEl && roleEl.value !== page.partnerRole) {
      roleEl.value = page.partnerRole;
      roleEl.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (cabinetBtn && cabinetBtn.getAttribute("aria-pressed") !== "true") {
      cabinetBtn.click();
    }
    if (page.partnerSection) {
      const navKey = partnerNavAction(page.partnerSection, page);
      document.querySelector(`[data-action="nav:${navKey}"]`)?.click();
    }
    if (page.partnerRole === "specialist") {
      setTimeout(() => {
        window.__protoApplyOrdersPage?.(page);
        scheduleRefresh();
      }, 40);
    }
    if (["store", "company", "employee"].includes(page.partnerRole)) {
      setTimeout(() => {
        window.__protoApplyInstallPage?.(page);
        scheduleRefresh();
      }, 40);
    }
    if (page.partnerSection === "calc") {
      setTimeout(() => {
        window.__protoApplyCalcPage?.(page);
        scheduleRefresh();
        /* Страница, открытая окном поверх вкладки раздела (ответ продавца, новая заявка): после вкладки нажимается её кнопка. */
        if (page.calcOpen) setTimeout(() => { document.querySelector(page.calcOpen)?.click(); scheduleRefresh(); }, 300);
      }, 60);
    }
    if (page.routesView) {
      setTimeout(() => {
        window.__protoApplyRoutesPage?.(page);
        scheduleRefresh();
      }, 60);
    }
    if (page.deskTab) {
      setTimeout(() => {
        document.querySelector(`[data-testid="ld-tab-${page.deskTab}"]`)?.click();
        scheduleRefresh();
        /* Страница, которая в прототипе открыта окном поверх вкладки (ответ продавца по ссылке): после вкладки нажимается её кнопка. */
        if (page.deskOpen) setTimeout(() => { document.querySelector(page.deskOpen)?.click(); scheduleRefresh(); }, 250);
      }, 60);
    }
    if (page.goodsView) {
      setTimeout(() => {
        const pick = (sel) => document.querySelector(sel)?.click();
        if (page.goodsView === "items" || page.goodsView === "model") pick('[data-testid="pc-tab-items"]');
        if (!page.deskTab && (page.goodsView === "orders" || page.goodsView === "order" || page.goodsView === "mr")) pick('[data-testid="pc-tab-orders"]');
        if (page.goodsView === "exchange") pick('[data-testid="pc-tab-exchange"]');
        if (page.goodsView === "site") pick('[data-testid="pc-tab-site"]');
        if (page.goodsView === "suppliers" || page.goodsView === "supplier" || page.goodsView === "apply") pick('[data-testid="pc-tab-suppliers"]');
        if (page.goodsView === "supplier") pick('[data-testid="pc-sup-open-tandoor"]');
        if (page.goodsView === "apply") pick('[data-testid="pc-me-apply"]');
        if (page.goodsView === "model") pick('[data-pc-action^="open:"]');
        if (page.goodsView === "order") pick('[data-testid^="pc-order-"]:not(.pc-mr-card) [data-pc-action]');
        if (page.goodsView === "mr") pick('.pc-mr-card [data-pc-action]');
        scheduleRefresh();
      }, 60);
    }
    scheduleRefresh();
  }

  function pumpDeferredProtoPageNav() {
    if (!deferredProtoTarget || window.__protoDeferredNavConsumed) return;
    if (!partnerCabinetReadyForNav(deferredProtoTarget)) return;
    window.__protoDeferredNavConsumed = true;
    const page = deferredProtoTarget;
    deferredProtoTarget = null;
    if (page.tocOpen) {
      scheduleRefresh();
      return;
    }
    applyPartnerCabinetNav(page);
    queueMicrotask(() => {
      window.__protoApplyClientAppealsPage?.(page);
    });
  }

  function initDeferredProtoPageNav() {
    const rel = pathnameRel();
    if (!["partner/index.html", "partner/roles.html"].includes(rel)) return;
    if (!new URLSearchParams(location.search).get("proto_page")) {
      window.__protoDeferredNavConsumed = false;
    }
    if (window.__protoDeferredNavConsumed) return;
    const qs = new URLSearchParams(location.search);
    const protoN = qs.get("proto_page");
    if (!protoN) return;
    const target = byN.get(Number(protoN));
    if (!target?.partnerRole) {
      window.__protoDeferredNavConsumed = true;
      return;
    }
    deferredProtoTarget = target;
    pumpDeferredProtoPageNav();
  }

  function navigateToPage(page, ev) {
    if (page.r2 && readPrototypeRelease() !== 2) {
      ev?.preventDefault();
      return;
    }
    closeActiveAppDialogs();
    if (panelEl?.getAttribute("data-open") === "true") togglePanel(false);
    const rel = pathnameRel();
    if (page.cabinetEmbed && CABINET_EMBED_OPEN[page.n]) {
      ev?.preventDefault();
      const onPartner = rel === "partner/roles.html" || rel === "partner/index.html";
      if (!onPartner) {
        location.href = cabinetEmbedHref(page);
        return;
      }
      if (typeof window.__protoCabinetTocStandalone === "function") {
        window.__protoCabinetTocStandalone(page.n);
        scheduleRefresh();
        return;
      }
      location.href = cabinetEmbedHref(page);
      return;
    }
    if (page.adminView) {
      ev?.preventDefault();
      const onAdmin = rel === "admin/index.html" || location.pathname.endsWith("/admin/index.html");
      if (onAdmin) {
        const btn = document.querySelector(`[data-action="go"][data-view="${page.adminView}"]`);
        if (btn) {
          btn.click();
          scheduleRefresh();
          return;
        }
        location.hash = `#${page.adminView}`;
        scheduleRefresh();
        return;
      }
      location.href = pageHref(page);
      return;
    }
    if (page.partnerRole) {
      ev?.preventDefault();
      const onPartner = rel === "partner/roles.html" || rel === "partner/index.html";
      if (!onPartner) {
        location.href = pageHref(page);
        return;
      }
      if (page.tocOpen) return;
      /* Кабинет ещё не открыт (страница входа партнёра) или в нём нет нужного раздела: открываем страницу по её адресу. */
      if (!partnerCabinetReadyForNav(page)) {
        location.href = pageHref(page);
        return;
      }
      applyPartnerCabinetNav(page);
    }
  }

  let flowEl;
  let badgeEl;
  let panelEl;
  let listEl;
  let searchEl;
  let statusEl;
  let tocBtn;
  let dockedDialog = null;
  let scheduled = false;
  let refreshTimer = 0;

  function isUiNode(node) {
    if (!node) return false;
    const el = node.nodeType === 1 ? node : node.parentElement;
    return !!el?.closest?.(`[${UI_MARK}], .proto-page-flow, .proto-page-panel`);
  }

  function isReviewerMutationRecord(record) {
    const t = record.target;
    if (!(t instanceof Element)) return isUiNode(t);
    if (t.closest(`[${UI_MARK}], .proto-page-flow, .proto-page-panel`)) return true;
    if (record.type === "attributes" && record.attributeName === "open" && t.matches("dialog[open]")) return false;
    if (record.type === "attributes" && t.classList?.contains("proto-page-dialog-host")) return true;
    if (record.type === "childList") {
      return [...record.addedNodes, ...record.removedNodes].every(isUiNode);
    }
    return false;
  }

  function scheduleRefresh() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      refreshBadge();
      syncDialogDock();
      pumpDeferredProtoPageNav();
    });
  }

  function refreshBadge() {
    const page = resolveCurrentPage();
    if (!page || !badgeEl) return;
    const text = `Страница ${page.n} · ${page.title}`;
    const st = PAGE_STATUS_DEFS[page.status]?.tag ? page.status : "";
    const key = `${st}|${text}`;
    if (badgeEl.getAttribute("data-key") !== key) {
      badgeEl.setAttribute("data-key", key);
      badgeEl.textContent = "";
      if (st) {
        const tag = document.createElement("span");
        tag.className = `proto-st proto-st--${st}`;
        tag.textContent = PAGE_STATUS_DEFS[st].tag;
        badgeEl.append(tag, " ");
        badgeEl.setAttribute("data-status", st);
      } else {
        badgeEl.removeAttribute("data-status");
      }
      badgeEl.append(text);
    }
    const tip = page.statusNote ? `${PAGE_STATUS_DEFS[page.status].label}. ${page.statusNote}` : page.id;
    if (badgeEl.title !== tip) badgeEl.title = tip;
    window.__protoCurrentPage = page;
    window.__protoRootHref = ROOT.href;
    const link = listEl?.querySelector(`[data-page-n="${page.n}"]`);
    listEl?.querySelectorAll("[data-current]").forEach((n) => {
      if (n !== link) n.removeAttribute("data-current");
    });
    if (link && !link.hasAttribute("data-current")) link.setAttribute("data-current", "true");
  }

  let statusFilter = "all";

  function statusMarkup(p) {
    const def = PAGE_STATUS_DEFS[p.status];
    if (!def?.tag) return { tag: "", note: "" };
    return {
      tag: ` <span class="proto-st proto-st--${p.status}">${escapeHtml(def.tag)}</span>`,
      note: p.statusNote ? `<small class="proto-st-note">${escapeHtml(p.statusNote)}</small>` : "",
    };
  }

  function buildStatusBar() {
    if (!statusEl) return;
    const visible = PAGE_DEFS.filter((p) => !p.tocHidden);
    const count = (st) => visible.filter((p) => p.status === st).length;
    const chips = [["all", "Все", visible.length], ...PAGE_STATUS_ORDER.map((st) => [st, PAGE_STATUS_DEFS[st].label, count(st)])];
    statusEl.innerHTML =
      chips
        .map(
          ([id, label, n]) =>
            `<button type="button" class="proto-st-chip proto-st-chip--${id}" data-status-filter="${id}" aria-pressed="${statusFilter === id ? "true" : "false"}">${escapeHtml(label)} <b>${n}</b></button>`,
        )
        .join("") +
      `<span class="proto-st-date">Сверено с кодом на проде ${PAGE_STATUS_DATE}. Ещё ${count("na")} служебных, в продукт не входят.</span>`;
  }

  function applyTocFilter() {
    if (!listEl) return;
    const q = (searchEl?.value || "").trim().toLowerCase();
    listEl.querySelectorAll("li").forEach((li) => {
      const byText = q.length === 0 || li.textContent.toLowerCase().includes(q);
      const byStatus = statusFilter === "all" || li.getAttribute("data-status") === statusFilter;
      li.hidden = !(byText && byStatus);
    });
  }

  function buildToc() {
    const rel = readPrototypeRelease();
    listEl.innerHTML = PAGE_DEFS.filter((p) => !p.tocHidden).map((p) => {
      const r2Locked = p.r2 && rel !== 2;
      const tocHint = p.tocOpen;
      const st = statusMarkup(p);
      if (r2Locked || tocHint) {
        const hint = r2Locked ? "Только в релизе 2 прототипа" : tocHint;
        const suffix = r2Locked ? " · R2" : "";
        return `<li data-status="${p.status}"><span class="proto-page-toc-muted" title="${escapeAttr(hint)}"><span class="n">${p.n}</span> ${escapeHtml(p.title)}${suffix}${st.tag}${st.note}</span></li>`;
      }
      return `<li data-status="${p.status}"><a href="${escapeAttr(pageHref(p))}" data-page-n="${p.n}" data-page-id="${escapeAttr(p.id)}"><span class="n">${p.n}</span> ${escapeHtml(p.title)}${st.tag}${st.note}</a></li>`;
    }).join("");
    buildStatusBar();
    applyTocFilter();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function escapeAttr(s) {
    return escapeHtml(s).replace(/'/g, "&#39;");
  }

  function togglePanel(open) {
    const next = open ?? panelEl.getAttribute("data-open") !== "true";
    panelEl.setAttribute("data-open", next ? "true" : "false");
    tocBtn.setAttribute("aria-expanded", next ? "true" : "false");
    syncDialogDock();
    if (next) searchEl.focus();
  }

  function activeAppDialog() {
    const open = document.querySelectorAll(`dialog[open]:not([${UI_MARK}])`);
    return open.length ? open[open.length - 1] : null;
  }

  function syncDialogDock() {
    const dlg = activeAppDialog();
    if (dockedDialog && dockedDialog !== dlg) dockedDialog.classList.remove("proto-page-dialog-host");
    dockedDialog = dlg;
    if (!flowEl) return;
    if (dlg) {
      dlg.classList.add("proto-page-dialog-host");
      if (flowEl.parentNode !== dlg) dlg.append(flowEl);
      if (panelEl.getAttribute("data-open") === "true") {
        if (panelEl.parentNode !== dlg) dlg.append(panelEl);
      } else if (panelEl.parentNode !== document.body) document.body.append(panelEl);
    } else {
      if (flowEl.parentNode !== document.body) document.body.append(flowEl);
      if (panelEl.parentNode !== document.body) document.body.append(panelEl);
    }
  }

  function mountChrome() {
    flowEl = document.createElement("div");
    flowEl.className = "proto-page-flow";
    flowEl.setAttribute(UI_MARK, "flow");

    badgeEl = document.createElement("div");
    badgeEl.className = "proto-page-badge";
    badgeEl.setAttribute("aria-live", "polite");

    tocBtn = document.createElement("button");
    tocBtn.type = "button";
    tocBtn.className = "proto-page-toc-btn";
    tocBtn.textContent = "Страницы";
    tocBtn.setAttribute("aria-expanded", "false");
    tocBtn.setAttribute(UI_MARK, "toc");
    tocBtn.addEventListener("click", () => togglePanel());

    flowEl.append(badgeEl, tocBtn);
    document.body.appendChild(flowEl);

    panelEl = document.createElement("div");
    panelEl.className = "proto-page-panel";
    panelEl.setAttribute("data-open", "false");
    panelEl.setAttribute(UI_MARK, "panel");
    panelEl.innerHTML =
      '<div class="proto-page-panel-head"><input class="proto-page-search" type="search" placeholder="Поиск по номеру или названию" autocomplete="off" /></div><div class="proto-st-bar" role="group" aria-label="Статус страниц"></div><ul class="proto-page-list"></ul>';
    document.body.appendChild(panelEl);

    searchEl = panelEl.querySelector(".proto-page-search");
    listEl = panelEl.querySelector(".proto-page-list");
    statusEl = panelEl.querySelector(".proto-st-bar");
    statusEl.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-status-filter]");
      if (!btn) return;
      statusFilter = btn.getAttribute("data-status-filter");
      buildStatusBar();
      applyTocFilter();
    });
    listEl.addEventListener("click", (ev) => {
      const a = ev.target.closest("a[data-page-id]");
      if (!a) return;
      const page = byId.get(a.getAttribute("data-page-id"));
      if (page) navigateToPage(page, ev);
    });
    buildToc();

    searchEl.addEventListener("input", applyTocFilter);

    document.addEventListener(
      "click",
      (e) => {
        if (panelEl.contains(e.target) || flowEl.contains(e.target)) return;
        if (panelEl.getAttribute("data-open") === "true") togglePanel(false);
      },
      true,
    );

    document.addEventListener(
      "toggle",
      (e) => {
        if (e.target instanceof HTMLDialogElement && !e.target.hasAttribute(UI_MARK)) {
          scheduleRefresh();
        }
      },
      true,
    );
  }

  window.PROTOTYPE_PAGE_CATALOG = Object.freeze(PAGE_DEFS.map((p) => ({ n: p.n, id: p.id, title: p.title, status: p.status, statusNote: p.statusNote })));
  window.protoResolvePage = resolveCurrentPage;
  window.protoPageByNumber = (n) => byN.get(Number(n));
  window.protoHubUrl = hubUrl;
  window.protoPathnameRel = pathnameRel;
  window.__protoCloseBookToc = function protoCloseBookToc() {
    if (panelEl?.getAttribute("data-open") === "true") togglePanel(false);
  };

  let embedCabinetChild = false;
  try {
    const embedParams =
      typeof window.__protoCabinetEmbedParams === "function"
        ? window.__protoCabinetEmbedParams()
        : new URLSearchParams(location.search);
    embedCabinetChild = embedParams.get("cabinet_embed") === "1";
  } catch (_) {}

  if (embedCabinetChild) {
    return;
  }

  try {
    if (pathnameRel() === MINI_APP_REL) document.documentElement.setAttribute("data-proto-mini", "1");
  } catch (_) {}

  mountChrome();
  initDeferredProtoPageNav();
  refreshBadge();
  syncDialogDock();

  window.addEventListener("hashchange", scheduleRefresh);
  window.addEventListener("popstate", scheduleRefresh);
  window.addEventListener("proto-embed-change", scheduleRefresh);
  document.addEventListener(
    "change",
    (e) => {
      if (e.target?.matches?.('[data-testid="scenario-role"], [data-testid="prototype-release"], [data-control="role"]')) {
        scheduleRefresh();
        if (e.target.matches('[data-testid="prototype-release"]')) buildToc();
      }
    },
    true,
  );
  document.addEventListener(
    "click",
    (e) => {
      if (
        e.target.closest(
          "[data-action^='nav:'], [data-action^='view:'], [data-action='go'], [data-testid^='nav-'], [data-control]",
        )
      ) {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(scheduleRefresh, 120);
      }
    },
    true,
  );

  if (typeof MutationObserver !== "undefined") {
    const observeRoot = document.getElementById("app") || document.getElementById("main");
    const mo = new MutationObserver((records) => {
      if (records.every(isReviewerMutationRecord)) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(scheduleRefresh, 200);
    });
    if (observeRoot) {
      mo.observe(observeRoot, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["aria-current", "aria-pressed", "data-view"],
      });
    }
    mo.observe(document.body, {
      childList: true,
      subtree: false,
      attributes: true,
      attributeFilter: ["open"],
    });
  }
})();
