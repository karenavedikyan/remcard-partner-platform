// Общая выгрузка документа прототипа в PDF-файл (А4). Используют: КП, заявка продавцу, лист установщика, бланк замера, страница клиента.
// Документ рисуется по собственным правилам печати страницы (@media print), поэтому в файле то же, что дала бы печать,
// но без окна печати: файл скачивается сразу. Вложенные окна не нужны — работает и на изолированной публикации прототипа.
// Страница документа задаёт цель: window.rcDocPdf.target = function () { return { name, pad }; }  (pad — поля листа в мм, если у документа нет своих).
// Запуск: window.rcDocPdf.run()  или сообщение { rcDocView: "pdf" } от общего просмотра (doc-view.js).
(function () {
  if (window.rcDocPdf) return;
  var BASE = document.currentScript ? document.currentScript.src : document.baseURI, busy = false;
  var A4W = 210, A4H = 297, PX = 96 / 25.4, MAXPAGES = 6;
  var DROP = "script,link,style,iframe,noscript,template,[class*='proto-page'],[class*='proto-pages'],[data-pdf-skip]";
  function text(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error("нет файла " + u); return r.text(); }); }
  function dataUrl(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error("нет файла " + u); return r.blob(); }).then(function (b) { return new Promise(function (ok, no) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = no; fr.readAsDataURL(b); }); }); }
  /* Правила печати становятся основными, правила «только для экрана» убираются — так же, как это делает печать. */
  function printCss(css) {
    var out = "", i = 0;
    for (;;) {
      var a = css.indexOf("@media", i); if (a < 0) { out += css.slice(i); break; }
      var o = css.indexOf("{", a), d = 1, j = o + 1; if (o < 0) { out += css.slice(i); break; }
      while (j < css.length && d) { if (css[j] === "{") d++; else if (css[j] === "}") d--; j++; }
      var q = css.slice(a + 6, o), body = css.slice(o + 1, j - 1);
      out += css.slice(i, a) + (/\bprint\b/.test(q) ? body : /\bscreen\b/.test(q) ? "" : "@media" + q + "{" + printCss(body) + "}");
      i = j;
    }
    return out;
  }
  /* Шрифты кладутся внутрь рисунка: одинаковый файл для разных начертаний — один раз. */
  function fonts(css, base) {
    var jobs = [], seen = {};
    css = css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, function (m, q, u) {
      if (/^data:/.test(u)) return m;
      var abs = new URL(u, base).href; if (!/\.(woff2?|ttf|otf)(\?|$)/i.test(abs)) return "url(" + abs + ")";
      if (!seen[abs]) { seen[abs] = "@@F" + jobs.length + "@@"; jobs.push(dataUrl(abs)); }
      return "url(" + seen[abs] + ")";
    });
    return Promise.all(jobs).then(function (list) {
      /* одинаковые блоки @font-face, различающиеся только насыщенностью, сливаются в один диапазон */
      var keep = {}, order = [];
      css = css.replace(/@font-face\s*\{[^}]*\}/g, function (b) {
        var w = (b.match(/font-weight:\s*([\d ]+)/) || [])[1], key = b.replace(/font-weight:\s*[\d ]+;?/, "");
        if (!keep[key]) { keep[key] = { lo: 1000, hi: 0 }; order.push(key); }
        (w || "400").trim().split(/\s+/).forEach(function (x) { keep[key].lo = Math.min(keep[key].lo, +x); keep[key].hi = Math.max(keep[key].hi, +x); });
        return "";
      });
      var ff = order.map(function (key) { var k = keep[key]; return key.replace(/\}\s*$/, ";font-weight:" + (k.lo === k.hi ? k.lo : k.lo + " " + k.hi) + "}"); }).join("\n");
      return (ff + "\n" + css).replace(/@@F(\d+)@@/g, function (m, n) { return list[+n]; });
    });
  }
  function styles() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll('link[rel="stylesheet"],style'));
    return Promise.all(nodes.map(function (n) {
      if (n.tagName === "STYLE") return fonts(n.textContent, document.baseURI);
      return text(n.href).then(function (t) { return fonts(t, n.href); });
    })).then(function (parts) { return printCss(parts.join("\n")).replace(/:root\b/g, "html"); });
  }
  function load(svg) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error("документ не нарисован")); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); }); }
  function lastRow(ctx, w, h) { /* нижняя строка с содержимым */
    var d = ctx.getImageData(0, 0, w, h).data;
    for (var y = h - 1; y >= 0; y--) for (var x = 0, o = y * w * 4; x < w; x += 2) { var i = o + x * 4; if (d[i] < 244 || d[i + 1] < 244 || d[i + 2] < 244) return y; }
    return 0;
  }
  /* Ряд разреза: ближайший снизу пустой светлый ряд, чтобы не резать строку таблицы пополам. */
  function cutRow(ctx, w, from, to) {
    var h = to - from; if (h <= 0) return to;
    var d = ctx.getImageData(0, from, w, h).data, run = 0;
    for (var y = h - 1; y >= 0; y--) {
      var o = y * w * 4, r = d[o], g = d[o + 1], b = d[o + 2], same = r > 235 && g > 235 && b > 235;
      for (var x = 8; same && x < w; x += 8) { var i = o + x * 4; if (Math.abs(d[i] - r) > 6 || Math.abs(d[i + 1] - g) > 6 || Math.abs(d[i + 2] - b) > 6) same = false; }
      run = same ? run + 1 : 0;
      if (run >= 6) return from + y + 3;
    }
    return to;
  }
  function picture(opt) {
    var pad = opt.pad || 0, W = Math.round((A4W - 2 * pad) * PX), HMAX = Math.round(A4H * PX * MAXPAGES);
    var root = document.documentElement.cloneNode(true);
    root.querySelectorAll(DROP).forEach(function (n) { n.remove(); });
    root.querySelectorAll("details").forEach(function (d) { d.open = true; });
    root.querySelectorAll("[style]").forEach(function (n) { n.style.removeProperty("--fit"); });
    root.setAttribute("data-theme", "light"); root.removeAttribute("style");
    if (opt.prepare) opt.prepare(root);
    var imgs = Array.prototype.slice.call(root.querySelectorAll("img[src]")).filter(function (n) { return !/^data:/.test(n.getAttribute("src")); });
    return Promise.all([styles(), Promise.all(imgs.map(function (n) { return dataUrl(new URL(n.getAttribute("src"), document.baseURI).href).then(function (u) { n.setAttribute("src", u); }, function () { n.remove(); }); })), document.fonts ? document.fonts.ready : null]).then(function (r) {
      var st = document.createElement("style");
      st.textContent = r[0] + "\nhtml,body{height:auto!important;min-height:0!important;overflow:visible!important;background:#fff!important;margin:0!important}" + (opt.css || "");
      (root.querySelector("head") || root).appendChild(st);
      var xml = new XMLSerializer().serializeToString(root);
      var svg = function (h) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + h + '"><foreignObject x="0" y="0" width="' + W + '" height="' + h + '">' + xml + "</foreignObject></svg>"; };
      /* первый проход — мелко, чтобы узнать высоту документа; второй — начисто */
      return load(svg(HMAX)).then(function (im) {
        var c0 = document.createElement("canvas"); c0.width = Math.round(W / 2); c0.height = Math.round(HMAX / 2);
        var x0 = c0.getContext("2d", { willReadFrequently: true }); x0.fillStyle = "#fff"; x0.fillRect(0, 0, c0.width, c0.height); x0.drawImage(im, 0, 0, c0.width, c0.height);
        var h = Math.min(HMAX, (lastRow(x0, c0.width, c0.height) + 1) * 2 + 6);
        return load(svg(h)).then(function (im2) {
          var cv = document.createElement("canvas"); cv.width = W * 2; cv.height = h * 2;
          var cx = cv.getContext("2d", { willReadFrequently: true }); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im2, 0, 0, cv.width, cv.height);
          return cv;
        });
      });
    });
  }
  function save(name, opt) {
    opt = opt || {};
    return Promise.all([import(new URL("partner/jspdf.es.min-4X5GC7H6.js", BASE).href), picture(opt)]).then(function (m) {
      var JsPDF = m[0].jsPDF, cv = m[1], pad = opt.pad || 0, k = cv.width / (A4W - 2 * pad), ctx = cv.getContext("2d", { willReadFrequently: true });
      var pdf = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
      /* Документ чуть длиннее листа (до 15 %) — уменьшаем и оставляем на одной странице; длиннее — делим на страницы. */
      var over = cv.height / ((A4H - 2 * pad) * k), one = over <= 1.15, vm = pad || 8, y = 0, n = 0;
      if (one) { var sc = Math.min(1, 1 / over), w1 = (A4W - 2 * pad) * sc; pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", pad + (A4W - 2 * pad - w1) / 2, pad, w1, cv.height / k * sc); y = cv.height; n = 1; }
      while (y < cv.height) {
        var top = n === 0 ? pad : vm, room = Math.floor((A4H - top - vm) * k), end = Math.min(cv.height, y + room);
        if (end < cv.height) end = cutRow(ctx, cv.width, y + Math.floor(room * 0.6), end);
        var part = document.createElement("canvas"); part.width = cv.width; part.height = end - y;
        var pc = part.getContext("2d"); pc.fillStyle = "#fff"; pc.fillRect(0, 0, part.width, part.height); pc.drawImage(cv, 0, y, cv.width, end - y, 0, 0, cv.width, end - y);
        if (n) pdf.addPage();
        pdf.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", pad, top, A4W - 2 * pad, (end - y) / k);
        y = end; n++;
      }
      var blob = pdf.output("blob"), file = new File([blob], (name || "Документ") + ".pdf", { type: "application/pdf" });
      /* «Отправить PDF»: файл уходит в системный выбор приложений. Если устройство или браузер не дали открыть выбор, файл скачивается. */
      if (opt.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: name || "Документ" }).then(function () { return n; }, function (err) { if (err && err.name === "AbortError") return n; return download(blob, name).then(function () { return n; }); });
      }
      return download(blob, name).then(function () { return n; });
    });
  }
  function download(blob, name) {
    return new Promise(function (ok) {
      var a = document.createElement("a"), url = URL.createObjectURL(blob);
      a.href = url; a.download = (name || "Документ") + ".pdf"; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      ok();
    });
  }
  function run(share) {
    var t = window.rcDocPdf.target ? window.rcDocPdf.target() : null;
    if (t && share) t = Object.assign({}, t, { share: true });
    if (!t || busy) return Promise.resolve(false);
    busy = true;
    var done = function (ok) { busy = false; if (window.parent !== window) window.parent.postMessage({ rcDocView: "pdf-done", ok: ok }, "*"); return ok; };
    return save(t.name, t).then(function () { return done(true); }, function (e) { console.error("PDF не сформирован", e); return done(false); });
  }
  window.addEventListener("message", function (e) { if (e.source === window.parent && e.data && e.data.rcDocView === "pdf") run(!!e.data.share); });
  window.rcDocPdf = { save: save, run: run, target: null };
})();
