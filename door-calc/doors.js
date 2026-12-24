/* Калькулятор дверей: двери из каталога продавца по проёмам (прототип).
   Модели, варианты (размер × цвет), цены и остатки берутся из общего слоя client/catalog-lk.js —
   того же, что в разделе «Каталог» кабинета и на сайте. Форма фильтра тоже общая (RCLk.mount).
   Правило выбора: первая выбранная дверь встаёт на все похожие проёмы без двери, любую можно заменить.
   В кабинете с разделом «Каталог» дверь выбирают в самом каталоге (режим выбора, partner/product-catalog.js):
   мастер передаёт туда проём (pickReq) и получает модель, цвет и размер (applyPick). Встроенный список ниже остаётся
   там, где раздела «Каталог» нет: на сайте для клиентов и в кабинете без каталога. */
window.RCDoorCat = function (env) {
  "use strict";
  var S = env.S, esc = env.esc, rub = env.rub, ic = env.ic, plural = env.plural, bladeOf = env.bladeOf, opById = env.opById;
  var C = window.RCCatalogData, LK = window.RCLk, SELLER = "s6", BASE = "../client/";
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function low(s) { return String(s || "").toLowerCase(); }
  var ALL = (C && LK ? C.products : []).filter(function (p) { return p.seller === SELLER && p.cat === "doors" && !p.supplierOnly; }).map(function (p) {
    var it = LK.itemOf(p), k0 = it.skus[0] || { props: {} }, entry = !!p.specs && p.specs["Тип"] === "Входная";
    return {
      id: p.id, item: it, entry: entry, name: p.name, variant: p.variant || "", maker: it.brand || "",
      colors: uniq(it.skus.map(function (k) { return k.color; })), sizes: uniq(it.skus.map(function (k) { return k.size; })),
      h: +k0.props["Высота"] || (entry ? 2050 : 2000), trim: k0.props["Тип погонажа"] || "Обычный погонаж", coat: k0.props["Покрытие двери"] || "",
      glass: /остекл/i.test(k0.props["Вид двери"] || ""), imgs: (p.imgs || []).map(function (x) { return BASE + x; })
    };
  });
  function byId(id) { return ALL.filter(function (d) { return d.id === id; })[0] || null; }
  function sku(d, color, size) { return d.item.skus.filter(function (k) { return k.color === color && k.size === String(size); })[0] || null; }
  function minPrice(d, color) { var ps = d.item.skus.filter(function (k) { return !color || k.color === color; }).map(function (k) { return k.price; }).filter(function (v) { return v != null; }); return ps.length ? Math.min.apply(null, ps) : null; }

  /* Погонаж к двери и фурнитура. В продукте это позиции каталога продавца, подобранные по типу погонажа, покрытию и цвету двери;
     здесь цены демонстрационные. Фурнитура — позиции того же каталога (петля, ручка, замок). */
  var TRIM = { "Обычный погонаж": { box: 1090, nal: 490, d100: 890, d150: 1190, d200: 1490, planka: 390 }, "Телескопический погонаж": { box: 1590, nal: 640, d100: 1150, d150: 1490, d200: 1890, planka: 450 } };
  var COAT = { "Эмаль": 1.6, "ПЭТ": 1.15 };
  var ENTRY_TRIM = { nal: 690, d100: 1290, d150: 1590, d200: 1990, planka: 450 };
  var TRIM_NAME = { box: "Коробка", nal: "Наличник", d100: "Добор 100 мм", d150: "Добор 150 мм", d200: "Добор 200 мм", planka: "Стыковочная планка" };
  function catPrice(id) { var p = (C ? C.products : []).filter(function (x) { return x.id === id; })[0]; return p ? p.price : null; }
  var HW = {
    hinge: { t: "Петля врезная TD100-4S", cat: catPrice("p020") }, handle: { t: "Ручка FLAT TDAL 301-01", cat: catPrice("p037") }, lock: { t: "Замок под цилиндр TDLB 5085-M", cat: catPrice("p054") },
    zav: { t: "Завёртка", cat: 450 }, sill: { t: "Порог", cat: 1900 }, slide: { t: "Механизм купе", cat: 6900 }
  };

  /* ---------- дверь проёма ---------- */
  function group(o) { return o.type === "entry" ? "entry" : "inter"; }
  /* Дверь, по которой считается проём. У проёма без двери своя модель необязательна: погонаж берётся как у первой межкомнатной двери расчёта. */
  function doorOf(o) {
    var x = o.door;
    if (!x && o.type === "arch") { var src = S.ops.filter(function (p) { return p.type === "inter" && p.door; })[0]; x = src ? src.door : null; }
    if (!x) return null;
    if (x.manual) return { manual: true, name: x.name || "Модель вне каталога", maker: x.maker || "", own: !!o.door };
    var d = byId(x.pid); if (!d) return null;
    return { d: d, color: d.colors.indexOf(x.color) >= 0 ? x.color : d.colors[0], size: x.size || "", name: d.name, maker: d.maker, own: !!o.door };
  }
  /* Группа погонажа: у дверей одного покрытия, цвета и типа погонажа коробка, добор и наличник общие. */
  function trimOfDoor(dr) {
    if (!dr) return { k: "none", sub: "", pr: null };
    if (dr.manual) return { k: "man:" + encodeURIComponent(dr.name), sub: dr.name, pr: null };
    if (dr.d.entry) return { k: "entry:" + dr.color, sub: dr.color + " · для входной двери", pr: ENTRY_TRIM };
    var base = TRIM[dr.d.trim] || TRIM["Обычный погонаж"], kf = COAT[dr.d.coat] || 1, pr = {};
    Object.keys(base).forEach(function (k) { pr[k] = Math.round(base[k] * kf / 10) * 10; });
    return { k: [dr.d.trim, dr.d.coat, dr.color].join(":"), sub: dr.color + " · " + low(dr.d.trim) + (dr.d.coat ? ", " + dr.d.coat : ""), pr: pr };
  }
  function trimOf(o) { return trimOfDoor(doorOf(o)); }
  function trimRow(o, code) { var tg = trimOf(o); return { k: code + "|" + tg.k, tg: tg.k, t: TRIM_NAME[code], s: tg.sub, cat: tg.pr ? tg.pr[code] : null }; }
  function hwRow(code) { return { k: code, t: HW[code].t, s: "", cat: HW[code].cat }; }
  /* Размер входной двери под проём: ширина двери плюс 10–99 мм на монтажный зазор. */
  function entrySize(o, d) {
    var w = parseInt(o.w, 10); if (!w) return "";
    return d.sizes.filter(function (z) { var dw = parseInt(z, 10); return w >= dw + 10 && w <= dw + 99; })[0] || "";
  }
  function bladeRow(o, w) {
    var dr = doorOf(o);
    if (!w) return { k: "blade|?", t: "Полотно", s: "ширина не определена", cat: null };
    if (!dr) return { k: "blade|none|" + w, t: "Полотно " + w + " мм", s: "дверь не выбрана", cat: null, det: w };
    if (dr.manual) return { k: "blade|man:" + encodeURIComponent(dr.name) + "|" + w, t: "Полотно " + dr.name, s: w + " мм" + (dr.maker ? " · " + dr.maker : ""), cat: null, det: w };
    var k = sku(dr.d, dr.color, w);
    return { k: ["blade", dr.d.id, dr.color, w].join("|"), t: "Полотно " + dr.d.name, s: dr.color + " · " + dr.d.h + "×" + w + (k ? "" : " · нет в каталоге"), cat: k ? k.price : null, det: w };
  }
  function entryRow(o) {
    var dr = doorOf(o);
    if (!dr) return { k: "entry|none", t: "Входная дверь", s: "не выбрана", cat: null };
    if (dr.manual) return { k: "entry|man:" + encodeURIComponent(dr.name), t: "Входная дверь " + dr.name, s: dr.maker, cat: null };
    var size = dr.size || entrySize(o, dr.d) || dr.d.sizes[0], k = sku(dr.d, dr.color, size);
    return { k: ["entry", dr.d.id, dr.color, size].join("|"), t: "Входная дверь " + dr.d.name, s: dr.color + " · " + size, cat: k ? k.price : null };
  }
  /* Строка «Дверь: …» для состава проёма и документов. */
  function doorLine(o) {
    var dr = doorOf(o); if (!dr) return "";
    if (o.type === "arch") return "Погонаж: " + (dr.manual ? dr.name : dr.color + ", " + low(dr.d.trim));
    return "Дверь: " + dr.name + (dr.manual ? "" : ", " + dr.color);
  }
  /* Подходит ли модель проёму: ok — да, unk — размеры проёма не заданы, size / height — нет. */
  function fit(o, d) {
    if (o.type === "arch") return { st: "ok", text: "" };
    var h = parseInt(o.h, 10);
    if (d.entry) {
      if (!parseInt(o.w, 10)) return { st: "unk", text: "Размер уточните в расчёте", size: d.sizes[0] };
      var z = entrySize(o, d);
      if (!z) return { st: "size", text: "Нет размера под проём " + o.w + " мм", size: d.sizes[0] };
      if (h && h < d.h + 10) return { st: "height", text: "Дверь " + d.h + " мм выше проёма", size: z };
      return { st: "ok", text: "Дверь " + z, size: z };
    }
    if (o.kind === "double") {
      var ws = [+o.w1, +o.w2];
      if (!ws[0] || !ws[1]) return { st: "unk", text: "Ширину полотен уточните в расчёте" };
      var miss = ws.filter(function (w) { return d.sizes.indexOf(String(w)) < 0; })[0];
      if (miss) return { st: "size", text: "Нет полотна " + miss + " мм", ws: ws };
      if (h && h < d.h + 50) return { st: "height", text: "Полотно " + d.h + " мм выше проёма", ws: ws };
      return { st: "ok", text: "Полотна " + ws[0] + " и " + ws[1] + " мм", ws: ws };
    }
    var b = bladeOf(o);
    if (!b.w) return { st: "unk", text: "Ширину полотна уточните в расчёте" };
    if (d.sizes.indexOf(String(b.w)) < 0) return { st: "size", text: "Нет полотна " + b.w + " мм", size: String(b.w) };
    if (h && h < d.h + 50) return { st: "height", text: "Полотно " + d.h + " мм выше проёма", size: String(b.w) };
    return { st: "ok", text: "Полотно " + b.w + " мм", size: String(b.w) };
  }
  function canFill(o, d) { var f = fit(o, d).st; return f === "ok" || f === "unk"; }
  /* Цена двери для проёма: вариант каталога нужного цвета и размера. */
  function priceFor(o, d, color, size) {
    var f = fit(o, d);
    if (f.ws && !size) { var a = sku(d, color, f.ws[0]), b = sku(d, color, f.ws[1]); return a && b && a.price != null && b.price != null ? { v: a.price + b.price, from: false } : { v: minPrice(d, color), from: true }; }
    var k = sku(d, color, size || f.size || "");
    return k && k.price != null && (size || f.st !== "unk") ? { v: k.price, from: false } : { v: minPrice(d, color), from: true };
  }
  function priceText(p) { return p.v == null ? "цена по запросу" : (p.from ? "от " : "") + rub(p.v); }
  function stockText(d, color, size) {
    var ks = d.item.skus.filter(function (k) { return k.color === color && (!size || k.size === String(size)); });
    if (ks.some(function (k) { return k.state === "in"; })) { var n = ks.reduce(function (a, k) { return a + (k.stock || 0); }, 0); return size ? "В наличии: " + n + " шт" : "В наличии"; }
    return ks.some(function (k) { return k.state === "unknown"; }) ? "Под заказ" : "Ожидается поступление";
  }
  function typeName(o) { return o.type === "entry" ? "Входная" : o.type === "arch" ? "Без двери" : "Межкомнатная"; }
  function opName(o) { var i = S.ops.indexOf(o); return o.room || "Проём " + (i + 1); }
  function sizeText(o) { return (o.w || "?") + " × " + (o.h || "?") + (o.depth ? " · стена " + o.depth : ""); }
  function allSet() { return S.ops.every(function (o) { return !!doorOf(o); }); }
  function left() { return S.ops.filter(function (o) { return !doorOf(o); }).length; }
  /* Название варианта расчёта: по выбранным дверям. */
  function summary() {
    var names = [], subs = [], img = "", first = null;
    S.ops.forEach(function (o) { if (o.type === "arch") return; var dr = doorOf(o); if (!dr) return; if (!first) { first = dr; img = dr.d ? dr.d.imgs[0] || "" : ""; } if (names.indexOf(dr.name) < 0) { names.push(dr.name); subs.push(dr.manual ? dr.maker : dr.color); } });
    if (!names.length) { var a = S.ops.map(doorOf).filter(Boolean)[0]; if (a) { names.push(a.name); subs.push(a.manual ? a.maker : a.color); img = a.d ? a.d.imgs[0] || "" : ""; } }
    var n = names.length;
    return { n: n, name: !n ? "Двери не выбраны" : n < 3 ? names.join(", ") : names[0] + " и ещё " + (n - 1), maker: !n ? "" : n === 1 ? subs[0] || "" : n + " " + plural(n, "модель", "модели", "моделей"), img: img, list: names };
  }
  var HEX = [[/снежно/, "#f4f3ef"], [/бел/, "#ecebe6"], [/сер|графит/, "#9c9c99"], [/эльбрус|капучино|беж/, "#d8c7ab"], [/мрамор|ч[её]рн|т[её]мн/, "#4a4744"]];
  function leaf(o) {
    var dr = doorOf(o); if (!dr || dr.manual) return null;
    var c = low(dr.color), hit = HEX.filter(function (x) { return x[0].test(c); })[0];
    return { color: hit ? hit[1] : "#e9e4da", glass: dr.d.glass };
  }

  /* ---------- выбор ---------- */
  function setDoor(o, door) { o.door = door; o.blade = ""; }
  /* mode: one — дверь в этот проём (и, если двери не было, во все похожие пустые); all — во все похожие, где модель подходит. */
  function choose(o, door, mode, size) {
    var d = door.manual ? null : byId(door.pid), had = !!o.door, g = group(o), n = 1;
    setDoor(o, Object.assign({}, door));
    if (d && size) { if (d.entry) { if (size !== entrySize(o, d)) o.door.size = size; } else if (o.kind !== "double" && String(bladeOf(o).w || "") !== String(size)) o.blade = String(size); }
    if (o.type !== "arch") S.ops.forEach(function (x) {
      if (x === o || x.type === "arch" || group(x) !== g) return;
      if (mode === "all" ? (!d || canFill(x, d)) : (!had && !x.door && (!d || canFill(x, d)))) { setDoor(x, Object.assign({}, door)); n++; }
    });
    var nm = d ? d.name : door.name || "Модель вне каталога";
    S.flash = { ok: true, text: n > 1 ? "«" + nm + "» стоит в " + n + " " + plural(n, "проёме", "проёмах", "проёмах") + ". Любую дверь можно заменить." : "«" + nm + "» выбрана для проёма «" + opName(o) + "»." };
    S.pk = null;
  }
  /* Дверь пришла из каталога кабинета (door=<id>): ставим на подходящие проёмы без двери. */
  function applyPre() {
    var d = byId(S.pre); S.pre = ""; if (!d) return;
    var n = 0, busy = 0; S.ops.forEach(function (o) { if (o.type === "arch" || group(o) !== (d.entry ? "entry" : "inter") || !canFill(o, d)) return; if (o.door) { busy++; return; } setDoor(o, { pid: d.id, color: d.colors[0] }); n++; });
    S.flash = !n && busy ? { ok: false, text: "В подходящих проёмах двери уже выбраны. Чтобы поставить «" + d.name + "» из каталога, нажмите «Заменить» у нужного проёма." } : n ? { ok: true, text: "Дверь из каталога «" + d.name + "» стоит в " + n + " " + plural(n, "проёме", "проёмах", "проёмах") + ". Любую можно заменить." }
      : { ok: false, text: "«" + d.name + "» из каталога не подошла ни одному проёму: " + (d.entry ? "нет входных проёмов нужного размера." : "нет межкомнатных проёмов нужного размера.") + " Выберите дверь для каждого проёма ниже." };
  }
  function preHtml() {
    var d = byId(S.pre); if (!d) return "";
    return '<div class="prebox" data-testid="pre-door"><span class="prebox__pic">' + (d.imgs[0] ? '<img src="' + esc(d.imgs[0]) + '" alt="">' : "") + '</span><span><small>Дверь из каталога</small><b>' + esc(d.name) + '</b><small>' + esc(d.variant) + ' · ' + priceText({ v: minPrice(d), from: d.item.skus.some(function (k) { return k.price !== minPrice(d); }) }) + '</small></span></div>';
  }

  /* ---------- шаг «Двери»: проёмы и их двери ---------- */
  function thumb(dr) { return '<span class="drow__pic">' + (dr && dr.d && dr.d.imgs[0] ? '<img src="' + esc(dr.d.imgs[0]) + '" alt="">' : ic("door")) + '</span>'; }
  function rowHtml(o, i) {
    var dr = doorOf(o), arch = o.type === "arch", body, btn;
    if (!dr) { body = '<div class="drow__d drow__d--no"><span>' + (arch ? "Погонаж не выбран" : "Дверь не выбрана") + '</span></div>'; btn = '<button class="btn btn--primary btn--sm" data-act="pkopen" data-v="' + o.id + '" data-testid="door-pick">' + (arch ? "Выбрать погонаж" : "Выбрать дверь") + '</button>'; }
    else {
      var sub, price = "", warn = "";
      if (arch) sub = (dr.own ? "Погонаж: " : "Погонаж как у двери: ") + (dr.manual ? "" : esc(dr.color) + ", " + esc(low(dr.d.trim)));
      else if (dr.manual) { sub = "Вне каталога" + (dr.maker ? " · " + esc(dr.maker) : ""); price = '<span class="pill pill--warn">цены вручную</span>'; }
      else {
        var f = fit(o, dr.d), size = dr.d.entry ? (dr.size || f.size) : (o.kind === "double" ? "" : String(bladeOf(o).w || "")), has = !size || !!sku(dr.d, dr.color, size);
        sub = esc(dr.color) + (dr.d.entry ? " · " + esc(size || "") : f.ws ? " · полотна " + f.ws[0] + " и " + f.ws[1] + " мм" : size ? " · полотно " + dr.d.h + "×" + size : "");
        price = '<span class="drow__p">' + priceText(priceFor(o, dr.d, dr.color, size)) + '</span>';
        var own = dr.d.entry ? !!dr.size : !!o.blade, wt = !has ? "Нет " + (dr.d.entry ? "размера " : "полотна ") + size + (dr.d.entry ? "" : " мм") : f.st === "height" || (f.st === "size" && !own) ? f.text : "";
        if (wt) warn = '<span class="pill pill--warn">' + esc(wt) + '</span>';
      }
      body = '<div class="drow__d">' + thumb(dr) + '<span class="drow__t"><b>' + esc(dr.name) + '</b><small>' + sub + '</small>' + warn + '</span>' + price + '</div>';
      btn = '<button class="btn btn--ghost btn--sm" data-act="pkopen" data-v="' + o.id + '" data-testid="door-change">' + (arch ? "Изменить" : "Заменить") + '</button>';
    }
    return '<div class="drow' + (dr ? "" : " is-empty") + '" data-testid="door-row"><div class="drow__o"><span class="pr__n">' + (i + 1) + '</span><span><b>' + esc(opName(o)) + '</b><small>' + typeName(o) + ' · ' + esc(sizeText(o)) + '</small></span></div>' + body + btn + '</div>';
  }
  function flashHtml() { var f = S.flash; S.flash = null; return f ? '<div class="flash' + (f.ok ? "" : " flash--warn") + '" data-testid="door-flash">' + ic(f.ok ? "check" : "info") + '<span>' + esc(f.text) + '</span>' + (f.all ? '<button class="btn btn--ghost btn--sm flash__btn" data-act="pkall" data-v="' + f.all.op + '" data-testid="door-flash-all">Поставить во все ' + f.all.n + ' ' + plural(f.all.n, "проём", "проёма", "проёмов") + '</button>' : "") + '</div>' : ""; }
  function stepHtml(eyebrow) {
    if (S.pre) applyPre();
    var n = left();
    return { html: '<section class="scr">' + eyebrow + '<h1>' + (S.adding ? "Ещё один вариант" : "Двери по проёмам") + '</h1><p class="lead">' + (S.adding ? "Проёмы и комплектация те же. Выберите другие двери, расчёт по ним встанет рядом для сравнения." : "Выберите дверь из каталога для каждого проёма. Первая выбранная дверь встанет на все похожие проёмы, любую можно заменить.") + '</p>' + flashHtml() + '<div class="dlist" data-testid="door-list">' + S.ops.map(rowHtml).join("") + '</div></section>',
      ok: !n, hint: n ? "Осталось выбрать: " + n + " " + plural(n, "проём", "проёма", "проёмов") : "" };
  }

  /* ---------- каталог для проёма ---------- */
  function pkOpen(o) { var dr = o.door && !o.door.manual ? doorOf(o) : null; S.pk = { op: o.id, ext: false, view: "list", pid: "", color: "", size: "", shot: 0, q: "", fit: true, f: LK.blank(), fopen: false, mname: o.door && o.door.manual ? o.door.name || "" : "", mmaker: o.door && o.door.manual ? o.door.maker || "" : "", cur: dr ? dr.d.id : "" }; }
  function pkList(o) { var g = group(o); return ALL.filter(function (d) { return d.entry === (g === "entry"); }); }
  function pkRows(o) {
    var pk = S.pk, list = pkList(o), st = LK.copy(Object.assign({}, pk.f, { q: pk.q, section: "", group: "" }));
    var rows = LK.apply(list.map(function (d) { return d.item; }), st).map(function (r) { return byId(r.item.id); });
    var fits = rows.filter(function (d) { return canFill(o, d); });
    return { all: list.length, rows: pk.fit && o.type !== "arch" ? fits : rows, found: rows.length, fits: fits.length };
  }
  function cardHtml(o, d) {
    var f = fit(o, d), arch = o.type === "arch", color = d.colors[0], on = S.pk.cur === d.id;
    return '<button class="mcard dcard' + (on ? " is-on" : "") + '" data-act="pkdoor" data-v="' + d.id + '" data-testid="door-card"><span class="mcard__pic dcard__pic">' + (d.imgs[0] ? '<img src="' + esc(d.imgs[0]) + '" alt="">' : ic("door")) + '</span><b>' + esc(d.name) + '</b><small>' + esc(d.variant) + (d.colors.length > 1 ? " · " + d.colors.length + " цвета" : "") + '</small>' +
      (arch ? '<span class="mcard__p">' + esc(d.trim) + '</span>' : '<span class="mcard__p">' + priceText(priceFor(o, d, color)) + '</span><span class="pill ' + (f.st === "ok" ? "pill--ok" : f.st === "unk" ? "pill--more" : "pill--warn") + '">' + esc(f.text) + '</span><small class="dcard__st">' + stockText(d, color, f.st === "ok" && !f.ws ? f.size : "") + '</small>') +
      (on ? '<span class="mcard__ok">' + ic("check") + '</span>' : "") + '</button>';
  }
  function gridHtml(o) {
    var r = pkRows(o), pk = S.pk, own = '<button class="mcard mcard--own" data-act="pkmanual" data-testid="door-manual"><span class="mcard__pic dcard__pic">' + env.doorMini("", false, true) + '</span><b>Вне каталога</b><small>Своя модель, цены вручную</small></button>';
    var none = !r.rows.length ? '<p class="note pk__none" data-testid="door-none">' + (r.found && pk.fit ? "По размеру проёма ничего не подошло. Отключите «Подходят по размеру», чтобы увидеть остальные модели." : "По этим условиям моделей нет. Измените поиск или фильтры.") + '</p>' : "";
    return '<div class="pk__n" data-testid="door-count">' + r.rows.length + " " + plural(r.rows.length, "модель", "модели", "моделей") + " из " + r.all + (o.type !== "arch" && !pk.fit && r.found ? " · по размеру подходит " + r.fits : "") + '</div>' + none + '<div class="mgrid">' + r.rows.map(function (d) { return cardHtml(o, d); }).join("") + own + '</div>';
  }
  function chipsHtml(o) {
    var pk = S.pk, n = LK.activeCount(LK.copy(pk.f));
    return (o.type === "arch" ? "" : '<button class="tg' + (pk.fit ? " is-on" : "") + '" data-act="pkfit" aria-pressed="' + pk.fit + '" data-testid="door-fit">' + ic("check") + '<span>Подходят по размеру</span></button>') +
      LK.chips(LK.copy(pk.f), "partner").filter(function (c) { return c.id !== "section"; }).map(function (c) { return '<button class="tg tg--x" data-act="pkchip" data-v="' + esc(c.id) + '"><span>' + esc(c.text) + '</span>' + ic("x") + '</button>'; }).join("") +
      (n ? '<button class="tg tg--reset" data-act="pkreset">Сбросить</button>' : "");
  }
  function listHtml(o, eyebrow) {
    var pk = S.pk, arch = o.type === "arch", f = arch ? "" : o.type === "entry" ? "" : o.kind === "double" ? (+o.w1 && +o.w2 ? " · полотна " + (+o.w1) + " и " + (+o.w2) + " мм" : "") : bladeOf(o).w ? " · полотно " + bladeOf(o).w + " мм" : "";
    var n = LK.activeCount(LK.copy(pk.f));
    return { html: '<section class="scr pk" data-testid="door-picker">' + eyebrow + '<h1>' + (arch ? "Погонаж для проёма" : "Дверь для проёма") + ' «' + esc(opName(o)) + '»</h1><p class="lead">' + (arch ? "Проём без двери: добор и наличники подбираются в цвет выбранной модели." : typeName(o) + " · проём " + esc((o.w || "?") + " × " + (o.h || "?")) + " мм" + f) + '</p>' +
      '<div class="pk__bar"><label class="pk__q">' + ic("search") + '<input type="search" data-pkq value="' + esc(pk.q) + '" placeholder="Название, цвет или артикул" aria-label="Поиск по каталогу" autocomplete="off" data-testid="door-search"></label><button class="btn btn--ghost pk__fb' + (pk.fopen ? " is-on" : "") + '" data-act="pkf" aria-expanded="' + pk.fopen + '" data-testid="door-filters">' + ic("sliders") + '<span>Фильтры' + (n ? " · " + n : "") + '</span></button></div>' +
      '<div class="pk__chips" id="pkChips">' + chipsHtml(o) + '</div><div class="pk__f" id="pkF"' + (pk.fopen ? "" : " hidden") + '></div><div id="pkGrid">' + gridHtml(o) + '</div></section>', bar: "" };
  }
  function kitHtml(tg) {
    if (!tg.pr) return "";
    return '<div class="dv__kit"><span class="eyebrow">Погонаж к этой двери</span><dl>' + Object.keys(tg.pr).map(function (k) { return '<div><dt>' + TRIM_NAME[k] + '</dt><dd>' + rub(tg.pr[k]) + '</dd></div>'; }).join("") + '</dl><small>Цена за штуку. Количество посчитается по проёмам.</small></div>';
  }
  function doorHtml(o, eyebrow) {
    var pk = S.pk, d = byId(pk.pid), arch = o.type === "arch", color = d.colors.indexOf(pk.color) >= 0 ? pk.color : d.colors[0], f = fit(o, d), dbl = !d.entry && o.kind === "double";
    var size = arch || dbl ? "" : pk.size || f.size || "", k = size ? sku(d, color, size) : null, shot = Math.min(pk.shot, Math.max(d.imgs.length - 1, 0));
    var tg = trimOfDoor({ d: d, color: color });
    var colors = d.colors.length > 1 ? '<div class="fld"><span class="fld__l">Цвет</span><div class="opts">' + d.colors.map(function (c) { return '<button class="opt' + (c === color ? " is-on" : "") + '" data-act="pkcolor" data-v="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div></div>' : "";
    var sizes = arch ? "" : dbl ? '<div class="fld"><span class="fld__l">Полотна</span><p class="dv__txt">' + esc(f.text) + '</p></div>'
      : '<div class="fld"><span class="fld__l">' + (d.entry ? "Размер двери" : "Ширина полотна, мм") + '</span><div class="opts">' + d.sizes.map(function (z) { return '<button class="opt' + (z === size ? " is-on" : "") + '" data-act="pksize" data-v="' + esc(z) + '">' + esc(z) + (z === f.size && f.st !== "unk" ? '<small>по проёму</small>' : "") + '</button>'; }).join("") + '</div>' + (f.st === "size" || f.st === "height" ? '<small class="fld__h dv__warn">' + esc(f.text) + '. Можно выбрать другой размер или другую модель.</small>' : f.st === "unk" ? '<small class="fld__h">' + esc(f.text) + '.</small>' : "") + '</div>';
    var pr = arch ? null : priceFor(o, d, color, dbl ? "" : size);
    var props = [["Покрытие", d.coat], ["Тип погонажа", arch || !d.entry ? d.trim : ""], ["Высота", d.h + " мм"], ["Бренд", d.maker]].concat(Object.keys(d.item.raw.specs || {}).filter(function (x) { return !/Высота|Тип|Покрытие/.test(x); }).map(function (x) { return [x, d.item.raw.specs[x]]; })).filter(function (x) { return x[1]; });
    var others = S.ops.filter(function (x) { return x !== o && x.type !== "arch" && group(x) === group(o); });
    var fillN = others.filter(function (x) { return !x.door && canFill(x, d); }).length, allN = others.filter(function (x) { return canFill(x, d); }).length + 1;
    var bar = !o.door || arch ? '<button class="btn btn--primary btn--lg bar__next" data-act="pkset" data-v="one" data-testid="door-set"><span>' + (arch ? "Взять погонаж этой модели" : fillN ? "Выбрать для " + (fillN + 1) + " " + plural(fillN + 1, "проёма", "проёмов", "проёмов") : "Выбрать эту дверь") + '</span>' + ic("check") + '</button>'
      : '<button class="btn btn--primary btn--lg bar__next" data-act="pkset" data-v="one" data-testid="door-set"><span>Заменить в этом проёме</span></button>' + (allN > 1 ? '<button class="btn btn--ghost btn--lg" data-act="pkset" data-v="all" data-testid="door-set-all"><span>Во всех ' + allN + '</span></button>' : "");
    var hint = !o.door && !arch && fillN ? "Дверь встанет и на другие проёмы без двери, где подходит по размеру" : "";
    return { html: '<section class="scr pk pk--door" data-testid="door-view">' + eyebrow + '<div class="dv"><div class="dv__pics"><div class="dv__main">' + (d.imgs[shot] ? '<img src="' + esc(d.imgs[shot]) + '" alt="' + esc(d.name) + '">' : ic("door")) + '</div>' + (d.imgs.length > 1 ? '<div class="dv__th">' + d.imgs.map(function (x, i) { return '<button class="' + (i === shot ? "is-on" : "") + '" data-act="pkshot" data-v="' + i + '" aria-label="Фото ' + (i + 1) + '"><img src="' + esc(x) + '" alt=""></button>'; }).join("") + '</div>' : "") + '</div>' +
      '<div class="dv__info"><h1>' + esc(d.name) + '</h1><p class="lead">' + esc(d.variant) + '</p><p class="dv__for">Проём «' + esc(opName(o)) + '» · ' + typeName(o).toLowerCase() + ' · ' + esc((o.w || "?") + " × " + (o.h || "?")) + ' мм</p>' + colors + sizes +
      (pr ? '<div class="dv__price"><b data-testid="door-price">' + priceText(pr) + '</b><small>' + (dbl ? "за два полотна · " : d.entry ? "за дверь · " : "за полотно · ") + stockText(d, color, dbl ? "" : size) + (k ? " · " + esc(k.art) : "") + '</small></div>' : "") +
      kitHtml(tg) + '<dl class="dv__props">' + props.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join("") + '</dl></div></div></section>',
      bar: bar, hint: hint };
  }
  function manualHtml(o, eyebrow) {
    var pk = S.pk, others = S.ops.filter(function (x) { return x !== o && x.type !== "arch" && group(x) === group(o); }), fillN = others.filter(function (x) { return !x.door; }).length;
    var bar = !o.door || o.type === "arch" ? '<button class="btn btn--primary btn--lg bar__next" data-act="pkset" data-v="one" data-testid="door-set"><span>' + (fillN && o.type !== "arch" ? "Выбрать для " + (fillN + 1) + " " + plural(fillN + 1, "проёма", "проёмов", "проёмов") : "Выбрать") + '</span>' + ic("check") + '</button>'
      : '<button class="btn btn--primary btn--lg bar__next" data-act="pkset" data-v="one" data-testid="door-set"><span>Заменить в этом проёме</span></button>' + (others.length ? '<button class="btn btn--ghost btn--lg" data-act="pkset" data-v="all"><span>Во всех ' + (others.length + 1) + '</span></button>' : "");
    return { html: '<section class="scr scr--narrow pk" data-testid="door-manual-form">' + eyebrow + '<h1>Модель вне каталога</h1><p class="lead">Для проёма «' + esc(opName(o)) + '». Цены полотна и погонажа введёте вручную в расчёте.</p><div class="card manual"><div class="g2"><label class="f">Название модели<input data-pkm="mname" value="' + esc(pk.mname) + '" placeholder="Например, Престиж 7"></label><label class="f">Производитель<input data-pkm="mmaker" value="' + esc(pk.mmaker) + '" placeholder="Необязательно"></label></div><p class="note">Без цены позиция считается только по количеству.</p></div></section>', bar: bar };
  }
  /* ---------- выбор в каталоге кабинета ---------- */
  function opSub(o) {
    if (o.type === "arch") return "Проём без двери: добор и наличники подбираются в цвет выбранной модели";
    var f = o.type === "entry" ? "" : o.kind === "double" ? (+o.w1 && +o.w2 ? " · полотна " + (+o.w1) + " и " + (+o.w2) + " мм" : "") : bladeOf(o).w ? " · полотно " + bladeOf(o).w + " мм" : "";
    return typeName(o) + " · проём " + (o.w || "?") + " × " + (o.h || "?") + " мм" + f;
  }
  /* Что каталогу нужно знать о проёме: тип, подписи, какая дверь стоит сейчас и какие модели подходят по размеру. */
  function pickReq(o) {
    var arch = o.type === "arch", fits = {}, i = S.ops.indexOf(o);
    pkList(o).forEach(function (d) { var f = fit(o, d); fits[d.id] = { st: f.st, text: f.text || "", size: f.size || "", ws: f.ws || null }; });
    var cur = o.door && !o.door.manual ? doorOf(o) : null;
    var fillN = arch || o.door ? 0 : S.ops.filter(function (x) { return x !== o && x.type !== "arch" && group(x) === group(o) && !x.door; }).length;
    return { op: o.id, arch: arch, entry: o.type === "entry", dbl: o.type === "inter" && o.kind === "double", eyebrow: "Калькулятор дверей · проём " + (i + 1) + " из " + S.ops.length,
      title: (arch ? "Погонаж для проёма" : "Дверь для проёма") + " «" + opName(o) + "»", sub: opSub(o), fit: fits,
      cur: cur ? { pid: cur.d.id, color: cur.color, size: cur.d.entry ? cur.size || entrySize(o, cur.d) || "" : o.kind === "double" ? "" : String(bladeOf(o).w || "") } : null,
      hint: fillN ? "Дверь встанет и на другие проёмы без двери, где подходит по размеру. Любую можно заменить." : "" };
  }
  /* Каталог вернул выбор: { op, pid, color, size } или { op, manual: true } («Нет в каталоге»). */
  function applyPick(p) {
    var o = opById(p && p.op); if (!o) return;
    if (p.manual) { pkOpen(o); S.pk.view = "manual"; S.pk.ext = true; return; }
    var d = byId(p.pid); if (!d) return;
    var had = !!o.door, arch = o.type === "arch";
    choose(o, { pid: d.id, color: d.colors.indexOf(p.color) >= 0 ? p.color : d.colors[0] }, "one", arch || (!d.entry && o.kind === "double") ? "" : d.entry ? p.size || "" : p.size || fit(o, d).size || "");
    if (had && !arch) { var n = S.ops.filter(function (x) { return x !== o && x.type !== "arch" && group(x) === group(o) && canFill(x, d); }).length; if (n && S.flash) S.flash.all = { op: o.id, n: n + 1 }; }
  }
  /* «Поставить во все N»: дверь проёма встаёт на остальные похожие проёмы, где подходит. */
  function fillAll(o) {
    if (!o.door) return;
    var d = o.door.manual ? null : byId(o.door.pid), n = 1, door = d ? { pid: o.door.pid, color: o.door.color } : Object.assign({}, o.door);
    S.ops.forEach(function (x) { if (x === o || x.type === "arch" || group(x) !== group(o)) return; if (!d || canFill(x, d)) { setDoor(x, Object.assign({}, door)); n++; } });
    S.flash = { ok: true, text: "«" + (d ? d.name : o.door.name || "Модель вне каталога") + "» стоит в " + n + " " + plural(n, "проёме", "проёмах", "проёмах") + ". Любую дверь можно заменить." };
  }
  function pickHtml(eyebrow) {
    var o = opById(S.pk.op); if (!o) { S.pk = null; return null; }
    return S.pk.view === "door" && byId(S.pk.pid) ? doorHtml(o, eyebrow) : S.pk.view === "manual" ? manualHtml(o, eyebrow) : listHtml(o, eyebrow);
  }
  function gridSync() { var o = opById(S.pk.op), g = document.getElementById("pkGrid"), c = document.getElementById("pkChips"); if (g) g.innerHTML = gridHtml(o); if (c) c.innerHTML = chipsHtml(o); var fb = document.querySelector(".pk__fb span"), n = LK.activeCount(LK.copy(S.pk.f)); if (fb) fb.textContent = "Фильтры" + (n ? " · " + n : ""); }
  /* После перерисовки: общая форма фильтра каталога встраивается в страницу (окно поверх в кабинете не помещается в рамку раздела). */
  var form = null;
  function after() {
    form = null;
    var root = document.getElementById("pkF"); if (!root || !S.pk || !S.pk.fopen) return;
    var o = opById(S.pk.op);
    form = LK.mount(root, { list: pkList(o).map(function (d) { return d.item; }), state: Object.assign({}, S.pk.f, { q: S.pk.q, section: "", group: "" }), audience: "partner", title: "Фильтры",
      onChange: function (st) { S.pk.f = Object.assign(st, { q: "" }); gridSync(); }, onApply: function () { S.pk.fopen = false; env.render(true); }, onClose: function () { S.pk.fopen = false; env.render(true); } });
  }
  /* Нажатия внутри каталога. Возвращает true, если действие обработано. */
  function click(a, v) {
    var pk = S.pk, o = pk ? opById(pk.op) : null;
    if (a === "pkopen") { var t = opById(v); if (!t) return true; if (env.pickExt && env.pickExt(t)) return true; pkOpen(t); env.render(false); return true; }
    if (a === "pkall") { var src = opById(v); if (src) { fillAll(src); env.render(true); } return true; }
    if (!pk || !o) return false;
    if (a === "pkdoor") { var d = byId(v); if (!d) return true; var own = o.door && !o.door.manual && o.door.pid === d.id; pk.view = "door"; pk.pid = v; pk.color = own ? o.door.color : d.colors[0]; pk.size = own && d.entry ? o.door.size || "" : ""; pk.shot = 0; env.render(false); return true; }
    if (a === "pkmanual") { pk.view = "manual"; env.render(false); return true; }
    if (a === "pkcolor") { pk.color = v; env.render(true); return true; }
    if (a === "pksize") { pk.size = v; env.render(true); return true; }
    if (a === "pkshot") { pk.shot = +v; env.render(true); return true; }
    if (a === "pkfit") { pk.fit = !pk.fit; gridSync(); return true; }
    if (a === "pkf") { pk.fopen = !pk.fopen; env.render(true); return true; }
    if (a === "pkchip") { pk.f = LK.removeChip(LK.copy(pk.f), v); if (form) form.set(Object.assign({}, pk.f, { q: pk.q })); gridSync(); return true; }
    if (a === "pkreset") { pk.f = LK.blank(); if (form) form.set(Object.assign({}, pk.f, { q: pk.q })); gridSync(); return true; }
    if (a === "pkset") {
      if (pk.view === "manual") choose(o, { manual: true, name: pk.mname.trim(), maker: pk.mmaker.trim() }, v);
      else { var dd = byId(pk.pid); if (!dd) return true; choose(o, { pid: dd.id, color: dd.colors.indexOf(pk.color) >= 0 ? pk.color : dd.colors[0] }, v, o.type === "arch" || (!dd.entry && o.kind === "double") ? "" : dd.entry ? pk.size : pk.size || fit(o, dd).size || ""); }
      env.render(false); return true;
    }
    return false;
  }
  function back() { var pk = S.pk; if (!pk) return false; if (pk.view !== "list" && !pk.ext) { pk.view = "list"; pk.cur = pk.pid || pk.cur; } else S.pk = null; env.render(false); return true; }
  function input(t) {
    if (!S.pk) return false;
    if (t.hasAttribute("data-pkq")) { S.pk.q = t.value; if (form) form.set(Object.assign({}, S.pk.f, { q: S.pk.q })); gridSync(); return true; }
    if (t.hasAttribute("data-pkm")) { S.pk[t.getAttribute("data-pkm")] = t.value; return true; }
    return false;
  }
  function key() { var pk = S.pk; return pk ? "pk:" + pk.op + ":" + pk.view + ":" + (pk.view === "door" ? pk.pid : "") : ""; }
  return { on: !!(C && LK && ALL.length), byId: byId, doorOf: doorOf, trimRow: trimRow, hwRow: hwRow, bladeRow: bladeRow, entryRow: entryRow, trimKey: function (o) { return trimOf(o).k; }, doorLine: doorLine, fit: fit, allSet: allSet, summary: summary, leaf: leaf,
    preHtml: preHtml, stepHtml: stepHtml, pickHtml: pickHtml, pickReq: pickReq, applyPick: applyPick, after: after, click: click, back: back, input: input, key: key, first: function (g) { return ALL.filter(function (d) { return d.entry === (g === "entry"); })[0] || null; } };
};
