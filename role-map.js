/* Общая карта ремонта: этапы и специалисты. Один компонент на все места:
   mode "pick" - выбор своей специальности (регистрация, профиль), mode "view" - просмотр (справочник, каталог).
   Данные: roles-data.js. При выборе и поиске экран не перерисовывается, меняется только нужная часть. */
(function () {
  var D = window.RCRoles;
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var norm = function (s) { return String(s || "").toLocaleLowerCase("ru").replace(/ё/g, "е").trim(); };
  /* Поиск по началу слова: «плит» находит плиточника, но не «утеплитель». */
  var hit = function (text, q) { var t = " " + norm(text).replace(/[^a-zа-я0-9]+/g, " "); return q.split(/\s+/).every(function (w) { return t.indexOf(" " + w) >= 0; }); };
  var code = function (i) { return "R-" + (i < 10 ? "0" : "") + i; };
  var CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var FIND = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';
  var X = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  /* Значки этапов (lucide, как в «Пути ремонта» каталога партнёров). */
  var ICON = {"truck": "<path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\" /> <path d=\"M15 18H9\" /> <path d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\" /> <circle cx=\"17\" cy=\"18\" r=\"2\" /> <circle cx=\"7\" cy=\"18\" r=\"2\" />", "stethoscope": "<path d=\"M11 2v2\" /> <path d=\"M5 2v2\" /> <path d=\"M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1\" /> <path d=\"M8 15a6 6 0 0 0 12 0v-3\" /> <circle cx=\"20\" cy=\"10\" r=\"2\" />", "pencil-ruler": "<path d=\"M13 7 8.7 2.7a2.41 2.41 0 0 0-3.4 0L2.7 5.3a2.41 2.41 0 0 0 0 3.4L7 13\" /> <path d=\"m8 6 2-2\" /> <path d=\"m18 16 2-2\" /> <path d=\"m17 11 4.3 4.3c.94.94.94 2.46 0 3.4l-2.6 2.6c-.94.94-2.46.94-3.4 0L11 17\" /> <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /> <path d=\"m15 5 4 4\" />", "file-check": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"m9 15 2 2 4-4\" />", "shovel": "<path d=\"M21.56 4.56a1.5 1.5 0 0 1 0 2.122l-.47.47a3 3 0 0 1-4.212-.03 3 3 0 0 1 0-4.243l.44-.44a1.5 1.5 0 0 1 2.121 0z\" /> <path d=\"M3 22a1 1 0 0 1-1-1v-3.586a1 1 0 0 1 .293-.707l3.355-3.355a1.205 1.205 0 0 1 1.704 0l3.296 3.296a1.205 1.205 0 0 1 0 1.704l-3.355 3.355a1 1 0 0 1-.707.293z\" /> <path d=\"m9 15 7.879-7.878\" />", "hammer": "<path d=\"m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9\" /> <path d=\"m18 15 4-4\" /> <path d=\"m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5\" />", "brick-wall": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M12 9v6\" /> <path d=\"M16 15v6\" /> <path d=\"M16 3v6\" /> <path d=\"M3 15h18\" /> <path d=\"M3 9h18\" /> <path d=\"M8 15v6\" /> <path d=\"M8 3v6\" />", "house": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />", "zap": "<path d=\"M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z\" />", "paint-roller": "<rect width=\"16\" height=\"6\" x=\"2\" y=\"2\" rx=\"2\" /> <path d=\"M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2\" /> <rect width=\"4\" height=\"6\" x=\"8\" y=\"16\" rx=\"1\" />", "paintbrush": "<path d=\"m14.622 17.897-10.68-2.913\" /> <path d=\"M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z\" /> <path d=\"M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15\" />", "sofa": "<path d=\"M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3\" /> <path d=\"M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z\" /> <path d=\"M4 18v2\" /> <path d=\"M20 18v2\" /> <path d=\"M12 4v9\" />", "badge-check": "<path d=\"M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76\" /> <path d=\"m16 9-5.5 5.5L8 12\" />", "map": "<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\" /> <path d=\"M15 5.764v15\" /> <path d=\"M9 3.236v15\" />", "route": "<path d=\"M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15\" /> <circle cx=\"18\" cy=\"19\" r=\"3\" /> <circle cx=\"6\" cy=\"5\" r=\"3\" />"};
  var STI = ["stethoscope", "pencil-ruler", "file-check", "shovel", "hammer", "brick-wall", "house", "zap", "paint-roller", "paintbrush", "sofa", "badge-check"];
  var ico = function (n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + "</svg>"; };

  function mount(el, o) {
    o = o || {};
    var pick = o.mode === "pick", path = pick, cur = "", hb = {};
    var G = D.goods || {};
    /* sets - что выбирают: специалист только «услуги» (специальности), магазин и компания ещё и «товары». */
    var sets = pick && o.sets && o.sets.length ? o.sets.slice() : ["services"], multi = sets.length > 1, tab = sets[0], ownG = tab, openB = "";
    var SETN = { services: "Услуги", products: "Товары" };
    var sel = (o.selected || []).slice(), gsel = (o.goods || []).filter(function (g) { return G[g]; });
    var ownOf = function (a) { return (a || []).map(function (x) { x = typeof x === "string" ? { name: x, stage: "" } : x; return { name: x.name, stage: x.stage == null ? "" : x.stage, group: x.group || "services", pending: x.pending }; }); }, own = ownOf(o.own);
    /* extra - уже выбранные пункты прежнего списка, которых нет на пути: [{id, label}]. Остаются у партнёра, их можно только убрать. */
    var extra = (o.extra || []).slice();
    var ex = o.exclude || [], off = o.offStages || [];
    var keep = function (list) { return list.filter(function (i) { return D.roles[i] && ex.indexOf(i) < 0; }); };
    var T = multi
      ? { title: "На каких этапах вы нужны?", sub: "Отметьте товары и услуги, этапы загорятся", hint: "Откройте раздел и отметьте, что предлагаете. Можно несколько.", none: "Такого в списке нет.", fill: "Добавить своё", need: "Отметьте хотя бы один товар или услугу." }
      : { title: "Где вы работаете?", sub: "Выберите специальность, этапы загорятся", hint: "Откройте раздел и отметьте свою специальность. Можно несколько.", none: "Такой специальности в списке нет.", fill: "Добавить свою", need: "Выберите хотя бы одну специальность." };
    var OWNT = { services: multi ? ["Нет вашей услуги?", "Напишите свою, например: монтаж перегородок", "Своя услуга"] : ["Нет вашей специальности?", "Напишите свою, например: мастер по бассейнам", "Своя специальность"], products: ["Нет вашего товара?", "Напишите свой, например: лепнина", "Свой товар"] };

    function chip(i) {
      var r = D.roles[i];
      if (pick) return '<button type="button" class="rm-chip" data-rm-id="' + i + '" aria-pressed="' + (sel.indexOf(i) >= 0) + '"><span class="rm-ck">' + CHECK + "</span>" + esc(r[0]) + "</button>";
      return '<span class="rm-chip rm-chip--view' + (o.dim && o.dim(i) ? " is-dim" : "") + '" style="--rm-cl:' + D.colors[r[1]] + '">' + (o.chipBefore ? o.chipBefore(i) : "") + esc(r[0]) + (o.codes ? "<b>" + code(i) + "</b>" : "") + (o.chipAfter ? o.chipAfter(i) : "") + "</span>";
    }
    function gchip(g) { return '<button type="button" class="rm-chip" data-rm-g="' + esc(g) + '" aria-pressed="' + (gsel.indexOf(g) >= 0) + '"><span class="rm-ck">' + CHECK + "</span>" + esc(G[g][0]) + "</button>"; }
    function card(n, title, sub, list, extra) {
      var isOff = n !== "" && off.indexOf(n) >= 0;
      return '<section class="rm-st' + (isOff ? " is-off" : "") + (extra || "") + '" data-rm-st="' + n + '"><header class="rm-hd">' + (n === "" ? "" : '<span class="rm-n">' + n + "</span>") + "<span><strong>" + esc(title) + "</strong><small>" + esc(isOff ? "не нужен для этого типа" : sub) + '</small></span></header><div class="rm-chips">' + list.map(chip).join("") + "</div></section>";
    }
    function gridHtml() {
      var all = keep(D.everywhere);
      return D.stages.map(function (s) { return card(s[0], s[1], s[2], keep(s[3])); }).join("") + (all.length ? card("", "На всех этапах", pick ? "берусь за разные работы" : "универсальные и бизнес-роли", all, " rm-st--all") : "");
    }
    function roleStages(i) { return D.everywhere.indexOf(i) >= 0 ? D.stages.map(function (s) { return s[0]; }) : D.stages.filter(function (s) { return s[3].indexOf(i) >= 0; }).map(function (s) { return s[0]; }); }
    function stagesOf() { var on = {}; sel.forEach(function (i) { D.stages.forEach(function (s) { if (s[3].indexOf(i) >= 0) on[s[0]] = 1; }); }); gsel.forEach(function (g) { G[g][1].forEach(function (n) { on[n] = 1; }); }); return D.stages.map(function (s) { return s[0]; }).filter(function (n) { return on[n]; }); }
    /* own - свои варианты: сразу в профиле с меткой «на проверке», параллельно заявка администратору.
       stage - этап, открытый в момент добавления (подсказка администратору); group - товар это или услуга. */
    function state() {
      return { roles: sel.slice(), goods: gsel.slice(), extra: extra.map(function (x) { return x.id; }), own: own.map(function (x) { return x.name; }),
        ownItems: own.map(function (x) { return { name: x.name, stage: x.stage, group: x.group }; }), stages: stagesOf(),
        names: gsel.map(function (g) { return G[g][0]; }).concat(sel.map(function (i) { return D.roles[i][0]; }), extra.map(function (x) { return x.label; }), own.map(function (x) { return x.name; })) };
    }
    function total() { return sel.length + gsel.length + own.length + extra.length; }
    function tag(text, attr, cls, tid) { return '<span class="rm-tag' + (cls || "") + '"' + (tid ? ' data-testid="' + tid + '"' : "") + ">" + text + '<button type="button" ' + attr + ">" + X + "</button></span>"; }

    function barSync(msg, isErr) {
      var n = total(), st = stagesOf();
      var m = el.querySelector(".rm-msg");
      m.className = "rm-msg" + (isErr ? " is-err" : "");
      m.textContent = msg || (n ? "Выбрано: " + n + (st.length ? " · этапы " + st.join(", ") : "") : T.hint);
      var nt = !msg && o.note ? o.note(sel.slice()) : ""; if (nt) m.textContent += " · " + nt;
      el.querySelector(".rm-picked").innerHTML =
        gsel.map(function (g) { return tag(esc(G[g][0]), 'data-rm-gdel="' + esc(g) + '" aria-label="Убрать: ' + esc(G[g][0]) + '"', "", "rm-goods-tag"); }).join("") +
        sel.map(function (i) { return tag(esc(D.roles[i][0]), 'data-rm-del="' + i + '" aria-label="Убрать: ' + esc(D.roles[i][0]) + '"'); }).join("") +
        extra.map(function (x, k) { return tag(esc(x.label), 'data-rm-extra-del="' + k + '" aria-label="Убрать: ' + esc(x.label) + '"', "", "rm-extra-tag"); }).join("") +
        own.map(function (x, k) { return tag(esc(x.name) + (o.ownMark && x.pending !== false ? ' <em class="own-rev" title="Название проверяет администратор">' + esc(o.ownMark) + "</em>" : ""), 'data-rm-own-del="' + k + '" aria-label="Убрать: ' + esc(x.name) + '"', " rm-tag--own", "rm-own-tag"); }).join("");
      var pk = el.querySelector(".rm-picked"); pk.scrollLeft = pk.scrollWidth; pk.scrollTop = pk.scrollHeight;
    }
    /* Вид «Путь ремонта»: дорожная карта из 12 этапов, под ней блоки-разделы. Этапы и блоки подсвечивают друг друга. */
    function pathRoles() { var out = []; D.stages.forEach(function (s) { keep(s[3]).forEach(function (i) { if (out.indexOf(i) < 0) out.push(i); }); }); keep(D.everywhere).forEach(function (i) { if (out.indexOf(i) < 0) out.push(i); }); return out; }
    /* Блоки набора: [название, значок, пункты]. Специальность без блока попадает в «Другое», чтобы ничего не потерялось. */
    function blocksOf(set) {
      if (set === "products") return (D.goodsBlocks || []).map(function (b) { return [b[0], b[1], b[2].filter(function (g) { return G[g]; })]; });
      var all = pathRoles(), used = {}, out = (D.blocks || []).map(function (b) { return [b[0], b[1], b[2].filter(function (i) { if (all.indexOf(i) < 0 || used[i]) return false; used[i] = 1; return true; })]; });
      var rest = all.filter(function (i) { return !used[i]; });
      if (rest.length) out.push(["Другое", "route", rest]);
      return out.filter(function (b) { return b[2].length; });
    }
    function setHtml(set) {
      return '<div class="rp-set" data-rp-set="' + set + '"><p class="rp-sl">' + SETN[set] + '</p><div class="rm-chips rp-blocks">' + blocksOf(set).map(function (b, k) {
        var id = set + "-" + k;
        return '<section class="rp-block" data-rp-block="' + id + '"><button type="button" class="rp-bh" data-rp-open="' + id + '" data-testid="rp-block" aria-expanded="false"><span class="rp-bi">' + ico(b[1]) + '</span><span class="rp-bc"><i class="rp-bn" hidden></i><small>' + b[2].length + "</small></span><b>" + esc(b[0]) + '</b></button><div class="rp-bb" role="group" aria-label="' + esc(b[0]) + '">' + b[2].map(set === "products" ? gchip : chip).join("") + "</div></section>";
      }).join("") + "</div></div>";
    }
    function chipOn(b) { var g = b.getAttribute("data-rm-g"); return g ? gsel.indexOf(g) >= 0 : sel.indexOf(+b.getAttribute("data-rm-id")) >= 0; }
    function chipStages(b) { var g = b.getAttribute("data-rm-g"); return g ? G[g][1] : roleStages(+b.getAttribute("data-rm-id")); }
    /* Совпадение в названии показываем раньше совпадения по словам поиска. */
    function chipName(b) { var g = b.getAttribute("data-rm-g"); return g ? G[g][0] : D.roles[+b.getAttribute("data-rm-id")][0]; }
    function chipText(b) { var g = b.getAttribute("data-rm-g"); if (g) return G[g][0] + " " + (G[g][2] || ""); var r = D.roles[+b.getAttribute("data-rm-id")]; return r[0] + " " + r[2]; }
    function pathSync() {
      if (!path) return;
      var q = el.classList.contains("is-find"), count = D.stages.length, mine = {}, nm = 0, shown = 0;
      sel.forEach(function (i) { roleStages(i).forEach(function (n) { mine[n] = (mine[n] || 0) + 1; }); });
      gsel.forEach(function (g) { G[g][1].forEach(function (n) { mine[n] = (mine[n] || 0) + 1; }); });
      el.querySelectorAll(".rp-item").forEach(function (b) {
        var n = b.getAttribute("data-rp-stage"), li = b.parentNode, sg = el.querySelector('.rp-segs i[data-rp-seg="' + n + '"]');
        if (mine[n]) nm++;
        li.classList.toggle("is-current", n === String(cur)); b.setAttribute("aria-pressed", n === String(cur));
        li.classList.toggle("has-sel", !!mine[n]); li.classList.toggle("is-hit", q && !!hb[n]);
        sg.classList.toggle("is-on", !!mine[n]); sg.classList.toggle("is-hit", q && !!hb[n]);
        var c = b.querySelector("small"); c.textContent = q ? (hb[n] || "") : ""; c.hidden = !(q && hb[n]);
      });
      /* Поиск и нажатый этап показывают короткий список без блоков; иначе на экране блоки открытой вкладки. */
      var flat = q || cur !== "", pn = el.querySelector(".rp-panel");
      pn.classList.toggle("is-flat", flat);
      el.querySelectorAll(".rp-set").forEach(function (s) {
        var vis = 0, on = 0, key = s.getAttribute("data-rp-set");
        s.querySelectorAll(".rm-chip").forEach(function (b) {
          var away = cur !== "" && chipStages(b).indexOf(+cur) < 0;
          b.classList.toggle("is-away", away);
          if (flat && !away && (!q || b.classList.contains("is-hit"))) vis++;
        });
        s.querySelectorAll(".rp-block").forEach(function (bl) {
          var k = bl.querySelectorAll('.rm-chip[aria-pressed="true"]').length, bn = bl.querySelector(".rp-bn"), open = bl.getAttribute("data-rp-block") === openB;
          on += k; bl.classList.toggle("has-sel", k > 0); bn.hidden = !k; bn.innerHTML = k ? CHECK + k : "";
          bl.classList.toggle("is-open", open); bl.querySelector(".rp-bh").setAttribute("aria-expanded", open);
        });
        on += own.filter(function (x) { return x.group === key; }).length + (key === "services" ? extra.length : 0);
        shown += vis; s.classList.toggle("is-active", key === tab); s.classList.toggle("is-empty", flat && !vis);
        var tb = el.querySelector('[data-rp-tab="' + key + '"]');
        if (tb) { tb.setAttribute("aria-pressed", key === tab); var ti = tb.querySelector("i"); ti.hidden = !on; ti.textContent = on || ""; }
      });
      var hits = el.querySelectorAll(".rp-panel .rm-chip.is-hit").length, st = cur === "" ? null : D.stages[+cur];
      el.querySelector("[data-rp-title]").textContent = !nm ? T.title : nm === count ? (multi ? "Вы нужны на всех этапах" : "Вы работаете на всех этапах") : "Ваши этапы: " + nm + " из " + count;
      el.querySelector("[data-rp-sub]").textContent = q ? (hits ? "Найдено: " + hits + ". Этапы подсвечены" : "Ничего не найдено") : nm ? "Выбрано: " + total() : T.sub;
      var ph = el.querySelector(".rp-ph .rm-n"); ph.hidden = !st; ph.textContent = st ? st[0] : "";
      el.querySelector("[data-rp-pt]").textContent = st ? st[1] : "";
      el.querySelector("[data-rp-ps]").textContent = st ? st[2] + " · " + shown : "";
      el.querySelector(".rp-ph").hidden = !st;
      el.querySelector(".rp-void").hidden = !(st && !shown);
    }
    function ownSync() {
      var t = OWNT[ownG], box = el.querySelector(".rm-own"), inp = box.querySelector("input");
      box.querySelector(".rm-label").textContent = t[0]; inp.placeholder = t[1]; inp.setAttribute("aria-label", t[2]);
      box.querySelectorAll("[data-rm-own-g]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-rm-own-g") === ownG); });
    }
    function peek(b) {
      if (!path) return; var on = b ? chipStages(b) : [];
      el.querySelectorAll(".rp-item").forEach(function (x) { var k = on.indexOf(+x.getAttribute("data-rp-stage")) >= 0; x.parentNode.classList.toggle("is-peek", k); });
      el.querySelector(".rp-top").classList.toggle("is-peeking", on.length > 0);
    }
    function chipsSync() {
      el.querySelectorAll(".rm-chip[data-rm-id], .rm-chip[data-rm-g]").forEach(function (b) { b.setAttribute("aria-pressed", chipOn(b)); });
      el.querySelectorAll(".rm-st").forEach(function (c) { c.classList.toggle("has-sel", !!c.querySelector('.rm-chip[aria-pressed="true"]')); });
      pathSync();
    }
    function changed(msg, isErr) { chipsSync(); barSync(msg, isErr); if (o.onChange) o.onChange(state()); }
    var smooth = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; };
    function filter(q, go) {
      q = norm(q); var first = null, n = 0; hb = {};
      el.classList.toggle("is-find", !!q);
      if (q) cur = "";
      el.querySelectorAll(".rp-panel .rm-chip").forEach(function (b) {
        var ok = !!q && hit(chipText(b), q);
        b.style.order = ok && hit(chipName(b), q) ? "-1" : "";
        b.classList.toggle("is-hit", ok); if (ok) { n++; if (!first) first = b; chipStages(b).forEach(function (k) { hb[k] = (hb[k] || 0) + 1; }); }
      });
      el.querySelector(".rm-none").hidden = !q || n > 0; pathSync();
      if (go && first) first.scrollIntoView({ behavior: smooth(), block: "nearest" });
    }
    /* Свой вариант. Если такой пункт уже есть в списке - выбирается он, дубль не создаётся. */
    function addOwn() {
      var inp = el.querySelector(".rm-own input"), t = inp.value.replace(/\s+/g, " ").trim();
      if (t.length < 3) { barSync("Напишите название: не короче трёх букв.", true); inp.focus(); return; }
      inp.value = ""; var sr = el.querySelector(".rm-search"); if (sr.value) { sr.value = ""; filter(""); }
      if (ownG === "products") {
        var gt = Object.keys(G).filter(function (g) { return norm(G[g][0]) === norm(t); })[0];
        if (gt) { if (gsel.indexOf(gt) < 0) gsel.push(gt); changed("Такой товар уже есть в списке: «" + G[gt][0] + "». Выбрали его."); return; }
      } else {
        var twin = pathRoles().filter(function (i) { return norm(D.roles[i][0]) === norm(t); })[0];
        if (twin != null) { if (sel.indexOf(twin) < 0) sel.push(twin); changed("Такая специальность уже есть в списке: «" + D.roles[twin][0] + "». Выбрали её."); return; }
      }
      if (own.some(function (x) { return x.group === ownG && norm(x.name) === norm(t); })) return;
      own.push({ name: t.slice(0, 60), stage: cur === "" ? "" : +cur, group: ownG }); changed(o.ownNote || "");
    }

    function renderPath() {
      var items = D.stages.map(function (s) { return '<li class="rp-step"><button type="button" class="rp-item" data-rp-stage="' + s[0] + '" aria-pressed="false"><span class="rp-node">' + ico(STI[s[0]]) + "<i>" + s[0] + '</i></span><span class="rp-text"><b>' + esc(s[1]) + "</b></span><small hidden></small></button></li>"; }).join("");
      el.innerHTML = '<div class="rm rm--pick rm--path' + (multi ? " rm--multi" : "") + '">' +
        '<div class="rp-top"><label class="rm-find">' + FIND + '<input type="search" class="rm-search" placeholder="' + (multi ? "Найти: двери, плитка, электрик" : "Найти: электрик, плитка, двери") + '" aria-label="' + (multi ? "Найти товар или услугу" : "Найти специальность") + '" autocomplete="off"></label><div class="rp-head"><span class="rp-eyebrow">' + ico("route") + ' Путь ремонта</span><strong data-rp-title></strong><div class="rp-segs" aria-hidden="true">' + D.stages.map(function (s) { return '<i data-rp-seg="' + s[0] + '"></i>'; }).join("") + '</div><small data-rp-sub></small></div><nav class="rp-nav" aria-label="Этапы ремонта"><ol class="rp-path">' + items + "</ol></nav></div>" +
        '<section class="rp-panel" aria-label="' + (multi ? "Товары и услуги" : "Специальности") + '">' +
        (multi ? '<div class="rp-tabs" role="group" aria-label="Что вы предлагаете">' + sets.map(function (s) { return '<button type="button" class="rp-tab" data-rp-tab="' + s + '" data-testid="rp-tab-' + s + '" aria-pressed="false">' + SETN[s] + "<i hidden></i></button>"; }).join("") + "</div>" : "") +
        '<header class="rp-ph" hidden><span class="rm-n" hidden></span><span class="rp-pt"><strong data-rp-pt></strong><small data-rp-ps></small></span><button type="button" class="rp-reset" data-rp-stage="">Показать все</button></header>' +
        sets.map(setHtml).join("") + '<p class="rp-void" hidden>На этом этапе пока ничего нет.</p></section>' +
        '<p class="rm-none" hidden><span>' + T.none + '</span><button type="button" data-rm-own-fill data-testid="rm-own-fill">' + T.fill + "</button></p>" +
        '<div class="rm-own"><div class="rm-own-top"><p class="rm-label"></p>' + (multi ? '<span class="rm-own-g" role="group" aria-label="Что добавить">' + sets.map(function (s) { return '<button type="button" data-rm-own-g="' + s + '" aria-pressed="false">' + (s === "products" ? "Товар" : "Услуга") + "</button>"; }).join("") + "</span>" : "") + '</div><div class="rm-own-row"><input type="text" maxlength="60" data-testid="rm-own-input"><button type="button" data-rm-own-add data-testid="rm-own-add">Добавить</button></div></div>' +
        '<div class="rm-bar"><p class="rm-msg" role="status" aria-live="polite"></p><div class="rm-row"><div class="rm-picked"></div>' + (o.actionLabel ? '<button type="button" class="rm-go" data-rm-action>' + esc(o.actionLabel) + "</button>" : "") + "</div></div></div>";
      ownSync(); chipsSync(); barSync();
    }

    function render() {
      if (!pick) { el.innerHTML = '<div class="rm rm--view"><div class="rm-grid">' + gridHtml() + "</div></div>"; return; }
      renderPath();
    }
    function drop(list, v) { var k = list.indexOf(v); if (k >= 0) list.splice(k, 1); else list.push(v); }

    el.addEventListener("click", function (e) {
      if (!pick) return;
      var pt = e.target.closest("[data-rp-stage]");
      if (pt) {
        var ns = pt.getAttribute("data-rp-stage"); cur = ns === String(cur) ? "" : ns;
        var sr = el.querySelector(".rm-search"); if (sr.value) { sr.value = ""; filter(""); } else pathSync();
        var ph = el.querySelector(".rp-panel"), rc = ph.getBoundingClientRect(); if (rc.top > innerHeight - 260) ph.scrollIntoView({ behavior: smooth(), block: "center" });
        return;
      }
      var b = e.target.closest("[data-rp-open]");
      if (b) {
        var id = b.getAttribute("data-rp-open"); openB = openB === id ? "" : id; pathSync();
        if (openB) b.parentNode.querySelector(".rp-bb").scrollIntoView({ behavior: smooth(), block: "nearest" });
        return;
      }
      b = e.target.closest("[data-rp-tab]"); if (b) { tab = ownG = b.getAttribute("data-rp-tab"); openB = ""; ownSync(); pathSync(); return; }
      b = e.target.closest("[data-rm-own-g]"); if (b) { ownG = b.getAttribute("data-rm-own-g"); ownSync(); return; }
      b = e.target.closest("[data-rm-id]"); if (b) { drop(sel, +b.getAttribute("data-rm-id")); changed(); return; }
      b = e.target.closest("[data-rm-g]"); if (b) { drop(gsel, b.getAttribute("data-rm-g")); changed(); return; }
      b = e.target.closest("[data-rm-del]"); if (b) { sel.splice(sel.indexOf(+b.getAttribute("data-rm-del")), 1); changed(); return; }
      b = e.target.closest("[data-rm-gdel]"); if (b) { gsel.splice(gsel.indexOf(b.getAttribute("data-rm-gdel")), 1); changed(); return; }
      b = e.target.closest("[data-rm-extra-del]"); if (b) { extra.splice(+b.getAttribute("data-rm-extra-del"), 1); changed(); return; }
      b = e.target.closest("[data-rm-own-del]"); if (b) { own.splice(+b.getAttribute("data-rm-own-del"), 1); changed(); return; }
      b = e.target.closest("[data-rm-own-add]"); if (b) { addOwn(); return; }
      b = e.target.closest("[data-rm-own-fill]"); if (b) { var oi = el.querySelector(".rm-own input"); oi.value = el.querySelector(".rm-search").value.replace(/\s+/g, " ").trim().slice(0, 60); oi.focus(); return; }
      b = e.target.closest("[data-rm-action]"); if (b) { if (!total()) { barSync(T.need, true); return; } if (o.onAction) o.onAction(state()); }
    });
    var findT; el.addEventListener("input", function (e) { if (e.target.classList.contains("rm-search")) { filter(e.target.value); clearTimeout(findT); findT = setTimeout(function () { filter(e.target.value, true); }, 450); } });
    if (path) {
      el.addEventListener("mouseover", function (e) { peek(e.target.closest(".rp-panel .rm-chip")); });
      el.addEventListener("focusin", function (e) { peek(e.target.closest(".rp-panel .rm-chip")); });
      el.addEventListener("mouseleave", function () { peek(null); });
    }
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.closest(".rm-own")) { e.preventDefault(); addOwn(); } });

    render();
    return {
      get: state,
      say: function (t) { barSync(t); },
      update: function (p) { p = p || {}; if (p.offStages) off = p.offStages; if (p.selected) sel = p.selected.slice(); if (p.goods) gsel = p.goods.filter(function (g) { return G[g]; }); if (p.own) own = ownOf(p.own); if (p.extra) extra = p.extra.slice(); if (pick) { chipsSync(); barSync(p.msg); } else render(); }
    };
  }
  window.RCRoleMap = { mount: mount, code: code };
})();
