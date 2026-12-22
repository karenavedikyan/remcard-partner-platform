// Общий блок «Ссылка для передачи»: подписанная карточка ссылки (что внутри) и две кнопки — «Скопировать» и «Поделиться».
// Один компонент для всех передач: заказ прорабу, страница клиенту и т. д.
//   rcShare.html({ title, sub, url, text, id })  — разметка блока
//     title — что внутри ссылки, sub — пояснение, url — сама ссылка, text — готовое сообщение со ссылкой (его получает получатель).
//   «Скопировать» кладёт в буфер сообщение целиком: подпись и ссылку; «Поделиться» открывает системный выбор приложений
//   (если устройство его даёт, иначе кнопки нет). Если буфер недоступен, ссылка выделяется для Ctrl+C.
(function () {
  var w = typeof window !== "undefined" ? window : globalThis;
  if (w.rcShare || typeof document === "undefined") return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var LINK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.7-1.7"/></svg>';
  var CSS = ".rc-share{display:grid;gap:var(--s3,12px);padding:var(--s4,16px);border:1px solid var(--line,#e5e5df);border-radius:var(--radius,14px);background:var(--surface,transparent)}" +
    ".rc-share__card{display:flex;gap:var(--s3,12px);align-items:flex-start;min-width:0}" +
    ".rc-share__ic{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--accent-soft,rgba(193,43,47,.12));color:var(--accent,#c12b2f)}.rc-share__ic svg{width:20px;height:20px}" +
    ".rc-share__t{display:grid;gap:2px;min-width:0}.rc-share__t b{font-size:var(--text-sm,14px);line-height:1.3}.rc-share__t small{color:var(--muted,#6c706a);font-size:var(--text-xs,12px);line-height:1.4}" +
    ".rc-share__u{margin-top:2px;font-size:var(--text-xs,12px);color:var(--accent,#c12b2f);font-weight:700;overflow-wrap:anywhere;user-select:all}" +
    ".rc-share__row{display:flex;flex-wrap:wrap;gap:var(--s2,8px)}.rc-share__row .btn{flex:1 1 140px}";
  var seq = 0;
  function html(o) {
    if (!document.getElementById("rcShareCss")) { var st = document.createElement("style"); st.id = "rcShareCss"; st.textContent = CSS; document.head.appendChild(st); }
    var id = o.id || "share-" + (++seq), shown = String(o.url || "").replace(/^https?:\/\//, "");
    return '<div class="rc-share" data-rc-share data-testid="' + esc(id) + '" data-rc-url="' + esc(o.url) + '" data-rc-text="' + esc(o.text) + '" data-rc-title="' + esc(o.title) + '">' +
      '<div class="rc-share__card"><span class="rc-share__ic">' + LINK + '</span><span class="rc-share__t"><b>' + esc(o.title) + "</b>" + (o.sub ? "<small>" + esc(o.sub) + "</small>" : "") + '<span class="rc-share__u" data-rc-shown>' + esc(shown) + "</span></span></div>" +
      '<div class="rc-share__row"><button type="button" class="btn primary" data-rc-copy data-testid="' + esc(id) + '-copy">Скопировать</button>' +
      (w.navigator && w.navigator.share ? '<button type="button" class="btn" data-rc-send data-testid="' + esc(id) + '-send">Поделиться</button>' : "") + "</div></div>";
  }
  function label(b, text) { var t = b.getAttribute("data-rc-label") || b.textContent; b.setAttribute("data-rc-label", t); b.textContent = text; clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = t; }, 2200); }
  function pick(el) { var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var box = t.closest("[data-rc-share]"); if (!box) return;
    var text = box.getAttribute("data-rc-text"), url = box.getAttribute("data-rc-url");
    if (t.closest("[data-rc-copy]")) {
      var b = t.closest("[data-rc-copy]");
      Promise.resolve().then(function () { return navigator.clipboard.writeText(text); }).then(function () { label(b, "Скопировано"); box.dispatchEvent(new CustomEvent("rc-share", { bubbles: true, detail: { kind: "copy" } })); }, function () { pick(box.querySelector("[data-rc-shown]")); label(b, "Ссылка выделена: Ctrl+C"); });
    } else if (t.closest("[data-rc-send]")) {
      navigator.share({ title: box.getAttribute("data-rc-title"), text: text, url: url }).then(function () { box.dispatchEvent(new CustomEvent("rc-share", { bubbles: true, detail: { kind: "share" } })); }, function () { /* окно закрыли */ });
    }
  });
  w.rcShare = { html: html };
})();
