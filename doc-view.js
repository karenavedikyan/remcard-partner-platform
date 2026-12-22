// Общий просмотр документов прототипа: документ открывается поверх экрана, одна кнопка «Скачать PDF», закрытие возвращает туда же.
// Подключается обычным скриптом или import "../doc-view.js". Использование: <a href="…" data-doc-view="Название документа">;
// для страницы без файла (например, страница клиента) — ещё data-doc-nopdf: кнопки «Скачать PDF» не будет.
(function () {
  var w = typeof window !== "undefined" ? window : globalThis;
  if (w.rcDocView || typeof document === "undefined") return;
  var CSS = ".rc-docv{position:fixed;inset:0;z-index:10050;display:flex;flex-direction:column;align-items:center;gap:10px;padding:12px;background:rgba(20,20,20,.78);font-family:Manrope,system-ui,sans-serif}" +
    ".rc-docv__bar{width:100%;max-width:900px;display:flex;align-items:center;gap:8px}" +
    ".rc-docv__t{flex:1 1 auto;min-width:0;color:#fff;font-size:16px;font-weight:700;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".rc-docv__b{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border:0;border-radius:12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}" +
    ".rc-docv__b--pdf{background:#c4292f;color:#fff}.rc-docv__b--pdf:disabled{opacity:.75;cursor:progress}.rc-docv__b--pdf:hover{background:#a82228}" +
    ".rc-docv__b--x,.rc-docv__b--sh{width:44px;padding:0;background:#fff;color:#252923}.rc-docv__b--sh:disabled{opacity:.6;cursor:progress}" +
    ".rc-docv__b:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
    ".rc-docv__b svg{width:18px;height:18px;flex:none}" +
    ".rc-docv__f{flex:1 1 auto;width:100%;max-width:900px;border:0;border-radius:12px;background:#e9e7e2}";
  var DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
  var SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
  /* «Отправить PDF» (системный выбор приложений с файлом) показываем только там, где устройство умеет делиться файлами. */
  var CANFILE = false; try { CANFILE = !!(navigator.canShare && navigator.canShare({ files: [new File(["x"], "a.pdf", { type: "application/pdf" })] })); } catch (e) {}
  var X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var opener = null;
  function close() {
    var ov = document.getElementById("rcDocView"); if (!ov) return;
    ov.remove(); document.documentElement.style.overflow = "";
    if (opener && opener.isConnected) { try { opener.focus({ preventScroll: true }); } catch (e) { /* фокус не обязателен */ } }
    opener = null;
  }
  function open(href, title, from, noPdf) {
    close();
    if (!document.getElementById("rcDocViewCss")) { var st = document.createElement("style"); st.id = "rcDocViewCss"; st.textContent = CSS; document.head.appendChild(st); }
    var u = new URL(href, document.baseURI || location.href); u.searchParams.set("framed", "1");
    var ov = document.createElement("div"); ov.id = "rcDocView"; ov.className = "rc-docv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", title || "Документ"); ov.setAttribute("data-testid", "doc-view");
    ov.innerHTML = '<div class="rc-docv__bar"><b class="rc-docv__t" data-testid="doc-view-title"></b><button type="button" class="rc-docv__b rc-docv__b--pdf" data-docv="pdf" data-testid="doc-view-pdf">' + DOWN + '<span>Скачать PDF</span></button>' + (CANFILE ? '<button type="button" class="rc-docv__b rc-docv__b--sh" data-docv="share" aria-label="Отправить PDF" title="Отправить PDF" data-testid="doc-view-share">' + SHARE + '</button>' : '') + '<button type="button" class="rc-docv__b rc-docv__b--x" data-docv="close" aria-label="Закрыть документ" data-testid="doc-view-close">' + X + '</button></div><iframe class="rc-docv__f" data-testid="doc-view-frame"></iframe>';
    ov.querySelector(".rc-docv__t").textContent = title || "Документ";
    var fr = ov.querySelector("iframe"); fr.title = title || "Документ";
    /* Документ грузится как текст и вставляется во фрейм целиком (srcdoc), а не отдельным переходом: на публикации и в предпросмотре
       вложенные переходы отклоняются. Адрес страницы (параметры и #данные) передаётся ей через window.__rcDocParams. */
    var pure = new URL(u.href); pure.search = ""; pure.hash = "";
    fetch(pure.href).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (html) {
      if (!document.getElementById("rcDocView") || ov !== document.getElementById("rcDocView")) return;
      var head = '<base href="' + pure.href + '"><script>window.__rcDocParams=' + JSON.stringify({ search: u.search, hash: u.hash }).replace(/</g, "\\u003c") + ';<\/script>';
      html = html.replace(/<script[^>]*prototype-numbering[^>]*><\/script>/g, "").replace(/<head[^>]*>/i, function (m) { return m + head; });
      fr.srcdoc = html;
    }).catch(function () { fr.srcdoc = '<body style="font:16px system-ui;padding:24px;color:#252923">Документ не загрузился. Закройте окно и откройте его снова.</body>'; });
    opener = from || document.activeElement;
    (document.querySelector("dialog[open]") || document.body).appendChild(ov); document.documentElement.style.overflow = "hidden"; /* из открытого диалога: внутрь него, иначе окно за модальным диалогом недоступно для нажатий */
    if (noPdf) ov.querySelector('[data-docv="pdf"]').remove(); /* страница, а не документ: скачивать нечего */
    ov.querySelector(noPdf ? '[data-docv="close"]' : '[data-docv="pdf"]').focus({ preventScroll: true });
  }
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var act = t.closest("[data-docv]");
    if (act) { var kind = act.getAttribute("data-docv"); if (kind === "close") return close(); var f = document.querySelector("#rcDocView iframe"), pb = document.querySelector('#rcDocView [data-docv="pdf"]'), sb = document.querySelector('#rcDocView [data-docv="share"]'); if (f && f.contentWindow && !pb.disabled) { pb.disabled = true; if (sb) sb.disabled = true; pb.querySelector("span").textContent = "Готовим PDF…"; f.contentWindow.postMessage({ rcDocView: "pdf", share: kind === "share" }, "*"); } /* файл формирует сам документ (doc-pdf.js): страницы на публикации изолированы друг от друга */ return; }
    var a = t.closest("a[data-doc-view]");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); open(a.href, a.getAttribute("data-doc-view"), a, a.hasAttribute("data-doc-nopdf"));
  });
  window.addEventListener("message", function (e) {
    var f = document.querySelector("#rcDocView iframe"), b = document.querySelector('#rcDocView [data-docv="pdf"]');
    if (!f || !b || e.source !== f.contentWindow || !e.data || e.data.rcDocView !== "pdf-done") return;
    b.disabled = false; var sh = document.querySelector('#rcDocView [data-docv="share"]'); if (sh) sh.disabled = false; b.querySelector("span").textContent = e.data.ok ? "Скачать PDF" : "Не получилось. Повторить";
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.getElementById("rcDocView")) { e.stopPropagation(); e.preventDefault(); close(); } }, true);
  w.rcDocView = { open: open, close: close };
})();
