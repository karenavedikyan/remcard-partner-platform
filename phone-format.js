// Единый формат телефона для всего прототипа: +7 900 000 00 00 (Россия).
// Подключается обычным скриптом или import "../phone-format.js"; поля type="tel" и inputmode="tel" форматируются при вводе.
(function () {
  var w = typeof window !== "undefined" ? window : globalThis;
  if (w.rcPhone) return;
  var GROUPS = [3, 3, 2, 2];
  function national(raw) {
    var text = String(raw == null ? "" : raw).trim(), d = text.replace(/\D/g, "");
    if (text.charAt(0) === "+") return d.charAt(0) === "7" ? d.slice(1) : null; // другой код страны не трогаем
    if (d.length >= 11 && /^[78]/.test(d)) return d.slice(1);
    if (d.length === 10) return d;
    return /^[78]/.test(d) ? d.slice(1) : d;
  }
  function format(raw) {
    var text = String(raw == null ? "" : raw).replace(/[\s\u00a0]+/g, " ").trim();
    if (!text) return "";
    if (/[^\d\s()+.\-\u2010-\u2015\u2212]/.test(text)) return text; // буквы и прочее оставляем как ввели
    var nat = national(text);
    if (nat === null) return text;
    if (!nat && !/\d/.test(text)) return text === "+" ? "+" : "";
    nat = nat.slice(0, 10);
    var out = "+7", i = 0;
    GROUPS.forEach(function (n) { if (i < nat.length) { out += " " + nat.slice(i, i + n); i += n; } });
    return out;
  }
  function onInput(e) {
    var el = e.target;
    if (!el || el.tagName !== "INPUT" || !(el.type === "tel" || el.getAttribute("inputmode") === "tel")) return;
    var old = el.value, next = format(old);
    if (next === old) return;
    var pos = el.selectionStart == null ? old.length : el.selectionStart;
    var after = old.slice(pos).replace(/\D/g, "").length; // сколько цифр справа от курсора
    el.value = next;
    var at = next.length;
    if (after) { var seen = 0; for (at = next.length; at > 0 && seen < after; at--) if (/\d/.test(next.charAt(at - 1))) seen++; }
    try { el.setSelectionRange(at, at); } catch (err) { /* тип поля без выделения */ }
  }
  w.rcPhone = { format: format };
  if (typeof document !== "undefined") document.addEventListener("input", onInput, true);
})();
