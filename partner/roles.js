import { Z as ve, _ as be } from "./chunk-RVN7VNK5.js";
import "./partner-invitations-preview.js";
import {payoutNoticeAccount, payoutNoticeUnread, readPayoutNotices, renderPayoutNoticeInbox, renderPayoutNoticeSettings, setPayoutNoticeChannel, noticeChannelLabel} from "./payout-notifications.js";
import {showIncomingPayouts} from "./wallet-payout-register.js?v=b5";
import { initCertificatePolicy, openCertificatePolicy, certificatePolicyEntry, certificatePolicyPartnerEntry, certificateRecipientPolicy, certificatePolicySnapshot, receivingPolicySnapshot, syncOwnRates } from "./certificate-policy.js";
import { invitationRates, invitationComment, invitationSnapshot, readInvitationRates, validInvitationRates, rateLabel } from "./invitation-fields.js";
import { initDirectionalPartners, renderDirectionalPartners, directoryDirectionState, directoryCooperationHtml, incomingDirectoryPartners, openDirectionalCertificate, openDirectionalPartner } from "./partnership-directions.js";
import { currentSiteCooperationHtml, directoryProspectHtml } from "./cooperation-site-view.js?v=wm1";
import { partnerProfileHtml } from "./partner-profile.js?v=wm1";
import { initPartnersRedesign, renderPartnersRedesign, markOutgoingFocus, scrollToZone, hubChoose, hubFindShell, showcaseResults, compactPartnerCollection, openPartnerInviteWizard, showPartnerInviteReady, recipientInvitationSummary, partnerInviteIsDirty, showPartnerInviteDiscardConfirm, clearPartnerInviteDraft } from "./partners-redesign.js?v=wm6";
import { initAgentPartnersHub, closeAgentPartnersHub } from "./agent-partners-hub.js";
import { initCooperationControls, cooperationHasUnsavedDraft, requestClose } from "./cooperation-controls.js?v=coop8";
import {
  renderProfileWizard,
  hydrateProfileWizards,
  renderEmployerIdLookup,
  employeeEmployerRole,
  profileHasUnsavedChanges,
  syncProfileIdentity,
  primeProfileWizardPayCategories,
  focusProfileWizardActivityStep,
  clearProfileWizardPayCategoriesTrip,
  syncProfileWizardSavedData,
  primeProfileWizardLogo,
  focusProfileWizardLogo,
} from "./profile-wizard.js?v=ph7";
import { renderStaffList, staffRightAllowed, applyRightRules, hideMoney } from "./staff-rights.js?v=sr4";
import {
  ensureCabinetPreviewDrafts,
  enterCabinetPreviewDrafts,
  leaveCabinetPreviewDrafts,
} from "./cabinet-preview-seeds.js?v=s2";
import {
  createCabinetStandaloneHost,
  handleStandaloneHostClick,
  parseStandaloneDeepLink,
  prepareGuestStandaloneOpen,
  waitForCabinetReady,
} from "./cabinet-standalone-host.js?v=native3";
import { renderPartnerTypeSettings, hydratePartnerTypeSettings } from "./partner-type.js";
import { hydrateCatalogWizard } from "./catalog-wizard.js?v=cw2";
import { catalogPendingView } from "./catalog-status.js";
import { profileCatalogSeed, hasCatalogValue } from "./catalog-prefill.js?v=cp2";
import {
  normalizeContact,
  validContact,
  contactError,
  formatPhoneForDisplay,
} from "./contact-validation.js?v=ph1";
import {
  announceOwn,
  ownRateItems,
  isOwnPending,
  OWN_PENDING,
  ownNoticeUnread,
  readOwnNotices,
  renderOwnNoticeInbox,
} from "./direction-options.js";
import { directionsPickerHtml, directionSets, directionsRead } from "./work-mode.js?v=wm7";
import { hydrateMobileNavigation, openMobileNavEditor } from "./mobile-navigation.js?v=cab-1";
import { cabSpecOf, cabSetSpec, cabParamId, cabInfo, cabNav, cabSpecControl, cabMainButton, cabQuick, cabTitle, cabMuted, cabBack, cabOpenOrder, cabClientsTab, cabAddFromCalc, cabHasCalc, renderCabHome, renderCabList, renderCabClients, hydrateCab } from "./cab-variants.js?v=cv14";
import { renderCareSection, careHomeTeaser, hydrateCareServices } from "./care-services.js?v=care2";
import { renderProcurementSection, procurementHomeTeaser, hydrateProcurement } from "./procurement.js?v=proc5";
import { renderProductCatalog, hydrateProductCatalog, productCatalogNewOrders, productCatalogPositions, productCatalogRequestOpen, productCatalogCloseRequest, productCatalogTakeRequests, renderCatalogRequests, primeProductCatalogPick, productCatalogRequestBriefs, productCatalogOpenRequest } from "./product-catalog.js?v=own6";
import { renderRoutes, hydrateRoutes, routesHomeToday, routesHome, routesHomeHello, routesHomeDay, routesClientBlock, primeRoutesView, renderDoorRates, setRoutesOwnOnly, routesHubTargets, routesHubStage, routesHubAdd, routesHubStageInfo, routesHubWizard, routesHubWizardNew, routesHubWizardOpen, routesBrandReturn, routesBrandReturnClear, setRoutesStaffRights } from "./routes.js?v=rt79";
import { renderCalcHub, hydrateCalcHub, primeCalcHub, calcDealsCount, calcBuysCount, calcTasksCount, calcClientBlock, calcHubPicks, calcHubDoorPick } from "./calc-hub.js?v=ch48";
import { LEAD_NAV_MAIN, LEAD_NAV_MORE, plural as ldPlural, deskTab, setDeskTab, leadHomeHtml, leadClientsHtml, hydrateLeadDesk, calcPickerHtml } from "./lead-desk.js?v=ld7";
const routesRoleOn = () => ["specialist", "company"].includes(i.role);
/* Сотрудник специалиста или ремонтной компании видит в «Проектах» то, что ему поручил ведущий (стр. 229). Своих проектов не создаёт. */
const routesEmpOn = () => i.role === "employee" && i.invite === "valid" && ["specialist", "company"].includes(employeeEmployerRole() || Y);
import { renderOrders, hydrateOrders, ordersOn, ordersAsking, ordersAtHome, setOrdersMode, ordersModeIds, ordersProfileCard, ordersTitle, ordersMuted, primeOrdersView, primeOrdersPipe, saveQuoteFromCalc, resetOrdersHome, installOn, primeInstall, installHomeTeaser, installProfileCard, installWalletLines, installWalletConfirm, installWalletOrderHref, installOpenOrder, installTermsHtml, setInstallCab } from "./orders.js?v=or55";
import { installLedger } from "./install-ledger.js";
/* Специалист, который выполняет отдельные виды работ: главная — календарь заказов. */
const ordersActive = () => i.role === "specialist" && !k() && ordersOn(careConfig().key);
/* Главная специалиста показывает модуль заказов и тогда, когда открыт вопрос «Как вы работаете?» (после регистрации или из профиля). */
const ordersHome = () => ordersActive() || (i.role === "specialist" && !k() && ordersAsking(careConfig().key));
/* Формат работы специалиста и «Работы и услуги» в профиле — одни и те же данные.
   Выбор из регистрации (шаг «Чем вы занимаетесь?») и из профиля сводится сюда; в профиле хранится только выбранное. */
const syncWorkMode = () => {
  if (i.role !== "specialist" || i.screen !== "cabinet" || k()) return;
  const key = careConfig().key;
  if (i.workMode) { setOrdersMode(key, i.workMode); i.workMode = null; }
  const ids = ordersModeIds(key), cur = ie().services || [];
  if (ids) { announceOwn(Le, ids); syncOwnRates(ownRateItems(Le, ids)); }
  if (!ids || (ids.length === cur.length && ids.every((id) => cur.includes(id)))) return;
  i.drafts.specialist = { ...ie(), services: ids };
  syncProfileWizardSavedData("specialist", i.drafts.specialist);
};
/* «Проекты» мастера по отдельным видам работ показывают только его этапы; у прораба — все этапы. */
const routesOwnIds = () => {
  if (i.role !== "specialist" || k()) return null;
  const key = careConfig().key, ids = ordersModeIds(key) || [];
  return ordersOn(key) && !ids.includes("renovation") ? ids : null;
};
/* Мастер по дверям: его «Проекты» — заказы по цепочке «замер → расчёт → монтаж → оплата» (стр. 209), а не этапы чужих проектов. */
const doorMaster = () => !!routesOwnIds()?.includes("doors");
/* Кабинет по специализации (16.12.2026). Вариант задаёт специальность, выбранная в панели макета («Специализация»);
   без неё вариант следует из типа специалиста: только «под ключ» — С-1, только двери — С-2. Смешанные типы вариантом не считаются.
   С-1 и двери С-2 — действующие экраны (стр. 48 и 193) с общими блоками; остальные специальности рисует общий компонент. */
const leadRole = () => ["store", "company"].includes(i.role) && !k();
function cabNow() {
  if (k() || i.screen !== "cabinet") return null;
  const key = careConfig().key;
  /* Магазин и компания: вариант выбран в панели макета или пришёл из ссылки (cab=m3, k2, k3). Без него — общий кабинет. */
  if (leadRole()) { const c = cabSpecOf(key) ? cabInfo(cabSpecOf(key)) : null; return c && c.v.role === i.role ? c : null; }
  if (i.role !== "specialist") return null;
  if (ordersAsking(key)) return null;
  const id = cabSpecOf(key);
  if (id) return cabInfo(id);
  const ids = ordersOn(key) ? ordersModeIds(key) || [] : ["renovation"];
  return ids.length !== 1 ? null : ids[0] === "renovation" ? cabInfo(7) : ids[0] === "doors" ? cabInfo(25) : null;
}
const cabOverlay = () => { const c = cabNow(); return c && !c.live ? c : null; };
const cabConfig = (c) => ({ ...careConfig(), cab: c, empty: emptyStateActive("routes"), certs: i.records.length });
/* С-4 и К-4: «Клиенты» — заказчики со своими заказами; прежние обращения по сертификатам — вторая вкладка раздела. */
const cabClients = () => (i.page === "clients" && cabOverlay()?.v.objPage ? cabOverlay() : null);
/* Шапку страницы рисует раздел клиентов; открытое обращение по сертификату сохраняет свою шапку и кнопку «назад». */
const cabClientsHead = () => !!cabClients() && !(cabClientsTab(careConfig().key) === "appeals" && !clientAppealsOnList(clientAppealsConfig()));
const cabQuickHtml = () => { const c = cabNow(); return c ? cabQuick(careConfig().key, c) : ""; };
/* Главная кнопка: у варианта кабинета — одна, общая; у смешанных типов специалиста — прежняя. */
function cabMainAction() {
  const c = cabNow();
  if (!c || i.page !== "home" || (["orders", "install"].includes(c.live) && !ordersAtHome(careConfig().key))) return c && !c.live ? "" : specMainAction();
  return cabMainButton(c, c.live);
}
/* Кабинет магазина или компании по специализации: вариант включается целиком, пустое значение возвращает общий кабинет. */
const leadCab = () => { const c = leadRole() ? cabNow() : null; return c && c.live === "install" ? c : null; };
/* Общий кабинет магазина и компании (без варианта по специализации): главная с плитками разделов, в «Клиентах» — обращения, просчёты, заказы и заявки.
   «Просчёты» — расчёты для клиентов, которые ещё думают (кнопка «В просчёты» в калькуляторе и всё, что отправлено клиенту); «Заказы» — просчёты, по которым клиент согласился.
   У компании с «Проектами» расчёт по-прежнему можно добавить в проект. */
const leadDesk = () => leadRole() && i.screen === "cabinet" && !cabNow();
/* Где в калькуляторе есть «В просчёты»: общий кабинет магазина и компании и их сотрудник с правом «Цены и КП». */
const leadQuotesOn = () => (k() ? J() && i.permissions.has("quotes") && ["store", "company"].includes(empEmployer()) : leadRole() && !cabNow());
/* Сотрудник с правом «Заявки»: видит в «Клиентах» обращения с сайта и от мастеров, даже без права на остальных клиентов. */
const empEmployer = () => employeeEmployerRole() || Y;
const empDesk = () => k() && J() && i.screen === "cabinet" && i.permissions.has("requests") && empEmployer() !== "specialist";
const leadCalcPicker = (accent) => calcPickerHtml({ icon: D, calcs: calcHubPicks(careConfig().key, calcHubDefaults()), accent, tid: accent ? "pc-calc" : "ld-calc" });
/* В «Клиентах» две вкладки: «Обращения» и «У партнёров». Заявка с сайта или от мастера — обращение со своим источником;
   её карточка (товары, переписка, ответ) открывается из обращения и занимает экран целиком ("requests"). */
const leadDeskTab = () => {
  const key = careConfig().key;
  return deskTab(key) === "requests" && productCatalogRequestOpen(key) && (!k() || i.permissions.has("requests")) ? "requests" : "";
};
const CALC_DESK_TABS = ["quotes", "orders", "buys", "tasks", "stats"];
function leadDeskOpen(tab, top) {
  const cfg = clientAppealsConfig(), key = careConfig().key;
  /* Просчёты, заказы, закупки, задания и сводка живут в «Калькуляторе». */
  if (CALC_DESK_TABS.includes(tab)) { primeCalcHub(key, { tab }); i.page = "calc"; i.screen = "cabinet"; i.notice = ""; return T(); }
  if (i.page !== "clients" || !clientAppealsOnList(cfg)) resetClientAppealsNav(cfg);
  setDeskTab(key, "");
  productCatalogCloseRequest(key);
  setClientsDirection(cfg, tab === "partners" ? "at-partners" : "incoming");
  i.page = "clients"; i.screen = "cabinet"; i.notice = "";
  top ? T() : R();
}
function leadClients() {
  const cfg = clientAppealsConfig(), key = careConfig().key, tab = leadDeskTab(), empty = emptyStateActive("clients");
  if (tab === "requests") return leadClientsHtml({ icon: D, items: [], active: "appeals", list: false, body: renderCatalogRequests({ ...careConfig(), empty: emptyStateActive("goods"), backLabel: "К обращению" }) });
  if (!clientAppealsOnList(cfg)) return renderClientAppeals(cfg);
  const active = clientsDirection(cfg) === "at-partners" ? "partners" : "appeals";
  const items = [
    /* Цифра — новые обращения: статус «Новое обращение» и ответственный не назначен. */
    { id: "appeals", label: "Обращения", count: empty ? 0 : clientAppealsForHome(cfg).items.filter((a) => a.fresh).length },
    clientsDirectionsOn(cfg) && (!k() || i.permissions.has("clients")) ? { id: "partners", label: "У партнёров" } : null,
  ].filter(Boolean);
  return leadClientsHtml({ icon: D, items, active, body: renderClientAppeals(cfg), calcs: calcHubPicks(key, calcHubDefaults()), list: true });
}
const leadClientsOwnTitle = () => i.page === "clients" && (leadDesk() || empDesk()) && (!!leadDeskTab() || clientAppealsOnList(clientAppealsConfig()));
/* Плитки главной: цифры берутся из самих разделов. */
function leadHomeTiles() {
  const keys = Te(), key = careConfig().key, cfg = clientAppealsConfig();
  const appeals = clientAppealsForHome(cfg).items, fresh = appeals.filter((a) => a.fresh).length, work = appeals.filter((a) => a.kind === "work" || (a.kind === "new" && !a.fresh)).length;
  const projects = routesRoleOn() ? routesHubTargets(key, emptyStateActive("routes")).length : 0;
  const calcEmpty = emptyStateActive("calc") || emptyStateActive("clients"), deals = calcDealsCount(key, calcEmpty);
  const num = (n) => new Intl.NumberFormat("ru-RU").format(n);
  const info = {
    routes: { note: "Ремонт объектов: этапы, расчёты, команда", value: projects, unit: "в работе" },
    install: { note: "Замер, доставка и монтаж" },
    clients: { note: "Обращения с сайта, от мастеров и по сертификатам",
      value: fresh || work, unit: fresh ? ldPlural(fresh, "новое обращение", "новых обращения", "новых обращений") : "в работе",
      chips: [{ id: "appeals", label: "Обращения", count: fresh || appeals.length, hot: fresh > 0 }, { id: "partners", label: "У партнёров" }] },
    calc: { note: "Просчёты, заказы, закупки, задания",
      value: deals.orders, unit: ldPlural(deals.orders, "заказ в работе", "заказа в работе", "заказов в работе"),
      chips: [{ id: "quotes", label: "Просчёты", count: deals.quotes }, { id: "orders", label: "Заказы", count: deals.orders }, { id: "buys", label: "Закупки", count: calcBuysCount(key, calcEmpty) }, { id: "tasks", label: "Задания", count: calcTasksCount(key, calcEmpty) }] },
    goods: { note: "Товары из 1С на сайте RemCard", value: num(productCatalogPositions()), unit: "товаров на сайте" },
    wallet: i.role === "store" ? { note: "Вознаграждения и расчёты с партнёрами", value: "0", unit: "продаж сегодня" } : { note: "Вознаграждения и расчёты с партнёрами" },
  };
  const count = {};
  return {
    tiles: LEAD_NAV_MAIN.filter((x) => x !== "home" && keys.includes(x)).map((x) => ({ key: x, icon: Be[x][1], title: rt(x), note: "", ...info[x] })),
    rest: LEAD_NAV_MORE.filter((x) => keys.includes(x)).map((x) => ({ key: x, icon: Be[x][1], title: rt(x), count: count[x] })),
  };
}
function applyLeadCab(value, quiet) {
  if (!leadRole()) return;
  const key = careConfig().key, c = value ? cabInfo(value) : null, ok = !!c && c.v.role === i.role;
  cabSetSpec(key, ok ? c.id : 0);
  setInstallCab(key, ok && c.live === "install" ? c.v.id : ""); /* К-4 — кабинет на своих заказах: раздел «Установка» ему не нужен */
  if (quiet) return;
  i.page = "home";
  i.notice = "";
  T();
}
function applyCabSpec(value) {
  if (leadRole()) return applyLeadCab(value);
  const c = cabInfo(Number(value));
  if (!c || i.role !== "specialist" || k()) return;
  cabSetSpec(careConfig().key, c.id);
  applySpecType(c.live === "orders" ? "doors" : "renovation");
}
/* Панель макета: «Тип специалиста». Это тот же выбор, что на шаге «Чем вы занимаетесь?» и в профиле,
   только одним переключателем: удобно смотреть кабинет каждого типа. В адресе хранится в параметре spec. */
const WM = globalThis.RCWorkMode; /* задаётся в work-mode-core.js, его подключает orders.js */
const SPEC_TYPE_IDS = [WM.TURNKEY, ...WM.WORKS];
const specTypeIds = (value) => String(value || "").split(",").filter((id, n, a) => SPEC_TYPE_IDS.includes(id) && a.indexOf(id) === n);
const specTypeValue = (ids) => SPEC_TYPE_IDS.filter((id) => (ids || []).includes(id)).join(",");
const specTypeLabel = (id) => Et.find((x) => x.id === id)?.label || id;
function specTypeControl() {
  if (leadRole() && i.screen === "cabinet") return cabSpecControl(i.role, cabNow()?.id || 0);
  if (i.role !== "specialist" || k() || i.screen !== "cabinet") return "";
  syncWorkMode(); /* панель рисуется раньше кабинета: формат из ссылки должен быть уже применён */
  const ids = ordersModeIds(careConfig().key) || [WM.TURNKEY];
  const cur = specTypeValue(ids), kinds = WM.kinds(ids), turnkey = WM.isTurnkey(ids);
  const both = specTypeValue([WM.TURNKEY, ...(kinds.length ? kinds : ["doors"])]);
  const opt = (value, label) => `<option value="${value}" ${value === cur && !cabOverlay() ? "selected" : ""}>${r(label)}</option>`;
  const demoMulti = specTypeValue(["doors", "tiles", "painting", "plumbing"]);
  const several = !turnkey && kinds.length > 1 && cur !== demoMulti ? opt(cur, `Мастер · ${kinds.map(specTypeLabel).join(", ")}`) : "";
  const byCab = cabOverlay() ? '<option value="" selected>По специализации</option>' : "";
  return `${cabSpecControl("specialist", cabNow()?.id || 0)}<label>Тип специалиста<select data-control="spec-type" data-testid="spec-type" aria-label="Тип специалиста в макете">${byCab}<optgroup label="Ремонт под ключ">${opt(WM.TURNKEY, "Прораб · под ключ")}${opt(both, "Под ключ и отдельные заказы")}</optgroup><optgroup label="Отдельные виды работ">${opt(demoMulti, "Мастер · несколько направлений")}${several}${WM.WORKS.map((id) => opt(id, `Мастер · ${specTypeLabel(id)}`)).join("")}</optgroup></select></label>`;
}
function applySpecType(value) {
  const ids = specTypeIds(value);
  if (!ids.length || i.role !== "specialist" || k()) return;
  const key = careConfig().key;
  setOrdersMode(key, ids);
  resetOrdersHome(key);
  syncRoutesScope();
  primeRoutesView(key, "list");
  i.page = "home";
  i.notice = "";
  if (cabinetAddress !== null) {
    const q = new URLSearchParams(location.search);
    q.set("spec", specTypeValue(ids));
    history.replaceState(history.state, "", `${location.pathname}?${q}${location.hash}`);
    cabinetAddress = ""; /* адрес пересоберётся под главную нового типа */
  }
  T();
}
const syncRoutesScope = () => { if (i.role === "specialist" && !k()) setRoutesOwnOnly(careConfig().key, routesOwnIds()); };
const saveProfilePatch = (patch) => {
  i.drafts[i.role] = { ...ie(), ...patch };
  if (i.role === "specialist" && !k() && Array.isArray(patch?.services)) setOrdersMode(careConfig().key, patch.services);
};
const ordersConfig = () => ({ ...careConfig(), dictionary: Le, page: leadCab() && i.page === "home" ? "install" : i.page, cabHome: !!leadCab() && i.page === "home", cab: leadCab() ? { code: leadCab().v.code, page: leadCab().v.page } : null, empty: emptyStateActive("home"), org: installRole() ? $e() : "", calcTail: specCalcTail(), dirs: routesOwnIds(), doorRates: () => renderDoorRates({ ...careConfig(), empty: emptyStateActive("routes"), calcHref: i.role === "specialist" ? `../door-calc/wizard.html?ctx=lk&as=inst${specCalcTail()}` : `../door-calc/wizard.html?ctx=lk&as=svc${i.role === "company" ? "&org=company" : ""}` }) });
/* Служба сервиса: раздел «Установка» у магазина и компании, «Мои заказы» у сотрудника (стр. 203–208). */
const installRole = () => (["store", "company"].includes(i.role) && !k()) || (k() && J());
const installActive = () => installRole() && installOn(careConfig().key);
import { projectClients, projectClientRename, projectClientMove, renderClientAppeals, clientAppealsPageTitle, clientAppealsPageMuted, clientAppealsHeaderPill, clientAppealsSubpageBack, hydrateClientAppeals, openClientAppealFromLegacy, resetClientAppealsNav, primeClientAppealsView, primeClientAppealsScan, primeClientAppealsRepairObject, primeAgentObserverClientsFlow, refreshClientPurchaseLedgerForWallet, renderPayProfileReturnBanner, resumePayProfileCategoriesTrip, clearPayProfileReturnContext, getPayProfileReturnContext, clearAllPayProfileReturnContexts, buildClientAppealsStandaloneEmbedCtx, restoreClientAppealsRepairState, snapshotClientAppealsRepairState } from "./client-appeals.js?v=ca47";
import { referredPartnerSnapshots, clientAppealsForHome, clientAppealsOnList, clientsDirection, clientsDirectionsOn, setClientsDirection } from "./client-appeals.js?v=ca47";
import {
  assignmentHandoffModel,
  buildRepairEmbedCtx,
  employeeRepairScopeAllowsDemo,
  observerPublicModel,
  repairObjectById,
  R2_REPAIR_OBJECT_PAGES,
} from "./repair-objects-r2.js";
import { h as renderObserverGuestMain } from "./chunk-KTYMGLZA.js";
import { d as renderAssignmentGuestSection } from "./chunk-UM77QSQJ.js";
import { clientPurchaseLedgerRows } from "./client-purchase-ledger.js";
import { createEmptyStates, renderEmptyState, emptyStateActive, renderDatasetControl, emptyHeaderPill, prepareClientsIntro } from "./empty-states.js?v=clients-intro-default-20261114";
import { entryState, isEntryScreen, renderEntry, hydrateEntry, initializeEntry } from "./registration-entry.js?v=b13";
import {
  renderAccountMenu,
  renderProfileSessionActions,
  renderSignedOut,
  hydrateAccountSession,
} from "./account-session.js";
import { filterDirectory, directionLabel, stageLabel, directoryFacts, directoryFullDirections } from "./partner-directory.js?v=wm1";
import { openSettlementPartner, settlementPartnerSummary } from "./settlement-demo.js?v=rec6";
import {
  certificateIdentity,
  certificateCard as renderCertificateCard,
  certificatePublicModel,
  hydrateCertificateCard,
} from "./certificate-view.js";
import { h as renderCertificateGuestMain, e as renderPartnerProfilePage, j as publicCertificateShareUrl } from "./chunk-QXOSRGZH.js";
import { qrRasterDataUrl } from "./qrcode-bundle-api.js";
import { demoRandomId } from "./demo-random-id.js";
import {
  certificateGuestHash,
  observerDesignSampleModel,
  recommendationGuestHash,
  recommendationDesignSampleHash,
  recommendationDesignSampleModel,
  recommendationPublicModel,
} from "./guest-embed-payloads.js";
import { e as renderRecommendationGuestMain, a as publicRecommendationShareUrl } from "./chunk-BTQ7FRMV.js";
import {
  renderPartners,
  renderWallet,
  renderBankDetails,
  hydrateCabinet,
  showPartnerInvitations,
  showWalletSection,
  openWalletMasterLedger,
} from "./cabinet-sections.js?v=b10";
import "./chunk-5TBO732O.js";

async function buildCertificateGuestEmbedExtras(publicModel) {
  if (!publicModel) return {};
  let shareUrl = "";
  try {
    shareUrl = publicCertificateShareUrl(publicModel);
  } catch (_) {
    shareUrl = String(publicModel.code || "");
  }
  const qrText =
    shareUrl && shareUrl.length <= 1800 ? shareUrl : String(publicModel.code || "RemCard");
  const qrDataUrl = await qrRasterDataUrl(qrText);
  const offers = publicModel.offers?.length
    ? publicModel.offers
    : [
        {
          name: publicModel.seller,
          city: publicModel.city,
          category: publicModel.category,
          discount: publicModel.discount,
        },
      ];
  const partnerProfileHtmlByIndex = offers.map((_, index) => {
    try {
      return renderPartnerProfilePage(publicModel, index);
    } catch (_) {
      return "";
    }
  });
  return { qrDataUrl, shareUrl, partnerProfileHtmlByIndex };
}
async function buildRecommendationGuestEmbedExtras(publicModel) {
  if (!publicModel) return {};
  let shareUrl = "";
  try {
    shareUrl = publicRecommendationShareUrl(publicModel);
  } catch (_) {
    shareUrl = String(publicModel.code || "");
  }
  const qrText =
    shareUrl && shareUrl.length <= 1800 ? shareUrl : String(publicModel.code || "RemCard");
  const qrDataUrl = await qrRasterDataUrl(qrText);
  return { qrDataUrl: qrDataUrl || "", shareUrl: shareUrl || "" };
}
async function enrichStandaloneEmbedPayload(pageN, payload) {
  if (pageN === 139 && payload?.publicModel) {
    const extras = await buildCertificateGuestEmbedExtras(payload.publicModel);
    return { ...payload, ...extras };
  }
  if (pageN === 140 && payload?.publicModel) {
    const extras = await buildRecommendationGuestEmbedExtras(payload.publicModel);
    return { ...payload, ...extras };
  }
  return payload;
}
var xe =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
function Ke(e, t) {
  return `<button class="btn ${t ? "action-saved" : "primary"}" type="submit" data-save-label="${e}">${t ? xe + "Сохранено" : e}</button>`;
}
function Ye(e) {
  let t = e?.querySelector("[data-save-label]");
  (t &&
    (t.classList.remove("action-saved"),
    t.classList.add("primary"),
    (t.textContent = t.dataset.saveLabel)),
    e?.querySelector("[data-save-result]")?.remove());
}
var Je = () =>
    '<p class="action-result" data-save-result role="status">Данные сохранены в макете до обновления страницы. Ничего не опубликовано.</p>',
  X,
  jt;
function Re() {
  (clearTimeout(jt), X?.remove(), (X = null));
}
function U(e, t = "success") {
  (Re(),
    (X = document.createElement("div")),
    (X.className = `action-toast action-${t}`),
    X.setAttribute("role", "status"),
    X.setAttribute("aria-live", "polite"),
    X.setAttribute("popover", "manual"));
  let a = document.createElement("span");
  (a.setAttribute("aria-hidden", "true"),
    t === "success"
      ? (a.innerHTML = xe)
      : (a.textContent = t === "error" ? "!" : "i"));
  let s = document.createElement("span");
  s.textContent = e;
  let n = document.createElement("button");
  ((n.type = "button"),
    (n.textContent = "Закрыть"),
    n.setAttribute("aria-label", "Закрыть сообщение"),
    n.addEventListener("click", Re),
    X.append(a, s, n),
    document.body.append(X),
    X.showPopover
      ? X.showPopover()
      : (document.querySelector("dialog[open]") || document.body).append(X),
    (jt = setTimeout(Re, 8e3)));
}
function invitationShareBlock(partnerName, terms, comment) {
  const lines = terms ? terms.rates.filter(x => !x.isExcluded).map(x => `${x.name}: ${x.rate}%`).join("\n") : "";
  const text = `Здравствуйте, ${partnerName}! ${String(Ue()).replace(/\s*·\s*демо$/i,"")} приглашает вас к сотрудничеству в RemCard.\n` +
    (terms ? `Предлагаю такие условия за рекомендации:\n${lines}\nСрок скидки: ${terms.days} дн. Покупок: ${terms.operations}.\n` : "Предлагаю обсудить условия сотрудничества.\n") +
    (comment ? `\n${comment}\n` : "") +
    `\nПриглашение уже ждёт вас в кабинете: войдите в RemCard и откройте раздел «Партнёры» -> «Входящие». Повторная регистрация не нужна.\nhttps://prof.remcard.ru/partners`;
  return `<section class="invite-share" data-testid="invite-share"><h3>Партнёр получит уведомление</h3><p class="small">В кабинете RemCard, а также в MAX или Telegram, если мессенджер подключён в его профиле. Принять приглашение он сможет в разделе «Партнёры» -> «Входящие».</p><h3>Знаете партнёра лично?</h3><p class="small">Отправьте ему то же предложение сами: скопируйте готовый текст и вставьте в мессенджер.</p><label class="field">Готовый текст<textarea id="share-copy" rows="8" readonly>${r(text)}</textarea></label>${d("Скопировать текст", "copy-link-message", "primary")}<p class="small" id="copy-result" role="status"></p></section>`;
}
async function Qe(e, t, a, s) {
  if (e.disabled) return;
  e.dataset.copyLabel ||= e.textContent;
  let n = e.dataset.copyLabel;
  (e.classList.remove("action-saved"),
    (e.disabled = !0),
    e.setAttribute("aria-busy", "true"),
    (e.textContent = "Копируем…"),
    a && ((a.textContent = "Копируем…"), a.classList.remove("action-result")));
  try {
    if (!navigator.clipboard?.writeText)
      throw new Error("clipboard unavailable");
    if ((await navigator.clipboard.writeText(t), !e.isConnected)) return;
    ((e.innerHTML = xe + "Скопировано"),
      e.classList.add("action-saved"),
      a &&
        ((a.textContent = "Скопировано. Можно вставить в сообщение."),
        a.classList.add("action-result")));
  } catch {
    if (!e.isConnected) return;
    ((e.textContent = n),
      e.classList.remove("action-saved"),
      a &&
        ((a.textContent =
          "Не удалось скопировать автоматически. Текст выделен: скопируйте его вручную."),
        a.classList.remove("action-result")),
      s?.focus(),
      s?.select());
  } finally {
    ((e.disabled = !1), e.removeAttribute("aria-busy"));
  }
}
function Lt(e) {
  let t = new Map(),
    a = new Map(),
    s = new Map(),
    n = null,
    l = e.escape,
    o = (m) => (
      t.has(m) ||
        t.set(m, {
          q: "",
          archive: "active",
          status: "",
          sort: "newest",
          size: m === "partners" || m.startsWith("partners-out-") ? 10 : 25,
          page: 1,
          view: "list",
          selected: new Set(),
          feedback: null,
          partnerType: "", specialization: "", city: "", stage: "",
        }),
      t.get(m)
    ),
    b = (m) => `data-coll-key="${l(m)}"`,
    A = (m, c, g, h = "") =>
      `<button type="button" class="btn" ${b(m)} data-coll-action="${c}" ${h}>${g}</button>`,
    x = (m) =>
      a
        .get(m)
        .items.filter((c) => !c.deleted)
        .map((c, g) => ({
          item: c,
          index: g,
          ...(a.get(m).describe || e.describe)(a.get(m).type, c),
        })),
    te = (m) => {
      let c = o(m),
        g = c.q.trim().toLocaleLowerCase("ru"),
        h = x(m).filter(
          (y) =>
            (a.get(m).type === "partners" && partnerIsHidden(y.item, m)
              ? c.archive === "hidden"
              : c.archive === "archive" ? !!y.item.archived : c.archive === "active" && !y.item.archived) &&
            (!c.status || y.status === c.status) &&
            (a.get(m).type !== "partners" || filterDirectory([y.item], { q: "", type: c.partnerType, specialization: c.specialization, city: c.city, stage: c.stage }, Le).length > 0) &&
            (!g ||
              `${y.name} ${y.detail} ${y.search || ""}`
                .toLocaleLowerCase("ru")
                .includes(g) || a.get(m).type === "partners" && filterDirectory([y.item], { q: g }, Le).length > 0),
        );
      return (
        h.sort((y, q) =>
          c.sort === "name"
            ? y.name.localeCompare(q.name, "ru")
            : c.sort === "status"
              ? y.status.localeCompare(q.status, "ru")
              : q.index - y.index,
        ),
        h
      );
    },
    le = (m) => {
      let c = o(m),
        g = te(m);
      return (
        (c.page = Math.max(
          1,
          Math.min(c.page, Math.ceil(g.length / c.size) || 1),
        )),
        g.slice((c.page - 1) * c.size, c.page * c.size)
      );
    };
  function re(m) {
    let c = o(m),
      g = a.get(m),
      h = te(m),
      y = x(m),
      hidden = g.type === "partners" ? y.filter((S) => partnerIsHidden(S.item, m)).length : 0,
      q = y.filter((S) => S.item.archived && !(g.type === "partners" && partnerIsHidden(S.item, m))).length,
      j = [...new Set(y.map((S) => S.status))];
    const partnerOptions = g.type === "partners" ? `<div class="active-partner-main-filters" data-testid="active-partner-filters"><label class="field">Тип партнёра<select ${b(m)} data-coll-control="partnerType" data-testid="active-partner-type"><option value="">Все типы</option>${["agent", "specialist", "store", "company"].map((type) => `<option value="${type}" ${c.partnerType === type ? "selected" : ""}>${l(ee[type].label)}</option>`).join("")}</select></label><label class="field">Специализация<select ${b(m)} data-coll-control="specialization" data-testid="active-partner-specialization"><option value="">Все специализации</option>${["services", "products"].map((group) => `<optgroup label="${group === "services" ? "Работы и услуги" : "Товары и материалы"}">${Le[group].map((item) => `<option value="${group}:${l(item.id)}" ${c.specialization === `${group}:${item.id}` ? "selected" : ""}>${l(item.label)}</option>`).join("")}</optgroup>`).join("")}</select></label></div>` : "";
    const extraPartners = g.type === "partners" ? `<label class="field">Город<select ${b(m)} data-coll-control="city" data-testid="active-partner-city"><option value="">Все города</option>${[...new Set(g.items.map((item) => item.city).filter(Boolean))].sort((first, second) => first.localeCompare(second, "ru")).map((city) => `<option value="${l(city)}" ${c.city === city ? "selected" : ""}>${l(city)}</option>`).join("")}</select></label><label class="field">Этап ремонта<select ${b(m)} data-coll-control="stage" data-testid="active-partner-stage"><option value="">Все этапы</option>${Le.stages.map((item) => `<option value="${l(item.id)}" ${c.stage === item.id ? "selected" : ""}>${l(item.label)}</option>`).join("")}</select></label>` : "";
    const chips = g.type === "partners" ? [["partnerType", c.partnerType ? `Тип: ${ee[c.partnerType]?.label || c.partnerType}` : ""], ["specialization", directionLabel(Le, c.specialization)], ["city", c.city ? `Город: ${c.city}` : ""], ["stage", c.stage ? `Этап: ${stageLabel(Le, c.stage)}` : ""]].filter(([, label]) => label) : [];
    return `${partnerOptions}<div class="collection-tools"><label class="field collection-search">Поиск<input type="search" ${b(m)} data-coll-control="q" value="${l(c.q)}" placeholder="${g.type === "clients" ? "Имя, контакт, город или задача" : "Название, партнёр или категория"}"></label>
      <label class="field">Показывать<select ${b(m)} data-coll-control="archive"><option value="active" ${c.archive === "active" ? "selected" : ""}>Активные (${y.length - q - hidden})</option><option value="archive" ${c.archive === "archive" ? "selected" : ""}>Архив (${q})</option>${g.type === "partners" ? `<option value="hidden" ${c.archive === "hidden" ? "selected" : ""}>Скрытые (${hidden})</option>` : ""}</select></label>
      <details class="collection-filters" ${c.status || c.sort !== "newest" || c.city || c.stage ? "open" : ""}><summary>${g.type === "partners" ? "Ещё фильтры и сортировка" : "Фильтры и сортировка"}</summary><div class="row">${extraPartners}<label class="field">Статус<select ${b(m)} data-coll-control="status"><option value="">Все</option>${j.map((S) => `<option value="${l(S)}" ${c.status === S ? "selected" : ""}>${l(S)}</option>`).join("")}</select></label><label class="field">Порядок<select ${b(m)} data-coll-control="sort">${[
        ["newest", "Сначала новые"],
        ["name", "По названию"],
        ["status", "По статусу"],
      ]
        .map(
          ([S, p]) =>
            `<option value="${S}" ${c.sort === S ? "selected" : ""}>${p}</option>`,
        )
        .join("")}</select></label></div></details>
      <div class="segment collection-view" aria-label="Вид списка">${["list", "cards"].map((S) => `<button ${b(m)} data-coll-action="view-${S}" aria-pressed="${c.view === S}">${S === "list" ? "Список" : "Карточки"}</button>`).join("")}</div></div>
      ${chips.length ? `<div class="directory-active" aria-label="Применённые фильтры партнёров">${chips.map(([field, label]) => A(m, `clear-${field}`, `${l(label)} ×`, `aria-label="Снять фильтр ${l(label)}"`)).join("")}</div>` : ""}
      <div class="collection-count"><span>Найдено: ${h.length}</span>${c.q || c.status || c.archive !== "active" || chips.length ? A(m, "reset", "Сбросить фильтры") : ""}<small>${g.readOnly ? l(g.readOnlyHint || "Доступен просмотр. Управление выполняет уполномоченный сотрудник.") : c.archive === "archive" ? "Архив не отключает ссылки и не расторгает сотрудничество." : "Выделите записи, чтобы работать с ними вместе."}</small></div>`;
  }
  function K(m) {
    let c = o(m),
      g = a.get(m),
      h = c.selected.size;
    if (!h || g.readOnly || c.archive === "hidden") return "";
    let y =
      c.archive === "archive"
        ? [["restore", "Вернуть из архива"]]
        : [["archive", "В архив"]];
    return (
      ["certificates", "invitations"].includes(g.type) &&
        y.push([
          "disable",
          g.type === "certificates"
            ? "Отключить сертификаты"
            : "Отключить ссылки",
        ]),
      g.type !== "partners" && y.push(["delete", "Удалить"]),
      `<div class="collection-bulk" role="region" aria-label="Массовые действия"><strong>Выбрано: ${h}</strong><div class="row">${y.map(([q, j]) => A(m, q, j)).join("")}${A(m, "clear", "Снять выбор")}</div><div class="row">${A(m, "select-all", `Выбрать все найденные (${te(m).length})`)}<small>Это отдельное действие, не только текущая страница.</small></div></div>`
    );
  }
  function Q(m) {
    let c = o(m).feedback;
    return c
      ? `<div class="notice collection-feedback" data-tone="${c.failures?.length ? "partial" : "success"}" role="status"><strong>${c.failures?.length ? "" : xe}${l(c.title)}</strong>${c.failures?.length ? `<details><summary>Почему не выполнено: ${c.failures.length}</summary><ul>${c.failures.map((g) => `<li>${l(g.name)}: ${l(g.reason)}</li>`).join("")}</ul><p>Эти записи остались выделенными. Повторите действие или снимите выбор.</p></details>` : ""}</div>`
      : "";
  }
  function u(m) {
    let c = o(m),
      g = a.get(m),
      h = le(m),
      y = h.filter((S) => c.selected.has(S.item.id)).length,
      q = (S) =>
        g.readOnly
          ? ""
          : `<input type="checkbox" ${b(m)} data-coll-select="${l(S.item.id)}" ${c.selected.has(S.item.id) ? "checked" : ""} aria-label="Выбрать ${l(S.name)}">`,
      j = g.readOnly
        ? ""
        : `<label class="collection-select-page"><input type="checkbox" ${b(m)} data-coll-page ${y === h.length && h.length ? "checked" : ""} ${y > 0 && y < h.length ? 'data-partial="true"' : ""} ${h.length ? "" : "disabled"}> Выбрать страницу (${h.length})</label>`;
    return h.length
      ? c.view === "cards"
        ? `${j}<div class="collection-cards">${h.map((S) => `<div class="collection-card-shell ${c.selected.has(S.item.id) ? "selected" : ""}" data-record-id="${l(S.item.id)}">${g.readOnly ? "" : `<label class="collection-card-select">${q(S)} Выбрать</label>`}${(g.card || e.card)(g.type, S.item, m, g.readOnly)}</div>`).join("")}</div>`
        : `${j}<table class="collection-table collection-table--certificates"><thead><tr><th class="select-col">${g.type === "partners" && !g.readOnly ? `<input type="checkbox" ${b(m)} data-coll-page aria-label="Выбрать все на странице" ${y === h.length ? "checked" : ""} ${y > 0 && y < h.length ? 'data-partial="true"' : ""}>` : '<span class="sr-only">Выбор</span>'}</th><th>${g.type === "clients" ? "Клиент" : "Название"}</th><th>${l(g.detailTitle || "Подробности")}</th><th>Статус</th><th><span class="sr-only">Действия</span></th></tr></thead><tbody>${h.map((S) => `<tr class="${c.selected.has(S.item.id) ? "selected" : ""}" data-record-id="${l(S.item.id)}"><td class="select-col">${q(S)}</td><td>${g.type === "partners" ? partnerListIdentity(S.item, m, S.caption) : `<button class="collection-open" ${b(m)} data-coll-open="${l(S.item.id)}">${l(S.name)}</button>${S.caption ? `<small>${l(S.caption)}</small>` : ""}`}</td><td class="collection-detail">${g.renderDetail ? g.renderDetail(g.type, S.item) : l(S.detail)}</td><td>${g.type === "partners" ? partnerListStatus(S.item, m, S.status) : `<span class="pill">${l(S.status)}</span>`}</td><td class="collection-row-action">${(g.rowActions || e.rowActions)(g.type, S.item, m, g.readOnly, true)}</td></tr>`).join("")}</tbody></table>`
      : `<section class="panel collection-empty"><h3>Записей не найдено</h3><p class="muted">${l(c.q || c.status ? "Попробуйте другие условия поиска." : c.archive === "archive" ? "В архиве пока нет записей." : g.empty || "Пока нет записей.")}</p></section>`;
  }
  function $(m) {
    a.set(m.key, m);
    let c = m.key,
      g = o(c),
      h = new Set(m.items.filter((j) => !j.deleted).map((j) => j.id));
    for (let j of g.selected) h.has(j) || g.selected.delete(j);
    let y = te(c),
      q = Math.max(1, Math.ceil(y.length / g.size));
    return (
      le(c),
      `<section class="collection" data-collection="${l(c)}" aria-label="${l(m.title || "Список записей")}">${re(c)}${Q(c)}${K(c)}${u(c)}
      <div class="collection-footer"><label class="field">На странице<select ${b(c)} data-coll-control="size">${(m.type === "partners" ? [10, 25, 50] : [25, 50, 100]).map((j) => `<option ${g.size === j ? "selected" : ""}>${j}</option>`).join("")}</select></label><span>Страница ${g.page} из ${q}</span><div class="row">${A(c, "prev", "Назад", g.page <= 1 ? "disabled" : "")}${A(c, "next", "Далее", g.page >= q ? "disabled" : "")}</div></div>
      ${m.seed !== !1 ? `<details class="collection-demo"><summary>Проверить макет с большим списком</summary><p class="small">Добавит до 80 вымышленных записей только в этот просмотр. На одной записи можно проверить повтор после временной ошибки.</p>${A(c, "seed", "Добавить 80 демозаписей")}</details>` : ""}</section>`
    );
  }
  function v() {
    (document
      .querySelectorAll("[data-coll-page]")
      .forEach((m) => (m.indeterminate = m.dataset.partial === "true")),
      e.afterPaint?.());
  }
  function I(m) {
    let c = document.querySelector(`[data-collection="${CSS.escape(m)}"]`);
    if (!c) return;
    let g = document.activeElement,
      h = g?.dataset.collControl,
      y = g?.selectionStart,
      q = g?.selectionEnd,
      j = ["data-coll-select", "data-coll-page", "data-coll-action"].find((f) =>
        g?.hasAttribute(f),
      ),
      S = j ? g.getAttribute(j) : null,
      p = window.scrollY;
    if (((c.outerHTML = compactPartnerCollection($(a.get(m)))), v(), h)) {
      let f = document.querySelector(
        `[data-collection="${CSS.escape(m)}"] [data-coll-control="${h}"]`,
      );
      (f?.focus({ preventScroll: !0 }),
        y != null && f?.setSelectionRange && f.setSelectionRange(y, q));
    } else
      j &&
        document
          .querySelector(
            `[data-collection="${CSS.escape(m)}"] [${j}="${CSS.escape(S)}"]`,
          )
          ?.focus({ preventScroll: !0 });
    window.scrollTo(0, p);
  }
  function F(m, c, g) {
    let h = a.get(m),
      y = o(m),
      q = [],
      j = 0;
    for (let p of g) {
      let f = h.items.find((M) => M.id === p);
      if (!f || f.deleted) {
        q.push({
          id: p,
          name: p,
          reason: "Запись больше недоступна.",
        });
        continue;
      }
      let w = (h.describe || e.describe)(h.type, f),
        L = e.canApply(h.type, f, c);
      if (
        (!L &&
          f.demoFailOnce &&
          ((f.demoFailOnce = !1),
          (L = "Временная ошибка \xB7 демо. Можно повторить.")),
        L)
      ) {
        q.push({ id: p, name: w.name, reason: L });
        continue;
      }
      (c === "archive" && (f.archived = !0),
        c === "restore" && (f.archived = !1),
        c === "disable" && (f.disabled = !0),
        c === "delete" &&
          ((f.deleted = !0),
          ["certificates", "invitations"].includes(h.type) &&
            f.negotiation !== "accepted" &&
            !f.accepted &&
            (f.disabled = !0)),
        h.onItemChange?.(f, c),
        j++);
    }
    y.selected = new Set([...y.selected].filter((p) => !g.includes(p)).concat(q.map((p) => p.id)));
    let S = {
      archive: "Архивировано",
      restore: "Восстановлено",
      disable:
        h.type === "certificates"
          ? "Сертификатов отключено"
          : "Ссылок отключено",
      delete: "Удалено из списка",
    };
    ((y.feedback = {
      title: `${S[c]}: ${j}. Не выполнено: ${q.length}.`,
      failures: q,
    }),
      (n = null),
      e.closeModal(),
      e.refresh(),
      v(),
      U(y.feedback.title, q.length ? (j ? "info" : "error") : "success"));
  }
  function ae(m, c, ids = null) {
    let g = ids || [...o(m).selected];
    if (!g.length) return;
    let h = a.get(m);
    if (["archive", "restore"].includes(c)) {
      F(m, c, g);
      return;
    }
    let y =
      h.type === "clients"
        ? "Клиенты с покупками или связанными сертификатами не будут удалены. Их можно архивировать."
        : c === "disable"
          ? h.type === "certificates"
            ? "Новые использования выбранных сертификатов будут запрещены, в том числе по сохранённым QR и ссылкам. Покупки, бонусы и расчёты сохраняются. Записи с операциями или обязательствами не отключаются; для них доступен архив."
            : "Действующие ссылки перестанут работать. Принятые сотрудники, партнёрства, покупки и расчёты не отменяются."
          : "Карточки исчезнут из списка, неиспользованные ссылки перестанут работать. Записи с покупками или обязательствами не удаляются; история сохраняется.";
    ((n = { key: m, action: c, ids: g }),
      e.modal(
        c === "delete" ? "Подтвердите удаление" : "Подтвердите отключение",
        `<p>Выбрано записей: <strong>${g.length}</strong>.</p><div class="notice">${y}</div><details open><summary>Выбранные записи</summary><ul class="collection-confirm-list">${g
          .map((q) => {
            let j = h.items.find((S) => S.id === q);
            return `<li>${l(j ? e.describe(h.type, j).name : q)}</li>`;
          })
          .join(
            "",
          )}</ul></details><div class="row">${A(m, "cancel", "Отмена")}${A(m, "confirm", c === "delete" ? "Да, удалить" : "Да, отключить")}</div><small>Это действие только с демонстрационными данными прототипа.</small>`,
      ));
  }
  return {
    render: $,
    register(config) { a.set(config.key, config); o(config.key); },
    hydrate: v,
    reset() {
      (t.clear(), a.clear(), s.clear(), (n = null));
    },
    savePosition(m) {
      s.set(m, window.scrollY);
    },
    restorePosition(m) {
      requestAnimationFrame(() => window.scrollTo(0, s.get(m) || 0));
    },
    input(m) {
      let c = m.target;
      if (!c.matches("[data-coll-control=q]")) return !1;
      let g = c.dataset.collKey,
        h = o(g);
      return (
        (h.q = c.value),
        (h.page = 1),
        h.selected.clear(),
        (h.feedback = null),
        I(g),
        !0
      );
    },
    change(m) {
      let c = m.target,
        g = c.dataset.collKey;
      if (!g) return !1;
      let h = o(g);
      if (c.hasAttribute("data-coll-select"))
        c.checked
          ? h.selected.add(c.dataset.collSelect)
          : h.selected.delete(c.dataset.collSelect);
      else if (c.hasAttribute("data-coll-page"))
        for (let y of le(g))
          c.checked ? h.selected.add(y.item.id) : h.selected.delete(y.item.id);
      else if (c.dataset.collControl) {
        let y = c.dataset.collControl;
        if (y === "q") return !0;
        ((h[y] = y === "size" ? Number(c.value) : c.value),
          (h.page = 1),
          ["archive", "status", "partnerType", "specialization", "city", "stage"].includes(y) &&
            (h.selected.clear(), (h.feedback = null)));
      } else return !1;
      return (I(g), !0);
    },
    click(m) {
      let c = m.target.closest("[data-coll-action],[data-coll-open],[data-coll-item-action]");
      if (!c) return !1;
      let g = c.dataset.collKey,
        h = o(g),
        y = a.get(g),
        q = c.dataset.collAction;
      if (!y) return true;
      if (q?.startsWith("clear-") && ["partnerType", "specialization", "city", "stage"].includes(q.slice(6))) {
        h[q.slice(6)] = ""; h.page = 1; h.selected.clear(); h.feedback = null; I(g); return true;
      }
      if (c.dataset.collItemAction) {
        const item = y.items.find((p) => p.id === c.dataset.collId && !p.deleted);
        if (!item) return true;
        const action = c.dataset.collItemAction === "archive" && item.archived ? "restore" : c.dataset.collItemAction;
        const reason = y.readOnly ? "Доступен только просмотр. Управление выполняет уполномоченный сотрудник." : e.canApply(y.type, item, action);
        if (reason) {
          e.modal("Действие недоступно", `<p class="notice">${l(reason)}</p>`);
          return true;
        }
        if (["archive", "restore", "delete"].includes(action)) ae(g, action, [item.id]);
        else e.itemAction(y.type, item, action, g);
        return true;
      }
      if (c.dataset.collOpen || q?.startsWith("open-")) {
        let j = c.dataset.collOpen || q.slice(5),
          S = y.items.find((p) => p.id === j);
        return (S && (s.set(g, window.scrollY), (y.open || e.open)(y.type, S, g)), !0);
      }
      return q === "confirm"
        ? (n?.key === g && F(g, n.action, [...n.ids]), !0)
        : q === "cancel"
          ? ((n = null), e.closeModal(), !0)
          : ["archive", "restore", "delete", "disable"].includes(q)
            ? (ae(g, q), !0)
            : ((q === "view-list" || q === "view-cards") &&
                (h.view = q.slice(5)),
              q === "clear" && h.selected.clear(),
              q === "select-all" &&
                (h.selected = new Set(te(g).map((j) => j.item.id))),
              q === "prev" && h.page--,
              q === "next" && h.page++,
              q === "reset" &&
                ((h.q = ""),
                (h.partnerType = ""), (h.specialization = ""), (h.city = ""), (h.stage = ""),
                (h.status = ""),
                (h.archive = "active"),
                (h.page = 1),
                h.selected.clear(),
                (h.feedback = null)),
              q === "seed"
                ? (e.seed(y.type),
                  (h.page = 1),
                  (h.feedback = {
                    title:
                      "Демонстрационный набор добавлен. Реальные данные не затронуты.",
                  }),
                  e.refresh(),
                  !0)
                : (I(g), !0));
    },
  };
}
var It = Object.entries({
    doors: "Двери",
    tiles: "Плитка",
    plumbing: "Сантехника",
    electrical: "Электротовары",
    flooring: "Напольные покрытия",
    paint: "Краска / ЛКМ",
    wallpaper: "Обои",
    lighting: "Освещение",
    furniture: "Мебель",
    kitchen: "Кухни",
    tools: "Инструменты",
    handles: "Фурнитура и замки",
    windows: "Окна",
    curtains: "Шторы",
    construction: "Стройматериалы",
    garden: "Сад и огород",
    heating: "Водоснабжение и отопление",
    bath_sauna: "Бани и сауны",
    pools: "Бассейны",
    textile: "Текстиль для дома",
    ceilings: "Потолки",
    decor: "Декор",
    gates: "Ворота",
    fireplaces: "Камины",
    smart_home: "Умный дом",
    climate: "Климат",
  }).map(([e, t]) => ({ id: e, label: t })),
  Et = Object.entries({
    tiles: "Плитка",
    flooring: "Напольные покрытия",
    doors: "Двери",
    plumbing: "Сантехника",
    electrical: "Электрика",
    painting: "Покраска и штукатурка",
    ceilings: "Потолки",
    demolition: "Демонтаж",
    design: "Дизайн интерьера",
    landscape: "Ландшафтный дизайн",
    appraisal: "Оценка недвижимости",
    planning: "Планирование",
    rough: "Черновые работы",
    engineering: "Инженерные работы",
    finishing: "Чистовая отделка",
    renovation: "Ремонт под ключ",
    safety: "Безопасность",
    kitchen: "Кухни и мебель",
    windows: "Окна и балконы",
    climate: "Кондиционирование",
    construction: "Строительство",
    furniture: "Сборка мебели",
  }).map(([e, t]) => ({ id: e, label: t })),
  ta = [
    "Диагностика",
    "Планирование",
    "Согласования",
    "Нулевой цикл",
    "Демонтаж",
    "Конструктив",
    "Оболочка дома",
    "Инженерия",
    "Черновая отделка",
    "Чистовая отделка",
    "Оборудование",
    "Приёмка",
  ].map((e, t) => ({ id: `L1-${t}`, label: e })),
  Le = { products: It, services: Et, stages: ta };
function Xe(e, t = !1) {
  return {
    ...e,
    products: t ? [] : e.products || [],
    services: e.services || [],
    stages: e.stages || [],
    primary: t && e.primary?.startsWith("products:") ? "" : e.primary || "",
  };
}
var Ie = (e) => [
  ...It.filter((t) => (e.products || []).includes(t.id)).map(
    (t) => `Товар: ${t.label}${isOwnPending(t) ? ` · ${OWN_PENDING}` : ""}`,
  ),
  ...Et.filter((t) => (e.services || []).includes(t.id)).map(
    (t) => `Услуга: ${t.label}${isOwnPending(t) ? ` · ${OWN_PENDING}` : ""}`,
  ),
  ...ta
    .filter((t) => (e.stages || []).includes(t.id))
    .map((t) => `Этап: ${t.label}`),
];
function Ee(
  e,
  {
    servicesOnly: t = e.querySelector("[data-direction-picker]")?.dataset
      .servicesOnly === "true",
  } = {},
) {
  let a = new FormData(e),
    s = {};
  for (let l of Object.keys(Le))
    s[l] =
      t && l === "products"
        ? []
        : a.getAll(l).filter((o) => Le[l].some((b) => b.id === o));
  let n = a.get("primary") || "";
  return (
    (s.primary = ["products", "services"].some((l) =>
      s[l].some((o) => `${l}:${o}` === n),
    )
      ? n
      : ""),
    s
  );
}
function At(e, t) {
  return (
    '<option value="">Без основного</option>' +
    ["products", "services"]
      .flatMap((a) =>
        Le[a]
          .filter((s) => (e[a] || []).includes(s.id))
          .map(
            (s) =>
              `<option value="${a}:${s.id}" ${e.primary === `${a}:${s.id}` ? "selected" : ""}>${a === "products" ? "Товар" : "Услуга"}: ${t(s.label)}</option>`,
          ),
      )
      .join("")
  );
}
/* Товары, услуги и этапы выбираются общим блоком «Путь ремонта». Форма читает значения из скрытых полей:
   их обновляет обработчик change ниже, этапы берутся с пути. */
const hiddenDirs = (e, t) =>
  ["products", "services", "stages"]
    .flatMap((g) => (e[g] || []).map((id) => `<input type="hidden" name="${g}" value="${t(id)}">`))
    .join("");
function Ze(
  e,
  t,
  { catalog: a = !1, servicesOnly: s = !1, copyAvailable = false, role = "store" } = {},
) {
  e = Xe(e, s);
  const dirs = { products: [...e.products], services: [...e.services] };
  return `<div class="direction-picker" data-direction-picker data-services-only="${s}">
    <p class="small">${s ? "Отметьте свои специальности. Этапы ремонта загорятся сами." : "Отметьте товары и услуги. Этапы ремонта загорятся сами."}</p>
    ${directionsPickerHtml({ dirs, dictionary: Le, sets: s ? ["services"] : directionSets(role), esc: t, tid: a ? "cat-dirs" : "prof-dirs" })}
    <div data-direction-hidden hidden>${hiddenDirs(e, t)}</div>
    ${a ? `<button type="button" class="btn direction-edit-link" data-catalog-action="copy-directions" ${copyAvailable ? "" : "disabled"}>Взять из профиля</button>` : `<label class="field" data-direction-primary ${e.products.length || e.services.length ? "" : "hidden"}>Основное направление <span class="profile-field-status">Дополнительно</span><select name="primary">${At(e, t)}</select></label>`}
  </div>`;
}
function Ot(e, t) {
  let a = e.target.closest("[data-direction-picker]");
  if (!a) return !1;
  if (e.target.closest("rc-role-path")) return !0;
  let s = Ee(a.closest("form")),
    n = a.querySelector("[data-direction-primary]");
  return (
    n &&
      ((n.hidden = !(s.products.length || s.services.length)),
      (n.querySelector("select").innerHTML = At(s, t))),
    !1
  );
}
document.addEventListener("change", (e) => {
  const picker = e.target.closest?.("[data-direction-picker]");
  const read = picker && directionsRead(e.target, Le);
  if (!read) return;
  const box = picker.querySelector("[data-direction-hidden]");
  box.innerHTML = hiddenDirs(read, (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`));
  box.dispatchEvent(new Event("input", { bubbles: true }));
});
var et = {
    website: "Нет сайта",
    telegram: "Нет Telegram",
    publicEmail: "Нет email для клиентов",
    publicPhone: "Нет телефона для клиентов",
    channel: "Нет канала или страницы",
    contactEmail: "Нет email для связи",
    contactPhone: "Нет телефона для связи",
  },
  Me = (e, t) => e[`no_${t}`] === !0;
function tt(e, t, a) {
  let s = et[e];
  if (!s) return "";
  let n = Me(t, e);
  return `<label class="direction-option availability-choice"><input type="checkbox" name="no_${e}" data-no-field="${e}" ${n ? "checked" : ""}><span>${a(s)}</span></label><small data-absence-note="${e}" ${n ? "" : "hidden"}>Учтено. Можно добавить позже.</small>`;
}
function Nt(e) {
  let t = e.target.closest("[data-no-field]");
  if (!t) return;
  let a = t.closest("form"),
    s = t.dataset.noField;
  if (!Object.hasOwn(et, s)) return;
  let n = a.elements.namedItem(s);
  if (!n) return;
  ((n.disabled = t.checked), (n.hidden = t.checked));
  let l = a.querySelector(`[data-absence-note="${s}"]`);
  l && (l.hidden = !t.checked);
}
function Fe(e, { retainDraft: t = !1 } = {}) {
  let a = {};
  for (let s of Object.keys(et)) {
    let n = e.querySelector(`[data-no-field="${s}"]`);
    if (!n) continue;
    a[`no_${s}`] = n.checked;
    let l = String(e.elements.namedItem(s)?.value || "").trim();
    a[s] = n.checked && !t ? "" : l;
  }
  return a;
}
function Ae(e) {
  let t = { ...e };
  for (let a of Object.keys(et)) Me(t, a) && (t[a] = "");
  return t;
}
var Pe = {
  publicPhone: "Телефон",
  publicEmail: "Email",
  telegram: "Telegram",
  website: "Сайт с контактами",
};
function Tt(e, t) {
  return validContact(e, t);
}
function at(e) {
  let t = Ae(e),
    a = Object.keys(Pe);
  return {
    ready: a.some((s) => Tt(s, t[s])),
    invalid: a.filter((s) => String(t[s] || "").trim() && !Tt(s, t[s])),
  };
}
function Rt(e) {
  let t = e.escape,
    a = new Map(),
    s = () => ["store", "company"].includes(e.role()),
    n = () => e.role() === "specialist",
    l = () => e.organizationBranches?.() || [];
  const seed = () =>
    profileCatalogSeed(e.data(), { organization: s(), specialist: n() });
  function o() {
    if (!a.has(e.role())) {
      let v = seed();
      a.set(e.role(), {
        prepared: !0,
        step: "card",
        values: v,
        saved: structuredClone(v),
        status: "draft",
        dirty: !1,
        error: "",
        preview: !1,
        touched: {},
        savedTouched: {},
        prefillImported: new Set(
          Object.keys(v).filter((key) => hasCatalogValue(v[key])),
        ),
      });
    }
    let u = a.get(e.role());
    if (u.status === "draft") {
      // Fill newly available, untouched blanks, never overwrite edits or deliberate removal.
      for (const [key, value] of Object.entries(seed())) {
        if (
          !u.touched[key] &&
          !u.prefillImported.has(key) &&
          !Me(u.values, key) &&
          !hasCatalogValue(u.values[key]) &&
          hasCatalogValue(value)
        ) {
          u.values[key] = structuredClone(value);
          if (!hasCatalogValue(u.saved[key]))
            u.saved[key] = structuredClone(value);
          u.prefillImported.add(key);
        }
      }
    }
    return ((u.values = Xe(u.values, n())), (u.saved = Xe(u.saved, n())), u);
  }
  function b(u) {
    let $ = [];
    ((s()
      ? !u.publicName.trim()
      : u.publicName.trim().length < 2 ||
        u.publicName.trim() === "Пользователь") &&
      $.push({
        key: "publicName",
        step: "card",
        label: s() ? "Название организации" : "Публичное имя",
      }),
      !s() &&
        !u.city.trim() &&
        $.push({
          key: "city",
          step: "card",
          label: "Город",
        }),
      s() &&
        !l().length &&
        u.branchAddress.trim().length < 3 &&
        $.push({
          key: "branchAddress",
          step: "card",
          label: "Адрес первого филиала",
        }),
      (n()
        ? u.services.some((id) => Le.services.some((item) => item.id === id))
        : ["products", "services"].some((group) =>
            u[group].some((id) => Le[group].some((item) => item.id === id)),
          )) ||
        $.push({
          key: "directions",
          step: "directions",
          label: n()
            ? "Хотя бы одна категория работ или услуг"
            : "Хотя бы одна категория товаров или услуг",
        }),
      u.stages.some((id) => Le.stages.some((item) => item.id === id)) ||
        $.push({
          key: "stages",
          step: "directions",
          label: "Хотя бы один этап ремонта",
        }),
      at(u).ready ||
        $.push({
          key: "contact",
          step: "contacts",
          label: "Хотя бы один способ связи",
        }));
    for (let v of at(u).invalid)
      $.push({
        key: v,
        step: "contacts",
        label: `${Pe[v]}: ${contactError(v)}`,
      });
    return $;
  }
  function A(u) {
    let $ = b(u);
    return $.length
      ? `<p>Осталось заполнить:</p><div class="catalog-missing">${$.map((v) => `<button type="button" class="btn" data-catalog-action="fix" data-catalog-field="${v.key}">${t(v.label)} →</button>`).join("")}</div>`
      : '<p class="pill good">Обязательные поля заполнены</p>';
  }
  function x(u, $, v = "", I = !1, F = "text") {
    let ae = o().values,
      m = !I && Me(ae, u);
    const displayed = ["publicPhone", "contactPhone"].includes(u)
      ? formatPhoneForDisplay(ae[u])
      : ae[u] || "";
    return `<div class="profile-field-group"><label class="field" id="cat-${u}">${t($)} <span class="profile-field-status">${I ? "Для отправки на проверку" : Pe[u] ? "Хотя бы один на выбор" : "Дополнительно"}</span>${F === "textarea" ? `<textarea name="${u}" rows="3" maxlength="1200">${t(ae[u] || "")}</textarea>` : `<input name="${u}" type="${F}" value="${t(displayed)}" maxlength="200" ${m ? "disabled hidden" : ""}>`}<small>${t(v)}</small>${o().prefillImported.has(u) && !o().touched[u] && hasCatalogValue(ae[u]) ? '<small class="catalog-prefill-hint" data-catalog-prefill>Из сохранённого профиля. Можно изменить или удалить для публикации.</small>' : ""}</label>${I ? "" : tt(u, ae, t)}</div>`;
  }
  function te(submitted = false) {
    let u = Ae(o().values);
    return `<article class="catalog-demo-preview"><span class="pill">${submitted ? "Отправленная карточка" : "Предпросмотр"} \xB7 не опубликовано</span><div class="catalog-preview-identity">${u.image ? `<img src="${t(u.image)}" alt="Выбранное фото для карточки">` : '<span class="catalog-auto-icon" aria-label="Автоматическая иконка категории">R</span>'}<div><h3>${t(!s() && u.showFullName && e.data().name ? e.data().name : u.publicName || "Название не заполнено")}</h3><p class="small">${t(s() ? l()[0] || u.branchAddress || "Адрес не заполнен" : u.city || "Город не заполнен")}</p></div></div><div class="direction-chips">${
      Ie(u)
        .map(($) => `<span class="direction-chip">${t($)}</span>`)
        .join("") || '<span class="small">Направления пока не выбраны</span>'
    }</div>${u.description ? `<p class="catalog-description">${t(u.description)}</p>` : ""}${[
      "publicPhone",
      "publicEmail",
      "website",
      "telegram",
    ]
      .filter(($) => u[$])
      .map(
        ($) =>
          `<p class="small">${t({ publicPhone: "Телефон", publicEmail: "Email", website: "Сайт", telegram: "Telegram" }[$])}: ${t($ === "publicPhone" ? formatPhoneForDisplay(u[$]) : u[$])}</p>`,
      )
      .join(
        "",
      )}<small>Такой состав данных будет виден клиентам. В макете автоматическая иконка условная, загрузка и проверка выполняются только локально.</small></article>`;
  }
  function le() {
    if (["agent", "employee"].includes(e.role())) return "";
    let u = o(),
      $ = u.values,
      v = b($),
      I = u.status === "pending";
    if (I) return catalogPendingView(u.submittedPreview || te(true));
    return `<section class="stack production-catalog" data-profile-step="catalog"><section class="panel stack"><h2>Помогите новым клиентам найти вас</h2><span class="profile-step-state pill">${I ? "На проверке \xB7 демо" : u.dirty ? "Есть несохранённые изменения" : "Не опубликовано"}</span>
    <p><strong>Ваша персональная страница на remcard.ru.</strong> В каталоге её смогут увидеть все клиенты RemCard: узнать о вас, найти ${n() ? "нужные услуги" : "нужные товары и услуги"} и связаться с вами. Это возможность привлечь целевых клиентов.</p>
    <p class="small"><strong>Как разместиться:</strong> заполните карточку и отправьте на проверку. После одобрения страница появится в каталоге. Сохранение черновика само по себе её не публикует.</p>
    <small>Размещение добровольное, обращения не гарантированы. В прототипе показан только пример: данные на remcard.ru не отправляются.</small>
    </section>${
      I
        ? ""
        : `
    <form data-catalog-form class="stack" novalidate>
    <section class="panel stack" data-catalog-panel="card"><h2>Карточка партнёра</h2><p class="small">Помогите клиенту узнать вас и понять, с какой задачей к вам обратиться. Название и описание представляют вас без дополнительных объяснений.</p>
    ${x("publicName", s() ? "Публичное название организации" : "Публичное имя", s() ? "Привычное название магазина или компании." : "Например: Сергей \xB7 электромонтаж.", !0)}
    ${s() ? "" : `${x("city", "Город", "Город работы из основных данных; для карточки можно уточнить.", !0)}<label class="direction-option"><input type="checkbox" name="showFullName" ${$.showFullName ? "checked" : ""}>Показывать полное имя представителя в каталоге</label>`}
    ${
      s()
        ? l().length
          ? `<details class="direction-group"><summary>Филиалы уже добавлены (${l().length})</summary><p class="small">Повторно вводить адрес первого филиала не нужно. Адреса настраиваются отдельно от публичной карточки организации.</p><ul>${l()
              .map((F) => `<li>${t(F)}</li>`)
              .join("")}</ul></details>`
          : `<div class="catalog-demo-status"><strong>Филиал для модерации</strong><p class="small">Адрес первого филиала нужен только если филиалы пока не добавлены.</p>${x("branchAddress", "Адрес первого филиала", "Например: Краснодар, ул. Примерная, 12. Проверка адреса и карты в демо не подключена.", !0)}</div>`
        : ""
    }
    <label class="field">Логотип или фото <span class="profile-field-status">Дополнительно</span><input type="file" accept="image/png,image/jpeg,image/webp" data-catalog-image><small>Помогает узнать и запомнить вас. Можно обойтись без фото: будет иконка категории. В демо: PNG, JPEG или WebP до 5 МБ, только в памяти браузера.</small></label>
    ${$.image ? `<div class="row"><img class="catalog-upload-thumb" src="${t($.image)}" alt="Загруженное фото"><button class="btn ghost" type="button" data-catalog-action="remove-image">Удалить фото</button></div>` : ""}
    ${x("description", "Описание для каталога", e.role() === "store" ? "Например: двери и фурнитура, помощь с подбором, доставка." : e.role() === "company" ? "Например: материалы и монтаж для ремонта квартир и домов." : "Например: устанавливаю двери, помогаю с замером и подбором фурнитуры.", !1, "textarea")}
    </section>
    <section class="panel stack" data-catalog-panel="directions"><h2>Категории и этапы для каталога</h2><p class="notice">Для публикации обязательны хотя бы одна категория ${n() ? "работ или услуг" : "товаров или услуг"} и хотя бы один этап ремонта. Незавершённую карточку можно сохранить как черновик.</p>
    ${Ze($, t, { catalog: !0, servicesOnly: n(), role: e.role(), copyAvailable: Boolean((!n() && e.data().products?.length) || e.data().services?.length) })}
    </section>
    <section class="panel stack" data-catalog-panel="contacts"><h2>Публичные контакты</h2><p class="notice"><strong>Для публикации нужен хотя бы один способ связи.</strong> Проверьте подставленные контакты или добавьте телефон, Telegram, Email либо сайт, по которым клиент может с вами связаться.</p><small>Сохранённые контакты подставляются из вашего профиля. Можно изменить или убрать их только для каталога. После одобрения эти данные будут видны клиентам. Отметки «Нет…» не заменяют способ связи.</small>
    ${x("website", "Сайт с контактами", "Можно example.ru или https://example.ru — протокол добавим автоматически. На сайте должны быть контакты или форма обращения.", !1, "text")}${x("telegram", "Telegram (публичный)", "Укажите @username или t.me/username, по которому клиент сможет написать.")}${x("publicEmail", "Email для клиентов", "Для запроса, сметы или документов.", !1, "email")}${x("publicPhone", "Телефон для клиентов", "Введите 10 цифр номера или 11 цифр с начальной 8/7. Сохраним в формате +7 900 000 00 00. Можно оставить пустым, если есть другой контакт.", !1, "tel")}
    </section>
    <section class="panel stack" data-catalog-panel="review"><h2>Предпросмотр карточки</h2><p class="small">Посмотрите карточку глазами клиента: всё ли понятно и нет ли данных, которые вы не хотите показывать публично.</p>
    <div data-catalog-readiness>${A($)}</div>
    ${te()}
    <p class="notice">Когда всё готово, нажмите «Отправить на публикацию». Карточка появится в каталоге после одобрения модератором. Сохранение черновика не публикует карточку.</p>
    </section>
    <p class="field-error" data-catalog-error role="alert">${t(u.error)}</p>
    <div class="catalog-footer"><div class="row">${Ke("Сохранить черновик", u.savedOnce && !u.dirty)}<button type="button" class="btn ghost" data-catalog-action="cancel">Отменить изменения</button></div><button type="button" class="btn primary" data-catalog-action="send" ${v.length ? "disabled" : ""}>Отправить на публикацию</button></div>${u.savedOnce && !u.dirty ? Je() : ""}
    <small>Демо. Черновик хранится только до обновления страницы.</small>
    </form>`
    }</section>`;
  }
  function re(u) {
    let $ = new FormData(u),
      v = o();
    for (let I of [
      "publicName",
      "city",
      "branchAddress",
      "description",
      "website",
      "telegram",
      "publicEmail",
      "publicPhone",
    ])
      $.has(I) && (v.values[I] = normalizeContact(I, $.get(I)));
    ((v.values.showFullName = $.has("showFullName")),
      Object.assign(
        v.values,
        Ee(u, { servicesOnly: n() }),
        Fe(u, { retainDraft: !0 }),
      ),
      (v.dirty = !0),
      (v.error = ""),
      Ye(u),
      e.notice(""));
    for (const key of Object.keys(Pe))
      v.values[key] = normalizeContact(key, v.values[key]);
  }
  function K(u) {
    let $ =
      u === "stages"
        ? document.querySelector("[data-catalog-form] .rm-search")
        : u === "contact"
          ? document.querySelector(
              '[data-catalog-panel="contacts"] input:not(:disabled)',
            )
          : u === "directions"
            ? document.querySelector(
                "[data-catalog-form] .rm-search",
              )
            : document.querySelector(`[data-catalog-form] [name="${u}"]`);
    ($?.focus(), $?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }
  function Q(u) {
    let $ = at(o().values).invalid[0];
    if ($)
      return (
        (o().step = "contacts"),
        (o().error = `${Pe[$]}: ${contactError($)}`),
        e.refresh(),
        K($),
        !1
      );
    let v = [...u.querySelectorAll("input[type=url],input[type=email]")].find(
      (I) => !I.checkValidity(),
    );
    return v
      ? ((o().step = "contacts"),
        (o().error = "Проверьте формат сайта или Email."),
        e.refresh(),
        K(v.name),
        !1)
      : !0;
  }
  return {
    render: le,
    wizard: {
      state: o,
      capture: re,
      missing: () => b(o().values),
      refresh: e.refresh,
      dictionary: Le,
    },
    statusLabel: () =>
      a.get(e.role())?.status === "pending"
        ? "Ожидает подтверждения \xB7 демо"
        : "Не опубликовано",
    input(u) {
      let $ = u.target.closest("[data-catalog-form]");
      if (!$) return !1;
      const state = o();
      const fieldName =
        u.target.name ||
        (u.target.matches("[data-catalog-image]") ? "image" : "");
      if (u.target.matches("[data-direction-hidden]"))
        for (const key of ["products", "services", "stages"]) state.touched[key] = true;
      if (fieldName) {
        state.touched[fieldName] = true;
        if (fieldName.startsWith("no_"))
          state.touched[fieldName.slice(3)] = true;
        u.target
          .closest(".profile-field-group")
          ?.querySelector("[data-catalog-prefill]")
          ?.remove();
      }
      if (u.target.matches("[data-catalog-image]")) {
        let I = u.target.files?.[0],
          F = o();
        if (!I) return !0;
        if (
          !["image/png", "image/jpeg", "image/webp"].includes(I.type) ||
          I.size > 5 * 1024 * 1024
        )
          return (
            (F.error = "Выберите PNG, JPEG или WebP до 5 МБ."),
            e.refresh(),
            !0
          );
        let ae = e.role(),
          m = new FileReader();
        return (
          (m.onload = () => {
            ((F.values.image = String(m.result)),
              (F.dirty = !0),
              (F.error = ""),
              e.role() === ae &&
                (e.refresh(),
                U("Фото добавлено в черновик. Сохраните изменения.", "info")));
          }),
          (m.onerror = () => {
            ((F.error = "Не удалось прочитать файл. Попробуйте другой."),
              e.role() === ae && e.refresh());
          }),
          m.readAsDataURL(I),
          !0
        );
      }
      re($);
      let v = $.closest("[data-profile-step]").querySelector(
        ".profile-step-state",
      );
      return (
        (v.textContent = "Есть несохранённые изменения"),
        ($.querySelector("[data-catalog-error]").textContent = ""),
        ($.querySelector('[data-catalog-action="send"]').disabled =
          b(o().values).length > 0),
        ($.querySelector("[data-catalog-readiness]").innerHTML = A(o().values)),
        !0
      );
    },
    submit(u) {
      if (!u.target.matches("[data-catalog-form]")) return !1;
      if ((u.preventDefault(), re(u.target), !Q(u.target))) return !0;
      let $ = o();
      return (
        ($.values = Ae($.values)),
        ($.saved = structuredClone($.values)),
        ($.savedTouched = { ...$.touched }),
        ($.dirty = !1),
        ($.savedOnce = !0),
        e.notice(
          "Черновик сохранён в макете. Отметки об отсутствии данных учтены.",
        ),
        e.refresh(),
        !0
      );
    },
    click(u) {
      let $ = u.target.closest("[data-catalog-action]");
      if (!$) return !1;
      let v = o(),
        I = $.dataset.catalogAction;
      if (
        (I === "prepare" &&
          ((v.values.publicName ||=
            e.data().organization || e.data().name || ""),
          (v.values.city ||= e.data().city || ""),
          (v.saved = structuredClone(v.values)),
          (v.prepared = !0),
          (v.step = "card")),
        I === "copy-directions" &&
          ((v.values.products = n() ? [] : [...(e.data().products || [])]),
          (v.values.services = [...(e.data().services || [])]),
          (v.values.stages = [...(e.data().stages || [])]),
          (v.touched.products = true),
          (v.touched.services = true),
          (v.touched.stages = true),
          (v.dirty = !0),
          e.notice(
            "Направления перенесены в черновик. Рабочий профиль не изменён.",
          )),
        I === "preview" && (v.preview = !v.preview),
        I === "remove-image" &&
          ((v.values.image = ""),
          (v.touched.image = true),
          (v.dirty = !0),
          U("Фото убрано из черновика. Сохраните изменения.", "info")),
        I === "cancel" &&
          ((v.values = structuredClone(v.saved)),
          (v.touched = { ...v.savedTouched }),
          (v.dirty = !1),
          (v.savedOnce = !1),
          (v.error = ""),
          U("Изменения отменены. Восстановлен сохранённый черновик.", "info")),
        I === "send")
      ) {
        let F = document.querySelector("[data-catalog-form]");
        if ((re(F), !Q(F))) return !0;
        if (b(v.values).length) return ((v.step = "review"), e.refresh(), !0);
        ((v.values = Ae(v.values)),
          (v.saved = structuredClone(v.values)),
          (v.savedTouched = { ...v.touched }),
          (v.dirty = !1),
          (v.submittedPreview = te(true)),
          (v.status = "pending"),
          e.notice(
            "Показан результат отправки на проверку. Реальные данные никуда не отправлены.",
          ));
      }
      return (
        e.refresh(),
        I === "send" &&
          v.status === "pending" &&
          (() => {
            const title = document.getElementById("catalog-pending-title");
            title?.focus({ preventScroll: true });
            document
              .querySelector(".catalog-pending-hero")
              ?.scrollIntoView({ block: "start", behavior: "instant" });
          })(),
        I === "fix" &&
          (() => {
            v.step =
              b(v.values).find((item) => item.key === $.dataset.catalogField)
                ?.step || "card";
            e.refresh();
            K($.dataset.catalogField);
          })(),
        !0
      );
    },
  };
}
var N = (e, t, a = "", s = {}) => ({ key: e, label: t, help: a, ...s }),
  mt = {
    agent: [
      N("name", "Ваше имя", "Так вы представлены клиентам и партнёрам."),
      N("city", "Город", "Помогает найти подходящих партнёров."),
    ],
    specialist: [
      N(
        "name",
        "Как к вам обращаться",
        "Имя в сертификатах и общении с партнёрами.",
      ),
      N("city", "Город работы", "Для поиска партнёров в вашем городе."),
    ],
    store: [
      N("name", "Имя представителя", "Кто ведёт кабинет магазина."),
      N(
        "organization",
        "Название организации",
        "Название магазина, отдельно от имени представителя.",
      ),
      N("city", "Город", "Для поиска и согласования сотрудничества."),
    ],
    company: [
      N("name", "Имя представителя", "Кто начинает работу в кабинете."),
      N(
        "organization",
        "Название организации",
        "Можно указать привычное коммерческое название.",
      ),
      N("city", "Город", "Остальные города добавляются по мере работы."),
    ],
    employee: [
      N(
        "name",
        "Ваши ФИО",
        "Чтобы коллеги узнали вас. Организация и права берутся из приглашения.",
      ),
    ],
  },
  pt = [
    {
      id: "activity",
      title: "Чем вы занимаетесь",
      why: "Укажите, что вы предлагаете и на каких этапах ремонта помогаете. Партнёры смогут найти вас по этим направлениям и рекомендовать клиентам с подходящим запросом.",
      when: "Чтобы партнёры находили и рекомендовали вас",
      visibility:
        "Для появления в поиске включите \xABПоказывать партнёрам в RemCard\xBB в блоке видимости. Это не публикует страницу в открытом каталоге и не назначает скидки.",
      fields: [],
      directions: !0,
    },
    {
      id: "geography",
      title: "Где вы работаете",
      why: "Партнёры поймут, в каких городах и районах вас рекомендовать и нужен ли клиенту выезд, визит по адресу или онлайн-услуга.",
      when: "Чтобы вас рекомендовали там, где вы работаете",
      visibility:
        "Заполните, если одного города недостаточно. Территории не заменяют точный адрес филиала.",
      fields: [
        N(
          "partnerWorkMode",
          "Формат работы",
          "Чтобы заранее было понятно, как получить вашу услугу или товар.",
          {
            options: [
              "Не указан",
              "По адресу",
              "На выезде",
              "По адресу и на выезде",
              "Онлайн",
            ],
          },
        ),
        N(
          "serviceArea",
          "Территории обслуживания",
          "Районы или города, где вы принимаете заказы. По одному в строке или через запятую.",
          { multiline: !0 },
        ),
      ],
    },
    {
      id: "contacts",
      title: "Контакт для сотрудничества",
      why: "Партнёр будет знать, с кем обсудить условия и куда обратиться. Можно указать только один удобный способ связи.",
      when: "Чтобы с вами могли обсудить сотрудничество",
      visibility:
        "Это контакты для партнёров, не для открытого каталога. Повторно подтверждать вход не нужно.",
      fields: [
        N(
          "contactPerson",
          "Контактное лицо",
          "К кому обратиться по сотрудничеству; можно пропустить, если это вы.",
        ),
        N(
          "contactPhone",
          "Телефон",
          "Если удобнее обсудить вопрос по телефону.",
          { type: "tel" },
        ),
        N(
          "contactEmail",
          "Email",
          "Если удобнее получать предложения письменно.",
          { type: "email" },
        ),
      ],
    },
    {
      id: "visibility",
      title: "Видимость для партнёров",
      why: "Показывать вас партнёрам разрешено по умолчанию. Для появления в поиске заполните основные данные и направления. Если не хотите появляться в поиске партнёров, снимите галочку и сохраните изменения.",
      when: "По умолчанию включена; для поиска нужны данные и направления",
      visibility:
        "Это поиск внутри партнёрской платформы, не публикация на remcard.ru. Открытый каталог настраивается отдельно. В макете реальный поиск не подключён.",
      fields: [],
      visibilityToggle: !0,
    },
  ],
  aa = {
    agent: [
      {
        id: "audience",
        title: "Кому вы рекомендуете",
        why: "При обсуждении условий партнёру проще понять вашу аудиторию и предложить подходящие товары или услуги. Для создания сертификата этот блок не нужен.",
        when: "Чтобы партнёр мог предложить условия для вашей аудитории",
        visibility: "В макете это черновик: информация никому не отправляется.",
        fields: [
          N(
            "audience",
            "Ваша аудитория",
            "Например: друзья, заказчики ремонта или подписчики о дизайне.",
          ),
          N(
            "channel",
            "Ссылка на канал или страницу",
            "Поможет показать аудиторию. Если рекомендуете лично, оставьте пустым.",
            { type: "url" },
          ),
        ],
      },
      {
        id: "contacts",
        title: "Контакт для связи",
        why: "Оставьте один удобный способ обсудить условия с партнёром. Если уже общаетесь напрямую, можно не заполнять.",
        when: "Чтобы с вами могли согласовать сотрудничество",
        visibility: "Не передаётся клиентам и партнёрам автоматически.",
        fields: [
          N(
            "contactPhone",
            "Телефон для связи",
            "Для обсуждения условий, не для повторного входа.",
            { type: "tel" },
          ),
          N(
            "contactEmail",
            "Email",
            "Для письменных предложений, если вам так удобнее.",
            { type: "email" },
          ),
        ],
      },
    ],
    specialist: pt,
    store: pt,
    company: pt,
    employee: [
      {
        id: "contacts",
        title: "Как связаться внутри команды",
        why: "Коллеги смогут связаться с вами по рабочему вопросу. Укажите один удобный контакт; если в команде уже есть способ связи, можно пропустить.",
        when: "Чтобы коллеги могли быстро уточнить рабочий вопрос",
        visibility:
          "Не публикуется в каталоге и не передаётся клиентам автоматически.",
        fields: [
          N(
            "contactPhone",
            "Рабочий телефон",
            "Для рабочих звонков, без повторного подтверждения входа.",
            { type: "tel" },
          ),
          N(
            "contactEmail",
            "Рабочий Email",
            "Для рабочих писем, если предпочитаете этот способ.",
            { type: "email" },
          ),
        ],
      },
    ],
  };
function xt(e) {
  let t = e.escape,
    a = new Map(),
    s = new Map(),
    n = new Set(),
    l = Rt(e),
    o = () => e.role(),
    b = () => e.data(),
    A = () => mt[o()],
    x = () => A().filter((p) => !String(b()[p.key] || "").trim()),
    te = () => [
      {
        id: "basics",
        title: "Основные данные",
        why:
          o() === "employee"
            ? "По имени коллеги узнают вас в команде. Организацию, должность и доступы повторно заполнять не нужно."
            : ["store", "company"].includes(o())
              ? "Название помогает узнать вашу организацию, имя показывает, кто её представляет, а город помогает подобрать партнёров рядом."
              : "По имени вас узнают в общении и сертификатах, а город поможет найти подходящих партнёров.",
        when:
          o() === "employee"
            ? "Чтобы коллеги узнавали вас в команде"
            : "Чтобы вас узнавали и находили партнёров рядом",
        visibility:
          o() === "employee"
            ? "Вход и согласия проходят отдельно. Эти данные не дают доступ без приглашения."
            : "Регистрация не подключает программы и не публикует вас в каталоге.",
        fields: A(),
        required: !0,
      },
      ...aa[o()].map((p) =>
        o() === "specialist" && p.id === "activity"
          ? {
              ...p,
              title: "Специализация и услуги",
              why: "Расскажите, в каких работах вы специализируетесь и на каких этапах ремонта помогаете. Так партнёры смогут найти вас и рекомендовать клиентам, которым нужен именно ваш опыт.",
            }
          : p,
      ),
    ],
    le = () => a.get(o()) || {},
    re = {
      agent: "Агент",
      specialist: "Специалист",
      store: "Магазин",
      company: "Компания",
      employee: "Сотрудник",
    },
    K = () => ["store", "company"].includes(o()),
    Q = () => ["specialist", "store", "company"].includes(o()),
    u = () => [
      ["overview", "Обзор"],
      ["basics", "Основные данные"],
      ...(Q() ? [["catalog", "Каталог RemCard"]] : []),
      ...(K()
        ? [
            ["branches", "Филиалы"],
            ["team", "Сотрудники"],
          ]
        : []),
      ...(!K() && qe() ? [["team", "Сотрудники"]] : []),
      ["notifications", "Уведомления"],
    ],
    $ = () => s.get(o()) || "overview",
    v = (p, f, w = !1) =>
      `<button class="btn ${w ? "primary" : ""}" type="button" data-profile-action="tab" data-profile-id="${p}">${f}</button>`;
  function I() {
    if (b().partnerSearchOptIn === !1)
      return '<p class="small" role="status">Поиск партнёрами выключен в макете.</p>';
    let p =
      o() === "specialist"
        ? b().services?.length
        : b().services?.length || b().products?.length;
    return x().length || !p
      ? '<p class="notice">Показ разрешён. Чтобы вас находили, заполните основные данные и направления. Начать работу в кабинете можно без публикации.</p>'
      : '<p class="small">Данные для поиска заполнены. На рабочем сайте фактическую видимость подтверждает сервер.</p>';
  }
  function F() {
    return `<section class="profile-user-id" aria-label="ID пользователя"><label class="field" for="profile-user-id">ID пользователя</label><div class="profile-id-row"><input id="profile-user-id" value="${t(e.userId())}" readonly aria-describedby="profile-id-help" autocomplete="off" spellcheck="false"><button class="btn" type="button" data-profile-action="copy-id" aria-label="Скопировать ID пользователя">Копировать</button></div><p class="small" id="profile-id-help">Для поиска вашего аккаунта в RemCard. Присваивается автоматически и не меняется при смене роли.</p><small>Демо-ID; поиск реальных пользователей не подключён.</small><p class="small" role="status" aria-live="polite" data-profile-copy-status></p></section>`;
  }
  function ae(p, f) {
    let w = { ...b(), ...le(f.id) },
      L = w[p.key] || "",
      M = !f.required && Me(w, p.key);
    return `<div class="profile-field-group"><label class="field"><span>${t(p.label)} <span class="profile-field-status">${f.required ? "\xB7 обязательно" : "\xB7 дополнительно"}</span></span>${p.options ? `<select name="${p.key}">${p.options.map((H) => `<option ${L === H ? "selected" : ""}>${t(H)}</option>`).join("")}</select>` : p.multiline ? `<textarea name="${p.key}" rows="3" maxlength="600">${t(L)}</textarea>` : `<input name="${p.key}" value="${t(L)}" type="${p.type || "text"}" maxlength="160" ${f.required ? "required" : ""} ${M ? "disabled hidden" : ""}>`}<small>${t(p.help)}</small></label>${f.required ? "" : tt(p.key, w, t)}</div>`;
  }
  function m(p) {
    let f = p.id === "basics",
      w = { ...b(), ...le() },
      L = Object.keys(le()).length > 0,
      M =
        f && K()
          ? [
              p.fields.find((oe) => oe.key === "name"),
              p.fields.find((oe) => oe.key === "city"),
              p.fields.find((oe) => oe.key === "organization"),
            ]
          : p.fields,
      H = `<label class="field">Тип ${o() === "employee" ? "аккаунта" : "партнёра"}<input value="${t(re[o()])}" readonly><small>Показан выбранный сценарий. Один аккаунт может совмещать личную деятельность и работу в команде.</small></label>`;
    return `<section class="panel profile-form-panel stack" data-profile-step="${p.id}"><h2>${t(p.title)}</h2><p class="small">${t(p.why)}</p>${f ? `<span class="pill ${x().length ? "" : "good"}">${x().length ? "Нужно заполнить" : "Готов к работе"}</span>` : ""}${M.map((oe) => (f && oe.key === "organization" ? H : "") + ae(oe, p)).join("")}${f ? `${K() ? "" : H}${F()}` : ""}
    ${p.directions ? Ze(w, t, { servicesOnly: o() === "specialist", role: o() }) : ""}
    ${p.visibilityToggle ? `<label class="direction-option"><input type="checkbox" name="partnerSearchOptIn" ${w.partnerSearchOptIn ? "checked" : ""}><span>Показывать партнёрам в RemCard</span></label>${L ? '<p class="small">Выбор изменён. Сохраните, чтобы применить.</p>' : I()}` : ""}
    <p class="small">${t(p.visibility)}</p></section>`;
  }
  function c() {
    return l.render();
  }
  function g() {
    return `<details class="panel profile-step" data-profile-step="work"><summary><span class="profile-step-num">→</span><span><strong>Что делать дальше</strong><small>Выбрать первое полезное действие в кабинете</small></span></summary><div class="stack profile-step-body"><ol class="profile-instructions">${(o() === "employee" ? ["Проверьте организацию, должность и область доступа ниже.", "Если всё верно, откройте рабочие разделы. Если нет — обратитесь к управляющему."] : o() === "agent" ? ["Найдите партнёра и посмотрите его общие условия.", "Получите и примите персональное предложение по категориям.", "Создайте сертификат и отправьте клиенту или подписчикам."] : o() === "specialist" ? ["Найдите партнёров для своих клиентов.", "Согласуйте условия и создайте сертификат.", "Собственное предложение и каталог заполните, когда захотите получать обращения."] : ["Выберите партнёров и согласуйте условия сотрудничества.", "Принимайте сертификаты покупателей или создавайте свои.", "Команду и дополнительные точки настраивайте по необходимости."]).map((f) => `<li>${t(f)}</li>`).join("")}</ol><div class="row">${e.workActions()}</div></div></details>`;
  }
  function h() {
    let p = b(),
      f = !x().length,
      w = K() ? p.organization : p.name,
      L = Ie({ ...p, products: o() === "specialist" ? [] : p.products }),
      M = o() === "employee" && !e.accessReady(),
      H = f ? (M ? "Нужно приглашение" : "Готов к работе") : "Нужно заполнить",
      oe = `<dl class="production-profile-facts"><div><dt>${K() ? "Представитель" : "Имя"}</dt><dd>${t(p.name || "Не указано")}</dd></div><div><dt>Статус заполнения</dt><dd><span class="pill ${f && !M ? "good" : ""}">${H}</span></dd></div>${
        Q()
          ? `<div><dt>Направления</dt><dd>${
              L.length
                ? `<div class="direction-chips">${L.slice(0, 3)
                    .map((dt) => `<span class="direction-chip">${t(dt)}</span>`)
                    .join("")}</div>${
                    L.length > 3
                      ? `<details><summary>Все направления (${L.length})</summary><ul>${L.slice(
                          3,
                        )
                          .map((dt) => `<li>${t(dt)}</li>`)
                          .join("")}</ul></details>`
                      : ""
                  }`
                : "Не выбраны"
            }</dd></div><div><dt>Поиск партнёров</dt><dd>${p.partnerSearchOptIn === !1 ? "Выключен" : f && L.length ? "Данные для поиска готовы" : "Нужны данные и направления"}</dd></div>`
          : `<div><dt>ID пользователя</dt><dd>${t(e.userId())}</dd></div><div><dt>Ваши задачи</dt><dd>${o() === "agent" ? "Сертификаты и бонусы" : "Работа по приглашению"}</dd></div>`
      }</dl>`,
      Qt = Q()
        ? "Данные для партнёрства; публикация в каталоге необязательна."
        : o() === "agent"
          ? "Ваши данные для сотрудничества и сертификатов."
          : "Личные данные отдельно от сведений работодателя.",
      Xt = `<section class="panel production-identity"><h2>${o() === "employee" ? "Личный профиль" : "Рабочий профиль"}</h2><div class="production-identity-row"><span class="production-avatar" aria-hidden="true">${t((w || re[o()]).slice(0, 2).toUpperCase())}</span><div><h3>${t(w || "Заполните профиль")}</h3><p class="small">${t(re[o()])}${p.city ? " \xB7 " + t(p.city) : ""}</p></div></div>${oe}<div class="production-panel-foot"><p class="small">${Qt}</p>${v("basics", "Изменить")}</div></section>`,
      Zt = Q()
        ? `<aside class="panel production-catalog-teaser"><span class="eyebrow">Каталог RemCard</span><h2>Пусть новые клиенты найдут вас</h2><p class="small">Персональная страница на remcard.ru: клиенты смогут найти ваши ${o() === "specialist" ? "услуги" : "товары и услуги"} и связаться с вами.</p><p class="small">Статус: ${t(l.statusLabel())}</p>${v("catalog", l.statusLabel() === "Не опубликовано" ? "Подготовить публикацию" : "Посмотреть карточку", !0)}</aside>`
        : `<aside class="panel stack"><h2>${o() === "agent" ? "Рекомендуйте и получайте бонусы" : "Ваш рабочий доступ"}</h2><p class="small">${o() === "agent" ? "Выбирайте партнёра, создавайте сертификат и делитесь с клиентами." : "Организацию, должность и доступы назначает работодатель. Не нужно регистрироваться заново как партнёр."}</p>${M ? '<button class="btn" data-profile-action="access">Как получить доступ</button>' : e.workActions()}</aside>`,
      ea = K()
        ? `<section class="panel production-shortcuts"><button data-profile-action="tab" data-profile-id="branches"><span><strong>Филиалы</strong><small>Адреса и данные ваших точек.</small></span><b>${e.organizationBranches().length}</b></button><button data-profile-action="tab" data-profile-id="team"><span><strong>Сотрудники</strong><small>Приглашения и доступы команды.</small></span><span aria-hidden="true">→</span></button></section>`
        : "";
    return `<div class="production-overview-grid">${Xt}${Zt}</div>${o() === "employee" ? e.staffContext() : ""}${ea}<section class="panel production-panel-foot"><p class="small">Настройте, куда приходят события кабинета.</p>${v("notifications", "Настройки уведомлений")}</section>${g()}`;
  }
  function y() {
    let p = Object.keys(le()).length > 0;
    return `<form data-profile-form="working" class="stack" novalidate>${te().map(m).join("")}<div class="profile-save-footer stack"><p class="field-error" role="alert" data-profile-error></p><span class="small" data-profile-dirty>${p ? "Есть несохранённые изменения" : ""}</span><div class="row">${Ke("Сохранить основные данные", n.has(o()) && !p)}<button class="btn ghost" type="button" data-profile-action="cancel">Отменить изменения</button></div>${n.has(o()) && !p ? Je() : ""}</div></form>`;
  }
  function q() {
    return `<aside class="production-profile-aside stack"><section class="panel stack"><h2>Подсказка</h2><p class="small">${o() === "employee" ? "Меняйте только свои личные данные. Рабочие сведения приходят из профиля работодателя." : o() === "agent" ? "Для старта достаточно имени и города. Контакты и аудитория заполняются по желанию." : "Рабочие данные сохраняются без модерации. Публикация в каталоге добровольна и настраивается отдельно."}</p><small>${Q() ? "Каталог: " + t(l.statusLabel()) : "Необязательные поля можно пропустить."}</small></section>${K() ? `<section class="panel stack"><h2>Организация</h2><strong>${t(b().organization || "Название не указано")}</strong><p class="small">Филиалов: ${e.organizationBranches().length}</p><p class="small">Название организации отдельно от имени представителя.</p></section>` : ""}</aside>`;
  }
  function j() {
    let p = $();
    u().some(([w]) => w === p) || (p = "overview");
    let f =
      p === "overview"
        ? h()
        : p === "basics"
          ? y()
          : p === "catalog"
            ? c()
            : p === "branches"
              ? `<section class="panel stack"><h2>Филиалы</h2><p class="small">Адреса, контакты и расписание точек остаются в разделе филиалов, как в рабочем кабинете.</p><details open class="optional"><summary>Ваши филиалы (${e.organizationBranches().length})</summary><div class="stack">${e
                  .organizationBranches()
                  .map(
                    (w, L) =>
                      `<article class="production-branch"><strong>${t(b().organization || re[o()])}</strong><p class="small">${t(w)}</p><button class="btn" data-profile-action="branch-info" data-profile-id="${L}">Посмотреть данные</button></article>`,
                  )
                  .join(
                    "",
                  )}</div></details><small>Адреса синтетические. Редактор филиалов рабочего сайта не заменяем и не дублируем.</small></section>`
              : p === "team"
                ? `<section class="panel stack"><h2>Команда и доступы</h2><p class="small">Приглашайте сотрудников и назначайте только нужные права. Организация и филиалы заполняются один раз.</p>${e.teamAction()}<small>В макете открыт существующий пример приглашения. Реальные сотрудники не загружаются.</small></section>`
                : renderPayoutNoticeSettings(currentPayoutNoticeAccount());
    if (p === "overview" || p === "basics") {
      f = renderProfileWizard(
        {
          role: o(),
          data: b(),
          directions: Le,
          userId: e.userId(),
          save: e.save,
          refresh: e.refresh,
          staffContext: e.staffContext,
          staffLinked: e.accessReady,
        },
        p,
      );
      if (p === "overview")
        f += renderBankDetails({
          role: o(),
          employerRole: () =>
            employeeEmployerRole() ||
            (o() === "employee" && e.accessReady() ? Y : null),
          canViewEmployerBank:
            o() === "employee" &&
            e.accessReady() &&
            ["ledger", "cash", "transfer"].some((a) => O(a)),
        });
    }
    if (p === "team" && ["company", "store"].includes(o())) {
      f =
        renderEmployerIdLookup({
          role: o(),
          data: b(),
          userId: e.userId(),
          branches: e.organizationBranches(),
          refresh: e.refresh,
        }) + f;
    }
    if (p === "team" && qe()) f += employeeInvitationsPanel();
    if (p === "team" && ["company", "store"].includes(o())) f = renderStaffList({ get: () => i.permissions, employer: o, refresh: R }) + f;
    return `<div class="profile-guide production-profile" data-profile-tab="${p}"><nav class="production-profile-nav" aria-label="Разделы профиля"><div role="tablist">${u()
      .map(
        ([w, L]) =>
          `<button type="button" role="tab" id="profile-tab-${w}" aria-controls="profile-tab-panel" aria-selected="${p === w}" tabindex="${p === w ? 0 : -1}" data-profile-action="tab" data-profile-id="${w}">${L}</button>`,
      )
      .join(
        "",
      )}</div></nav><div id="profile-tab-panel" role="tabpanel" aria-labelledby="profile-tab-${p}" tabindex="-1">${e.branchContext?.() || ""}${p === "overview" ? f : `<div class="production-profile-grid"><div class="production-profile-main">${f}</div>${q()}</div>`}</div><p class="small production-demo-note">Демонстрационные данные, только до обновления страницы. Не вводите реальные персональные данные.</p></div>`;
  }
  function S(p) {
    (s.set(o(), "basics"), e.refresh());
    let f = document.querySelector(`[data-profile-step="${p}"]`);
    f &&
      (f.scrollIntoView({ block: "start", behavior: "smooth" }),
      (
        f.querySelector("input:not([readonly]),textarea") ||
        f.querySelector("button")
      )?.focus({ preventScroll: !0 }));
  }
  return {
    render: j,
    catalogWizard: l.wizard,
    selectTab(tab) {
      if (u().some(([id]) => id === tab)) s.set(o(), tab);
    },
    keydown(p) {
      let f = p.target.closest('[role="tab"][data-profile-action="tab"]');
      if (!f || !["ArrowRight", "ArrowLeft", "Home", "End"].includes(p.key))
        return !1;
      p.preventDefault();
      let w = u(),
        L = w.findIndex(([H]) => H === f.dataset.profileId),
        M =
          p.key === "Home"
            ? 0
            : p.key === "End"
              ? w.length - 1
              : (L + (p.key === "ArrowRight" ? 1 : -1) + w.length) % w.length;
      return (
        s.set(o(), w[M][0]),
        e.refresh(),
        document.getElementById("profile-tab-" + w[M][0])?.focus(),
        !0
      );
    },
    input(p) {
      if ((Nt(p), Ot(p, t) || l.input(p))) return !0;
      let f = p.target.closest("[data-profile-form]");
      if (!f) return !1;
      (n.delete(o()), Ye(f), e.notice(""));
      let w = {
        ...Object.fromEntries(new FormData(f)),
        ...Fe(f, { retainDraft: !0 }),
      };
      return (
        Q() &&
          (Object.assign(w, Ee(f, { servicesOnly: o() === "specialist" })),
          (w.partnerSearchOptIn = new FormData(f).has("partnerSearchOptIn"))),
        a.set(o(), w),
        (f.querySelector("[data-profile-dirty]").textContent =
          "Есть несохранённые изменения"),
        !0
      );
    },
    submit(p) {
      if (l.submit(p)) return !0;
      let f = p.target;
      if (!f.matches("[data-profile-form]")) return !1;
      p.preventDefault();
      let w = {
        ...Object.fromEntries(
          [...new FormData(f)].map(([M, H]) => [M, String(H).trim()]),
        ),
        ...Fe(f),
      };
      Q() &&
        (Object.assign(w, Ee(f, { servicesOnly: o() === "specialist" })),
        (w.partnerSearchOptIn = new FormData(f).has("partnerSearchOptIn")));
      let L = te()
        .flatMap((M) => M.fields.map((H) => ({ ...H, required: M.required })))
        .find(
          (M) =>
            (M.required && !w[M.key]) ||
            (w[M.key] && !f.elements[M.key].checkValidity()),
        );
      return L
        ? ((f.querySelector("[data-profile-error]").textContent =
            `Проверьте поле \xAB${L.label}\xBB.`),
          f.elements[L.key].focus(),
          f.elements[L.key].scrollIntoView({ block: "center" }),
          !0)
        : (e.save(w),
          a.delete(o()),
          n.add(o()),
          e.notice("Основные данные сохранены. Ничего не опубликовано."),
          e.refresh(),
          !0);
    },
    click(p) {
      if (l.click(p)) return !0;
      let f = p.target.closest("[data-profile-action]");
      if (!f) return !1;
      let w = f.dataset.profileAction,
        L = f.dataset.profileId;
      if (
        (w === "tab" &&
          u().some(([M]) => M === L) &&
          (s.set(o(), L),
          e.notice(""),
          e.refresh(),
          document
            .getElementById("profile-tab-panel")
            ?.focus({ preventScroll: !0 }),
          document
            .querySelector(".production-profile-nav")
            ?.scrollIntoView({ block: "start" })),
        w === "branch-info")
      ) {
        let M = e.organizationBranches()[Number(L)];
        M &&
          e.modal(
            "Данные филиала",
            `<p>${t(M)}</p><p class="small">На рабочем сайте здесь открывается существующая карточка филиала: адрес, контакты, расписание и публикация. В этом демо данные только для просмотра.</p>`,
          );
      }
      if (w === "copy-id") {
        let M = document.getElementById("profile-user-id"),
          H = document.querySelector("[data-profile-copy-status]");
        Qe(f, e.userId(), H, M);
      }
      return (
        w === "open" && S(L),
        w === "cancel" &&
          (a.delete(o()),
          n.delete(o()),
          e.refresh(),
          U("Изменения отменены. Восстановлены сохранённые данные.", "info")),
        w === "work" && e.work(),
        w === "access" && e.requestAccess(),
        w === "fix" && (e.close(), S(L)),
        !0
      );
    },
  };
}
function Ft() {
  return `<details class="optional"><summary>Что берём из действующего кабинета</summary><div class="stack" style="margin-top:16px">
  <p>Не создаём пять новых редакторов. Используем существующий профиль, каталог, филиалы и команду, меняя только нужные каждой роли блоки и подсказки.</p>
  <ul>
    <li><strong>Специалист:</strong> основные данные, услуги, этапы ремонта, формат и территория работы, контакты и отдельная карточка каталога. В новом сценарии выбирает только услуги.</li>
    <li><strong>Магазин:</strong> представитель отдельно от названия организации, товары и услуги, контакты, карточка каталога. Адрес, часы и контакты точки остаются в существующем разделе филиалов.</li>
    <li><strong>Компания:</strong> тот же профиль организации; филиалы и команда остаются отдельными готовыми разделами. Их данные не вводятся повторно.</li>
    <li><strong>Агент:</strong> имя и город из существующего профиля. Скрываем ненужные ему каталог, специализацию, филиалы и команду; не создаём второй аккаунт.</li>
    <li><strong>Сотрудник:</strong> личные данные своего аккаунта; организация, должность, права и разрешённые филиалы берутся из рабочего контекста работодателя. Текущий филиал не заменяет всю область доступа.</li>
  </ul>
  <p><strong>Сохраняем готовую логику:</strong> проверку прав на сервере, рабочие и публичные данные отдельно, сохранение черновика, модерацию, опубликованную версию и правки к ней, снятие с публикации, адресные переходы в профиль.</p>
  <p><strong>Новые требования макета:</strong> понятные статусы кнопок, отметки отсутствия данных, минимум один публичный контакт, включённый по умолчанию поиск с сохранением явного отказа, отдельный агентский сценарий. Эти изменения ещё не внедрены в рабочий сайт.</p>
  <small>Сверка кода: platform e245feea / navigator bf2081d89. При переносе Cursor должен проверить актуальный release и переиспользовать его компоненты/API. Скрытие поля не означает удаление ранее сохранённых данных. Макет не является новой базой данных или заменой серверных прав.</small>
  </div></details>`;
}
var z = document.querySelector("#app"),
  se = document.querySelector("#role-dialog"),
  r = (e) =>
    String(e ?? "").replace(
      /[&<>"']/g,
      (t) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[t],
    ),
  D = (e) => `<i data-lucide="${e}" aria-hidden="true"></i>`,
  d = (e, t, a = "", s = "") =>
    `<button type="button" class="btn ${a}" data-action="${t}" data-testid="${t.replaceAll(":", "-")}" ${s}>${e}</button>`,
  ee = {
    specialist: {
      label: "Специалист",
      icon: "hammer",
      desc: "Выполняю работы сам или с бригадой.",
      help: "Мастер, дизайнер, прораб, монтажник.",
      cta: "Создать сертификат",
      task: "Рекомендуйте проверенного партнёра",
      taskCopy: "Помогите заказчику выбрать товары или услуги для его проекта.",
      nav: [
        "home",
        "routes",
        "calc",
        "clients",
        "partners",
        "recommendations",
        "bonus",
        "scanner",
        "procurement",
        "care",
        "profile",
      ],
    },
    store: {
      label: "Магазин",
      icon: "store",
      desc: "Продаём товары в одной торговой точке.",
      help: "Материалы, оборудование, мебель.",
      cta: "Проверить сертификат",
      task: "Начните с продажи по рекомендации",
      taskCopy:
        "Проверьте сертификат клиента. Бонус начисляется только после подтверждения продажи.",
      nav: [
        "home",
        "calc",
        "clients",
        "recommendations",
        "partners",
        "scanner",
        "goods",
        "history",
        "settlements",
        "procurement",
        "care",
        "profile",
      ],
    },
    company: {
      label: "Компания",
      icon: "building-2",
      desc: "Управляю компанией, сетью или несколькими направлениями.",
      help: "Офис, филиалы, товары и услуги.",
      cta: "Пригласить сотрудника",
      task: "Соберите команду компании",
      taskCopy:
        "Назначьте понятные должности, права и подразделения. Коллеги увидят только свои рабочие задачи.",
      nav: [
        "home",
        "routes",
        "calc",
        "recommendations",
        "partners",
        "clients",
        "scanner",
        "goods",
        "history",
        "settlements",
        "team",
        "procurement",
        "care",
        "profile",
      ],
    },
    agent: {
      label: "Агент",
      icon: "send",
      desc: "Делюсь сертификатами и получаю бонусы.",
      help: "Рекомендую друзьям, клиентам и подписчикам.",
      cta: "Создать сертификат",
      task: "Создайте сертификат для клиента",
      taskCopy: "Выберите партнёра и поделитесь сертификатом.",
      nav: [
        "home",
        "clients",
        "partners",
        "recommendations",
        "bonus",
        "procurement",
        "care",
        "profile",
      ],
    },
    employee: {
      label: "Сотрудник",
      icon: "badge-check",
      desc: "Работаю в команде магазина или компании.",
      help: "Вхожу по приглашению. Доступы определяет организация.",
      nav: [],
    },
  },
  Be = {
    wallet: ["Кошелёк", "wallet"],
    home: ["Главная", "house"],
    routes: ["Проекты", "route"],
    calc: ["Калькулятор", "calculator"],
    install: ["Установка", "wrench"],
    partners: ["Партнёры", "handshake"],
    clients: ["Клиенты", "users-round"],
    recommendations: ["Сертификаты", "ticket"],
    bonus: ["Мои бонусы", "wallet"],
    scanner: ["Сканер", "scan-line"],
    history: ["История", "history"],
    settlements: ["Взаиморасчёты", "receipt"],
    team: ["Сотрудники", "users"],
    goods: ["Каталог", "package"],
    procurement: ["Закупки", "package-search"],
    care: ["Забота", "heart-handshake"],
    profile: ["Профиль", "user-round"],
  },
  ht = {
    clients: "Клиенты и сертификаты",
    requests: "Заявки",
    orders: "Заказы",
    quotes: "Цены и КП",
    delete: "Удаление",
    projects: "Создавать проекты",
    projectsAll: "Все проекты компании",
    scan: "Сканирование",
    sale: "Продажа и начисление",
    own: "Свои операции",
    ledger: "Просмотр взаиморасчётов",
    cash: "Выдача наличных",
    transfer: "Фиксация перевода",
    catalog: "Каталог",
    terms: "Условия партнёрств",
    team: "Доступы сотрудников",
  },
  Se = {
    sales: {
      name: "Менеджер по продажам",
      keys: ["clients", "scan", "sale", "own"],
    },
    manager: {
      name: "Управляющий магазина",
      keys: [
        "clients",
        "requests",
        "orders",
        "quotes",
        "scan",
        "sale",
        "own",
        "ledger",
        "catalog",
        "terms",
        "team",
      ],
    },
    cashier: {
      name: "Кассир магазина",
      keys: ["scan", "sale", "own"],
    },
    payout: {
      name: "Специалист по выплатам",
      keys: ["ledger", "cash", "transfer"],
    },
  },
  ye = [
    "ул. 40 лет Победы, 168",
    "Ростовское шоссе, 30/3",
    "ул. Красных Партизан, 235",
    "ул. Новороссийская, 216/5",
    "ул. Российская, 414",
    "ул. Исаева, 19",
  ],
  sa = "DEMO-104827",
  i = {
    role: "agent",
    screen: "welcome",
    page: "profile",
    theme: matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light",
    preset: "sales",
    permissions: new Set(Se.sales.keys),
    scope: "all",
    invite: "none",
    branch: 0,
    reviewOpen: !1,
    records: [],
    invitations: [],
    drafts: {},
    returnFocus: null,
    notice: "",
    lastExitScope: "current",
  },
  Pt = "",
  zt = 0;
Object.defineProperty(i, "notice", {
  get: () => Pt,
  set(e) {
    Pt = e;
    let t = ++zt;
    if (!e) {
      (Re(), z.querySelector('#main > .notice[role="status"]')?.remove());
      return;
    }
    queueMicrotask(() => {
      t === zt && U(e);
    });
  },
});
var Y = "company",
  Oe = () => i.drafts[Y] || {},
  ia = () => (Y === "store" ? ye.slice(0, 1) : ye);
function syncPreviewProfileWizards(role = null) {
  const active = role || i.role;
  for (const r of ["store", "company", "specialist", "agent", "employee"]) {
    if (i.drafts[r]) syncProfileWizardSavedData(r, i.drafts[r]);
  }
  syncProfileWizardSavedData(active, ie());
}

function applyCabinetPreviewSeeds(role = null) {
  if (i.screen !== "cabinet") return;
  ensureCabinetPreviewDrafts(i, {
    screen: i.screen,
    registering: entryState.registering,
    role,
    employerKey: Y,
  });
  syncPreviewProfileWizards(role);
}
Be.links = ["Приглашения", "link"];
var ue = () => !k() || (J() && O("terms")),
  qe = () => ["store", "company"].includes(i.role) || (J() && O("team")),
  na = () => [...i.records, ...i.invitations],
  B = (e) => na().find((t) => t.id === e),
  lt = (e) =>
    !e.disabled && !e.deleted && !e.accepted && e.negotiation !== "accepted",
  Vt = (e = i.role) => {
    let t = [
      {
        id: "client-anna",
        name: "Анна \xB7 демо",
        city: "Краснодар",
        phone: "",
        email: "",
        note: "Подбирает напольные покрытия для квартиры. Удобнее связаться вечером.",
        need: "Ремонт квартиры",
        purchases: [],
      },
      {
        id: "client-dmitry",
        name: "Дмитрий \xB7 демо",
        city: "Краснодар",
        phone: "",
        email: "",
        note: "Межкомнатные двери куплены. Обсудить установку.",
        need: "Двери для дома",
        purchases: [
          {
            id: "demo-purchase",
            date: "12.10.2026",
            partner: "Дом материалов",
            description: "Межкомнатные двери",
            amount: 28e3,
            status: "Подтверждена \xB7 демо",
          },
        ],
      },
    ];
    return (
      e === "agent" &&
        ((t[0].purchases = [
          {
            id: "agent-purchase-anna",
            date: "13.10.2026",
            partner: "Дом материалов",
            description: "Напольные покрытия",
            amount: 12e3,
            bonus: 600,
            certificateId: "demo-audience-certificate",
            certificateLabel: "Ремонт для подписчиков",
            status: "Покупка подтверждена \xB7 демо",
          },
        ]),
        Object.assign(t[1].purchases[0], {
          bonus: 1400,
          certificateId: "demo-audience-certificate",
          certificateLabel: "Ремонт для подписчиков",
        })),
      e === "store" &&
        ((t[0].purchases = [
          {
            id: "store-purchase-anna",
            date: "13.10.2026",
            partner: "Ваш магазин \xB7 демо",
            ownStore: !0,
            description: "Напольные покрытия",
            amount: 12e3,
            sourceName: "Мария \xB7 агент (демо)",
            certificateId: "external-store-certificate",
            certificateLabel: "Сертификат от Марии",
            status: "Подтверждена \xB7 демо",
          },
        ]),
        Object.assign(t[1].purchases[0], {
          partner: "Ваш магазин \xB7 демо",
          ownStore: !0,
          sourceName: "Самостоятельное обращение",
        })),
      ["agent", "store"].includes(e) &&
        t.push({
          id: "client-vera",
          name: "Вера \xB7 демо",
          city: "Краснодар",
          phone: "",
          email: "",
          note: "Уточнить размеры и пожелания.",
          need: "Выбирает двери",
          purchases: [],
        }),
      t
    );
  },
  ne = Vt(),
  vt = "",
  ge = null,
  he = (e) => ne.find((t) => t.id === e && !t.deleted),
  _e = (e) =>
    i.records.filter(
      (t) =>
        !t.deleted &&
        (t.clientId === e ||
          he(e)?.purchases.some((a) => a.certificateId === t.id)),
    ),
  pe = (e) => new Intl.NumberFormat("ru-RU").format(e) + " ₽",
  bt = (e) =>
    i.role === "store" ? e.purchases.filter((t) => t.ownStore) : e.purchases,
  He = (e) => bt(e).reduce((t, a) => t + (a.bonus || 0), 0),
  Wt = () => ne.reduce((e, t) => e + He(t), 0);
function yt() {
  i.role === "agent" &&
    i.records.push({
      id: "demo-audience-certificate",
      kind: "certificate",
      ...newCertificateIdentity(),
      name: "Ремонт для подписчиков \xB7 демо",
      partner: "Дом материалов",
      category: "Напольные покрытия, Двери",
      createdAt: "12.10.2026",
      clientId: null,
      usageMode: "once_per_partner",
      hasOperations: !0,
      terms: [
        {
          partnerId: "materials",
          partnerName: "Дом материалов",
          categoryId: "floor",
          categoryName: "Напольные покрытия",
          limit: 15,
          discount: 10,
          bonus: 5,
        },
        {
          partnerId: "materials",
          partnerName: "Дом материалов",
          categoryId: "doors",
          categoryName: "Двери",
          limit: 10,
          discount: 5,
          bonus: 5,
        },
      ],
    });
}
var Ce = (e, t) =>
  `${e} ${t[e % 100 >= 11 && e % 100 <= 14 ? 2 : e % 10 === 1 ? 0 : e % 10 >= 2 && e % 10 <= 4 ? 1 : 2]}`;
function gt(e = i.role) {
  ((ne = Vt(e)), (vt = ""), (ge = null), ce.reset());
}
function la() {
  let e = vt.trim().toLocaleLowerCase("ru"),
    t = ne.filter((a) =>
      `${a.name} ${a.phone} ${a.email} ${a.city} ${a.need}`
        .toLocaleLowerCase("ru")
        .includes(e),
    );
  return `<p class="small" role="status">Найдено клиентов: ${t.length}</p>${t.length ? t.map((a) => `<article class="client-row"><button class="client-identity" data-action="client-open:${a.id}"><span class="client-avatar">${r(a.name.slice(0, 1))}</span><span><strong>${r(a.name)}</strong><small>${r(a.need || "Задача пока не указана")} \xB7 ${r(a.city || "Город не указан")}</small></span></button><div class="client-row-meta"><span>${Ce(_e(a.id).length, ["сертификат", "сертификата", "сертификатов"])}</span><span>${Ce(a.purchases.length, ["покупка", "покупки", "покупок"])}</span>${d("Открыть", `client-open:${a.id}`, "ghost")}</div></article>`).join("") : `<section class="panel"><h3>Клиентов не найдено</h3><p class="muted">Попробуйте другое имя или добавьте клиента.</p>${d("Добавить клиента", "client-add", "primary")}</section>`}`;
}
function ra() {
  if (!Te().includes("clients"))
    return '<section class="panel"><h2>Нет доступа к клиентам</h2><p>Доступ назначает организация.</p></section>';
  let e = he(ge);
  ce.register({ key: "clients", type: "clients", items: ne, readOnly: k() && !O("clients") });
  if (["agent", "store"].includes(i.role)) return oa(e);
  if (!e)
    return `<div class="stack"><div>${d("Добавить клиента", "client-add", "primary")}</div>${ce.render({ key: "clients", type: "clients", items: ne, title: "Клиенты", empty: "Добавьте первого клиента. Для создания сертификата это необязательно." })}<p class="small">Контакты, заметки и история открываются в карточке клиента.</p></div>`;
  let t = _e(e.id),
    a = t.at(-1);
  return `<div class="stack">${d("← Все клиенты", "client-back", "ghost")}<section class="panel client-header"><div class="row"><span class="client-avatar large">${r(e.name.slice(0, 1))}</span><div><h2>${r(e.name)}</h2><p class="muted">${r(e.need || "Задача пока не указана")} \xB7 ${r(e.city || "Город не указан")}</p></div></div>${d("Изменить данные", `client-edit:${e.id}`)}</section>
    <div class="client-summary"><div><strong>${t.length}</strong><small>Сертификатов</small></div><div><strong>${e.purchases.length}</strong><small>Покупок</small></div><div><strong>${a ? r(a.createdAt) : "Нет"}</strong><small>Последний сертификат</small></div></div>
    <div class="two-col"><section class="panel stack"><h2>Контакты</h2><div><span class="eyebrow">Телефон</span><p>${r(e.phone || "Не указан")}</p></div><div><span class="eyebrow">Email</span><p>${r(e.email || "Не указан")}</p></div><small>Контакты не отправляются партнёрам автоматически.</small></section><section class="panel stack"><h2>Заметка о клиенте</h2><p class="client-note">${r(e.note || "Здесь можно записать задачу клиента и о чём договорились.")}</p>${d("Изменить заметку", `client-edit:${e.id}`, "ghost")}</section></div>
    <section class="stack"><div class="row between"><h2>Сертификаты клиента</h2>${d("Создать сертификат", `client-certificate:${e.id}`, "primary")}</div>${je(t, "Пока нет сертификатов для этого клиента. Созданный из этой карточки сертификат появится здесь автоматически.", "client-certificates-" + e.id, "certificates")}</section>
    <details class="panel fold-list" ${e.purchases.length ? "open" : ""}><summary>История покупок <span class="badge-count">${e.purchases.length}</span></summary>${e.purchases.length ? e.purchases.map((s) => `<article class="client-purchase"><div><strong>${r(s.description)}</strong><small>${r(s.partner)} \xB7 ${r(s.date)}</small></div><div><strong>${new Intl.NumberFormat("ru-RU").format(s.amount)} ₽</strong><span class="pill good">${r(s.status)}</span></div></article>`).join("") : '<p class="muted">Покупок пока нет. Здесь появятся дата, партнёр, товары или услуги, сумма и статус после подтверждения покупки.</p>'}<small>Создание или отправка сертификата сами по себе покупкой не считаются. В макете показаны только демонстрационные записи.</small></details></div>`;
}
function oa(e) {
  let t = i.role === "agent",
    a = t
      ? "Видны только покупки, связанные с вашими сертификатами, и ваши бонусы."
      : "Видны только покупки в вашем магазине. Покупки клиента у других партнёров не показываются.";
  if (!e)
    return `<div class="stack"><p class="muted">${t ? "Кому вы помогаете с выбором и какие бонусы приносят их покупки." : "Ваши покупатели, покупки и источник рекомендации."}</p><div>${d("Добавить клиента", "client-add", "primary")}</div>${ce.render({ key: "clients", type: "clients", items: ne, title: "Клиенты", empty: "Добавьте клиента, когда нужно сохранить имя или заметку." })}<details class="optional"><summary>Какие данные здесь видны?</summary><p class="small">${a} Контакты не передаются между участниками автоматически. Примеры полностью вымышлены.</p></details></div>`;
  let s = bt(e),
    n = _e(e.id),
    l = s.reduce((b, A) => b + A.amount, 0),
    o = [
      ...new Map(
        s.filter((b) => b.certificateId).map((b) => [b.certificateId, b]),
      ).values(),
    ];
  return `<div class="stack">${d("← Все клиенты", "client-back", "ghost")}<section class="panel client-header"><div class="row"><span class="client-avatar large">${r(e.name.slice(0, 1))}</span><div><h2>${r(e.name)}</h2><p class="muted">${r(e.need || "Задача не указана")} \xB7 ${r(e.city || "Город не указан")}</p></div></div>${d("Изменить данные", `client-edit:${e.id}`)}</section>
  <div class="client-summary"><div><strong>${t ? n.length : s.length}</strong><small>${t ? "Сертификатов" : "Покупок у вас"}</small></div><div><strong>${t ? s.length : pe(l)}</strong><small>${t ? "Покупок по сертификатам" : "Сумма покупок у вас"}</small></div><div><strong>${t ? pe(He(e)) : o.length}</strong><small>${t ? "Ваш бонус \xB7 начислено, демо" : "Использовано сертификатов"}</small></div></div>
  <section class="panel stack"><h2>Заметка</h2><p class="client-note">${r(e.note || "О чём договорились с клиентом?")}</p><div>${d("Изменить заметку", `client-edit:${e.id}`, "ghost")}</div><details class="optional"><summary>Контакты</summary><p>Телефон: ${r(e.phone || "Не указан")}</p><p>Email: ${r(e.email || "Не указан")}</p><small>Только введённые вами данные. Контакты не передаются автоматически.</small></details></section>
  ${t ? `<section class="stack"><div class="row between"><h2>Сертификаты клиента</h2>${d("Создать сертификат", `client-certificate:${e.id}`, "primary")}</div><p class="small">Сертификаты, созданные для клиента или использованные им. Один сертификат может использоваться несколькими клиентами.</p>${je(n, "Сертификатов пока нет.", "client-certificates-" + e.id, "certificates")}</section>` : ""}
  <details class="panel fold-list" open data-testid="client-purchases"><summary>${t ? "Покупки и ваши бонусы" : "Покупки в вашем магазине"} <span class="badge-count">${s.length}</span></summary>${s.length ? s.map((b) => `<article class="client-purchase"><div><strong>${r(b.description)}</strong><small>${r(b.date)} \xB7 ${r(b.partner)}</small><small>${t ? "Сертификат: " + r(b.certificateLabel || "Не указан") : "Источник: " + r(b.sourceName || "Не указан")}</small>${!t && b.certificateLabel ? `<small>Использован: ${r(b.certificateLabel)}</small>` : ""}</div><div><strong>${pe(b.amount)}</strong>${t ? `<small>Ваш бонус: ${pe(b.bonus || 0)}</small>` : ""}<span class="pill good">${r(b.status)}</span></div></article>`).join("") : `<p class="muted">${t ? "Пока нет подтверждённых покупок по вашим сертификатам." : "Покупок в вашем магазине пока нет."}</p>`}<small>${a} Отправка сертификата не считается покупкой.</small></details>
  ${t ? "" : `<details class="panel fold-list"><summary>Сертификаты, которые вы выдали клиенту <span class="badge-count">${n.length}</span></summary><div class="stack"><p class="small">Ваши рекомендации других партнёров, отдельно от сертификатов, с которыми клиент пришёл к вам.</p><div>${d("Создать сертификат", `client-certificate:${e.id}`)}</div>${je(n, "Вы ещё не выдавали этому клиенту сертификаты.", "client-certificates-" + e.id, "certificates")}</div></details>`}
  <p class="small">Демонстрационные данные. Покупки и бонусы не являются реальными операциями.</p></div>`;
}
function Bt(e) {
  if (!Te().includes("clients")) return;
  let t = he(e) || {
    name: "",
    city: "",
    phone: "",
    email: "",
    need: "",
    note: "",
  };
  E(
    e ? "Данные клиента" : "Добавить клиента",
    `<form id="client-form" data-id="${e || ""}" class="stack"><label class="field">Имя клиента *<input name="name" value="${r(t.name)}" required maxlength="100" placeholder="Как обращаться к клиенту"></label><label class="field">Задача \xB7 необязательно<input name="need" value="${r(t.need)}" maxlength="160" placeholder="Например, ремонт квартиры"></label><details class="optional" ${e ? "open" : ""}><summary>Контакты и заметка \xB7 необязательно</summary><div class="stack" style="margin-top:16px"><label class="field">Город<input name="city" value="${r(t.city)}" maxlength="100"></label><label class="field">Телефон<input name="phone" type="tel" value="${r(t.phone)}" maxlength="40"></label><label class="field">Email<input name="email" type="email" value="${r(t.email)}" maxlength="120"></label><label class="field">Заметка<textarea name="note" rows="3" maxlength="1000">${r(t.note)}</textarea></label></div></details><p class="small">В прототипе ничего не отправляется. Не вводите реальные персональные данные для публичной демонстрации.</p><button class="btn primary" type="submit">${e ? "Сохранить" : "Добавить клиента"}</button></form>`,
  );
}
var wt = (e) =>
    e.kind === "employee"
      ? "Приглашение сотрудника"
      : e.kind === "partner"
        ? "Приглашение партнёра"
        : "Сертификат RemCard",
  kt = (e) =>
    e.disabled
      ? e.kind === "certificate"
        ? "Сертификат отключён"
        : "Ссылка отключена"
      : e.hasOperations
        ? "Есть покупки"
        : e.accepted
          ? "Приглашение принято"
          : e.kind === "certificate"
            ? "Ожидает покупки"
            : e.negotiation === "accepted"
              ? "Условия согласованы"
              : e.negotiation === "offered"
                ? "Получено предложение партнёра"
                : e.negotiation === "changes_requested"
                  ? "Запрошены другие условия"
                  : e.kind === "partner"
                    ? "Ожидает предложения партнёра"
                    : "Ожидает принятия",
  k = () => i.role === "employee",
  me = () => {
    let e = k() ? ia() : ye;
    return i.scope === "office"
      ? []
      : i.scope === "one"
        ? e.slice(0, 1)
        : i.scope === "some"
          ? e.slice(0, 2)
          : e;
  },
  we = () => ["all", "office"].includes(i.scope) && (!k() || Y === "company"),
  St = () => {
    let e = me().length;
    return we()
      ? e
        ? `Головной офис и ${Ce(e, ["филиал", "филиала", "филиалов"])}`
        : "Головной офис"
      : e
        ? Ce(e, ["филиал", "филиала", "филиалов"])
        : "Нет назначенных филиалов";
  },
  O = (e) =>
    !k() ||
    (J() &&
      i.permissions.has(e) &&
      (!["scan", "sale"].includes(e) || me().length > 0)),
  rt = (e) =>
    (i.role === "agent" &&
      {
        home: "Главная",
        recommendations: "Сертификаты",
        bonus: "Бонусы",
        profile: "Профиль",
      }[e]) ||
    (e === "calc" ? calcSectionTitle() : Be[e][0]),
  ot = () => ee[i.role].label,
  ie = () => ({
    ...(["specialist", "store", "company"].includes(i.role)
      ? { partnerSearchOptIn: !0 }
      : {}),
    ...(i.drafts[i.role] || {}),
  }),
  $e = () =>
    k()
      ? Oe().organization ||
        (Y === "store" ? "Магазин \xABПример\xBB" : "Компания \xABПример\xBB")
      : ie().organization ||
        (i.role === "store" ? "Мой магазин" : "Моя компания"),
  Ue = () => (k() || ["store", "company"].includes(i.role) ? $e() : ke()),
  ke = () => ie().name || "Алексей",
  J = () => k() && i.invite === "valid",
  ca = () => (i.theme === "dark" ? "Светлая тема" : "Тёмная тема"),
  da = () =>
    '<a class="brand" href="./roles.html" aria-label="RemCard: начало прототипа"><svg viewBox="0 0 36 36" role="img" aria-label="RemCard"><rect width="36" height="36" rx="10" fill="currentColor"/><path d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z" fill="none" stroke="var(--onaccent)" stroke-width="2.2" stroke-linejoin="round"/></svg><span>remcard<em>.</em><small>для партнёров</small></span></a>';
const R2_NAV_KEYS = new Set(["procurement", "care"]);
function prototypeRelease() {
  const raw =
    typeof window !== "undefined" && window.rcDemoMemory?.getItem?.("rc_release");
  return raw === "2" ? 2 : 1;
}
function filterNavByRelease(keys) {
  if (prototypeRelease() === 2) return keys;
  return keys.filter((key) => !R2_NAV_KEYS.has(key));
}
function navAllowedInRelease(pageKey) {
  if (prototypeRelease() === 2) return true;
  return !R2_NAV_KEYS.has(pageKey);
}
function receivingScannerEligible() {
  if (i.role === "agent") return false;
  if (k()) return J() && (O("scan") || O("sale"));
  return ["specialist", "store", "company"].includes(i.role);
}
function openClientAppealsScanFlow() {
  if (!receivingScannerEligible()) {
    U("Сканер доступен ролям, которые принимают сертификаты у клиента.", "info");
    return;
  }
  se.open && _();
  ge = null;
  primeClientAppealsScan(clientAppealsConfig());
  i.page = "scanner";
  i.screen = "cabinet";
  i.notice = "";
  T();
}
function Te() {
  let keys;
  if (!k()) {
    let a = [...ee[i.role].nav];
    i.role !== "agent" &&
      (ue() || qe()) &&
      a.splice(a.length - 1, 0, "links");
    keys = [...new Set([...a, "wallet", ...(ue() ? ["partners"] : []), ...(installActive() ? ["install"] : [])])];
  } else if (!J()) {
    keys = ["home", "profile"];
  } else {
    let e = i.permissions,
      t = ["home", "calc"];
    (["clients", "scan", "sale", "terms"].some((a) => e.has(a)) &&
      t.push("partners"),
      e.has("clients") && t.push("clients", "recommendations"),
      !e.has("clients") && empDesk() && t.push("clients"),
      (O("scan") || O("sale")) && t.push("scanner"),
      e.has("own") && t.push("history"),
      ["ledger", "cash", "transfer"].some((a) => e.has(a)) &&
        t.push("settlements"),
      e.has("team") && t.push("team"),
      e.has("catalog") && t.push("goods"),
      (ue() || qe()) && t.push("links"),
      (e.has("terms") || e.has("catalog")) && t.push("procurement"),
      (e.has("terms") || e.has("catalog") || e.has("sale")) && t.push("care"),
      t.push("profile"),
      t.includes("settlements") && t.push("wallet"),
      installActive() && t.splice(1, 0, "install"),
      routesEmpOn() && t.splice(1, 0, "routes"),
      (keys = t));
  }
  return filterNavByRelease(keys);
}
/* Кабинет специалиста: одно меню для прораба и для мастера по отдельным видам работ.
   Сначала то, чем пользуются каждый день (первые четыре пункта — нижняя панель на телефоне), ниже второстепенное.
   «Расчёт» открывается главной кнопкой на главной, сканер сертификатов — кнопкой в кошельке. */
const SPEC_NAV_MAIN = ["home", "routes", "calc", "wallet"];
const SPEC_NAV_MORE = ["partners", "clients", "recommendations", "procurement", "care", "profile"];
const specCabinet = () => i.role === "specialist" && !k();
/* Хвост ссылки на калькулятор: тип специалиста и раздел, из которого открыт расчёт (туда же калькулятор вернёт). */
const specCalcTail = () => { const now = i.role === "specialist" && !k() ? specTypeValue(ordersModeIds(careConfig().key) || []) : ""; return `${now ? `&spec=${now}` : ""}${i.page === "routes" ? "&from=routes" : ""}`; };
/* Главная кнопка на главной специалиста: прораб создаёт проект, мастер по отдельным видам работ открывает расчёт. */
function specMainAction() {
  if (!specCabinet() || i.page !== "home" || ordersAsking(careConfig().key) || (ordersActive() && !ordersAtHome(careConfig().key))) return "";
  const ids = ordersModeIds(careConfig().key) || [], kinds = ordersActive(), turnkey = !kinds || ids.includes("renovation");
  if (kinds && !turnkey && (routesOwnIds() || []).length > 1) return "";
  const project = `<button type="button" class="btn primary" data-rt-action="home-new" data-testid="spec-main-project">${D("plus")}<span>Создать проект</span></button>`;
  const calc = `<button type="button" class="btn ${turnkey ? "" : "primary"}" data-action="nav:calc" data-testid="spec-main-calc">${D("calculator")}<span>Расчёт</span></button>`;
  return `<div class="spec-main" data-testid="spec-main" data-rt-scope>${turnkey ? project : ""}${kinds ? calc : ""}</div>`;
}
function pa(e) {
  const spec = specCabinet();
  const cab = spec || leadRole() ? cabNow() : null, cabMenu = cab ? cabNav(cab.v) : null, desk = !cabMenu && leadDesk(), moreKeys = cabMenu ? cabMenu.more : desk ? LEAD_NAV_MORE : SPEC_NAV_MORE, cabKey = cab ? cab.v.sectionKey || "routes" : "";
  const items = (cabMenu
    ? [...cabMenu.main, ...cabMenu.more]
    : desk
    ? [...LEAD_NAV_MAIN, ...LEAD_NAV_MORE]
    : spec
    ? [...SPEC_NAV_MAIN, ...SPEC_NAV_MORE]
    : ordersActive()
    ? ["home", "clients", "wallet", "partners", "recommendations", "routes", "calc", "scanner", "procurement", "care", "profile"]
    : [
    "home",
    "install",
    "routes",
    "calc",
    "clients",
    "recommendations",
    "scanner",
    "goods",
    "partners",
    "wallet",
    ...(k() ? ["history"] : []),
    "team",
    "procurement",
    "care",
    "profile",
  ]).filter((key) => e.includes(key) && !(i.role === "agent" && key === "recommendations"));
  return items
    .map((key) => {
      const current =
        i.page === key ||
        (key === "wallet" &&
          ["bonus", "settlements"].includes(i.page)) ||
        (key === "partners" && i.page === "links" && !qe()) ||
        (spec && key === "wallet" && i.page === "scanner");
      /* Раздел открыт не из меню (сканер): подсвечен родительский пункт, а настоящий раздел записан для нумерации страниц. */
      const real = current && spec && i.page === "scanner" ? ` data-nav-real="${i.page}"` : "";
      const second = (spec || cabMenu || desk) && key === items.find((x) => moreKeys.includes(x));
      const label = key === "home" && i.role === "agent" ? "Сертификаты" : key === "install" && k() ? "Мои заказы" : key === "links" ? "Приглашения сотрудников" : key === "history" && k() ? "Мои операции" : key === cabKey ? cab.v.section : rt(key);
      const r2Mark =
        prototypeRelease() === 2 && R2_NAV_KEYS.has(key)
          ? ' <span class="pill" style="font-size:10px;padding:2px 6px;margin-left:4px">R2</span>'
          : "";
      return `<button class="nav-btn${second ? " nav-btn--second" : ""}" data-action="nav:${key}" data-testid="nav-${key}"${real} ${current ? 'aria-current="page"' : ""}>${D(key === cabKey ? cab.v.sectionIcon : Be[key][1])}${label}${r2Mark}</button>`;
    })
    .join("");
}
function ma() {
  z.querySelectorAll("main section.panel").forEach((e) => {
    let t = [...e.children].filter((s) => s.classList.contains("action-line"));
    if (t.length <= 3) return;
    let a = document.createElement("details");
    ((a.className = "fold-list"),
      (a.innerHTML = `<summary>Ещё записи <span class="badge-count">${t.length - 3}</span></summary>`),
      t.slice(3).forEach((s) => a.append(s)),
      e.append(a));
  });
}
function certificateCard(e) {
  return renderCertificateCard(e, certificateQuickActions(e));
}
function certificateQuickActions(e) {
  return recordActionToolbar("certificates", e, null);
}
// Demo-only relationship metadata. Never included in public profiles or share payloads.
const partnerTeamNames = new Map(), partnerPersonalNames = new Map(), partnerHiddenRows = new Set();
const partnerTeamScope = () => k() ? Y : i.role;
const partnerTeamKey = (p) => `${partnerTeamScope()}:${p.id}`;
const partnerPersonalKey = (p) => `${partnerTeamScope()}:${k() ? `staff-${i.preset}` : "owner"}:${p.id}`;
const partnerVisibilityKey = (p, key) => `${partnerPersonalKey(p)}:${key}`;
const partnerIsHidden = (p, key) => partnerHiddenRows.has(partnerVisibilityKey(p, key));
const partnerPublicId = (p) => `RC-${String(p.id).replace(/[^a-z0-9]/gi, "").slice(0, 8).toUpperCase() || "DEMO"}`;
const partnerTeamName = (p) => partnerTeamNames.get(partnerTeamKey(p)) ?? (partnerTeamScope() === "company" ? p.teamNameExample : "") ?? "";
const partnerPersonalName = (p) => partnerPersonalNames.get(partnerPersonalKey(p)) ?? "";
const partnerDisplayName = (p) => partnerPersonalName(p) || partnerTeamName(p) || p.name;
const partnerIdentitySearch = (p) => [p.name, partnerTeamName(p), partnerPersonalName(p), partnerPublicId(p), p.id].join(" ");
function partnerListIdentity(p, key, caption) {
  const name = partnerDisplayName(p), team = partnerTeamName(p);
  return `<div class="pr-partner-identity"><button type="button" class="collection-open" data-coll-key="${r(key)}" data-coll-open="${r(p.id)}">${r(name)}</button>${name !== p.name ? `<small>В профиле: ${r(p.name)}</small>` : ""}${team ? `<small class="pr-partner-team">${D("lock")} ${name === team ? "Название для команды" : `Для команды: ${r(team)}`}</small>` : ""}<small>${r(caption)} <span aria-hidden="true">·</span> <span class="pr-partner-id">${r(partnerPublicId(p))}</span></small>${p.incompleteProfile ? '<small class="pr-partner-incomplete">Профиль не заполнен</small>' : ""}</div>`;
}
function partnerListStatus(p, key, status) {
  const outgoing = key.startsWith("partners-out-");
  const direction = directoryDirectionState(p);
  const receives = !outgoing || direction?.incoming, sends = outgoing || direction?.outgoing;
  const label = receives && sends ? "В обе стороны" : sends ? "Мы рекомендуем" : "Нас рекомендуют";
  return `<div class="pr-partner-status"><span class="pill ${status === "Активно" ? "good" : ""}">${r(status)}</span><details class="pr-partner-direction"><summary aria-label="${r(label)}" title="${r(label)}">${D(receives && sends ? "arrow-down-up" : sends ? "arrow-up" : "arrow-down")}</summary><div class="pr-partner-direction-note"><strong>${r(label)}</strong>${receives ? "<span>Клиенты партнёра → к вам</span>" : ""}${sends ? "<span>Ваши клиенты → партнёру</span>" : ""}</div></details></div>`;
}
function partnerIncomingDetail(_type, p) {
  const policy = receivingPolicySnapshot(p.id);
  const rates = policy?.rates || [];
  const where = r([p.city, p.topics.join(", ")].filter(Boolean).join(" · ") || "Город не указан");
  const rows = rates.map(rate => `<div><dt>${r(rate.name)}</dt><dd>${rate.isExcluded ? "<span>Не участвует</span>" : `<strong>${r(rate.rate)}</strong><span>%</span>`}</dd></div>`).join("");
  const meta = policy ? `<p class="dp-rate-meta">${r(policy.days)} дн. <span aria-hidden="true">·</span> ${policy.operations === 1 ? "1 покупка" : `Покупок: ${r(policy.operations)}`}</p>` : "";
  return `<div class="pr-partner-terms"><span>${where}</span><div class="dp-rate-details"><dl class="dp-category-rates" aria-label="Проценты по категориям">${rows}</dl>${meta}</div></div>`;
}
function partnerPencilForm(p) {
  return `<form id="record-rename-form" class="stack pr-partner-rename">
    <p class="muted">В профиле: <strong>${r(p.name)}</strong> · ${r(partnerPublicId(p))}</p>
    <label class="field">Название для команды<input name="team" maxlength="100" value="${r(partnerTeamName(p))}" placeholder="Например, Алексей · двери и монтаж" aria-describedby="partner-team-hint"></label>
    <p id="partner-team-hint" class="small">Видно вам и сотрудникам с доступом к этому партнёру. Сам партнёр его не увидит.</p>
    <details class="optional" ${partnerPersonalName(p) ? "open" : ""}><summary>Название только для себя</summary><label class="field">Личное название<input name="personal" maxlength="100" value="${r(partnerPersonalName(p))}" placeholder="Видите только вы"></label></details>
    <p class="small">Очистите поле, чтобы убрать название. Публичный профиль и условия не изменятся.</p>
    <div class="row"><button type="submit" class="btn primary">Сохранить</button><button type="button" class="btn" data-action="close-dialog">Отмена</button></div>
  </form>`;
}
function recordActionToolbar(type, item, key, readOnly = false, showOpen = false, includeCoop = true) {
  const editable = !readOnly && !nt(type, item, "rename");
  if (!editable && !showOpen && !(includeCoop && type === "partners" && item.ready)) return "";
  const button = (icon, label, action, danger = false) => {
    const reason = action === "open" ? "" : nt(type, item, action === "archive" && item.archived ? "restore" : action) ||
      (action === "share" && ["certificates", "invitations"].includes(type) && !lt(item) ? "Ссылка неактивна или приглашение уже принято." : "");
    const destination = key
      ? `data-coll-key="${r(key)}" ${action === "open" ? `data-coll-open="${r(item.id)}"` : `data-coll-item-action="${action}" data-coll-id="${r(item.id)}"`}`
      : `data-action="link-${action}:${r(item.id)}"`;
    return `<button type="button" class="certificate-list-action ${action === "open" ? "is-open" : ""} ${danger ? "is-danger" : ""} ${reason ? "is-unavailable" : ""}" ${destination} data-testid="record-${action}-${r(item.id)}" aria-label="${label}" title="${r(reason ? `${label}: ${reason}` : label)}">${D(icon)}</button>`;
  };
  const partnerRow = type === "partners" && key && key.startsWith("partners");
  const hidden = partnerRow && partnerIsHidden(item, key);
  const coopAction =
    includeCoop && !hidden && type === "partners" && item.ready
      ? `<div class="coop-list-actions">${coop.listActionHtml(item, { readOnly: !!readOnly })}</div>`
      : "";
  const openPartnerCard =
    showOpen && type === "partners" && key
      ? `<button type="button" class="certificate-list-action is-open" data-coll-key="${r(key)}" data-coll-open="${r(item.id)}" data-testid="partner-open-card-${r(item.id)}" aria-label="Открыть карточку" title="Открыть карточку">${D("file-text")}</button>`
      : showOpen
        ? button("eye", "Открыть карточку", "open")
        : "";
  return `<div class="certificate-list-actions record-action-toolbar" role="group" aria-label="Действия с записью «${r(type === "partners" ? partnerDisplayName(item) : item.alias || item.name)}»">
    ${openPartnerCard}
    ${!editable ? "" : hidden ? button("archive-restore", "Вернуть в список", "unhide") : button("share-2", "Поделиться", "share") + button("pencil", type === "partners" ? "Изменить название для команды" : "Переименовать для себя", "rename") + button(item.archived ? "archive-restore" : "archive", item.archived ? "Вернуть из архива" : "В архив", "archive") + (!item.archived || !partnerRow ? button("trash-2", type === "partners" ? "Убрать из списка" : "Удалить", partnerRow ? "hide" : "delete", true) : "")}
  </div>${coopAction}`;
}
function showRecordShare(text, note = "Ничего не отправляется автоматически. В прототипе рабочая ссылка не создаётся.") {
  E("Поделиться", `<label class="field">Предпросмотр текста<textarea id="share-copy" rows="6" readonly>${r(text)}</textarea></label>${d("Скопировать текст", "copy-link-message", "primary")}<p class="small" id="copy-result" role="status">${r(note)}</p>`);
}
function openRecordUtility(type, item, action, key) {
  const reason = nt(type, item, action);
  if (reason) { E("Действие недоступно", `<p class="notice">${r(reason)}</p>`); return; }
  if (type === "partners" && ["hide", "unhide"].includes(action)) {
    const setHidden = (hidden) => {
      const row = partnerVisibilityKey(item, key);
      if (hidden) partnerHiddenRows.add(row); else partnerHiddenRows.delete(row);
      if (se.open) _();
      Ma(); U(hidden ? "Партнёр скрыт из списка." : "Партнёр возвращён в список.");
    };
    if (action === "unhide") { setHidden(false); return; }
    E("Убрать из списка?", `<p><strong>${r(partnerDisplayName(item))}</strong> появится в разделе «Скрытые». Условия и история не изменятся.</p><div class="row"><button type="button" class="btn" data-action="close-dialog">Отмена</button><button type="button" class="btn primary" id="pr-confirm-hide">Убрать из списка</button></div>`);
    document.querySelector("#pr-confirm-hide").addEventListener("click", () => setHidden(true));
    return;
  }
  if (action === "rename" && type === "partners") {
    E("Название партнёра", partnerPencilForm(item));
    const form = document.querySelector("#record-rename-form");
    form.elements.team.focus();
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (item.deleted || nt(type, item, "rename")) return;
      const data = new FormData(form);
      partnerTeamNames.set(partnerTeamKey(item), String(data.get("team") || "").trim());
      partnerPersonalNames.set(partnerPersonalKey(item), String(data.get("personal") || "").trim());
      _(); Ma(); U("Название сохранено в макете.");
      document.querySelector(`#pr-zone-active [data-coll-item-action="rename"][data-coll-id="${CSS.escape(item.id)}"]`)?.focus({preventScroll:true});
    });
    return;
  }
  if (action === "rename") {
    if (["certificates", "invitations"].includes(type)) { ha(item.id, true); return; }
    E("Переименовать", `<form id="record-rename-form" class="stack"><label class="field">Имя клиента<input name="name" required maxlength="100" value="${r(item.name)}"></label><p class="small">Контакты, заметки, покупки и связанные сертификаты останутся без изменений.</p><button type="submit" class="btn primary">Сохранить</button></form>`);
    document.querySelector("#record-rename-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const name = new FormData(event.currentTarget).get("name")?.trim();
      if (!name || item.deleted || nt(type, item, "rename")) return;
      item.name = name;
      _(); Ma(); U("Название сохранено в макете.");
    });
    return;
  }
  if (action !== "share") return;
  if (["certificates", "invitations"].includes(type)) {
    if (!lt(item)) {
      E("Нельзя поделиться", '<p class="notice">Ссылка неактивна или приглашение уже принято. Карточка и история остаются в кабинете.</p>');
      return;
    }
    const text = type === "certificates"
      ? `Скидочный сертификат RemCard\nКод: ${item.displayCode || "Не указан"}\n${(item.terms || []).map((offer) => `${offer.partnerName} · ${offer.categoryName}: скидка ${offer.discount}%`).join("\n")}\n${We(item)}.\n[Демонстрационный макет, рабочая ссылка не создаётся.]`
      : `Приглашение RemCard от ${Ue()}\n${item.kind === "employee" ? "В команду" : "К сотрудничеству"}: ${item.partner}\n${item.category || ""}\n[Демонстрационный макет, рабочая ссылка не создаётся.]`;
    showRecordShare(text);
    return;
  }
  if (type === "partners") {
    showRecordShare(`${item.name}\n${item.city || ""}\n${(item.topics || []).join(", ")}`, "Только общая информация о партнёре. Внутренние названия, персональные скидки, бонусы и расчёты не включены. Ничего не отправляется автоматически.");
    return;
  }
  const fields = [["name", "Имя клиента", true], ["need", "Задача", true], ["city", "Город", false], ["phone", "Телефон", false], ["email", "Почта", false]];
  E("Поделиться карточкой клиента", `<p class="small">Выберите, что включить в текст. Контакты добавляются только по вашему выбору; заметки, покупки и финансы не передаются.</p><fieldset class="record-share-fields"><legend>Данные для отправки</legend>${fields.map(([field, label, checked]) => `<label class="check"><input type="checkbox" data-share-field="${field}" ${item[field] ? (checked ? "checked" : "") : "disabled"}><span>${label}${item[field] ? "" : ": не указано"}</span></label>`).join("")}</fieldset><label class="field">Предпросмотр<textarea id="share-copy" rows="5" readonly></textarea></label>${d("Скопировать выбранное", "copy-link-message", "primary")}<p class="small" id="copy-result" role="status">Демонстрационные данные. Ничего не отправляется автоматически.</p>`);
  const body = document.querySelector(".dialog-body");
  const update = () => {
    const chosen = fields.filter(([field]) => body.querySelector(`[data-share-field="${field}"]`).checked);
    body.querySelector("#share-copy").value = chosen.map(([field, label]) => `${label}: ${item[field]}`).join("\n");
    body.querySelector('[data-action="copy-link-message"]').disabled = !chosen.length;
  };
  body.addEventListener("change", update);
  update();
}
function ua(e, toolbar = "") {
  return `<article class="link-card ${e.kind === "certificate" ? "remcard-certificate" : ""} ${e.disabled ? "is-disabled" : ""}" data-link-id="${e.id}">
    <div class="row between"><span class="eyebrow">${e.kind === "certificate" ? "remcard \xB7 сертификат" : wt(e)}</span><span class="pill">${kt(e)}</span></div>
    <button class="card-title" data-action="link-open:${e.id}" data-testid="link-open-${e.id}">${r(e.name)}</button>
    <p>${r(e.partner)}${e.category && e.category !== e.name ? " \xB7 " + r(e.category) : ""}</p>
    ${e.kind === "certificate" ? `<p class="usage-caption">${D("ticket")}${We(e)}</p>` : ""}
    ${e.clientId && he(e.clientId) ? d("Клиент: " + r(he(e.clientId).name), `client-open:${e.clientId}`, "ghost") : ""}
    ${Jt(e)}
    <div class="certificate-bottom"><small>${"От " + r(e.kind === "certificate" ? ke() : Ue()) + " \xB7 демо"}</small>${d("Подробнее " + D("arrow-up-right"), `link-open:${e.id}`, "ghost")}</div>
    <div class="record-card-actions">${toolbar || recordActionToolbar(e.kind === "certificate" ? "certificates" : "invitations", e, null)}</div>
  </article>`;
}
function je(e, t, a = "certificates", s = "certificates") {
  return ce.render({
    key: a,
    type: s,
    items: e,
    empty: t,
    title: s === "invitations" ? "Приглашения" : "Сертификаты",
    seed: !a.startsWith("client-certificates-"),
  });
}
function fa() {
  return `<section class="panel hero-task"><div><h2>Создайте сертификат для клиента</h2><p class="muted">Клиент покупает у партнёра. Вы получаете бонус.</p></div>${d("Создать сертификат " + D("arrow-right"), "action:recommend", "primary")}</section>
    <div class="stats"><div class="stat"><span class="small">Мои сертификаты</span><strong>${i.records.filter((e) => !e.archived && !e.deleted).length}</strong><small>На основном экране</small></div><div class="stat"><span class="small">Начислено</span><strong>${pe(Wt())}</strong><small>За покупки клиентов \xB7 демо</small></div><div class="stat"><span class="small">Получено</span><strong>0 ₽</strong><small>Выплат в макете нет</small></div></div>
    ${je(i.records, "Выберите партнёра, создайте сертификат и отправьте клиенту.")}
    <details class="panel fold-list agent-invites"><summary>Приглашения партнёрам <span class="badge-count">${i.invitations.filter((e) => e.kind === "partner" && !e.deleted && !e.archived).length}</span></summary><div class="stack"><p class="small">Если нужного партнёра ещё нет, пригласите его и согласуйте условия.</p><div>${d("Пригласить партнёра", "new-link:partner")}</div>${je(
      i.invitations.filter((e) => e.kind === "partner"),
      "Вы ещё не приглашали партнёров.",
      "invitations",
      "invitations",
    )}</div></details>`;
}
var G = [
    {
      id: "materials",
      name: "Дом материалов",
      city: "Краснодар",
      partnershipNote:
        "Договорились в демо сценарии: приоритетная обработка заявок по напольным покрытиям до конца сезона. Только для макета.",
      categories: [
        {
          id: "floor",
          name: "Напольные покрытия",
          limit: 15,
        },
        { id: "doors", name: "Двери", limit: 10 },
        {
          id: "walls",
          name: "Отделка стен",
          limit: 8,
        },
      ],
    },
    {
      id: "interior",
      name: "Мастерская интерьера",
      city: "Краснодар",
      categories: [
        {
          id: "painting",
          name: "Малярные работы",
          limit: 12,
        },
        {
          id: "assembly",
          name: "Сборка мебели",
          limit: 7,
        },
      ],
    },
  ],
  P = [
    ...G.map((e) => ({
      ...e,
      type: e.id === "materials" ? "store" : "company",
      topics: e.categories.map((t) => t.name),
      ready: !0,
      partnershipNote: e.partnershipNote,
    })),
    {
      id: "light",
      name: "Студия света",
      city: "Краснодар",
      type: "store",
      topics: ["Освещение"],
    },
    {
      id: "tile",
      name: "Керамика Юг",
      city: "Анапа",
      type: "store",
      topics: ["Плитка"],
    },
    {
      id: "repair",
      name: "Ремонт и комфорт",
      city: "Краснодар",
      type: "company",
      topics: ["Ремонт"],
    },
    {
      id: "master",
      name: "Мастер дверей",
      city: "Новороссийск",
      type: "specialist",
      topics: ["Установка дверей"],
    },
    {
      id: "recommender",
      name: "Агент \xABРекомендации\xBB",
      city: "Краснодар",
      type: "agent",
      topics: ["Рекомендации"],
    },
  ];
P.forEach(
  (e) =>
    (e.generalTerms =
      e.type === "agent"
        ? []
        : e.categories
          ? e.categories.map((t) => ({ name: t.name, limit: t.limit }))
          : e.topics.map((t, a) => ({ name: t, limit: 10 + a * 2 }))),
);
function qt(e) {
  return `<details class="fold-list general-terms"><summary>Общие условия для агентов <span class="badge-count">${e.generalTerms.length}</span></summary>${e.generalTerms.length ? e.generalTerms.map((t) => `<div class="term-summary"><strong>${r(t.name)}</strong><span>Общий процент: <b>${t.limit}%</b></span></div>`).join("") : '<p class="small">Общие условия пока не опубликованы. Можно запросить персональное предложение.</p>'}<p class="small">Демоусловия. Это общий процент на скидку клиенту и бонус агенту, не гарантированный доход. Итоговые условия партнёр предложит после приглашения.</p></details>`;
}
var V = null;
function ga(e) {
  return e.kind !== "partner" || e.disabled
    ? ""
    : e.negotiation === "accepted"
      ? `<section class="notice"><strong>Ваши согласованные условия</strong>${_t(e.finalTerms)}<p>Партнёр доступен при создании сертификата. Сохранённые сертификаты не пересчитываются.</p></section>`
      : e.negotiation === "offered"
        ? `<section class="stack"><h3>Ваши персональные условия</h3>${_t(e.finalTerms)}${e.partnerMessage ? `<p class="notice">${r(e.partnerMessage)}</p>` : ""}<p class="small">После принятия вы сможете распределять этот процент между скидкой клиенту и своим бонусом.</p><div class="row">${d("Принять условия", `offer-accept:${e.id}`, "primary")}${d("Запросить другие условия", `offer-counter:${e.id}`)}</div></section>`
        : `<p class="notice">Ожидаем итоговое предложение партнёра по категориям. Общие условия ещё не являются вашей договорённостью.${e.counterMessage ? `<br>Ваш запрос: ${r(e.counterMessage)}` : ""}</p>`;
}
function _t(e) {
  return `<div class="offer-summary">${(e || []).map((t) => `<div class="term-summary"><strong>${r(t.name)}</strong><span>Скидка клиенту + бонус агенту: <b>${t.limit}%</b></span></div>`).join("")}<small>Акционные модели исключены. Начисление только после подтверждённой покупки.</small></div>`;
}
function st(e, t = !1) {
  let a = B(e);
  if (!a || a.disabled || a.deleted || a.negotiation === "accepted") return;
  if (!a.targetId && !a.previewRegistered) {
    De(e);
    return;
  }
  let s = P.find((l) => l.id === a.targetId);
  (t || !V || V.id !== e) &&
    (V = {
      id: e,
      rows: (a.finalTerms || s?.generalTerms || [{ name: "", limit: "" }]).map(
        (l) => ({ ...l }),
      ),
      message: a.partnerMessage || "",
    });
  let n = V;
  E(
    "Предложение агенту",
    `<span class="eyebrow">Демонстрация: кабинет партнёра</span><p>Вы показываете действие партнёра <strong>${r(a.partner)}</strong>, не редактируете условия от имени агента.</p><p class="small">Предложение для ${r(Ue())}. Укажите окончательный общий процент по каждой категории.</p>
    <form id="partner-offer-form" data-invite="${e}" class="stack" novalidate>${n.rows.map((l, o) => `<div class="offer-row"><label class="field">Категория<input data-offer-row="${o}" data-offer-field="name" value="${r(l.name)}" maxlength="100" placeholder="Например, плитка"></label><label class="field">Общий %<input type="number" data-offer-row="${o}" data-offer-field="limit" min="0" max="100" step="0.1" value="${r(l.limit)}"></label>${d("Убрать", `offer-remove:${o}`, "ghost", n.rows.length === 1 ? "disabled" : "")}</div>`).join("")}
    ${d("Добавить категорию", "offer-add", "ghost")}<label class="field">Пояснение агенту \xB7 необязательно<textarea id="offer-message" rows="2" maxlength="400">${r(n.message)}</textarea></label><p class="field-error" id="offer-error" role="alert"></p><p class="notice">Это персональное предложение. Оно не меняет общие условия для других агентов и начнёт действовать только после принятия агентом.</p><button type="submit" class="btn primary">Отправить демопредложение агенту</button></form>`,
  );
}
var de = { q: "", city: "", type: "", specialization: "", stage: "", mode: "" },
  W = null,
  Ve = (e) =>
    i.invitations.find((t) => t.targetId === e && !t.disabled && !t.deleted);
function Ct() {
  return showcaseResults({ all: P, partners: filterDirectory(P, de, Le), state: de, dictionary: Le, typeLabels: Object.fromEntries(Object.entries(ee).map(([key, value]) => [key, value.label])), isInvited: Ve });
}
function paintDirectoryResults() {
  const root = document.querySelector("#directory-results");
  if (!root) return;
  root.innerHTML = Ct();
  be({ icons: ve });
}
function $t() {
  hubFindShell({ state: de, dictionary: Le, cities: [...new Set(P.map((e) => e.city))], typeLabels: Object.fromEntries(Object.entries(ee).map(([key, value]) => [key, value.label])), certReturn: !!Z, results: Ct });
}
let standaloneHost = null;
const EMBED_ROLE_LABEL = {
  store: "Магазин",
  company: "Компания",
  agent: "Агент",
  specialist: "Специалист",
  employee: "Сотрудник",
};
function standaloneEmbedPermissions(pageN) {
  if (pageN === 143) {
    const editTerms = ue();
    const createCertificate = k()
      ? O("clients") && O("recommend")
      : O("clients");
    return {
      editTerms,
      pauseCoop: editTerms,
      createCertificate,
      viewOnly: k() && !editTerms,
    };
  }
  if ([147, 144, 145].includes(pageN)) {
    if (i.role === "agent" || i.role === "specialist") {
      return { viewOnly: true, readOnlyWallet: true, walletMode: "rewards" };
    }
    if (k()) {
      const write = O("ledger") || O("cash") || O("transfer");
      const canView = write || O("ledger") || O("bonus");
      return {
        viewOnly: !canView,
        readOnlyWallet: !write,
        walletMode: write ? "ledger" : O("bonus") ? "bonus" : "view",
      };
    }
    return { viewOnly: false, readOnlyWallet: false, walletMode: "receiving" };
  }
  if (pageN === 146) {
    if (i.role === "agent") {
      return { viewOnly: true, canConfirmSale: false, canScan: false, canViewCertificate: false };
    }
    if (k()) {
      const sale = O("sale");
      const scan = O("scan");
      return {
        viewOnly: !sale,
        canConfirmSale: sale,
        canScan: scan,
        canViewCertificate: scan || sale,
      };
    }
    return { viewOnly: false, canConfirmSale: true, canScan: true, canViewCertificate: true };
  }
  return { viewOnly: false };
}
function standaloneEmbedActor(pageN) {
  const role = i.role;
  const roleLabel = EMBED_ROLE_LABEL[role] || role;
  const base = { role, roleLabel, employerKey: Y };
  if (pageN === 147) {
    if (role === "agent") {
      return {
        ...base,
        receiptMode: "earned",
        accrualOperationLabel: "Заработанное вознаграждение",
        contextBadge: "АГЕНТ",
        subheading: "Заработанные вознаграждения",
        historyTitle: "История начислений",
        defaultView: "accruals",
        readOnlyDetail: true,
        tabs: {
          purchases: { visible: true, readOnly: true, label: "Связанные покупки" },
          accruals: { visible: true, primary: true, label: "Начисления" },
        },
        viewPurpose: {
          purchases: "Связанные покупки партнёров · только просмотр",
          accruals: "По рекомендациям · сохранённые суммы вознаграждения",
        },
        finePrint:
          "Демо: суммы как сохранено в кабинете, без пересчёта. Приём покупок и оформление продаж агенту недоступны.",
      };
    }
    if (role === "specialist") {
      return {
        ...base,
        receiptMode: "earned",
        accrualOperationLabel: "Заработанное вознаграждение",
        contextBadge: "СПЕЦИАЛИСТ",
        subheading: "Бонусы и начисления",
        historyTitle: "История операций",
        defaultView: "accruals",
        readOnlyDetail: true,
        tabs: {
          purchases: { visible: true, readOnly: true, label: "Связанные покупки" },
          accruals: { visible: true, primary: true, label: "Начисления" },
        },
        viewPurpose: {
          purchases: "Связанные покупки · просмотр без приёма",
          accruals: "Заработанные вознаграждения · сохранённые суммы",
        },
      };
    }
    if (["store", "company"].includes(role)) {
      return {
        ...base,
        accrualOperationLabel: "Вознаграждение профклиенту",
        contextBadge: role === "store" ? "МАГАЗИН" : "КОМПАНИЯ",
        subheading: "Покупки и начисления",
        historyTitle: "История операций",
        defaultView: "purchases",
        tabs: {
          purchases: { visible: true, primary: true, label: "Покупки" },
          accruals: { visible: true, label: "Начисления" },
        },
        viewPurpose: {
          purchases: "Принято у меня · суммы покупок после скидки",
          accruals: "Исходящие вознаграждения профклиентам",
        },
      };
    }
    const receiving = k() && (O("ledger") || O("cash") || O("transfer"));
    return {
      ...base,
      contextBadge: "СОТРУДНИК",
      subheading: receiving ? "Взаиморасчёты" : "Бонусы",
      defaultView: receiving ? "purchases" : "accruals",
      viewPurpose: {
        purchases: receiving
          ? "Принято в назначенных филиалах · просмотр"
          : "Покупки · недоступны без права взаиморасчётов",
        accruals: "Начисления в рамках выданных прав",
      },
    };
  }
  if (pageN === 144) {
    if (role === "agent" || role === "specialist") {
      return {
        ...base,
        directionLabel: "Связанная покупка · просмотр",
        readOnlyBanner: true,
      };
    }
    return { ...base, directionLabel: "Принято у меня" };
  }
  if (pageN === 145) {
    const earned = role === "agent" || role === "specialist";
    return {
      ...base,
      contextBadge: earned ? "ВОЗНАГРАЖДЕНИЕ" : "НАЧИСЛЕНИЕ",
      receiptMode: earned ? "earned" : "merchant",
      receiptHeroLabel: earned ? "Заработанное вознаграждение" : "Начисление профклиенту",
    };
  }
  if (pageN === 146) {
    const perms = standaloneEmbedPermissions(146);
    return {
      ...base,
      scanTitle: perms.canConfirmSale ? "Оформление по сертификату" : "Сканер · просмотр макета",
      saleReadOnlyNote: perms.canConfirmSale
        ? ""
        : perms.canScan
          ? "Можно просмотреть сертификат. Подтверждение продажи только с правом «Продажа и начисление»."
          : "Макет недоступен для оформления без прав сканирования и продажи.",
    };
  }
  if (pageN === 143) {
    return { ...base, cooperationMode: k() && !ue() ? "view" : "manage" };
  }
  return base;
}
function embedPayloadEnvelope(pageN, ctx, body = {}) {
  const record = ctx?.record || null;
  return {
    ...body,
    role: i.role,
    roleLabel: EMBED_ROLE_LABEL[i.role] || i.role,
    employerKey: Y,
    permissions: body.permissions || standaloneEmbedPermissions(pageN),
    embedActor: standaloneEmbedActor(pageN),
    selectedRecord: record
      ? {
          id: record.id,
          displayCode: record.displayCode,
          partner: record.partner,
          name: record.name,
        }
      : ctx?.recordId || null,
  };
}
function employeeCanViewPartners() {
  return (
    ["clients", "scan", "sale", "terms"].some((key) => i.permissions.has(key))
  );
}
function demoWalletPurchaseCtx(index) {
  const rows = [
    {
      amount: 162000,
      title: "Артем",
      display: "10 ноября, 15:48",
      id: "purchase-1",
      certCode: "RC-X9Z0WZ",
      rewardAmount: 5400,
      hasRewardSnapshot: true,
    },
    {
      amount: 103500,
      title: "Артем",
      display: "9 ноября, 16:17",
      id: "purchase-2",
      certCode: "RC-X9Z0WZ",
      rewardAmount: null,
      hasRewardSnapshot: false,
    },
  ];
  const row = rows[Number(index)];
  if (!row) return null;
  return {
    index: Number(index),
    amount: row.amount,
    partner: row.title,
    certCode: row.certCode,
    dateDisplay: row.display,
    id: row.id,
    embedSnapshot: true,
    hasCalcSnapshot: false,
    hasRewardSnapshot: row.hasRewardSnapshot,
    rewardAmount: row.rewardAmount,
  };
}
function resolveDeepLinkEmbedCtx(pageN, q) {
  if (pageN === 143) {
    const fromUrl = q.get("partner_id");
    let partner = fromUrl ? P.find((p) => p.id === fromUrl) : null;
    if (!partner) partner = P.find((p) => p.ready);
    if (partner) {
      return {
        partnerId: partner.id,
        collectionKey: "directory",
        deepLink: true,
      };
    }
    return {
      partnerSelectionRequired: true,
      naMessage: "Выберите партнёра в разделе «Партнёры» (строка списка), чтобы открыть карточку сотрудничества.",
      deepLink: true,
    };
  }
  if (pageN === 144) {
    const raw = q.get("purchase");
    if (raw != null && raw !== "") {
      const purchaseCtx = demoWalletPurchaseCtx(raw);
      if (purchaseCtx) return { purchaseCtx, deepLink: true };
    }
    return {
      purchaseSelectionRequired: true,
      naMessage:
        "Покупку (144) откройте из «Истории» (147): выберите операцию в списке, а не произвольную запись.",
      deepLink: true,
    };
  }
  if (pageN === 147) {
    return { walletState: null, deepLink: true };
  }
  if (pageN === 140) {
    return {
      designExample: true,
      publicModel: recommendationDesignSampleModel(),
      guestHash: recommendationDesignSampleHash(),
      deepLink: true,
    };
  }
  if (R2_REPAIR_OBJECT_PAGES.has(pageN)) {
    const objectId = q.get("repair_object") || q.get("r2_object") || "";
    return buildRepairEmbedCtx(pageN, objectId, { deepLink: true });
  }
  return { deepLink: true };
}
function ensureCabinetScreenForStandalone() {
  if (i.screen === "cabinet") return;
  const cabinetBtn = document.querySelector('[data-testid="view-cabinet"]');
  if (!cabinetBtn) return;
  i.screen = "cabinet";
  enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
  syncPreviewProfileWizards(i.role);
  cabinetBtn.setAttribute("aria-pressed", "true");
  const regBtn = document.querySelector('[data-testid="view-registration"]');
  regBtn?.setAttribute("aria-pressed", "false");
}
function protoCabinetTocStandalone(pageN) {
  window.__protoCloseBookToc?.();
  if (R2_REPAIR_OBJECT_PAGES.has(pageN) && prototypeRelease() !== 2) {
    U("Страницы 141 и 142 доступны в релизе R2 из раздела «Клиенты».", "info");
    return;
  }
  if (!standaloneCanOpen(pageN)) {
    U("Раздел недоступен для этой роли в демо.", "info");
    return;
  }
  ensureCabinetScreenForStandalone();
  const q = new URLSearchParams(location.search);
  if (pageN === 148) {
    i.page = "partners";
    if (se.open) _();
    R();
    openPrototypeInvitations();
    return;
  }
  if (pageN === 143) {
    i.page = "partners";
    if (se.open) _();
    R();
    const fromUrl = q.get("partner_id");
    let partner = fromUrl ? P.find((p) => p.id === fromUrl) : null;
    if (!partner) partner = P.find((p) => p.ready);
    if (!partner) {
      U("Нет готового партнёра в демо. Откройте «Партнёры» и нажмите имя в таблице.", "info");
      return;
    }
    queueMicrotask(() => {
      openPartnerCooperationEmbed(partner, "directory");
      standaloneHost?.afterCabinetRender?.();
    });
    return;
  }
  if (pageN === 147) {
    const walletNav = ["agent", "specialist"].includes(i.role) ? "bonus" : "settlements";
    i.page = "wallet";
    showWalletSection(i.role, walletNav);
    R();
    queueMicrotask(() => {
      ensureStandaloneHost().openStandalone(147, {
        embedCtx: resolveDeepLinkEmbedCtx(147, q),
        returnCtx: { page: i.page, role: i.role },
      });
      standaloneHost?.afterCabinetRender?.();
    });
    return;
  }
  if (pageN === 144) {
    U(
      "Деталь покупки открывается из «Истории»: сначала список (147), затем выбранная операция.",
      "info",
    );
    protoCabinetTocStandalone(147);
    return;
  }
  const embedCtx = resolveDeepLinkEmbedCtx(pageN, q);
  if (embedCtx?.purchaseSelectionRequired || embedCtx?.partnerSelectionRequired) {
    U(embedCtx.naMessage, "info");
    return;
  }
  if ([145, 146].includes(pageN)) {
    if (pageN === 146) i.page = "clients";
    else i.page = "wallet";
    R();
  }
  queueMicrotask(() => {
    ensureStandaloneHost().openStandalone(pageN, {
      embedCtx,
      returnCtx: { page: i.page, role: i.role },
    });
    standaloneHost?.afterCabinetRender?.();
  });
}
window.__protoCabinetTocStandalone = protoCabinetTocStandalone;
function standaloneCanOpen(pageN) {
  if (pageN === 148) return ue();
  if (R2_REPAIR_OBJECT_PAGES.has(pageN) && prototypeRelease() !== 2) return false;
  if (pageN === 141) {
    if (prototypeRelease() !== 2) return false;
    if (i.role === "agent") return false;
    if (k()) return O("clients");
    return O("clients") || O("recommend");
  }
  if (pageN === 142) {
    if (prototypeRelease() !== 2) return false;
    if (k()) return O("clients");
    if (i.role === "agent") return true;
    return O("clients");
  }
  if (pageN === 146 && i.role === "agent") return false;
  if (k()) {
    if (pageN === 143) return ue() || employeeCanViewPartners();
    if (pageN === 146) return O("scan") || O("sale");
    if ([147, 144, 145].includes(pageN)) return O("ledger") || O("bonus") || O("cash");
    if ([139, 140].includes(pageN)) return O("clients") || O("recommend");
    return false;
  }
  if (pageN === 143) return ue() || i.role !== "employee";
  if (pageN === 146) return i.role !== "agent" && (O("scan") || O("sale") || ["store", "company", "specialist"].includes(i.role));
  if ([147, 144, 145].includes(pageN)) return ["store", "company", "specialist", "agent"].includes(i.role);
  if ([139, 140].includes(pageN)) return O("clients") || O("recommend");
  return true;
}
function buildCooperationEmbedSections(partner, ctx = {}) {
  if (!partner) return "";
  const collectionKey = ctx.collectionKey || "directory";
  const readOnly = k() && !O("terms");
  const chunks = [coop.counterpartyProfileHtml(partner)];
  if (partner.partnershipNote) {
    chunks.push(
      `<section class="stack" data-testid="partner-detail-note"><p class="section-title">Комментарий</p><p class="meta-block">${r(partner.partnershipNote)}</p></section>`,
    );
  }
  chunks.push(qt(partner));
  if (!k() || O("ledger")) {
    chunks.push(
      settlementPartnerSummary(
        { role: i.role, employerRole: () => employeeEmployerRole() || (k() && J() ? Y : null) },
        partner.id,
      ),
    );
  }
  chunks.push(
    `<div class="embed-supplemental-actions" data-testid="embed-supplemental-actions">${recordActionToolbar("partners", partner, collectionKey, readOnly, false, false)}${!k() || O("ledger") ? d("Взаиморасчёты с партнёром", `partner-ledger:${partner.id}`, "primary") : ""}</div>`,
  );
  chunks.push(
    '<p class="small" data-testid="counterparty-archive-pause-note">Архив в списке скрывает запись, но не меняет условия и не заменяет паузу сотрудничества. Пауза останавливает новые рекомендации; архив — только ваш список.</p>',
  );
  return chunks.join("");
}
function handleEmbedSupplementalAction(data, embedCtx) {
  const partnerId = data?.partnerId || embedCtx?.partnerId;
  const partner = reviewPartnerById(partnerId);
  if (!partner) return false;
  const collectionKey = embedCtx?.collectionKey || data.collKey || "directory";
  if (data.kind === "action" && data.action) {
    const [a, s] = data.action.split(":");
    if (a === "coop-copy-id") {
      const code = `RC-${String(partner.id).replace(/[^a-z0-9]/gi, "").slice(0, 8).toUpperCase() || "DEMO"}`;
      void navigator.clipboard?.writeText(code).then(
        () => U("ID скопирован · демо", "success"),
        () => U("Скопируйте ID вручную из карточки", "info"),
      );
      return true;
    }
    if (
      ["coop-change-terms", "coop-view-terms", "coop-pause", "coop-resume"].includes(a)
    ) {
      if (!ue() || (k() && !O("terms"))) return false;
      const state = coop.ensure(partner.id);
      if (a === "coop-change-terms") {
        if (state.cooperation === "paused") {
          U("Сначала возобновите сотрудничество", "info");
          return true;
        }
        coop.openTermChange(partner);
        return true;
      }
      if (a === "coop-view-terms") {
        coop.openTermChange(partner, { viewOnly: true });
        return true;
      }
      if (a === "coop-pause") {
        coop.openPauseConfirm(partner);
        return true;
      }
      if (a === "coop-resume") {
        coop.openResumeConfirm(partner);
        return true;
      }
    }
    if (a === "partner-ledger") {
      if (k() && !O("ledger")) return false;
      openSettlementPartner(
        { role: i.role, employerRole: () => employeeEmployerRole() || (k() && J() ? Y : null) },
        partner.id,
        partner.name,
      );
      openWalletMasterLedger(i.role);
      if (se.open) _();
      standaloneHost.closeHost({ reset: true });
      i.page = "wallet";
      T();
      document.querySelector("[data-testid=settlement-demo] h2")?.scrollIntoView({ block: "start", behavior: "auto" });
      return true;
    }
    return false;
  }
  if (data.kind === "record") {
    const action =
      data.collAction === "archive" && partner.archived ? "restore" : data.collAction;
    const readOnly = k() && !O("terms");
    if (readOnly && ["share", "rename", "archive", "restore", "delete"].includes(action)) {
      U("Доступен только просмотр. Управление выполняет уполномоченный сотрудник.", "info");
      return false;
    }
  if (["archive", "restore", "delete"].includes(action)) {
      const reason = nt("partners", partner, action);
      if (reason) {
        E("Действие недоступно", `<p class="notice">${r(reason)}</p>`);
        return false;
      }
      ae(collectionKey, action, [partner.id]);
      Ma();
      T();
      standaloneHost?.refreshContext();
      return true;
    }
    openRecordUtility("partners", partner, action, collectionKey);
    return true;
  }
  return false;
}
function resolveCertificateRecord(suffix) {
  if (suffix == null || suffix === "") return null;
  return (
    B(suffix) ||
    i.records[Number(suffix)] ||
    i.records.find((rec) => rec.id === suffix || rec.displayCode === suffix) ||
    null
  );
}

function resolveStandaloneEmbedPayload(pageN, ctx, openQuery = "") {
  if (pageN === 143 && ctx?.partnerId) {
    const partner = P.find((p) => p.id === ctx.partnerId);
    if (!partner) return null;
    const catalog = G.find((l) => l.id === partner.id);
    let categories = (catalog?.categories || []).map((c) => ({
      name: c.name,
      limit: c.limit,
    }));
    if (typeof coop !== "undefined" && coop?.ensure) {
      const state = coop.ensure(partner.id);
      const agreed = partner.ready ? state.agreed : null;
      if (agreed?.length) {
        categories = agreed.map((c) => ({ name: c.name, limit: c.limit }));
      }
    }
    const paused =
      typeof coop !== "undefined" && coop?.isPaused ? coop.isPaused(partner.id) : false;
    const permissions = standaloneEmbedPermissions(143);
    if (permissions.createCertificate && coop?.isPaused?.(partner.id)) {
      permissions.createCertificate = false;
    }
    const topicLabels =
      partner.topics?.length > 0
        ? partner.topics
        : (catalog?.categories || []).map((c) => c.name);
    return embedPayloadEnvelope(pageN, ctx, {
      partner: {
        name: partner.name,
        city: partner.city,
        typeLabel: ee[partner.type]?.label || "Партнёр",
        avatarInitial: (partner.name || "P").trim().slice(0, 1).toUpperCase(),
        topics: topicLabels,
      },
      categories,
      paused,
      partnerId: partner.id,
      permissions,
      sectionsHtml: buildCooperationEmbedSections(partner, ctx),
      collectionKey: ctx?.collectionKey || "directory",
    });
  }
  if (pageN === 139 && ctx?.record) {
    const publicModel = ctx.publicModel || certificatePublicModel(ctx.record);
    const query = new URLSearchParams(String(openQuery || "").replace(/^\?/, ""));
    const partnerParam = query.get("partner");
    let initialPartnerIndex = null;
    if (partnerParam !== null && /^\d+$/.test(partnerParam)) {
      initialPartnerIndex = Number(partnerParam);
    }
    return embedPayloadEnvelope(pageN, ctx, {
      publicModel,
      publicHtml: renderCertificateGuestMain(publicModel),
      displayCode: publicModel.code,
      recordId: ctx.record.id,
      initialPartnerIndex,
      ...(ctx.guestEmbedExtras || {}),
    });
  }
  if (pageN === 140 && (ctx?.guestHash || ctx?.designExample)) {
    const publicModel =
      ctx.publicModel ||
      (ctx.designExample ? recommendationDesignSampleModel() : null);
    if (!publicModel) {
      return embedPayloadEnvelope(pageN, ctx, {
        unavailable: true,
        unavailableMessage:
          "В этом просмотре нет данных рекомендации. Откройте гостевой макет из карточки сертификата или из оглавления прототипа.",
      });
    }
    const note = ctx.designExample
      ? '<p class="cert-guest-note cert-guest-design-sample">Дизайн-макет публичной рекомендации · явный пример для оглавления. Не привязан к выбранному сертификату в кабинете.</p>'
      : '<p class="cert-guest-note">Демонстрация · без регистрации в RemCard</p>';
    return embedPayloadEnvelope(pageN, ctx, {
      publicModel,
      publicHtml: `${note}${renderRecommendationGuestMain(publicModel)}`,
      displayCode: publicModel.code,
      designExample: !!ctx.designExample,
      guestHash: ctx.guestHash || "",
      guestReady: true,
      guestMarker: ctx.designExample ? "design-sample" : "record-handoff",
      ...(ctx.guestEmbedExtras || {}),
    });
  }
  if (pageN === 141 && ctx?.guestHash) {
    const fixture = ctx.repairObjectId ? repairObjectById(ctx.repairObjectId) : null;
    const model = fixture ? assignmentHandoffModel(fixture) : null;
  return embedPayloadEnvelope(pageN, ctx, {
      guestReady: true,
      r2Repair: !!ctx.r2Repair,
      guestHash: ctx.guestHash,
      repairObjectId: ctx.repairObjectId || "",
      guestMarker: ctx.repairObjectId || "",
      assignmentHtml: model
        ? `<p class="notice">Демонстрация поручения. Без входа в RemCard. Изменения на этой странице не передаются отправителю и исчезнут после обновления.</p><section class="panel">${renderAssignmentGuestSection(model)}<p class="input-hint">В ссылке только выбранное поручение, не весь объект. Это снимок: изменения условий и отметки в кабинете в нём не обновляются. Файлы передаются отдельно.</p></section>`
        : "",
      objectName: model?.object || fixture?.name || "",
      objectAddress: model?.address || fixture?.address || "",
    });
  }
  if (pageN === 142 && ctx?.guestHash) {
    const fixture = ctx.repairObjectId && !ctx.designExample ? repairObjectById(ctx.repairObjectId) : null;
    const model = ctx.designExample
      ? observerDesignSampleModel()
      : fixture
        ? observerPublicModel(fixture)
        : null;
    return embedPayloadEnvelope(pageN, ctx, {
      guestReady: true,
      designExample: !!ctx.designExample,
      naReason: ctx.naReason || "",
      readOnlyObserver: !!ctx.readOnlyObserver,
      guestHash: ctx.guestHash,
      repairObjectId: ctx.repairObjectId || "",
      guestMarker: ctx.designExample ? "design-sample" : ctx.repairObjectId || "",
      observerHtml: model ? renderObserverGuestMain(model) : "",
      objectName: model?.name || "",
      objectAddress: model?.address || "",
    });
  }
  if (pageN === 147) {
    return embedPayloadEnvelope(pageN, ctx, {
      walletState: ctx?.walletState || null,
    });
  }
  if ([144, 145, 146].includes(pageN)) {
    return embedPayloadEnvelope(pageN, ctx, {
      purchaseCtx: ctx?.purchaseCtx || null,
      receiptCtx: ctx?.receiptCtx || null,
      walletState: ctx?.walletState || null,
      designExample: !!ctx?.designExample,
    });
  }
  return embedPayloadEnvelope(pageN, ctx, ctx || {});
}
function ensureStandaloneHost() {
  if (!standaloneHost) {
    standaloneHost = createCabinetStandaloneHost({
      getScreen: () => i.screen,
      getRole: () => i.role,
      getEmployer: () => Y,
      canOpen: (pageN) => standaloneCanOpen(pageN),
      getEmbedGuardKey: () =>
        `${i.role}|${prototypeRelease()}|${[...i.permissions].sort().join(",")}|${Y}`,
      notify: (m, tone) => U(m, tone || "info"),
      shouldResetOnRerender: () => i.screen !== "cabinet",
      resolveEmbedPayload: resolveStandaloneEmbedPayload,
      enrichEmbedPayload: enrichStandaloneEmbedPayload,
      buildCertificateGuestEmbedExtras,
      buildRecommendationGuestEmbedExtras,
      onCoopAction: (action, partnerId) => {
        const partner = P.find((p) => p.id === partnerId);
        if (!partner) return false;
        const perms = standaloneEmbedPermissions(143);
        if (action === "edit-terms") {
          if (!perms.editTerms || !ue()) return false;
          coop.openTermChange?.(partner);
        } else if (action === "toggle-pause") {
          if (!perms.pauseCoop || !ue()) return false;
          if (coop.isPaused(partnerId)) coop.openResumeConfirm?.(partner);
          else coop.openPauseConfirm?.(partner);
        } else if (action === "certificate") {
          if (!perms.createCertificate || coop.isPaused(partnerId)) return false;
          standaloneHost.closeHost({ reset: true });
          if (O("clients") && O("recommend")) {
            ct();
            document.querySelector('[data-action="action:recommend"]')?.click();
          }
        } else return false;
        standaloneHost.refreshContext();
        return true;
      },
      onSupplementalAction: (data, embedCtx) =>
        handleEmbedSupplementalAction(data, { ...embedCtx, partnerId: data.partnerId || embedCtx?.partnerId }),
      onReturn: (ctx) => {
        if (!ctx) return;
        if (ctx.restoreCertificateId) {
          if (ctx.page) i.page = ctx.page;
          T();
          queueMicrotask(() => Ne(ctx.restoreCertificateId));
          return;
        }
        if (ctx.restoreRepair) {
          i.page = ctx.page === "scanner" ? "clients" : ctx.page || "clients";
          T();
          queueMicrotask(() => {
            restoreClientAppealsRepairState(clientAppealsConfig(), ctx.restoreRepair);
            standaloneHost?.afterCabinetRender?.();
          });
          return;
        }
        if (ctx.kind === "embed-chain" && ctx.pageN) {
          if (ctx.page) i.page = ctx.page;
          T();
          queueMicrotask(() => {
            ensureStandaloneHost().openStandalone(ctx.pageN, {
              extraQuery: ctx.query || "",
              embedCtx: ctx.ctx || {},
            });
            standaloneHost?.afterCabinetRender?.();
          });
          return;
        }
        if (ctx.page) i.page = ctx.page;
        T();
      },
    });
  }
  return standaloneHost;
}
function openPartnerCooperationEmbed(partner, collectionKey) {
  if (!partner || (!partner.ready && !directoryDirectionState(partner)?.connected) || !standaloneCanOpen(143)) return false;
  if(!partner.ready) partner={...partner,ready:true};
  if (se.open) _();
  const permissions=standaloneEmbedPermissions(143);
  const direction=directoryDirectionState(partner);
  const categories=coop.ensure(partner.id).agreed?.length ? coop.ensure(partner.id).agreed : partner.categories || partner.generalTerms || [];
  const canIssue=permissions.createCertificate && !coop.isPaused(partner.id) && (!direction || direction.outgoing);
  E(partner.name,currentSiteCooperationHtml({
    partner,dictionary:Le,typeLabel:ee[partner.type]?.label || "Партнёр",compact:i.role!=="agent",
    status:coop.statusLabel(partner.id),categories,escape:r,
    directions:directoryCooperationHtml(partner),
    receivingPolicy:(!direction || direction.incoming) ? certificatePolicyPartnerEntry(partner) : "",
    installTerms:k() ? "" : installTermsHtml(careConfig().key, partner),
    actions:`${coop.cardBlockHtml(partner)}${canIssue ? d("Создать сертификат",`site-coop-certificate:${partner.id}`,"primary") : ""}<p class="small">Архив в списке не меняет условия сотрудничества. Пауза сотрудничества управляется отдельно.</p>${d("Назад к поиску","site-coop-back","ghost")}`,
  }));
  se.classList.add("site-cooperation-dialog");
  const close=se.querySelector('[data-action="close-dialog"]');
  close.className="btn";close.textContent="Закрыть";
  return true;
}
function openPartnerProfile(id) {
  let a = P.find((x) => x.id === id);
  if (!a) return;
  const connected = directoryDirectionState(a)?.connected ?? a.ready;
  const actions = connected ? d("Условия сотрудничества", `directory-detail:${id}`, "secondary") : Ve(id) ? '<p class="prospect-hint">Приглашение ожидает ответа</p>' : d("Рекомендовать", `directory-invite:${id}`, "primary");
  const status = connected ? '<p class="pp-status">Вы уже сотрудничаете</p>' : "";
  E("Профиль партнёра", partnerProfileHtml({ partner: a, dictionary: Le, typeLabel: ee[a.type].label, policy: certificatePolicySnapshot(a).policy, actions, status, escape: r }));
  se.classList.add("site-cooperation-dialog", "prospect-dialog", "pp-wide");
}
function Ht(e, t = !1) {
  let a = P.find((s) => s.id === e);
  if (!a) return;
  if(directoryDirectionState(a)?.connected) {
    openPartnerCooperationEmbed({...a,ready:true},"directory");
    return;
  }
  if (a.ready) {
    openPartnerCooperationEmbed(a, "directory");
    return;
  }
  const ownPolicy=receivingPolicySnapshot(e);
  const actions=`${t ? (Ve(e) ? '<p class="prospect-hint">Приглашение ожидает ответа</p>' : d("Предложить сотрудничество",`directory-invite:${e}`,"primary")) : Ve(e) ? '<p class="prospect-hint">Приглашение ожидает ответа</p>' : `<form id="directory-invite-form" data-target="${e}" class="stack" novalidate>${ownPolicy ? `<h3>Ваши условия за рекомендации</h3><p class="prospect-hint">Клиенты партнёра → к вам. Общие условия не изменятся.</p>${invitationRates(ownPolicy.rates,"directory-invite")}` : `<label class="field">Предмет сотрудничества / интересующие товары или услуги<input name="subject" required maxlength="160" value="Хочу рекомендовать ваши товары и услуги своим клиентам"></label>`}${invitationComment()}<p class="prospect-hint">Сотрудничество начнётся после согласия партнёра.</p><p id="directory-invite-error" class="dp-error" role="alert"></p><div class="row"><button class="btn primary" type="submit">Отправить запрос</button>${d("Отмена","partner-hub","ghost")}</div></form>`}${d("Назад к поиску","partner-hub","ghost")}`;
  E(a.name,directoryProspectHtml({partner:a,dictionary:Le,typeLabel:ee[a.type].label,policy:certificatePolicySnapshot(a).policy,actions,escape:r}));
  se.classList.add("site-cooperation-dialog","prospect-dialog");
}
function De(e, t = "invite") {
  let a = B(e);
  if (!a || a.disabled || a.deleted) return;
  ((W ||= { id: e, type: "store", registered: !1 }),
    W.id !== e && (W = { id: e, type: "store", registered: !1 }));
  let s = W,
    n = recipientInvitationSummary({ invitation: a, sender: a.inviterName || Ue() });
  if (t === "registration") {
    let l = ["store", "company"].includes(s.type);
    E(
      "Обычная регистрация RemCard",
      `${n}<p class="notice">В рабочей версии здесь используется общий вход и регистрация. После них откроется то же приглашение.</p><form id="recipient-register-form" data-invite="${e}" class="stack">
      <label class="field">Как вы работаете<select id="recipient-type">${["store", "company", "specialist", "agent"].map((o) => `<option value="${o}" ${s.type === o ? "selected" : ""}>${ee[o].label}</option>`).join("")}</select></label>
      <label class="field">Ваше имя<input name="name" required maxlength="100" value="${r(s.name || "")}" placeholder="Демонстрационное имя"></label>
      ${l ? `<label class="field">Название ${s.type === "store" ? "магазина" : "компании"}<input name="organization" required maxlength="100" value="${r(s.organization || a.partner)}"></label>` : ""}
      <label class="field">Город<input name="city" required maxlength="100" value="${r(s.city || "")}"></label>
      <label class="check"><input name="consent" type="checkbox" required ${s.consent ? "checked" : ""}><span>Демонстрация обязательных согласий. Юридически значимое согласие не собирается.</span></label>
      <button class="btn primary" type="submit">Завершить деморегистрацию</button></form>`,
    );
    return;
  }
  E(
    "Приглашение к сотрудничеству",
    `${n}${s.registered ? `<p class="notice">Деморегистрация завершена. Вы вернулись к приглашению от ${r(Ue())} для ${r(a.partner)}.</p>${d("Готов обсудить условия", `recipient-interest:${e}`, "primary")}` : `<p class="muted">Зарегистрируйтесь как обычный партнёр RemCard или войдите в свой аккаунт. Приглашение сохранится.</p>${d("Войти или зарегистрироваться", `recipient-register:${e}`, "primary")}${d("У меня уже есть аккаунт \xB7 демо", `recipient-existing:${e}`, "ghost")}`}
    <small>Демонстрационный просмотр. Реальные уведомления не отправляются.</small>${d("Вернуться к карточке отправителя", `link-open:${e}`, "ghost")}`,
  );
}
var C = null,
  Z = !1;
function ut() {
  ((C ||= {
    step: 1,
    query: "",
    partners: [],
    categories: {},
    name: "",
    usageMode: "once_per_partner",
  }),
    ze());
}
var We = (e) =>
  e.terms?.some(t=>t.policy)
    ? [...new Map(e.terms.filter(t=>t.policy).map(t=>[t.partnerId,`${t.partnerName}: ${t.policy.operations} ${t.policy.operations===1?"покупка":"покупки"}`])).values()].join(" · ")
    : e.usageMode === "multiple_per_partner"
    ? "Многоразовый у каждого партнёра"
    : "Одна покупка у каждого партнёра";
function Gt() {
  let e = C.query.trim().toLocaleLowerCase("ru"),
    t = G.filter((a) =>
      `${a.name} ${a.city} ${a.categories.map((s) => s.name).join(" ")}`
        .toLocaleLowerCase("ru")
        .includes(e),
    );
  return t.length
    ? t
        .map((a) => {
          const paused = coop.isPaused(a.id);
          return `<label class="partner-choice ${paused ? "is-paused" : ""}"><input type="checkbox" data-cert-partner="${a.id}" ${paused ? "disabled" : ""} ${!paused && C.partners.includes(a.id) ? "checked" : ""}><span><strong>${r(a.name)}</strong><small>${r(a.city)} · ${a.categories.map((s) => r(s.name)).join(", ")}</small><span class="pill ${paused ? "" : "good"}">${paused ? "Приостановлено · нельзя выбрать для нового сертификата" : "Условия согласованы · демо"}</span>${certificateRecipientPolicy(a)}</span></label>`;
        })
        .join("")
    : '<div class="notice"><strong>Такого партнёра пока нет</strong><p>Пригласите знакомую компанию. После принятия приглашения и согласования условий она станет доступна для сертификата.</p></div>';
}
/** Decimal places from the written form of a percent (avoids float tails). */
function certPercentScale(value) {
  const str = String(value ?? "").trim();
  if (!str) return 0;
  if (/[eE]/.test(str)) {
    const n = Number(str);
    if (!Number.isFinite(n)) return 0;
    const normalized = String(n);
    if (/[eE]/.test(normalized)) return 12;
    const idx = normalized.indexOf(".");
    return idx < 0 ? 0 : normalized.length - idx - 1;
  }
  const idx = str.indexOf(".");
  return idx < 0 ? 0 : str.length - idx - 1;
}
/** Shared bonus = agreed limit − client discount; keeps accepted percent precision (no hard *100 round). */
function certBonusValue(limit, discount) {
  const l = Number(limit);
  const d = Number(discount);
  if (!Number.isFinite(l) || !Number.isFinite(d)) return NaN;
  const scale = 10 ** Math.max(certPercentScale(limit), certPercentScale(discount));
  return (Math.round(l * scale) - Math.round(d * scale)) / scale;
}
function certBonusDisplay(limit, discount) {
  const bonus = certBonusValue(limit, discount);
  if (!Number.isFinite(bonus)) return "—";
  return `${bonus}%`;
}
function certAgreedCategories(partnerId) {
  return coop.categoriesFor(partnerId);
}
function certCategoryById(categoryId) {
  if (!C?.partners?.length) return null;
  for (const partnerId of C.partners) {
    const cat = certAgreedCategories(partnerId).find((c) => c.id === categoryId);
    if (cat) return { ...cat, partnerId };
  }
  return null;
}
function Kt() {
  return G.filter((e) => C.partners.includes(e.id)).flatMap((e) =>
    certAgreedCategories(e.id)
      .filter((t) => C.categories[t.id]?.selected)
      .map((t) => ({
        partnerId: e.id,
        partnerName: e.name,
        categoryId: t.id,
        categoryName: t.name,
        limit: t.limit,
        discount: Number(C.categories[t.id].discount),
        raw: C.categories[t.id].discount,
        ...certificatePolicySnapshot(e),
      })),
  );
}
function Yt() {
  let e = Kt();
  return e.length
    ? e.some(
        (t) =>
          t.raw === "" ||
          !Number.isFinite(t.discount) ||
          t.discount < 0 ||
          t.discount > t.limit ||
          Math.abs(t.discount * 10 - Math.round(t.discount * 10)) > 1e-8,
      )
      ? "Укажите скидку от 0 до согласованного процента, с точностью до 0,1%."
      : ""
    : "Выберите хотя бы одну категорию.";
}
function Jt(e) {
  return e.terms?.length
    ? `<details class="fold-list certificate-terms"><summary>Скидки по категориям <span class="badge-count">${e.terms.length}</span></summary>${e.terms.map((t) => `<div class="term-summary"><strong>${r(t.categoryName)}</strong><small>${r(t.partnerName)}</small><span>Клиенту <b>${t.discount}%</b> \xB7 ваш бонус <b>${t.bonus}%</b></span></div>`).join("")}<small>Демонстрационные согласованные условия. Акционные модели исключены.</small></details>`
    : "";
}
function ze() {
  let e = C;
  e &&
    (e.step === 1
      ? E(
          "Создать сертификат",
          `<div class="steps"><span class="current"><b>1</b>Партнёры</span><span><b>2</b>Скидки</span></div>
      <p class="muted">Выберите одного или нескольких партнёров с уже согласованными условиями.</p>
      <label class="field">Найти партнёра<input id="cert-partner-search" type="search" value="${r(e.query)}" placeholder="Название, город, товар или услуга"></label>
      <div id="cert-partner-results" class="stack">${Gt()}</div>
      <div class="invite-inline"><div><strong>Нужен новый партнёр?</strong><small>Найдите его в RemCard или отправьте ссылку знакомому.</small></div>${d("Найти или пригласить", "cert-invite")}</div>
      ${
        i.invitations.some(
          (t) => t.kind === "partner" && !t.deleted && !t.disabled,
        )
          ? `<details class="fold-list"><summary>Ожидают согласования</summary>${i.invitations
              .filter((t) => t.kind === "partner" && !t.deleted && !t.disabled)
              .map(
                (t) =>
                  `<p class="small">${r(t.partner)} \xB7 ещё нельзя добавить в сертификат</p>`,
              )
              .join("")}</details>`
          : ""
      }
      <div class="form-footer"><small id="cert-selected-count">Выбрано: ${e.partners.length}</small>${d("Далее: скидки", "cert-next", "primary", e.partners.length ? "" : "disabled")}</div>
      <small>Все партнёры и проценты здесь демонстрационные.</small>`,
        )
      : E(
          "Скидки по категориям",
          `<div class="steps"><span><b>1</b>Партнёры</span><span class="current"><b>2</b>Скидки</span></div><p class="muted">Вы задаёте скидку клиенту. Остаток согласованного процента становится вашим бонусом после покупки.</p>
      <form id="certificate-builder-form" class="stack" novalidate>
      ${G.filter((t) => e.partners.includes(t.id))
        .map(
          (t) =>
            `<section class="category-group"><h3>${t.name}</h3>${certificateRecipientPolicy(t)}${certAgreedCategories(t.id)
              .map((a) => {
                let s = e.categories[a.id] || {
                  selected: !1,
                  discount: Math.min(5, a.limit),
                };
                return `<div class="category-allocation"><label class="check"><input type="checkbox" data-cert-category="${a.id}" ${s.selected ? "checked" : ""}><strong>${a.name}</strong></label><div class="allocation-fields"><div class="allocation-limit"><small>Согласовано</small><strong>${a.limit}%</strong></div><label class="field">Скидка клиенту, %<input type="number" inputmode="decimal" min="0" max="${a.limit}" step="0.1" data-cert-discount="${a.id}" value="${r(s.discount)}" ${s.selected ? "" : "disabled"}></label><div class="allocation-bonus"><small>Ваш бонус</small><strong data-cert-bonus="${a.id}">${s.selected ? certBonusDisplay(a.limit, s.discount) : "—"}</strong></div></div><div class="row"><small>Можно отдать клиенту весь процент.</small>${d("Всё клиенту", `cert-all:${a.id}`, "ghost", s.selected ? "" : "disabled")}</div></div>`;
              })
              .join("")}</section>`,
        )
        .join("")}
      <p class="cp-usage" data-testid="certificate-usage">Срок и число покупок задаёт принимающий партнёр. Возврат не восстанавливает покупку.</p>
      ${
        Te().includes("clients")
          ? `<details class="optional" ${e.clientId ? "open" : ""}><summary>Клиент \xB7 необязательно</summary><label class="field"><span class="sr-only">Привязать к клиенту</span><select id="certificate-client"><option value="">Без привязки \xB7 для нескольких клиентов или подписчиков</option>${ne
              .filter((t) => !t.deleted)
              .map(
                (t) =>
                  `<option value="${t.id}" ${e.clientId === t.id ? "selected" : ""}>${r(t.name)}${t.archived ? " \xB7 в архиве" : ""}</option>`,
              )
              .join(
                "",
              )}</select></label><small>Можно не выбирать клиента. При использовании общая ссылка связывается с покупками разных получателей. Выбор клиента сохраняет связь в вашей карточке, но не передаёт его контакты.</small></details>`
          : ""
      }
      <details class="optional"><summary>Название для себя \xB7 необязательно</summary><label class="field"><span class="sr-only">Название сертификата</span><input id="cert-name" name="name" value="${r(e.name)}" placeholder="Например, ремонт для Анны" maxlength="100"></label></details>
      <div class="notice">Акционные модели не участвуют. Чтобы увеличить общий процент, сначала согласуйте новые условия с партнёром.</div>
      <p id="cert-error" class="field-error" role="alert"></p>
      <div class="form-footer">${d("Назад", "cert-back")}<button class="btn primary" type="submit" data-testid="create-certificate">Создать демосертификат</button></div></form>`,
        ));
}
function $a() {
  return `<section class="stack"><div class="row">${ue() ? d("Пригласить партнёра", "new-link:partner", "primary") : ""}${qe() ? d("Пригласить сотрудника", "new-link:employee") : ""}</div><p class="muted">Откройте запись, чтобы посмотреть детали и управлять ссылкой.</p>${je(
    i.invitations.filter((e) => (e.kind === "partner" ? ue() : qe())),
    "Пока нет приглашений. Создайте первое, когда будете готовы.",
    "invitations",
    "invitations",
  )}</section>`;
}
function Ne(e) {
  let t = B(e);
  if (!t) return;
  let a =
    t.kind === "certificate"
      ? ne.filter((s) => s.purchases.some((n) => n.certificateId === t.id))
      : [];
  E(
    wt(t),
    `${t.kind === "certificate" ? certificateCard(t) : ""}<span class="pill">${kt(t)}</span><h3>${r(t.name)}</h3>${t.kind === "partner" ? '<details class="fold-list"><summary>Детали приглашения</summary>' : ""}<dl class="link-facts"><div><dt>${t.kind === "employee" ? "Сотрудник" : "Партнёр"}</dt><dd>${r(t.partner)}</dd></div><div><dt>${t.kind === "employee" ? "Должность" : t.invitationMessage ? "Пригласительное сообщение" : "Направление"}</dt><dd>${r(t.invitationMessage || t.category || "Не указано")}</dd></div>${t.invitationMessage ? `<div><dt>Предлагаемые условия</dt><dd>${r(t.proposedTerms || "Пока не указаны")}</dd></div>` : ""}<div><dt>Создано</dt><dd>${r(t.createdAt)}</dd></div>${t.kind === "employee" ? "<div><dt>Область и права</dt><dd>Текущий рабочий филиал \xB7 просмотр клиентов. Выплаты и управление командой выключены.</dd></div>" : ""}</dl>${t.kind === "partner" ? "</details>" : ""}
    ${t.kind === "partner" ? invitationSnapshot(t.ownReceivingTerms,t.invitationComment) : ""}
    ${t.kind === "certificate" ? `<p class="notice">${We(t)}. Покупка у одного партнёра не закрывает доступ у остальных. Просмотр и сканирование не расходуют использование.</p>` : ""}
    ${Jt(t)}
    ${a.length ? `<details class="fold-list" data-testid="certificate-clients"><summary>Воспользовались: ${Ce(a.length, ["клиент", "клиента", "клиентов"])}</summary><div class="stack">${a.map((s) => d(r(s.name), `client-open:${s.id}`, "ghost")).join("")}</div><small>Один сертификат, отдельные покупки каждого клиента. Только демонстрационные связи.</small></details>` : ""}
    ${ga(t)}
    <div class="row">${lt(t) ? d("Поделиться", `link-share:${e}`, "primary") : ""}${d("Переименовать", `link-rename:${e}`)}${lt(t) ? d("Редактировать", `link-edit:${e}`) : ""}${d(t.archived ? "Вернуть из архива" : "В архив", `link-archive:${e}`)}</div>
    ${t.kind === "partner" && !t.targetId && !t.disabled ? d("Посмотреть путь получателя", `recipient-preview:${e}`, "ghost") : ""}
    ${t.kind === "partner" && !t.disabled && t.negotiation !== "accepted" ? `<details class="fold-list"><summary>Панель макета: ответить от имени партнёра</summary><p class="small">Только для демонстрации второй стороны. Агент в рабочем кабинете не сможет сам назначить себе условия партнёра.</p>${d("Показать предложение партнёра", `offer-partner:${e}`)}</details>` : ""}
    <details class="fold-list"><summary>Отключение и удаление</summary><p class="small">${t.kind === "employee" ? "Отключение приглашения не удаляет уже принятого сотрудника из команды." : t.kind === "partner" ? "Отключение приглашения не расторгает существующее партнёрство." : "Отключить сертификат: запретить новые использования, даже если клиент сохранил ссылку или QR. Покупки, начисленные бонусы и взаиморасчёты сохраняются. Архив только убирает карточку из активного списка и не отключает сертификат. При наличии операций отключение и удаление недоступны."}</p><div class="row">${t.disabled ? "" : d(t.kind === "certificate" ? "Отключить сертификат" : "Отключить ссылку", `link-disable:${e}`, "danger")}${d("Удалить", `link-delete:${e}`, "danger")}</div></details><small>Демо: настоящего адреса ссылки и операций на сервере нет.</small>`,
  );
  const body = se.querySelector(".dialog-body");
  const oldActions = body.querySelector(':scope > .row:has([data-action^="link-rename:"])');
  if (oldActions) oldActions.innerHTML = (t.kind === "certificate" ? "" : recordActionToolbar("invitations", t, null)) + (lt(t) ? d("Редактировать детали", `link-edit:${e}`, "ghost") : "");
  body.querySelectorAll(`[data-action="link-delete:${e}"]`).forEach((button) => {
    if (!button.closest(".rc-cert-management") && button.closest(".fold-list")) button.remove();
  });
  be({ icons: ve });
}
function ha(e, t) {
  let a = B(e);
  if (a && nt(a.kind === "certificate" ? "certificates" : "invitations", a, "rename")) return;
  a &&
    E(
      t ? "Переименовать" : "Редактировать детали",
      `<form id="link-edit-form" data-id="${e}" class="stack"><label class="field">Название для себя<input name="name" value="${r(a.name)}" required maxlength="100"></label><small>Название видно только вам и не меняет условия ссылки.</small>${t ? "" : `<label class="field">${a.kind === "employee" ? "ФИО сотрудника" : "Партнёр"}<input name="partner" value="${r(a.partner)}" required maxlength="100" ${a.kind === "certificate" ? "readonly" : ""}></label>${a.invitationMessage ? `<label class="field">Пригласительное сообщение<textarea name="invitationMessage" required maxlength="1000" rows="5">${r(a.invitationMessage)}</textarea></label>` : ""}<label class="field" ${a.invitationMessage ? 'style="display:none"' : ""}>${a.kind === "employee" ? "Должность" : "Что предлагаете / рекомендуете"}<input name="category" value="${r(a.category)}" required maxlength="100" ${a.kind === "certificate" ? "readonly" : ""}></label><p class="notice">${a.kind === "certificate" ? "Условия созданного сертификата не меняем задним числом. Для других условий создайте новый сертификат." : "В макете меняются только эти сведения. Права и условия принятого приглашения нельзя менять через старую ссылку."}</p>`}${a.invitationMessage ? `<label class="field">Предложение и условия сотрудничества<textarea name="proposedTerms" maxlength="2000" rows="6">${r(a.proposedTerms || "")}</textarea></label>` : ""}<button type="submit" class="btn primary">Сохранить</button></form>`,
    );
}
function it(e, t = !1) {
  if (!(e === "employee" ? !qe() : !ue())) {
    if (e === "partner" && !t) {
      $t();
      return;
    }
    if (e === "partner") { openPartnerInviteWizard({ certificateReturn: Z }); return; }
    (E(
      e === "employee" ? "Пригласить сотрудника" : "Пригласить партнёра",
      `<form id="link-create-form" data-kind="${e}" class="stack"><label class="field">${e === "employee" ? "ФИО сотрудника" : "Имя или название партнёра"}<input name="partner" required maxlength="100" placeholder="${e === "employee" ? "Например, Алексей Иванов" : "Например, Дом материалов"}"></label><label class="field">${e === "employee" ? "Должность" : "Предмет сотрудничества"}<input name="category" required maxlength="100" placeholder="${e === "employee" ? "Например, менеджер" : "Например, материалы для ремонта"}"></label><p class="notice">${e === "employee" ? "Демопример: текущий филиал, просмотр клиентов. Название должности не даёт прав на выплаты. Полный выбор прав остаётся в согласованном мастере приглашения." : "Демоприглашение к обсуждению сотрудничества. Само по себе не подключает программу и не согласует условия."}</p><button type="submit" class="btn primary">Создать демоприглашение</button></form>`,
    ),
      Z &&
        document
          .querySelector(".dialog-body")
          .insertAdjacentHTML(
            "beforeend",
            d("Вернуться к сертификату", "cert-return", "ghost"),
          ),
      e === "partner" &&
        document
          .querySelector(".dialog-body")
          .insertAdjacentHTML(
            "afterbegin",
            '<div class="segment invite-paths"><button type="button" aria-pressed="false" data-action="partner-hub">Найти в RemCard</button><button type="button" aria-pressed="true" data-action="external-partner">Пригласить по ссылке</button></div><p class="notice">Для знакомого, которого ещё нет на платформе. Он увидит ваше приглашение, пройдёт обычную регистрацию и вернётся к обсуждению сотрудничества.</p>',
          ));
  }
}
function currentPayoutNoticeAccount() {
  return payoutNoticeAccount(i.role, employeeEmployerRole() || (k() && J() ? Y : null));
}
/* Уведомления о своих вариантах видов работ — у специалиста в его кабинете. */
function ownNoticesAllowed() {
  return i.screen === "cabinet" && i.role === "specialist" && !k();
}
function payoutNoticesAllowed() {
  return i.screen === "cabinet" && (!k() || O("transfer"));
}
function va() {
  syncWorkMode(); /* счётчик колокольчика считается после того, как свой вариант попал в профиль */
  const payoutUnread = (payoutNoticesAllowed() ? payoutNoticeUnread(currentPayoutNoticeAccount()) : 0) + (ownNoticesAllowed() ? ownNoticeUnread() : 0);
  return `<div class="demo-top"><span>Интерактивный макет \xB7 только демонстрационные данные</span><nav class="demo-top-links" aria-label="Другие части прототипа"><a href="./legacy.html">Прежний прототип</a><a href="../index.html">Вход в прототип</a><a href="../client/index.html">Сайт для клиентов</a><a href="../admin/index.html">Кабинет администратора</a></nav></div>
 <header class="topbar">${da()}<div class="row">${d(D("bell") + (payoutUnread ? `<span class="payout-notice-count" aria-hidden="true">${payoutUnread}</span>` : ""), "notifications", "icon", `aria-label="Уведомления${payoutUnread ? `, новых: ${payoutUnread}` : ""}"`)}${d(D(i.theme === "dark" ? "sun" : "moon"), "theme", "icon", `aria-label="${ca()}"`)}${i.screen === "cabinet" ? renderAccountMenu({ name: ke(), role: ot(), escape: r, icon: D }) : ""}</div></header>
 <div class="review-toolbar" aria-label="Навигация по макету"><span class="eyebrow">Режим просмотра</span><div class="segment">${["registration", "cabinet"].map((e, t) => `<button data-action="view:${e}" data-testid="view-${e}" aria-pressed="${t === 0 ? i.screen !== "cabinet" : i.screen === "cabinet"}">${t === 0 ? "Регистрация" : "Кабинет"}</button>`).join("")}</div><label>Сценарий<select data-control="role" data-testid="scenario-role" aria-label="Сценарий макета">${Object.entries(
   ee,
 )
   .map(
     ([e, t]) =>
       `<option value="${e}" ${i.role === e ? "selected" : ""}>${t.label}</option>`,
   )
   .join(
     "",
   )}</select></label>${specTypeControl()}<label>Релиз<select data-control="prototype-release" data-testid="prototype-release" aria-label="Релиз прототипа"><option value="1" ${prototypeRelease() === 1 ? "selected" : ""}>R1 · основной кабинет</option><option value="2" ${prototypeRelease() === 2 ? "selected" : ""}>R2 · закупки и забота</option></select></label>${i.screen === "cabinet" ? renderDatasetControl() : ""}${k() ? `<label>Работодатель \xB7 демосценарий<select data-control="employer" aria-label="Работодатель в демосценарии"><option value="company" ${Y === "company" ? "selected" : ""}>Компания</option><option value="store" ${Y === "store" ? "selected" : ""}>Магазин</option></select></label>` : ""}${d(D("list-checks") + " Поля и логика", "matrix", "ghost")}</div>`;
}
function ba() {
  return `<main id="main" class="registration" tabindex="-1"><div class="intro"><span class="eyebrow">Первый вход \xB7 шаг 1 из 2</span><h1>Как вы будете работать в RemCard?</h1><p class="muted">Настроим кабинет под ваши задачи. Не будем показывать всё сразу.</p></div><div class="role-grid">${Object.entries(
    ee,
  )
    .map(
      ([e, t]) =>
        `<button class="role-card" data-action="role:${e}" data-testid="choose-${e}" aria-pressed="${i.role === e}"><span class="role-icon">${D(t.icon)}</span><strong>${t.label}</strong><span class="desc">${t.desc}<br>${t.help}</span>${i.role === e ? `<span class="selection">${D("circle-check")}</span>` : ""}</button>`,
    )
    .join(
      "",
    )}</div><div class="choice-footer"><small>Один аккаунт может совмещать личную деятельность и работу в команде.<br>Рабочие пространства и данные при этом разделены.</small>${d("Продолжить " + D("arrow-right"), "continue", "primary")}</div></main>`;
}
var fe = (e, t, a = "", s = !0, n = "") =>
  `<label class="field" for="field-${e}">${t}${s ? " *" : " \xB7 необязательно"}<input id="field-${e}" name="${e}" data-testid="field-${e}" value="${r(ie()[e] || "")}" placeholder="${r(a)}" ${s ? "required" : ""} maxlength="100" autocomplete="${e === "name" ? "name" : "off"}">${n ? `<small>${n}</small>` : ""}</label>`;
function ya() {
  if (!k())
    return (
      mt[i.role].map((t) => fe(t.key, t.label, "", !0, t.help)).join("") +
      (i.role === "agent"
        ? '<p class="small">Это всё для начала. Контакты, аудиторию и реквизиты можно дополнить позже в профиле.</p>'
        : '<p class="small">Это всё для начала. Дополнить профиль, настроить предложение и каталог можно позже, по шагам.</p>')
    );
  if (k())
    return `${fe("name", "ФИО", "Например, Алексей Иванов")}<div class="notice">Вход в аккаунт уже подтверждён. Телефон и мессенджер повторно не запрашиваем.</div>${i.invite === "valid" ? `<div class="notice accent"><span class="eyebrow">Данные из приглашения</span><h3>${r($e())}</h3><p>${r(Se[i.preset].name)}</p><p>${St()}</p><small>Должность и доступы назначены организацией, не выбираются при регистрации.</small></div><details class="optional"><summary>Что мне будет доступно</summary><ul class="list-clean">${[...i.permissions].map((t) => `<li>${D("check")}${ht[t]}</li>`).join("")}</ul></details>` : `<div class="notice ${["expired", "revoked"].includes(i.invite) ? "accent" : ""}"><strong>${i.invite === "expired" ? "Срок приглашения истёк" : i.invite === "revoked" ? "Приглашение отозвано" : "Нет приглашения?"}</strong><p>Попросите владельца или управляющего прислать ссылку. Выбор компании по названию не даёт доступа к её данным.</p></div><label class="field">Код приглашения \xB7 демо<input name="inviteCode" data-testid="invite-code" placeholder="Демонстрационный код TEAM-DEMO" value="${r(ie().inviteCode || "")}"><small>Реальные ссылки в этом макете не принимаются.</small></label>${d("Проверить демокод", "check-invite")}${d("Показать демоприглашение", "demo-invite", "ghost")}`}`;
  let e = fe(
    "name",
    i.role === "store" || i.role === "company"
      ? "ФИО представителя"
      : "Как к вам обращаться",
    "Например, Алексей Иванов",
  );
  return (
    ["store", "company"].includes(i.role) &&
      (e += fe(
        "organization",
        i.role === "store" ? "Название магазина" : "Название компании",
        i.role === "store"
          ? "Например, Дом материалов"
          : "Например, Компания Пример",
      )),
    (e += fe(
      "city",
      i.role === "agent" ? "Город работы / рекомендаций" : "Основной город",
      "Например, Краснодар",
    )),
    i.role === "agent" &&
      (e +=
        '<div class="notice accent"><strong>Профессия не требуется</strong><p>Можно рекомендовать товары и услуги друзьям, клиентам и подписчикам. Не нужны специализация, магазин и собственный каталог.</p></div>'),
    (e += `<details class="optional"><summary>Дополнить сейчас \xB7 необязательно</summary><div class="fields">${i.role === "agent" ? fe("audience", "Кому рекомендуете", "Друзьям, клиентам, подписчикам", !1) : i.role === "specialist" ? fe("specialization", "Специализация", "Например, электромонтаж", !1, "Можно добавить позже. Перед действием, где она нужна, покажем переход к этому полю.") : fe("directions", "Направления", "Например, материалы и ремонт", !1)}</div></details>`),
    e
  );
}
function wa() {
  return `<main id="main" class="registration" tabindex="-1"><div class="steps"><span>${D("check")} Выбор пути</span><span class="current"><b>2</b>${k() ? "Вход в команду" : "Ваши данные"}</span></div><div class="intro"><span class="eyebrow">${ot()}</span><h1>${k() ? "Подключитесь к своей команде" : "Только необходимое для начала"}</h1><p class="muted">${k() ? "Никакой регистрации магазина и публикации личного каталога." : "Регистрация не подключает программы и не публикует вас в каталоге."}</p></div><div class="form-layout"><form id="registration-form" class="panel" novalidate><h2>${k() ? "Данные сотрудника" : "Основная информация"}</h2><div class="fields">${ya()}<label class="check"><input type="checkbox" name="consent" data-testid="consent" ${ie().consent ? "checked" : ""}><span>Принимаю условия использования и ознакомлен с обработкой данных. <button type="button" class="linkbtn" data-action="consent-info">О документах</button></span></label><div class="field-error" role="alert" id="form-error"></div></div><div class="form-footer">${d("Назад", "back")}<button class="btn primary" type="submit" data-testid="finish-registration">${k() ? (i.invite === "valid" ? "Принять приглашение" : "Создать аккаунт без доступа") : "Открыть кабинет"} ${D("arrow-right")}</button></div><p class="privacy-note">Прототип: ничего не отправляем и не создаём в рабочей системе. Авторизация и документы здесь показаны условно.</p></form><aside class="panel"><span class="eyebrow">После первого входа</span><h2 style="margin-top:8px">${k() ? "Только ваша работа" : "Понятный следующий шаг"}</h2><ul class="list-clean">${(k() ? ["Организация, должность и подразделения из приглашения", "Только разрешённые разделы и действия", "Личные и рабочие данные отдельно"] : i.role === "agent" ? ["Партнёры и их условия", "Сертификаты и их статусы", "Ваши бонусы, без чужих взаиморасчётов"] : i.role === "specialist" ? ["Ваши клиенты и сертификаты", "Партнёры для совместной работы", "Направления и каталог позже"] : ["Рабочий профиль сразу", "Команда и точки по необходимости", "Каталог и программы только по вашему решению"]).map((e) => `<li>${D("check")}${e}</li>`).join("")}<div class="divider"></div><small>${k() ? "Нельзя назначить себе должность с расширенными правами или выбрать чужие филиалы." : "Реквизиты и дополнительные сведения запросим позже, перед конкретной операцией, если они действительно нужны."}</small></aside></div></main>`;
}
function ka() {
  return J()
    ? `<section class="context-bar" aria-label="Рабочая область"><div><div class="eyebrow">Область доступа</div><details><summary data-testid="scope-title">${St()}</summary><ul>${we() ? "<li>Головной офис</li>" : ""}${me()
        .map((e) => `<li>${r(e)}</li>`)
        .join("")}</ul></details></div>${
        me().length
          ? `<label class="field">Текущий рабочий филиал<select data-control="branch" data-testid="working-branch">${me()
              .map(
                (e, t) =>
                  `<option value="${t}" ${i.branch === t ? "selected" : ""}>${r(e)}</option>`,
              )
              .join("")}</select></label>`
          : `<span class="pill">${we() ? "Офисный контекст \xB7 без филиалов" : "Нет назначенного рабочего филиала"}</span>`
      }</section>`
    : "";
}
function Sa() {
  return O("sale") || O("scan")
    ? {
        title: "Проверьте сертификат клиента",
        copy: "Сканирование проверяет условия. Продажа начисляет бонус; выплата фиксируется отдельно.",
        cta: "Проверить сертификат",
        action: "action:scan",
      }
    : O("cash") || O("transfer")
      ? {
          title: "Зафиксируйте выполненную выплату",
          copy: "Покажем обязательства только доступных подразделений. Перевод в банке этот кабинет не выполняет.",
          cta: "Открыть взаиморасчёты",
          action: "nav:settlements",
        }
      : O("clients")
        ? {
            title: "Помогите клиенту с выбором",
            copy: "Партнёры организации и ваши сертификаты в одном рабочем пространстве.",
            cta: "Создать сертификат",
            action: "action:recommend",
          }
        : O("team")
          ? {
              title: "Команда вашего подразделения",
              copy: "Управление доступами только в назначенной области и не выше своих полномочий.",
              cta: "Открыть сотрудников",
              action: "nav:team",
            }
          : {
              title: "Ваши рабочие разделы готовы",
              copy: "Показываем только выданные вам возможности. Если чего-то не хватает, обратитесь к управляющему.",
              cta: "Посмотреть мои доступы",
              action: "nav:profile",
            };
}
function qa() {
  if (i.role === "agent") return fa();
  if (i.role === "agent")
    return `<section class="panel hero-task"><div><h2>Создайте сертификат для клиента</h2><p class="muted">Клиент покупает у партнёра. Вы получаете бонус.</p></div>${d("Создать сертификат " + D("arrow-right"), "action:recommend", "primary")}</section>
  <div class="stats"><div class="stat"><span class="small">Мои сертификаты</span><strong>${i.records.length}</strong><small>Создано в макете</small></div><div class="stat"><span class="small">Начислено</span><strong>0 ₽</strong><small>За покупки клиентов</small></div><div class="stat"><span class="small">Получено</span><strong>0 ₽</strong><small>Выплаченные бонусы</small></div></div>
  <section class="panel">${i.records.length ? `<h2>Мои сертификаты</h2>${i.records.map((a, s) => `<div class="action-line"><div><strong>${r(a.partner)}</strong><small>${r(a.category)}</small><span class="pill">Ожидает покупки \xB7 демо</span></div>${d("Поделиться", `share:${s}`)}</div>`).join("")}` : '<div class="row between"><h2>Как это работает</h2><span class="pill">3 простых шага</span></div><ol class="mini-steps"><li><b>1</b><div><strong>Выберите партнёра</strong><small style="display:block">Посмотрите условия и размер бонуса.</small></div></li><li><b>2</b><div><strong>Отправьте сертификат клиенту</strong><small style="display:block">Поделитесь ссылкой в привычном мессенджере.</small></div></li><li><b>3</b><div><strong>Получите бонус за покупку</strong><small style="display:block">Статус покупки и начисление появятся в кабинете.</small></div></li></ol>'}</section>`;
  if (k() && !J())
    return `<section class="panel empty">${D("mail-question")}<h2>${i.invite === "revoked" ? "Доступ к команде закрыт" : i.invite === "expired" ? "Нужно новое приглашение" : "Аккаунт готов. Осталось приглашение"}</h2><p class="muted">Компания ещё не предоставила доступ. Партнёры, продажи, выплаты и данные сотрудников вам пока не показываются.</p>${d("Как получить приглашение", "ask-invite", "primary")}<small>Не нужно повторно регистрироваться как магазин или партнёр.</small>${d("Ввести демокод приглашения", "enter-code", "ghost")}</section>`;
  let e = k()
      ? Sa()
      : {
          title: ee[i.role].task,
          copy: ee[i.role].taskCopy,
          cta: ee[i.role].cta,
          action:
            i.role === "company"
              ? "nav:team"
              : i.role === "store"
                ? "action:scan"
                : "action:recommend",
        },
    t =
      i.role === "agent" || i.role === "specialist"
        ? [
            [
              (i.role === "agent", "Сертификаты"),
              String(i.records.length),
              "Создано в макете",
            ],
            ["Начислено", "0 ₽", "За покупки клиентов"],
            ["Получено", "0 ₽", "Подтверждённые выплаты"],
          ]
        : k() && ["cash", "transfer", "ledger"].some((a) => O(a)) && !O("sale")
          ? [
              ["К выплате", "0 ₽", "Доступные подразделения"],
              ["Выплачено", "0 ₽", "За текущий период"],
              ["Операции", "0", "История сохранена"],
            ]
          : i.role === "company"
            ? [
                ["Филиалы", "1", "Можно добавить позже"],
                ["Сотрудники", "0", "Кроме владельца"],
                ["Партнёры", "2", "Демонстрационные"],
              ]
            : [
                ["Продажи сегодня", "0", "Текущий филиал"],
                ["Партнёры", "2", "Партнёры организации"],
                ["Мои операции", "0", "За сегодня"],
              ];
  const hero = `<section class="panel hero-task"><div><h2>${e.title}</h2><p class="muted">${e.copy}</p></div>${d(e.cta + " " + D("arrow-up-right"), e.action, "primary")}</section>`;
  /* Общий кабинет магазина и компании: вместо счётчиков и «С чего начать» — плитки всех разделов. */
  if (leadDesk()) return hero + leadHomeHtml({ icon: D, ...leadHomeTiles() });
  return `${hero}<div class="stats">${t.map(([a, s, n]) => `<div class="stat"><span class="small">${a}</span><strong>${s}</strong><small>${n}</small></div>`).join("")}</div><div class="two-col"><section class="panel"><h2>${k() ? "Быстрые действия" : "С чего начать"}</h2>${
    (k()
      ? Te()
          .filter((a) => !["home", "profile"].includes(a))
          .slice(0, 3)
      : i.role === "agent" || i.role === "specialist"
        ? ["partners", "recommendations", "bonus"]
        : ["partners", "profile"]
    )
      .map(
        (a) =>
          `<div class="action-line"><div><h3>${rt(a)}</h3><small>${a === "partners" ? (k() ? "Партнёры вашей организации" : "Условия сотрудничества") : a === "profile" ? "Дополняйте по мере необходимости" : "Только относящиеся к вам данные"}</small></div>${d(D("arrow-right"), `nav:${a}`, "icon", `aria-label="Открыть ${rt(a)}"`)}</div>`,
      )
      .join("") || '<p class="muted">Рабочие действия пока не назначены.</p>'
  }</section><section class="panel"><h2>${k() ? "Вы работаете от имени компании" : "Ничего лишнего на старте"}</h2><p class="muted" style="margin-top:12px">${k() ? "Права и подразделения назначает управляющий. Название должности само по себе не открывает дополнительные возможности." : "Публикация в каталоге, дополнительные программы и подробное описание доступны позже. Начните с одного нужного действия."}</p><div class="divider"></div>${d(k() ? "Мои права и подразделения" : "Настроить профиль", "nav:profile", "ghost")}</section></div>`;
}
function Ca() {
  return compactPartnerCollection(ce.render({ key: "partners", type: "partners", readOnly: k() && !O("terms"), items: incomingReviewPartners(), renderDetail: partnerIncomingDetail, title: "Партнёры", empty: "По этому отбору действующих партнёров нет. Измените или сбросьте фильтры; приглашения доступны в соседней вкладке." }));
}
const partnerReviewExamples = [
  { id:"alex0101", name:"Алексей", type:"specialist", city:"Краснодар", topics:[], ready:true, incompleteProfile:true },
  { id:"alex0202", name:"Алексей", type:"specialist", city:"Краснодар", topics:["Двери"], services:["doors"], stages:["L1-9"], ready:true, incompleteProfile:true, teamNameExample:"Алексей · двери и монтаж" },
];
const incomingReviewPartners = () => [
  ...incomingDirectoryPartners(P),
  ...(["store", "company"].includes(partnerTeamScope()) ? partnerReviewExamples : []),
];
function reviewPartnerById(id) {
  const partner = P.find(p => p.id === id);
  if (partner) return partner;
  const sample = partnerReviewExamples.find(p => p.id === id);
  if (!sample) return;
  const rates = receivingPolicySnapshot(id)?.rates || [];
  return {...sample, categories:rates.filter(rate => !rate.isExcluded).map((rate,index) => ({id:`review-${index}`, name:rate.name, limit:rate.rate}))};
}
function outgoingPartnerCollection(partners) {
  const key = `partners-out-${i.role}`;
  const describe = (_type, p) => ({
    name: partnerDisplayName(p), caption: `${p.type === "store" ? "Магазин" : "Компания"} · ${p.city}`,
    detail: p.agreed.rates.map(row => `${row.name} ${rateLabel(row)}`).join(" · ")
      + ` · ${p.agreed.days} дн. · Покупок: ${p.agreed.operations}`,
    status: p.archived ? "В архиве" : p.directionStatus, search: `${partnerIdentitySearch(p)} ${p.city}`,
  });
  const actions = (_type, p, collectionKey, readOnly) => `${recordActionToolbar("partners", p, collectionKey, readOnly, true, false)}${partnerIsHidden(p, key) ? "" : `<div class="record-card-actions pr-partner-out-actions"><button type="button" class="btn" data-dp-action="detail:${r(p.id)}">Условия</button><button type="button" class="btn" data-dp-action="clients:${r(p.id)}">Клиенты <span class="badge-count">${p.referredCount}</span></button></div>`}`;
  const rateDetails = (_type, p) => `<div class="dp-rate-details"><dl class="dp-category-rates" aria-label="Согласованные проценты по категориям">${p.agreed.rates.map(row=>`<div><dt>${r(row.name)}</dt><dd>${row.isExcluded ? '<span>Не участвует</span>' : `<strong>${r(row.rate)}</strong><span>%</span>`}</dd></div>`).join("")}</dl><p class="dp-rate-meta">${r(p.agreed.days)} дн. <span aria-hidden="true">·</span> ${p.agreed.operations === 1 ? "1 покупка" : `Покупок: ${r(p.agreed.operations)}`}</p></div>`;
  const items = partners.map(p => ({
    ...(P.find(profile => profile.id === p.id) || {}),
    id:p.id, name:p.name, city:p.city, type:p.type === "Магазин" ? "store" : "company",
    agreed:p.active, directionStatus:p.pending ? "Новые условия" : "Согласовано",
    referredCount:p.referredCount, archived:!!p.archived, topics:[p.category || "", ...p.active.rates.map(row=>row.name)],
  }));
  return compactPartnerCollection(ce.render({
    key, type:"partners", items, readOnly:false, seed:false,
    title:"Партнёры, которых вы рекомендуете",
    onItemChange:(record)=>{const source=partners.find(p=>p.id===record.id);if(source)source.archived=!!record.archived;},
    describe, detailTitle:"Категории и проценты", renderDetail:rateDetails,
    rowActions:actions, open:(_type,p)=>openDirectionalPartner(p.id),
    card:(_type,p)=>{const s=describe(_type,p);return `<article class="link-card dp-rate-card"><header>${partnerListIdentity(p,key,s.caption)}</header>${rateDetails(_type,p)}<footer>${partnerListStatus(p,key,s.status)}${actions(_type,p,key,false)}</footer></article>`;},
  }));
}
function ja() {
  return Ge.render();
}
function legacyLa() {
  return i.page === "bonus" && i.role === "agent"
    ? `<div class="stack"><section class="panel stack"><h2>Ваши бонусы</h2><p class="muted">Только начисления по вашим сертификатам.</p><div class="client-summary"><div><strong>${pe(Wt())}</strong><small>Начислено \xB7 демо</small></div><div><strong>0 ₽</strong><small>Получено</small></div></div></section><section class="panel stack"><h2>За какие покупки</h2>${ne
        .filter((e) => He(e) > 0)
        .map(
          (e) =>
            `<div class="row between">${d(r(e.name), `client-open:${e.id}`, "ghost")}<strong>${pe(He(e))}</strong></div>`,
        )
        .join(
          "",
        )}<small>Синтетические примеры, не реальный баланс. Архивирование клиента не отменяет начисления.</small></section></div>`
    : i.page === "clients"
      ? ra()
      : i.page === "links"
        ? $a()
        : i.page === "recommendations"
          ? `<div class="stack"><p class="muted">Создавайте сертификаты для клиентов, делитесь ссылками и следите за их статусом.</p><div>${d("Создать сертификат", "action:recommend", "primary")}</div>${["store", "company"].includes(i.role) ? `<details class="optional"><summary>Клиент пришёл с сертификатом?</summary><p class="small">Не создавайте новый. Проверьте сертификат клиента перед оформлением покупки.</p>${d("Проверить сертификат", "action:scan", "ghost")}</details>` : ""}${je(i.records.filter(record=>!record.directionalSample || record.prototypeRole===i.role), "Пока нет сертификатов. Выберите партнёра и отправьте сертификат клиенту.")}</div>`
          : i.page === "recommendations" && i.role === "agent"
            ? `<section class="panel stack"><div class="row between"><h2>Мои сертификаты</h2>${d("Создать сертификат", "action:recommend", "primary")}</div>${i.records.length ? i.records.map((e, t) => `<div class="action-line"><div><strong>${r(e.partner)}</strong><small>${r(e.category)} \xB7 Демосертификат ${t + 1}</small><span class="pill">Ожидает покупки \xB7 демо</span></div>${d("Поделиться", `share:${t}`)}</div>`).join("") : '<p class="muted">Здесь будут сертификаты, которыми вы делитесь с клиентами, и их статусы.</p>'}</section>`
            : i.page === "home"
              ? qa()
              : i.page === "profile"
                ? ja()
                : i.page === "partners"
                  ? `${ue() ? `<div class="row" style="margin-bottom:20px">${d("Найти в RemCard", "new-link:partner")}${d("Мои приглашения", "nav:links", "ghost")}</div>` : ""}${Ca()}`
                  : i.page === "scanner"
                    ? `<section class="panel empty">${D("scan-line")}<h2>Проверка сертификата</h2><p class="muted">Проверьте условия до продажи. Сканирование само по себе не начисляет и не списывает бонусы.</p>${d("Открыть демонстрационный сертификат", "action:scan", "primary")}</section>`
                    : i.page === "settlements"
                      ? `<section class="panel stack"><h2>Взаиморасчёты ${k() ? "организации" : ""}</h2><p class="muted">Начисление при продаже и погашение при выплате являются разными операциями.</p><div class="notice">Нет демонстрационных обязательств к выплате.</div><div class="row">${O("cash") ? d("Пример выдачи наличных", "action:cash") : ""}${O("transfer") ? d("Пример фиксации перевода", "action:transfer") : ""}</div><small>${k() && !O("cash") && !O("transfer") ? "Вам доступен только просмотр. Права на выплаты не назначены." : "Перевод выполняется вне RemCard. Здесь фиксируется только уже выполненная выплата."}</small></section>`
                      : i.page === "team"
                        ? `<section class="panel stack"><h2>${k() ? "Команда доступных подразделений" : "Сотрудники компании"}</h2><p class="muted">Произвольная должность + отдельные права + один, несколько филиалов или офис.</p>${d("Посмотреть пример приглашения", "action:team", "primary")}<small>Сотрудник не может выдать больше прав, чем имеет сам. Удаление из всей организации доступно владельцу.</small></section>`
                        : i.page === "recommendations"
                          ? `<section class="panel stack"><div class="row between"><h2>${k() ? "Рабочие сертификаты" : "Мои сертификаты"}</h2>${d("Создать сертификат", "action:recommend", "primary")}</div>${i.records.length ? i.records.map((e, t) => `<div class="action-line"><div><strong>Демосертификат ${t + 1}</strong><small>${r(e.partner)} \xB7 ${r(e.category)}</small></div><span class="pill">Черновик макета</span></div>`).join("") : '<p class="muted">Пока нет сертификатов. Начните с выбора партнёра и условий.</p>'}</section>`
                          : `<section class="panel empty">${D(Be[i.page][1])}<h2>${i.page === "bonus" ? "Ваши бонусы" : i.page === "clients" ? "Ваши клиенты" : "История операций"}</h2><p class="muted">${i.page === "bonus" ? "Начисления и выплаты появятся после покупок по вашим сертификатам. Финансы чужих организаций здесь не показываются." : i.page === "clients" ? "Здесь появятся клиенты, с которыми вы работаете в выбранном пространстве." : "Здесь появятся разрешённые вам операции в текущем рабочем контексте."}</p>${i.page === "clients" ? d("Создать сертификат", "action:recommend", "primary") : ""}</section>`;
}
function employeeInvitationsPanel() {
  if (!qe()) return "";
  return `<section class="panel stack" data-testid="employee-invitations-panel"><h2>Приглашения сотрудников</h2><p class="small">${k() ? "Создавайте приглашения в рамках назначенных вам подразделений и прав." : "Создайте ссылку-приглашение или найдите самостоятельно зарегистрированного сотрудника по ID в блоке выше."}</p><div>${d("Пригласить сотрудника по ссылке", "new-link:employee", "primary")}</div>${je(
    i.invitations.filter((e) => e.kind === "employee"),
    "Пока нет приглашений сотрудников.",
    "invitations",
    "invitations",
  )}</section>`;
}
function La() {
  const config = {
    role: i.role,
    refresh: R,
    canCash: () => O("cash"),
    canTransfer: () => O("transfer"),
    employerRole: () => employeeEmployerRole() || (k() && J() ? Y : null),
    canViewEmployerBank:
      k() && J() && ["ledger", "cash", "transfer"].some((a) => O(a)),
    workspaceDisplayName: () => ke(),
    walletBranches: me,
    walletOffice: we,
  };
  if (i.page === "clients" || i.page === "scanner") {
    if (i.page === "scanner" && !receivingScannerEligible()) {
      i.page = "home";
      return legacyLa();
    }
    if (i.page === "clients" && (leadDesk() || empDesk())) return leadClients();
    if (cabClients()) return renderCabClients({ ...cabConfig(cabClients()), appeals: () => renderClientAppeals(clientAppealsConfig()), onList: clientAppealsOnList(clientAppealsConfig()) });
    return renderClientAppeals(clientAppealsConfig());
  }
  if (i.page === "goods") {
    return renderProductCatalog({ ...careConfig(), empty: emptyStateActive("goods"), noOrders: leadDesk(), calcPicker: leadDesk() ? leadCalcPicker(true) : "" });
  }
  if (i.page === "install") {
    if (!installRole() || (k() && !installActive())) {
      i.page = "home";
      return legacyLa();
    }
    return renderOrders(ordersConfig());
  }
  /* Агенту раздел «Калькулятор» на этом этапе не нужен (решение 15.12.2026): в меню его нет, прямой переход ведёт на главную. */
  if (i.page === "calc" && i.role === "agent" && !k()) i.page = "home";
  if (i.page === "calc") return renderCalcHub();
  if (i.page === "routes") {
    if (!routesRoleOn() && !routesEmpOn()) {
      i.page = "home";
      return legacyLa();
    }
    if (cabOverlay()) return renderCabList(cabConfig(cabOverlay()));
    if (doorMaster()) return renderOrders({ ...ordersConfig(), empty: emptyStateActive("routes") });
    if (k()) setRoutesStaffRights(careConfig().key, { create: i.permissions.has("projects"), all: i.permissions.has("projectsAll") });
    const projectsHtml = renderRoutes({ ...careConfig(), empty: emptyStateActive("routes"), install: ordersActive() });
    return k() && !i.permissions.has("quotes") ? hideMoney(projectsHtml) : projectsHtml;
  }
  if (
    i.screen === "cabinet" &&
    emptyStateActive(emptyStates_page()) &&
    !(i.page === "home" && (ordersHome() || cabOverlay() || leadCab())) &&
    !["clients", "scanner", "wallet", "settlements", "bonus", "history"].includes(i.page)
  ) {
    const emptyHtml = renderEmptyState({ page: emptyStates_page(), role: i.role, employerRole: employeeEmployerRole() || (k() && J() ? Y : null) });
    if (emptyHtml && i.page !== "partners") return emptyHtml + (["partners", "profile"].includes(i.page) ? certificatePolicyEntry(i.role) : "");
  }
  if (i.page === "care" || i.page === "procurement") {
    if (prototypeRelease() !== 2) {
      const prev = i.page;
      i.page = "home";
      if (!i.notice) {
        i.notice =
          prev === "procurement"
            ? "Закупки доступны в релизе 2 прототипа. Переключите «Релиз» в панели макета."
            : "«Забота RemCard» доступна в релизе 2 прототипа. Переключите «Релиз» в панели макета.";
      }
      return legacyLa();
    }
    return i.page === "care"
      ? renderCareSection(careConfig())
      : renderProcurementSection(careConfig());
  }
  if (i.page === "home" && !(k() && !J())) {
    const r2Teasers =
      prototypeRelease() === 2
        ? procurementHomeTeaser(careConfig()) + careHomeTeaser(careConfig())
        : "";
    const routesToday = routesRoleOn() ? routesHomeToday({ ...careConfig(), empty: emptyStateActive("routes") }) : "";
    /* Главная специалиста собрана вокруг его работы: что сделать сейчас, дела, проекты, деньги, клиенты. */
    if (cabOverlay()) return renderCabHome(cabConfig(cabOverlay())) + r2Teasers;
    if (leadCab()) return renderOrders({ ...ordersConfig(), quick: ordersAtHome(careConfig().key) ? cabQuickHtml() : "" }) + r2Teasers;
    if (ordersHome()) return renderOrders({ ...ordersConfig(), quick: cabQuickHtml() }) + r2Teasers;
    if (i.role === "specialist") return routesHome({ ...careConfig(), empty: emptyStateActive("routes"), certs: i.records.length, quick: cabQuickHtml() }) + r2Teasers;
    /* Общий кабинет магазина и компании: сначала разделы, затем дела по проектам. */
    if (leadDesk()) return (installActive() ? installHomeTeaser(ordersConfig()) : "") + legacyLa() + routesToday + r2Teasers;
    return (installActive() && !k() ? installHomeTeaser(ordersConfig()) : "") + routesToday + legacyLa() + r2Teasers;
  }
  if (i.page === "profile") return (["store", "company"].includes(i.role) && !k() ? installProfileCard(ordersConfig()) : i.role === "specialist" && !k() ? ordersProfileCard(ordersConfig()) : "") + ja();
  if (i.page === "links" && qe())
    return `<section class="stack"><div>${d("Пригласить сотрудника", "new-link:employee")}</div>${je(
      i.invitations.filter((e) => e.kind === "employee"),
      "Пока нет приглашений сотрудников.",
      "invitations",
      "invitations",
    )}</section>`;
  if (i.page === "partners" || (i.page === "links" && !qe())) {
    if (i.page === "links") {
      showPartnerInvitations(i.role);
      markOutgoingFocus();
      i.page = "partners";
    }
    return renderDirectionalPartners({
      ...config,
      directionEmptyHTML: emptyStateActive(emptyStates_page()) ? renderEmptyState({ page: emptyStates_page(), role: i.role, employerRole: employeeEmployerRole() || (k() && J() ? Y : null) }) : "",
      partners: incomingReviewPartners(),
      visiblePartner: (p, outgoing) => !partnerIsHidden(p, outgoing ? `partners-out-${i.role}` : "partners"),
      keepCollectionVisible: incomingReviewPartners().some(p => !p.deleted),
      invitations: i.invitations.filter((e) => e.kind === "partner" && !e.disabled && !e.deleted),
      canManage: ue(),
      employee: k(),
      offerPanel: ga,
      outgoingList: () => je(i.invitations.filter((e) => e.kind === "partner"), "Нет отправленных приглашений. Пригласите партнёра, когда будете готовы.", "invitations", "invitations"),
      pending: i.invitations.filter(
        (e) =>
          e.kind === "partner" &&
          !e.disabled &&
          !e.deleted &&
          !e.archived &&
          e.negotiation !== "accepted",
      ).length,
      active: Ca,
      outgoing: () =>
        `<section class="panel stack"><div>${ue() ? d("Пригласить партнёра", "new-link:partner", "primary") : ""}</div>${je(
          i.invitations.filter((e) => e.kind === "partner"),
          "Нет отправленных приглашений. Пригласите партнёра, когда будете готовы.",
          "invitations",
          "invitations",
        )}</section>`,
    }, renderPartnersRedesign);
  }
  if (
    i.page === "wallet" ||
    ["bonus", "settlements", "history"].includes(i.page)
  ) {
    if (i.page !== "wallet") {
      showWalletSection(i.role, i.page);
      i.page = "wallet";
    }
    const allowed = k()
      ? Te().filter((key) => ["bonus", "settlements", "history"].includes(key))
      : ["bonus", "settlements", "history"];
    const transactions =
      i.role === "agent"
        ? ne.flatMap((client) =>
            client.purchases
              .filter((purchase) => purchase.bonus > 0)
              .map((purchase) => ({
                id: purchase.id,
                type: "credits",
                title: "Бонус за покупку",
                partner: purchase.partner,
                date: purchase.date,
                amount: purchase.bonus,
                description: purchase.description,
                status: purchase.status,
              })),
          )
        : [];
    const scanEntry = specCabinet() && receivingScannerEligible()
      ? `<button type="button" class="wallet-scan" data-action="action:scan" data-testid="wallet-scan"><span class="wallet-scan-ico">${D("scan-line")}</span><span><strong>Принять сертификат</strong><small>Сканируйте код клиента. Запись появится в кошельке.</small></span>${D("chevron-right")}</button>`
      : "";
    return scanEntry + renderWallet({
      ...config,
      allowed,
      walletEmpty: emptyStateActive("wallet"),
      walletEmptyHtml: renderEmptyState({ page: "wallet", role: i.role, employerRole: employeeEmployerRole() || (k() && J() ? Y : null) }),
      transactions,
      bonusTotal: i.role === "agent" ? pe(Wt()) : "",
      clientPurchaseLedgerRows: (direction) => clientPurchaseLedgerRows(config, direction),
      refreshClientPurchaseLedger: () => refreshClientPurchaseLedgerForWallet(),
      legacy: (page) => {
        const previous = i.page;
        i.page = page;
        try {
          return legacyLa();
        } finally {
          i.page = previous;
        }
      },
    });
  }
  return legacyLa();
}
/* Кошелёк берёт записи по услугам установки из тех же заказов, что и раздел «Заказы» / «Установка». */
installLedger.lines = () => (["store", "company", "specialist"].includes(i.role) ? installWalletLines(careConfig().key) : []);
installLedger.confirm = (_cfg, id) => installWalletConfirm(careConfig().key, id);
/* Страница «История операций» (147) живёт во встроенном окне и читает те же записи. */
window.__rcInstallLedger = installLedger;
installLedger.openRecord = (id) => {
  standaloneHost?.closeHost?.({ reset: true });
  installLedger.pendingOpen = id || null;
  showWalletSection(i.role, "settlements");
  i.page = "wallet"; i.screen = "cabinet"; i.notice = "";
  T();
  window.scrollTo(0, 0);
};
installLedger.openOrder = (_cfg, id) => {
  const key = careConfig().key, target = installWalletOrderHref(key, id);
  if (!target || !installOpenOrder(key, target.id)) return false;
  i.page = target.page;
  i.screen = "cabinet";
  i.notice = "";
  T();
  window.scrollTo(0, 0);
  return true;
};
function careConfig() {
  const ca = { key: `${i.role}:${i.role === "employee" ? employeeEmployerRole() || Y : "self"}`, role: i.role };
  return {
    key: ca.key,
    role: i.role,
    icon: D,
    readOnly: k() && !O("terms"),
    profile: () => ({ ...(k() ? Oe() : ie()), dict: Le }),
    brandLocked: k(),
    clients: { list: () => projectClients(ca), rename: (id, name) => projectClientRename(ca, id, name), move: (id, kind) => projectClientMove(ca, id, kind) },
  };
}
/* Раздел «Калькулятор»: с какого расчёта открывать и куда уходит итог — зависит от типа партнёра и его работ. */
const HUB_BY_WORK = { demolition: ["debris"], rough: ["plaster", "screed"], engineering: ["warmfloor"], electrical: ["electrical"], tiles: ["tile"], flooring: ["laminate"], painting: ["paint", "wallpaper"], ceilings: ["ceiling"], doors: ["doors"], finishing: ["wallpaper", "baseboard"] };
const HUB_DIR = { doors: "doors", tile: "tiles", wallpaper: "wallpaper" };
/* Товары из профиля → калькуляторы. Общий кабинет магазина и компании открывает «Калькулятор» с расчётов по своему профилю. */
const HUB_BY_PRODUCT = { doors: ["doors"], tiles: ["tile"], flooring: ["laminate"], paint: ["paint"], wallpaper: ["wallpaper"], lighting: ["lighting"], electrical: ["electrical"], ceilings: ["ceiling"], construction: ["plaster", "screed"], heating: ["warmfloor"], garden: ["lawn"] };
function calcByProfile() {
  const p = ie();
  return [...new Set([...(p.products || []).flatMap((x) => HUB_BY_PRODUCT[x] || []), ...(p.services || []).flatMap((x) => HUB_BY_WORK[x] || [])])];
}
/* Название раздела в меню, на главной и в нижнем меню: «Калькулятор ремонта». Если по профилю партнёра расчёт один,
   раздел назван по направлению: «Калькулятор дверей», «Калькулятор плитки». Одно слово «Калькулятор» читается как обычный калькулятор. */
const CALC_OF = { ceiling: "потолков", doors: "дверей", tile: "плитки", laminate: "ламината", wallpaper: "обоев", paint: "краски", plaster: "штукатурки", screed: "стяжки", baseboard: "плинтуса", lighting: "освещения", electrical: "электрики", warmfloor: "тёплого пола", debris: "вывоза мусора", lawn: "газона" };
function calcSectionTitle() {
  const own = calcHubDefaults();
  return own.length === 1 && CALC_OF[own[0]] ? `Калькулятор ${CALC_OF[own[0]]}` : "Калькулятор ремонта";
}
function calcHubDefaults() {
  if (leadDesk()) { const own = calcByProfile(); return i.role === "company" ? ["all", ...(own.length ? own : ["ceiling", "doors", "tile"])] : own; }
  if (i.role === "company") return ["all", "ceiling", "doors", "tile"];
  if (i.role !== "specialist" || k()) return [];
  if (cabOverlay()) return cabOverlay().calc; /* свой расчёт специальности; если его нет — раздел открывается со списка */
  const key = careConfig().key, ids = ordersOn(key) ? ordersModeIds(key) || [] : ["renovation"];
  const own = ids.filter((x) => x !== "renovation").flatMap((x) => HUB_BY_WORK[x] || []);
  return ids.includes("renovation") ? ["all", ...own, "ceiling", "doors", "tile"] : own;
}
function calcHubPlace(how, sum) {
  const key = careConfig().key, n = Math.max(1, Math.round(sum.n || 1)), client = how.client || sum.client || "";
  if (cabOverlay() && cabAddFromCalc(key, cabOverlay(), { ...sum, client }, emptyStateActive("routes"))) {
    i.page = "routes"; i.screen = "cabinet"; i.notice = ""; T();
    return U("Расчёт добавлен в заказы", "success");
  }
  if (how.kind === "route") { routesHubAdd(key, emptyStateActive("routes"), how.routeId, how.stage, sum); i.page = "routes"; }
  else if (how.kind === "stage") { primeRoutesView(key, "stage", { stage: how.stage, calc: JSON.stringify({ n, goods: sum.mat, svc: sum.work, total: sum.total, work: sum.meta || "" }) }); i.page = "routes"; }
  else if (how.kind === "order") { primeOrdersView(key, "order", { id: how.id || "", calc: JSON.stringify({ n, total: sum.total, goods: sum.mat, svc: sum.work, client }), host: how.host || "" }); i.page = how.host === "routes" ? "routes" : "home"; }
  else { primeOrdersPipe(key, "quotes"); saveQuoteFromCalc(key, JSON.stringify({ dir: HUB_DIR[sum.calcId] || "", client, work: sum.title, n, total: sum.total })); i.page = "routes"; }
  i.screen = "cabinet"; i.notice = ""; T(); window.scrollTo(0, 0);
  U(how.kind === "route" || how.kind === "stage" ? "Расчёт добавлен в проект" : how.kind === "order" ? "Расчёт добавлен в заказ" : "Расчёт сохранён в «Просчёты»", "success");
}
const calcHubConfig = () => ({
  key: () => careConfig().key, icon: D, icons: () => be({ icons: ve }), notify: (m) => U(m, "success"), openDialog: E, closeDialog: _,
  go: () => { i.page = "calc"; i.screen = "cabinet"; i.notice = ""; T(); window.scrollTo(0, 0); },
  refresh: () => R(), empty: () => emptyStateActive("calc") || emptyStateActive("clients"),
  me: () => ke(), defaults: calcHubDefaults, employee: () => k(),
  target: () => (k() ? null : cabOverlay() ? (cabHasCalc(cabOverlay()) ? "order" : null) : doorMaster() ? "order" : routesRoleOn() ? "project" : null),
  projects: () => (routesRoleOn() && !k() && !cabOverlay() ? routesHubTargets(careConfig().key, emptyStateActive("routes")) : []),
  wizardOn: () => routesRoleOn() && !k() && !cabOverlay(),
  wizard: () => routesHubWizard(careConfig().key, emptyStateActive("routes"), D),
  wizardNew: () => routesHubWizardNew(careConfig().key), wizardOpen: () => routesHubWizardOpen(careConfig().key),
  routes: () => { i.page = "routes"; i.screen = "cabinet"; i.notice = ""; T(); window.scrollTo(0, 0); },
  stageFor: routesHubStage, stageInfo: routesHubStageInfo, place: calcHubPlace,
  /* Вкладки раздела у магазина и компании: «Просчёты» и «Заказы» — владелец и сотрудник с правом «Цены и КП»;
     «Закупки», «Задания» и «Сводка» (закупочные цены, оплата монтажникам) — только владелец. */
  quotes: leadQuotesOn,
  buys: () => leadRole() && !cabNow(),
  /* Менять состояние просчётов и заказов и убирать их в архив: владелец и сотрудник с правом «Заказы». Удалять — с правом «Удаление». */
  manage: () => !k() || i.permissions.has("orders"),
  canDelete: () => !k() || i.permissions.has("delete"),
  newCalcBtn: () => calcPickerHtml({ icon: D, calcs: calcHubPicks(careConfig().key, calcHubDefaults()), accent: true, tid: "ch-q-new", label: "Новый расчёт", fresh: true }),
  /* Обращения для «Сводки»: откуда пришли клиенты и сколько из них дошло до просчёта и заказа. */
  appeals: () => (emptyStateActive("clients") ? [] : clientAppealsForHome(clientAppealsConfig()).items),
  /* Дверь для проёма выбирают в разделе «Каталог», если он есть у партнёра и в нём есть товары: каталог открывается в режиме выбора. */
  catalog: () => Te().includes("goods") && !emptyStateActive("goods"),
  /* Экран выбора открывается сверху окна: карточки моделей видны сразу, без прокрутки. */
  pickDoor: (req) => { primeProductCatalogPick(careConfig().key, req); i.page = "goods"; i.screen = "cabinet"; i.notice = ""; T(); const sec = document.querySelector(".pc-section.is-pick"); window.scrollTo(0, sec ? Math.max(0, sec.getBoundingClientRect().top + window.scrollY - 12) : 0); },
});
window.__protoApplyCalcPage = (page) => {
  if (page?.partnerSection !== "calc" || i.role !== page.partnerRole || i.screen !== "cabinet") return;
  primeCalcHub(careConfig().key, { calc: page.calcId || "", tab: page.calcTab || "calc", view: page.calcView || "", demo: page.calcDemo || 0, ask: !!page.calcAsk });
  i.page = "calc";
  R();
};
window.__protoApplyRoutesPage = (page) => {
  if (page?.partnerSection !== "routes" || !page.routesView) return;
  if (i.role !== page.partnerRole || i.screen !== "cabinet" || !(routesRoleOn() || routesEmpOn())) return;
  { const q = new URLSearchParams(location.search); primeRoutesView(careConfig().key, page.routesView, { stage: q.get("rt_stage") || "", calc: q.get("rt_calc") || "", trPay: q.get("rt_tr_pay") || "" }); }
  i.page = "routes";
  R();
};
/* Страницы 193–198: кабинет монтажника. Остальные страницы специалиста возвращают режим «ремонт под ключ». */
window.__protoApplyOrdersPage = (page) => {
  if (page?.partnerRole !== "specialist" || i.role !== "specialist" || i.screen !== "cabinet" || k()) return;
  /* Страницы 218–220: кабинет по специализации. Остальные страницы специалиста возвращают кабинет по типу специалиста. */
  if (page.cabCode) { if (cabNow()?.v.id !== page.cabCode) applyCabSpec(cabParamId(page.cabCode)); return; }
  const hadCab = cabSpecOf(careConfig().key);
  if (hadCab) cabSetSpec(careConfig().key, 0);
  const was = ordersOn(careConfig().key);
  if (!page.ordersView && !was) { if (hadCab) R(); return; }
  const pipe = page.ordersView === "pipe";
  primeOrdersView(careConfig().key, pipe ? "home" : page.ordersView || "");
  if (pipe) { setOrdersMode(careConfig().key, ["doors"]); syncRoutesScope(); primeOrdersPipe(careConfig().key); }
  if (page.ordersView) i.page = pipe ? "routes" : "home";
  R();
};
/* Страницы 203–208: служба сервиса. Остальные страницы магазина, компании и сотрудника возвращают кабинет без раздела «Установка». */
window.__protoApplyInstallPage = (page) => {
  if (!page?.partnerRole || i.role !== page.partnerRole || i.screen !== "cabinet") return;
  if (page.installView && i.role === "employee") i.invite = "valid";
  if (!installRole()) return;
  let dropped = false;
  /* Страницы 222, 223, 224, 227: кабинет по специализации. Остальные страницы магазина и компании возвращают общий кабинет. */
  if (leadRole()) {
    if (page.cabCode) { if (cabNow()?.v.id !== page.cabCode) applyLeadCab(cabParamId(page.cabCode)); return; }
    if (cabNow()) { applyLeadCab("", true); dropped = true; }
  }
  const key = careConfig().key, was = installOn(key) || i.page === "install";
  if (!page.installView && !was) { if (dropped) R(); return; }
  primeInstall(key, page.installView || "");
  if (page.installView) i.page = "install";
  else if (i.page === "install") i.page = "home";
  R();
};
window.__protoApplyClientAppealsPage = (page) => {
  if (!page?.partnerRole || page.partnerSection !== "clients" || !page.clientAppealsView) return;
  if (i.role !== page.partnerRole || i.screen !== "cabinet") return;
  const cfg = clientAppealsConfig();
  if (leadRole()) setDeskTab(careConfig().key, "");
  if (page.partnerRole === "agent") {
    if (page.clientAppealsView === "observer-partner" || page.clientAppealsView === "observer-client") {
      primeClientAppealsView(cfg, page.clientAppealsView);
    } else {
      primeAgentObserverClientsFlow(cfg);
    }
    R();
    return;
  }
  if (page.clientAppealsView === "scan") primeClientAppealsScan(cfg);
  else primeClientAppealsView(cfg, page.clientAppealsView);
  R();
};

function clientAppealsConfig() {
  return {
    key: `${i.role}:${i.role === "employee" ? employeeEmployerRole() || Y : "self"}`,
    role: i.role,
    icon: D,
    deskTabs: leadDesk() || empDesk(),
    /* Общий кабинет магазина и компании: заявки с сайта и от мастеров приходят в «Обращения» со своим источником.
       Сотруднику их открывает право «Заявки», остальные обращения — право «Клиенты». */
    ...(leadDesk() || empDesk() ? {
      requests: () => (emptyStateActive("goods") ? [] : productCatalogRequestBriefs(careConfig().key)),
      originAllow: (origin) => !k() || i.permissions.has(origin === "site" || origin === "master" ? "requests" : "clients"),
      openRequest: (id) => { const key = careConfig().key; productCatalogOpenRequest(key, id); setDeskTab(key, "requests"); R(); window.scrollTo(0, 0); },
      calcBlock: (appeal) => (leadQuotesOn() ? calcClientBlock(careConfig().key, appeal.clientName, { empty: emptyStateActive("calc"),
        picker: calcPickerHtml({ icon: D, calcs: calcHubPicks(careConfig().key, calcHubDefaults()), accent: true, tid: "ca-calc", label: "Посчитать", fresh: true, client: appeal.clientName, src: appeal.origin || (appeal.manualEntry ? "manual" : "cert") }) }) : ""),
    } : {}),
    routesBlock: (clientName) => (routesRoleOn() && !emptyStateActive("routes") ? routesClientBlock(careConfig(), clientName) : ""),
    readOnly: k() && !O("clients"),
    employeeAssignedScope: () => (k() ? i.scope : "all"),
    onProtoStandalone: (pageN, extra = {}) => {
      if (R2_REPAIR_OBJECT_PAGES.has(pageN) && prototypeRelease() !== 2) {
        U("Страницы 141 и 142 доступны в релизе R2 через «Объекты и поручения».", "info");
        return;
      }
      if (!standaloneCanOpen(pageN)) {
        U("Раздел недоступен для этой роли в демо.", "info");
        return;
      }
      const embedCtx = extra.embedCtx || buildClientAppealsStandaloneEmbedCtx(pageN, clientAppealsConfig());
      if (embedCtx?.observerUnavailable || embedCtx?.assignmentUnavailable || embedCtx?.missingRepairObject) {
        U(embedCtx.naMessage || "Раздел недоступен в этом контексте.", "info");
        return;
      }
      if (R2_REPAIR_OBJECT_PAGES.has(pageN) && !embedCtx?.guestHash) {
        U("Нет контекста объекта. Выберите объект в «Объекты и поручения».", "info");
        return;
      }
      const cfg = clientAppealsConfig();
      ensureStandaloneHost().openStandalone(pageN, {
        returnCtx: {
          page: i.page,
          role: i.role,
          source: "client-appeals",
          pageN,
          restoreRepair:
            extra.returnSnapshot ||
            (embedCtx.r2Repair ? snapshotClientAppealsRepairState(cfg) : null),
        },
        embedCtx,
      });
    },
    scanEntry: i.page === "scanner",
    exitScannerEntry: () => {
      resetClientAppealsNav(clientAppealsConfig());
      i.page = "home";
      i.notice = "";
      R();
    },
    onScanNavList: () => {
      if (i.page === "scanner") {
        i.page = "clients";
        R();
      }
    },
    profile: () => ({ ...(k() ? Oe() : ie()), dict: Le }),
    openProfile: () => {
      i.page = "profile";
      R();
    },
    openProfileForPayCategories: () => {
      const role = i.role;
      Ge.selectTab("basics");
      i.page = "profile";
      if (["store", "company", "specialist"].includes(role)) {
        primeProfileWizardPayCategories({
          role,
          data: ie(),
          directions: Le,
          userId: sa,
          save: saveProfilePatch,
          refresh: R,
        });
        i.notice =
          "Отметьте категории и нажмите «Сохранить категории», затем «Вернуться к оформлению покупки».";
      } else {
        i.notice =
          "После настройки категорий нажмите «Вернуться к оформлению покупки» в подсказке выше.";
      }
      R();
      if (["store", "company", "specialist"].includes(role)) {
        focusProfileWizardActivityStep(role);
      }
    },
  };
}
function Ia() {
  syncWorkMode();
  syncRoutesScope();
  let e = Te();
  if (i.page === "links" && qe()) {
    i.page = "profile";
    Ge.selectTab("team");
  }
  if (prototypeRelease() !== 2 && R2_NAV_KEYS.has(i.page)) {
    i.page = "home";
    if (!i.notice) {
      i.notice =
        "Закупки и «Забота RemCard» — только в релизе 2. Выберите R2 в панели макета.";
    }
  }
  /* Общий кабинет магазина и компании: заявки живут в «Клиентах». Каталог, открытый на заявках (ссылка с сайта, возврат из калькулятора дверей), ведёт туда. */
  if (i.page === "goods" && leadDesk() && !emptyStateActive("goods") && productCatalogTakeRequests(careConfig().key)) {
    setDeskTab(careConfig().key, "requests");
    i.page = "clients";
  }
  return (
    e.includes(i.page) || (i.page === "install" && installRole() && !k()) || (i.page = "home"),
    `<div class="shell"><aside class="sidebar"><div class="workspace"><span class="eyebrow">${k() ? "Рабочее пространство" : "Ваше пространство"}</span><strong>${k() ? (J() ? r($e()) : "Ожидает приглашения") : ["store", "company"].includes(i.role) ? r($e()) : r(ke())}</strong><small>${k() ? (J() ? Se[i.preset].name : "Сотрудник") : ot()}</small></div><nav aria-label="Рабочие разделы">${pa(e)}</nav><div class="bottom"><small>Основное под рукой.<br>Дополнительные разделы в \xABЕщё\xBB.</small></div></aside><main id="main" class="content" tabindex="-1"><div class="page-header">${cabOverlay() && ["routes", "clients"].includes(i.page) ? cabBack(careConfig().key, cabOverlay(), i.page, emptyStateActive("routes")) : ""}${["clients", "scanner"].includes(i.page) && !leadClientsOwnTitle() && !cabClientsHead() ? clientAppealsSubpageBack(clientAppealsConfig()) : ""}<div><span class="eyebrow">${k() ? (J() ? r($e()) : "Вход в команду") : ot()}</span><h1>${i.page === "home" ? (k() ? "Ваш рабочий день" : i.role === "agent" ? "Сертификаты" : i.role === "specialist" ? (cabOverlay() ? cabTitle(cabOverlay(), "home", ke()) : ordersHome() ? ordersTitle(ordersConfig()) : routesHomeHello(careConfig())) : leadCab() ? ordersTitle(ordersConfig()) : cabOverlay() ? cabTitle(cabOverlay(), "home", ke()) : "Ваш кабинет") : (i.page === "routes" && cabOverlay()) || cabClientsHead() ? cabTitle(cabOverlay(), i.page, "", careConfig().key, emptyStateActive("routes")) : i.page === "doorcalc" || i.page === "install" || (i.page === "routes" && doorMaster()) ? ordersTitle(ordersConfig()) : i.page === "care" ? "Забота RemCard" : i.page === "procurement" ? "Закупки" : leadClientsOwnTitle() ? "Клиенты" : ["clients", "scanner"].includes(i.page) ? `${clientAppealsPageTitle(clientAppealsConfig())}${clientAppealsHeaderPill(clientAppealsConfig()) ? `<span class="ca-title-pill">${clientAppealsHeaderPill(clientAppealsConfig())}</span>` : ""}` : rt(i.page)}</h1><p class="muted">${(["home", "routes"].includes(i.page) && cabOverlay()) || cabClientsHead() ? r(cabMuted(careConfig().key, cabOverlay(), i.page, emptyStateActive("routes"))) : i.page === "calc" ? "Расчёт для клиента, закупка и прибыль — в одном месте." : i.page === "install" || (i.page === "home" && leadCab()) ? ordersMuted(ordersConfig()) : i.page === "care" ? "Сервисы для клиентов и консалтинг для вас." : i.page === "procurement" ? "Поставщики, свободные ниши и заказы для вашего бизнеса." : i.page === "goods" ? (leadDesk() ? "Ваши товары на сайте RemCard." : "Ваши товары на сайте RemCard и заявки клиентов.") : leadClientsOwnTitle() ? "Обращения с сайта, от мастеров, по сертификатам и добавленные вручную." : i.page === "routes" ? (doorMaster() ? ordersMuted(ordersConfig()) : routesOwnIds() ? "Ваши этапы в проектах: задачи, расчёты и деньги." : "Ремонт объекта от старта до финиша: этапы, расчёты, команда и деньги.") : ["clients", "scanner"].includes(i.page) ? clientAppealsPageMuted(clientAppealsConfig()) : k() ? (J() ? Se[i.preset].name : "Остался один шаг до работы в команде") : i.role === "agent" ? "Рекомендуйте. Делитесь. Получайте бонусы." : ((i.page === "home" && ordersHome()) || (i.page === "doorcalc" && ordersActive())) ? ordersMuted(ordersConfig()) : i.page === "home" && i.role === "specialist" ? routesHomeDay() : "Начните с того, что нужно вам сегодня."}</p></div>${emptyHeaderPill(emptyStates_page()) || '<span class="pill">Демо</span>'}</div>${cabMainAction()}${ka()}${i.notice ? `<p class="notice accent" role="status" style="margin-bottom:24px">${r(i.notice)}</p>` : ""}${La()}</main></div>`
  );
}
function Ea() {
  let e =
    k() && Y === "store"
      ? [["all", "Магазин \xB7 1 филиал"]]
      : [
          ["all", "6 филиалов и головной офис"],
          ["some", "2 филиала"],
          ["one", "1 филиал"],
          ["office", "Только головной офис"],
        ];
  return `<details class="review-details" ${i.reviewOpen ? "open" : ""} id="review"><summary>Панель макета: проверить права сотрудника и состояния приглашения</summary><div class="notice" style="margin-top:16px">Это инструменты проверки прототипа, не элементы регистрации сотрудника. В рабочем кабинете сотрудник не сможет менять себе права.</div><div class="review-grid"><div class="stack"><label class="field">Пример должности<select data-control="preset" data-testid="employee-preset">${Object.entries(
    Se,
  )
    .map(
      ([t, a]) =>
        `<option value="${t}" ${i.preset === t ? "selected" : ""}>${a.name}</option>`,
    )
    .join(
      "",
    )}</select></label><label class="field">Состояние приглашения<select data-control="invite" data-testid="invite-state">${[
    ["valid", "Действующее"],
    ["none", "Нет приглашения"],
    ["expired", "Истекло"],
    ["revoked", "Отозвано"],
  ]
    .map(
      ([t, a]) =>
        `<option value="${t}" ${i.invite === t ? "selected" : ""}>${a}</option>`,
    )
    .join(
      "",
    )}</select></label><label class="field">Назначенная область<select data-control="scope" data-testid="assigned-scope">${e.map(([t, a]) => `<option value="${t}" ${i.scope === t ? "selected" : ""}>${a}</option>`).join("")}</select></label></div><div class="review-perms"><h3>Права независимы от названия должности</h3><div class="permissions" style="margin-top:16px">${Object.entries(
    ht,
  )
    .filter(([t]) => staffRightAllowed(employeeEmployerRole() || Y, t))
    .map(
      ([t, a]) =>
        `<label class="check"><input type="checkbox" data-permission="${t}" data-testid="permission-${t}" ${i.permissions.has(t) ? "checked" : ""}>${a}</label>`,
    )
    .join(
      "",
    )}</div><small>Право выплаты включает просмотр взаиморасчётов. Выключение просмотра снимает оба права выплаты.</small></div></div></details>`;
}
function Ut(e, t) {
  if (e === "clients" && ["agent", "store"].includes(i.role)) {
    let a = bt(t),
      s = i.role === "agent",
      n = a.at(-1);
    return {
      name: t.name,
      detail: s
        ? `${Ce(_e(t.id).length, ["сертификат", "сертификата", "сертификатов"])} \xB7 ваш бонус ${pe(He(t))}`
        : n
          ? `Последняя покупка ${n.date} \xB7 ${pe(n.amount)} \xB7 ${n.sourceName || "Источник не указан"}`
          : "Покупок у вас пока нет",
      status: a.length ? "Есть покупки" : "Пока без покупок",
      caption: t.need || t.city || "",
      search: [
        t.phone,
        t.email,
        t.city,
        t.note,
        ...a.map((l) => l.sourceName || l.partner),
      ].join(" "),
    };
  }
  return e === "clients"
    ? {
        name: t.name,
        detail:
          [t.city, t.need].filter(Boolean).join(" \xB7 ") ||
          "Добавьте задачу в карточке",
        status: t.purchases.length ? "Есть покупки" : "Без покупок",
        caption: Ce(_e(t.id).length, [
          "сертификат",
          "сертификата",
          "сертификатов",
        ]),
        search: [t.phone, t.email, t.note].join(" "),
      }
    : e === "partners"
      ? {
          name: partnerDisplayName(t),
          detail: [t.city, ...t.topics].join(" \xB7 "),
          status: coop.decoratePartnerStatus(
            t,
            t.archived ? "В архиве" : t.ready ? "Активно" : "Ожидает ответа",
          ),
          caption: ee[t.type].label,
          search: partnerIdentitySearch(t),
        }
      : {
          name: t.name,
          detail: [t.partner, t.category].filter(Boolean).join(" \xB7 "),
          status: t.hasOperations ? "Есть покупки" : kt(t),
          caption:
            e === "certificates"
              ? [t.displayCode, t.createdAt].filter(Boolean).join(" · ")
              : wt(t),
          search: t.clientId ? he(t.clientId)?.name : "",
        };
}
function nt(e, t, a) {
  return k() &&
    !(e === "partners"
      ? O("terms")
      : e === "invitations"
        ? t.kind === "employee"
          ? qe()
          : ue()
        : O("clients"))
    ? "Нет права на это действие. Обратитесь к управляющему."
    : e === "partners" && ["delete", "disable"].includes(a)
      ? "Партнёрство нельзя удалить из списка. Используйте архив."
      : a === "delete" &&
          e === "clients" &&
          (t.purchases.length || i.records.some((s) => s.clientId === t.id))
        ? "Есть покупки или связанные сертификаты. Доступен архив, история сохраняется."
        : ["delete", "disable"].includes(a) && t.hasOperations
          ? "Есть покупки или обязательства. Используйте архив."
          : a === "disable" && (t.negotiation === "accepted" || t.accepted)
            ? "Приглашение уже принято. Управляйте сотрудничеством или сотрудником отдельно."
            : "";
}
function Ma() {
  if (ge && (!he(ge) || he(ge).archived)) ge = null;
  let e = window.scrollY,
    t = [...z.querySelectorAll("details[open]")]
      .filter((a) => a.id || a.classList.contains("agent-invites"))
      .map((a) => (a.id ? "#" + a.id : ".agent-invites"));
  (R(),
    t.forEach((a) => {
      let s = z.querySelector(a);
      s && (s.open = !0);
    }),
    window.scrollTo(0, e));
}
function Aa(e) {
  let t =
    e === "clients"
      ? ne
      : e === "certificates"
        ? i.records
        : e === "invitations"
          ? i.invitations
          : P;
  if (!t.some((a) => a.id.startsWith("bulk-" + e + "-")))
    for (let a = 1; a <= 80; a++) {
      let s = String(a).padStart(2, "0"),
        n = `bulk-${e}-${s}`,
        l = { id: n, demoFailOnce: a === 80, createdAt: "13.10.2026" };
      if (
        (e === "clients" &&
          t.push({
            ...l,
            name: `Клиент ${s} \xB7 демо`,
            city: a % 2 ? "Краснодар" : "Анапа",
            need: a % 2 ? "Ремонт квартиры" : "Двери для дома",
            phone: "",
            email: "",
            note: "Вымышленная запись для проверки макета.",
            purchases:
              a === 1 && i.role !== "agent"
                ? [
                    {
                      id: "bulk-purchase",
                      date: "13.10.2026",
                      partner:
                        i.role === "store"
                          ? "Ваш магазин \xB7 демо"
                          : "Дом материалов",
                      ownStore: i.role === "store",
                      sourceName: "Самостоятельное обращение",
                      description: "Покупка \xB7 демо",
                      amount: 1e3,
                      status: "Подтверждена \xB7 демо",
                    },
                  ]
                : [],
          }),
        e === "certificates" &&
          t.push({
            ...l,
            kind: "certificate",
            ...newCertificateIdentity(),
            name: `Сертификат ${s} \xB7 демо`,
            partner: "Дом материалов",
            category: a % 2 ? "Двери" : "Напольные покрытия",
            usageMode: "once_per_partner",
            hasOperations: a === 1,
            terms: [
              {
                partnerId: "materials",
                partnerName: "Дом материалов",
                categoryId: a % 2 ? "doors" : "floor",
                categoryName: a % 2 ? "Двери" : "Напольные покрытия",
                limit: a % 2 ? 10 : 15,
                discount: 5,
                bonus: a % 2 ? 5 : 10,
              },
            ],
          }),
        e === "invitations")
      ) {
        let o = qe() && (!ue() || a % 2 === 0);
        t.push({
          ...l,
          kind: o ? "employee" : "partner",
          name: `Приглашение ${s} \xB7 демо`,
          partner: o ? `Сотрудник ${s} \xB7 демо` : `Демопартнёр ${s}`,
          category: o
            ? "Менеджер по продажам"
            : "Сотрудничество по сертификатам",
          negotiation: !o && a === 1 ? "accepted" : "waiting",
          accepted: o && a === 2,
          finalTerms: !o && a === 1 ? [{ name: "Двери", limit: 10 }] : void 0,
        });
      }
      if (e === "partners") {
        let o = [
          {
            id: n + "-doors",
            name: "Двери",
            limit: 10,
          },
        ];
        (t.push({
          ...l,
          name: `Партнёр ${s} \xB7 демо`,
          city: a % 2 ? "Краснодар" : "Анапа",
          type: "store",
          topics: ["Двери"],
          products: ["doors"], services: [], stages: ["L1-9"],
          ready: !0,
          categories: o,
          generalTerms: [{ name: "Двери", limit: 10 }],
        }),
          G.push({
            id: n,
            name: `Партнёр ${s} \xB7 демо`,
            city: a % 2 ? "Краснодар" : "Анапа",
            categories: o,
          }));
      }
    }
}
function Oa(e, t, a) {
  if (e === "clients") {
    ((ge = t.id), (i.page = "clients"), (i.notice = ""), T());
    return;
  }
  if (e !== "partners") {
    Ne(t.id);
    return;
  }
  if (t.ready) {
    openPartnerCooperationEmbed(t, a);
    coop.onPartnerOpened?.(t.id);
    return;
  }
  let s = i.invitations.find(
      (l) =>
        l.targetId === t.id &&
        !l.deleted &&
        !l.disabled &&
        l.negotiation !== "accepted",
    ),
    n = G.find((l) => l.id === t.id);
  E(
    t.name,
    `${coop.counterpartyProfileHtml(t)}<p class="muted">${r(t.city)} \xB7 ${r(t.topics.join(", "))}</p><span class="pill">${r(coop.decoratePartnerStatus(t, t.ready ? "Условия согласованы" : "Ожидает ответа"))}</span>${n ? `<section class="stack"><h3>Ваши условия по категориям</h3>${(t.ready ? coop.ensure(t.id).agreed : n.categories).map((l) => `<div class="term-summary"><strong>${r(l.name)}</strong><span>Скидка + бонус: <b>${l.limit}%</b></span></div>`).join("")}<small>Общий процент распределяется при создании сертификата.</small></section>` : s ? d("Посмотреть приглашение", `link-open:${s.id}`) : ""}${t.ready ? coop.cardBlockHtml(t) : ""}${t.partnershipNote ? `<section class="stack" data-testid="partner-detail-note"><p class="section-title">Комментарий</p><p class="meta-block">${r(t.partnershipNote)}</p></section>` : ""}${qt(t)}${O("clients") && t.ready && !coop.isPaused(t.id) ? d("Создать сертификат", "action:recommend", "primary") : ""}${t.ready && coop.isPaused(t.id) ? '<p class="notice">Партнёр на паузе: новый сертификат недоступен. Старые записи и ссылки просмотра сохраняются.</p>' : ""}<p class="small" data-testid="counterparty-archive-pause-note">Архив в списке скрывает запись, но не меняет условия и не заменяет паузу сотрудничества. Пауза останавливает новые рекомендации; архив — только ваш список.</p>`,
  );
  se.querySelector(".dialog-body").insertAdjacentHTML("beforeend", `<div class="record-card-actions">${recordActionToolbar("partners", t, a, k() && !O("terms"), false, false)}</div>`);
  if (!k() || O("ledger"))
    se.querySelector(".dialog-body").insertAdjacentHTML("beforeend", settlementPartnerSummary({ role: i.role, employerRole: () => employeeEmployerRole() || (k() && J() ? Y : null) }, t.id) + d("Взаиморасчёты с партнёром", `partner-ledger:${t.id}`, "primary"));
  be({ icons: ve });
  coop.onPartnerOpened?.(t.id);
}
var emptyStates = createEmptyStates({ refresh: () => T() });
var emptyStates_page = () => (i.page === "links" && qe() ? "team" : i.page);
var Ge = xt({
    escape: r,
    role: () => i.role,
    data: ie,
    organizationBranches: () =>
      i.role === "store" ? ye.slice(0, 1) : i.role === "company" ? ye : [],
    branchContext: () =>
      ["store", "company"].includes(i.role)
        ? `<label class="production-branch-context">Текущий рабочий филиал<select data-control="branch" aria-label="Текущий рабочий филиал">${(i.role === "store" ? ye.slice(0, 1) : ye).map((e, t) => `<option value="${t}" ${t === (i.role === "store" ? 0 : i.branch) ? "selected" : ""}>${r(ie().organization || ot())} \xB7 ${r(e)}</option>`).join("")}</select></label>`
        : "",
    userId: () => sa,
    save: saveProfilePatch,
    refresh: R,
    notice: (e) => {
      i.notice = e;
    },
    modal: E,
    close: _,
    accessReady: () => !k() || J(),
    requestAccess: () =>
      E(
        "Доступ к организации",
        "<p>Попросите владельца или управляющего прислать действующее приглашение. При истёкшем или отозванном приглашении нужна новая ссылка.</p><small>Самостоятельное заполнение должности или профиля не даёт прав организации.</small>",
      ),
    work: () => {
      ((i.page = "home"), (i.notice = ""), T());
    },
    workActions: () =>
      k()
        ? d("Открыть рабочие разделы", "nav:home", "primary")
        : d("Найти партнёра", "partner-hub", "primary") +
          d("Создать сертификат", "action:recommend"),
    teamAction: () =>
      d("Посмотреть пример приглашения", "action:team", "primary"),
    staffContext: () =>
      `<section class="panel stack" data-testid="staff-employer-profile"><span class="eyebrow">Из профиля работодателя \xB7 только просмотр</span><h2>Ваша работа в команде</h2>${
        J()
          ? `<dl class="staff-employer-facts"><div><dt>Организация</dt><dd>${r($e())}</dd></div><div><dt>Город</dt><dd>${r(Oe().city || "Не указан организацией")}</dd></div><div><dt>Ваша должность</dt><dd>${r(Se[i.preset].name)}</dd></div><div><dt>Область доступа</dt><dd>${r(St())}</dd></div><div><dt>Текущий филиал</dt><dd>${r(me()[i.branch] || (we() ? "Головной офис" : "Не назначен"))}</dd></div></dl><p class="small">Название, город и рабочие контакты берутся из профиля ${Y === "store" ? "магазина" : "компании"}. Должность и права назначаются сотруднику отдельно. Повторно заполнять профиль работодателя не нужно.</p><details class="optional"><summary>Об организации</summary><div class="stack"><p>Контакт для сотрудничества: ${r(Oe().contactPerson || "Не указан")}</p><p>Телефон: ${r(Oe().contactPhone || "Не указан")}</p><p>Email: ${r(Oe().contactEmail || "Не указан")}</p><div class="direction-chips">${
              Ie(Oe())
                .map((e) => `<span class="direction-chip">${r(e)}</span>`)
                .join("") ||
              '<span class="small">Направления пока не заполнены организацией.</span>'
            }</div></div></details><details class="optional"><summary>Доступные подразделения (${me().length}${we() ? " + офис" : ""})</summary><ul>${we() ? "<li>Головной офис</li>" : ""}${me()
              .map((e) => `<li>${r(e)}</li>`)
              .join(
                "",
              )}</ul><small>Только назначенные подразделения, а не вся сеть по умолчанию.</small></details><details class="optional" data-testid="my-permissions"><summary>Ваши разрешения</summary><ul>${
              [...i.permissions]
                .filter(O)
                .map((e) => `<li>${r(ht[e])}</li>`)
                .join("") || "<li>Права пока не назначены</li>"
            }</ul></details>${d("Попросить изменить доступ", "ask-access")}<small>В демо изменения сохранённых рабочих данных в сценарии \xAB${Y === "store" ? "Магазин" : "Компания"}\xBB отражаются здесь. Каталог работодателя и его личные данные не копируются в профиль сотрудника.</small>`
          : `<p class="notice">${i.invite === "expired" ? "Срок приглашения истёк." : i.invite === "revoked" ? "Приглашение отозвано." : "Нет действующего приглашения."} Данные работодателя доступны только после принятия действующего приглашения.</p>${d("Как получить доступ", "ask-access")}`
      }</section>`,
  }),
  ce = Lt({
    escape: r,
    describe: Ut,
    canApply: nt,
    seed: Aa,
    afterPaint: () => be({ icons: ve }),
    modal: E,
    closeModal: () => {
      se.open && _();
    },
    refresh: Ma,
    open: Oa,
    rowActions: recordActionToolbar,
    itemAction: openRecordUtility,
    card: (e, t, a, readOnly) => {
    const toolbar = recordActionToolbar(e, t, a, readOnly, e === "partners");
      if (e === "certificates" || e === "invitations") return ua(t, toolbar);
      let s = Ut(e, t);
      if (e === "partners") return `<article class="link-card pr-partner-card"><header>${partnerListIdentity(t,a,s.caption)}${partnerListStatus(t,a,s.status)}</header>${partnerIncomingDetail(e,t)}<div class="record-card-actions">${toolbar}</div></article>`;
      return `<article class="link-card"><span class="pill">${r(s.status)}</span><button class="card-title" data-coll-key="${r(a)}" data-coll-open="${r(t.id)}">${r(s.name)}</button><p>${r(s.detail)}</p><small>${r(s.caption)}</small><div class="record-card-actions">${toolbar}</div></article>`;
    },
  });
// Presentation copy from the accepted production routes. No access rules changed.
function applyPublishedCabinetCopy() {
  if (i.screen !== "cabinet") return;
  const header = z.querySelector(".page-header");
  const muted = header?.querySelector(".muted");
  if (header && i.page === "partners" && ue()) {
    header.classList.add("with-invite-preview");
    const pill = header.querySelector(":scope > .pill");
    const entry = document.createElement("div");
    entry.className = "invite-preview-entry";
    entry.innerHTML = d(`${D("link")} Ссылки-приглашения`, "open-invitations-preview", "ghost invite-preview-trigger", 'data-testid="open-invitations-preview"');
    if (pill) entry.append(pill);
    header.append(entry);
  }
  if (muted && i.page === "wallet") {
    muted.textContent = ["store", "company"].includes(i.role)
      ? "Взаиморасчёты с партнёрами в обоих направлениях, реквизиты для выплат и фиксация уже произведённых выплат."
      : i.role === "agent"
        ? "Входящие обязательства партнёров и реквизиты для получения оплаты."
        : "Взаиморасчёты с партнёрами в обоих направлениях и реквизиты для выплат.";
  }
  if (muted && i.page === "scanner") {
    muted.textContent = "Сканируйте QR или введите код, проверьте документ и подтвердите покупку.";
  }
  if (muted && i.role === "agent" && i.page === "home") {
    muted.textContent = "Рекомендуйте. Делитесь ссылками.";
  }
  if (i.page === "clients") {
    const pill = header?.querySelector(":scope > .pill");
    if (pill) pill.textContent = "Прототип · Клиенты";
  }
  const footer = z.querySelector(".sidebar .bottom small");
  if (footer) footer.innerHTML = "RemCard PROF<br>Партнёрство начинается с доверия";
}
function R() {
  const linkedPage = Number(new URLSearchParams(location.search).get("proto_standalone")) || null;
  if (i.screen === "cabinet" && i.page === "clients" &&
      (!linkedPage || [79, 88, 97, 106].includes(linkedPage))) {
    prepareClientsIntro();
  }
  if (
    ((document.documentElement.dataset.theme = i.theme),
    (z.innerHTML =
      va() +
      (i.screen === "signed-out"
        ? renderSignedOut({ all: i.lastExitScope === "all", icon: D })
        : isEntryScreen(i.screen) ? renderEntry(i.screen, { directions: Le, role: i.role, roleLabel: ot(), name: ie().name || "", draft: ie(), employeeInvited: i.invite === "valid", employerName: $e(), escape: r })
        : i.screen === "choose" ? ba() : i.screen === "form" ? wa() : Ia()) +
      Ea()),
    z.classList.toggle(
      "has-production-profile",
      i.screen === "cabinet" && i.page === "profile",
    ),
    applyPublishedCabinetCopy(),
    ma(),
    ce.hydrate(),
    hydrateMobileNavigation({
      defaults: cabNow() ? cabNow().v.nav : specCabinet() ? SPEC_NAV_MAIN : leadDesk() ? LEAD_NAV_MAIN : installActive() ? ["home", "install", "scanner", k() ? "clients" : "wallet", "clients", "partners", "profile"] : null,
      openDialog: E,
      closeDialog: _,
      icon: D,
      contextKey: `${i.role}:${i.role === "employee" ? employeeEmployerRole() || Y : "self"}${specCabinet() ? ":spec" : ordersActive() ? ":orders" : ""}${installActive() ? ":install" : ""}${cabNow() ? `:${cabNow().v.id}` : ""}`,
      refresh: R,
      report: (message) => U(message, "success"),
    }),
    hydrateCareServices({ key: () => careConfig().key, refresh: R, notify: (m) => U(m, "success") }),
    hydrateProcurement({ key: () => careConfig().key, refresh: R, notify: (m, t) => U(m, t || "success"), openDialog: E, closeDialog: _ }),
    hydrateProductCatalog({ key: () => careConfig().key, icon: D, refresh: R, notify: (m, t) => U(m, t || "success"), openDialog: E, closeDialog: _,
      /* Дверь выбрана в каталоге для проёма (или выбор отменён): возвращаемся в расчёт дверей на шаг «Двери». */
      pickDone: (res) => { calcHubDoorPick(careConfig().key, res); calcHubConfig().go(); } }),
    hydrateOrders({
      key: () => careConfig().key,
      refresh: R,
      notify: (m) => U(m, "success"),
      openDialog: E,
      closeDialog: _,
      go: (page) => {
        i.page = page;
        i.screen = "cabinet";
        i.notice = "";
      },
      page: () => i.page,
      openRates: () => {
        if (doorMaster()) primeOrdersPipe(careConfig().key, "rates");
        else primeRoutesView(careConfig().key, "rates");
        i.page = "routes";
        i.screen = "cabinet";
        i.notice = "";
        T();
      },
      openPartner: (partnerId) => {
        const partner = P.find((x) => x.id === partnerId);
        if (partner) openPartnerCooperationEmbed(partner, "directory");
      },
      openWallet: (recordId) => {
        installLedger.pendingOpen = recordId || null;
        showWalletSection(i.role, "settlements");
        i.page = "wallet";
        i.screen = "cabinet";
        i.notice = "";
        T();
        window.scrollTo(0, 0);
      },
    }),
    hydrateCab({
      key: () => careConfig().key, cab: cabNow, empty: () => emptyStateActive("routes"), refresh: R, notify: (m) => U(m, "success"),
      openDialog: E, closeDialog: _, openNavEditor: openMobileNavEditor, navLabel: (key) => (cabNow() && key === (cabNow().v.sectionKey || "routes") ? cabNow().v.section : rt(key)),
      go: (page) => { i.page = page; i.screen = "cabinet"; i.notice = ""; T(); },
    }),
    hydrateCalcHub(calcHubConfig()),
    hydrateLeadDesk({
      tab: (id) => (leadDesk() || empDesk()) && leadDeskOpen(id, i.page !== "clients"),
      /* who — клиент из обращения: расчёт сразу записывается на него и помнит источник обращения. */
      calc: (id, fresh, who) => { primeCalcHub(careConfig().key, { calc: id, tab: "calc", fresh: !!fresh, ctx: who?.client ? { kind: "quote", client: who.client, src: who.src || "", fresh: !!fresh } : null }); i.page = "calc"; i.screen = "cabinet"; i.notice = ""; T(); window.scrollTo(0, 0); },
    }),
    hydrateRoutes({
      openCalcHub: (calc, ctx) => { primeCalcHub(careConfig().key, { calc, ctx }); calcHubConfig().go(); },
      key: () => careConfig().key,
      empty: () => emptyStateActive("routes"),
      icon: D,
      refresh: R,
      notify: (m) => U(m, "success"),
      openDialog: E,
      closeDialog: _,
      /* КП → профиль: название и логотип листа берутся из профиля, правка открывается на шаге с логотипом. */
      openProfileBrand: () => {
        const role = i.role;
        Ge.selectTab("basics");
        primeProfileWizardLogo({ role, data: ie(), directions: Le, userId: sa, save: saveProfilePatch, refresh: R });
        i.page = "profile";
        i.screen = "cabinet";
        i.notice = "";
        T();
        focusProfileWizardLogo(role);
      },
      go: () => {
        i.page = "routes";
        i.screen = "cabinet";
        i.notice = "";
        T();
      },
    }),
    hydrateClientAppeals({
      config: () => clientAppealsConfig(),
      refresh: R,
      notify: (m, t) => U(m, t || "success"),
      clearNotice: () => {
        i.notice = "";
        Re();
      },
    }),
    hydrateCabinet({
      role: i.role,
      allowed: k() ? Te().filter((key) => ["bonus", "settlements", "history"].includes(key)) : ["bonus", "settlements", "history"],
      refresh: R,
      canCash: () => O("cash"),
      canTransfer: () => O("transfer"),
      employerRole: () => employeeEmployerRole() || (k() && J() ? Y : null),
      workspaceDisplayName: () => ke(),
      walletBranches: me,
      walletOffice: we,
      walletEmpty: emptyStateActive("wallet"),
      notify: (m, t) => U(m, t || "success"),
    }),
    i.page === "profile" && i.screen === "cabinet")
  ) {
    const payReturnBanner = renderPayProfileReturnBanner(clientAppealsConfig());
    const mainEl = z.querySelector("#main");
    mainEl?.querySelector("[data-pay-profile-return]")?.remove();
    if (payReturnBanner) mainEl?.insertAdjacentHTML("afterbegin", payReturnBanner);
    mainEl?.querySelector("[data-kp-profile-return]")?.remove();
    const kpReturn = routesBrandReturn(careConfig().key);
    if (kpReturn) mainEl?.insertAdjacentHTML("afterbegin", kpReturn);
    hydrateProfileWizards();
    hydrateCatalogWizard(Ge.catalogWizard);
    let a = z.querySelector(".page-header .muted");
    a &&
      (a.textContent = k()
        ? "Личные данные и работа в команде вашей организации."
        : i.role === "agent"
          ? "Рабочие данные для партнёрства и рекомендаций. Заполнение не публикует вас в каталоге RemCard."
          : "Рабочие данные для партнёрства, филиалы, команда и добровольная публикация в каталоге RemCard.");
    let s = z.querySelector(".page-header .eyebrow");
    (s && (s.textContent = k() ? "Профиль сотрудника" : "Профиль партнёра"),
      z.querySelector('#main > .notice[role="status"]')?.remove());
    let n = z.querySelector("#main > .context-bar");
    n && z.querySelector("#profile-tab-panel")?.prepend(n);
    z.querySelector("#main")?.insertAdjacentHTML("beforeend",
      (z.querySelector(".cp-profile-entry") ? "" : certificatePolicyEntry(i.role)) + renderPartnerTypeSettings({ role: i.role }) + renderProfileSessionActions({ icon: D }));
    hydratePartnerTypeSettings({
      role: i.role,
      accountId: sa,
      escape: r,
      openDialog: E,
      closeDialog: _,
      hasUnsavedChanges: () => profileHasUnsavedChanges(i.role),
      apply: (target) => {
        const personal = {};
        for (const key of ["name", "city", "contactPhone", "contactEmail", "contactTelegram", "contactMax"]) {
          if (ie()[key] !== undefined) personal[key] = ie()[key];
        }
        i.drafts[target] = { ...i.drafts[target], ...personal };
        syncProfileIdentity(target, personal);
        i.role = target;
        if (["store", "company"].includes(target)) Y = target;
        i.branch = 0;
        i.page = "profile";
        i.screen = "cabinet";
        R();
        z.querySelector('[data-profile-action="tab"][data-profile-id="overview"]')?.click();
        z.querySelector('[data-testid="partner-type-settings"]')?.scrollIntoView({ block: "nearest" });
        z.querySelector('[data-testid="partner-type-open"]')?.focus({ preventScroll: true });
      },
    });
  }
  if (i.page === "clients" && i.screen === "cabinet") {
    const client = he(ge), header = z.querySelector(".client-header");
    if (client && header) {
      header.querySelector('[data-action^="client-edit:"]')?.remove();
      header.insertAdjacentHTML("beforeend", `<div class="record-card-actions">${recordActionToolbar("clients", client, "clients", k() && !O("clients"))}</div>`);
    }
    const muted = z.querySelector(".page-header .muted");
    if (muted && !leadClientsOwnTitle() && !cabClientsHead()) muted.textContent = clientAppealsPageMuted(clientAppealsConfig());
  }
  hydrateEntry({ root: z, state: i, directions: Le, render: () => {
    if (["store", "company"].includes(i.role)) Y = i.role;
    T();
  }, dialog: E });
  hydrateAccountSession({
    icon: D,
    openDialog: E,
    closeDialog: _,
    signOut: (scope) => {
      if (se.open) _();
      i.lastExitScope = scope;
      i.screen = "signed-out";
      i.notice = "";
      T();
    },
    signIn: () => {
      entryState.returning = true;
      entryState.registering = false;
      i.screen = "entry-login";
      T();
    },
  });
  let e = i.invitations.filter(
      (a) =>
        a.negotiation === "offered" && !a.disabled && !a.deleted && !a.archived,
    ),
    t = z.querySelector(".agent-invites");
  (t &&
    e.length &&
    ((t.open = !0),
    t
      .querySelector("summary")
      .insertAdjacentHTML(
        "beforeend",
        `<span class="pill accent">Предложения: ${e.length}</span>`,
      )),
    z.querySelector("#review")?.addEventListener("toggle", (a) => {
      i.reviewOpen = a.target.open;
    }),
    be({ icons: ve }));
  standaloneHost?.afterCabinetRender?.();
  syncCabinetAddress();
  syncSpecAddress();
  syncCabAddress();
}
/* Адрес кабинета следует за открытым разделом. Кабинет открывают по ссылке с параметрами (open, or_view, rt_view и т. д.):
   так возвращает калькулятор дверей и так работает оглавление страниц. Раньше адрес оставался прежним, когда пользователь
   переходил в другой раздел, и обновление страницы возвращало на экран из ссылки (например, «Расчёт» после калькулятора).
   Пока раздел тот же, адрес не меняется; при переходе в другой раздел адрес описывает уже его. */
const ADDRESS_LINK_PARAMS = ["ch_calc", "ch_tab", "ch_view", "ch_demo", "ch_ask", "or_view", "or_id", "or_calc", "or_host", "in_view", "rt_view", "rt_stage", "rt_calc", "rt_tr_pay", "inst", "w_open", "proto_page", "door_order", "door_sent", "policy_tab", "q_calc", "or_tab"];
let cabinetAddress = null;
const cabinetAddressKey = () => `${i.role}|${i.page}`;
function syncSpecAddress() {
  if (cabinetAddress === null || i.screen !== "cabinet" || i.role !== "specialist" || k()) return;
  const q = new URLSearchParams(location.search);
  if (!q.has("spec") || q.has("proto_standalone") || q.get("cabinet_embed") === "1") return;
  const now = specTypeValue(ordersModeIds(careConfig().key) || []);
  if (!now || q.get("spec") === now) return;
  q.set("spec", now);
  history.replaceState(history.state, "", `${location.pathname}?${q}${location.hash}`);
}
/* Специализация в адресе: параметр cab (код варианта или номер специальности). */
function syncCabAddress() {
  if (cabinetAddress === null || i.screen !== "cabinet") return;
  const q = new URLSearchParams(location.search);
  if (q.has("proto_standalone") || q.get("cabinet_embed") === "1") return;
  const id = i.role === "specialist" && !k() ? cabSpecOf(careConfig().key) : leadRole() ? cabNow()?.id || 0 : 0;
  if ((id || 0) === cabParamId(q.get("cab"))) return;
  if (id) q.set("cab", id); else q.delete("cab");
  q.delete("proto_page"); /* номер страницы относился к прежнему варианту */
  history.replaceState(history.state, "", `${location.pathname}?${q}${location.hash}`);
}
function syncCabinetAddress() {
  if (cabinetAddress === null || i.screen !== "cabinet" || cabinetAddress === cabinetAddressKey()) return;
  const q = new URLSearchParams(location.search);
  if (q.has("proto_standalone") || q.get("cabinet_embed") === "1") return;
  ADDRESS_LINK_PARAMS.forEach((name) => q.delete(name));
  q.set("role", i.role);
  if (i.role !== "specialist" || k()) q.delete("spec");
  if (i.page === "home" && ordersActive()) {
    q.set("open", "orders");
  } else {
    q.set("open", i.page);
    if (ordersActive() || (installActive() && i.page !== "install")) q.set("inst", "1");
  }
  history.replaceState(history.state, "", `${location.pathname}?${q}${location.hash}`);
  cabinetAddress = cabinetAddressKey();
}
document.addEventListener("keydown", (e) => Ge.keydown(e));
document.addEventListener("remcard:mobile-icons", () => be({ icons: ve }));
function ct() {
  let e = document.querySelector("#registration-form");
  if (e) {
    let t = new FormData(e);
    i.drafts[i.role] = {
      ...ie(),
      ...Object.fromEntries(t),
      consent: entryState.accepted || t.has("consent"),
    };
  }
}
function T() {
  (R(),
    document.querySelector("#main")?.focus({ preventScroll: !0 }),
    window.scrollTo(0, 0));
}
function E(e, t) {
  se.classList.remove("hub-wide", "ch-wide", "pr-invite-dialog", "site-cooperation-dialog", "prospect-dialog", "pp-wide", "dp-dialog", "cp-policy-dialog", "invite-preview-dialog");
  ((i.returnFocus = document.activeElement),
    (se.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${r(e)}</h2>${d(D("x"), "close-dialog", "icon", 'aria-label="Закрыть"')}</div><div class="dialog-body">${t}</div>`),
    be({ icons: ve }),
    se.showModal(),
    (se.scrollTop = 0));
  hydrateCertificateCard(se);
  coop?.afterModalOpen?.();
}
function openPrototypeInvitations() {
  if (i.screen !== "cabinet" || !ue()) return;
  E("Ссылки-приглашения", '<remcard-invitations-preview></remcard-invitations-preview>');
  i.returnFocus = z.querySelector('[data-testid="open-invitations-preview"]') || i.returnFocus;
  se.classList.add("invite-preview-dialog");
  const externalLinks = i.invitations.filter(item => item.kind === "partner" && !item.targetId && lt(item));
  const displayTypes = { store: "Магазин", company: "Компания", specialist: "Специалист", agent: "Агент" };
  se.querySelector("remcard-invitations-preview").setCabinetRows({
    role: i.role,
    rows: externalLinks.slice().reverse().map(item => {
      const directoryMatch = P.find(partner => partner.name.trim().toLocaleLowerCase("ru") === item.partner?.trim().toLocaleLowerCase("ru"));
      return {
        id: item.id,
        cabinet: true,
        recipient: item.partner,
        name: item.name || item.partner,
        type: displayTypes[item.recipientType || directoryMatch?.type],
        author: item.inviterName || Ue(),
        date: item.createdAt,
        note: item.invitationMessage || `Приглашаю к сотрудничеству в RemCard: ${item.category}.`,
        url: `https://remcard.example/invite/DEMO-${item.id}`,
        terms: [],
        termsNote: item.proposedTerms,
      };
    }),
    onRename: (id, name) => {
      const item = externalLinks.find(link => link.id === id);
      if (item && lt(item) && !nt("invitations", item, "rename")) item.name = name;
    },
    onRevoke: ids => {
      for (const item of externalLinks) if (ids.includes(item.id) && lt(item) && !nt("invitations", item, "disable")) item.disabled = true;
      Ma();
      i.returnFocus = z.querySelector('[data-testid="open-invitations-preview"]') || i.returnFocus;
    },
  });
  const close = se.querySelector('[data-action="close-dialog"]');
  const tools = document.createElement("div");
  tools.className = "invite-preview-tools";
  const theme = document.createElement("button");
  theme.type = "button";
  theme.className = "btn ghost invite-theme-toggle";
  const refreshThemeButton = () => {
    theme.innerHTML = `${D(i.theme === "dark" ? "sun" : "moon")}<span>${ca()}</span>`;
    theme.setAttribute("aria-label", ca());
    theme.title = ca();
    be({ icons: ve });
  };
  theme.addEventListener("click", () => {
    i.theme = i.theme === "dark" ? "light" : "dark";
    R();
    i.returnFocus = z.querySelector('[data-testid="open-invitations-preview"]') || i.returnFocus;
    refreshThemeButton();
  });
  close.before(tools);
  tools.append(theme, close);
  refreshThemeButton();
  window.dispatchEvent(new CustomEvent("proto-embed-change"));
}
function newCertificateIdentity() {
  const role = i.role === "employee" ? employeeEmployerRole() || Y : i.role;
  return certificateIdentity({
    role,
    name: Ue(),
    actorRole: i.role,
    city: ie().city || "Город не указан",
  });
}
function _() {
  (se.close(), i.returnFocus?.isConnected && i.returnFocus.focus());
}
function closeRoleDialog() {
  // In-page discard confirm for dirty cooperation draft (no system dialogs)
  if (cooperationHasUnsavedDraft()) {
    requestClose();
    return;
  }
  if (partnerInviteIsDirty()) {
    showPartnerInviteDiscardConfirm(() => _());
    return;
  }
  _();
}
se.addEventListener(
  "close",
  () => {
    if (i.returnFocus?.isConnected) i.returnFocus.focus({ preventScroll: true });
  },
);
se.addEventListener("cancel", (event) => {
  // Escape while dirty/confirm: coop Escape keydown guard handles non-cancelable
  // CloseWatcher closes; still preventDefault whenever the event allows it.
  const protect =
    cooperationHasUnsavedDraft() ||
    partnerInviteIsDirty() ||
    !!se.querySelector(".coop-discard-confirm") ||
    !!se.querySelector("[data-invite-discard-confirm]");
  if (!protect) return;
  if (event.cancelable) {
    event.preventDefault();
    requestClose();
  }
});
function ft() {
  return `<small>Макет \xB7 ${k() ? r($e()) : r(ke())}${J() ? " \xB7 " + r(me()[i.branch] || (we() ? "Головной офис" : "Нет филиала")) : ""}. Данные не отправляются.</small>`;
}
var Da = () =>
  '<div class="table-wrap"><table><thead><tr><th>Путь</th><th>Для начала</th><th>Позже / не нужно</th></tr></thead><tbody><tr><td>Специалист</td><td>Имя, город</td><td>Специализация позже, каталог добровольно</td></tr><tr><td>Магазин</td><td>Представитель, название, город</td><td>Адрес, направления, команда по задаче</td></tr><tr><td>Компания</td><td>Представитель, название, город</td><td>Филиалы и сотрудники по мере работы</td></tr><tr><td>Агент</td><td>Имя, город</td><td>Без специализации, каталога и магазина</td></tr><tr><td>Сотрудник</td><td>ФИО, действующее приглашение для рабочего доступа</td><td>Компания, должность, права и область из приглашения</td></tr></tbody></table></div><p class="small">Общее: подтверждённый вход и обязательные согласия. Программы не обязательны для регистрации. Сотрудник является отдельным путём входа, а не типом самостоятельного партнёра в базе.</p><p class="small">Весь макет использует условные данные. Проверки доступа при реализации должны выполняться на сервере, а не только скрытием меню.</p>';
document.addEventListener("input", (e) => {
  if (coop.handleInput(e)) return;
  if (!Ge.input(e) && !ce.input(e)) {
    if (
      (e.target.closest("#registration-form") && ct(),
      e.target.id === "client-search" &&
        ((vt = e.target.value),
        (document.querySelector("#client-list").innerHTML = la()),
        be({ icons: ve })),
      e.target.dataset.offerField &&
        V &&
        (V.rows[Number(e.target.dataset.offerRow)][
          e.target.dataset.offerField
        ] = e.target.value),
      e.target.id === "offer-message" && V && (V.message = e.target.value),
      e.target.id === "directory-query" &&
        ((de.q = e.target.value),
        paintDirectoryResults()),
      e.target.closest("#recipient-register-form"))
    ) {
      let t = e.target.closest("form"),
        a = new FormData(t);
      Object.assign(W, Object.fromEntries(a), { consent: a.has("consent") });
    }
    if (
      (e.target.id === "cert-partner-search" &&
        ((C.query = e.target.value),
        (document.querySelector("#cert-partner-results").innerHTML = Gt())),
      e.target.id === "cert-name" && (C.name = e.target.value),
      e.target.dataset.certDiscount)
    ) {
      let t = e.target.dataset.certDiscount;
      C.categories[t].discount = e.target.value;
      let a = certCategoryById(t),
        s = Number(e.target.value),
        n =
          !!a &&
          e.target.value !== "" &&
          Number.isFinite(s) &&
          s >= 0 &&
          s <= a.limit &&
          Math.abs(s * 10 - Math.round(s * 10)) <= 1e-8;
      (e.target.setAttribute("aria-invalid", String(!n)),
        (document.querySelector(`[data-cert-bonus="${t}"]`).textContent = n
          ? certBonusDisplay(a.limit, s)
          : "Проверьте скидку"),
        (document.querySelector("#cert-error").textContent = Yt()));
    }
  }
});
document.addEventListener("change", (e) => {
  if (e.target.matches("[data-payout-notice-channel]")) {
    setPayoutNoticeChannel(currentPayoutNoticeAccount(), e.target.value);
    return;
  }
  if (ce.change(e) || emptyStates.change(e)) return;
  let t = e.target.dataset.control,
    a = e.target.dataset.permission;
  if (
    ((t === "preset" || t === "invite" || a) &&
      i.role !== "employee" &&
      (gt("employee"),
      (i.records = []),
      (i.invitations = []),
      (C = null),
      (Z = !1),
      G.splice(2),
      P.splice(7),
      P.forEach((s) => {
        ((s.ready = ["materials", "interior"].includes(s.id)),
          (s.archived = !1));
      })),
    ct(),
    e.target.id === "certificate-client" &&
      C &&
      (C.clientId = e.target.value || null),
    e.target.dataset.directoryFilter &&
      ((de[e.target.dataset.directoryFilter] = e.target.value),
      paintDirectoryResults()),
    e.target.id === "recipient-type" &&
      ((W.type = e.target.value), De(W.id, "registration")),
    e.target.name === "usageMode" &&
      C &&
      ((C.usageMode = e.target.value),
      (document.querySelector(
        '[data-testid="certificate-usage"]>summary',
      ).textContent = "Использование: " + We(C))),
    e.target.dataset.certPartner)
  ) {
    let s = e.target.dataset.certPartner,
      n = G.find((l) => l.id === s);
    (e.target.checked
      ? (C.partners.push(s),
        certAgreedCategories(s).forEach(
          (l) =>
            (C.categories[l.id] ||= {
              selected: !0,
              discount: Math.min(5, l.limit),
            }),
        ))
      : (C.partners = C.partners.filter((l) => l !== s)),
      (document.querySelector("#cert-selected-count").textContent =
        `Выбрано: ${C.partners.length}`),
      (document.querySelector('[data-action="cert-next"]').disabled =
        !C.partners.length));
  }
  if (e.target.dataset.certCategory) {
    let s = se.scrollTop;
    ((C.categories[e.target.dataset.certCategory].selected = e.target.checked),
      ze(),
      (se.scrollTop = s));
  }
  (t === "role" &&
    (["company", "store"].includes(i.role) && (Y = i.role),
    e.target.value === "employee" &&
      ((i.branch = 0), Y === "store" && (i.scope = "all")),
    gt(e.target.value),
    G.splice(2),
    P.splice(7),
    P.forEach((s) => {
      ((s.ready = ["materials", "interior"].includes(s.id)), (s.archived = !1));
    }),
    (C = null),
    (Z = !1),
    (i.role = e.target.value),
    standaloneHost?.closeHost({ reset: true }),
    clearAllPayProfileReturnContexts(),
    i.screen === "cabinet" && applyCabinetPreviewSeeds(e.target.value),
    (i.page = i.page === "profile" ? "profile" : "home"),
    (i.notice = ""),
    ["choose", "form"].includes(i.screen) && (i.screen = "choose"),
    (i.records = []),
    yt(),
    (i.invitations = []),
    T()),
    t === "spec-type" && (cabSetSpec(careConfig().key, 0), applySpecType(e.target.value)),
    t === "cab-spec" && applyCabSpec(e.target.value),
    t === "employer" &&
      ((Y = e.target.value === "store" ? "store" : "company"),
      (i.branch = 0),
      Y === "store" && (i.scope = "all"),
      R()),
    t === "preset" &&
      ((i.role = "employee"),
      (i.preset = e.target.value),
      (i.permissions = new Set(Se[i.preset].keys)),
      (i.invite = "valid"),
      (i.page = "home"),
      (i.notice = ""),
      R()),
    t === "invite" &&
      ((i.role = "employee"),
      (i.invite = e.target.value),
      (i.page = "home"),
      (i.notice = ""),
      R()),
    t === "scope" &&
      ((i.scope = e.target.value), (i.branch = 0), (i.notice = ""), R()),
    t === "branch" &&
      ((i.branch = Number(e.target.value)),
      (i.notice =
        "Рабочий филиал изменён в макете. Общая область доступа осталась прежней."),
      R()),
    t === "prototype-release" &&
      ((() => {
        const v = e.target.value === "2" ? "2" : "1";
        window.rcDemoMemory?.setItem?.("rc_release", v);
        standaloneHost?.closeHost({ reset: true });
        if (v === "1" && R2_NAV_KEYS.has(i.page)) {
          i.page = "home";
          i.notice =
            "Закупки и «Забота RemCard» перенесены в релиз 2. Вы вернулись на главную.";
        } else {
          i.notice =
            v === "2"
              ? "Показаны разделы релиза 2: закупки и забота RemCard."
              : "";
        }
        R();
      })()),
    a &&
      ((i.role = "employee"),
      (i.invite = "valid"),
      applyRightRules(i.permissions, a, e.target.checked),
      (i.notice = ""),
      R()));
});
document.addEventListener("click", (e) => {
  if (Ge.click(e) || ce.click(e) || emptyStates.click(e)) return;
  coop.captureTriggerFromEvent?.(e);
  if (coop.handleClick(e)) return;
  if (
    handleStandaloneHostClick(e, ensureStandaloneHost(), {
      getPage: () => i.page,
      getRole: () => i.role,
      notify: (m, tone) => U(m, tone || "info"),
      prepareGuestOpen: (pageN, suffix, embedCtx, returnCtx) =>
        prepareGuestStandaloneOpen(pageN, suffix, embedCtx, returnCtx, {
          resolveRecord: resolveCertificateRecord,
          certificatePublicModel,
          certificateGuestHash,
          recommendationGuestHash,
          recommendationDesignSampleHash,
          recommendationPublicModel,
          recommendationDesignSampleModel,
          closeSourceDialog: () => {
            if (!se.open) return false;
            _();
            return true;
          },
        }),
      buildEmbedCtx: (pageN, suffix) => {
        if (pageN === 139 || pageN === 140) {
          const record = resolveCertificateRecord(suffix);
          return { recordId: suffix, record };
        }
        if (pageN === 143) return { partnerId: suffix };
        return { suffix };
      },
      extraQuery: (pageN, suffix) => {
        if (pageN === 143 && suffix) return `partner_id=${encodeURIComponent(suffix)}`;
        if (pageN === 139 && suffix) return `cert_ref=${encodeURIComponent(suffix)}`;
        return "";
      },
      buildReturnContext: (pageN, suffix, embedCtx) => ({
        page: i.page,
        role: i.role,
        partnerId: pageN === 143 ? suffix : undefined,
        embedCtx,
        collectionKey: i.page,
      }),
    })
  ) {
    return;
  }
  let t = e.target.closest("[data-action]");
  if (!t) return;
  let [a, s] = t.dataset.action.split(":");
  if (a === "payout-notice-wallet" && payoutNoticesAllowed()) {
    if (se.open) _();
    showIncomingPayouts(i.role, employeeEmployerRole() || (k() && J() ? Y : null));
    showWalletSection(i.role, "payouts");
    i.page = "wallet";
    T();
    z.querySelector(`[data-payout-row="${CSS.escape(s || "")}"] h3`)?.focus();
    return;
  }
  if (a === "kp-profile" && s === "return") {
    if (profileHasUnsavedChanges(i.role)) {
      U("Сохраните профиль или нажмите «Отменить», затем вернитесь к КП.", "info");
      return;
    }
    routesBrandReturnClear();
    i.page = "routes";
    i.screen = "cabinet";
    i.notice = "";
    T();
    return;
  }
  if (a === "pay-profile" && s === "resume") {
    if (profileHasUnsavedChanges(i.role)) {
      U("Сохраните профиль или нажмите «Отменить», затем вернитесь к покупке.", "info");
      return;
    }
    clearProfileWizardPayCategoriesTrip(i.role);
    const resumed = resumePayProfileCategoriesTrip(clientAppealsConfig(), {
      refresh: R,
      notify: (m, tone) => U(m, tone || "success"),
      clearNotice: () => {
        i.notice = "";
        Re();
      },
    });
    if (!resumed) return;
    i.page = "clients";
    i.screen = "cabinet";
    i.notice = "";
    T();
    return;
  }
  if (a === "nav") {
  standaloneHost?.resetHost();
    if (!navAllowedInRelease(s)) {
      U(
        "Раздел доступен в релизе 2 прототипа. Переключите «Релиз» в панели макета.",
        "info",
      );
      return;
    }
    if (s === "scanner") {
      openClientAppealsScanFlow();
      return;
    }
    const resolvedPage = ["bonus", "settlements", "history"].includes(s)
      ? "wallet"
      : s === "links" && !qe()
        ? "partners"
        : s === "links" && qe()
          ? "profile"
          : s;
    const leavingProfile =
      i.page === "profile" && i.screen === "cabinet" && resolvedPage !== "profile";
    if (leavingProfile) {
      routesBrandReturnClear();
      const cfg = clientAppealsConfig();
      if (getPayProfileReturnContext(cfg.key)) {
        if (profileHasUnsavedChanges(i.role)) {
          U("Сохраните профиль или нажмите «Отменить», затем вернитесь к покупке.", "info");
          return;
        }
        clearPayProfileReturnContext(cfg.key);
        clearProfileWizardPayCategoriesTrip(i.role);
      }
    }
    if (i.page === "scanner" && s !== "scanner") {
      resetClientAppealsNav(clientAppealsConfig());
    }
    if (s === "clients") {
      ge = null;
      resetClientAppealsNav(clientAppealsConfig());
      if (leadRole()) setDeskTab(careConfig().key, "");
      /* Общий кабинет: «Клиенты» из меню и с плитки всегда открываются на «Обращениях». */
      if (leadDesk()) setClientsDirection(clientAppealsConfig(), "incoming");
    }
    i.page = s;
    i.notice = "";
    if (["bonus", "settlements", "history"].includes(s)) {
      showWalletSection(i.role, s);
      i.page = "wallet";
    }
    if (s === "links" && !qe()) {
      showPartnerInvitations(i.role);
      i.page = "partners";
    }
    if (s === "links" && qe()) {
      Ge.selectTab("team");
      i.page = "profile";
    }
    T();
    return;
  }
  if (a === "pay-profile" && s === "abandon") {
    clearPayProfileReturnContext(clientAppealsConfig().key);
    clearProfileWizardPayCategoriesTrip(i.role);
    z.querySelector("[data-pay-profile-return]")?.remove();
    return;
  }
  if (a === "partner-ledger" && (!k() || O("ledger"))) {
    const partner = P.find((partner) => partner.id === s);
    if (!partner) return;
    openSettlementPartner({ role: i.role, employerRole: () => employeeEmployerRole() || (k() && J() ? Y : null) }, s, partner.name);
    openWalletMasterLedger(i.role);
    if (se.open) _();
    i.page = "wallet";
    T();
    document.querySelector("[data-testid=settlement-demo] h2")?.scrollIntoView({ block: "start", behavior: "auto" });
    return;
  }
  if (
    (ct(),
    a === "client-add" &&
      Te().includes("clients") &&
      (se.open && _(),
      (ge = null),
      primeClientAppealsView(clientAppealsConfig(), "manual"),
      (i.page = "clients"),
      (i.screen = "cabinet"),
      (i.notice = ""),
      T()),
    a === "client-edit" && Bt(s),
    a === "client-open" &&
      Te().includes("clients") &&
      (se.open && _(),
      (ge = null),
      openClientAppealFromLegacy(s, { config: () => clientAppealsConfig(), refresh: R }, he(s)?.name),
      (i.page = "clients"),
      (i.screen = "cabinet"),
      (i.notice = ""),
      T()),
    a === "client-back" &&
      ((ge = null),
      (i.page = "clients"),
      (i.notice = ""),
      T(),
      ce.restorePosition("clients")),
    a === "client-certificate" &&
      ((C ||= {
        step: 1,
        query: "",
        partners: [],
        categories: {},
        name: "",
        usageMode: "once_per_partner",
      }),
      (C.clientId = s),
      ut()),
    a === "offer-partner" && st(s, !0),
    a === "offer-add" && (V.rows.push({ name: "", limit: "" }), st(V.id)),
    a === "offer-remove" &&
      V.rows.length > 1 &&
      (V.rows.splice(Number(s), 1), st(V.id)),
    a === "offer-counter")
  ) {
    let n = B(s);
    if (!n || n.negotiation !== "offered") return;
    E(
      "Запросить другие условия",
      `<form id="offer-counter-form" data-invite="${s}" class="stack"><label class="field">Что хотите обсудить<textarea name="message" required maxlength="400" rows="3" placeholder="Например, другой процент по категории"></textarea></label><button type="submit" class="btn primary">Передать демозапрос партнёру</button></form>`,
    );
  }
  if (a === "offer-accept") {
    let n = B(s);
    if (
      !n ||
      n.disabled ||
      n.deleted ||
      n.negotiation !== "offered" ||
      !n.finalTerms?.length
    )
      return;
    n.negotiation = "accepted";
    let l = n.targetId || "external-" + n.id,
      o = n.finalTerms.map((A, x) => ({
        id: l + "-" + x,
        name: A.name,
        limit: A.limit,
      }));
    G.some((A) => A.id === l) ||
      G.push({
        id: l,
        name: n.partner,
        city: n.recipientCity || "Краснодар",
        categories: o,
      });
    let b = P.find((A) => A.id === l);
    (b
      ? (b.ready = !0)
      : P.push({
          id: l,
          name: n.partner,
          city: n.recipientCity || "Краснодар",
          type: n.recipientType || "company",
          topics: o.map((A) => A.name),
          generalTerms: [],
          ready: !0,
        }),
      _(),
      R(),
      Ne(s),
      U("Условия приняты в макете. Партнёр доступен для сертификатов."));
  }
  if (a === "directory-clear" && ["specialization", "stage", "city", "type", "mode", "q"].includes(s)) {
    de[s] = "";
    const control = s === "q" ? document.querySelector("#directory-query") : document.querySelector(`[data-directory-filter="${s}"]`);
    if (control) control.value = "";
    paintDirectoryResults();
  }
  if (a === "directory-chip") {
    const [key, raw] = s.split("=");
    const value = raw.replace("|", ":");
    de[key] = de[key] === value ? "" : value;
    if (key === "stage") { de.specialization = ""; const field = document.querySelector(`[data-directory-filter="specialization"]`); if (field) field.value = ""; }
    const control = document.querySelector(`[data-directory-filter="${key}"]`);
    if (control) control.value = de[key];
    paintDirectoryResults();
    if (window.innerWidth <= 760) { const nav = document.querySelector(".pr-navigator"); if (nav) nav.open = false; }
  }
  if (
    (a === "partner-hub" && $t(),
    a === "partner-hub-choose" && hubChoose(),
    a === "partner-zone" && scrollToZone(s),
    a === "external-partner" && it("partner", !0),
    a === "open-invitations-preview" && openPrototypeInvitations(),
    a === "directory-detail" && Ht(s, !0),
    a === "partner-profile" && openPartnerProfile(s),
    a === "site-coop-certificate" && !coop.isPaused(s) && openDirectionalCertificate(s),
    a === "site-coop-back" && (_(), $t()),
    a === "directory-invite" && Ht(s),
    a === "directory-reset" &&
      ((de = { q: "", city: "", type: "", specialization: "", stage: "", mode: "" }), $t()),
    a === "recipient-preview" && ((W = null), De(s)),
    a === "recipient-register" && De(s, "registration"),
    a === "recipient-existing")
  ) {
    ((!W || W.id !== s) && (W = { id: s, type: "store" }), (W.registered = !0));
    let n = B(s);
    (n && (n.previewRegistered = !0), De(s));
  }
  if (a === "recipient-interest") {
    let n = B(s);
    if (!n || n.disabled || n.deleted) return;
    ((n.previewInterest = !0), st(s, !0));
  }
  if (
    (a === "cert-next" && C.partners.length && ((C.step = 2), ze()),
    a === "cert-back" && ((C.step = 1), ze()),
    a === "cert-all")
  ) {
    let n = se.scrollTop,
      l = certCategoryById(s);
    if (!l) return;
    // Existing 0.1% discount policy: do not set a value the form cannot accept
    if (Math.abs(l.limit * 10 - Math.round(l.limit * 10)) > 1e-8) {
      const manual = Math.floor(l.limit * 10) / 10;
      const err = document.querySelector("#cert-error");
      if (err) {
        err.textContent = `«Всё клиенту» недоступно для лимита ${l.limit}%: скидка задаётся с шагом 0,1%. Введите вручную, например ${manual}.`;
      }
      return;
    }
    ((C.categories[s].discount = l.limit), ze(), (se.scrollTop = n));
  }
  if (
    (a === "cert-invite" && ((Z = !0), it("partner")),
    a === "cert-return" && ((Z = !1), ut()),
    a === "new-link" && ((Z = !1), it(s)),
    a === "link-open" && Ne(s),
    (a === "link-rename" || a === "link-edit") && ha(s, a === "link-rename"),
    a === "link-archive")
  ) {
    let n = B(s);
    if (
      !n ||
      nt(
        n.kind === "certificate" ? "certificates" : "invitations",
        n,
        n.archived ? "restore" : "archive",
      )
    )
      return;
    ((n.archived = !n.archived),
      (i.notice = n.archived
        ? "Перемещено в архив. Ссылка не отключена."
        : "Карточка возвращена из архива."),
      _(),
      T());
  }
  if (a === "link-delete" || a === "link-disable") {
    let n = B(s);
    if (!n) return;
    let l = a === "link-delete",
      o = nt(
        n.kind === "certificate" ? "certificates" : "invitations",
        n,
        l ? "delete" : "disable",
      );
    if (o) {
      E(
        "Действие недоступно",
        `<p class="notice">${r(o)}</p>${d("Вернуться к карточке", `link-open:${s}`)}`,
      );
      return;
    }
    E(
      l
        ? "Удалить карточку и ссылку?"
        : n.kind === "certificate"
          ? "Отключить сертификат?"
          : "Отключить ссылку?",
      `<h3>${r(n.name)}</h3><p>${l ? "Карточка будет удалена из вашего списка." : n.kind === "certificate" ? "Новые покупки по этому сертификату будут недоступны, в том числе по ранее отправленной ссылке или сохранённому QR. Карточка и история останутся в кабинете." : "Карточка останется, но воспользоваться ссылкой больше нельзя."}</p><p class="notice">${n.kind === "employee" ? "Принятый сотрудник не будет удалён из команды. Его доступ изменяется отдельно в разделе \xABСотрудники\xBB." : n.kind === "partner" ? "Существующее партнёрство, условия и взаиморасчёты сохраняются." : "Покупки, начисления и выплаты не удаляются. При наличии операций действие заблокировано. Архив не отключает сертификат, а только скрывает его из активного списка."}</p><div class="row">${d("Отмена", `link-open:${s}`)}${d(l ? "Да, удалить" : n.kind === "certificate" ? "Запретить новые использования" : "Да, отключить", `${l ? "confirm-delete" : "confirm-disable"}:${s}`, "danger")}</div><small>В этом макете действие затронет только демонстрационную карточку.</small>`,
    );
  }
  if (a === "confirm-delete" || a === "confirm-disable") {
    let n = B(s);
    if (
      !n ||
      nt(
        n.kind === "certificate" ? "certificates" : "invitations",
        n,
        a === "confirm-delete" ? "delete" : "disable",
      )
    )
      return;
    (n.negotiation !== "accepted" && !n.accepted && (n.disabled = !0),
      a === "confirm-delete" && (n.deleted = !0),
      (i.notice =
        a === "confirm-delete"
          ? "Демонстрационная карточка удалена. История операций не затронута."
          : n.kind === "certificate"
            ? "Демосертификат отключён. Новые использования запрещены, история сохранена."
            : "Демонстрационная ссылка отключена."),
      _(),
      T());
  }
  if (a === "link-share") {
    let n = B(s);
    if (!n) return;
    if (!lt(n) || nt(n.kind === "certificate" ? "certificates" : "invitations", n, "share")) {
      E("Нельзя поделиться", '<p class="notice">Ссылка неактивна, приглашение уже принято или у вас нет права на это действие. История сохранена.</p>');
      return;
    }
    let l =
      n.kind === "certificate"
        ? `Здравствуйте! ${n.issuerNameSnapshot || ke()} рекомендует вам: ${n.partner}.
Код сертификата: ${n.displayCode || "не указан"}.
${
  n.terms?.length
    ? n.terms.map(
        (o) => `${o.partnerName} \xB7 ${o.categoryName}: скидка ${o.discount}%`,
      ).join(`
`)
    : n.category
}
${We(n)}. Покупка у одного партнёра не закрывает доступ у остальных.
Откройте сертификат, чтобы посмотреть предложение и условия покупки. Акционные модели исключены.`
        : n.kind === "employee"
          ? `Здравствуйте! ${ke()} приглашает вас в команду ${$e()} на должность \xAB${n.category}\xBB.
Откройте приглашение, войдите в RemCard и подтвердите присоединение. Ваши доступы уже указаны в приглашении.`
          : n.invitationMessage || `Здравствуйте! Приглашение для ${n.partner} от ${Ue()}.
Предлагаю сотрудничество в RemCard: ${n.category}.
${n.targetId ? "Откройте приглашение в своём кабинете, чтобы обсудить условия." : "По ссылке посмотрите приглашение, войдите или пройдите обычную регистрацию RemCard. После входа вы вернётесь к этому предложению."}`;
    E(
      "Поделиться",
      `<label class="field">Готовый текст<textarea id="share-copy" rows="7" readonly>${r(l)}${n.proposedTerms ? `\n\nПредлагаемые условия:\n${r(n.proposedTerms)}\nУсловия требуют согласования обеими сторонами.` : ""}

[Здесь будет ссылка. Сейчас это демонстрационный макет.]</textarea></label>${d("Скопировать текст", "copy-link-message", "primary")}${n.kind === "certificate" ? d("Гостевой макет рекомендации", `proto-guest-preview:140:${r(n.id)}`, "ghost") : ""}<p class="small" id="copy-result" role="status">Настоящая ссылка в макете не создаётся.</p>${Z ? d("Вернуться к сертификату", "cert-return", "ghost") : ""}`,
    );
  }
  if (a === "copy-link-message") {
    let n = document.querySelector("#share-copy");
    Qe(
      document.querySelector('[data-action="copy-link-message"]'),
      n.value,
      document.querySelector("#copy-result"),
      n,
    );
  }
  if (a === "theme") {
    let n = [...z.querySelectorAll(".profile-guide details")].map(
      (l) => l.open,
    );
    ((i.theme = i.theme === "dark" ? "light" : "dark"),
      R(),
      standaloneHost?.syncTheme?.(i.theme),
      z.querySelectorAll(".profile-guide details").forEach((l, o) => {
        o < n.length && (l.open = n[o]);
      }));
  }
  if (a === "role") {
    standaloneHost?.resetHost();
    if (entryState.registering) entryState.chosen = true;
    (i.role !== s && gt(s),
      i.role !== s &&
        (G.splice(2),
        P.splice(7),
        P.forEach((l) => {
          ((l.ready = ["materials", "interior"].includes(l.id)),
            (l.archived = !1));
        })));
    let n = i.role !== s;
    (n && ((i.records = []), (i.invitations = []), (C = null), (Z = !1)),
      (i.role = s),
      n && yt(),
      (i.notice = ""),
      R());
  }
  if (
    (a === "continue" && ((i.screen = entryState.registering ? "entry-data" : "form"), (entryState.dataStep = 0), T()),
    a === "back" && ((i.screen = "choose"), T()),
    a === "view" &&
      (s === "cabinet"
        ? (i.screen !== "cabinet" &&
            (enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false }),
            syncPreviewProfileWizards()),
          (i.screen = "cabinet"))
        : (i.screen === "cabinet" && (leaveCabinetPreviewDrafts(i), syncPreviewProfileWizards()),
          (i.screen = "welcome"),
          (entryState.returning = false),
          (entryState.accepted = false),
          (entryState.invite = false),
          (entryState.registering = false)),
      (i.page = "home"),
      (i.notice = ""),
      T()),
    a === "edit-profile" && ((i.screen = "form"), T()),
    a === "demo-invite" && ((i.invite = "valid"), R()),
    a === "enter-code" && ((i.screen = "form"), T()),
    a === "check-invite" &&
      (ie().inviteCode?.trim() === "TEAM-DEMO"
        ? ((i.invite = "valid"), R())
        : (document.querySelector("#form-error").textContent =
            "Демокод не найден. Для проверки используйте TEAM-DEMO.")),
    a === "close-dialog" && closeRoleDialog(),
    a === "share")
  ) {
    let n = i.records[Number(s)];
    n &&
      E(
        "Поделиться сертификатом",
        `<p>Готовый текст для клиента:</p><label class="field">Текст приглашения<textarea id="share-copy" rows="5" readonly>Здравствуйте! ${r(ke())} рекомендует вам \xAB${r(n.partner)}\xBB: ${r(n.category)}.
В рабочей версии здесь будет ссылка на ваш сертификат.
Это демонстрационный пример, не действующий сертификат.</textarea></label>${d("Выделить текст для копирования", "select-share", "primary")}<small>В макете нет реальной ссылки. После реализации здесь будут \xABСкопировать\xBB и системное \xABПоделиться\xBB.</small>`,
      );
  }
  if (
    (a === "select-share" &&
      (document.querySelector("#share-copy").select(),
      (document.querySelector("#live").textContent =
        "Текст выделен. Скопируйте привычным способом.")),
    a === "matrix" && E("Пять путей, минимум полей", Da() + Ft()),
    a === "consent-info" &&
      E(
        "Документы при первом входе",
        '<p>В рабочей версии здесь будут ссылки на действующие условия и документы об обработке данных. Согласия фиксируются отдельно от выбора типа деятельности.</p><p class="notice">В этом макете документы не подписываются, юридически значимое согласие не собирается.</p>',
      ),
    a === "notifications")
  ) {
    let n = i.invitations.filter(
      (l) => l.negotiation === "offered" && !l.disabled && !l.deleted,
    );
    const showPayouts = payoutNoticesAllowed();
    const account = currentPayoutNoticeAccount();
    const ownInbox = ownNoticesAllowed() ? renderOwnNoticeInbox(r, noticeChannelLabel(account)) : "";
    const payoutInbox = ownInbox + (showPayouts ? renderPayoutNoticeInbox(account, {links:true}) : "");
    if (ownInbox) readOwnNotices();
    if (showPayouts) readPayoutNotices(account);
    if (showPayouts || ownInbox) {
      t.querySelector(".payout-notice-count")?.remove();
      t.setAttribute("aria-label", "Уведомления");
    }
    E(
      "Уведомления",
      payoutInbox + (n.length
        ? n
            .map(
              (l) =>
                `<div class="notice"><strong>${r(l.partner)}</strong><p>Получено персональное предложение по категориям.</p>${d("Посмотреть условия", `link-open:${l.id}`)}</div>`,
            )
            .join("")
        : showPayouts || ownInbox ? "" : '<div class="notice">Новых демонстрационных уведомлений нет.</div><p class="small">Показываются только относящиеся к вам события.</p>'),
    );
  }
  (a === "ask-invite" &&
    E(
      "Попросите приглашение",
      '<p>Отправьте владельцу или управляющему такой текст:</p><blockquote class="notice">Здравствуйте! Я создал аккаунт RemCard как сотрудник. Пришлите, пожалуйста, приглашение в команду с моей должностью и нужными подразделениями.</blockquote><p class="small">Текст можно выделить и скопировать. Без действующего приглашения данные организации недоступны.</p>',
    ),
    a === "ask-access" &&
      E(
        "Доступ назначает организация",
        "<p>Обратитесь к владельцу или управляющему и назовите нужную задачу и подразделения. Самостоятельно менять себе права сотрудник не может.</p>",
      ),
    a === "later" &&
      E(
        "Дополняйте профиль по задаче",
        `<ul class="list-clean">${(i.role === "specialist" ? ["Специализация и направления работы.", "Описание и фото для добровольной публикации в каталоге."] : i.role === "store" ? ["Адрес и направления магазина.", "Приглашения сотрудников, если работаете с командой.", "Условия сотрудничества и добровольный каталог."] : ["Филиалы и рабочие адреса.", "Сотрудники, должности и разрешения.", "Направления, условия сотрудничества и добровольный каталог."]).map((n) => `<li>${n}</li>`).join("")}</ul><p class="notice">Заполняется по мере необходимости, не при регистрации.</p>`,
      ),
    a === "action" &&
      (s === "recommend" && ut(),
      s === "scan" && openClientAppealsScanFlow(),
      (s === "cash" || s === "transfer") &&
        E(
          s === "cash"
            ? "Фиксация выдачи наличных"
            : "Фиксация выполненного перевода",
          `<p>Выберите существующее обязательство, проверьте получателя и сумму. ${s === "transfer" ? "Сначала выполните перевод вне кабинета, затем зафиксируйте факт." : "Подтверждайте только после фактической выдачи денег."}</p><div class="notice">В демо нет обязательств. Ничего не списано; платёж в банк не отправляется.</div>${ft()}`,
        ),
      (s === "terms" || s === "view-terms") &&
        E(
          s === "terms" ? "Изменение условий" : "Действующие условия",
          `<p>Материалы для ремонта: бонус партнёру 5%.</p><p class="notice">${s === "terms" ? "Новые условия вступают в силу после согласования с другой стороной. Здесь показан только макет, запрос не отправлен." : "Просмотр условий не даёт права их менять."}</p>${ft()}`,
        ),
      s === "team" && it("employee")),
    a === "sale-example" &&
      (_(),
      E(
        "Продажа и начисление",
        '<p>Здесь сотрудник с правом продажи проверит сертификат, укажет сумму покупки и подтвердит начисление бонуса.</p><p class="notice">Это описание следующего шага. Продажа не создана и бонус не начислен.</p>',
      )));
});
document.addEventListener("submit", (e) => {
  if (!Ge.submit(e)) {
    if (e.target.id === "client-form") {
      e.preventDefault();
      let t = new FormData(e.target);
      if (!String(t.get("name")).trim()) return;
      let s = he(e.target.dataset.id) || {
        id: demoRandomId(),
        purchases: [],
      };
      for (let n of ["name", "city", "phone", "email", "need", "note"])
        s[n] = String(t.get(n) || "").trim();
      (he(s.id) || ne.push(s),
        (ge = s.id),
        (i.page = "clients"),
        (i.notice = e.target.dataset.id
          ? "Данные клиента сохранены в макете."
          : "Клиент добавлен в макете."),
        _(),
        T());
      return;
    }
    if (e.target.id === "partner-offer-form") {
      e.preventDefault();
      let t = B(e.target.dataset.invite),
        a = V;
      if (!t || t.disabled || t.deleted || t.negotiation === "accepted") return;
      let s = a.rows.every(
          (l) =>
            String(l.name).trim() &&
            l.limit !== "" &&
            Number.isFinite(Number(l.limit)) &&
            Number(l.limit) >= 0 &&
            Number(l.limit) <= 100 &&
            Math.abs(Number(l.limit) * 10 - Math.round(Number(l.limit) * 10)) <
              1e-8,
        ),
        n = a.rows.map((l) => l.name.trim().toLocaleLowerCase("ru"));
      if (!s || new Set(n).size !== n.length) {
        document.querySelector("#offer-error").textContent =
          "Укажите разные категории и процент от 0 до 100 с точностью до 0,1%.";
        return;
      }
      ((t.finalTerms = a.rows.map((l) => ({
        name: l.name.trim(),
        limit: Number(l.limit),
      }))),
        (t.partnerMessage = a.message.trim()),
        (t.negotiation = "offered"),
        _(),
        R(),
        Ne(t.id),
        U(
          "Предложение подготовлено в макете. Реальное сообщение не отправлялось.",
        ));
      return;
    }
    if (e.target.id === "offer-counter-form") {
      e.preventDefault();
      let t = B(e.target.dataset.invite),
        a = String(new FormData(e.target).get("message")).trim();
      if (!t || !a) return;
      ((t.counterMessage = a),
        (t.negotiation = "changes_requested"),
        _(),
        R(),
        Ne(t.id),
        U(
          "Запрос на изменение условий сохранён в макете. Реальное сообщение не отправлялось.",
        ));
      return;
    }
    if (e.target.id === "recipient-register-form") {
      e.preventDefault();
      let t = new FormData(e.target);
      if (
        !String(t.get("name")).trim() ||
        !String(t.get("city")).trim() ||
        !t.has("consent")
      )
        return;
      Object.assign(W, Object.fromEntries(t), { registered: !0 });
      let a = B(e.target.dataset.invite);
      (a &&
        ((a.previewRegistered = !0),
        (a.recipientCity = String(t.get("city")).trim()),
        (a.recipientType = W.type)),
        De(e.target.dataset.invite));
      return;
    }
    if (e.target.id === "directory-invite-form") {
      e.preventDefault();
      let t = P.find((n) => n.id === e.target.dataset.target),
        a = new FormData(e.target);
      if (!t || t.ready || Ve(t.id)) return;
      const ownBase=receivingPolicySnapshot(t.id);
      const ownReceivingTerms=ownBase ? {...ownBase,rates:readInvitationRates(a,ownBase.rates)} : null;
      if(ownReceivingTerms ? !validInvitationRates(e.target,ownReceivingTerms.rates) : !String(a.get("subject")||"").trim()) {
        e.target.querySelector("#directory-invite-error").textContent=ownReceivingTerms ? "Оставьте хотя бы одну категорию и укажите проценты от 0 до 100." : "Укажите предмет сотрудничества.";
        return;
      }
      const invitationCommentText=String(a.get("invitationComment")||"").trim();
      let s = demoRandomId();
      (i.invitations.push({
        id: s,
        kind: "partner",
        targetId: t.id,
        name: t.name,
        partner: t.name,
        category: ownReceivingTerms ? "Предлагаем условия за рекомендации" : String(a.get("subject")).trim(),
        ownReceivingTerms,
        invitationComment:invitationCommentText,
        createdAt: new Date().toLocaleDateString("ru-RU"),
      }),
        (i.page = "partners"),
        showPartnerInvitations(i.role),
        _(),
        T(),
        E(
          "Приглашение подготовлено",
          `<h3>${t.name}</h3><p>Демонстрационное приглашение адресовано выбранному профилю RemCard. Партнёр увидит предложение в кабинете, повторная регистрация не нужна.</p><span class="pill">Ожидает ответа \xB7 демо</span>${invitationSnapshot(ownReceivingTerms,invitationCommentText)}${invitationShareBlock(t.name,ownReceivingTerms,invitationCommentText)}<div class="row">${d("Карточка приглашения", `link-open:${s}`)}${d("Назад к поиску", "partner-hub", "ghost")}${Z ? d("Вернуться к сертификату", "cert-return", "primary") : ""}</div><small>Реальное уведомление не отправлялось.</small>`,
        ));
      return;
    }
    if (e.target.id === "certificate-builder-form") {
      e.preventDefault();
      let t = Yt();
      if (t) {
        ((document.querySelector("#cert-error").textContent = t),
          document
            .querySelector("#cert-error")
            .scrollIntoView({ block: "nearest" }));
        return;
      }
      let a = Kt(),
        createdId = demoRandomId();
      (i.records.push({
        id: createdId,
        kind: "certificate",
        ...newCertificateIdentity(),
        name: C.name.trim() || "Сертификат для клиента",
        clientId: C.clientId || null,
        partner: [...new Set(a.map((s) => s.partnerName))].join(", "),
        category: a.map((s) => s.categoryName).join(", "),
        createdAt: new Date().toLocaleDateString("ru-RU"),
        usageMode: C.usageMode || "once_per_partner",
        terms: a.map(({ raw: s, ...n }) => ({
          ...n,
          bonus: certBonusValue(n.limit, n.discount),
        })),
      }),
        (C = null),
        (Z = !1),
        (i.page = i.role === "agent" ? "home" : "recommendations"),
        (i.notice =
          "Демосертификат создан. Выбранные партнёры и скидки сохранены в карточке."),
        _(),
        T(),
        Ne(createdId));
      return;
    }
    if (e.target.id === "link-create-form") {
      e.preventDefault();
      let t = new FormData(e.target),
        a = e.target.dataset.kind,
        s = String(t.get("partner")).trim(),
        n = String(t.get("category")).trim();
      if (!s || !n) return;
      let l = demoRandomId();
      (i.invitations.push({
        id: l,
        kind: a,
        name: s,
        partner: s,
        category: n,
        ...(a === "partner" && t.get("invitationMessage") ? { invitationMessage: String(t.get("invitationMessage")).trim(), proposedTerms: String(t.get("proposedTerms") || "").trim(), inviterName: Ue() } : {}),
        createdAt: new Date().toLocaleDateString("ru-RU"),
      }),
        (i.page = a === "employee" ? "profile" : "partners"),
        a === "employee" && Ge.selectTab("team"),
        a === "partner" && showPartnerInvitations(i.role),
        (i.notice =
          a === "employee"
            ? "Демоприглашение сотрудника создано. Доступ появится после принятия приглашения."
            : "Демоприглашение создано. Партнёр станет доступен после согласования условий."),
        _(),
        T(),
        a === "partner" && showPartnerInviteReady({ id: l, partner: s, subject: String(t.get("invitationMessage") || n), proposedTerms: String(t.get("proposedTerms") || ""), certificateReturn: Z }));
      return;
    }
    if (e.target.id === "link-edit-form") {
      e.preventDefault();
      let t = B(e.target.dataset.id),
        a = new FormData(e.target);
      if (!t || nt(t.kind === "certificate" ? "certificates" : "invitations", t, "rename") || !String(a.get("name")).trim()) return;
      if (t.kind !== "certificate" && a.has("partner")) {
        if (
          !String(a.get("partner")).trim() ||
          !String(a.get("category")).trim()
        )
          return;
        ((t.partner = String(a.get("partner")).trim()),
          (t.category = String(a.get("category")).trim()));
        if (t.invitationMessage && a.has("invitationMessage")) {
          const message = String(a.get("invitationMessage")).trim();
          if (!message) return;
          t.invitationMessage = message;
          t.proposedTerms = String(a.get("proposedTerms") || "").trim();
        }
      }
      ((t.name = String(a.get("name")).trim()),
        _(),
        Ma(),
        Ne(t.id),
        U("Изменения сохранены в карточке."));
      return;
    }
    if (e.target.id === "agent-profile") {
      e.preventDefault();
      let t = new FormData(e.target);
      if (!String(t.get("name")).trim() || !String(t.get("city")).trim())
        return;
      ((i.drafts.agent = { ...i.drafts.agent, ...Object.fromEntries(t) }),
        (i.notice = "Сохранено в макете."),
        R());
      return;
    }
    if (e.target.id === "registration-form") {
      (e.preventDefault(), ct());
      let t = e.target,
        a = [...t.querySelectorAll("[required]")].find((s) => !s.value.trim());
      if (a) {
        ((document.querySelector("#form-error").textContent =
          "Заполните обязательное поле."),
          a.focus());
        return;
      }
      if (!ie().consent) {
        ((document.querySelector("#form-error").textContent =
          "Подтвердите ознакомление с условиями для продолжения макета."),
          t.elements.consent.focus());
        return;
      }
      ((i.screen = !entryState.accepted ? "cabinet" : "entry-ready"),
        (i.page = "home"),
        (i.notice =
          k() && i.invite === "valid"
            ? "Демоприглашение принято. Показаны только назначенные возможности."
            : ""),
        T());
    }
    if (e.target.id === "recommend-form") {
      e.preventDefault();
      let t = new FormData(e.target);
      if (!String(t.get("category")).trim()) return;
      (i.records.push({
        id: demoRandomId(),
        kind: "certificate",
        ...newCertificateIdentity(),
        name: String(t.get("category")),
        partner: t.get("partner"),
        category: t.get("category"),
        createdAt: new Date().toLocaleDateString("ru-RU"),
      }),
        _(),
        (i.page = i.role === "agent" ? "home" : "recommendations"),
        (i.notice =
          i.role === "agent"
            ? "Демосертификат создан. Нажмите \xABПоделиться\xBB, чтобы посмотреть текст для клиента."
            : "Демочерновик сохранён только в этом просмотре. Ссылка никому не отправлена."),
        T());
    }
  }
});
initCertificatePolicy({modal:E,close:_,getRole:()=>i.role,getName:()=>Ue()});
initDirectionalPartners({
  modal:E,close:_,getRole:()=>i.role,getName:()=>Ue(),refresh:R,button:d,
  getReferrals:()=>referredPartnerSnapshots(clientAppealsConfig()),
  renderOutgoingCollection:outgoingPartnerCollection,
  getDirectory:()=>P,openDirectory:()=>{if(se.open)_();$t();},
  openOwn:()=>openCertificatePolicy("settings",{partner:"factory"}),
  created:(partner,cert)=>{
    i.records.push({id:demoRandomId(),kind:"certificate",...newCertificateIdentity(),name:`Образец — не действует · ${cert.client}`,partner:partner.name,category:cert.offers.map(row=>`${row.name} ${row.discount}%`).join(", "),createdAt:new Date().toLocaleDateString("ru-RU"),directionalSample:true,prototypeRole:i.role});
  },
  resetSamples:()=>{i.records=i.records.filter(record=>!record.directionalSample || record.prototypeRole!==i.role);},
});
initPartnersRedesign({ E, d, D, r, se, getRole: () => i.role, getDirectory: () => P });
initAgentPartnersHub({
  getRole: () => i.role,
  inviteDirty: partnerInviteIsDirty,
  clearInviteDraft: clearPartnerInviteDraft,
  onAction: (action) => {
    closeAgentPartnersHub();
    if (action === "partner-hub") $t();
    else if (action === "external-partner") it("partner", !0);
  },
});
var coop = initCooperationControls({
  escape: r,
  button: d,
  icon: D,
  modal: E,
  close: _,
  refresh: () => {
    Ma();
    T();
  },
  notice: (message) => U(message),
  getPartner: reviewPartnerById,
  getCatalogPartner: (id) => G.find((partner) => partner.id === id),
  getRole: () => i.role,
  getScreen: () => i.screen,
  getEmployerRole: () => employeeEmployerRole() || (k() && J() ? Y : null),
  getDialog: () => se,
  clearReturnFocus: () => {
    i.returnFocus = null;
  },
  canManageTerms: () => ue(),
  onPaused: (partnerId) => {
    if (C?.partners?.includes(partnerId)) {
      C.partners = C.partners.filter((id) => id !== partnerId);
    }
  },
  openPartner: (partner) => {
    Oa("partners", partner, "partners");
    coop.onPartnerOpened?.(partner.id);
  },
});

initializeEntry(i);
if (["store", "company"].includes(i.role)) Y = i.role;
(function prototypeCabinetDeepLink() {
  const q = new URLSearchParams(location.search);
  const open = q.get("open");
  if (!open) return;
  const role = q.get("role");
  const allowedRoles = ["store", "company", "agent", "specialist", "employee"];
  if (role && allowedRoles.includes(role)) {
    i.role = role;
    if (["store", "company"].includes(role)) Y = role;
  }
  if (i.role === "specialist" && specTypeIds(q.get("spec")).length) i.workMode = specTypeIds(q.get("spec"));
  /* cab=c3 или cab=20: кабинет по специализации. Тип специалиста под него задаётся здесь же. */
  if (leadRole() && cabParamId(q.get("cab"))) applyLeadCab(cabParamId(q.get("cab")), true);
  if (i.role === "specialist" && cabInfo(cabParamId(q.get("cab")))?.v.role === "specialist") {
    const cab = cabInfo(cabSetSpec("specialist:self", cabParamId(q.get("cab"))));
    i.workMode = [cab.live === "orders" ? "doors" : "renovation"];
  }
  /* order=i1: заказ открывается сразу (С-4, К-4). */
  if (q.get("order") && cabParamId(q.get("cab"))) cabOpenOrder(careConfig().key, q.get("order"));
  if (q.get("inst") === "1" && ["store", "company", "specialist"].includes(i.role)) {
    if (i.role === "specialist") primeOrdersView(careConfig().key, "home");
    else primeInstall(careConfig().key, "home");
    if (q.get("w_open")) installLedger.pendingOpen = q.get("w_open");
  }
  if (["wallet", "payouts"].includes(open) && !q.has("proto_standalone")) {
    i.screen = "cabinet";
    i.page = "wallet";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    if (open === "payouts") showWalletSection(i.role, "payouts");
    return;
  }
  const r2Opens = new Set(["care", "procurement"]);
  if (open === "goods") {
    if (!role || !["store", "company"].includes(role)) {
      i.role = "company";
      Y = "company";
    }
    i.screen = "cabinet";
    i.page = "goods";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    return;
  }
  if (open === "clients") {
    i.screen = "cabinet";
    i.page = "clients";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    return;
  }
  if (open === "calc" && role === "agent") {
    i.screen = "cabinet";
    i.page = "home";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    return;
  }
  if (open === "calc") {
    if (!role) i.role = "specialist";
    if (i.role === "employee") { i.invite = "valid"; Y = Y || "store"; }
    i.screen = "cabinet";
    i.page = "calc";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    if (i.role === "specialist" && specTypeIds(q.get("spec")).length) i.workMode = specTypeIds(q.get("spec"));
    primeCalcHub(careConfig().key, { calc: q.get("ch_calc") || "", tab: q.get("ch_tab") || "calc", view: q.get("ch_view") || "", demo: Number(q.get("ch_demo")) || 0, ask: q.get("ch_ask") === "1" });
    return;
  }
  if (open === "install") {
    if (!role || !["store", "company", "employee"].includes(role)) { i.role = "store"; Y = "store"; }
    if (i.role === "employee") { i.invite = "valid"; Y = "store"; }
    i.screen = "cabinet";
    i.page = "install";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    const inView = q.get("in_view") || "orders";
    primeInstall(careConfig().key, inView === "orders" ? "home" : inView, { id: q.get("or_id") || "", calc: q.get("or_calc") || "" });
    return;
  }
  if (open === "orders") {
    i.role = "specialist";
    i.screen = "cabinet";
    i.page = "home";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    primeOrdersView(careConfig().key, q.get("or_view") === "pipe" ? "home" : q.get("or_view") || "home", { id: q.get("or_id") || "", calc: q.get("or_calc") || "", host: q.get("or_host") || "" });
    if (q.get("or_view") === "pipe") { if (!specTypeIds(q.get("spec")).length) i.workMode = ["doors"]; i.page = "routes"; primeOrdersPipe(careConfig().key, q.get("or_tab") || "orders"); if (q.get("q_calc")) saveQuoteFromCalc(careConfig().key, q.get("q_calc")); }
    if (q.get("or_host") === "routes") i.page = "routes";
    return;
  }
  if (open === "routes") {
    if (!role || !["specialist", "company", "employee"].includes(role)) i.role = "specialist";
    if (i.role === "company") Y = "company";
    if (i.role === "employee") { i.invite = "valid"; Y = "company"; }
    i.screen = "cabinet";
    i.page = "routes";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    primeRoutesView(careConfig().key, q.get("rt_view") || "list", { stage: q.get("rt_stage") || "", calc: q.get("rt_calc") || "", trPay: q.get("rt_tr_pay") || "" });
    return;
  }
  if (open === "certificate-policy" || open === "partners") {
    i.screen = "cabinet";
    i.page = "partners";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    return;
  }
  if (r2Opens.has(open)) {
    if (!role) {
      i.role = "store";
      Y = "store";
    }
    i.screen = "cabinet";
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    if (prototypeRelease() !== 2) {
      i.page = "home";
      i.notice =
        "«Забота» и «Закупки» открываются в релизе 2. Добавьте rc_demo_release=2 к ссылке или выберите R2 в панели макета.";
    } else {
      i.page = open;
    }
    return;
  }
  /* Остальные разделы меню (главная, профиль, сканер и т. д.): на них ведёт адрес, который кабинет записывает сам (syncCabinetAddress).
     Раздела нет в меню роли — откроется главная. */
  if (role && allowedRoles.includes(role) && !q.has("proto_standalone")) {
    if (i.role === "employee") { i.invite = "valid"; Y = "store"; }
    i.screen = "cabinet";
    i.page = open;
    enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
    syncPreviewProfileWizards(i.role);
    /* Сканер по адресу открывается тем же экраном, что и по кнопке «Принять сертификат». */
    if (open === "scanner" && receivingScannerEligible()) primeClientAppealsScan(clientAppealsConfig());
  }
})();
if (i.screen === "cabinet" && new URLSearchParams(location.search).has("open")) cabinetAddress = cabinetAddressKey();
if (i.screen === "cabinet") {
  applyCabinetPreviewSeeds(i.role);
}
yt();
R();
if (new URLSearchParams(location.search).get("open") === "certificate-policy") {
  openCertificatePolicy(new URLSearchParams(location.search).get("policy_tab") || "settings");
}
if (new URLSearchParams(location.search).get("proto_standalone") === "148") {
  queueMicrotask(() => protoCabinetTocStandalone(148));
}
(function bootProtoStandaloneDeepLink() {
  const q = new URLSearchParams(location.search);
  const pageN = parseStandaloneDeepLink(q);
  if (!pageN) return;
  const role = q.get("role");
  const allowedRoles = ["store", "company", "agent", "specialist", "employee"];
  if (role && allowedRoles.includes(role)) {
    i.role = role;
    if (["store", "company"].includes(role)) Y = role;
  }
  const open = q.get("open");
  i.screen = "cabinet";
  enterCabinetPreviewDrafts(i, { employerKey: Y, registering: false });
  syncPreviewProfileWizards(i.role);
  if (open === "partners") i.page = "partners";
  else if (open === "wallet" || open === "history") i.page = "wallet";
  else if (open === "clients") i.page = "clients";
  R();
  waitForCabinetReady({ getScreen: () => i.screen, timeoutMs: 9500 })
    .then(() => {
      if (open) {
        const navKey =
          open === "wallet" || open === "history"
            ? ["agent", "specialist"].includes(i.role)
              ? "bonus"
              : "settlements"
            : open === "partners"
              ? "partners"
              : open === "clients"
                ? "clients"
                : open;
        if (typeof navAllowedInRelease === "function" && navAllowedInRelease(navKey)) {
          const btn = document.querySelector(`[data-action="nav:${navKey}"]`);
          if (btn) {
            i.page = navKey === "bonus" || navKey === "settlements" ? "wallet" : navKey;
            btn.click();
          }
        }
      }
      return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    })
    .then(() => {
      ensureCabinetScreenForStandalone();
      if (R2_REPAIR_OBJECT_PAGES.has(pageN) && prototypeRelease() !== 2) {
        U("Страницы 141 и 142 открываются только в релизе R2 из раздела «Клиенты».", "info");
        return;
      }
      let openPageN = pageN;
      let embedCtx = resolveDeepLinkEmbedCtx(pageN, q);
      if (pageN === 144 && embedCtx?.purchaseSelectionRequired) {
        U(embedCtx.naMessage, "info");
        openPageN = 147;
        embedCtx = resolveDeepLinkEmbedCtx(147, q);
      }
      if (pageN === 143 && embedCtx?.partnerSelectionRequired) {
        U(embedCtx.naMessage, "info");
        return;
      }
      if (embedCtx?.missingRepairObject) {
        U(embedCtx.naMessage || "Объект ремонта не найден.", "info");
        return;
      }
      if (embedCtx?.assignmentUnavailable) {
        U(embedCtx.naMessage, "info");
        return;
      }
      if (!standaloneCanOpen(openPageN)) {
        U("Раздел недоступен для этой роли в демо.", "info");
        return;
      }
      if(openPageN===143) {
        const partner=P.find(p=>p.id===embedCtx.partnerId);
        if(partner) openPartnerCooperationEmbed(partner,embedCtx.collectionKey || "directory");
        return;
      }
      if (R2_REPAIR_OBJECT_PAGES.has(openPageN) && k() && !employeeRepairScopeAllowsDemo(i.scope)) {
        U(
          "Объекты ремонта недоступны в назначенной области сотрудника в демо. Смените область или откройте от имени роли с полным доступом.",
          "info",
        );
        return;
      }
      if (R2_REPAIR_OBJECT_PAGES.has(openPageN)) {
        i.page = "clients";
        R();
        if (embedCtx.repairObjectId) {
          primeClientAppealsRepairObject(clientAppealsConfig(), embedCtx.repairObjectId);
        }
      }
      const extraQuery =
        openPageN === 143 && embedCtx.partnerId
          ? `partner_id=${encodeURIComponent(embedCtx.partnerId)}`
          : openPageN === 144 && embedCtx.purchaseCtx?.index != null
            ? `purchase=${encodeURIComponent(String(embedCtx.purchaseCtx.index))}`
            : "";
      ensureStandaloneHost().openStandalone(openPageN, {
        returnCtx: {
          page: i.page,
          role: i.role,
          restoreRepair: embedCtx.r2Repair
            ? snapshotClientAppealsRepairState(clientAppealsConfig())
            : null,
        },
        embedCtx,
        extraQuery,
      });
      standaloneHost?.afterCabinetRender?.();
    })
    .catch(() => {});
})();
