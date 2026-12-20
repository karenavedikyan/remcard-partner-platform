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
  clock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  img: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>'
};


/* wait — ведущий ещё собирает проект в мастере, ссылка уже выдана; cab — ссылку открыл человек, который вошёл в кабинет RemCard PROF;
   moved — он перенёс задачи в кабинет. see — что ведущий открыл этому мастеру («Что видит исполнитель»). */
const STATES = ["wait", "work", "cab", "moved", "sent", "revoked"];
const see = { cust: false, sum: false };
const q = new URLSearchParams(location.search).get("state");
let state = STATES.includes(q) ? q : "work";
const tasks = [
  { t: "Штробы под розетки в спальне", d: "до 10.12", done: true },
  { t: "Прокладка кабеля в гостиной", d: "до 11.12", done: true },
  { t: "Монтаж подрозетников, 18 шт.", d: "до 12.12", done: false },
  { t: "Установка щитка", d: "до 13.12", done: false },
  { t: "Маркировка линий в щитке", d: "до 13.12", done: false }
];
let photos = 1, comment = "", err = "";
const left = () => tasks.filter((x) => !x.done).length;
function work() {
  const l = left(), p = Math.round((tasks.length - l) / tasks.length * 100);
  return `<div class="pj-head"><h1>Мои задачи</h1><p>Игорь Волков поручил вам работы на этапе «Инженерия». Регистрация не нужна: отмечайте сделанное, прикладывайте фото и пишите комментарии.</p></div>
  ${state === "cab" ? `<section class="pj-card" data-testid="mw-cab"><div class="pj-note">${I.user}<span><strong>Вы вошли в RemCard PROF: Сергей Власов.</strong> Перенесите задачи в кабинет — проект появится в разделе «Проекты». Ссылка продолжит работать.</span></div><div class="pj-actions"><button type="button" class="pj-btn primary sm" data-act="to-cab" data-testid="mw-to-cab">Перенести в кабинет</button></div></section>` : ""}
  <section class="pj-card" data-testid="pj-summary"><div class="pj-hero"><div><h2>Сергей, электрик</h2><small>Квартира 64 м² · ЖК «Аврора» · этап «Инженерия» · срок до 13.12.2026</small><small class="mw-addr" data-testid="mw-addr">Адрес: Краснодар, ЖК «Аврора», корп. 2, кв. 64</small></div><div class="pj-ring" style="--p:${p}" role="img" aria-label="Готово ${p} %"><span>${p}%</span></div></div>
    <div class="pj-kpis"><div><small>Сделано</small><strong>${tasks.length - l} из ${tasks.length}</strong></div><div><small>Осталось</small><strong>${l}</strong></div><div><small>Фото</small><strong>${photos}</strong></div></div></section>
  ${see.cust || see.sum ? `<section class="pj-card" data-testid="mw-open"><h2>Открыл ведущий</h2><div class="pj-list">${see.cust ? `<div class="pj-row" data-testid="mw-cust"><div><b>Заказчик: Семён Рогов</b><small>+7 (918) 200-11-22</small></div></div>` : ""}${see.sum ? `<div class="pj-row" data-testid="mw-sum"><div><b>Вам за работу: 58 000 ₽</b><small>Сумму назначил Игорь Волков</small></div></div>` : ""}</div></section>` : ""}
  <section class="pj-card" data-testid="mw-tasks"><h2>Задачи</h2><div class="pj-list">${tasks.map((x, i) => `<label class="pj-row mw-task"><span class="mw-check"><input type="checkbox" data-task="${i}" ${x.done ? "checked" : ""} aria-label="Отметить: ${esc(x.t)}"></span><span class="mw-main"><b>${esc(x.t)}</b><small>${x.d}</small></span></label>`).join("")}</div></section>
  <section class="pj-card" data-testid="mw-photos"><h2>Фото работ</h2><p>Снимайте до закрытия стен: фото попадут в проект и в отчёт ведущего.</p><div class="pj-photos">${Array.from({ length: photos }, (_, i) => `<figure class="pj-photo"><div>${I.img}</div><figcaption>Фото ${i + 1}<small>09.12.2026</small></figcaption></figure>`).join("")}</div><div class="pj-actions"><button type="button" class="pj-btn sm" data-act="photo" data-testid="mw-photo">Добавить фото</button></div></section>
  <section class="pj-card" data-testid="mw-comment"><h2>Комментарий ведущему</h2><label class="pj-field">Что важно знать<textarea id="mw-text" maxlength="300" placeholder="Например: нужен ещё один автомат на 16 А">${esc(comment)}</textarea></label><p class="kp-err" role="alert" ${err ? "" : "hidden"}>${esc(err)}</p></section>
  <div class="pj-actions"><button type="button" class="pj-btn primary" data-act="submit" data-testid="mw-submit">${I.ok} Сообщить, что готово</button></div>
  <p class="pj-note">${I.msg}<span>Ведущий получит уведомление и проверит работы. Принять этап или вернуть его может только он.</span></p>`;
}
function sent() {
  return `<div class="pj-head"><h1>Мои задачи</h1></div><section class="pj-card" data-testid="mw-sent"><div class="pj-note is-ok">${I.ok}<span><strong>Вы сообщили ведущему, что работы готовы.</strong> Игорь Волков проверит их и ответит. Если появятся замечания, они придут сюда же, на эту страницу.</span></div>${comment ? `<div class="pj-row"><div><b>Ваш комментарий</b><small>${esc(comment)}</small></div></div>` : ""}<div class="pj-actions"><button type="button" class="pj-btn" data-act="back">Вернуться к задачам</button></div></section>`;
}
function wait() {
  return `<div class="pj-head"><h1>Мои задачи</h1></div><section class="pj-card" data-testid="mw-wait"><div class="pj-note">${I.clock}<span><strong>Игорь Волков готовит проект и поручит вам работы.</strong> Задачи появятся на этой странице, когда проект будет создан. Сохраните ссылку — она не изменится.</span></div></section>`;
}
function moved() {
  return `<div class="pj-head"><h1>Мои задачи</h1></div><section class="pj-card" data-testid="mw-moved"><div class="pj-note is-ok">${I.ok}<span><strong>Задачи перенесены в ваш кабинет.</strong> Проект — в разделе «Проекты», задачи — во вкладке «Мои задачи». По этой ссылке они тоже открываются.</span></div><div class="pj-actions"><a class="pj-btn primary" href="../partner/index.html?role=specialist&open=routes&dataset=demo&rt_view=tasks&proto_page=181" data-testid="mw-open-cab">Открыть кабинет</a><button type="button" class="pj-btn" data-act="back">Остаться здесь</button></div></section>`;
}
function render() {
  document.querySelectorAll(".kp-demo [data-state]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.state === (state === "moved" ? "cab" : state))));
  history.replaceState(null, "", `?state=${state}`);
  if (state === "revoked") { view.innerHTML = `<section class="kp-gone" data-testid="mw-revoked"><h1>Ссылка больше не работает</h1><p>Ведущий отозвал эту ссылку. Если вы продолжаете работать на объекте, попросите у него новую.</p></section>`; return; }
  document.querySelectorAll(".kp-demo [data-see]").forEach((b) => b.setAttribute("aria-pressed", String(see[b.dataset.see])));
  view.innerHTML = state === "sent" ? sent() : state === "wait" ? wait() : state === "moved" ? moved() : work();
}
document.addEventListener("change", (e) => { const c = e.target.closest("[data-task]"); if (!c) return; tasks[+c.dataset.task].done = c.checked; comment = $("#mw-text")?.value ?? comment; render(); });
document.addEventListener("click", (e) => {
  const s = e.target.closest("[data-state]"); if (s) { state = s.dataset.state; err = ""; render(); window.scrollTo(0, 0); return; }
  const v = e.target.closest("[data-see]"); if (v) { comment = $("#mw-text")?.value ?? comment; see[v.dataset.see] = !see[v.dataset.see]; render(); return; }
  const a = e.target.closest("[data-act]"); if (!a) return;
  comment = $("#mw-text")?.value ?? comment;
  if (a.dataset.act === "photo") photos += 1;
  if (a.dataset.act === "back") state = "work";
  if (a.dataset.act === "to-cab") state = "moved";
  if (a.dataset.act === "submit") { if (left()) { err = `Не отмечено задач: ${left()}. Отметьте их или напишите ведущему, почему они не сделаны.`; if (!comment.trim()) { render(); return; } } err = ""; state = "sent"; }
  render(); if (a.dataset.act === "submit" || a.dataset.act === "to-cab") window.scrollTo(0, 0);
});
render();
