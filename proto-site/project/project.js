const root = document.documentElement;
const pref = matchMedia("(prefers-color-scheme: dark)");
const themeBtn = document.querySelector("[data-testid=button-theme]");
let manual = false;
const setTheme = (d) => { root.dataset.theme = d ? "dark" : "light"; themeBtn.setAttribute("aria-label", d ? "Включить светлую тему" : "Включить тёмную тему"); themeBtn.setAttribute("aria-pressed", String(d)); };
setTheme(pref.matches);
pref.addEventListener("change", ({ matches }) => { if (!manual) setTheme(matches); });
themeBtn.addEventListener("click", () => { manual = true; setTheme(root.dataset.theme !== "dark"); });

const $ = (s) => document.querySelector(s);
const view = $("#pj-view");
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const I = {
  ok: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
  msg: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/></svg>',
  img: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>'
};
const rub = (n) => new Intl.NumberFormat("ru-RU").format(n).replace(/\u00a0/g, " ") + " ₽";
const STATES = ["review", "accepted", "returned", "revoked"];
const q = new URLSearchParams(location.search).get("state");
let state = STATES.includes(q) ? q : "review";
let ask = "Розетка в спальне стоит не по плану: сдвинуть на 40 см вправо.";
let asking = false, err = "";
let extra = "sent"; // sent | ok | no
const BASE = 1536000, EXTRA = 4500;

const steps = () => {
  const names = ["Диагностика", "Планирование", "Демонтаж", "Конструктив", "Инженерия", "Черновая отделка", "Чистовая отделка", "Оборудование", "Приёмка"];
  const done = state === "accepted" ? 5 : 4;
  return names.map((n, i) => `<div class="pj-step ${i < done ? "is-done" : i === done ? "is-now" : ""}"><span class="pj-dot">${i < done ? "✓" : i + 1}</span><span>${n}</span><span>${i < done ? "принят" : i === done ? (state === "review" ? "ждёт вашего ответа" : state === "returned" ? "возвращён исполнителю" : "в работе") : ""}</span></div>`).join("");
};
const photos = () => ["Разводка проводки до штукатурки", "Щиток, подписанные линии", "Трубы водоснабжения под давлением", "Коллектор в шкафу"].map((t, i) => `<figure class="pj-photo"><div>${I.img}</div><figcaption>${t}<small>0${i + 3}.12.2026</small></figcaption></figure>`).join("");

function stageCard() {
  const head = `<h2>Этап «Инженерия»</h2>`;
  if (state === "review") return `<section class="pj-card" data-testid="pj-stage"><span class="pj-badge">${I.msg.replace('width="20" height="20"', 'width="14" height="14"')} Ждёт вашего ответа</span>${head}<p>Игорь Волков сдал этап 08.12.2026: выполнено 23 задачи из 23. Посмотрите фото и расходы ниже и примите этап или верните его с замечаниями.</p>
    <div class="pj-photos">${photos()}</div>
    <div class="pj-list"><div class="pj-row"><div><b>Кабель ВВГнг-LS, 290 м</b><small>Материалы · 05.12.2026 · чек приложен</small></div><span class="pj-sum">${rub(11990)}</span></div><div class="pj-row"><div><b>Автоматы, УЗО, щиток</b><small>Материалы · 06.12.2026 · чек приложен</small></div><span class="pj-sum">${rub(9300)}</span></div></div>
    <p>Показаны только фото и расходы, которые исполнитель отметил для вас. Договор и оплата — напрямую с исполнителем.</p>
    ${asking ? `<label class="pj-field">Что нужно исправить<textarea id="pj-ask" maxlength="300" placeholder="Например: розетка в спальне не там, где договаривались"></textarea></label><p class="kp-err" role="alert" ${err ? "" : "hidden"}>${esc(err)}</p><div class="pj-actions"><button type="button" class="pj-btn primary" data-act="send-return" data-testid="pj-send-return">Отправить замечания</button><button type="button" class="pj-btn" data-act="cancel">Отмена</button></div>`
      : `<div class="pj-actions"><button type="button" class="pj-btn primary" data-act="accept" data-testid="pj-accept">${I.ok} Принять этап</button><button type="button" class="pj-btn" data-act="return" data-testid="pj-return">Вернуть с замечаниями</button></div>`}</section>`;
  if (state === "accepted") return `<section class="pj-card" data-testid="pj-stage"><div class="pj-note is-ok">${I.ok}<span><strong>Вы приняли этап «Инженерия» 09.12.2026.</strong> Исполнитель получил ответ и переходит к следующему этапу — «Черновая отделка».</span></div><div class="pj-actions"><button type="button" class="pj-btn" data-act="return">Передумали? Вернуть с замечаниями</button></div></section>`;
  return `<section class="pj-card" data-testid="pj-stage"><div class="pj-note">${I.msg}<span><strong>Вы вернули этап «Инженерия» с замечаниями:</strong> «${esc(ask)}»<br>Исполнитель исправит и сдаст этап снова. Вы получите уведомление.</span></div><div class="pj-actions"><button type="button" class="pj-btn primary" data-act="accept">${I.ok} Всё же принять этап</button></div></section>`;
}
function extraCard() {
  const total = BASE + (extra === "ok" ? EXTRA : 0);
  const status = extra === "ok" ? '<span class="pj-badge is-ok">Согласовано</span>' : extra === "no" ? '<span class="pj-badge">Отклонено</span>' : '<span class="pj-badge">Ждёт вашего ответа</span>';
  return `<section class="pj-card" data-testid="pj-extra"><h2>Дополнительная работа</h2><p>Работы, которых не было в согласованном предложении. Они войдут в стоимость только после вашего согласия.</p>
    <div class="pj-row"><div><b>Дополнительная розетка на кухне</b><small>Предложил исполнитель 07.12.2026 · этап «Инженерия»</small></div><span class="pj-sum">${rub(EXTRA)}</span></div>
    ${status}
    ${extra === "sent" ? `<div class="pj-actions"><button type="button" class="pj-btn primary sm" data-act="extra-ok" data-testid="pj-extra-ok">Согласовать</button><button type="button" class="pj-btn sm" data-act="extra-no" data-testid="pj-extra-no">Отклонить</button></div>` : `<div class="pj-actions"><button type="button" class="pj-btn sm" data-act="extra-undo">Изменить ответ</button></div>`}
    <div class="pj-total"><div><span>По согласованному предложению</span><span>${rub(BASE)}</span></div><div><span>Дополнительные работы</span><span>${extra === "ok" ? "+ " + rub(EXTRA) : "—"}</span></div><div class="is-sum"><span>Итого</span><span>${rub(total)}</span></div></div></section>`;
}
function render() {
  document.querySelectorAll(".kp-demo [data-state]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.state === state)));
  history.replaceState(null, "", `?state=${state}`);
  if (state === "revoked") { view.innerHTML = `<section class="kp-gone" data-testid="pj-revoked"><h1>Ссылка больше не работает</h1><p>Исполнитель отозвал эту ссылку. Если вы ждали отчёт о ремонте, попросите у исполнителя новую.</p></section>`; return; }
  const done = state === "accepted" ? 5 : 4, pct = state === "accepted" ? 58 : 52;
  view.innerHTML = `<div class="pj-head"><h1>Ход ремонта</h1><p>Исполнитель Игорь Волков делится с вами ходом работ. Регистрация не нужна: вы видите этапы, фото и расходы, которые он открыл для вас.</p></div>
  <section class="pj-card" data-testid="pj-summary"><div class="pj-hero"><div><h2>Квартира 64 м² · ЖК «Аврора»</h2><small>Краснодар · исполнитель Игорь Волков</small></div><div class="pj-ring" style="--p:${pct}" role="img" aria-label="Готово ${pct} %"><span>${pct}%</span></div></div>
    <div class="pj-kpis"><div><small>Этапы</small><strong>${done} из 9</strong></div><div><small>Задачи</small><strong>${state === "accepted" ? 60 : 37} из 100</strong></div><div><small>Срок</small><strong>до 28.02.2027</strong></div></div></section>
  ${stageCard()}${extraCard()}
  <section class="pj-card" data-testid="pj-steps"><h2>Все этапы</h2><div class="pj-steps">${steps()}</div></section>`;
}
document.addEventListener("click", (e) => {
  const s = e.target.closest("[data-state]"); if (s) { state = s.dataset.state; asking = false; err = ""; render(); window.scrollTo(0, 0); return; }
  const a = e.target.closest("[data-act]"); if (!a) return;
  const act = a.dataset.act;
  if (act === "accept") { state = "accepted"; asking = false; }
  if (act === "return") { state = "review"; asking = true; err = ""; }
  if (act === "cancel") { asking = false; err = ""; }
  if (act === "send-return") { const t = $("#pj-ask").value.trim(); if (!t) { err = "Напишите, что исправить: до 300 знаков."; render(); $("#pj-ask").focus(); return; } ask = t; state = "returned"; asking = false; err = ""; }
  if (act === "extra-ok") extra = "ok";
  if (act === "extra-no") extra = "no";
  if (act === "extra-undo") extra = "sent";
  render(); if (["accept", "send-return"].includes(act)) window.scrollTo(0, 0);
});
render();
