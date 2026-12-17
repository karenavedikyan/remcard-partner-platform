// Лист «Акт сверки взаимных расчётов». Данные приходят в адресе (их готовит partner/settlement-act.js), лист их только рисует.
// Открывается общим просмотром документов (doc-view.js); «Скачать PDF» делает общий компонент doc-pdf.js.
(function () {
  var LOC = window.__rcDocParams || location, root = document.documentElement;
  if (/[?&]framed=1(&|$)/.test(LOC.search)) root.classList.add("framed");
  /* Отдельно открытая страница без данных показывает учебный пример. */
  var demo = { from: "2026-10-01", to: "2026-10-14", period: "01.10.2026 — 14.10.2026", partnerName: "Дом материалов", file: "Акт сверки Дом материалов 01.10.2026-14.10.2026", acts: [{
    our: { name: "ООО «Мастерская интерьера» · демо", inn: "0000000102", kpp: "000000002" }, partner: { name: "ООО «Дом материалов Юг» · демо", inn: "0000000101", kpp: "000000001" },
    opening: 0, dt: 650000, kt: 850000, closing: -200000, conclusion: "На 14.10.2026 задолженность ООО «Мастерская интерьера» · демо перед ООО «Дом материалов Юг» · демо составляет 2 000,00 ₽ (Две тысячи рублей 00 копеек).",
    rows: [{ date: "08.10.2026", doc: "Вознаграждение по заказу ЗАК-1001", dt: 100000, kt: 0 }, { date: "09.10.2026", doc: "Отмена обязательства по заказу ЗАК-1001", dt: 0, kt: 100000 }, { date: "10.10.2026", doc: "Вознаграждение по заказу ЗАК-1002", dt: 500000, kt: 0 }, { date: "11.10.2026", doc: "Оплата по заказу ЗАК-1002 (безналичный расчёт)", dt: 0, kt: 200000 }, { date: "13.10.2026", doc: "Вознаграждение по заказу ЗАК-1003", dt: 0, kt: 550000 }, { date: "14.10.2026", doc: "Оплата по заказу ЗАК-1003 (безналичный расчёт)", dt: 50000, kt: 0 }],
  }] };
  var data = null;
  try { var h = (LOC.hash || "").replace(/^#/, ""); if (h) data = JSON.parse(decodeURIComponent(escape(atob(h)))); } catch (e) { data = null; }
  if (!data || !data.acts) data = demo;
  var BLANK = "____________________";
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var fmt = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var money = function (k) { return fmt.format(k / 100); };
  var day = function (iso) { return iso.split("-").reverse().join("."); };
  var req = function (p) { return [p.inn ? "ИНН " + p.inn : "", p.kpp ? "КПП " + p.kpp : ""].filter(Boolean).join(" · "); };
  /* Строка сумм: наша сторона и зеркально сторона партнёра. В строках операций пустая сумма не печатается, в итогах — 0,00. */
  var sums = function (dt, kt, keepZero) {
    var cell = function (v, t) { return '<td data-t="' + t + '"' + (v ? "" : ' class="z"') + ">" + (v || keepZero ? money(v) : "") + "</td>"; };
    return cell(dt, "our-dt") + cell(kt, "our-kt") + '<td class="gap"></td>' + cell(kt, "p-dt") + cell(dt, "p-kt");
  };
  var saldo = function (v) { return sums(v > 0 ? v : 0, v < 0 ? -v : 0, true); };
  function page(a) {
    var our = a.our.name || BLANK, partner = a.partner.name;
    var party = function (label, p, name) { return '<div class="act-party"><small>' + label + "</small><b>" + esc(name) + "</b>" + (req(p) ? "<span>" + esc(req(p)) + "</span>" : "") + "</div>"; };
    var sign = function (name) { return "<div><b>От " + esc(name) + '</b><div class="ln"><i>подпись</i><i>фамилия, инициалы</i></div><p class="mp">М. П.</p></div>'; };
    return '<article class="page" data-testid="act-page">' +
      '<header class="act-top"><div><h1>Акт сверки взаимных расчётов</h1><p data-testid="act-period">за период ' + esc(data.period) + '</p></div><span class="act-mark">RemCard</span></header>' +
      '<section class="act-parties">' + party("Сторона 1", a.our, our) + party("Сторона 2", a.partner, partner) + "</section>" +
      '<p class="act-lead">Стороны составили настоящий акт о том, что состояние взаимных расчётов по данным учёта следующее:</p>' +
      '<table class="act-table" data-testid="act-table"><colgroup><col class="c-date"><col><col class="c-sum"><col class="c-sum"><col class="c-gap"><col class="c-sum"><col class="c-sum"></colgroup>' +
      '<thead><tr><th rowspan="2">Дата</th><th rowspan="2" class="l">Документ</th><th colspan="2" class="grp">По данным ' + esc(our) + ', ₽</th><th rowspan="2" class="gap"></th><th colspan="2" class="grp">По данным ' + esc(partner) + ", ₽</th></tr>" +
      "<tr><th>Дебет</th><th>Кредит</th><th>Дебет</th><th>Кредит</th></tr></thead><tbody>" +
      '<tr class="sum" data-testid="act-opening"><td colspan="2">Сальдо на ' + day(data.from) + "</td>" + saldo(a.opening) + "</tr>" +
      a.rows.map(function (r) { return '<tr data-testid="act-row"><td>' + esc(r.date) + '</td><td class="l">' + esc(r.doc) + "</td>" + sums(r.dt, r.kt, false) + "</tr>"; }).join("") +
      (a.rows.length ? "" : '<tr><td colspan="7" class="l">За период операций нет.</td></tr>') +
      '<tr class="sum" data-testid="act-turnover"><td colspan="2">Обороты за период</td>' + sums(a.dt, a.kt, true) + "</tr>" +
      '<tr class="sum end" data-testid="act-closing"><td colspan="2">Сальдо на ' + day(data.to) + "</td>" + saldo(a.closing) + "</tr>" +
      "</tbody></table>" +
      '<p class="act-result" data-testid="act-result">' + esc(a.conclusion) + "</p>" +
      '<section class="act-sign" data-testid="act-sign">' + sign(our) + sign(partner) + "</section>" +
      '<p class="act-foot">Сформировано в RemCard · учебные данные. В акт входят подтверждённые обязательства и выплаты; суммы «в ожидании» не включены.</p></article>';
  }
  var $acts = document.getElementById("acts");
  var blank = data.acts.some(function (a) { return !a.our.name; });
  $acts.innerHTML = (blank ? '<p class="warn" data-pdf-skip data-testid="act-warn">Ваши реквизиты не заполнены, поэтому название вашей стороны в акте пустое. Заполните «Реквизиты» в кабинете или впишите название от руки.</p>' : "") + data.acts.map(page).join("");
  document.title = (data.file || "Акт сверки") + " · RemCard";
  window.rcDocPdf.target = function () { return { name: data.file || "Акт сверки" }; };
  document.getElementById("pdf").addEventListener("click", function () { var b = this, t = b.textContent; b.disabled = true; b.textContent = "Готовим PDF…"; window.rcDocPdf.run().then(function () { b.disabled = false; b.textContent = t; }); });
  /* На узком экране лист А4 уменьшается до ширины экрана (только на экране, в файле без изменений). */
  var fit = function () { var k = Math.min(1, (root.clientWidth - 16) / 794); document.querySelectorAll(".page").forEach(function (p) { p.style.setProperty("--fit", k.toFixed(3)); }); };
  fit(); window.addEventListener("resize", fit);
})();
