/* Услуги в калькуляторе дверей: строки из замера, цены из «Моих расценок», исполнитель и оплата.
   Подключается до wizard.js. Состояние живёт в S.svc (память страницы). */
(function () {
  "use strict";
  var KINDS = [["swing", "Распашная"], ["double", "Двустворчатая"], ["slide", "Купе"], ["hidden", "Скрытая"]];
  var JOBS = [["demont", "Демонтаж старой двери"], ["widen", "Расширение проёма"], ["narrow", "Сужение проёма"], ["trim", "Подрезка полотна"]];
  var EXTRA = [["measure", "Замер"], ["trip", "Выезд за город"], ["lift", "Подъём без лифта"]];
  /* Демо-расценки (набор «Установка дверей» из «Моих расценок»). Пустая цена показывает состояние «нет цены». */
  var RATES = [
    { k: "measure", name: "Замер проёмов", unit: "выезд", price: 500 },
    { k: "inst_swing", name: "Установка межкомнатной двери", unit: "проём", price: 4500 },
    { k: "inst_double", name: "Установка двустворчатой двери", unit: "проём", price: 9000 },
    { k: "inst_slide", name: "Установка двери-купе", unit: "проём", price: 6000 },
    { k: "inst_hidden", name: "Установка скрытой двери", unit: "проём", price: 8000 },
    { k: "inst_entry", name: "Установка входной двери", unit: "проём", price: 5000 },
    { k: "portal", name: "Облагораживание проёма без двери", unit: "проём", price: 3000 },
    { k: "dobor", name: "Монтаж доборов", unit: "проём", price: 1000 },
    { k: "nal", name: "Монтаж наличников", unit: "сторона", price: 500 },
    { k: "hinge", name: "Врезка петель", unit: "дверь", price: 600 },
    { k: "lock", name: "Врезка замка", unit: "шт", price: 600 },
    { k: "handle", name: "Установка ручки", unit: "шт", price: 300 },
    { k: "sill", name: "Установка порога", unit: "шт", price: 500 },
    { k: "demont", name: "Демонтаж старой двери", unit: "проём", price: 800 },
    { k: "widen", name: "Расширение проёма", unit: "проём", price: "" },
    { k: "narrow", name: "Сужение проёма", unit: "проём", price: 1500 },
    { k: "trim", name: "Подрезка полотна", unit: "шт", price: 700 },
    { k: "trip", name: "Выезд за город", unit: "выезд", price: 1000 },
    { k: "lift", name: "Подъём без лифта", unit: "этаж", price: 200 }
  ];
  var RATE = {}; RATES.forEach(function (r) { RATE[r.k] = r; });
  /* Надбавка за высоту: полотно выше 2000 мм, то есть проём выше 2070 мм; 1 % от установки за каждый сантиметр. */
  var HMAX = 2070, HPCT = 1;
  var PEOPLE = {
    inst: { team: ["Руслан Гаджиев", "Максим Орлов"], partner: ["Павел Жуков, монтажник"] },
    shop: { staff: ["Алексей Иванов", "Денис Крылов"], partner: ["Игорь Волков, монтажник", "Павел Жуков, монтажник"] }
  };
  var PAYDEF = { staff: { pay: 60, kind: "pct" }, team: { pay: 70, kind: "pct" }, partner: { pay: 2000, kind: "per" } };
  var WHO_L = { me: "Я сам", staff: "Сотрудник", team: "Из моей команды", partner: "Партнёр" };

  window.RCDoorSvc = function (api) {
    var S = api.S, esc = api.esc, rub = api.rub, ic = api.ic, who = api.who;
    var uid = 0;
    S.svc = { prices: {}, adj: "", adjKind: "disc", adjShow: true, extra: { measure: false, trip: false, lift: false }, liftQ: 1, own: [], exec: { who: who === "inst" ? "me" : "staff", person: "", pay: "", kind: "pct", open: false } };
    RATES.forEach(function (r) { S.svc.prices[r.k] = r.price; });
    if (who !== "inst") { var d0 = PAYDEF.staff; S.svc.exec.pay = d0.pay; S.svc.exec.kind = d0.kind; S.svc.exec.person = PEOPLE.shop.staff[0]; }

    function instKey(o) { return o.type === "arch" ? "portal" : o.type === "entry" ? "inst_entry" : "inst_" + (o.kind || "swing"); }
    function price(k) { var v = S.svc.prices[k]; return v === "" || v == null ? null : +v; }
    function hPct(o) { var h = parseInt(o.h, 10); return h > HMAX ? Math.ceil((h - HMAX) / 10) * HPCT : 0; }
    function kindName(o) { return o.type === "entry" ? "Входная" : o.type === "arch" ? "Без двери (портал)" : KINDS.filter(function (x) { return x[0] === (o.kind || "swing"); })[0][1]; }

    /* Строки услуг собираются из замера. */
    function rows() {
      var map = {}, order = [], hs = { sum: 0, det: [], none: false };
      function add(k, q) { if (!map[k]) { map[k] = { k: k, name: RATE[k].name, unit: RATE[k].unit, q: 0 }; order.push(k); } map[k].q += q; }
      S.ops.forEach(function (o, i) {
        var ik = instKey(o), inter = o.type === "inter", hidden = inter && o.kind === "hidden", p = hPct(o);
        add(ik, 1);
        if (p) { var ip = price(ik); if (ip == null) hs.none = true; else hs.sum += Math.round(ip * p / 100); hs.det.push("проём " + (i + 1) + ": +" + p + " %"); }
        if (!hidden && api.dobEff(o)) add("dobor", 1);
        var ns = hidden ? 0 : (o.nalF ? 1 : 0) + (o.nalB ? 1 : 0); if (ns) add("nal", ns);
        if (inter) { var dbl = o.kind === "double" ? 2 : 1; if (o.hinge && o.kind !== "slide") add("hinge", dbl); if (o.lock) add("lock", 1); if (o.handle) add("handle", dbl); }
        if (o.sill) add("sill", 1);
        JOBS.forEach(function (j) { if (o.jobs && o.jobs[j[0]]) add(j[0], 1); });
      });
      var out = [];
      ["measure"].forEach(function (k) { if (S.svc.extra[k]) out.push({ k: k, name: RATE[k].name, unit: RATE[k].unit, q: 1, extra: true }); });
      ["inst_swing", "inst_double", "inst_slide", "inst_hidden", "inst_entry", "portal"].forEach(function (k) { if (map[k]) out.push(map[k]); });
      if (hs.det.length) out.push({ k: "hsur", name: "Надбавка за высоту", auto: true, sum: hs.none && !hs.sum ? null : hs.sum, det: hs.det.join(", ") });
      ["dobor", "nal", "hinge", "lock", "handle", "sill", "demont", "widen", "narrow", "trim"].forEach(function (k) { if (map[k]) out.push(map[k]); });
      if (S.svc.extra.trip) out.push({ k: "trip", name: RATE.trip.name, unit: RATE.trip.unit, q: 1, extra: true });
      if (S.svc.extra.lift) out.push({ k: "lift", name: RATE.lift.name, unit: RATE.lift.unit, q: Math.max(1, parseInt(S.svc.liftQ, 10) || 1), extra: true, liftQ: true });
      S.svc.own.forEach(function (w) { out.push({ k: "own" + w.id, own: w, name: w.name, unit: "шт", q: Math.max(1, parseInt(w.q, 10) || 1) }); });
      return out;
    }
    function rowPrice(r) { if (r.own) return r.own.price === "" || r.own.price == null ? null : +r.own.price; return price(r.k); }
    function rowSum(r) { if (r.auto) return r.sum; var p = rowPrice(r); return p == null ? null : p * r.q; }
    function totals(rs) {
      rs = rs || rows();
      var sum = 0, none = 0; rs.forEach(function (r) { var s = rowSum(r); if (s == null) none++; else sum += s; });
      var ap = Math.min(Math.max(parseFloat(String(S.svc.adj).replace(",", ".")) || 0, 0), 100), adj = Math.round(sum * ap / 100) * (S.svc.adjKind === "disc" ? -1 : 1);
      return { sum: sum, none: none, ap: ap, adj: adj, total: sum + adj };
    }
    function exec(t) {
      t = t || totals();
      var e = S.svc.exec, n = S.ops.length, pay = parseFloat(String(e.pay).replace(",", ".")) || 0;
      if (e.who === "me") return { me: true, pay: t.total, rest: 0, basis: "" };
      var out = e.kind === "pct" ? Math.round(t.total * Math.min(pay, 100) / 100) : Math.round(pay * n);
      var basis = e.kind === "pct" ? String(pay).replace(".", ",") + " % от суммы услуг" : rub(pay) + " за проём × " + n;
      return { me: false, pay: out, rest: t.total - out, basis: basis, over: out > t.total };
    }

    /* ——— шаг «Замер»: поля для установки ——— */
    function seg(act, v, on, t) { return '<button data-act="' + act + '" data-v="' + v + '" class="' + (on ? "is-on" : "") + '">' + t + '</button>'; }
    function kindSeg(o) { return '<div class="seg seg--full seg--kind" role="group" aria-label="Вид двери">' + KINDS.map(function (k) { return seg("kind", k[0], (o.kind || "swing") === k[0], k[1]); }).join("") + '</div>'; }
    function instHtml(o) {
      var inter = o.type === "inter", k = inter ? (o.kind || "swing") : "", h = "";
      if (o.type !== "arch" && k !== "slide") h += '<div class="fld"><span class="fld__l">Открывание</span><div class="seg seg--full">' + seg("rev", "0", !o.rev, "Обычная") + seg("rev", "1", !!o.rev, "Реверс") + '</div></div>';
      if (k === "hidden") h += '<div class="fld"><span class="fld__l">Куда открывается</span><div class="seg seg--full">' + seg("push", "pull", o.push !== "push", "На себя") + seg("push", "push", o.push === "push", "От себя") + '</div></div>';
      if (k === "double") h += '<div class="inst__g2"><label class="f">Левое полотно, мм<input data-k="w1" type="number" inputmode="numeric" value="' + esc(o.w1) + '" placeholder="600"></label><label class="f">Правое полотно, мм<input data-k="w2" type="number" inputmode="numeric" value="' + esc(o.w2) + '" placeholder="600"></label></div>' +
        '<div class="fld"><span class="fld__l">Главное полотно</span><div class="seg seg--full">' + seg("main", "left", o.main !== "right", "Левое") + seg("main", "right", o.main === "right", "Правое") + '</div></div>' +
        '<label class="chk chk--plain"><input type="checkbox" data-k="quarter"' + (o.quarter ? " checked" : "") + '><span>С четвертью</span></label>';
      h += '<div class="fld"><span class="fld__l">Пол</span><div class="seg seg--full">' + seg("floor", "fin", o.floor !== "screed", "Чистовой") + seg("floor", "screed", o.floor === "screed", "Стяжка") + '</div></div>';
      h += '<div class="fld"><span class="fld__l">Работы по проёму</span><div class="jobs">' + JOBS.filter(function (j) { return j[0] !== "trim" || o.type !== "arch"; }).map(function (j) { var on = !!(o.jobs && o.jobs[j[0]]); return '<button class="job' + (on ? " is-on" : "") + '" data-act="job" data-v="' + j[0] + '" aria-pressed="' + on + '">' + ic(on ? "check" : "plus") + j[1] + '</button>'; }).join("") + '</div></div>';
      var p = hPct(o); h += '<div id="hwarn">' + hWarn(o) + '</div>';
      var ph = ""; for (var i = 0; i < (o.photos || 0); i++) ph += '<span class="ph" aria-label="Фото ' + (i + 1) + '">' + ic("door") + '</span>';
      h += '<label class="f">Заметка<textarea data-k="note" rows="2" placeholder="Например: стена из газоблока, проводка слева">' + esc(o.note) + '</textarea></label>' +
        '<div class="phs">' + ph + '<button class="btn btn--ghost btn--sm" data-act="photo">' + ic("plus") + ' Фото проёма</button></div>';
      return '<div class="inst" data-testid="inst-fields"><span class="eyebrow">Для установки</span>' + h + '</div>';
    }
    function hWarn(o) { var p = hPct(o); return p ? '<p class="hwarn" data-testid="h-warn">' + ic("info") + '<span>Проём выше ' + HMAX + ' мм (полотно выше 2000): к установке добавится надбавка ' + p + '\u00a0%.</span></p>' : ""; }
    /* Что записано о проёме для установщика: строки бланка. */
    function instLines(o) {
      var inter = o.type === "inter", k = inter ? (o.kind || "swing") : "", a = [];
      if (o.type !== "arch") a.push(k === "slide" ? "Сдвиг " + (o.side === "left" ? "влево" : "вправо") : "Петли " + (o.side === "left" ? "слева" : "справа") + (o.rev ? ", реверс" : ""));
      if (k === "hidden") a.push("Открывается " + (o.push === "push" ? "от себя" : "на себя"));
      if (k === "double") a.push("Полотна " + (o.w1 || "?") + " и " + (o.w2 || "?") + " мм, главное " + (o.main === "right" ? "правое" : "левое") + (o.quarter ? ", с четвертью" : ""));
      a.push("Пол: " + (o.floor === "screed" ? "стяжка" : "чистовой"));
      JOBS.forEach(function (j) { if (o.jobs && o.jobs[j[0]]) a.push(j[1]); });
      return a;
    }
    /* Пропуски в замере. */
    function gaps() {
      var out = [];
      S.ops.forEach(function (o, i) {
        var m = []; if (!o.w) m.push("ширина"); if (!o.h) m.push("высота"); if (!o.depth) m.push("глубина стены");
        if (o.type === "inter" && o.kind === "double" && (!o.w1 || !o.w2)) m.push("ширина полотен");
        if (m.length) out.push({ i: i, miss: m });
      });
      return out;
    }
    function gapsHtml() {
      var g = gaps(); if (!g.length) return "";
      return '<div class="gaps" data-testid="gaps"><b>' + ic("info") + ' В замере есть пропуски</b><ul>' + g.map(function (x) { return '<li><button class="lnk" data-act="goop2" data-v="' + x.i + '">' + esc(S.ops[x.i].room || "Проём " + (x.i + 1)) + '</button><span>' + x.miss.join(", ") + '</span></li>'; }).join("") + '</ul></div>';
    }

    /* ——— шаг «Расчёт»: карточка «Услуги» ——— */
    function sumCell(r) { var s = rowSum(r); return s == null ? '<span class="pill pill--warn">нет цены</span>' : rub(s); }
    function rowHtml(r) {
      if (r.auto) return '<div class="srow srow--auto" data-sk="' + r.k + '"><div class="srow__n"><b>' + esc(r.name) + '</b><small>' + esc(r.det) + '</small></div><span class="srow__auto">' + HPCT + ' % за 1 см</span><div class="srow__s" data-ssum>' + sumCell(r) + '</div></div>';
      var x = r.extra || r.own ? '<button class="srow__x" data-act="' + (r.own ? "ownDel" : "extraDel") + '" data-v="' + (r.own ? r.own.id : r.k) + '" aria-label="Убрать: ' + esc(r.name || "своя строка") + '">' + ic("x") + '</button>' : "";
      var price = function (attrs) { return '<span class="unit"><input' + attrs + ' type="number" inputmode="numeric" aria-label="Цена: ' + esc(r.name || "своя строка") + '" placeholder="цена"><i>₽</i></span><div class="srow__s" data-ssum>' + sumCell(r) + '</div>' + x; };
      if (r.own) return '<div class="srow srow--x srow--own" data-sk="' + r.k + '"><input class="srow__name" data-own="name" data-id="' + r.own.id + '" value="' + esc(r.own.name) + '" placeholder="Название работы" aria-label="Название работы"><div class="srow__n"><small><input class="srow__q" data-own="q" data-id="' + r.own.id + '" type="number" inputmode="numeric" min="1" value="' + esc(r.own.q) + '" aria-label="Количество"> шт</small></div>' + price(' data-own="price" data-id="' + r.own.id + '" value="' + esc(r.own.price) + '"') + '</div>';
      var qty = r.liftQ ? '<small><input class="srow__q" data-liftq type="number" inputmode="numeric" min="1" value="' + esc(S.svc.liftQ) + '" aria-label="Этажей"> ' + api.plural(r.q, "этаж", "этажа", "этажей") + '</small>' : '<small>' + r.q + ' ' + unitL(r) + '</small>';
      return '<div class="srow' + (x ? " srow--x" : "") + '" data-sk="' + r.k + '"><div class="srow__n"><b>' + esc(r.name) + '</b>' + qty + '</div>' + price(' data-sp="' + r.k + '" value="' + esc(S.svc.prices[r.k] == null ? "" : S.svc.prices[r.k]) + '"') + '</div>';
    }
    function unitL(r) {
      var u = r.unit, q = r.q;
      return u === "проём" ? api.plural(q, "проём", "проёма", "проёмов") : u === "сторона" ? api.plural(q, "сторона", "стороны", "сторон") : u === "дверь" ? api.plural(q, "дверь", "двери", "дверей") : u === "выезд" ? api.plural(q, "выезд", "выезда", "выездов") : u;
    }
    function listHtml() { return rows().map(rowHtml).join(""); }
    function footHtml() {
      var t = totals(), a = "";
      if (t.ap) a = '<div><dt>' + (S.svc.adjKind === "disc" ? "Скидка" : "Надбавка") + " " + String(t.ap).replace(".", ",") + ' %' + (S.svc.adjShow ? "" : " · в ценах") + '</dt><dd>' + (t.adj < 0 ? "− " : "+ ") + rub(Math.abs(t.adj)) + '</dd></div>';
      return '<dl class="svc__tot">' + (t.ap ? '<div><dt>Услуги без ' + (S.svc.adjKind === "disc" ? "скидки" : "надбавки") + '</dt><dd>' + rub(t.sum) + '</dd></div>' + a : "") + '<div class="is-big"><dt>Итого услуги</dt><dd>' + rub(t.total) + '</dd></div></dl>' +
        (t.none ? '<p class="note">Цена не задана: ' + t.none + ' поз. Сумма посчитана без них.</p>' : "");
    }
    function addHtml() {
      var b = EXTRA.filter(function (e) { return !S.svc.extra[e[0]]; }).map(function (e) { return '<button class="job" data-act="extraAdd" data-v="' + e[0] + '">' + ic("plus") + e[1] + '</button>'; }).join("");
      return '<div class="jobs svc__add" data-testid="svc-add">' + b + '<button class="job" data-act="ownAdd">' + ic("plus") + 'Своя строка</button></div>';
    }
    function cardHtml(ratesHref) {
      return '<div class="card svc" data-testid="svc-card"><div class="card__h"><h2>Услуги</h2><small>Собраны из замера, цены из ваших расценок</small></div>' +
        '<div class="shead"><span>Работа</span><span>Цена</span><span>Сумма</span></div><div id="svcList">' + listHtml() + '</div>' +
        '<div id="svcAdd">' + addHtml() + '</div>' +
        '<div class="svc__adj"><div class="seg">' + seg("adjKind", "disc", S.svc.adjKind === "disc", "Скидка") + seg("adjKind", "mark", S.svc.adjKind === "mark", "Надбавка") + '</div><span class="unit"><input data-sadj type="number" inputmode="decimal" min="0" max="100" value="' + esc(S.svc.adj) + '" placeholder="0" aria-label="Процент на все услуги"><i>%</i></span>' +
        '<label class="chk chk--plain"><input type="checkbox" data-sadjshow' + (S.svc.adjShow ? " checked" : "") + '><span>Показать клиенту отдельной строкой</span></label></div>' +
        '<div id="svcFoot">' + footHtml() + '</div>' +
        '<p class="note">Правка цены действует только в этом расчёте. Постоянные цены: <a class="lnk" href="' + ratesHref + '">Мои расценки</a>.</p></div>';
    }

    /* ——— «Исполнитель и оплата»: видит только автор расчёта ——— */
    function execBody() {
      var e = S.svc.exec, t = totals(), x = exec(t), opts = who === "inst" ? ["me", "team", "partner"] : ["staff", "partner"];
      if (who === "inst" && e.who === "me" && !e.open) return '<div class="exec__one"><span>' + ic("user") + ' Выполняю сам</span><button class="lnk" data-act="execOpen">Передать исполнителю</button></div>';
      var h = '<div class="seg seg--full">' + opts.map(function (w) { return seg("execWho", w, e.who === w, WHO_L[w]); }).join("") + '</div>';
      if (e.who !== "me") {
        var ppl = (PEOPLE[who] || {})[e.who] || [];
        h += '<div class="exec__g"><label class="f">Кто выполняет<select data-exec="person">' + ppl.map(function (p) { return '<option' + (e.person === p ? " selected" : "") + '>' + esc(p) + '</option>'; }).join("") + '</select></label>' +
          '<div class="f">Оплата исполнителю<div class="exec__pay"><span class="unit"><input data-exec="pay" type="number" inputmode="decimal" min="0" value="' + esc(e.pay) + '" aria-label="Оплата исполнителю"><i>' + (e.kind === "pct" ? "%" : "₽") + '</i></span><div class="seg">' + seg("execKind", "pct", e.kind === "pct", "% от услуг") + seg("execKind", "per", e.kind === "per", "₽ за проём") + '</div></div></div></div>';
        h += '<dl class="exec__sum" id="execSum">' + execSum(x) + '</dl>';
      } else h += '<p class="note">Вся сумма услуг остаётся вам.</p>';
      return h;
    }
    function execSum(x) { x = x || exec(); return '<div><dt>Исполнителю</dt><dd>' + rub(x.pay) + '</dd><small>' + esc(x.basis) + '</small></div><div class="is-rest"><dt>Остаётся вам</dt><dd>' + rub(x.rest) + '</dd><small>из суммы услуг</small></div>' + (x.over ? '<p class="exec__warn">Оплата исполнителю больше суммы услуг.</p>' : ""); }
    function execHtml() { return '<div class="card exec" data-testid="exec-card"><div class="card__h"><h2>Исполнитель и оплата</h2><small>' + ic("lock") + ' Видите только вы</small></div><div id="execBody">' + execBody() + '</div></div>'; }

    /* ——— действия ——— */
    function click(a, v, o) {
      var e = S.svc.exec;
      if (a === "kind") { o.kind = v; if (v === "hidden") { o.nalF = false; o.nalB = false; o.dobor = false; } else if (o.dobor === false) o.dobor = null; return "render"; }
      if (a === "rev") { o.rev = v === "1"; return "render"; }
      if (a === "push" || a === "main" || a === "floor") { o[a] = v; return "render"; }
      if (a === "job") { o.jobs = o.jobs || {}; o.jobs[v] = !o.jobs[v]; return "render"; }
      if (a === "photo") { o.photos = Math.min((o.photos || 0) + 1, 6); return "render"; }
      if (a === "extraAdd") { S.svc.extra[v] = true; return "svc"; }
      if (a === "extraDel") { S.svc.extra[v] = false; return "svc"; }
      if (a === "ownAdd") { S.svc.own.push({ id: ++uid, name: "", q: 1, price: "" }); return "svc"; }
      if (a === "ownDel") { S.svc.own = S.svc.own.filter(function (w) { return w.id != v; }); return "svc"; }
      if (a === "adjKind") { S.svc.adjKind = v; return "render"; }
      if (a === "execOpen") { e.open = true; return "exec"; }
      if (a === "execWho") { e.who = v; if (v !== "me") { var d = PAYDEF[v]; e.pay = d.pay; e.kind = d.kind; e.person = ((PEOPLE[who] || {})[v] || [""])[0]; } return "exec"; }
      if (a === "execKind") { e.kind = v; e.pay = v === "pct" ? 70 : 2000; return "exec"; }
      return "";
    }
    function input(t) {
      if (t.hasAttribute("data-sp")) { S.svc.prices[t.getAttribute("data-sp")] = t.value; return "sums"; }
      if (t.hasAttribute("data-own")) { var w = S.svc.own.filter(function (x) { return x.id == t.getAttribute("data-id"); })[0]; if (w) w[t.getAttribute("data-own")] = t.value; return "sums"; }
      if (t.hasAttribute("data-liftq")) { S.svc.liftQ = t.value; return "sums"; }
      if (t.hasAttribute("data-sadj")) { S.svc.adj = t.value; return "sums"; }
      if (t.hasAttribute("data-sadjshow")) { S.svc.adjShow = t.checked; return "sums"; }
      if (t.hasAttribute("data-exec")) { S.svc.exec[t.getAttribute("data-exec")] = t.value; return "sums"; }
      return "";
    }
    /* Данные услуг для документов. Цены клиенту: надбавка или скидка либо отдельной строкой, либо внутри цен. */
    function docData() {
      var rs = rows(), t = totals(rs), k = !S.svc.adjShow && t.ap ? 1 + (S.svc.adjKind === "disc" ? -1 : 1) * t.ap / 100 : 1;
      var x = exec(t), e = S.svc.exec;
      return {
        rows: rs.map(function (r) { var s = rowSum(r), p = r.auto ? null : rowPrice(r); return [r.name || "Своя строка", r.auto ? r.det : r.q + " " + (r.unit === "проём" || r.unit === "сторона" || r.unit === "дверь" || r.unit === "выезд" ? unitL(r) : r.unit), p == null ? null : Math.round(p * k), s == null ? null : Math.round(s * k)]; }),
        adj: S.svc.adjShow && t.ap ? [(S.svc.adjKind === "disc" ? "Скидка" : "Надбавка") + " " + String(t.ap).replace(".", ",") + " %", t.adj] : null,
        total: t.total, none: t.none,
        exec: { who: e.who === "me" ? "" : e.person, pay: x.pay, basis: x.basis }
      };
    }
    return { KINDS: KINDS, HMAX: HMAX, kindSeg: kindSeg, kindName: kindName, instHtml: instHtml, instLines: instLines, hWarn: hWarn, gaps: gaps, gapsHtml: gapsHtml, rows: rows, rowSum: rowSum, sumCell: sumCell, totals: totals, exec: exec, execSum: execSum, execBody: execBody, execHtml: execHtml, cardHtml: cardHtml, listHtml: listHtml, addHtml: addHtml, footHtml: footHtml, click: click, input: input, docData: docData };
  };
})();
