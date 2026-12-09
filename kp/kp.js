const root = document.documentElement;
const preference = matchMedia("(prefers-color-scheme: dark)");
const themeButton = document.querySelector("[data-testid=button-theme]");
let manualTheme = false;
function setTheme(dark) {
  root.dataset.theme = dark ? "dark" : "light";
  themeButton.setAttribute("aria-label", dark ? "Включить светлую тему" : "Включить тёмную тему");
  themeButton.setAttribute("aria-pressed", String(dark));
}
setTheme(preference.matches);
preference.addEventListener("change", ({ matches }) => { if (!manualTheme) setTheme(matches); });
themeButton.addEventListener("click", () => { manualTheme = true; setTheme(root.dataset.theme !== "dark"); });

const $ = (s, r = document) => r.querySelector(s);
const view = $("#kp-view");
const ICON = {
  check: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.5"/></svg>',
  msg: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/></svg>',
  warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 10v4.5M12 17.5v.01"/></svg>',
  down: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
};
const params = new URLSearchParams(location.search);
const STATES = ["open", "approved", "changes", "old", "expired", "revoked"];
let state = STATES.includes(params.get("state")) ? params.get("state") : "open";
let ask = "Хотелось бы уложиться в 1,0 млн ₽ и начать с 15 декабря.";
let okDate = "08.12.2026";
let err = "";
let editing = false;

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const sheet = (withStamp, old) => {
  let h = $("#kp-sheet").innerHTML;
  h = h.replace("<!--STAMP-->", withStamp ? $("#kp-stamp").innerHTML.replace(/\d\d\.\d\d\.\d{4}/, okDate) : "");
  return `<div class="kp-sheet ${old ? "is-old" : ""}" data-testid="kp-sheet">${old ? '<span class="kp-ribbon">Устарело</span>' : ""}${h}</div>`;
};
const tools = `<div class="kp-tools"><button type="button" class="kp-btn" data-act="print" data-testid="kp-print">${ICON.down} Скачать PDF</button></div>`;
const askBox = (label) => `<label class="kp-field">Что изменить<textarea id="kp-ask" maxlength="300" placeholder="Например: уложиться в 2,5 млн ₽">${esc(editing || state === "open" ? "" : "")}</textarea></label>
  <p class="kp-err" role="alert" ${err ? "" : "hidden"}>${esc(err)}</p>
  <div class="kp-actions"><button type="button" class="kp-btn" data-act="ask" data-testid="kp-ask">${label}</button></div>`;
const terms = () => $("#kp-terms-t").innerHTML;

function render() {
  document.querySelectorAll(".kp-demo [data-state]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.state === state)));
  history.replaceState(null, "", `?state=${state}`);
  const head = `<div class="kp-head"><h1>Коммерческое предложение</h1><p>Вам прислал предложение исполнитель Игорь Волков. Регистрация не нужна: ответить можно прямо здесь.</p></div>`;
  if (state === "revoked") {
    view.innerHTML = `<section class="kp-gone" data-testid="kp-revoked"><h1>Ссылка больше не работает</h1><p>Исполнитель отозвал эту ссылку. Если вы ждали предложение, свяжитесь с ним напрямую и попросите прислать новую ссылку.</p><a class="kp-btn" href="../index.html">На главную RemCard</a></section>`;
    return;
  }
  if (state === "expired") {
    view.innerHTML = `<section class="kp-gone" data-testid="kp-expired"><h1>Срок действия предложения истёк</h1><p>Предложение действовало до 20.11.2026. Цены и сроки за это время могли измениться. Попросите исполнителя прислать новое.</p><div class="kp-contact"><b>Игорь Волков</b><span>+7 918 222-33-44</span></div></section>`;
    return;
  }
  if (state === "old") {
    view.innerHTML = `${head}<div class="kp-note" data-testid="kp-old">${ICON.warn}<span><strong>Исполнитель обновил предложение.</strong> Эта версия устарела, ответить на неё нельзя. Откройте ссылку из нового сообщения или попросите исполнителя прислать её ещё раз.<br><small>Исполнитель: Игорь Волков · +7 918 222-33-44</small></span></div><br>${sheet(false, true)}${terms()}`;
    return;
  }
  let answer = "";
  if (state === "open") {
    answer = `<section class="kp-answer" data-testid="kp-answer"><h2>Ваш ответ</h2><p>Ответ увидит исполнитель. Договор и оплата — напрямую с ним, RemCard в расчётах не участвует.</p>
      <div class="kp-actions"><button type="button" class="kp-btn primary" data-act="ok" data-testid="kp-ok">${ICON.check} Согласовать</button></div>
      ${askBox("Запросить изменения")}</section>`;
  } else if (state === "approved") {
    answer = `<section class="kp-answer" data-testid="kp-answer"><div class="kp-note is-ok">${ICON.check}<span><strong>Вы согласовали предложение ${okDate}.</strong> Исполнитель получил ответ и свяжется с вами. «Согласовать» значит только, что вас в целом устраивает предложение; договор заключается отдельно.</span></div>
      ${editing ? askBox("Отправить запрос") : `<div class="kp-actions"><button type="button" class="kp-btn" data-act="edit">Передумали? Запросить изменения</button></div>`}</section>`;
  } else if (state === "changes") {
    answer = `<section class="kp-answer" data-testid="kp-answer"><div class="kp-note">${ICON.msg}<span><strong>Вы попросили изменить предложение:</strong> «${esc(ask)}»<br>Исполнитель получил запрос и пришлёт обновлённую ссылку.</span></div>
      <div class="kp-actions"><button type="button" class="kp-btn primary" data-act="ok">${ICON.check} Всё же согласовать</button></div></section>`;
  }
  view.innerHTML = `${head}${tools}${sheet(state === "approved", false)}${answer}${terms()}`;
}

document.addEventListener("click", (e) => {
  const st = e.target.closest("[data-state]"); if (st) { state = st.dataset.state; err = ""; editing = false; render(); window.scrollTo(0, 0); return; }
  if (e.target.closest(".kp-tools [data-act=print]")) { window.print(); return; }
  if (e.target.closest("[data-rt-action=offer-terms]")) { const d = $("#kp-terms"); d.open = true; d.scrollIntoView({ block: "start" }); return; }
  const a = e.target.closest("[data-act]"); if (!a) return;
  if (a.dataset.act === "ok") { state = "approved"; okDate = "08.12.2026"; editing = false; err = ""; render(); window.scrollTo(0, 0); }
  if (a.dataset.act === "edit") { editing = true; render(); $("#kp-ask")?.focus(); }
  if (a.dataset.act === "ask") {
    const t = $("#kp-ask").value.trim();
    if (!t) { err = "Напишите, что изменить: до 300 знаков."; render(); $("#kp-ask").focus(); return; }
    ask = t; state = "changes"; editing = false; err = ""; render(); window.scrollTo(0, 0);
  }
});
render();
