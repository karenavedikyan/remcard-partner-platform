/* Калькулятор дверей: двери из каталога продавца по проёмам (прототип).
   Модели, варианты (размер × цвет), цены и остатки берутся из общего слоя client/catalog-lk.js —
   того же, что в разделе «Каталог» кабинета и на сайте. Форма фильтра тоже общая (RCLk.mount).
   Правило выбора: когда проёмов одного вида несколько, модель выбирают одну на весь объект (S.main), а у проёма,
   которому нужна другая, отмечают «Другая модель» (o.door). Размеры не выбирают: они берутся из замера проёма.
   Модель, у которой нужного размера нет, выбрать нельзя — показывается предупреждение.
   В кабинете с разделом «Каталог» модель выбирают в самом каталоге (режим выбора, partner/product-catalog.js):
   мастер передаёт туда проёмы (pickReq) и получает модель и цвет (applyPick). Встроенный список ниже остаётся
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

  /* Комплектующие берутся из каталога продавца. Погонаж подставляется по цвету и покрытию двери (из подходящих самый дешёвый),
     фурнитура — позиция магазина по умолчанию. Любую можно заменить в расчёте; нет позиции в каталоге — цену вписывают вручную. */
  var TC = window.RCTrimCat || {};
  var TRIM_CODES = ["box", "nal", "d100", "d150", "d200", "planka"];
  var TRIM_NAME = { box: "Коробка", nal: "Наличник", d100: "Добор 100 мм", d150: "Добор 150 мм", d200: "Добор 200 мм", planka: "Стыковочная планка" };
  var HW = {
    hinge: { t: "Петля", def: /^Петля универсальная|^Петля врезная/ }, handle: { t: "Ручка", def: /^Ручка дверная/ }, lock: { t: "Замок", def: /под цилиндр/ },
    zav: { t: "Завёртка", def: /^Зав/ }, sill: { t: "Порог", def: /^Порог/ }, slide: { t: "Механизм купе" }
  };
  /* Подходит ли позиция погонажа двери: тот же цвет в названии и то же покрытие. */
  function sameColor(name, color) {
    var n = low(name).replace(/ё/g, "е"), c = low(color).replace(/ё/g, "е");
    var stem = /бел/.test(c) ? /(^|[\s-])бел(ый|ая|ое)([\s,]|$)/ : /сер/.test(c) ? /(^|\s)сер(ый|ая)(\s|$)/ : null;
    return !!stem && stem.test(n);
  }
  function sameLook(name, color, coat) {
    var n = low(name).replace(/ё/g, "е");
    if (!sameColor(name, color)) return false;
    if (coat === "ПЭТ") return /пэт/.test(n);
    if (coat === "Эмаль") return /эмал/.test(n);
    return false;
  }
  /* Весь каталог комплектующих одним списком: позицию ищут сначала среди своего вида, при необходимости — во всём каталоге. */
  var KIND = { box: "Коробка", nal: "Наличник", d100: "Добор 100 мм", d150: "Добор 150 мм", d200: "Добор 200 мм", planka: "Стыковочная планка", hinge: "Петля", handle: "Ручка", lock: "Замок", zav: "Завёртка", sill: "Порог", slide: "Механизм купе" };
  var ACC = []; Object.keys(TC).forEach(function (c) { (TC[c] || []).forEach(function (x) { ACC.push({ id: ACC.length, n: x[0], p: x[1], code: c, kind: KIND[c] || "", img: x[2] ? "trim-img/" + x[2] : "" }); }); });
  function accFind(name) { for (var i = 0; i < ACC.length; i++) if (ACC[i].n === name) return ACC[i]; return null; }
  function posOf(code, rowKey, def) {
    var list = TC[code] || [], want = (S.pick || {})[rowKey];
    var i = want == null ? def(list) : list.map(function (x) { return x[0]; }).indexOf(want);
    /* Позиция, выбранная поиском по всему каталогу, может быть другого вида. */
    var any = i < 0 && want ? accFind(want) : null;
    return { list: list, pos: i >= 0 ? list[i] || null : any ? [any.n, any.p] : null };
  }
  /* Каталог для поиска позиции в строке расчёта: свой вид (code) или весь каталог. Позиции, похожие по цвету на дверь, в списке идут первыми. */
  function accList(code, all) { return all ? ACC : ACC.filter(function (x) { return x.code === code; }); }
  function accFits(look, name) { return !!(look && look.color && sameColor(name, look.color)); }

  /* ---------- дверь проёма ---------- */
  function M() { return S.main || (S.main = { inter: null, entry: null }); }
  function group(o) { return o.grp || (o.type === "entry" ? "entry" : "inter"); }
  function gOps(g) { return S.ops.filter(function (o) { return group(o) === g; }); }
  /* Проёмов одного вида несколько — модель одна на весь объект, а у проёма можно отметить «Другая модель». */
  function many(g) { return gOps(g).length > 1; }
  /* «Проём» модели на объект: все проёмы одного вида (межкомнатные вместе с проёмами без двери или входные). */
  function G(g) { var ops = gOps(g); return { id: "main:" + g, grp: g, type: g === "entry" ? "entry" : !ops.length || ops.some(function (o) { return o.type === "inter"; }) ? "inter" : "arch" }; }
  function tgt(id) { var m = /^main:(inter|entry)$/.exec(String(id)); return m ? G(m[1]) : opById(id); }
  /* Единственный проём своего вида: модель «на объект» для него — просто его дверь. */
  function one(o) { return o.grp && !many(o.grp) ? gOps(o.grp)[0] || null : null; }
  /* Что выбрано именно здесь: у объекта — модель на объект, у проёма — его «другая модель». */
  function rawDoor(o) { return o.grp ? M()[o.grp] : o.door; }
  function wrap(x, own) {
    if (!x) return null;
    if (x.manual) return { manual: true, name: x.name || "Модель вне каталога", maker: x.maker || "", own: own };
    var d = byId(x.pid); if (!d) return null;
    return { d: d, color: d.colors.indexOf(x.color) >= 0 ? x.color : d.colors[0], size: "", name: d.name, maker: d.maker, own: own };
  }
  /* Дверь, по которой считается проём: его «другая модель» или модель объекта, если у неё есть размер по замеру этого проёма. */
  function doorOf(o) {
    if (o.grp || o.door) return wrap(rawDoor(o), true);
    var m = M()[group(o)]; if (!m) return null;
    if (o.type === "arch" || m.manual) return wrap(m, false);
    var d = byId(m.pid); return d && canFill(o, d) ? wrap(m, false) : null;
  }
  /* Группа погонажа: у дверей одного покрытия, цвета и типа погонажа коробка, добор и наличник общие. */
  function trimOfDoor(dr) {
    if (!dr) return { k: "none", sub: "" };
    if (dr.manual) return { k: "man:" + encodeURIComponent(dr.name), sub: dr.name };
    if (dr.d.entry) return { k: "entry:" + dr.color, sub: dr.color + " · для входной двери", codes: TRIM_CODES.slice(1), color: dr.color, coat: "" };
    return { k: [dr.d.trim, dr.d.coat, dr.color].join(":"), sub: dr.color + " · " + low(dr.d.trim) + (dr.d.coat ? ", " + dr.d.coat : ""), codes: TRIM_CODES, color: dr.color, coat: dr.d.coat };
  }
  function trimOf(o) { return trimOfDoor(doorOf(o)); }
  function row(k, code, title, sub, def, look) {
    var r = posOf(code, k, def);
    return { k: k, code: code, look: look || null, t: title, s: sub, cat: r.pos ? r.pos[1] : null, pos: r.pos ? r.pos[0] : "", list: r.list };
  }
  function trimPos(tg, code) {
    return row(code + "|" + tg.k, code, TRIM_NAME[code], tg.sub, function (list) {
      for (var i = 0; i < list.length; i++) if (code === "planka" || tg.color && sameLook(list[i][0], tg.color, tg.coat)) return i;
      return -1;
    }, tg.color ? { color: tg.color, coat: tg.coat } : null);
  }
  function trimRow(o, code) { return trimPos(trimOf(o), code); }
  function hwRow(code) {
    return row(code, code, HW[code].t, "", function (list) {
      for (var i = 0; i < list.length; i++) if (HW[code].def && HW[code].def.test(list[i][0])) return i;
      return -1;
    });
  }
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
  function fitOne(o, d) {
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
  function low1(s) { s = String(s || ""); return s.charAt(0).toLowerCase() + s.slice(1); }
  function up1(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
  function okSt(st) { return st === "ok" || st === "unk" || st === "part"; }
  /* Модель на объект: размеры берутся из замера каждого проёма, который считается по ней.
     part — размер есть не для всех проёмов: модель встанет только туда, где он есть. */
  function fitG(o, d) {
    var fs = gOps(o.grp).filter(function (x) { return x.type !== "arch" && !x.door; }).map(function (x) { return { o: x, f: fitOne(x, d) }; }), n = fs.length;
    if (!n) return { st: "ok", text: "", ws: [], n: 0, good: 0 };
    var good = fs.filter(function (r) { return okSt(r.f.st); }), bad = fs.filter(function (r) { return !okSt(r.f.st); });
    var unk = good.some(function (r) { return r.f.st === "unk"; }), ws = [];
    good.forEach(function (r) { if (r.f.ws) ws = ws.concat(r.f.ws.map(String)); else if (r.f.size) ws.push(String(r.f.size)); });
    var res = { ws: unk ? [] : ws, n: n, good: good.length, auto: good.filter(function (r) { return r.f.st === "ok"; }).map(function (r) { return (n > 1 ? "«" + opName(r.o) + "» — " : "") + low1(r.f.text); }).join("; ") };
    if (n === 1) { res.st = fs[0].f.st; res.text = fs[0].f.text; return res; }
    if (!good.length) { res.st = "size"; res.text = "Нет размера ни для одного проёма"; res.why = uniq(bad.map(function (r) { return low1(r.f.text); })).join(", "); return res; }
    if (bad.length) { res.st = "part"; res.text = bad.length > 2 ? "Нет размера для " + bad.length + " проёмов из " + n : "Нет размера для " + (bad.length > 1 ? "проёмов " : "проёма ") + bad.map(function (r) { return "«" + opName(r.o) + "»"; }).join(" и "); res.why = bad.map(function (r) { return low1(r.f.text) + " для проёма «" + opName(r.o) + "»"; }).join("; "); return res; }
    res.st = good.every(function (r) { return r.f.st === "unk"; }) ? "unk" : "ok";
    res.text = res.st === "unk" ? "Размеры уточните в расчёте" : n === 2 ? "Подходит обоим проёмам" : "Подходит всем " + n + " проёмам"; return res;
  }
  function fit(o, d) { return o.grp ? fitG(o, d) : fitOne(o, d); }
  /* Порядок в списке моделей: сначала те, где размер есть для всех проёмов; затем серым — где размера нет для части проёмов или для всех. */
  function fitRank(o, d) { if (o.type === "arch") return 0; var st = fit(o, d).st; return st === "ok" || st === "unk" ? 0 : st === "part" ? 1 : 2; }
  function canFill(o, d) { return okSt(fit(o, d).st); }
  /* Подписи к модели при выборе: какие размеры подставятся из замера и почему модель выбрать нельзя. */
  function fitNote(o, d) {
    var f = fit(o, d), auto = "", warn = "";
    if (o.type === "arch") return { auto: "", warn: "" };
    if (o.grp && f.n > 1) {
      if (f.auto) auto = "Размеры из замера: " + f.auto + ".";
      else if (f.st === "unk") auto = f.text + ".";
      if (f.st === "part") warn = up1(f.why) + ". Модель встанет в " + f.good + " " + plural(f.good, "проём", "проёма", "проёмов") + " из " + f.n + ", остальным понадобится другая модель.";
      else if (!okSt(f.st)) warn = "Нужных размеров нет: " + f.why + ". Выбрать эту модель нельзя: размеры берутся из замера.";
    } else if (f.st === "ok") auto = "Размер из замера: " + low1(f.text) + ".";
    else if (f.st === "unk") auto = f.text + ".";
    else warn = f.text + ". Выбрать эту модель нельзя: размер берётся из замера.";
    return { auto: auto, warn: warn };
  }
  /* Один размер модели для проёма (для остатка и артикула): у двустворчатого и у объекта из нескольких проёмов его нет. */
  function oneSize(f) { return f.st !== "ok" ? "" : f.size || (f.ws && f.ws.length === 1 ? f.ws[0] : ""); }
  /* Цена модели: сумма вариантов каталога нужного цвета по размерам из замера; размеры не заданы — цена модели «от». */
  function priceFor(o, d, color) {
    var f = fit(o, d), ws = f.st === "unk" || !okSt(f.st) ? [] : f.ws && f.ws.length ? f.ws : f.size ? [f.size] : [];
    var ks = ws.map(function (w) { return sku(d, color, w); });
    if (ks.length && ks.every(function (k) { return k && k.price != null; })) return { v: ks.reduce(function (a, k) { return a + k.price; }, 0), from: false, n: ks.length };
    return { v: minPrice(d, color), from: true, n: 1 };
  }
  function unitText(d, p) { return p.n < 2 ? (d.entry ? "за дверь" : "за полотно") : "за " + p.n + " " + (d.entry ? plural(p.n, "дверь", "двери", "дверей") : plural(p.n, "полотно", "полотна", "полотен")); }
  function priceText(p) { return p.v == null ? "цена по запросу" : (p.from ? "от " : "") + rub(p.v); }
  function stockText(d, color, size) {
    var ks = d.item.skus.filter(function (k) { return k.color === color && (!size || k.size === String(size)); });
    if (ks.some(function (k) { return k.state === "in"; })) { var n = ks.reduce(function (a, k) { return a + (k.stock || 0); }, 0); return size ? "В наличии: " + n + " шт" : "В наличии"; }
    return ks.some(function (k) { return k.state === "unknown"; }) ? "Под заказ" : "Ожидается поступление";
  }
  function typeName(o) { return o.type === "entry" ? "Входная" : o.type === "arch" ? "Без двери" : "Межкомнатная"; }
  function opName(o) { var i = S.ops.indexOf(o); return o.room || "Проём " + (i + 1); }
  function sizeText(o) { return (o.w || "?") + " × " + (o.h || "?") + (o.depth ? " · стена " + o.depth : ""); }
  /* «Другая модель» проёма перестала подходить: замер изменили после выбора. */
  function stale(o) { if (o.type === "arch" || !o.door || o.door.manual) return ""; var d = byId(o.door.pid); if (!d) return ""; var f = fitOne(o, d); return okSt(f.st) ? "" : f.text; }
  function need(o) { return !doorOf(o) || !!stale(o); }
  function allSet() { return !S.ops.some(need); }
  function left() { return S.ops.filter(need).length; }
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
  function doorName(door) { var d = door.manual ? null : byId(door.pid); return d ? d.name : door.name || "Модель вне каталога"; }
  /* Модель выбирают на весь объект (o.grp) или «другую» для одного проёма. Размеры берутся из замера: модель без нужного размера не ставится. */
  function choose(o, door) {
    var d = door.manual ? null : byId(door.pid), nm = doorName(door);
    S.pk = null;
    if (d && o.type !== "arch" && !canFill(o, d)) { var f = fit(o, d); S.flash = { ok: false, text: "У модели «" + nm + "» нет нужного размера: " + low1(f.why || f.text) + ". Выберите другую модель." }; return; }
    if (!o.grp) { o.door = Object.assign({}, door); S.flash = { ok: true, text: (o.type === "arch" ? "Погонаж модели «" + nm + "» выбран для проёма «" : "Другая модель «" + nm + "» выбрана для проёма «") + opName(o) + "»." }; return; }
    M()[o.grp] = Object.assign({}, door);
    var ops = gOps(o.grp), use = ops.filter(function (x) { return !x.door; }), miss = use.filter(function (x) { return !doorOf(x); }), n = use.length - miss.length;
    if (ops.length < 2) { S.flash = { ok: true, text: "«" + nm + "» выбрана" + (ops[0] ? " для проёма «" + opName(ops[0]) + "»" : "") + "." }; return; }
    S.flash = miss.length ? { ok: false, text: "Модель «" + nm + "» стоит в " + n + " " + plural(n, "проёме", "проёмах", "проёмах") + " из " + use.length + ". Нужного размера нет для " + (miss.length > 1 ? "проёмов " : "проёма ") + miss.map(function (x) { return "«" + opName(x) + "»"; }).join(", ") + ": выберите " + (miss.length > 1 ? "им" : "ему") + " другую модель." }
      : { ok: true, text: "Модель «" + nm + "» выбрана на весь объект: " + n + " " + plural(n, "проём", "проёма", "проёмов") + ". Если проёму нужна другая, отметьте у него «Другая модель»." };
  }
  /* Дверь пришла из каталога кабинета (door=<id>): она становится моделью на объект для проёмов своего вида. */
  function applyPre() {
    var d = byId(S.pre); S.pre = ""; if (!d) return;
    var g = d.entry ? "entry" : "inter";
    if (!gOps(g).some(function (o) { return o.type !== "arch"; })) { S.flash = { ok: false, text: "«" + d.name + "» из каталога не подошла: " + (d.entry ? "в расчёте нет входных проёмов." : "в расчёте нет межкомнатных проёмов.") }; return; }
    choose(G(g), { pid: d.id, color: d.colors[0] });
  }
  function preHtml() {
    var d = byId(S.pre); if (!d) return "";
    return '<div class="prebox" data-testid="pre-door"><span class="prebox__pic">' + (d.imgs[0] ? '<img src="' + esc(d.imgs[0]) + '" alt="">' : "") + '</span><span><small>Дверь из каталога</small><b>' + esc(d.name) + '</b><small>' + esc(d.variant) + ' · ' + priceText({ v: minPrice(d), from: d.item.skus.some(function (k) { return k.price !== minPrice(d); }) }) + '</small></span></div>';
  }


  /* ---------- шаг «Двери»: модель на объект и проёмы ---------- */
  function thumb(dr, cls) { return '<span class="drow__pic' + (cls ? " " + cls : "") + '">' + (dr && dr.d && dr.d.imgs[0] ? '<img src="' + esc(dr.d.imgs[0]) + '" alt="">' : ic("door")) + '</span>'; }
  function chk(o, on) { return '<button type="button" class="dchk' + (on ? " is-on" : "") + '" role="checkbox" aria-checked="' + (on ? "true" : "false") + '" data-act="other" data-v="' + o.id + '" data-testid="door-other"><span class="dchk__box">' + ic("check") + '</span><span>' + (o.type === "arch" ? "Другой погонаж" : "Другая модель") + '</span></button>'; }
  function mainHtml(g) {
    var ops = gOps(g), doors = ops.filter(function (o) { return o.type !== "arch"; }).length, arch = ops.length - doors, dr = wrap(M()[g], true);
    var use = ops.filter(function (o) { return !o.door && doorOf(o); }).length;
    var title = g === "entry" ? "Входные двери" : doors ? "Межкомнатные двери" : "Проёмы без двери";
    var cnt = doors ? doors + " " + plural(doors, "проём", "проёма", "проёмов") + (arch ? " и " + arch + " без двери" : "") : arch + " " + plural(arch, "проём", "проёма", "проёмов");
    var body = dr ? thumb(dr, "dmain__pic") + '<span class="dmain__t"><b>' + esc(dr.name) + '</b><small>' + (dr.manual ? "Вне каталога" + (dr.maker ? " · " + esc(dr.maker) : "") : esc(dr.color)) + '</small><small data-testid="door-main-use">' + (use === ops.length ? "Стоит во всех проёмах" : "Стоит в " + use + " из " + ops.length + " проёмов") + '</small></span>'
      : '<span class="dmain__t dmain__t--no">' + (doors ? "Модель не выбрана" : "Погонаж не выбран") + '</span>';
    return '<div class="dmain' + (dr ? "" : " is-empty") + '" data-testid="door-main" data-g="' + g + '"><div class="dmain__h"><span class="eyebrow">Модель на весь объект</span><b>' + title + '</b><small>' + cnt + '</small></div><div class="dmain__d">' + body + '</div><button class="btn ' + (dr ? "btn--ghost" : "btn--primary") + '" data-act="pkopen" data-v="main:' + g + '" data-testid="door-main-pick">' + (dr ? "Заменить модель" : "Выбрать модель") + '</button></div>';
  }
  function rowHtml(o, i) {
    var g = group(o), multi = many(g), dr = doorOf(o), arch = o.type === "arch", own = !!o.door, main = M()[g], to = multi ? o.id : "main:" + g, body, ctl;
    if (!dr) {
      var md = main && !own && !main.manual ? byId(main.pid) : null, mis = md ? fitOne(o, md).text : "";
      body = '<div class="drow__d drow__d--no' + (mis ? " drow__d--warn" : "") + '"' + (mis ? ' data-testid="door-nosize"' : "") + '><span>' + (mis ? "У модели «" + esc(md.name) + "» нет нужного размера: " + esc(low1(mis)) : multi ? (arch ? "Погонаж: модель объекта не выбрана" : "Модель объекта не выбрана") : arch ? "Погонаж не выбран" : "Дверь не выбрана") + '</span></div>';
      ctl = mis || !multi ? '<button class="btn btn--primary btn--sm" data-act="pkopen" data-v="' + to + '" data-testid="door-pick">' + (mis ? "Выбрать другую модель" : arch ? "Выбрать погонаж" : "Выбрать дверь") + '</button>' : chk(o, false);
    } else {
      var sub, price = "", warn = "";
      if (arch) sub = (own || !multi ? "Погонаж: " : "Погонаж как у модели объекта: ") + (dr.manual ? esc(dr.name) : esc(dr.color) + ", " + esc(low(dr.d.trim)));
      else if (dr.manual) { sub = "Вне каталога" + (dr.maker ? " · " + esc(dr.maker) : ""); price = '<span class="pill pill--warn">цены вручную</span>'; }
      else {
        var f = fitOne(o, dr.d), size = dr.d.entry ? f.size : (o.kind === "double" ? "" : String(bladeOf(o).w || "")), st = stale(o);
        sub = esc(dr.color) + (dr.d.entry ? (size ? " · " + esc(size) : "") : f.ws ? " · полотна " + f.ws[0] + " и " + f.ws[1] + " мм" : size ? " · полотно " + dr.d.h + "×" + size : "");
        price = '<span class="drow__p">' + priceText(priceFor(o, dr.d, dr.color)) + '</span>';
        if (st) warn = '<span class="pill pill--warn" data-testid="door-nosize">' + esc(st) + ': выберите другую модель</span>';
      }
      body = '<div class="drow__d">' + thumb(dr) + '<span class="drow__t"><b>' + esc(dr.name) + '</b><small>' + sub + '</small>' + warn + '</span>' + price + '</div>';
      ctl = multi ? chk(o, own) + (own ? '<button class="btn btn--ghost btn--sm" data-act="pkopen" data-v="' + o.id + '" data-testid="door-change">Заменить</button>' : "")
        : '<button class="btn btn--ghost btn--sm" data-act="pkopen" data-v="' + to + '" data-testid="door-change">' + (arch ? "Изменить" : "Заменить") + '</button>';
    }
    return '<div class="drow' + (dr ? "" : " is-empty") + (own && multi ? " is-other" : "") + '" data-testid="door-row"><div class="drow__o"><span class="pr__n">' + (i + 1) + '</span><span><b>' + esc(opName(o)) + '</b><small>' + typeName(o) + ' · ' + esc(sizeText(o)) + '</small></span></div>' + body + '<div class="drow__c">' + ctl + '</div></div>';
  }
  function flashHtml() { var f = S.flash; S.flash = null; return f ? '<div class="flash' + (f.ok ? "" : " flash--warn") + '" data-testid="door-flash">' + ic(f.ok ? "check" : "info") + '<span>' + esc(f.text) + '</span></div>' : ""; }
  function stepHtml(eyebrow) {
    if (S.pre) applyPre();
    var n = left(), gs = ["inter", "entry"].filter(many), noMain = gs.filter(function (g) { return !M()[g]; }).length;
    var lead = S.adding ? "Проёмы и комплектация те же. Выберите другую модель, расчёт по ней встанет рядом для сравнения."
      : gs.length ? "Одна модель на весь объект, размеры подставятся из замера. Если проёму нужна другая модель, отметьте это у проёма." : "Выберите модель из каталога. Размер подставится из замера.";
    return { html: '<section class="scr">' + eyebrow + '<h1>' + (S.adding ? "Ещё один вариант" : gs.length ? "Двери для объекта" : "Двери по проёмам") + '</h1><p class="lead">' + lead + '</p>' + flashHtml() +
      (gs.length ? '<div class="dmains">' + gs.map(mainHtml).join("") + '</div><h2 class="dlist__h">Проёмы</h2>' : "") + '<div class="dlist' + (gs.length ? " dlist--sub" : "") + '" data-testid="door-list">' + S.ops.map(rowHtml).join("") + '</div></section>',
      ok: !n, hint: !n ? "" : noMain ? "Выберите модель на объект" : "Осталось выбрать: " + n + " " + plural(n, "проём", "проёма", "проёмов") };
  }

  /* ---------- каталог для проёма ---------- */
  function pkOpen(o) { var cur = rawDoor(o), dr = cur && !cur.manual ? wrap(cur, true) : null; S.pk = { op: o.id, ext: false, view: "list", pid: "", color: "", shot: 0, q: "", f: LK.blank(), fopen: false, mname: cur && cur.manual ? cur.name || "" : "", mmaker: cur && cur.manual ? cur.maker || "" : "", cur: dr ? dr.d.id : "" }; }
  function pkList(o) { var g = group(o); return ALL.filter(function (d) { return d.entry === (g === "entry"); }); }
  function pkRows(o) {
    var pk = S.pk, list = pkList(o), st = LK.copy(Object.assign({}, pk.f, { q: pk.q, section: "", group: "" }));
    var rows = LK.apply(list.map(function (d) { return d.item; }), st).map(function (r) { return byId(r.item.id); });
    var rk = {}; rows.forEach(function (d) { rk[d.id] = fitRank(o, d); });
    var good = rows.filter(function (d) { return !rk[d.id]; }), off = rows.filter(function (d) { return rk[d.id] === 1; }).concat(rows.filter(function (d) { return rk[d.id] === 2; }));
    return { all: list.length, rows: good.concat(off), good: good, off: off, found: rows.length, fits: good.length };
  }
  function cardHtml(o, d) {
    var f = fit(o, d), arch = o.type === "arch", color = d.colors[0], on = S.pk.cur === d.id, p = arch ? null : priceFor(o, d, color);
    /* Нажатие на карточку сразу выбирает модель (один цвет, размер есть); значок на фото открывает карточку с фото в полный рост. */
    return '<button class="mcard dcard' + (on ? " is-on" : "") + (fitRank(o, d) ? " is-off" : "") + '" data-act="pkdoor" data-v="' + d.id + '" data-testid="door-card"><span class="mcard__pic dcard__pic">' + (d.imgs[0] ? '<img src="' + esc(d.imgs[0]) + '" alt="">' : ic("door")) + '</span><span class="dcard__zoom" data-act="pkview" data-v="' + d.id + '" data-testid="door-card-more" title="Фото и характеристики">' + ic("expand") + '</span><b>' + esc(d.name) + '</b><small>' + esc(d.variant) + (d.colors.length > 1 ? " · " + d.colors.length + " цвета" : "") + '</small>' +
      (arch ? '<span class="mcard__p">' + esc(d.trim) + '</span>' : '<span class="mcard__p">' + priceText(p) + (p.n > 1 ? ' <small>' + unitText(d, p) + '</small>' : "") + '</span>' + (f.text ? '<span class="pill ' + (f.st === "ok" ? "pill--ok" : f.st === "unk" ? "pill--more" : "pill--off") + '">' + esc(f.text) + '</span>' : "") + '<small class="dcard__st">' + stockText(d, color, oneSize(f)) + '</small>') +
      (on ? '<span class="mcard__ok">' + ic("check") + '</span>' : "") + '</button>';
  }
  function gridHtml(o) {
    var r = pkRows(o), pk = S.pk, own = '<button class="mcard mcard--own" data-act="pkmanual" data-testid="door-manual"><span class="mcard__pic dcard__pic">' + env.doorMini("", false, true) + '</span><b>Вне каталога</b><small>Своя модель, цены вручную</small></button>';
    var none = !r.rows.length ? '<p class="note pk__none" data-testid="door-none">По этим условиям моделей нет. Измените поиск или фильтры.</p>' : "";
    var cnt = o.type === "arch" ? r.rows.length + " " + plural(r.rows.length, "модель", "модели", "моделей") : r.good.length ? r.good.length + " " + plural(r.good.length, "модель", "модели", "моделей") + " " + plural(r.good.length, "подходит", "подходят", "подходят") + " по размеру" : r.off.length ? "По размеру ничего не подошло" : "";
    var cards = function (l) { return l.map(function (d) { return cardHtml(o, d); }).join(""); };
    return (cnt ? '<div class="pk__n" data-testid="door-count">' + cnt + '</div>' : "") + none + '<div class="mgrid">' + cards(r.good) + own + '</div>' +
      (r.off.length ? '<div class="pk__n pk__n--off" data-testid="door-off">Нет нужного размера · ' + r.off.length + '</div><div class="mgrid">' + cards(r.off) + '</div>' : "");
  }
  function chipsHtml(o) {
    var pk = S.pk, n = LK.activeCount(LK.copy(pk.f));
    return LK.chips(LK.copy(pk.f), "partner").filter(function (c) { return c.id !== "section"; }).map(function (c) { return '<button class="tg tg--x" data-act="pkchip" data-v="' + esc(c.id) + '"><span>' + esc(c.text) + '</span>' + ic("x") + '</button>'; }).join("") +
      (n ? '<button class="tg tg--reset" data-act="pkreset">Сбросить</button>' : "");
  }
  function listHtml(o, eyebrow) {
    var pk = S.pk;
    var n = LK.activeCount(LK.copy(pk.f));
    return { html: '<section class="scr pk" data-testid="door-picker">' + eyebrow + '<h1>' + esc(pkTitle(o)) + '</h1><p class="lead">' + esc(opSub(o)) + '</p>' +
      '<div class="pk__bar"><label class="pk__q">' + ic("search") + '<input type="search" data-pkq value="' + esc(pk.q) + '" placeholder="Название, цвет или артикул" aria-label="Поиск по каталогу" autocomplete="off" data-testid="door-search"></label><button class="btn btn--ghost pk__fb' + (pk.fopen ? " is-on" : "") + '" data-act="pkf" aria-expanded="' + pk.fopen + '" data-testid="door-filters">' + ic("sliders") + '<span>Фильтры' + (n ? " · " + n : "") + '</span></button></div>' +
      '<div class="pk__chips" id="pkChips">' + chipsHtml(o) + '</div><div class="pk__f" id="pkF"' + (pk.fopen ? "" : " hidden") + '></div><div id="pkGrid">' + gridHtml(o) + '</div></section>', bar: "" };
  }
  function kitHtml(tg) {
    if (!tg.codes) return "";
    return '<div class="dv__kit"><span class="eyebrow">Погонаж к этой двери</span><dl>' + tg.codes.map(function (c) { var r = trimPos(tg, c); return '<div><dt>' + r.t + (r.pos ? '<small>' + esc(r.pos) + '</small>' : "") + '</dt><dd>' + (r.cat == null ? "подберёте в расчёте" : rub(r.cat)) + '</dd></div>'; }).join("") + '</dl><small>Цена за штуку. Количество посчитается по проёмам, позицию можно найти и заменить в расчёте.</small></div>';
  }
  function doorHtml(o, eyebrow) {
    var pk = S.pk, d = byId(pk.pid), arch = o.type === "arch", color = d.colors.indexOf(pk.color) >= 0 ? pk.color : d.colors[0], f = fit(o, d), nt = fitNote(o, d), can = arch || okSt(f.st);
    var size = arch ? "" : oneSize(f), k = size ? sku(d, color, size) : null, shot = Math.min(pk.shot, Math.max(d.imgs.length - 1, 0));
    var tg = trimOfDoor({ d: d, color: color });
    var colors = d.colors.length > 1 ? '<div class="fld"><span class="fld__l">Цвет</span><div class="opts">' + d.colors.map(function (c) { return '<button class="opt' + (c === color ? " is-on" : "") + '" data-act="pkcolor" data-v="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div></div>' : "";
    /* Размер не выбирают: он берётся из замера. Нет размера — предупреждение, выбрать модель нельзя. */
    var sizes = arch || !(nt.auto || nt.warn) ? "" : '<div class="fld"><span class="fld__l">Размер</span>' + (nt.auto ? '<p class="dv__txt" data-testid="door-auto">' + esc(nt.auto) + '</p>' : "") + (nt.warn ? '<p class="dv__txt dv__warn" data-testid="door-nosize">' + esc(nt.warn) + '</p>' : "") + '</div>';
    var pr = arch || !can ? null : priceFor(o, d, color);
    var props = [["Покрытие", d.coat], ["Тип погонажа", arch || !d.entry ? d.trim : ""], ["Высота", d.h + " мм"], ["Бренд", d.maker]].concat(Object.keys(d.item.raw.specs || {}).filter(function (x) { return !/Высота|Тип|Покрытие/.test(x); }).map(function (x) { return [x, d.item.raw.specs[x]]; })).filter(function (x) { return x[1]; });
    var multi = !!o.grp && !one(o);
    var bar = can ? '<button class="btn btn--primary btn--lg bar__next" data-act="pkset" data-testid="door-set"><span>' + (arch ? "Взять погонаж этой модели" : multi ? "Выбрать на весь объект" : rawDoor(o) ? "Заменить на эту дверь" : "Выбрать эту дверь") + '</span>' + ic("check") + '</button>'
      : '<button class="btn btn--primary btn--lg bar__next" disabled data-testid="door-set"><span>Нужного размера нет</span></button>';
    var hint = can ? "" : "Выберите другую модель";
    return { html: '<section class="scr pk pk--door" data-testid="door-view">' + eyebrow + '<div class="dv"><div class="dv__pics"><div class="dv__main">' + (d.imgs[shot] ? '<img src="' + esc(d.imgs[shot]) + '" alt="' + esc(d.name) + '">' : ic("door")) + '</div>' + (d.imgs.length > 1 ? '<div class="dv__th">' + d.imgs.map(function (x, i) { return '<button class="' + (i === shot ? "is-on" : "") + '" data-act="pkshot" data-v="' + i + '" aria-label="Фото ' + (i + 1) + '"><img src="' + esc(x) + '" alt=""></button>'; }).join("") + '</div>' : "") + '</div>' +
      '<div class="dv__info"><h1>' + esc(d.name) + '</h1><p class="lead">' + esc(d.variant) + '</p><p class="dv__for">' + esc(pkTitle(o)) + '</p>' + colors + sizes +
      (pr ? '<div class="dv__price"><b data-testid="door-price">' + priceText(pr) + '</b><small>' + unitText(d, pr) + " · " + stockText(d, color, size) + (k ? " · " + esc(k.art) : "") + '</small></div>' : "") +
      kitHtml(tg) + '<dl class="dv__props">' + props.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join("") + '</dl></div></div></section>',
      bar: bar, hint: hint };
  }
  function manualHtml(o, eyebrow) {
    var pk = S.pk, x = one(o), multi = !!o.grp && !x;
    var bar = '<button class="btn btn--primary btn--lg bar__next" data-act="pkset" data-testid="door-set"><span>' + (multi ? "Выбрать на весь объект" : "Выбрать") + '</span>' + ic("check") + '</button>';
    return { html: '<section class="scr scr--narrow pk" data-testid="door-manual-form">' + eyebrow + '<h1>Модель вне каталога</h1><p class="lead">' + (multi ? "На весь объект. " : "Для проёма «" + esc(opName(x || o)) + "». ") + 'Цены полотна и погонажа введёте вручную в расчёте.</p><div class="card manual"><div class="g2"><label class="f">Название модели<input data-pkm="mname" value="' + esc(pk.mname) + '" placeholder="Например, Престиж 7"></label><label class="f">Производитель<input data-pkm="mmaker" value="' + esc(pk.mmaker) + '" placeholder="Необязательно"></label></div><p class="note">Без цены позиция считается только по количеству.</p></div></section>', bar: bar };
  }
  /* ---------- подписи выбора и выбор в каталоге кабинета ---------- */
  function needText(x) { return x.type === "entry" ? "проём " + (x.w || "?") + " × " + (x.h || "?") + " мм" : x.kind === "double" ? (+x.w1 && +x.w2 ? "полотна " + (+x.w1) + " и " + (+x.w2) + " мм" : "ширина полотен не задана") : bladeOf(x).w ? "полотно " + bladeOf(x).w + " мм" : "ширина полотна не задана"; }
  function pkTitle(o) {
    var x = one(o), arch = o.type === "arch";
    if (o.grp && !x) return o.grp === "entry" ? "Входные двери на весь объект" : arch ? "Погонаж для проёмов без двери" : "Модель на весь объект";
    return (o.grp ? (arch ? "Погонаж для проёма" : "Дверь для проёма") : arch ? "Другой погонаж для проёма" : "Другая модель для проёма") + " «" + opName(x || o) + "»";
  }
  function opSub(o) {
    var x = one(o) || o;
    if (x.grp) {
      if (x.type === "arch") return "Добор и наличники подбираются в цвет выбранной модели";
      var ops = gOps(x.grp).filter(function (p) { return p.type !== "arch" && !p.door; });
      return (x.grp === "entry" ? "Входные" : "Межкомнатные") + " · " + ops.length + " " + plural(ops.length, "проём", "проёма", "проёмов") + (ops.length ? " · размеры из замера: " + ops.map(function (p) { return opName(p) + " — " + needText(p); }).join("; ") : "");
    }
    if (x.type === "arch") return "Проём без двери: добор и наличники подбираются в цвет выбранной модели";
    return typeName(x) + " · проём " + (x.w || "?") + " × " + (x.h || "?") + " мм" + (x.type === "entry" ? "" : " · " + needText(x));
  }
  /* Подпись шага при выборе: модель на объект или номер проёма. */
  function pkTag(o) { var x = one(o) || o; return x.grp ? " · модель на объект" : " · проём " + (S.ops.indexOf(x) + 1) + " из " + S.ops.length; }
  /* Что каталогу нужно знать: подписи, какая модель стоит сейчас, а по каждой модели — есть ли размеры из замера (ws) и предупреждение, если нет. */
  function pickReq(o) {
    var arch = o.type === "arch", fits = {}, multi = !!o.grp && !one(o), cur = rawDoor(o), cw = cur && !cur.manual ? wrap(cur, true) : null;
    pkList(o).forEach(function (d) {
      var f = fit(o, d), nt = fitNote(o, d), ws = f.st === "unk" || !okSt(f.st) ? [] : f.ws && f.ws.length ? f.ws.map(String) : f.size ? [String(f.size)] : [];
      fits[d.id] = { st: f.st, text: f.text || "", ws: ws, auto: nt.auto, warn: nt.warn, rank: fitRank(o, d), good: f.good || 0, n: f.n || 0 };
    });
    return { op: o.id, arch: arch, entry: group(o) === "entry", title: pkTitle(o), sub: opSub(o), fit: fits,
      cur: cw ? { pid: cw.d.id, color: cw.color } : null, pickLabel: arch ? "Взять погонаж этой модели" : multi ? "Выбрать на весь объект" : "Выбрать эту дверь" };
  }
  /* Каталог вернул выбор: { op, pid, color } или { op, manual: true } («Нет в каталоге»). */
  function applyPick(p) {
    var o = tgt(p && p.op); if (!o) return;
    if (p.manual) { pkOpen(o); S.pk.view = "manual"; S.pk.ext = true; return; }
    var d = byId(p.pid); if (!d) return;
    choose(o, { pid: d.id, color: d.colors.indexOf(p.color) >= 0 ? p.color : d.colors[0] });
  }
  /* Страница прототипа «выбор в каталоге»: что выбирать первым — модель на объект, где она ещё не выбрана. */
  /* Модель на объект, которую ещё не выбрали: с неё выбор начинается сам, без остановки на шаге «Двери». */
  function pending() { var g = ["inter", "entry"].filter(function (x) { return gOps(x).length && !M()[x]; })[0]; return g ? G(g) : null; }
  function askTarget() { var g = ["inter", "entry"].filter(function (x) { return gOps(x).length && !M()[x]; })[0] || (gOps("inter").length ? "inter" : "entry"); return G(g); }
  function pickHtml(eyebrow) {
    var o = tgt(S.pk.op); if (!o) { S.pk = null; return null; }
    return S.pk.view === "door" && byId(S.pk.pid) ? doorHtml(o, eyebrow) : S.pk.view === "manual" ? manualHtml(o, eyebrow) : listHtml(o, eyebrow);
  }
  function gridSync() { var o = tgt(S.pk.op), g = document.getElementById("pkGrid"), c = document.getElementById("pkChips"); if (g) g.innerHTML = gridHtml(o); if (c) c.innerHTML = chipsHtml(o); var fb = document.querySelector(".pk__fb span"), n = LK.activeCount(LK.copy(S.pk.f)); if (fb) fb.textContent = "Фильтры" + (n ? " · " + n : ""); }
  /* После перерисовки: общая форма фильтра каталога встраивается в страницу (окно поверх в кабинете не помещается в рамку раздела). */
  var form = null;
  function after() {
    form = null;
    var root = document.getElementById("pkF"); if (!root || !S.pk || !S.pk.fopen) return;
    var o = tgt(S.pk.op);
    form = LK.mount(root, { list: pkList(o).map(function (d) { return d.item; }), state: Object.assign({}, S.pk.f, { q: S.pk.q, section: "", group: "" }), audience: "partner", title: "Фильтры",
      onChange: function (st) { S.pk.f = Object.assign(st, { q: "" }); gridSync(); }, onApply: function () { S.pk.fopen = false; env.render(true); }, onClose: function () { S.pk.fopen = false; env.render(true); } });
  }
  /* Нажатия внутри каталога. Возвращает true, если действие обработано. */
  function click(a, v) {
    var pk = S.pk, o = pk ? tgt(pk.op) : null;
    if (a === "pkopen") { var t = tgt(v); if (!t) return true; if (env.pickExt && env.pickExt(t)) return true; pkOpen(t); env.render(false); return true; }
    /* Галочка «Другая модель»: поставить — выбрать модель для этого проёма; снять — проём снова считается по модели объекта. */
    if (a === "other") {
      var x = opById(v); if (!x) return true;
      if (x.door) { x.door = null; S.flash = { ok: true, text: "Проём «" + opName(x) + "» снова считается по модели объекта." }; env.render(true); return true; }
      if (env.pickExt && env.pickExt(x)) return true; pkOpen(x); env.render(false); return true;
    }
    if (!pk || !o) return false;
    if (a === "pkdoor" || a === "pkview") {
      var d = byId(v); if (!d) return true; var cur = rawDoor(o), own = cur && !cur.manual && cur.pid === d.id;
      /* Один цвет и размер из замера есть — модель выбрана одним нажатием. Несколько цветов или размера нет — карточка модели. */
      if (a === "pkdoor" && d.colors.length === 1 && (o.type === "arch" || canFill(o, d))) { var was0 = allSet(); choose(o, { pid: d.id, color: d.colors[0] }); if (env.picked) env.picked(o.id, was0); env.render(false); return true; }
      pk.view = "door"; pk.pid = v; pk.color = own ? cur.color : d.colors[0]; pk.shot = 0; env.render(false); return true;
    }
    if (a === "pkmanual") { pk.view = "manual"; env.render(false); return true; }
    if (a === "pkcolor") { pk.color = v; env.render(true); return true; }
    if (a === "pkshot") { pk.shot = +v; env.render(true); return true; }
    if (a === "pkf") { pk.fopen = !pk.fopen; env.render(true); return true; }
    if (a === "pkchip") { pk.f = LK.removeChip(LK.copy(pk.f), v); if (form) form.set(Object.assign({}, pk.f, { q: pk.q })); gridSync(); return true; }
    if (a === "pkreset") { pk.f = LK.blank(); if (form) form.set(Object.assign({}, pk.f, { q: pk.q })); gridSync(); return true; }
    if (a === "pkset") {
      var was = allSet();
      if (pk.view === "manual") choose(o, { manual: true, name: pk.mname.trim(), maker: pk.mmaker.trim() });
      else { var dd = byId(pk.pid); if (!dd) return true; choose(o, { pid: dd.id, color: dd.colors.indexOf(pk.color) >= 0 ? pk.color : dd.colors[0] }); }
      if (env.picked) env.picked(o.id, was);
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
  return { on: !!(C && LK && ALL.length), byId: byId, doorOf: doorOf, trimRow: trimRow, hwRow: hwRow, bladeRow: bladeRow, entryRow: entryRow, trimKey: function (o) { return trimOf(o).k; }, doorLine: doorLine, fit: fit, allSet: allSet, summary: summary, leaf: leaf, accList: accList, accFits: accFits, accById: function (id) { return ACC[id] || null; },
    preHtml: preHtml, stepHtml: stepHtml, pickHtml: pickHtml, pickReq: pickReq, applyPick: applyPick, askTarget: askTarget, pending: pending, open: function (o) { pkOpen(o); }, pkTag: function () { var o = S.pk ? tgt(S.pk.op) : null; return o ? pkTag(o) : ""; }, after: after, click: click, back: back, input: input, key: key, first: function (g) { return ALL.filter(function (d) { return d.entry === (g === "entry"); })[0] || null; } };
};
