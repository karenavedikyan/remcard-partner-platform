(function () {
  "use strict";
  /* Кабинет встраивает калькулятор готовым документом (srcdoc): параметры приходят в window.__RC_HUB_BOOT__, а не в адресе. */
  var LS = (window.__RC_HUB_BOOT__ && String(window.__RC_HUB_BOOT__.search || "")) || location.search;
  var BOX = 65;
  var STD = [{ w: 600, from: 700, to: 790 }, { w: 700, from: 791, to: 850 }, { w: 800, from: 851, to: 940 }, { w: 900, from: 941, to: 1040 }];
  var uid = 0;
  function newOp(room) { return { id: ++uid, room: room || "", type: "inter", w: "", h: "", depth: "", side: "left", nalF: true, nalB: true, dobor: null, zav: false, hinge: true, handle: true, lock: true, sill: false, blade: "", note: "", kind: "swing", rev: false, push: "pull", w1: "", w2: "", main: "left", quarter: false, floor: "fin", jobs: {}, photos: 0, inh: false, door: null }; }
  var S = { obj: { client: (/[?&]ctx=lk/.test(LS) && new URLSearchParams(LS).get("client")) || "", phone: "", address: "" }, ops: [newOp("")], step: 1, cur: 0, prices: {}, pick: {}, main: { inter: null, entry: null }, pk: null, pre: "", flash: null, disc: "", share: true, vars: [], vi: 0, adding: false, prevVi: 0, cmpOpen: window.innerWidth > 860 };
  var MAXV = 4;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rub(n) { return Math.round(n).toLocaleString("ru-RU") + " ₽"; }
  /* Ширина полотна по проёму: стандартная сетка; на шаге «Расчёт» её можно задать вручную. */
  function bladeOf(o) {
    if (o.blade) return { w: +o.blade, src: "manual" };
    var w = parseInt(o.w, 10); if (!w) return { w: null, src: "nowidth" };
    var b = STD.filter(function (x) { return w >= x.from && (!x.to || w <= x.to); })[0];
    return b ? { w: b.w, src: "std" } : { w: null, src: "out" };
  }
  function dobEff(o) { if (o.dobor !== null) return o.dobor; var d = parseInt(o.depth, 10); return !!d && d - BOX > 10; }

  /* Спецификация собирается по дверям проёмов: у каждой двери своё полотно, а коробка, добор и наличник — в её цвет и тип погонажа.
     Цена по умолчанию приходит из каталога (r.cat); изменённая в расчёте хранится в S.prices по ключу строки. */
  var RANK = ["blade", "entry", "box", "d", "planka", "slide", "nal", "hinge", "handle", "lock", "zav", "sill"];
  function calc() {
    var rows = {}, order = [], per = [], sizes = [100, 150, 200], groups = {};
    function add(r, q, g, det) { if (!rows[r.k]) { rows[r.k] = { k: r.k, g: g, code: r.code || "", look: r.look || null, t: r.t, s: r.s || "", name: r.pos || r.t + (r.s ? ", " + r.s : ""), cat: r.cat == null ? null : r.cat, det: det || r.det || "", pos: r.pos || "", list: r.list || null, q: 0 }; order.push(r.k); } rows[r.k].q += q; }
    S.ops.forEach(function (o, i) {
      var inter = o.type === "inter", info = { i: i, o: o, lines: [], tg: DC.trimKey(o) }, dl = DC.doorLine(o); per.push(info);
      if (o.type === "arch") info.lines.push("Без двери: облагораживание");
      if (dl) info.lines.push(dl);
      if (o.type === "entry") add(DC.entryRow(o), 1, "entry");
      if (inter) {
        var p = bladeOf(o), kd = o.kind || "swing", dbl = kd === "double";
        if (kd !== "swing") info.lines.push(SV.kindName(o));
        if (dbl && +o.w1 && +o.w2) { [+o.w1, +o.w2].forEach(function (bw) { add(DC.bladeRow(o, bw), 1, "blade"); }); info.lines.push("Полотна " + (+o.w1) + " и " + (+o.w2) + " мм"); }
        else if (dbl) { add(DC.bladeRow(o, 0), 2, "blade"); info.lines.push("Два полотна: ширина не указана"); }
        else if (p.w) { add(DC.bladeRow(o, p.w), 1, "blade"); info.lines.push("Полотно " + p.w + " мм"); } else { add(DC.bladeRow(o, 0), 1, "blade"); info.lines.push("Полотно: ширина не определена"); }
        if (kd === "hidden") info.lines.push("Скрытый короб в комплекте"); else if (kd === "slide") { add(DC.hwRow("slide"), 1, "slide"); info.lines.push("Механизм купе"); } else { add(DC.trimRow(o, "box"), 2.5, "box"); info.lines.push("Коробка"); }
        if (o.hinge && kd !== "slide") add(DC.hwRow("hinge"), dbl ? 4 : 2, "hinge"); if (o.handle) add(DC.hwRow("handle"), dbl ? 2 : 1, "handle"); if (o.lock) add(DC.hwRow("lock"), 1, "lock"); if (o.zav) { add(DC.hwRow("zav"), 1, "zav"); info.lines.push("Завёртка"); }
      }
      if (o.sill) { add(DC.hwRow("sill"), 1, "sill"); info.lines.push("Порог"); }
      var hid = inter && o.kind === "hidden", nq = hid ? 0 : (o.nalF ? 2.5 : 0) + (o.nalB ? 2.5 : 0);
      if (nq) { add(DC.trimRow(o, "nal"), nq, "nal"); info.lines.push("Наличник " + String(nq).replace(".", ",") + " шт"); }
      var d = parseInt(o.depth, 10);
      if (hid) return;
      if (!dobEff(o)) { info.lines.push(d ? "Добор не нужен" : "Добор: глубина не указана"); return; }
      if (!d) { info.lines.push("Добор: глубина не указана"); return; }
      var r = d - BOX; info.R = r;
      if (r <= 0) { info.lines.push("Добор: остаток 0 мм"); return; }
      var single = sizes.filter(function (z) { return r <= z + 10; })[0];
      if (single) {
        info.dob = { size: single, sets: 1, planks: 0 };
        /* Общий комплект добора делят только проёмы с одинаковым погонажем. */
        var sh = o.type !== "entry" && S.share ? sizes.filter(function (z) { return r <= z / 2 - 5; })[0] : null;
        if (sh) (groups[info.tg + "~" + sh] = groups[info.tg + "~" + sh] || []).push(info);
      } else {
        for (var k = 2; k <= 4 && !info.dob; k++) { var z = sizes.filter(function (zz) { return r / k <= zz + 10; })[0]; if (z) info.dob = { size: z, sets: k, planks: k - 1, split: true }; }
        if (!info.dob) info.lines.push("Остаток " + r + " мм: добор вручную");
      }
    });
    Object.keys(groups).forEach(function (gk) {
      var g = groups[gk], z = +gk.split("~").pop(); if (g.length < 2) return;
      g.forEach(function (inf, idx) { inf.dob = { size: z, sets: 0, shared: true, mate: g[idx % 2 ? idx - 1 : Math.min(idx + 1, g.length - 1)].i + 1 }; });
      for (var j = 0; j < g.length; j += 2) g[j].dob.sets = 1;
    });
    per.forEach(function (inf) {
      var b = inf.dob; if (!b) return;
      if (b.shared) inf.lines.push("Добор " + b.size + (b.sets ? ": общий комплект с проёмом " + b.mate : ": на комплекте проёма " + b.mate));
      else if (b.split) inf.lines.push("Остаток " + inf.R + " мм: " + b.sets + " комплекта добора " + b.size + " и стыковочная планка");
      else inf.lines.push("Добор " + b.size + ", остаток " + inf.R + " мм");
      if (b.sets) add(DC.trimRow(inf.o, "d" + b.size), b.sets * 2.5, "d", b.size);
      if (b.planks) add(DC.trimRow(inf.o, "planka"), 2.5 * b.planks, "planka");
    });
    var out = order.map(function (k) { return rows[k]; });
    out.forEach(function (r, i) { r.q = Math.ceil(r.q - 1e-9); r.i = i; });
    out.sort(function (a, b) { return RANK.indexOf(a.g) - RANK.indexOf(b.g) || (a.g === "d" ? a.det - b.det : 0) || a.i - b.i; });
    return { per: per, rows: out };
  }
  function priceOf(r) { var v = S.prices[r.k]; if (v === undefined) return r.cat; return v === "" || v == null ? null : +v; }
  function priceVal(r) { var v = S.prices[r.k]; return v === undefined ? (r.cat == null ? "" : r.cat) : v == null ? "" : v; }
  function totals(res) {
    var sum = 0, none = 0; res.rows.forEach(function (r) { var p = priceOf(r); if (p == null) none++; else sum += p * r.q; });
    var dp = Math.min(Math.max(parseFloat(String(S.disc).replace(",", ".")) || 0, 0), 100), dsc = Math.round(sum * dp / 100);
    return { sum: sum, none: none, dp: dp, dsc: dsc, total: sum - dsc };
  }
  var DOCS = { blank: ["Бланк замера", "Проёмы, размеры, комплектация и заметки. Без цен и оплаты.", "Бланк замера"], kp: ["КП клиенту", "Товары и услуги. Оплату исполнителя клиент не видит.", "Так предложение выглядит в PDF"], req: ["Заявка продавцу", "Только размеры и товары, без цен и услуг.", "Заявка продавцу"], sheet: ["Лист установщика", "Замер, комплектация, работы и оплата исполнителя. Без цен товара.", "Лист установщика"] };
  function openDocs() {
    var old = document.getElementById("docsOv"); if (old) old.remove();
    var ov = document.createElement("div"); ov.id = "docsOv"; ov.className = "docs";
    ov.innerHTML = '<div class="docs__in" role="dialog" aria-label="Документы"><div class="docs__h"><b>Документы</b><button class="iconbtn" data-docs-close aria-label="Закрыть">' + ic("x") + '</button></div>' + ["blank", "kp", "req", "sheet"].filter(function (k) { return (k !== "req" && k !== "blank") || CTX === "lk"; }).map(function (k) { return '<button class="docs__i" data-doc="' + k + '" data-testid="doc-' + k + '"><span class="docs__ic">' + ic("file") + '</span><span><b>' + DOCS[k][0] + '</b><small>' + DOCS[k][1] + '</small></span>' + ic("chev") + '</button>'; }).join("") + '<p class="note">Каждый документ открывается здесь же и сохраняется в PDF.</p></div>';
    document.body.appendChild(ov);
  }
  /* Документ открывает общий просмотр (doc-view.js): одна кнопка «Скачать PDF», закрытие возвращает к расчёту. */
  function openOffer(href, title) { window.rcDocView.open(href, title || DOCS.kp[0]); }
  function perLines(inf) { return goodsOn() ? inf.lines : inf.lines.filter(function (l) { return !/^Дверь|^Погонаж|^Полотн|^Два полотна|^Коробка/.test(l); }); }
  function offerHref(doc) {
    var res = calc(), t = totals(res), m = DC.summary(), lk = CTX === "lk";
    var pl = { obj: S.obj, model: { name: m.n ? m.name : "Модель не выбрана", maker: m.maker }, disc: t.dp,
      per: res.per.map(function (inf) { var o = inf.o; return { n: inf.i + 1, room: o.room, type: o.type === "entry" ? "Входная" : o.type === "arch" ? "Без двери (облагораживание)" : lk && o.kind && o.kind !== "swing" ? "Межкомнатная, " + SV.kindName(o).toLowerCase() : "Межкомнатная", size: (o.w || "?") + " × " + (o.h || "?") + (o.depth ? ", стена " + o.depth : ""), lines: perLines(inf), inst: lk ? SV.instLines(o) : null, note: o.note, photos: o.photos }; }),
      rows: res.rows.map(function (r) { var p = priceOf(r); return [r.name, r.q, p]; }) };
    if (!lk) pl.cx = "site";
    if (lk) { pl.doc = doc || "kp"; pl.goods = goodsOn(); pl.svc = svcOn() ? SV.docData() : null; pl.order = QP.get("no") || ORDER; if (WHO === "inst") pl.by = "inst"; }
    return (doc === "sheet" || doc === "blank" ? "./sheet.html#" : "./offer.html#") + btoa(unescape(encodeURIComponent(JSON.stringify(pl))));
  }
  /* ---------- сравнение вариантов: проёмы общие, у каждого варианта свои двери по проёмам, цены и ширины полотен ---------- */
  function snap() { var bl = {}, dr = {}; S.ops.forEach(function (o) { bl[o.id] = o.blade; dr[o.id] = o.door ? Object.assign({}, o.door) : null; }); return { doors: dr, main: { inter: S.main.inter ? Object.assign({}, S.main.inter) : null, entry: S.main.entry ? Object.assign({}, S.main.entry) : null }, prices: Object.assign({}, S.prices), pick: Object.assign({}, S.pick), bl: bl }; }
  function load(v) { S.prices = Object.assign({}, v.prices); S.pick = Object.assign({}, v.pick); S.main = { inter: v.main && v.main.inter ? Object.assign({}, v.main.inter) : null, entry: v.main && v.main.entry ? Object.assign({}, v.main.entry) : null }; S.ops.forEach(function (o) { o.blade = v.bl[o.id] || ""; o.door = v.doors && v.doors[o.id] ? Object.assign({}, v.doors[o.id]) : null; }); }
  function save() { S.vars[S.vi] = snap(); }
  function eachVar(fn) { save(); var out = S.vars.map(function (v, i) { load(v); return fn(i); }); load(S.vars[S.vi]); return out; }
  var CG = [["Полотна", "blade"], ["Входная дверь", "entry"], ["Коробка", "box"], ["Добор", "d"], ["Стыковочная планка", "planka"], ["Механизм купе", "slide"], ["Наличник", "nal"], ["Петли", "hinge"], ["Ручки", "handle"], ["Замки", "lock"], ["Завёртки", "zav"], ["Порог", "sill"]];
  function cmpData() {
    return eachVar(function (i) {
      var m = DC.summary(), res = calc(), t = totals(res);
      var g = CG.map(function (c) {
        var rs = res.rows.filter(function (r) { return r.g === c[1]; }), q = 0, sum = 0, none = 0, det = [];
        rs.forEach(function (r) { var pr = priceOf(r); q += r.q; if (pr == null) none++; else sum += pr * r.q; if (r.det && det.indexOf(String(r.det)) < 0) det.push(String(r.det)); });
        return { n: rs.length, q: q, sum: sum, none: none, det: det };
      });
      return { i: i, m: m, t: t, g: g };
    });
  }
  function opById(id) { return S.ops.filter(function (o) { return o.id == id; })[0]; }
  /* ---------- оформление: сайт remcard.ru и кабинет партнёра ---------- */
  var CTX = /[?&]ctx=lk/.test(LS) ? "lk" : "site";
  var QP = new URLSearchParams(LS), PREV = QP.get("sent") || "", ORDER = CTX === "lk" ? (QP.get("order") || "") : "";
  /* Мастер открыт внутри раздела «Калькулятор» кабинета (calc_hub=1): без собственной шапки и меню, итог передаётся в кабинет. */
  var HUBM = CTX === "lk" && QP.get("calc_hub") === "1";
  if (HUBM && /^(dark|light)$/.test(QP.get("hub_theme") || "")) document.documentElement.setAttribute("data-theme", QP.get("hub_theme"));
  var WHO = CTX === "lk" && QP.get("as") === "inst" ? "inst" : "shop", SPEC = (QP.get("spec") || "").replace(/[^a-z,_-]/gi, ""), INST_L = "../partner/index.html?role=specialist&dataset=demo" + (SPEC ? "&spec=" + SPEC : "");
  /* Откуда открыт расчёт в кабинете специалиста: с главной или из раздела «Проекты» (from=routes). Туда же ведёт выход. */
  var FROM = WHO === "inst" && QP.get("from") === "routes" ? "routes" : "home";
  /* Служба сервиса магазина или компании: расчёт сохраняется в заказ раздела «Установка» (as=svc). */
  var SVC = CTX === "lk" && QP.get("as") === "svc", ORG = QP.get("org") === "company" ? "company" : "store", LCAB = /^(m3|k2|k3)$/.test(QP.get("cab") || "") ? QP.get("cab") : "", SVC_L = "../partner/index.html?role=" + ORG + "&dataset=demo" + (LCAB ? "&cab=" + LCAB : ""), SVC_Q = "?ctx=lk&as=svc" + (ORG === "company" ? "&org=company" : "") + (LCAB ? "&cab=" + LCAB : "");
  /* Расчёт из этапа проекта (prj=<id этапа>): клиент и адрес приходят из проекта, расчёт возвращается в этап и в смету. Специалист (as=inst) или компания (as=svc&org=company). */
  var PRJ = WHO === "inst" || SVC ? (QP.get("prj") || "") : "", PRJ_BACK = (SVC ? SVC_L : INST_L) + "&open=routes&rt_view=stage&rt_stage=" + encodeURIComponent(PRJ);
  if (PRJ && QP.get("addr")) S.obj.address = QP.get("addr");
  S.mode = CTX === "lk" && /^(both|goods|svc)$/.test(QP.get("mode") || "") ? QP.get("mode") : WHO === "inst" ? "svc" : SVC ? "both" : "goods";
  var SV = window.RCDoorSvc({ S: S, esc: esc, rub: rub, ic: ic, plural: plural, dobEff: dobEff, who: WHO });
  var DC = window.RCDoorCat({ S: S, esc: esc, rub: rub, ic: ic, plural: plural, bladeOf: bladeOf, opById: opById, doorMini: doorMini, render: function (keep) { render(keep); },
    /* В кабинете с разделом «Каталог» дверь выбирают в каталоге: мастер передаёт проём и своё состояние, кабинет открывает каталог в режиме выбора. */
    pickExt: function (o) { return pickExt(o); }, picked: function (id, was) { afterPick(id, was); } });
  function pickExt(o) {
    if (!HUBM || !hubCat) return false;
    var st = null; try { st = JSON.parse(JSON.stringify(S)); } catch (e) { return false; }
    try { window.parent.postMessage({ rcHub: 1, type: "door-pick", calcId: "doors", state: st, req: DC.pickReq(o) }, "*"); } catch (e) { return false; }
    return true;
  }
  /* Меньше касаний. После замера: двери уже выбраны — сразу расчёт; модель на объект не выбрана — сразу каталог. Шаг «Двери» остаётся для правок: «Назад» из расчёта и «Изменить двери». */
  function openPick(t) { S.step = 3; S.flash = null; if (!pickExt(t)) DC.open(t); }
  function toDoors() {
    if (!goodsOn()) { go(4); return; }
    if (DC.on && DC.allSet()) { go(4); return; }
    var t = DC.on ? DC.pending() : null;
    if (t) { openPick(t); render(false); return; }
    go(3);
  }
  /* После выбора: всё выбрано — сразу расчёт (для модели на объект всегда, для отдельного проёма — если он был последним без двери); у другого вида дверей модели ещё нет — сразу её выбор. */
  function afterPick(id, was) {
    if (S.pk || S.step !== 3) return;
    var main = /^main:/.test(String(id));
    if (DC.allSet()) { if (main || !was) { S.flash = null; S.step = 4; } return; }
    var t = main ? DC.pending() : null; if (t) openPick(t);
  }
  /* Дверь выбрана в каталоге кабинета (door=<id>): расчёт начинается с неё. */
  if (CTX === "lk" && DC.byId(QP.get("door") || "")) { S.pre = QP.get("door"); if (S.mode === "svc") S.mode = "both"; }
  if (CTX === "lk" && QP.get("demo")) {
    S.ops = [newOp("Спальня"), newOp("Гостиная"), newOp("Кладовая")];
    Object.assign(S.ops[0], { w: "880", h: "2120", depth: "160", jobs: { demont: true }, photos: 2, note: "Стена из газоблока, проводка слева." });
    Object.assign(S.ops[1], { kind: "double", w: "1300", h: "2060", depth: "200", w1: "600", w2: "600", side: "right" });
    Object.assign(S.ops[2], { kind: "hidden", w: "780", h: "2050", depth: "120", nalF: false, nalB: false, dobor: false, floor: "screed" });
    S.obj = { client: QP.get("client") || "Олег Петров", phone: "+7 918 222 33 44", address: (PRJ && QP.get("addr")) || "Краснодар, ул. Северная, 255, кв. 12" };
    if (S.mode !== "svc" && !S.pre && !HUBM && DC.first("inter")) S.main.inter = { pid: DC.first("inter").id, color: DC.first("inter").colors[0] };
    S.step = Math.min(Math.max(+QP.get("step") || 1, 1), 4); if (S.step === 3 && S.mode === "svc") S.step = 4;
  }
  function svcOn() { return S.mode !== "goods"; }
  function goodsOn() { return S.mode !== "svc"; }
  function stepN() { return goodsOn() ? 4 : 3; }
  function stepNo() { return !goodsOn() && S.step === 4 ? 3 : S.step; }
  function stepName() { return S.step === 2 && svcOn() ? "Замер" : STEPS[S.step - 1]; }
  function grand(res) { return (goodsOn() ? totals(res).total : 0) + (svcOn() ? SV.totals().total : 0); }
  var QUOTE = WHO === "inst" && !ORDER && !PRJ && QP.get("quote") === "1";
  /* Просчёт сохраняется сам при любом выходе из расчёта, если есть сумма. */
  function quoteBack() {
    var res = calc(), t = grand(res), d = orderData(false), u = INST_L + "&open=orders&or_view=pipe&or_tab=quotes";
    if (!t) return u;
    return u + "&q_calc=" + encodeURIComponent(JSON.stringify({ n: d.n, total: t, work: d.work, client: S.obj.client, phone: S.obj.phone, addr: S.obj.address }));
  }
  document.addEventListener("click", function (e) {
    if (!QUOTE) return;
    var a = e.target.closest && e.target.closest("a[href]"); if (!a || a.hasAttribute("data-offer") || a.target === "_blank") return;
    var h = a.getAttribute("href") || ""; if (h.indexOf("partner/index.html") < 0) return;
    e.preventDefault(); location.href = quoteBack();
  }, true);
  function instHome() { return INST_L + (FROM === "routes" ? "&open=orders&or_view=pipe" : "&open=orders"); }
  /* Подпись выхода на первом шаге: куда вернётся пользователь. */
  function exitLabel() { return CTX === "site" ? "К калькуляторам" : PRJ ? "К проекту" : WHO === "inst" ? (ORDER ? "К заказу" : FROM === "routes" ? "К проектам" : "На главную") : SVC ? (ORDER ? "К заказу" : "К заказам") : ORDER ? "К заявке" : "В кабинет"; }
  function backHref(sent) {
    if (PRJ) return PRJ_BACK + (sent ? "&rt_calc=" + encodeURIComponent(JSON.stringify(sent)) : "");
    if (SVC) return SVC_L + "&open=install&in_view=" + (ORDER || sent ? "order" : "orders") + (ORDER ? "&or_id=" + encodeURIComponent(ORDER) : "") + (sent ? "&or_calc=" + encodeURIComponent(JSON.stringify(sent)) : "");
    if (WHO === "inst") return ORDER || sent ? INST_L + "&open=orders&or_view=order" + (FROM === "routes" ? "&or_host=routes" : "") + (ORDER ? "&or_id=" + encodeURIComponent(ORDER) : "") + (sent ? "&or_calc=" + encodeURIComponent(JSON.stringify(sent)) : "") : instHome();
    var base = "../partner/index.html?role=company&dataset=demo&open=goods&door_order=" + encodeURIComponent(ORDER);
    var js = sent ? JSON.stringify(sent) : PREV;
    return base + (js ? "&door_sent=" + encodeURIComponent(js) : "");
  }
  var STEPS = ["Проёмы", "Размеры", "Двери", "Расчёт"];
  var IC = {
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="M20 6 9 17l-5-5"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    menu: '<path d="M4 12h16"/><path d="M4 6h16"/><path d="M4 18h16"/>', user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    shake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    box: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/>',
    door: '<path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3"/><path d="M13 20h9"/><path d="M10 12v.01"/><path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    expand: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
    sliders: '<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    calc: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M8 6h8"/><path d="M16 14v4"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>'
  };
  function ic(n, c) { return '<svg class="i' + (c ? " " + c : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }
  function plural(n, a, b, c) { var m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; }
  var memStore = {}; var mem = { get: function (k) { return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null; }, set: function (k, v) { memStore[k] = v; } };
  function theme() { return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  var MARK = '<svg class="brand__mark" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="currentColor"/><path d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>';
  function shell() {
    var site = CTX === "site", inst = WHO === "inst", C = "../client/index.html#/", L = PRJ ? PRJ_BACK : inst ? INST_L + "&open=orders&or_view=home" : SVC ? SVC_L + "&open=install&in_view=orders" : "../partner/index.html?role=company&dataset=demo";
    var orgName = ORG === "company" ? "«Оптовик» · демо" : "Дом материалов · демо", orgKind = ORG === "company" ? "Компания" : "Магазин";
    var themeBtn = '<button class="iconbtn" data-act="theme" aria-label="День или ночь" id="thm">' + ic(theme() === "dark" ? "sun" : "moon") + '</button>';
    var strip = '<div class="proto"><span>Интерактивный макет · демо-данные</span><span class="proto__sw"><a href="?ctx=site" class="' + (site ? "on" : "") + '">Сайт для клиентов</a><a href="?ctx=lk" class="' + (site || inst || SVC ? "" : "on") + '">Кабинет магазина</a><a href="?ctx=lk&as=svc" class="' + (SVC ? "on" : "") + '">Служба сервиса</a><a href="?ctx=lk&as=inst" class="' + (inst ? "on" : "") + '">Кабинет монтажника</a></span><a class="proto__all" href="../index.html">Все прототипы</a></div>';
    var brand = '<a class="brand" href="' + (site ? C : L) + '">' + MARK + '<span class="brand__text"><span class="brand__word">remcard<i>.</i></span><span class="brand__sub">' + (site ? "навигатор ремонта" : "для партнёров") + '</span></span></a>';
    var head = site
      ? '<header class="hdr"><div class="wrap hdr__in">' + brand + '<nav class="nav" id="nav" aria-label="Разделы"><a class="is-active" href="' + C + 'calc/start">Калькулятор</a><a href="' + C + 'navigator">Навигатор</a><a href="' + C + 'catalog">Каталог</a><a href="' + C + 'concierge">Консьерж</a></nav><div class="hdr__right"><a class="btn btn--ghost btn--sm hdr__login" href="' + C + '">' + ic("user") + ' Войти</a>' + themeBtn + '<button class="iconbtn hdr__burger" data-act="menu" aria-label="Разделы сайта" aria-expanded="false">' + ic("menu") + '</button></div></div></header>'
      : '<header class="hdr"><div class="hdr__in hdr__in--lk">' + brand + '<div class="hdr__right">' + themeBtn + '<span class="who"><span class="who__av">' + (inst ? "ИВ" : SVC && ORG === "store" ? "ДМ" : "ОП") + '</span><span class="who__t"><b>' + (inst ? "Игорь Волков · демо" : SVC ? orgName : "«Оптовик» · демо") + '</b><small>' + (PRJ ? (SVC ? orgKind : "Специалист") + " · проекты" : inst ? "Специалист · установка дверей" : SVC ? orgKind + " · служба сервиса" : "Компания · категория «Двери»") + '</small></span></span></div></div></header>';
    var nav = [["home", "Главная", L], ["users", "Клиенты", L], ["ticket", "Сертификаты", L], ["scan", "Сканер", L], ["box", "Каталог", ORDER ? null : L + "&open=goods"], ["users", "Партнёры", L], ["wallet", "Кошелёк", L], ["user", "Профиль", L]];
    if (SVC) nav = [["home", "Главная", SVC_L], ["calc", LCAB ? "Заказы" : "Установка", null], ["users", "Клиенты", SVC_L], ["ticket", "Сертификаты", SVC_L], ["scan", "Сканер", SVC_L], ["wallet", "Кошелёк", SVC_L], ["user", "Профиль", SVC_L]];
    if (inst) nav = [["home", "Главная", INST_L + "&open=orders", FROM !== "routes"], ["route", "Проекты", INST_L + "&open=routes&inst=1", FROM === "routes"], ["shake", "Партнёры", INST_L + "&open=partners&inst=1"], ["wallet", "Кошелёк", INST_L + "&open=wallet&inst=1"], ["users", "Клиенты", INST_L + "&open=clients&inst=1"], ["ticket", "Сертификаты", INST_L + "&open=recommendations&inst=1"], ["user", "Профиль", INST_L + "&open=profile&inst=1"]];
    var side = site ? "" : '<aside class="side"><div class="ws"><span class="eyebrow">Ваше пространство</span><strong>' + (inst ? "Игорь Волков" : SVC ? orgName : "«Оптовик» · демо") + '</strong><small>' + (inst ? "Специалист" : SVC ? orgKind : "Компания") + '</small></div><nav aria-label="Разделы кабинета">' + nav.map(function (n) { return n[2] ? '<a class="navbtn' + (n[3] ? " on" : "") + '" href="' + n[2] + '"' + (n[3] ? ' aria-current="page"' : "") + '>' + ic(n[0]) + n[1] + '</a>' : '<span class="navbtn on" aria-current="page">' + ic(n[0]) + n[1] + '</span>'; }).join("") + '</nav><p class="side__n">' + (PRJ ? "Расчёт попадёт в смету проекта: товары в материалы, услуги в работы." : inst || SVC ? "Замер и расчёт сохраняются в заказе." : "Раздел виден партнёрам, у которых выбрана категория «Двери».") + '</p></aside>';
    var crumbs = site ? '<div class="crumbs"><a href="' + C + 'calc/start">Калькулятор</a>' + ic("chev") + '<a href="' + C + 'calc/materials">Отдельный расчёт</a>' + ic("chev") + '<span>Двери и проёмы</span></div>' : SVC && !PRJ ? '<div class="crumbs"><a href="' + L + '">Установка</a>' + ic("chev") + (ORDER ? '<a href="' + backHref() + '">Заказ</a>' + ic("chev") : "") + '<span>Замер и расчёт дверей</span></div>' : PRJ ? '<div class="crumbs"><a href="' + L + '">Проект: этап</a>' + ic("chev") + '<span>Замер и расчёт дверей</span></div>' : inst ? "" : ORDER ? '<div class="crumbs"><a href="' + backHref() + '">Заявки с каталога</a>' + ic("chev") + '<a href="' + backHref() + '">Заявка № ' + esc(ORDER) + '</a>' + ic("chev") + '<span>Расчёт по дверям</span></div>' : '<div class="crumbs"><a href="' + L + '&open=goods">Каталог</a>' + ic("chev") + '<span>Калькулятор дверей</span></div>';
    document.body.className = "ctx-" + CTX + (HUBM ? " is-hub" : "");
    document.body.innerHTML = strip + head + '<div class="shell">' + side + '<main class="page"><div class="page__in">' + crumbs + '<div id="view"></div></div></main></div><div id="bar"></div>';
  }

  /* ---------- рисунок проёма ---------- */
  var FX1 = 114, FX2 = 362, FY1 = 100, FY2 = 512, VP = [238, 306];
  function sceneSvg(o) {
    var entry = o.type === "entry", arch = o.type === "arch", m = goodsOn() ? DC.leaf(o) : null, dEff = dobEff(o), left = o.side === "left";
    var d = parseInt(o.depth, 10) || 0, sc = d ? .94 - Math.min(d, 500) / 500 * .16 : .9;
    var P = function (x, y) { return [VP[0] + (x - VP[0]) * sc, VP[1] + (y - VP[1]) * sc]; };
    var bl = P(FX1, FY2), br = P(FX2, FY2), tl = P(FX1, FY1), tr = P(FX2, FY1);
    var pt = function (a) { return a[0].toFixed(1) + "," + a[1].toFixed(1); };
    var poly = function (a, fill) { return '<polygon points="' + a.map(pt).join(" ") + '" fill="' + fill + '" stroke="#00000022" stroke-width="1" stroke-linejoin="round"/>'; };
    var frame = function (x1, y1, x2, c) { return '<path fill-rule="evenodd" d="M' + x1 + ' ' + y1 + 'H' + x2 + 'V' + FY2 + 'H' + x1 + 'ZM' + FX1 + ' ' + FY1 + 'H' + FX2 + 'V' + FY2 + 'H' + FX1 + 'Z" fill="' + c + '" stroke="#0000002b" stroke-width="1"/>'; };
    var Ftl = [FX1, FY1], Ftr = [FX2, FY1], Fbl = [FX1, FY2], Fbr = [FX2, FY2];
    var cT = dEff ? "#dcc097" : "#d8d4c9", cL = dEff ? "#cdaa78" : "#cfcabf", cR = dEff ? "#bd9259" : "#c4bfb3";
    var leaf = (m && m.color) || (entry ? "#5e4f41" : "#e9e4da");
    var x1 = tl[0], y1 = tl[1], w = br[0] - x1, h = br[1] - y1, x2 = x1 + w;
    var s = '<svg viewBox="0 0 390 612" width="390" height="612" aria-hidden="true"><defs><linearGradient id="lf" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".07"/></linearGradient></defs>' +
      '<rect width="390" height="612" style="fill:var(--sc-wall)"/><rect y="' + FY2 + '" width="390" height="100" style="fill:var(--sc-floor)"/><path d="M0 ' + FY2 + 'H390" stroke="#00000020"/>' +
      (o.nalB ? frame(90, 76, 386, "#cfae7f") : "") + (o.nalF ? frame(97, 83, 379, "#e8d2aa") : "") +
      '<rect x="' + FX1 + '" y="' + FY1 + '" width="' + (FX2 - FX1) + '" height="' + (FY2 - FY1) + '" fill="#b9b4a8"/>' +
      poly([Ftl, Ftr, tr, tl], cT) + poly([Ftl, tl, bl, Fbl], cL) + poly([Ftr, tr, br, Fbr], cR) + poly([Fbl, Fbr, br, bl], o.sill && !arch ? "#7d7972" : "#c9c4b8");
    if (arch) {
      s += '<rect x="' + x1 + '" y="' + y1 + '" width="' + w + '" height="' + h + '" style="fill:var(--sc-bg)"/><rect x="' + x1 + '" y="' + (y1 + h * .8) + '" width="' + w + '" height="' + (h * .2) + '" style="fill:var(--sc-floor)" opacity=".7"/>' +
        '<text x="238" y="' + (y1 + h * .9) + '" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="700" font-size="13" style="fill:var(--muted)">Проём без двери</text>';
    } else {
      s += '<rect x="' + x1 + '" y="' + y1 + '" width="' + w + '" height="' + h + '" fill="' + leaf + '"/>';
      if (entry) {
        [.2, .4, .6, .8].forEach(function (k) { s += '<path d="M' + (x1 + 14) + ' ' + (y1 + h * k) + 'H' + (x2 - 14) + '" stroke="#00000030" stroke-width="2"/>'; });
        s += '<circle cx="' + (x1 + w / 2) + '" cy="' + (y1 + h * .3) + '" r="4" fill="#d8c9a8"/><rect x="' + (left ? x2 - 24 : x1 + 16) + '" y="' + (y1 + h * .42) + '" width="8" height="' + (h * .16) + '" rx="4" fill="#d8c9a8"/>';
      } else {
        var glass = m && m.glass, px = x1 + w * .16, pw = w * .68;
        s += '<rect x="' + px + '" y="' + (y1 + h * .07) + '" width="' + pw + '" height="' + (h * .4) + '" rx="2" fill="' + (glass ? "#cfe3ea" : "#ffffff14") + '" stroke="#00000022"/><rect x="' + px + '" y="' + (y1 + h * .53) + '" width="' + pw + '" height="' + (h * .4) + '" rx="2" fill="#ffffff14" stroke="#00000022"/>';
      }
      s += '<rect x="' + x1 + '" y="' + y1 + '" width="' + w + '" height="' + h + '" fill="url(#lf)" stroke="#00000040" stroke-width="1.2"/>';
      if (!entry) {
        var hx = left ? x2 - 20 : x1 + 20, cy = y1 + h * .5, hg = left ? x1 - 2 : x2 - 4;
        if (o.hinge) [.12, .8].forEach(function (k) { s += '<rect x="' + hg + '" y="' + (y1 + h * k) + '" width="6" height="32" rx="2" fill="#2f302e"/>'; });
        s += o.handle ? '<rect x="' + (left ? hx - 30 : hx) + '" y="' + (cy - 3.5) + '" width="30" height="7" rx="3.5" fill="#2a2b29"/><circle cx="' + hx + '" cy="' + cy + '" r="7.5" fill="#2a2b29"/>' : '<circle cx="' + hx + '" cy="' + cy + '" r="6" fill="none" stroke="#00000038" stroke-dasharray="3 3"/>';
        if (o.lock) s += '<rect x="' + (hx - 5) + '" y="' + (cy + 20) + '" width="10" height="17" rx="3" fill="#4b4c49"/><circle cx="' + hx + '" cy="' + (cy + 26) + '" r="1.8" fill="#d9d5cb"/>';
        if (o.zav) s += '<circle cx="' + hx + '" cy="' + (cy + 54) + '" r="6.5" fill="none" stroke="#2a2b29" stroke-width="3"/>';
      }
    }
    s += '<g style="stroke:var(--primary)" stroke-width="1.5" fill="none"><path d="M' + FX1 + ' 44H' + FX2 + 'M' + FX1 + ' 37v14M' + FX2 + ' 37v14"/><path d="M84 ' + FY1 + 'V' + FY2 + 'M77 ' + FY1 + 'h14M77 ' + FY2 + 'h14"/>' +
      '<path d="M' + pt(Fbr).replace(",", " ") + 'L' + pt(br).replace(",", " ") + '" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/></g></svg>';
    return s;
  }
  function depthNote(o) {
    var d = parseInt(o.depth, 10), r = d - BOX;
    return !d ? "укажите глубину" : (r <= 10 ? "остаток " + Math.max(r, 0) + " мм, не нужен" : "остаток " + r + " мм");
  }
  function chip(k, label, sub, on, pos) {
    return '<label class="chip' + (on ? " on" : "") + '" style="' + pos + '"><input type="checkbox" data-k="' + k + '"' + (on ? " checked" : "") + '><span class="chip__i">' + ic("check") + ic("plus") + '</span><span class="chip__t">' + label + (sub ? '<small' + (k === "dobor" ? " data-dn" : "") + '>' + sub + '</small>' : "") + '</span></label>';
  }
  function sceneHtml(o) {
    var entry = o.type === "entry", arch = o.type === "arch", left = o.side === "left";
    var L = "left:124px;", R = "right:38px;", hs = left ? L : R, os2 = left ? "right:78px;" : "left:164px;";
    var kd = CTX === "lk" && !entry && !arch ? (o.kind || "swing") : "swing", hid = kd === "hidden";
    var c = hid ? "" : chip("nalF", "Наличник", "лицевой", o.nalF, L + "top:112px") + chip("nalB", "Наличник", "обратный", o.nalB, R + "top:112px");
    if (!entry && !arch) c += (kd === "slide" ? "" : chip("hinge", "Петли", kd === "double" ? "4 шт" : "2 шт", o.hinge, (left ? "left:138px;" : "right:52px;") + "top:166px")) + chip("handle", "Ручка", "", o.handle, os2 + "top:280px") + chip("lock", "Замок", "", o.lock, os2 + "top:324px") + chip("zav", "Завёртка", "", o.zav, os2 + "top:368px");
    if (!hid) c += chip("dobor", "Добор", depthNote(o), dobEff(o), hs + "top:" + (entry || arch ? 300 : 416) + "px");
    if (!arch) c += chip("sill", "Порог", "", o.sill, "left:238px;transform:translateX(-50%);top:468px");
    return '<div class="stagebox"><div class="stage"><div class="sv">' + sceneSvg(o) + '</div>' + c +
      '<label class="hin hin--w"><span>Ширина, мм</span><input data-k="w" type="number" inputmode="numeric" value="' + esc(o.w) + '" placeholder="900"></label>' +
      '<label class="hin hin--h"><span>Высота</span><input data-k="h" type="number" inputmode="numeric" value="' + esc(o.h) + '" placeholder="2050"></label>' +
      '<label class="hin hin--d"><span>Глубина стены, мм</span><input data-k="depth" type="number" inputmode="numeric" value="' + esc(o.depth) + '" placeholder="250"></label></div></div>';
  }
  var FITH = 0;
  function fit() {
    var compact = !HUBM && window.innerWidth > 860 && window.innerHeight < 861 && S.step === 2 && !svcOn();
    document.body.classList.toggle("is-compact2", compact);
    document.querySelectorAll(".stagebox").forEach(function (b) {
      var g = b.closest(".s2__grid");
      if (g) {
        var scw = 400;
        if (window.innerWidth > 860 || FITH) {
          if (FITH) { /* одно окно в кабинете: рисунок проёма занимает всю высоту под шапкой мастера */
            var wz = document.querySelector(".wz"), ah = wz ? wz.clientHeight : 0;
            scw = Math.max(240, Math.min(400, Math.floor((ah - 50) * 390 / 612), Math.round(g.clientWidth * (g.clientWidth < 920 ? 0.37 : 0.38)))); /* 46 — строка «Копировать проём / Удалить» под рисунком */
          } else if (compact) {
            g.style.setProperty("--scw", "300px"); /* верх сцены не зависит от её ширины */
            var top = b.getBoundingClientRect().top + window.scrollY;
            scw = Math.round((window.innerHeight - top - 12) * 390 / 612);
            scw = Math.max(300, Math.min(scw, Math.round(g.clientWidth * 0.52)));
          } else scw = Math.max(300, Math.min(400, Math.round((window.innerHeight - 340) * 390 / 612)));
        }
        g.style.setProperty("--scw", scw + "px");
        g.style.setProperty("--sch", Math.round(scw * 612 / 390) + "px");
      }
      var k = b.clientWidth / 390; b.firstChild.style.transform = "scale(" + k + ")"; b.style.height = Math.round(612 * k) + "px";
    });
    cmpPlace();
    if (FITH) document.querySelectorAll(".res__pane details.pl").forEach(function (d) { d.open = true; }); /* в одном окне данные заказчика раскрыты сразу, это отдельная вкладка */
    var bar = document.getElementById("bar");
    if (bar) {
      var more = document.querySelector(".s2__more"), bb = bar.firstChild;
      if (compact && more && bb) { var r = more.getBoundingClientRect(); bb.style.left = r.left + "px"; bb.style.width = r.width + "px"; }
      else if (bb && bb.style) { bb.style.left = ""; bb.style.width = ""; }
    }
  }
  window.addEventListener("resize", fit);
  function doorMini(color, glass, plus) {
    if (plus) return '<svg class="mdoor" viewBox="0 0 60 84" aria-hidden="true"><rect x="13" y="5" width="34" height="74" rx="2" fill="none" style="stroke:var(--muted)" stroke-width="1.5" stroke-dasharray="4 4"/><path d="M30 34v16M22 42h16" style="stroke:var(--primary)" stroke-width="2.4" stroke-linecap="round"/></svg>';
    return '<svg class="mdoor" viewBox="0 0 60 84" aria-hidden="true"><rect x="10" y="2" width="40" height="80" rx="2" fill="#e8d2aa" stroke="#00000022"/><rect x="14" y="6" width="32" height="76" fill="' + color + '" stroke="#00000035"/><rect x="19" y="12" width="22" height="28" fill="' + (glass ? "#cfe3ea" : "#ffffff18") + '" stroke="#00000020"/><rect x="19" y="46" width="22" height="28" fill="#ffffff18" stroke="#00000020"/><rect x="38" y="42" width="6" height="2.4" rx="1.2" fill="#2a2b29"/></svg>';
  }

  /* ---------- экраны ---------- */
  /* Сверху рядом с «Назад» та же кнопка «Далее», что и внизу: одно действие data-act="next", доступность повторяет нижнюю кнопку. */
  function top(bar) {
    var nx = /data-act="next"( disabled)?/.exec(bar || ""), nextTop = nx ? '<button class="backbtn nextbtn" data-act="next" data-testid="wz-next-top"' + (nx[1] ? " disabled" : "") + '><span>Далее</span>' + ic("right") + '</button>' : "";
    /* В подборе комплектующих на этом месте «Пропустить»: то же действие, что у нижней кнопки. */
    if (/data-act="akskip"/.test(bar || "")) nextTop = '<button class="backbtn" data-act="akskip" data-testid="acc-skip-top"><span>Пропустить</span>' + ic("right") + '</button>';
    var sn = stepNo(), seg = STEPS.slice(0, stepN()).map(function (n, i) { return '<i class="' + (i + 1 < sn ? "done" : i + 1 === sn ? "on" : "") + '"></i>'; }).join("");
    var exit = CTX === "site" ? "../client/index.html#/calc/materials" : WHO === "inst" || SVC ? backHref() : "../partner/index.html?role=company&dataset=demo";
    var backBtn = S.step === 1 ? HUBM ? "" : '<a class="backbtn" href="' + exit + '" data-testid="wz-exit">' + ic("left") + '<span>' + exitLabel() + '</span></a>' : '<button class="backbtn" data-act="back" data-testid="wz-back">' + ic("left") + '<span>Назад</span></button>';
    return '<div class="wtop">' + backBtn + '<div class="wprog" role="progressbar" aria-valuemin="1" aria-valuemax="' + stepN() + '" aria-valuenow="' + stepNo() + '" aria-label="Шаг ' + stepNo() + ' из ' + stepN() + '">' + seg + '</div>' + nextTop + (S.step === 1 || HUBM ? "" : '<a class="iconbtn" href="' + exit + '" aria-label="Закрыть калькулятор">' + ic("x") + '</a>') + '</div>';
  }
  function eyebrow(extra) { return '<span class="eyebrow">Шаг ' + stepNo() + ' из ' + stepN() + ' · ' + stepName() + (extra || "") + '</span>'; }
  function barHtml(nextHtml, hint) {
    return '<div class="bar"><div class="bar__in">' + nextHtml + '</div>' + (hint ? '<div class="bar__h">' + hint + '</div>' : "") + '</div>';
  }
  function nextBtn(label, ok) { return '<button class="btn btn--primary btn--lg bar__next" data-act="next"' + (ok ? "" : " disabled") + '><span>' + label + '</span>' + ic("right") + '</button>'; }
  function s1() {
    var n = S.ops.length, doors = "";
    for (var i = 0; i < Math.min(n, 12); i++) doors += '<i></i>';
    var mode = CTX === "lk" ? '<div class="fld mode" data-testid="mode"><span class="fld__l">Что считаем?</span><div class="seg seg--full seg--mode">' + [["both", "Двери и установка"], ["goods", "Только двери"], ["svc", "Только установка"]].map(function (x) { return '<button data-act="mode" data-v="' + x[0] + '" class="' + (S.mode === x[0] ? "is-on" : "") + '" aria-pressed="' + (S.mode === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div>' : "";
    return { html: '<section class="scr scr--narrow">' + eyebrow() + mode + '<h1>Сколько проёмов?</h1>' + (goodsOn() ? DC.preHtml() : "") + '<p class="lead">' + (svcOn() ? "Замер каждого проёма заполним на следующем шаге." : "Размеры и комплектацию каждого проёма укажем на следующем шаге.") + '</p>' +
      '<div class="count"><button class="count__b" data-act="minus" aria-label="Меньше"' + (n < 2 ? " disabled" : "") + '>' + ic("minus") + '</button><div class="count__n"><b>' + n + '</b><span>' + plural(n, "проём", "проёма", "проёмов") + '</span></div><button class="count__b" data-act="plus" aria-label="Больше">' + ic("plus") + '</button></div>' +
      '<div class="doors" aria-hidden="true">' + doors + (n > 12 ? '<span>+' + (n - 12) + '</span>' : "") + '</div>' +
      '<div class="quick" role="group" aria-label="Быстрый выбор">' + [1, 2, 3, 4, 5, 6].map(function (k) { return '<button data-act="setn" data-v="' + k + '" class="' + (n === k ? "on" : "") + '">' + k + '</button>'; }).join("") + '</div></section>',
      bar: barHtml(nextBtn(svcOn() ? "Далее: замер" : "Далее: размеры", true)) };
  }
  function sumLines(i) { var inf = calc().per[i]; return perLines(inf).map(function (l) { return "<li>" + esc(l) + "</li>"; }).join(""); }
  function dotsHtml() {
    return S.ops.map(function (x, i) { return '<button class="dot' + (i === S.cur ? " on" : x.w && x.h ? " full" : "") + '" data-act="goop" data-v="' + i + '" aria-label="Проём ' + (i + 1) + '">' + (i !== S.cur && x.w && x.h ? ic("check") : i + 1) + '</button>'; }).join("");
  }
  function s2() {
    var o = S.ops[S.cur], n = S.ops.length, entry = o.type === "entry", arch = o.type === "arch", last = S.cur === n - 1, slide = CTX === "lk" && o.type === "inter" && o.kind === "slide";
    var fin = last && svcOn() ? '<div class="fin" data-testid="fin">' + SV.gapsHtml() + '<button class="btn btn--ghost btn--sm" data-act="blank" data-testid="blank">' + ic("file") + ' Сохранить только замер</button><small>Бланк без модели и цен. Расчёт можно сделать позже.</small></div>' : "";
    var seg = function (act, v, on, t) { return '<button data-act="' + act + '" data-v="' + v + '" class="' + (on ? "is-on" : "") + '">' + t + '</button>'; };
    return { html: '<section class="scr s2" data-id="' + o.id + '"><div class="s2__grid">' +
      '<div class="s2__head"><div class="s2__top">' + eyebrow(' · проём ' + (S.cur + 1) + ' из ' + n) + (n > 1 ? '<div class="dots" id="dots">' + dotsHtml() + '</div>' : "") + '</div>' +
      '<label class="room">' + ic("pencil") + '<input data-k="room" value="' + esc(o.room) + '" placeholder="Проём ' + (S.cur + 1) + ': название помещения" aria-label="Название помещения"></label>' +
      '<div class="seg seg--full">' + seg("type", "inter", !entry && !arch, "Межкомнатная") + seg("type", "entry", entry, "Входная") + seg("type", "arch", arch, "Без двери") + '</div>' + (CTX === "lk" && !entry && !arch ? SV.kindSeg(o) : "") + '</div>' +
      '<div class="s2__scene">' + sceneHtml(o) + '</div>' +
      '<div class="s2__more">' +
      (arch ? "" : slide ? '<div class="fld"><span class="fld__l">Сдвиг полотна</span><div class="seg seg--full">' + seg("side", "left", o.side === "left", "Влево") + seg("side", "right", o.side === "right", "Вправо") + '</div></div>' : '<div class="fld"><span class="fld__l">Петли</span><div class="seg seg--full">' + seg("side", "left", o.side === "left", "Слева") + seg("side", "right", o.side === "right", "Справа") + '</div>' + (svcOn() ? '<small class="fld__h">Смотрим с той стороны, куда дверь открывается на себя: петли слева, значит левая.</small>' : "") + '</div>') +
      (svcOn() ? SV.instHtml(o) : "") +
      '<div class="sumbox"><span class="eyebrow">Состав проёма</span><ul id="sum2">' + sumLines(S.cur) + '</ul><small>' + (arch ? "Облагораживание без двери: добор, наличники." : entry ? (goodsOn() ? "Входную дверь выберете из каталога на следующем шаге. Здесь добор, наличники и порог." : "Входная дверь считается в общем заказе: добор, наличники и порог.") : goodsOn() ? "Отмечайте нужное прямо на проёме. Дверь выберете из каталога на следующем шаге." : "Отмечайте на проёме то, что нужно установить: из этого соберутся услуги.") + '</small></div>' +
      '<div class="rowbtns"><button class="btn btn--ghost btn--sm" data-act="dup">' + ic("copy") + ' Копировать проём</button><button class="btn btn--text btn--sm" data-act="del"' + (n < 2 ? " disabled" : "") + '>' + ic("trash") + ' Удалить</button></div>' + fin + '</div>' +
      '</div></section>', bar: barHtml(nextBtn(last ? (goodsOn() ? "Далее: двери" : "Далее: расчёт") : "Далее: проём " + (S.cur + 2), true)) };
  }
  /* Шаг «Двери»: модель на объект и проёмы; каталог открывается отдельным экраном (S.pk) и возвращает сюда же. */
  function s3() {
    if (S.pk) { var pv = DC.pickHtml(eyebrow(DC.pkTag())); if (pv) return { html: pv.html, bar: pv.bar ? barHtml(pv.bar, pv.hint) : "" }; }
    var v = DC.stepHtml(eyebrow(S.adding ? " · сравнение" : ""));
    return { html: v.html, bar: barHtml(nextBtn(S.adding ? "Добавить к сравнению" : "Рассчитать", v.ok), v.hint) };
  }
  function totHtml(res) {
    var t = totals(res);
    if (svcOn()) {
      var st = SV.totals(), g = goodsOn(), none = (g ? t.none : 0) + st.none;
      return '<div class="sumc__total" data-testid="grand">' + rub(grand(res)) + '</div><dl class="sumc__rows">' +
        (g ? '<div><dt>Товары' + (t.dsc ? ", скидка " + String(t.dp).replace(".", ",") + " %" : "") + '</dt><dd>' + rub(t.total) + '</dd></div>' : '<div><dt>Проёмов</dt><dd>' + S.ops.length + '</dd></div>') +
        '<div><dt>Услуги' + (st.ap ? ", " + (S.svc.adjKind === "disc" ? "скидка " : "надбавка ") + String(st.ap).replace(".", ",") + " %" : "") + '</dt><dd>' + rub(st.total) + '</dd></div></dl>' +
        (none ? '<div class="sumc__warn">Цена не задана: ' + none + ' поз. Сумма посчитана без них.</div>' : "");
    }
    return '<div class="sumc__total">' + rub(t.total) + '</div>' +
      '<dl class="sumc__rows"><div><dt>Без скидки</dt><dd>' + rub(t.sum) + '</dd></div><div><dt>Скидка' + (t.dp ? " " + String(t.dp).replace(".", ",") + " %" : "") + '</dt><dd>' + (t.dsc ? "− " + rub(t.dsc) : "—") + '</dd></div></dl>' +
      (t.dsc ? '<div class="sumc__gain">' + ic("check") + ' Выгода клиента: ' + rub(t.dsc) + '</div>' : "") +
      (t.none ? '<div class="sumc__warn">Цена не задана: ' + t.none + ' поз. Сумма посчитана без них.</div>' : "");
  }
  function sumCell(r) { var p = priceOf(r); return p == null ? '<span class="pill pill--warn">нет цены</span>' : rub(p * r.q); }
  /* Позиция каталога в строке спецификации: видно, что подставлено. «Заменить» и «Найти в каталоге» открывают поиск по каталогу (экран поверх расчёта). */
  function pickHtml(r) {
    if (!r.code) return "";
    return '<div class="srow__pick' + (r.pos ? "" : " is-none") + '"><span>' + (r.pos ? esc(r.pos) : "Не подобрано") + '</span><button data-act="akopen" data-v="' + esc(r.k) + '" data-testid="acc-open">' + (r.pos ? "Заменить" : "Найти в каталоге") + '</button></div>';
  }
  /* ---------- поиск позиции каталога для строки расчёта ---------- */
  /* AK — открытый поиск: k — строка расчёта, q — запрос, all — искать во всём каталоге, seq — подбор всех неподобранных подряд. */
  var AK = null, akNote = null, akNew = "";
  function akRow(k) { return calc().rows.filter(function (r) { return r.k === k; })[0] || null; }
  /* Не подобрано: позиции нет и цена не вписана. */
  function akMiss(res) { return res.rows.filter(function (r) { return r.code && !r.pos && priceOf(r) == null; }); }
  function akLow(v) { return String(v).toLowerCase().replace(/ё/g, "е"); }
  function akOpen(k, seq) { var r = akRow(k); if (!r) return false; AK = { k: k, q: "", all: !DC.accList(r.code, false).length, seq: seq || null }; return true; }
  function akItems(r) {
    var words = akLow(AK.q).split(/\s+/).filter(Boolean);
    var hit = function (x) { var n = akLow(x.n + " " + x.kind); return words.every(function (w) { return n.indexOf(w) >= 0; }); };
    var own = DC.accList(r.code, false).filter(hit), all = DC.accList(r.code, true).filter(hit);
    var list = (AK.all ? all : own).map(function (x) { return { x: x, fit: DC.accFits(r.look, x.n), on: x.n === r.pos }; });
    return { fit: list.filter(function (i) { return i.fit; }), rest: list.filter(function (i) { return !i.fit; }), own: own.length, all: all.length, total: DC.accList(r.code, false).length };
  }
  function akBodyHtml(r) {
    var d = akItems(r), n = d.fit.length + d.rest.length;
    var item = function (i) { return '<button class="acc' + (i.on ? " is-on" : "") + '" data-act="akset" data-v="' + i.x.id + '" data-testid="acc-item"><span class="acc__pic' + (i.x.img ? "" : " is-none") + '">' + (i.x.img ? '<img src="' + esc(i.x.img) + '" alt="" loading="lazy">' : ic("image")) + '</span><span class="acc__t"><b>' + esc(i.x.n) + '</b>' + (AK.all || i.on ? '<small>' + [AK.all ? esc(i.x.kind) : "", i.on ? "сейчас в расчёте" : ""].filter(Boolean).join(" · ") + '</small>' : "") + '</span><span class="acc__p">' + rub(i.x.p) + '</span>' + (i.on ? ic("check") : "") + '</button>'; };
    var grp = function (title, l) { return l.length ? '<div class="pk__n">' + title + '</div><div class="ak__list">' + l.map(item).join("") + '</div>' : ""; };
    var scope = d.total ? '<div class="ak__scope" role="group" aria-label="Где искать"><button class="tg' + (AK.all ? "" : " is-on") + '" data-act="akscope" data-v="own" aria-pressed="' + !AK.all + '" data-testid="acc-own">' + esc(r.t) + ' · ' + d.own + '</button><button class="tg' + (AK.all ? " is-on" : "") + '" data-act="akscope" data-v="all" aria-pressed="' + AK.all + '" data-testid="acc-all">Весь каталог · ' + d.all + '</button></div>' : "";
    var none = n ? "" : '<p class="note pk__none" data-testid="acc-none">' + (AK.all ? "В каталоге по этому запросу ничего нет. Измените запрос." : "Среди позиций «" + esc(r.t) + "» ничего не нашлось." + (d.all ? ' <button class="ak__lnk" data-act="akscope" data-v="all">Искать во всём каталоге · ' + d.all + '</button>' : "")) + '</p>';
    var list = d.fit.length ? grp("Похожи по цвету · " + d.fit.length, d.fit) + grp("Остальные · " + d.rest.length, d.rest) : grp(n + " " + plural(n, "позиция", "позиции", "позиций"), d.rest);
    var own = AK.seq ? "" : '<button class="acc acc--own" data-act="akmanual" data-testid="acc-manual"><span class="acc__t"><b>Нет в каталоге</b><small>Цену впишете в расчёте</small></span>' + ic("right") + '</button>';
    return scope + none + list + own;
  }
  function akHtml() {
    var r = AK ? akRow(AK.k) : null; if (!r) { AK = null; return null; }
    var seq = AK.seq, tag = seq ? " · подбор " + (seq.i + 1) + " из " + seq.keys.length : " · позиция из каталога";
    return { html: '<section class="scr pk ak" data-testid="acc-picker">' + eyebrow(tag) + '<h1>' + esc(r.t) + '</h1><p class="lead">' + esc((r.s ? r.s + " · " : "") + r.q + " шт") + '</p>' +
      '<div class="pk__bar"><label class="pk__q">' + ic("search") + '<input type="search" data-akq value="' + esc(AK.q) + '" placeholder="Название, цвет или размер" aria-label="Поиск по каталогу" autocomplete="off" data-testid="acc-search"></label></div><div id="akBody">' + akBodyHtml(r) + '</div></section>',
      bar: seq ? barHtml('<button class="btn btn--ghost btn--lg bar__next" data-act="akskip" data-testid="acc-skip"><span>Пропустить</span>' + ic("right") + '</button>') : "" };
  }
  function akSync() { var r = AK ? akRow(AK.k) : null, b = $("#akBody"); if (r && b) b.innerHTML = akBodyHtml(r); }
  /* Подбор подряд: следующая неподобранная позиция; после последней — назад в расчёт с итогом подбора. */
  function akStep(done) {
    var seq = AK.seq, k = AK.k;
    if (seq) {
      if (done) seq.n++;
      if (seq.i + 1 < seq.keys.length) { seq.i++; if (akOpen(seq.keys[seq.i], seq)) { render(false); return; } }
      akNote = seq.n ? { ok: true, text: "Подобрано: " + seq.n + " из " + seq.keys.length } : null; akNew = "#specTop";
    } else if (done) akNew = k;
    AK = null; tab4 = "goods"; render(false);
  }
  function akStart() { var ms = akMiss(calc()).map(function (r) { return r.k; }); if (!ms.length) return false; return akOpen(ms[0], { keys: ms, i: 0, n: 0 }); }
  function akClick(a, v) {
    if (a === "akopen") { if (akOpen(v)) render(false); return true; }
    if (a === "akseq") { if (akStart()) render(false); return true; }
    if (!AK) return false;
    if (a === "akscope") { AK.all = v === "all"; akSync(); return true; }
    if (a === "akset") { var x = DC.accById(+v); if (!x) return true; (S.pick || (S.pick = {}))[AK.k] = x.n; delete S.prices[AK.k]; akStep(true); return true; }
    if (a === "akmanual") { var mk = AK.k; (S.pick || (S.pick = {}))[mk] = ""; delete S.prices[mk]; AK = null; tab4 = "goods"; render(false); akFocus(mk); return true; }
    if (a === "akskip") { akStep(false); return true; }
    return false;
  }
  function akRowEl(k, sel) { var out = null; document.querySelectorAll(sel).forEach(function (el) { if (el.getAttribute(sel === ".srow" ? "data-rk" : "data-pr") === k) out = el; }); return out; }
  function akFocus(k) { var i = akRowEl(k, "[data-pr]"); if (i) { i.scrollIntoView({ block: "center" }); i.focus({ preventScroll: true }); } }
  /* Строка «Не подобрано» над спецификацией: сколько позиций осталось и одна кнопка, которая ведёт по ним подряд. */
  function missHtml(res) {
    var ms = akMiss(res), names = []; ms.forEach(function (r) { var t = r.t.toLowerCase(); if (names.indexOf(t) < 0) names.push(t); });
    var note = akNote ? '<div class="flash' + (akNote.ok ? "" : " flash--warn") + '" data-testid="acc-flash">' + ic("check") + '<span>' + esc(akNote.text) + '</span></div>' : ""; akNote = null;
    return note + (ms.length ? '<div class="miss" data-testid="acc-miss">' + ic("info") + '<span class="miss__t"><b>Не подобрано: ' + ms.length + ' ' + plural(ms.length, "позиция", "позиции", "позиций") + '</b><small>' + esc(names.join(", ")) + '</small></span><button class="btn btn--primary btn--sm" data-act="akseq" data-testid="acc-seq">Подобрать</button></div>' : "");
  }
  function specHtml(res) {
    return res.rows.map(function (r) {
      return '<div class="srow" data-rk="' + esc(r.k) + '"><div class="srow__n"><b>' + esc(r.t) + '</b><small>' + (r.s ? esc(r.s) + ' · ' : "") + r.q + ' шт</small></div><span class="unit"><input data-pr="' + esc(r.k) + '" type="number" inputmode="numeric" aria-label="Цена за штуку: ' + esc(r.name) + '" value="' + esc(priceVal(r)) + '" placeholder="цена"><i>₽</i></span><div class="srow__s" data-sum>' + sumCell(r) + '</div>' + pickHtml(r) + '</div>';
    }).join("");
  }
  function perHtml(res) {
    return res.per.map(function (inf) {
      var o = inf.o, bl = bladeOf(o), ask = o.type === "inter" && o.kind !== "double", dr = DC.doorOf(o);
      var std = dr && dr.d ? dr.d.sizes.map(Number) : [600, 700, 800, 900], opts = std.concat(std.indexOf(+o.blade) < 0 && o.blade ? [+o.blade] : []);
      return '<div class="pr" data-id="' + o.id + '"><div class="pr__h"><span class="pr__n">' + (inf.i + 1) + '</span><b>' + esc(o.room || "Проём " + (inf.i + 1)) + '</b><small>' + (o.w || "?") + " × " + (o.h || "?") + (o.depth ? " · стена " + o.depth : "") + '</small></div><ul>' + perLines(inf).filter(function (l) { return !(svcOn() && /^Полотна /.test(l)); }).concat(svcOn() ? SV.instLines(o) : []).map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + '</ul>' + (svcOn() && o.note ? '<p class="pr__note">' + esc(o.note) + '</p>' : "") +
        (ask && goodsOn() ? '<label class="f f--inline">Ширина полотна' + (bl.src === "std" ? " · по проёму" : bl.src === "out" ? " · проём вне диапазона" : "") + '<select data-k="blade">' + (bl.w ? "" : '<option value="" selected>выберите</option>') + opts.map(function (x) { return '<option value="' + x + '"' + (bl.w === x ? " selected" : "") + ">" + x + " мм</option>"; }).join("") + '</select></label>' : "") + '</div>';
    }).join("");
  }
  function cmpHtml() {
    if (S.vars.length < 2) return "";
    var d = cmpData(), full = d.filter(function (x) { return !x.t.none; }), best = full.length > 1 ? Math.min.apply(null, full.map(function (x) { return x.t.total; })) : null;
    var pic = function (m) { return m.img ? '<img src="' + esc(m.img) + '" alt="">' : doorMini("#d9d4ca"); };
    var cards = d.map(function (x) {
      var on = x.i === S.vi, m = x.m;
      var tag = x.t.none ? '<span class="pill pill--warn">Не все цены заданы</span>' : best == null ? "" : x.t.total === best ? '<span class="pill pill--ok">Самая выгодная</span>' : '<span class="pill pill--more">+ ' + rub(x.t.total - best) + '</span>';
      return '<div class="vcard' + (on ? " is-on" : "") + '"><button class="vcard__m" data-act="var" data-v="' + x.i + '" aria-pressed="' + on + '"><span class="vcard__pic">' + pic(m) + '</span><span class="vcard__t">' + (on ? '<span class="vcard__on">' + (FITH ? "В расчёте" : "Расчёт ниже") + '</span>' : "") + '<b>' + esc(m.name) + '</b><small>' + esc(m.maker) + '</small><span class="vcard__sum">' + rub(x.t.total) + '</span>' + tag + '</span></button><button class="vcard__x" data-act="delvar" data-v="' + x.i + '" aria-label="Убрать из сравнения: ' + esc(m.name) + '">' + ic("x") + '</button></div>';
    }).join("");
    if (S.vars.length < MAXV) cards += '<button class="vcard vcard--add" data-act="addvar">' + ic("plus") + '<span>Добавить вариант</span></button>';
    var cols = "minmax(104px,1.1fr) repeat(" + d.length + ",minmax(104px,1fr))";
    var cell = function (g) { return !g.n ? '<div class="cc cc--no">—</div>' : '<div class="cc">' + (g.none === g.n ? '<span class="pill pill--warn">нет цены</span>' : '<b>' + rub(g.sum) + (g.none ? " *" : "") + '</b>') + '<small>' + g.q + ' шт' + (g.det.length ? " · " + g.det.join(", ") : "") + '</small></div>'; };
    var rows = CG.map(function (c, k) { return d.some(function (x) { return x.g[k].n; }) ? '<div class="cn">' + c[0] + '</div>' + d.map(function (x) { return cell(x.g[k]); }).join("") : ""; }).join("");
    var line = function (name, f, cls) { return '<div class="cn ' + cls + '">' + name + '</div>' + d.map(function (x) { return '<div class="cc ' + cls + '"><b>' + f(x.t) + '</b></div>'; }).join(""); };
    var dp = d[0].t.dp;
    var tbl = '<details class="card pl ctbl"' + (S.cmpOpen ? " open" : "") + '><summary><span><b>Сравнение по позициям</b><small>Одинаковые проёмы, свои двери и цены</small></span>' + ic("chev") + '</summary><div class="ctbl__sc"><div class="ctbl__g" style="grid-template-columns:' + cols + ';min-width:' + (108 * (d.length + 1)) + 'px"><div class="ch"></div>' + d.map(function (x) { return '<div class="ch' + (x.i === S.vi ? " on" : "") + '">' + esc(x.m.name) + '</div>'; }).join("") + rows +
      (dp ? line("Без скидки", function (t) { return rub(t.sum); }, "cf") + line("Скидка " + String(dp).replace(".", ",") + " %", function (t) { return t.dsc ? "− " + rub(t.dsc) : "—"; }, "cf2") : "") + line("Итого", function (t) { return rub(t.total); }, dp ? "ct" : "cf ct") + '</div></div>' +
      (d.length > 2 ? '<p class="note ctbl__swipe">Листайте таблицу вправо, чтобы увидеть все варианты.</p>' : "") +
      (d.some(function (x) { return x.t.none; }) ? '<p class="note">* Цена задана не для всех позиций, сумма посчитана без них.</p>' : "") + '</details>';
    return '<div class="cmp__h"><h2>Сравнение вариантов</h2><small>' + d.length + ' ' + plural(d.length, "вариант", "варианта", "вариантов") + ' · скидка общая</small></div><div class="vrow">' + cards + '</div>' + tbl;
  }
  /* Сравнение вариантов: в одном окне это первая вкладка расчёта, в остальных случаях блок стоит над расчётом. Блок один, меняется только место. */
  function cmpPlace() {
    var c = $("#cmp"), r = document.querySelector(".res"), p = document.querySelector('.res__pane[data-pane="cmp"]');
    if (!c || !r) return;
    if (FITH && p) { if (c.parentNode !== p) p.appendChild(c); }
    else if (c.parentNode !== r.parentNode) r.parentNode.insertBefore(c, r);
  }
  function cmpRefresh() { var c = $("#cmp"); if (c) c.innerHTML = cmpHtml(); }
  function s4() {
    var res = calc(), m = DC.summary(), n = S.ops.length, many = S.vars.length > 1, g = goodsOn(), sv = svcOn();
    var lead = (g && m.n ? esc(m.name) + (m.maker ? " · " + esc(m.maker) : "") + ' · ' : "") + n + ' ' + plural(n, "проём", "проёма", "проёмов") + (sv && !g ? " · только установка" : "");
    var side = '<aside class="res__side"><div class="sumc"><span class="eyebrow">Итого</span><div id="tot">' + totHtml(res) + '</div>' + (g ? '<label class="sumc__disc"><span>' + (sv ? "Скидка на товары, %" : "Скидка, %") + '</span><span class="unit"><input data-disc type="number" inputmode="decimal" min="0" max="100" value="' + esc(S.disc) + '" placeholder="0"><i>%</i></span></label>' : "") + '</div>' +
      '<div class="res__edit"><button class="btn btn--ghost btn--sm' + (g ? "" : " res__add") + '" data-act="goto" data-v="2">' + ic("pencil") + (sv ? ' Изменить замер' : ' Изменить проёмы') + '</button>' + (g ? '<button class="btn btn--ghost btn--sm" data-act="goto" data-v="3">' + ic("door") +  ' Изменить двери</button>' + (many ? "" : '<button class="btn btn--ghost btn--sm res__add" data-act="addvar">' + ic("plus") +  ' Добавить вариант для сравнения</button>') : "") + '</div>' +
      (HUBM && sv ? '<button class="btn btn--ghost res__docs" data-act="docs" data-testid="docs-side">' + ic("file") + '<span>Документы</span></button>' : "") + '</aside>';
    var spec = g ? '<div class="card"><div class="card__h"><h2>' + (sv ? "Товары" : "Спецификация") + '</h2><small>Количество по заказу, округлено вверх</small></div><div id="specTop">' + missHtml(res) + '</div><div class="shead"><span>Позиция</span><span>Цена за шт.</span><span>Сумма</span></div><div id="spec">' + specHtml(res) + '</div>' +
      '<label class="chk"><input type="checkbox" data-share' + (S.share ? " checked" : "") + '><span>Делить добор между проёмами</span></label></div>' : "";
    var svc = sv ? '<div id="gapsBox">' + SV.gapsHtml() + '</div>' + SV.cardHtml(WHO === "inst" ? INST_L + "&open=routes&rt_view=rates" : SVC ? SVC_L + "&open=install&in_view=rates" : "../partner/index.html?role=company&dataset=demo") + SV.execHtml() : "";
    var docs = '<button class="btn btn--ghost btn--lg bar__docs" data-act="docs" data-testid="docs">' + ic("file") + '<span>Документы</span></button>';
    var ok = grand(res) > 0;
    var bar = !sv ? (ORDER ? '<button class="btn btn--primary btn--lg" data-send' + (ok ? "" : " disabled title=\"Укажите цены\"") + '>' + ic("file") + '<span>Отправить клиенту</span></button><a class="btn btn--ghost btn--lg bar__next" target="_blank" rel="noopener" href="#" data-offer><span>PDF</span></a>' : '<a class="btn btn--primary btn--lg bar__next" target="_blank" rel="noopener" href="#" data-offer>' + ic("file") + '<span>Предложение PDF</span></a>')
      : docs + (WHO === "inst" || SVC ? '<button class="btn btn--primary btn--lg bar__next" data-save data-testid="save"' + (ok ? "" : " disabled title=\"Укажите цены\"") + '><span>' + (PRJ ? "Сохранить в проект" : QUOTE ? "Готово, к просчётам" : "Сохранить в заказ") + '</span>' + ic("right") + '</button>'
        : ORDER ? '<button class="btn btn--primary btn--lg bar__next" data-send' + (ok ? "" : " disabled title=\"Укажите цены\"") + '><span>Отправить клиенту</span>' + ic("right") + '</button>'
        : '<a class="btn btn--primary btn--lg bar__next" target="_blank" rel="noopener" href="#" data-offer><span>КП клиенту</span>' + ic("right") + '</a>');
    /* Части расчёта. В кабинете на широком экране (одно окно) видна одна часть, переключают вкладками; в остальных случаях все части идут подряд. */
    var who = '<details class="card pl"><summary><span><b>' + (CTX === "lk" ? "Данные заказчика" : "Ваши данные") + '</b><small>Попадут в ' + (sv ? "документы" : "предложение") + ', необязательно</small></span>' + ic("chev") + '</summary><div class="g2" style="margin-top:14px"><label class="f">' + (CTX === "lk" ? "Заказчик" : "Имя") + '<input data-o="client" value="' + esc(S.obj.client) + '"></label><label class="f">Телефон<input data-o="phone" inputmode="tel" value="' + esc(S.obj.phone) + '"></label><label class="f f--wide">Адрес объекта<input data-o="address" value="' + esc(S.obj.address) + '"></label></div></details>';
    var panes = [];
    if (g && many) panes.push(["cmp", "Сравнение", ""]);
    if (g) panes.push(["goods", sv ? "Товары" : "Спецификация", spec]);
    if (sv) panes.push(["svc", "Услуги", svc]);
    panes.push(["per", "По проёмам", '<div class="card"><div class="card__h"><h2>По проёмам</h2></div><div id="per">' + perHtml(res) + '</div></div>']);
    panes.push(["who", CTX === "lk" ? "Заказчик" : "Ваши данные", who]);
    if (!panes.some(function (x) { return x[0] === tab4; })) tab4 = panes[0][0];
    var tabs = '<div class="res__tabs" role="group" aria-label="Части расчёта" data-testid="res-tabs">' + panes.map(function (x) { return '<button data-act="tab4" data-v="' + x[0] + '" class="' + (x[0] === tab4 ? "is-on" : "") + '" aria-pressed="' + (x[0] === tab4) + '">' + x[1] + '</button>'; }).join("") + '</div>';
    return { html: '<section class="scr">' + eyebrow() + '<h1>Расчёт готов</h1><p class="lead">' + lead + '</p>' + (g ? '<div class="cmp" id="cmp">' + cmpHtml() + '</div>' : "") + '<div class="res">' + side +
      '<div class="res__main">' + tabs + panes.map(function (x) { return '<div class="res__pane' + (x[0] === tab4 ? " is-on" : "") + '" data-pane="' + x[0] + '">' + x[2] + '</div>'; }).join("") + '</div>' +
      '</div></section>', bar: barHtml(bar) };
  }
  var tab4 = "";
  function tab4Set(v) {
    tab4 = v;
    document.querySelectorAll(".res__tabs button").forEach(function (b) { var on = b.getAttribute("data-v") === v; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
    document.querySelectorAll(".res__pane").forEach(function (x) { var on = x.getAttribute("data-pane") === v; x.classList.toggle("is-on", on); if (on) { x.scrollTop = 0; x.querySelectorAll("details.pl").forEach(function (d) { d.open = true; }); } });
  }
  var lastKey = "";
  function render(keep) {
    if (S.step !== 3) S.pk = null;
    if (S.step !== 4 || !goodsOn()) AK = null;
    if (S.step === 4) { S.adding = false; save(); }
    /* Поиск позиции каталога открывается поверх расчёта: тот же шаг, отдельный экран. */
    var av = S.step === 4 && AK ? akHtml() : null;
    var v = S.step === 1 ? s1() : S.step === 2 ? s2() : S.step === 3 ? s3() : av || s4(), key = S.step + ":" + (S.step === 2 ? S.cur : S.step === 3 ? DC.key() : av ? "ak:" + AK.k : 0), y = keep && key === lastKey ? window.scrollY : 0;
    $("#view").innerHTML = top(v.bar) + '<div class="wz wz--' + S.step + (S.step === 3 && S.pk ? " wz--pk" : "") + (av ? " wz--pk wz--ak" : "") + (key !== lastKey ? " enter" : "") + '">' + v.html + '</div>'; $("#bar").innerHTML = v.bar; lastKey = key;
    document.body.setAttribute("data-step", S.step + ((S.step === 3 && S.pk) || av ? "pk" : ""));
    if (S.step === 3) DC.after();
    fit(); window.scrollTo(0, y);
    if (HUBM) hubPost(key !== hubKey); hubKey = key;
    /* Номер страницы прототипа зависит от экрана мастера — подпись обновляется после каждой перерисовки. */
    if (!HUBM) { try { window.dispatchEvent(new Event("proto-embed-change")); } catch (e) {} }
    /* Позиция выбрана: строка расчёта встаёт в середину экрана и подсвечивается (в кабинете — после того, как раздел подстроит высоту окна). */
    if (akNew && !av) { var ak0 = akNew; akNew = ""; setTimeout(function () { var top4 = ak0 === "#specTop", nr = top4 ? $("#specTop") : akRowEl(ak0, ".srow"); if (nr) { if (!top4) nr.classList.add("is-new"); nr.scrollIntoView({ block: "center" }); } }, HUBM ? 180 : 0); }
  }
  /* ---------- связь с разделом «Калькулятор» кабинета ---------- */
  var hubKey = null, hubReady = false, hubCat = false;
  /* «Одно окно»: кабинет сообщает высоту, в которую мастер должен уложиться целиком (0 — обычная лента вниз). */
  function fitSet(h) {
    FITH = h > 0 ? Math.round(h) : 0;
    document.body.classList.toggle("is-fit", !!FITH);
    document.documentElement.style.setProperty("--fit", FITH + "px");
    fit(); hubSize();
  }
  function hubSummary() {
    if (S.step !== 4) return null;
    var res = calc(), t = totals(res), st = svcOn() ? SV.totals() : null, lines = [], works = [], n = S.ops.length, m = DC.summary();
    if (goodsOn()) res.rows.forEach(function (r) { var p = priceOf(r); if (p != null) lines.push({ k: "g_" + r.k, n: r.name, qty: r.q, unit: "шт", price: p * (1 - t.dp / 100), sum: p * r.q * (1 - t.dp / 100) }); });
    if (st) { var k = st.sum ? st.total / st.sum : 1; SV.rows().forEach(function (r) { var sm = SV.rowSum(r); if (sm != null) works.push({ k: "s_" + r.k, n: r.name || "Своя строка", qty: r.auto ? 1 : r.q, unit: r.auto ? "" : r.unit, price: (r.auto ? sm : sm / (r.q || 1)) * k, sum: sm * k }); }); }
    var mat = lines.reduce(function (a, l) { return a + l.sum; }, 0), work = works.reduce(function (a, l) { return a + l.sum; }, 0);
    if (!(mat + work)) return null;
    return { calcId: "doors", title: "Двери и проёмы", meta: n + " " + plural(n, "проём", "проёма", "проёмов") + (goodsOn() && m.n ? " · " + m.name : ""), total: mat + work, mat: mat, work: work, lines: lines, works: works, client: S.obj.client || "", n: n };
  }
  function hubPost(nav) {
    if (!hubReady) return;
    var st = null; try { st = JSON.parse(JSON.stringify(S)); } catch (e) {}
    try { window.parent.postMessage({ rcHub: 1, type: "render", nav: !!nav, calcId: "doors", summary: hubSummary(), state: st }, "*"); } catch (e) {}
    hubSize();
  }
  function hubSize() { try { window.parent.postMessage({ rcHub: 1, type: "size", h: Math.ceil(document.body.getBoundingClientRect().height) }, "*"); } catch (e) {} }
  if (HUBM) {
    window.addEventListener("message", function (e) {
      var d = e.data; if (!d || d.rcHubCmd == null) return;
      if (d.rcHubCmd === "offer") { try { window.parent.postMessage({ rcHub: 1, type: "offer", href: offerHref(d.doc === "req" ? "req" : d.doc === "sheet" ? "sheet" : "kp") }, "*"); } catch (e) {} return; }
      if (d.rcHubCmd === "theme") { document.documentElement.setAttribute("data-theme", d.theme); return; }
      if (d.rcHubCmd === "fit") { fitSet(d.h); return; }
      if (d.rcHubCmd !== "open") return;
      if (d.state && d.state.ops && d.state.ops.length) { try { Object.assign(S, JSON.parse(JSON.stringify(d.state))); S.ops.forEach(function (o) { if (o.id > uid) uid = o.id; if (o.door === undefined) o.door = null; }); if (!S.main) S.main = { inter: null, entry: null }; } catch (err) {} }
      /* Дверь из каталога кабинета: расчёт открывается на шаге «Двери», если проёмы уже измерены. */
      if (d.door && DC.byId(d.door)) { S.pre = d.door; S.pk = null; S.flash = null; if (S.mode === "svc") S.mode = "both"; S.step = S.ops.some(function (o) { return o.w && o.h; }) ? 3 : 1; }
      /* Есть ли в кабинете раздел «Каталог»; дверь, выбранная в нём для проёма, возвращается сюда же, на шаг «Двери». */
      hubCat = !!d.catalog;
      if (d.pick && S.mode !== "svc") { S.step = 3; S.pk = null; S.flash = null; var wasSet = DC.allSet(); DC.applyPick(d.pick); afterPick(d.pick.op, wasSet); }
      /* Страница прототипа «выбор двери в каталоге»: сразу открываем каталог для выбора модели на объект. */
      if (d.ask && hubCat && S.step === 3 && S.ops.length) { pickExt(DC.askTarget()); }
      hubReady = true; document.documentElement.setAttribute("data-hub-ready", "1"); render(false);
    });
    document.addEventListener("input", function () { setTimeout(function () { hubPost(false); }, 0); });
    document.addEventListener("change", function () { setTimeout(function () { hubPost(false); }, 0); });
    document.addEventListener("click", function () { setTimeout(hubSize, 60); });
    window.addEventListener("load", function () {
      if (window.ResizeObserver) new ResizeObserver(hubSize).observe(document.body);
      try { window.parent.postMessage({ rcHub: 1, type: "ready", app: "doors" }, "*"); } catch (e) {}
    });
  }
  function go(step) { S.step = step; render(false); }
  function refresh() {
    var res = calc(), ae = document.activeElement; $("#tot").innerHTML = totHtml(res); cmpRefresh();
    if (!$("#spec")) return;
    if (!(ae && ae.hasAttribute && ae.hasAttribute("data-pr"))) $("#spec").innerHTML = specHtml(res);
    if ($("#specTop")) $("#specTop").innerHTML = missHtml(res);
    if (!(ae && ae.tagName === "SELECT" && ae.hasAttribute("data-k"))) $("#per").innerHTML = perHtml(res); else { var cur = ae.closest(".pr"); res.per.forEach(function (inf) { if (cur && inf.o.id == cur.getAttribute("data-id")) cur.querySelector("ul").innerHTML = inf.lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join(""); }); }
  }
  /* Услуги: пересчёт без перерисовки полей, в которых печатают. */
  function svcSync(full) {
    var res = calc(), t = $("#tot"); if (t) t.innerHTML = totHtml(res);
    var l = $("#svcList"); if (!l) return;
    if (full) { l.innerHTML = SV.listHtml(); $("#svcAdd").innerHTML = SV.addHtml(); }
    else SV.rows().forEach(function (r) { var el = $('[data-sk="' + r.k + '"] [data-ssum]'); if (el) el.innerHTML = SV.sumCell(r); });
    $("#svcFoot").innerHTML = SV.footHtml();
    var es = $("#execSum"); if (es) es.innerHTML = SV.execSum();
    syncSend();
  }
  function sceneSync(sc, o) {
    var sv = $(".sv", sc); if (sv) sv.innerHTML = sceneSvg(o);
    var s = $("#sum2"); if (s) s.innerHTML = sumLines(S.cur);
    var dn = $("[data-dn]", sc); if (dn) dn.textContent = depthNote(o);
    var d = $("#dots"); if (d) d.innerHTML = dotsHtml();
  }

  document.addEventListener("mouseover", function (e) { var a = e.target.closest("[data-offer]"); if (a) a.href = offerHref(); });
  document.addEventListener("focusin", function (e) { var a = e.target.closest && e.target.closest("[data-offer]"); if (a) a.href = offerHref(); });
  document.addEventListener("click", function (e) {
    var snd = e.target.closest("[data-send]");
    if (snd) {
      var res = calc(), tt = totals(res), m = DC.summary(), d = new Date();
      var when = "сегодня, " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
      var sent = { model: m.n ? m.name : "Двери не выбраны", total: grand(res), disc: tt.dp, rows: res.rows.length, when: when };
      location.href = backHref(sent);
      return;
    }
    if (e.target.closest("[data-save]")) { location.href = QUOTE ? quoteBack() : backHref(orderData(false)); return; }
    var dc = e.target.closest("[data-doc]"); if (dc) { var dk = dc.getAttribute("data-doc"); document.getElementById("docsOv").remove(); openOffer(offerHref(dk), DOCS[dk][0]); return; }
    if (e.target.closest("[data-docs-close]") || e.target.id === "docsOv") { document.getElementById("docsOv").remove(); return; }
    var of = e.target.closest("[data-offer]"); if (of) { e.preventDefault(); of.href = offerHref(); openOffer(of.href); return; }
    var b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
    var a = b.getAttribute("data-act"), v2 = b.getAttribute("data-v"), o = S.ops[S.cur];
    if (DC.click(a, v2)) return;
    if (akClick(a, v2)) return;
    if (a === "theme") { var t = theme() === "dark" ? "light" : "dark"; document.documentElement.setAttribute("data-theme", t); mem.set("rc_theme", t); $("#thm").innerHTML = ic(t === "dark" ? "sun" : "moon"); return; }
    if (a === "menu") { var nv = $("#nav"), op = nv.classList.toggle("open"); b.setAttribute("aria-expanded", op ? "true" : "false"); return; }
    if (a === "plus") { if (S.ops.length < 20) S.ops.push(newOp()); }
    else if (a === "minus") { if (S.ops.length > 1) S.ops.pop(); }
    else if (a === "setn") { var n = +v2; while (S.ops.length < n) S.ops.push(newOp()); while (S.ops.length > n) S.ops.pop(); }
    else if (a === "mode") { S.mode = v2; }
    else if (a === "docs") { openDocs(); return; }
    else if (a === "tab4") { tab4Set(v2); return; }
    else if (a === "blank") { if (HUBM) openOffer(offerHref("sheet"), DOCS.sheet[0]); else if (WHO === "inst" || SVC) location.href = backHref(orderData(true)); else openOffer(offerHref("sheet"), DOCS.sheet[0]); return; }
    else if (a === "goop2") { S.cur = +v2; go(2); return; }
    else if (a === "next") {
      if (S.step === 2 && S.cur < S.ops.length - 1) { var nx = S.ops[S.cur + 1]; if (CTX === "lk" && !nx.inh && !nx.w && !nx.h) { nx.type = o.type; nx.kind = o.kind; nx.floor = o.floor; nx.nalF = o.nalF; nx.nalB = o.nalB; if (o.kind === "hidden" && o.type === "inter") nx.dobor = false; nx.inh = true; } S.cur++; render(false); return; }
      if (S.step === 1) S.cur = 0; if (S.step === 2) { toDoors(); return; } go(S.step + 1); return;
    }
    else if (a === "addvar") { if (S.vars.length >= MAXV) return; save(); S.prevVi = S.vi; S.vi = S.vars.length; S.adding = true; tab4 = "cmp"; S.prices = {}; S.pick = {}; S.pk = null; S.flash = null; S.main = { inter: null, entry: null }; S.ops.forEach(function (x) { x.blade = ""; x.door = null; }); var pt = DC.on ? DC.pending() : null; if (pt) { openPick(pt); render(false); } else go(3); return; }
    else if (a === "var") { if (+v2 === S.vi) return; save(); S.vi = +v2; load(S.vars[S.vi]); render(true); return; }
    else if (a === "delvar") { if (S.vars.length < 2) return; save(); S.vars.splice(+v2, 1); if (S.vi > +v2) S.vi--; else if (S.vi === +v2) S.vi = Math.min(+v2, S.vars.length - 1); load(S.vars[S.vi]); render(true); return; }
    else if (a === "back") { if (S.step === 1) return; if (S.step === 4 && AK) { AK = null; render(false); return; } if (S.step === 3 && DC.back()) return; if (S.step === 3 && S.adding) { S.adding = false; S.vi = S.prevVi; load(S.vars[S.vi]); go(4); return; } if (S.step === 2 && S.cur > 0) { S.cur--; render(false); return; } if (S.step === 3 || (S.step === 4 && !goodsOn())) S.cur = S.ops.length - 1; go(S.step === 4 && !goodsOn() ? 2 : S.step - 1); return; }
    else if (a === "goto") { if (+v2 === 2) S.cur = 0; go(+v2); return; }
    else if (a === "goop") { S.cur = +v2; render(false); return; }
    else if (a === "type") { if ((o.type === "entry") !== (v2 === "entry")) o.door = null; o.type = v2; o.nalF = true; o.nalB = o.type !== "entry"; if (o.type === "arch") o.sill = false; if (o.type === "inter" && o.kind === "hidden") { o.nalF = false; o.nalB = false; o.dobor = false; } else if (o.dobor === false) o.dobor = null; }
    else if (a === "side") o.side = v2;
    else if (a === "del") { S.ops.splice(S.cur, 1); S.cur = Math.min(S.cur, S.ops.length - 1); }
    else if (/^(kind|rev|push|main|floor|job|photo|extraAdd|extraDel|ownAdd|ownDel|adjKind|execOpen|execWho|execKind)$/.test(a)) {
      var how = SV.click(a, v2, o);
      if (how === "svc") { svcSync(true); if (a === "ownAdd") { var ni = document.querySelectorAll("#svcList .srow__name"); if (ni.length) ni[ni.length - 1].focus(); } return; }
      if (how === "exec") { $("#execBody").innerHTML = SV.execBody(); return; }
    }
    else if (a === "dup") { S.ops.splice(S.cur + 1, 0, Object.assign({}, o, { id: ++uid, jobs: Object.assign({}, o.jobs), inh: true, door: o.door ? Object.assign({}, o.door) : null })); S.cur++; render(false); return; }
    render(true);
  });
  /* Что уходит в заказ монтажника: число проёмов и суммы. Состав расчёта остаётся в калькуляторе. */
  function orderData(blank) {
    var res = calc(), n = S.ops.length, st = svcOn() ? SV.totals() : null, x = st ? SV.exec(st) : null;
    var doors = S.ops.filter(function (o) { return o.type !== "arch"; }).length, port = n - doors;
    var work = blank ? "Замер, " + n + " " + plural(n, "проём", "проёма", "проёмов") : (doors ? "Установка " + doors + " " + plural(doors, "двери", "дверей", "дверей") : "") + (doors && port ? " и " : "") + (port ? (doors ? "" : "Облагораживание ") + port + " " + plural(port, doors ? "портала" : "проёма", doors ? "порталов" : "проёмов", doors ? "порталов" : "проёмов") : "");
    return { n: n, total: blank ? 0 : grand(res), goods: blank || !goodsOn() ? 0 : totals(res).total, svc: blank || !st ? 0 : st.total, blank: blank ? 1 : 0, work: work, client: S.obj.client, exec: x && !x.me ? { who: S.svc.exec.person, pay: x.pay, v: parseFloat(String(S.svc.exec.pay).replace(",", ".")) || 0, u: S.svc.exec.kind === "pct" ? "pct" : "door" } : null };
  }
  function syncSend() { var b = $("[data-send],[data-save]"); if (b) { var ok = grand(calc()) > 0; b.disabled = !ok; if (ok) b.removeAttribute("title"); else b.title = "Укажите цены"; } }
  document.addEventListener("input", function (e) {
    var t = e.target;
    setTimeout(syncSend, 0);
    var sk = SV.input(t); if (sk) { svcSync(false); return; }
    if (t.hasAttribute("data-disc")) { S.disc = t.value; $("#tot").innerHTML = totHtml(calc()); cmpRefresh(); return; }
    /* Поиск позиции каталога: список обновляется без перерисовки поля, в котором печатают. */
    if (t.hasAttribute("data-akq")) { if (AK) { AK.q = t.value; akSync(); } return; }
    if (t.hasAttribute("data-pr")) {
      var k = t.getAttribute("data-pr"); S.prices[k] = t.value;
      document.querySelectorAll('[data-pr="' + k + '"]').forEach(function (i2) { if (i2 !== t) i2.value = t.value; });
      if (S.step === 4) { var res = calc(); $("#tot").innerHTML = totHtml(res); if ($("#specTop")) $("#specTop").innerHTML = missHtml(res); res.rows.forEach(function (r) { var tr = $('[data-rk="' + r.k + '"]'); if (tr) tr.querySelector("[data-sum]").innerHTML = sumCell(r); }); cmpRefresh(); }
      return;
    }
    if (t.hasAttribute("data-o")) { S.obj[t.getAttribute("data-o")] = t.value; return; }
    if (t.hasAttribute("data-share")) { S.share = t.checked; refresh(); return; }
    if (DC.input(t)) return;
    var k2 = t.getAttribute("data-k"); if (!k2) return;
    var sc = t.closest("[data-id]"), o = opById(sc.getAttribute("data-id"));
    o[k2] = t.type === "checkbox" ? t.checked : t.value;
    if (k2 === "room" || k2 === "note" || k2 === "quarter") return;
    if (k2 === "h") { var hw = $("#hwarn"); if (hw) hw.innerHTML = SV.hWarn(o); }
    if (k2 === "blade") { refresh(); return; }
    if (k2 === "depth") { o.dobor = null; var cb = $("[data-k=dobor]", sc); if (cb) { cb.checked = dobEff(o); cb.closest(".chip").classList.toggle("on", cb.checked); } }
    if (t.type === "checkbox") t.closest(".chip").classList.toggle("on", t.checked);
    sceneSync(sc, o);
  });
  document.addEventListener("toggle", function (e) { if (e.target.classList && e.target.classList.contains("ctbl")) S.cmpOpen = e.target.open; }, true);
  /* Страница прототипа «поиск комплектующих»: расчёт открывается сразу на подборе неподобранных позиций. */
  if (QP.get("ak") && S.step === 4 && goodsOn()) akStart();
  shell(); render();
})();
