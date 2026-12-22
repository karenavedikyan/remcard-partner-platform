/* Расчёт по направлению в кабинете специалиста: плитка, обои, сантехника.
   Тот же каркас, что у расчёта дверей (wizard.css). Цены работ — как в «Моих расценках» (демо), цены материалов можно править.
   Просчёт сохраняется сам при выходе, если есть сумма (параметр q_calc), как у дверей. Состояние хранится только на странице. */
(function () {
  "use strict";
  var IC = {sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',route:'<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',shake:'<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',home:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',ticket:'<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',wallet:'<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',chev:'<path d="m9 18 6-6-6-6"/>',calc:'<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M8 6h8"/><path d="M16 14v4"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',trash:'<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'};
  function ic(n) { return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + "</svg>"; }
  var QP = new URLSearchParams(location.search), DIR = ["tiles", "wallpaper", "plumbing"].indexOf(QP.get("dir")) >= 0 ? QP.get("dir") : "tiles";
  var SPEC = (QP.get("spec") || "").replace(/[^a-z,_-]/gi, "");
  var BASE = "../partner/index.html?role=specialist&dataset=demo" + (SPEC ? "&spec=" + SPEC : "");
  var BACK = BASE + "&open=orders&or_view=pipe&or_tab=quotes";
  var rub = function (v) { return Math.round(v).toLocaleString("ru-RU").replace(/\u00a0/g, " ") + " ₽"; };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var ce = Math.ceil;

  /* Описание направлений. params: поля вверху; works: работы (qty — функция от значений); mats: материалы. */
  var CFG = {
    tiles: {
      title: "Плитка", lead: "Площадь, формат и раскладка. Работы по вашим расценкам.", icon: "tile", unit: "м²", main: "area", mainLabel: "Площадь укладки", mainVal: 12, work: "Укладка плитки",
      params: [
        { id: "fmt", t: "select", l: "Формат плитки", o: [["s", "до 60 см"], ["l", "крупный, от 60 см"]], v: "s" },
        { id: "lay", t: "select", l: "Раскладка", o: [["0.10", "Прямая, запас 10 %"], ["0.15", "Диагональ, запас 15 %"]], v: "0.10" }
      ],
      works: [
        { n: "Укладка плитки до 60 см", u: "м²", p: 1800, q: function (v) { return v.fmt === "s" ? v.area : 0; }, on: 1 },
        { n: "Укладка крупного формата", u: "м²", p: 2800, q: function (v) { return v.fmt === "l" ? v.area : 0; }, on: 1 },
        { n: "Затирка швов", u: "м²", p: 350, q: function (v) { return v.area; }, on: 1 },
        { n: "Гидроизоляция", u: "м²", p: 450, q: function (v) { return v.area; }, on: 0 },
        { n: "Подрезка плитки", u: "пог. м", p: 250, q: function (v) { return v.cut; }, on: 1, ask: { id: "cut", l: "Подрезка, пог. м", v: 0 } }
      ],
      mats: [
        { n: "Плитка", u: "м²", p: 1890, q: function (v) { return Math.ceil(v.area * (1 + +v.lay)); } },
        { n: "Клей плиточный, 25 кг", u: "мешок", p: 690, q: function (v) { return ce(v.area * 4.5 / 25); } },
        { n: "Затирка, 2 кг", u: "уп", p: 520, q: function (v) { return ce(v.area * 0.4 / 2); } },
        { n: "Система выравнивания, 100 шт", u: "уп", p: 240, q: function (v) { return ce(v.area / 6); } }
      ]
    },
    wallpaper: {
      title: "Обои", lead: "Площадь стен и тип обоев. Работы по вашим расценкам.", icon: "roller", unit: "м²", main: "area", mainLabel: "Площадь стен", mainVal: 48, work: "Поклейка обоев",
      params: [
        { id: "typ", t: "select", l: "Обои", o: [["f", "Флизелиновые"], ["p", "Под покраску"]], v: "f" }
      ],
      works: [
        { n: "Поклейка флизелиновых обоев", u: "м²", p: 450, q: function (v) { return v.typ === "f" ? v.area : 0; }, on: 1 },
        { n: "Поклейка под покраску", u: "м²", p: 380, q: function (v) { return v.typ === "p" ? v.area : 0; }, on: 1 },
        { n: "Снятие старых обоев", u: "м²", p: 120, q: function (v) { return v.area; }, on: 0 },
        { n: "Шпаклёвка под обои", u: "м²", p: 400, q: function (v) { return v.area; }, on: 0 }
      ],
      mats: [
        { n: "Обои, рулон 1,06 × 10 м", u: "рулон", p: 1450, q: function (v) { return ce(v.area / 10.6 * 1.1); } },
        { n: "Клей для обоев, пачка", u: "пачка", p: 380, q: function (v) { return ce(ce(v.area / 10.6 * 1.1) / 2.5); } },
        { n: "Грунтовка, 10 л", u: "канистра", p: 890, q: function (v) { return ce(v.area / 50); } }
      ]
    },
    plumbing: {
      title: "Сантехника", lead: "Сколько чего ставите. Работы по вашим расценкам.", icon: "drop", unit: "шт", main: "", work: "Установка сантехники",
      params: [],
      works: [
        { n: "Установка унитаза", u: "шт", p: 2500, ask: { id: "wc", l: "Унитазы", v: 1 } },
        { n: "Установка раковины со смесителем", u: "шт", p: 2200, ask: { id: "sk", l: "Раковины", v: 1 } },
        { n: "Установка ванны", u: "шт", p: 4500, ask: { id: "bt", l: "Ванны", v: 1 } },
        { n: "Разводка труб, точка", u: "точка", p: 1800, ask: { id: "pt", l: "Точки разводки", v: 0 } },
        { n: "Установка стиральной машины", u: "шт", p: 1500, ask: { id: "wm", l: "Стиральные машины", v: 0 } }
      ],
      mats: [
        { n: "Гибкая подводка", u: "шт", p: 280, q: function (v) { return v.wc + v.sk * 2 + v.bt * 2 + v.wm; } },
        { n: "Сифон", u: "шт", p: 650, q: function (v) { return v.sk + v.bt; } },
        { n: "Фум-лента и герметик", u: "компл", p: 350, q: function (v) { return v.wc + v.sk + v.bt + v.pt + v.wm ? 1 : 0; } },
        { n: "Крепёж и хомуты", u: "компл", p: 450, q: function (v) { return v.pt ? ce(v.pt / 4) : 0; } }
      ]
    }
  };
  var C = CFG[DIR];
  /* Каталоги для выбора номенклатуры (демо): продавец и поставщик. */
  var CAT = {
    tiles: { s: [["Плитка 60×60, «Керамин»", "м²", 1890], ["Плитка 30×60, «Голден Тайл»", "м²", 1450], ["Клей плиточный, 25 кг", "мешок", 690], ["Затирка, 2 кг", "уп", 520]], p: [["Плитка 60×60, «Керамин»", "м²", 1640], ["Клей плиточный, 25 кг", "мешок", 590], ["Затирка, 2 кг", "уп", 440]] },
    wallpaper: { s: [["Обои флизелиновые, рулон 1,06×10 м", "шт", 1650], ["Обои под покраску, рулон", "шт", 1190], ["Клей для обоев, пачка", "шт", 340], ["Грунтовка, 10 л", "шт", 980]], p: [["Обои флизелиновые, рулон 1,06×10 м", "шт", 1420], ["Клей для обоев, пачка", "шт", 290], ["Грунтовка, 10 л", "шт", 860]] },
    plumbing: { s: [["Унитаз-компакт", "шт", 11900], ["Смеситель для раковины", "шт", 3400], ["Гибкая подводка", "шт", 290], ["Сифон", "шт", 520]], p: [["Унитаз-компакт", "шт", 10200], ["Смеситель для раковины", "шт", 2900], ["Гибкая подводка", "шт", 240]] }
  };
  var MARK = '<svg class="brand__mark" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="currentColor"/><path d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>';
  var nav = [["home", "Главная", BASE + "&open=orders"], ["route", "Проекты", BASE + "&open=routes&inst=1", 1], ["shake", "Партнёры", BASE + "&open=partners&inst=1"], ["wallet", "Кошелёк", BASE + "&open=wallet&inst=1"], ["users", "Клиенты", BASE + "&open=clients&inst=1"], ["ticket", "Сертификаты", BASE + "&open=recommendations&inst=1"], ["user", "Профиль", BASE + "&open=profile&inst=1"]];
  var num = function (el) { var x = parseFloat(String(el.value).replace(",", ".").replace(/[^\d.]/g, "")); return isFinite(x) && x > 0 ? x : 0; };

  function lineRow(kind, i, r) {
    return '<div class="dc-row" data-kind="' + kind + '" data-i="' + i + '">' +
      (kind === "w" ? '<label class="dc-chk"><input type="checkbox" ' + (r.on || r.ask ? "checked" : "") + ' aria-label="Включить: ' + esc(r.n) + '"><span></span></label>' : "") +
      '<span class="dc-name"><strong>' + esc(r.n) + '</strong><small data-q></small></span>' +
      '<label class="dc-price"><input inputmode="numeric" value="' + r.p + '" aria-label="Цена: ' + esc(r.n) + '"><span>₽</span></label>' +
      '<b class="dc-sum" data-s></b></div>';
  }
  function render() {
    var params = (C.main ? '<label class="dc-f"><span>' + C.mainLabel + '</span><div class="dc-unit"><input id="p-area" inputmode="decimal" value="' + C.mainVal + '"><i>' + C.unit + '</i></div></label>' : "") +
      C.params.map(function (p) { return '<label class="dc-f"><span>' + p.l + '</span><select id="p-' + p.id + '">' + p.o.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === p.v ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>"; }).join("");
    var asks = C.works.filter(function (w) { return w.ask; }).map(function (w) { return '<label class="dc-f"><span>' + w.ask.l + '</span><input id="p-' + w.ask.id + '" inputmode="numeric" value="' + w.ask.v + '"></label>'; }).join("");
    var view =
      '<div class="dc-head"><span class="dc-ico">' + (ICONS[C.icon] || "") + '</span><div><h1>Расчёт · ' + C.title + ' <span class="dc-stg">Этап ' + ({ tiles: "9.3", wallpaper: "9.5", plumbing: "10.1" }[DIR] || "") + '</span></h1><p>' + C.lead + '</p></div></div>' +
      '<section class="card"><div class="card__h"><h2>Клиент</h2><small>Можно заполнить позже</small></div><div class="dc-grid"><label class="dc-f"><span>Имя</span><input id="c-name" placeholder="Например, Ирина" autocomplete="off"></label><label class="dc-f"><span>Адрес</span><input id="c-addr" placeholder="Улица, дом, квартира" autocomplete="off"></label></div></section>' +
      '<section class="card"><div class="card__h"><h2>Параметры</h2></div><div class="dc-grid">' + params + asks + '</div></section>' +
      '<section class="card"><div class="card__h"><h2>Работы</h2><small>Цены из «Моих расценок»</small></div><div class="dc-rows" id="rw">' + C.works.map(function (r, i) { return lineRow("w", i, r); }).join("") + '</div>' +
      '<div class="dc-extra"><div class="dc-xm-list" id="xw"></div><div class="dc-xbtns"><button class="btn" type="button" id="w-open">+ Своя работа</button></div>' +
      '<div class="dc-xrow dc-xrow--m" id="w-own" hidden><input id="w-n" placeholder="Название работы" autocomplete="off"><input id="w-q" inputmode="decimal" placeholder="Сколько"><input id="w-p" inputmode="numeric" placeholder="Цена, ₽"><label class="dc-sect"><span>Раздел общего проекта</span><select id="w-sec"></select></label><button class="btn btn--primary" type="button" id="w-add">Добавить</button></div></div></section>' +
      '<section class="card"><div class="card__h"><h2>Материалы</h2><label class="dc-sw"><input type="checkbox" id="m-on"><span>Добавить в просчёт</span></label></div><div class="dc-rows" id="rm" hidden>' + C.mats.map(function (r, i) { return lineRow("m", i, r); }).join("") + '</div><p class="dc-hint" id="m-off">Клиент покупает материалы сам. Включите, если считаете их в просчёте.</p>' +
      '<div class="dc-extra"><div class="dc-xm-list" id="xm"></div><div class="dc-xbtns"><button class="btn" type="button" id="cat-open">Из каталога</button><button class="btn" type="button" id="own-open">Своя позиция</button></div>' +
      '<div class="dc-cat" id="cat" hidden><div class="dc-seg" role="tablist"><button type="button" class="on" data-src="s">Продавец</button><button type="button" data-src="p">Поставщик</button></div><div id="cat-list"></div></div>' +
      '<div class="dc-xrow dc-xrow--m" id="own" hidden><input id="m-n" placeholder="Название" autocomplete="off"><input id="m-q" inputmode="decimal" placeholder="Сколько"><input id="m-p" inputmode="numeric" placeholder="Цена, ₽"><button class="btn btn--primary" type="button" id="own-add">Добавить</button></div></div></section>' +
      '<div class="dc-bar" id="bar"><div class="dc-tot"><small id="t-det"></small><b id="t-all"></b></div><button class="btn btn--primary btn--lg" id="save" type="button">Сохранить просчёт</button></div>';
    document.body.className = "ctx-lk";
    document.body.innerHTML =
      '<header class="hdr"><div class="hdr__in hdr__in--lk"><a class="brand" href="' + BASE + '">' + MARK + '<span class="brand__text"><span class="brand__word">remcard<i>.</i></span><span class="brand__sub">для партнёров</span></span></a><div class="hdr__right"><button class="iconbtn" data-act="theme" aria-label="День или ночь" id="thm" type="button">' + ic(document.documentElement.getAttribute("data-theme") === "dark" ? "sun" : "moon") + '</button><span class="who"><span class="who__av">ИВ</span><span class="who__t"><b>Игорь Волков · демо</b><small>Специалист · ' + C.title.toLowerCase() + '</small></span></span></div></div></header>' +
      '<div class="shell"><aside class="side"><div class="ws"><span class="eyebrow">Ваше пространство</span><strong>Игорь Волков</strong><small>Специалист</small></div><nav aria-label="Разделы кабинета">' + nav.map(function (n) { return '<a class="navbtn' + (n[3] ? " on" : "") + '" href="' + n[2] + '"' + (n[3] ? ' aria-current="page"' : "") + ">" + ic(n[0]) + n[1] + "</a>"; }).join("") + '</nav><p class="side__n">Просчёт сохраняется сам при выходе, если есть сумма.</p></aside>' +
      '<main class="page"><div class="page__in"><div class="crumbs"><a href="' + BACK + '">Проекты · Просчёты</a>' + ic("chev") + '<span>' + C.title + '</span></div>' + view + "</div></main></div>";
  }
  var ICONS = {
    tile: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
    roller: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="6" x="2" y="2" rx="2"/><path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect width="4" height="6" x="8" y="16" rx="1"/></svg>',
    drop: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>'
  };
  var T = { w: 0, m: 0, all: 0, n: 0, work: "" };
  function values() {
    var v = { area: C.main ? num(document.getElementById("p-area")) : 0 };
    C.params.forEach(function (p) { v[p.id] = document.getElementById("p-" + p.id).value; });
    C.works.forEach(function (w) { if (w.ask) v[w.ask.id] = Math.round(num(document.getElementById("p-" + w.ask.id))); });
    return v;
  }
  function calc() {
    var v = values(), mOn = document.getElementById("m-on").checked, w = 0, m = 0, n = 0;
    C.works.forEach(function (r, i) {
      var row = document.querySelector('[data-kind="w"][data-i="' + i + '"]'), on = row.querySelector("input[type=checkbox]").checked, price = num(row.querySelector(".dc-price input"));
      var q = r.ask ? v[r.ask.id] : r.q(v); if (!on || !q) { row.classList.toggle("is-off", !on || !q); row.querySelector("[data-q]").textContent = !on ? "не включено" : "0 " + r.u; row.querySelector("[data-s]").textContent = "—"; return; }
      row.classList.remove("is-off"); row.querySelector("[data-q]").textContent = q + " " + r.u; row.querySelector("[data-s]").textContent = rub(q * price); w += q * price; n = n || q;
    });
    document.querySelectorAll("#xw .dc-xm").forEach(function (x) { var xq = num(x.querySelector("[data-xq]")), xp = num(x.querySelector("[data-xp]")); if (xq && xp) w += xq * xp; });
    C.mats.forEach(function (r, i) {
      var row = document.querySelector('[data-kind="m"][data-i="' + i + '"]'), price = num(row.querySelector(".dc-price input")), q = r.q(v);
      row.querySelector("[data-q]").textContent = q + " " + r.u; row.querySelector("[data-s]").textContent = rub(q * price); if (mOn) m += q * price;
    });
    document.querySelectorAll(".dc-xm").forEach(function (x) { if (mOn && !x.closest("#xw")) m += num(x.querySelector("[data-xq]")) * num(x.querySelector("[data-xp]")); });
    document.getElementById("rm").hidden = !mOn; document.getElementById("m-off").hidden = mOn;
    T = { w: w, m: m, all: w + m, n: n || v.area || 0 };
    document.getElementById("t-all").textContent = rub(T.all);
    document.getElementById("t-det").textContent = mOn ? "Работы " + rub(w) + " · материалы " + rub(m) : "Работы";
    document.getElementById("save").disabled = !T.all;
  }
  function backUrl() {
    if (!T.all) return BACK;
    var work = C.work + (C.main && T.n ? ", " + T.n + " " + C.unit : "");
    return BACK + "&q_calc=" + encodeURIComponent(JSON.stringify({ dir: DIR, n: T.n, total: Math.round(T.all), work: work, client: document.getElementById("c-name").value.trim(), addr: document.getElementById("c-addr").value.trim() }));
  }
  var STG = { tiles: ["9.3", "Плитка"], wallpaper: ["9.5", "Обои"], plumbing: ["10.1", "Чистовая сантехника"] };
  var SECS = [["4", "Демонтаж"], ["8", "Черновая отделка"], ["10.2", "Чистовая электрика"], ["0", "Прочее: разнесёт администратор"]];
  /* Раздел подбирается по названию сам; человек его не выбирает, но может поменять. */
  function suggestSec(name) {
    var t = name.toLowerCase();
    if (/мусор|вывоз|демонтаж|снос/.test(t)) return "4";
    if (/электр|розет|выключател/.test(t)) return "10.2";
    if (/доставк|подъ[её]м|разгруз|парков/.test(t)) return "0";
    return "own";
  }
  function fillSec(name) {
    var sel = document.getElementById("w-sec"), v = suggestSec(name), me = STG[DIR];
    sel.innerHTML = '<option value="own">Этап ' + me[0] + ' · ' + me[1] + '</option>' + SECS.map(function (r) { return '<option value="' + r[0] + '">' + (r[0] === "0" ? "" : "Этап " + r[0] + " · ") + r[1] + '</option>'; }).join("");
    sel.value = v;
  }
  function xmAdd(n, u, p, src, q, list) {
    var d = document.createElement("div"); d.className = "dc-xm";
    d.innerHTML = '<span class="dc-xm__n">' + n + '<small>' + src + (u ? ' · ' + u : '') + '</small></span><input data-xq inputmode="decimal" value="' + (q || 1) + '" aria-label="Количество"><input data-xp inputmode="numeric" value="' + p + '" aria-label="Цена"><button type="button" class="dc-xdel" aria-label="Убрать">×</button>';
    document.getElementById(list || "xm").appendChild(d); if (!list) document.getElementById("m-on").checked = true; calc();
  }
  function catList(src) {
    document.getElementById("cat-list").innerHTML = CAT[DIR][src].map(function (r, i) { return '<div class="dc-cat__r"><span>' + r[0] + '<small>' + r[2].toLocaleString("ru-RU") + ' ₽ / ' + r[1] + '</small></span><button type="button" class="btn" data-pick="' + src + ':' + i + '">Добавить</button></div>'; }).join("");
    document.querySelectorAll(".dc-seg button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-src") === src); });
  }
  function init() {
    render(); calc();
    fillSec("");
    document.getElementById("w-n").addEventListener("input", function () { fillSec(this.value); });
    document.getElementById("w-open").addEventListener("click", function () { var f = document.getElementById("w-own"); f.hidden = !f.hidden; if (!f.hidden) document.getElementById("w-n").focus(); });
    document.getElementById("w-add").addEventListener("click", function () {
      var n = document.getElementById("w-n").value.trim(), q = num(document.getElementById("w-q")), p = num(document.getElementById("w-p")); if (!n || !p) return;
      var sel = document.getElementById("w-sec"), sec = sel.options[sel.selectedIndex].text; xmAdd(n.replace(/</g, "&lt;"), "", p, "Своя работа · " + sec, q, "xw"); ["w-n", "w-q", "w-p"].forEach(function (i) { document.getElementById(i).value = ""; }); document.getElementById("w-own").hidden = true; calc();
    });
    var cat = document.getElementById("cat"), own = document.getElementById("own");
    document.getElementById("cat-open").addEventListener("click", function () { own.hidden = true; cat.hidden = !cat.hidden; if (!cat.hidden) catList("s"); });
    document.getElementById("own-open").addEventListener("click", function () { cat.hidden = true; own.hidden = !own.hidden; });
    document.getElementById("own-add").addEventListener("click", function () {
      var n = document.getElementById("m-n").value.trim(), q = num(document.getElementById("m-q")), p = num(document.getElementById("m-p")); if (!n || !p) return;
      xmAdd(n.replace(/</g, "&lt;"), "своя", p, "Своя позиция", q); ["m-n", "m-q", "m-p"].forEach(function (i) { document.getElementById(i).value = ""; }); own.hidden = true; calc();
    });
    document.addEventListener("click", function (e) {
      var t = e.target.closest && e.target.closest("[data-src],[data-pick],.dc-xdel"); if (!t) return;
      if (t.hasAttribute("data-src")) return catList(t.getAttribute("data-src"));
      if (t.hasAttribute("data-pick")) { var a = t.getAttribute("data-pick").split(":"), r = CAT[DIR][a[0]][+a[1]]; xmAdd(r[0], r[1], r[2], a[0] === "s" ? "Продавец" : "Поставщик"); return; }
      t.closest(".dc-xm").remove(); calc();
    });
    document.getElementById("thm").addEventListener("click", function () {
      var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", t);
      try { (window.rcDemoMemory || { set: function () {} }).set("rc_theme", t); } catch (e) {}
      this.innerHTML = ic(t === "dark" ? "sun" : "moon");
    });
    document.addEventListener("input", calc); document.addEventListener("change", calc);
    document.getElementById("save").addEventListener("click", function () { location.href = backUrl(); });
    /* Любой выход в кабинет сохраняет просчёт, если есть сумма. */
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href*="partner/index.html"]'); if (!a) return;
      e.preventDefault(); var h = a.getAttribute("href"); location.href = a.closest(".crumbs") ? backUrl() : h.indexOf("&open=routes") >= 0 ? backUrl() : h;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
