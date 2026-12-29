(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rub(n) { return Math.round(n).toLocaleString("ru-RU") + " ₽"; }
  var demo = {
    obj: { client: "Иванова Мария", phone: "+7 900 000 00 00", address: "г. Краснодар, ул. Примерная, 10, кв. 25" },
    model: { name: "Скандинавия 01", maker: "Фабрика «Север»" },
    per: [
      { n: 1, room: "Кухня", type: "Межкомнатная", size: "870 × 2050, стена 300", lines: ["Полотно 800 мм", "Коробка", "Наличник 5 шт", "Остаток 235 мм: 2 комплекта добора 150 и стыковочная планка"] },
      { n: 2, room: "Спальня", type: "Межкомнатная", size: "770 × 2070, стена 100", lines: ["Полотно 600 мм", "Коробка", "Наличник 5 шт", "Добор 100: общий комплект с проёмом 3"] },
      { n: 3, room: "Прихожая", type: "Входная", size: "1000 × 2050, стена 250", lines: ["Наличник 2,5 шт", "Добор 200, остаток 185 мм"] }
    ],
    rows: [["Полотно 800 мм", 1, 9800], ["Полотно 600 мм", 1, 9800], ["Коробка", 5, 1570], ["Добор 100 мм", 3, 1180], ["Добор 150 мм", 5, 1670], ["Добор 200 мм", 3, 2160], ["Стыковочная планка", 3, 780], ["Наличник", 13, 590], ["Петли", 4, 440], ["Ручка", 2, 1180], ["Замок", 2, 780]],
    disc: 5
  };
  if (/[?&]framed=1(&|$)/.test((window.__rcDocParams || location).search)) document.documentElement.classList.add("framed");
  /* edit=1: просмотр открыт из раздела «Калькулятор» — перед выгрузкой можно внести клиента, логотип и данные отправителя. */
  var EDIT = /[?&]edit=1(&|$)/.test((window.__rcDocParams || location).search);
  if (EDIT) document.documentElement.classList.add("edit-on");
  /* Инициалы для знака без логотипа: первые буквы двух слов названия. */
  function initials(n) { var w = String(n || "?").trim().split(/\s+/); return ((w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : w[0].slice(0, 2)) || "?").toUpperCase(); }
  var HOST = null; try { HOST = window.parent && window.parent !== window ? window.parent : null; } catch (e) { HOST = null; } /* данные отправителя помнит кабинет, пока открыта страница */ /* открыт в общем просмотре документов: своя панель не нужна */
  var OWN = window.__offerDoc === "sheet" || window.__offerDoc === "blank";
  var base = OWN ? null : demo, data = base;
  try { var h = ((window.__rcDocParams || location).hash || window.__offerHash || "").replace(/^#/, ""); if (h) data = JSON.parse(decodeURIComponent(escape(atob(h)))); } catch (e) { data = base; }
  var P = { company: "Оптовик", manager: "Менеджер по дверям", phone: "+7 861 000 00 00", messenger: "Telegram, MAX: +7 900 000 00 00", email: "sales@optovik.example", site: "optovik.example", address: "г. Краснодар, ул. Складская, 1", note: "Предложение рассчитано по данным замера. Окончательная стоимость подтверждается менеджером при оформлении заказа.", logo: "" };
  /* Составляет клиент на сайте: отправитель всегда RemCard (как в коде кабинета), данных партнёра и логотипа нет. */
  var RC = { company: "RemCard", manager: "Консультант RemCard", phone: "+7 495 000-00-00", messenger: "remcard.ru", email: "hello@remcard.ru", site: "remcard.ru", address: "Россия", note: "Предложение рассчитано по данным замера. Окончательная стоимость подтверждается при оформлении заказа.", logo: "" };
  var INST = { company: "Игорь Волков", manager: "Игорь Волков", phone: "+7 918 222 33 44", messenger: "Telegram, MAX: +7 918 222 33 44", email: "volkov@example.ru", site: "установка дверей", address: "г. Краснодар", note: "Расчёт сделан по данным замера." };
  if (EDIT) { Object.assign(P, INST, data.generic ? { site: "" } : data.site ? { site: data.site } : {}); try { if (HOST && HOST.__rcOfferProfile) Object.assign(P, HOST.__rcOfferProfile); } catch (e) { /* профиль не передан */ } }
  if (EDIT) { try { if (HOST && HOST.document.documentElement.getAttribute("data-theme") === "dark") document.documentElement.setAttribute("data-theme", "dark"); } catch (e) { /* тема кабинета недоступна: остаётся светлая */ } }
  /* Заявка продавцу: данные клиента и свои данные можно убрать из документа — остаётся суть заявки (позиции и количество).
     Выбор приходит с документом (data.hide), в просмотре из кабинета его помнит кабинет, пока открыта страница. */
  var HIDE = { client: false, me: false };
  try { if (data && data.hide) Object.assign(HIDE, data.hide); if (EDIT && HOST && HOST.__rcReqHide) Object.assign(HIDE, HOST.__rcReqHide); } catch (e) { /* выбор не передан */ }
  function keepHide() { try { if (EDIT && HOST) HOST.__rcReqHide = Object.assign({}, HIDE); } catch (e) { /* кабинет недоступен */ } }
  function keepProfile() { try { if (EDIT && HOST) HOST.__rcOfferProfile = Object.assign({}, P); } catch (e) { /* кабинет недоступен */ } }
  var DOC = { kp: "Коммерческое предложение", req: "Заявка продавцу", sheet: "Лист установщика", blank: "Бланк замера", task: "Задание монтажникам" };
  /* Демо для страницы «Лист установщика», когда данные расчёта не переданы. */
  var demoSheet = {
    doc: "sheet", by: "inst", goods: false, order: "15",
    obj: { client: "Олег Петров", phone: "+7 918 222 33 44", address: "Краснодар, ул. Северная, 255, кв. 12" },
    model: { name: "", maker: "" },
    per: [
      { n: 1, room: "Спальня", type: "Межкомнатная", size: "880 × 2120, стена 160", lines: ["Наличник 5 шт", "Добор 100, остаток 95 мм"], inst: ["Петли слева", "Пол: чистовой", "Демонтаж старой двери"], note: "Стена из газоблока, проводка слева.", photos: 2 },
      { n: 2, room: "Гостиная", type: "Межкомнатная, двустворчатая", size: "1300 × 2060, стена 200", lines: ["Наличник 5 шт", "Добор 150, остаток 135 мм"], inst: ["Петли справа", "Полотна 650 и 650 мм, главное левое", "Пол: чистовой"], note: "", photos: 0 },
      { n: 3, room: "Кладовая", type: "Межкомнатная, скрытая", size: "780 × 2050, стена 120", lines: ["Скрытый короб в комплекте"], inst: ["Петли слева", "Открывается на себя", "Пол: стяжка"], note: "", photos: 0 }
    ],
    rows: [],
    svc: { rows: [["Установка межкомнатной двери", "1 проём", 4500, 4500], ["Установка двустворчатой двери", "1 проём", 9000, 9000], ["Установка скрытой двери", "1 проём", 8000, 8000], ["Надбавка за высоту", "проём 1: +5 %", null, 225], ["Монтаж доборов", "2 проёма", 1000, 2000], ["Монтаж наличников", "4 стороны", 500, 2000], ["Врезка петель", "4 двери", 600, 2400], ["Врезка замка", "3 шт", 600, 1800], ["Установка ручки", "4 шт", 300, 1200], ["Демонтаж старой двери", "1 проём", 800, 800]], adj: null, total: 31925, none: 0, exec: { who: "Руслан Гаджиев", pay: 22348, basis: "70 % от суммы услуг" } }
  };
  function render() {
    /* Бланк замера — тот же лист без работ, цен и оплаты: проёмы, размеры, комплектация, заметки. */
    var doc = DOC[data.doc] ? data.doc : "kp", blank = doc === "blank", kp = doc === "kp", task = doc === "task", sheet = doc === "sheet" || blank || task, req = doc === "req";
    var goods = !blank && data.goods !== false && data.rows && data.rows.length, sv = !req && !blank && data.svc ? data.svc : null;
    var SITE = data.cx === "site", Q = SITE ? RC : EDIT ? P : data.by === "inst" ? (data.site ? Object.assign({}, INST, { site: data.site }) : INST) : P, LB = data.lab || {};
    var sum = 0, none = 0;
    if (goods) data.rows.forEach(function (r) { if (r[2] == null || r[2] === "") none++; else sum += r[1] * r[2]; });
    var dp = Math.min(Math.max(+data.disc || 0, 0), 100), dsc = Math.round(sum * dp / 100), gtotal = sum - dsc;
    var total = gtotal + (sv ? sv.total : 0);
    var d = new Date(), ds = d.toLocaleDateString("ru-RU");
    var o = data.obj || {}, m = data.model || {};
    var who = sv && sv.exec && sv.exec.who ? sv.exec.who : Q.manager;
    var gen = !!data.generic, hc = req && HIDE.client, hm = req && HIDE.me, addr = hc ? "" : o.address || "";
    /* Задание монтажникам: слева получатель (как в заявке продавцу), справа объект и заказчик — монтажнику нужен адрес и телефон. */
    var right = task ? (o.address || o.client || o.phone ? '<div class="box"><small>' + (o.address ? "Объект" : "Заказчик") + '</small><b>' + esc(o.address || o.client || o.phone) + '</b>' + esc((o.address ? [o.client, o.phone] : [o.client ? o.phone : ""]).filter(Boolean).join(" · ")) + '</div>' : gen ? '<div class="box"><small>Расчёт</small><b>' + esc(data.title || "Расчёт") + '</b>' + esc(data.meta || "") + '</div>' : "")
      : gen ? '<div class="box"><small>Расчёт</small><b>' + esc(data.title || "Расчёт") + '</b>' + esc(data.meta || "") + '</div>' : blank ? '<div class="box"><small>Замер выполнил</small><b>' + esc(Q.manager) + '</b>' + esc(Q.phone) + '</div>'
      : sheet ? '<div class="box"><small>Исполнитель</small><b>' + esc(who) + '</b>' + (sv ? (sv.exec.pay != null ? 'Оплата за заказ: <b style="display:inline">' + rub(sv.exec.pay) + '</b>' + (sv.exec.basis ? "<br>" + esc(sv.exec.basis) : "") : "Оплата по договорённости") : "Оплата не указана") + '</div>'
      : req && data.mat ? (hc ? '<div class="box"><small>Заявка</small><b>Расходные материалы на работу</b></div>' : '<div class="box"><small>Для клиента</small><b>' + esc(o.client || "Клиент") + '</b>Расходные материалы на работу</div>')
      : goods || req ? '<div class="box"><small>' + esc(LB.model || "Модель двери") + '</small><b>' + esc(m.name && goods ? m.name : "Подобрать по размерам") + '</b>' + esc(goods ? m.maker || "" : "") + (kp ? '<br>Менеджер: ' + esc(Q.manager) : "") + '</div>'
      : '<div class="box"><small>Исполнитель</small><b>' + esc(Q.company) + '</b>' + esc(Q.phone) + '</div>';
    /* Заявка продавцу: отправитель стоит в шапке, слева — получатель с логотипом (продавец из RemCard) или плиткой с инициалами. */
    var toMark = data.to ? '<span class="tologo">' + (data.toLogo ? '<img src="' + esc(data.toLogo) + '" alt="">' : esc(initials(data.to))) + '</span>' : "";
    var left = task ? (data.to ? '<div class="box box--to">' + toMark + '<div><small>Кому</small><b>' + esc(data.to) + '</b>' + (gen && (o.address || o.client || o.phone) ? esc(data.title || "") : "") + '</div></div>' : '<div class="box"><small>Исполнитель</small><b>Не указан</b></div>')
      : req ? (data.to ? '<div class="box box--to">' + toMark + '<div><small>Кому</small><b>' + esc(data.to) + '</b>' + (addr ? "Объект: " + esc(addr) : "") + '</div></div>'
        : addr ? '<div class="box"><small>Объект</small><b>' + esc(addr) + '</b></div>'
        : hm ? "" : '<div class="box"><small>От кого</small><b>' + esc(Q.company) + '</b>' + esc(Q.phone) + '</div>')
      : '<div class="box"><small>Заказчик</small><b>' + esc(o.client || o.phone || "Не указан") + '</b>' + esc(o.client ? o.phone || "" : "") + (o.address ? "<br>" + esc(o.address) : "") + '</div>';
    /* Задание по расчёту с чертежами (потолки, полы): помещения и заметка монтажникам — те же строки, что в виде «Монтажникам». */
    var rooms = task && data.rooms && data.rooms.length ? '<h3>Помещения</h3><table><tbody>' + data.rooms.map(function (r, i) { return "<tr><td>" + (i + 1) + "</td><td>" + esc(r) + "</td></tr>"; }).join("") + '</tbody></table>' + (data.crewNote ? '<div style="font-size:12px;color:var(--muted);margin-top:6px">' + esc(data.crewNote) + '</div>' : "") : "";
    var per = gen || (req && data.mat) ? rooms : '<h3>' + esc(LB.per || "Проёмы") + '</h3><table><thead><tr><th>№</th><th>' + esc(LB.c2 || "Проём") + '</th><th>' + esc(LB.c3 || "Размер, мм") + '</th><th>' + (sheet ? esc(LB.c4 || "Комплектация и установка") : "Состав") + '</th>' + (sheet ? "<th>Заметка, фото</th>" : "") + '</tr></thead><tbody>' +
      data.per.map(function (p) { var ln = p.lines.concat(sheet && p.inst ? p.inst : []); return "<tr><td>" + p.n + "</td><td><b>" + esc(p.room || "Проём") + "</b><br>" + esc(p.type) + "</td><td>" + esc(p.size) + "</td><td>" + ln.map(esc).join(", ") + "</td>" + (sheet ? "<td>" + esc(p.note || "") + (p.photos ? (p.note ? "<br>" : "") + "Фото: " + p.photos + " шт" : "") + (!p.note && !p.photos ? "—" : "") + "</td>" : "") + "</tr>"; }).join("") + '</tbody></table>';
    var spec = !goods ? "" : kp ? '<h3>' + (sv ? "Товары" : "Спецификация") + '</h3><table><thead><tr><th>Позиция</th><th class="r">Кол-во</th><th class="r">Цена за шт.</th><th class="r">Сумма</th></tr></thead><tbody>' +
      data.rows.map(function (r) { var pr = r[2] == null || r[2] === ""; return "<tr><td>" + esc(r[0]) + '</td><td class="r">' + String(r[1]).replace(".", ",") + ' ' + (r[3] || "шт") + '</td><td class="r">' + (pr ? '<span class="na">по запросу</span>' : rub(r[2])) + '</td><td class="r">' + (pr ? "—" : rub(r[1] * r[2])) + "</td></tr>"; }).join("") + '</tbody></table>'
      : '<h3>' + (req ? (data.mat ? "Что нужно" : "Товары") : (LB.kit || "Комплектация")) + '</h3><table><thead><tr><th>Позиция</th><th class="r">Кол-во</th></tr></thead><tbody>' + data.rows.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="r">' + String(r[1]).replace(".", ",") + (data.mat ? "" : " " + esc(r[3] || "шт")) + '</td></tr>'; }).join("") + '</tbody></table>';
    var svc = !sv ? "" : kp ? '<h3>Услуги</h3><table><thead><tr><th>Работа</th><th class="r">Кол-во</th><th class="r">Цена</th><th class="r">Сумма</th></tr></thead><tbody>' +
      sv.rows.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td><td class="r">' + (r[2] == null ? (r[3] == null ? '<span class="na">по запросу</span>' : "") : rub(r[2])) + '</td><td class="r">' + (r[3] == null ? "—" : rub(r[3])) + "</td></tr>"; }).join("") +
      (sv.adj ? '<tr><td colspan="3">' + esc(sv.adj[0]) + '</td><td class="r">' + (sv.adj[1] < 0 ? "− " : "+ ") + rub(Math.abs(sv.adj[1])) + '</td></tr>' : "") + '</tbody></table>'
      : task ? '<h3>Работы</h3><table><thead><tr><th>Работа</th><th class="r">Объём</th><th class="r">Оплата за ед.</th><th class="r">Сумма</th></tr></thead><tbody>' + sv.rows.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td><td class="r">' + rub(r[2]) + '</td><td class="r">' + rub(r[3]) + "</td></tr>"; }).join("") + '</tbody></table>'
      : '<h3>Работы</h3><table><thead><tr><th>Работа</th><th class="r">Кол-во</th></tr></thead><tbody>' + sv.rows.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join("") + '</tbody></table>';
    var nn = none + (sv && kp ? sv.none : 0);
    var tot = kp ? '<div class="tot">' + (sv ? (goods ? '<div><span>Товары' + (dsc ? ", скидка " + dp + " %" : "") + '</span><b>' + rub(gtotal) + '</b></div>' : "") + '<div><span>Услуги</span><b>' + rub(sv.total) + '</b></div>' : '<div><span>Стоимость без скидки</span><b>' + rub(sum) + '</b></div>' + (dsc ? '<div><span>Скидка ' + dp + ' %</span><b>− ' + rub(dsc) + '</b></div>' : "")) + '<div class="big"><span>Итого</span><span>' + rub(total) + '</span></div>' +
      (dsc && !sv ? '<div class="save"><span>Ваша выгода</span><span>' + rub(dsc) + '</span></div>' : "") + (nn ? '<div style="font-size:11px;color:#8a5a12">Цена по ' + nn + ' поз. уточняется, в итог не включена.</div>' : "") + '</div>'
      : sheet && sv && sv.exec.pay != null ? '<div class="tot"><div class="big"><span>' + (task ? "К оплате за работу" : "Вам за заказ") + '</span><span>' + rub(sv.exec.pay) + '</span></div><div style="font-size:11px;color:var(--muted)">' + (task ? "Цены для клиента и сумма заказа в задании не показываются." : "Цены товара и сумма заказа в листе не показываются.") + '</div></div>' : "";
    var sign = kp && sv ? '<div class="sign"><span>Согласовано до начала работ: ____________________</span><span>Работы принял: ____________________</span></div>' : blank ? '<div class="sign"><span>Замер выполнил: ____________________</span><span>С размерами согласен: ____________________</span></div>' : sheet ? '<div class="sign"><span>Работы выполнил: ____________________</span><span>Работы принял: ____________________</span></div>' : "";
    /* QR-код ведёт на страницу документа по ссылке: КП — у клиента, заявка — у продавца, задание — у монтажников.
       Ссылку даёт кабинет (data.link); на отдельной странице макета стоит условная. */
    var link = kp || req || task ? String(data.link || "remcard.ru/r/" + (kp ? "kp" : req ? "z" : "m") + "0001").replace(/^https?:\/\//, "") : "";
    var qr = link && window.rcQr ? '<div class="qr" data-testid="doc-qr"><span class="qr__t"><b>' + (kp ? "КП онлайн" : req ? "Заявка онлайн" : "Задание онлайн") + '</b>' + (req ? "наведите камеру телефона" : esc(link)) + '</span><span class="qr__c">' + window.rcQr("https://" + link) + '</span></div>' : "";
    $page.setAttribute("data-doc", doc);
    $page.innerHTML =
      '<div class="hd' + (hm ? " hd--rc" : "") + '">' + (hm ? "" : '<div class="logo">' + (!SITE && P.logo ? '<img src="' + P.logo + '" alt="">' : esc(initials(Q.company))) + '</div>' +
      '<div class="hd__c"><b>' + esc(Q.company) + '</b><span>' + esc(Q.phone) + (Q.site ? ' · ' + esc(Q.site) : '') + '</span></div>') +
      '<div class="hd__r"><span class="rcb"><svg width="32" height="32" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#c4292f"/><path d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg><span class="rcb__t"><b>remcard<span>.</span></b><small>' + (req ? "расчёт и закупка для ремонта" : task ? "расчёт и монтаж для ремонта" : "калькулятор ремонта") + '</small></span></span></div></div>' +
      '<h1>' + (req && data.mat ? "Заявка на материалы" : DOC[doc]) + '</h1><div class="meta">' + (kp ? "№ КП-0001" : req ? "№ З-0001" : task ? "№ М-0001" : "Заказ № " + esc(data.order || "0001")) + ' от ' + ds + ' · Демо-данные</div>' +
      '<div class="two">' + left + right + '</div>' + per + spec + svc + tot + sign +
      '<div class="ct"><div style="font-size:11px;color:var(--muted);margin-bottom:8px">' + esc(req ? (data.mat ? "Прошу подтвердить наличие и цену." : "Заявка — запрос цен и наличия, не заказ. Цены покупателя и работы в документ не входят.") : blank ? (LB.blankNote || "Размеры в миллиметрах, сняты на объекте. Вопросы по замеру задавайте мастеру.") : task ? "Задание составлено по расчёту. Вопросы задавайте автору расчёта." : sheet ? "Лист составлен по данным замера. Вопросы по заказу задавайте автору расчёта." : Q.note) + '</div>' + (hm && !qr ? "" : '<div class="ct__row">') + (hm ? "" : '<div class="ct__in"><b>' + (blank ? "Мастер по замеру" : sheet ? "Автор расчёта" : "Как с нами связаться") + '</b>' +
      '<span><em>' + (SITE ? "Контакт" : data.by === "inst" ? "Мастер" : "Менеджер") + ':</em> ' + esc(Q.manager) + '</span><span><em>Телефон:</em> ' + esc(Q.phone) + '</span><span><em>Мессенджер:</em> ' + esc(Q.messenger) + '</span><span><em>E-mail:</em> ' + esc(Q.email) + '</span>' + (data.by === "inst" ? "" : '<span><em>Сайт:</em> ' + esc(Q.site) + '</span>') + '<span><em>Адрес:</em> ' + esc(Q.address) + '</span></div>') + qr + (hm && !qr ? "" : '</div>') +
      (req || task ? '<div class="ft ft--rc"><svg width="18" height="18" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#c4292f"/><path d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/></svg><span>' + (task ? "<b>Задание составлено в RemCard</b> · расчёт, закупка и задание монтажникам в одном месте" : "<b>Заявка составлена в RemCard</b> · расчёт, заявка продавцу и счёт в одном месте") + '</span><span class="ft__u">remcard.ru</span></div></div>'
        : '<div class="ft"><span>' + (hm ? "" : esc(Q.company)) + '</span><span>Макет на согласование · демо-данные</span></div></div>');
  }
  if (!data) data = demoSheet;
  if (window.__offerDoc === "blank" && data === demoSheet) data = Object.assign({}, demoSheet, { doc: "blank" });
  var $page = document.getElementById("page");
  if ($page) {
  document.querySelectorAll("[data-p]").forEach(function (i) { i.value = P[i.getAttribute("data-p")]; i.addEventListener("input", function () { P[i.getAttribute("data-p")] = i.value; keepProfile(); render(); }); });
  document.querySelectorAll("[data-o]").forEach(function (i) { var k = i.getAttribute("data-o"); data.obj = data.obj || {}; i.value = data.obj[k] || ""; i.addEventListener("input", function () { data.obj[k] = i.value; render(); }); });
  /* Панель над документом: строка раздела показывает, что сейчас указано; логотип — своя кнопка и знак-превью. */
  var $logoPrev = document.getElementById("logoPrev"), $logoDel = document.getElementById("logoDel");
  var REQ = EDIT && data.doc === "req";
  var EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3 3.9M6.6 6.6A17.2 17.2 0 0 0 2 12s3.5 7 10 7a10.4 10.4 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m3 3 18 18"/></svg>';
  /* Кнопка стоит в строке раздела и не раскрывает его: одно касание убирает данные из заявки или возвращает их. */
  document.querySelectorAll("[data-hide]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); var k = b.getAttribute("data-hide"); HIDE[k] = !HIDE[k]; keepHide(); panel(); render(); }); });
  var panel = function () {
    var o = data.obj || {}, sc = document.querySelector('[data-sum="client"]'), sm = document.querySelector('[data-sum="me"]');
    if (sc) sc.textContent = REQ && HIDE.client ? "скрыто в заявке" : [o.client, o.phone].filter(Boolean).join(" · ") || "не указан";
    if (sm) sm.textContent = REQ && HIDE.me ? "скрыто в заявке" : [P.company, P.phone].filter(Boolean).join(" · ");
    document.querySelectorAll("[data-hide]").forEach(function (b) { var off = HIDE[b.getAttribute("data-hide")]; b.hidden = !REQ; b.setAttribute("aria-pressed", off ? "true" : "false"); b.innerHTML = (off ? EYE_OFF : EYE) + "<span>" + (off ? "Показать" : "Скрыть") + "</span>"; });
    if ($logoPrev) $logoPrev.innerHTML = P.logo ? '<img src="' + P.logo + '" alt="">' : esc(initials(P.company));
    if ($logoDel) $logoDel.hidden = !P.logo;
  };
  document.querySelectorAll("[data-p],[data-o]").forEach(function (i) { i.addEventListener("input", panel); });
  document.getElementById("logo").addEventListener("change", function (e) { var f = e.target.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { P.logo = fr.result; keepProfile(); panel(); render(); }; fr.readAsDataURL(f); e.target.value = ""; });
  if ($logoDel) $logoDel.addEventListener("click", function () { P.logo = ""; keepProfile(); panel(); render(); });
  /* Отдельная страница макета: оба раздела раскрыты. В просмотре из кабинета на широком экране раскрыт «Заказчик», на телефоне оба свёрнуты — документ виден сразу. */
  document.querySelectorAll(".eg").forEach(function (d) { d.open = !EDIT || (d.getAttribute("data-eg") === "client" && document.documentElement.clientWidth >= 700); });
  panel();
  /* «Скачать PDF» — общий компонент doc-pdf.js: и своя кнопка страницы, и кнопка общего просмотра. */
  window.rcDocPdf.target = function () { return { name: (DOC[data.doc] || DOC.kp) + " №" + (data.order || "0001") }; };
  document.getElementById("print").addEventListener("click", function () { var b = this, t = b.textContent; b.disabled = true; b.textContent = "Готовим PDF…"; window.rcDocPdf.run().then(function () { b.disabled = false; b.textContent = t; }); });
  if (data.doc === "blank") { document.title = "Бланк замера · макет PDF · RemCard"; var h2 = document.querySelector('.edit h2, [data-eg="me"] .eg__t'), nt = document.querySelector(".edit .note"); if (h2) h2.textContent = "Бланк замера"; if (nt) nt.textContent = (data.lab && data.lab.editNote) || "Документ замера: проёмы, размеры, комплектация и заметки. Цен, работ и оплаты в нём нет."; }
  render();
  /* На узком экране лист А4 уменьшается до ширины экрана (только на экране, печать без изменений). */
  var fitPage = function () { var cw = document.documentElement.clientWidth, k = Math.min(1, (cw - (EDIT && cw > 600 ? 32 : 16)) / 794); $page.style.setProperty("--fit", k.toFixed(3)); };
  fitPage(); window.addEventListener("resize", fitPage);
  } else {
    window.RCOffer = function (el, hash) { $page = el; try { var hh = (hash || "").replace(/^#/, ""); data = hh ? JSON.parse(decodeURIComponent(escape(atob(hh)))) : demo; } catch (e) { data = demo; } render(); };
  }
})();
