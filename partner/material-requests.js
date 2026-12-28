/* Заявки на материалы от специалистов — сторона продавца. Специалист формирует заявку в разделе «Проекты» (partner/routes.js)
   и отправляет продавцам RemCard. Продавец получает её там же, где заявки клиентов с сайта: «Каталог» → «Заявки».
   В заявке нет цен: продавец указывает цену за единицу и наличие по каждой позиции, доставку и срок, затем отправляет ответ.
   Специалист сравнивает ответы и выбирает продавца. RemCard деньги не принимает: заказ и оплата — напрямую между ними.
   Все данные демонстрационные и живут в памяти страницы. */
const num = (n) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " ");
const rub = (n) => `${num(n)} ₽`;
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const posRu = (n) => `${n} ${plural(n, "позиция", "позиции", "позиций")}`;
const digits = (v, max = 7) => String(v ?? "").replace(/\D/g, "").slice(0, max);

/* Состояние заявки у продавца → код общего фильтра вкладки «Заявки». */
const MR = {
  new: ["Новая", "accent", "new"],
  replied: ["Ответ отправлен", "", "progress"],
  chosen: ["Вас выбрали", "good", "progress"],
  done: ["Выполнена", "good", "done"],
  declined: ["Отказ", "", "declined"],
};
const DAYS = [["0", "сегодня"], ["1", "завтра"], ["2", "через 2 дня"], ["3", "через 3 дня"], ["5", "через 5 дней"], ["7", "через неделю"]];
const STOCK = [["yes", "В наличии"], ["sub", "Замена"], ["no", "Нет"]];
const DECLINE = ["Нет таких товаров", "Не успеем к сроку", "Не доставляем по этому адресу", "Другая причина"];
const DEMO_PRICES = [6900, 6700, 2450, 390, 1150, 280, 310];

export const isMr = (o) => o?.kind === "mr";
const setState = (o, code) => { o.mr = code; o.status = MR[code][2]; };
const blankDraft = (o) => ({ lines: o.rows.map(() => ({ price: "", stock: "yes", sub: "" })), delivery: "", days: "1", note: "" });
const delivery = (o) => o.get === "delivery";
const dayText = (v) => (DAYS.find(([k]) => k === String(v)) || DAYS[1])[1];

export function seedMaterialRequests() {
  const rows = [
    ["Двери межкомнатные", "Дверное полотно 800 × 2000 мм, белое", 3, "шт"],
    ["Двери межкомнатные", "Дверное полотно 700 × 2000 мм, белое", 1, "шт"],
    ["Двери межкомнатные", "Коробка дверная телескопическая", 4, "компл."],
    ["Двери межкомнатные", "Наличник телескопический 70 мм", 20, "шт"],
    ["Двери межкомнатные", "Ручка дверная на розетке, чёрная", 4, "шт"],
    ["Двери межкомнатные", "Петля врезная универсальная", 8, "шт"],
    ["Полы и плинтус", "Плинтус МДФ 80 мм, белый", 46, "м"],
  ].map(([group, name, qty, unit]) => ({ group, name, qty, unit }));
  const o = {
    id: "zm031", num: "ЗМ-031", kind: "mr", date: "сегодня, 10:20", from: "Игорь Волков", about: "Специалист по ремонту", phone: "+7 918 222 33 44",
    object: "Квартира 64 м²", stage: "Чистовая отделка", need: "12.12.2026", get: "delivery", address: "Краснодар, ул. Красная, 176",
    comment: "Нужен счёт на ИП. Подъём на 8 этаж, лифт есть.", rows, items: [], sum: 0, chat: [], unread: 0, edit: false, miss: false,
    history: [["сегодня, 10:20", "Специалист отправил заявку из раздела «Проекты»"]],
  };
  setState(o, "new");
  o.draft = blankDraft(o);
  return [o];
}

/* Сумма по ответу: позиции «Нет» в итог не входят. */
function totals(o, r) {
  let goods = 0, ok = 0;
  o.rows.forEach((w, i) => { const l = r.lines[i]; if (l.stock === "no") return; ok += 1; goods += (Number(l.price) || 0) * w.qty; });
  const ship = delivery(o) ? Number(r.delivery) || 0 : 0;
  return { goods, ok, n: o.rows.length, ship, total: goods + ship };
}
const groupsOf = (o) => { const out = []; o.rows.forEach((w, i) => { (out.find((g) => g.title === w.group) || out[out.push({ title: w.group, list: [] }) - 1]).list.push([w, i]); }); return out; };
const pill = (o) => { const [label, tone] = MR[o.mr]; return `<span class="pill ${tone} pc-order-pill pc-order-pill--${o.status}" data-testid="pc-mr-status">${label}</span>`; };
const receive = (o) => `${delivery(o) ? "Доставка на объект" : "Самовывоз"} · нужно к ${esc(o.need)}`;

/* Карточка в общем списке «Заявки». */
export function mrCard(o, icon) {
  const sum = o.reply ? rub(totals(o, o.reply).total) : "";
  return `<article class="panel pc-order pc-mr-card ${o.fresh ? "is-fresh" : ""}" data-testid="pc-order-${esc(o.id)}">
        <div class="pc-order-head"><div><strong>Заявка на материалы № ${esc(o.num)}</strong><small>${esc(o.date)} · от специалиста RemCard</small></div>${pill(o)}</div>
        <div class="pc-order-body"><span class="pc-mr-ico">${icon("clipboard-list")}</span>
          <div class="pc-order-meta"><span><b>${esc(o.from)}</b> · ${esc(o.stage)}</span><span class="muted">${posRu(o.rows.length)} · ${receive(o)}</span></div>
          ${sum ? `<strong class="pc-order-sum">${sum}</strong>` : '<span class="pc-mr-wait">ждёт ваших цен</span>'}</div>
        <div class="row pc-order-actions"><button type="button" class="btn ${o.mr === "new" ? "primary" : ""}" data-pc-action="order:${esc(o.id)}">${o.mr === "new" ? "Открыть и ответить" : "Открыть"}</button></div>
      </article>`;
}

/* Форма ответа: цена за единицу и наличие по каждой позиции. Сумма строки и итог считаются на месте. */
function form(o, icon) {
  const d = o.draft, t = totals(o, d);
  const row = ([w, i]) => { const l = d.lines[i], off = l.stock === "no", bad = o.miss && !off && !(Number(l.price) > 0);
    return `<div class="pc-mr-row${off ? " is-off" : ""}${bad ? " is-miss" : ""}" data-pc-mr-row="${i}">
      <div class="pc-mr-name"><strong>${esc(w.name)}</strong><small>${num(w.qty)} ${esc(w.unit)}</small></div>
      <label class="pc-mr-price"><span>Цена за ${esc(w.unit)}, ₽</span><input type="text" inputmode="numeric" maxlength="9" data-pc-mr="price:${i}" data-testid="pc-mr-price-${i}" value="${esc(l.price)}" placeholder="0" ${off ? "disabled" : ""}></label>
      <label class="pc-mr-stock"><span>Наличие</span><select data-pc-mr="stock:${i}" data-testid="pc-mr-stock-${i}">${STOCK.map(([k, label]) => `<option value="${k}" ${l.stock === k ? "selected" : ""}>${label}</option>`).join("")}</select></label>
      <div class="pc-mr-sum"><span>Сумма</span><strong data-pc-mr-sum="${i}">${off ? "—" : Number(l.price) > 0 ? rub(Number(l.price) * w.qty) : "—"}</strong></div>
      ${l.stock === "sub" ? `<label class="pc-mr-sub"><span>Чем заменяете</span><input type="text" maxlength="80" data-pc-mr="sub:${i}" data-testid="pc-mr-sub-${i}" value="${esc(l.sub)}" placeholder="Например: та же модель, цвет «ясень»"></label>` : ""}
    </div>`; };
  return `<section class="panel stack pc-mr-form" data-testid="pc-mr-form">
      <div class="row between"><h3>Ваш ответ</h3><button type="button" class="linkbtn" data-pc-action="mr-fill" data-testid="pc-mr-fill">Заполнить пример (демо)</button></div>
      <p class="small">Укажите цену за единицу и наличие. Сумму по количеству из заявки посчитаем сами.</p>
      ${groupsOf(o).map((g) => `<div class="pc-mr-group"><h4>${esc(g.title)}<small>${posRu(g.list.length)}</small></h4>${g.list.map(row).join("")}</div>`).join("")}
      <div class="pc-mr-terms">
        ${delivery(o) ? `<label class="field">Доставка на объект, ₽<input type="text" inputmode="numeric" maxlength="7" data-pc-mr="delivery" data-testid="pc-mr-delivery" value="${esc(d.delivery)}" placeholder="0 — бесплатно"></label>` : ""}
        <label class="field">${delivery(o) ? "Привезёте" : "Можно забрать"}<select data-pc-mr="days" data-testid="pc-mr-days">${DAYS.map(([k, label]) => `<option value="${k}" ${String(d.days) === k ? "selected" : ""}>${label}</option>`).join("")}</select></label>
      </div>
      <label class="field">Комментарий специалисту<textarea rows="2" maxlength="300" data-pc-mr="note" data-testid="pc-mr-note" placeholder="Например: цена действует до конца недели">${esc(d.note)}</textarea></label>
      <div class="pc-total pc-mr-total"><span>Итого${delivery(o) ? " с доставкой" : ""}</span><strong data-pc-mr-total data-testid="pc-mr-total">${t.goods ? rub(t.total) : "—"}</strong></div>
      <div class="row pc-mr-actions"><button type="button" class="btn primary" data-pc-action="mr-send" data-testid="pc-mr-send">${icon("send")} ${o.edit ? "Отправить изменённый ответ" : "Отправить ответ"}</button>${o.edit ? '<button type="button" class="btn" data-pc-action="mr-cancel">Отмена</button>' : '<button type="button" class="btn" data-pc-action="mr-decline" data-testid="pc-mr-decline">Не можем поставить</button>'}</div>
      <p class="small">Заявка — запрос цен и наличия, а не заказ. Специалист сравнит ответы продавцов и подтвердит заказ у вас напрямую.</p>
    </section>`;
}

/* Отправленный ответ — только чтение. */
function sent(o, icon) {
  const r = o.reply, t = totals(o, r), open = o.mr === "replied";
  const line = ([w, i]) => { const l = r.lines[i], off = l.stock === "no";
    return `<div class="pc-mr-line${off ? " is-off" : ""}"><div class="pc-mr-name"><strong>${esc(w.name)}</strong><small>${num(w.qty)} ${esc(w.unit)}${off ? "" : ` × ${rub(Number(l.price))}`}${l.stock === "sub" ? ` · замена${l.sub ? `: ${esc(l.sub)}` : ""}` : ""}</small></div><strong>${off ? "нет в наличии" : rub(Number(l.price) * w.qty)}</strong></div>`; };
  return `<section class="panel stack pc-mr-sent" data-testid="pc-mr-sent">
      <div class="row between"><h3>Ваш ответ</h3><span class="small">${esc(r.at)}</span></div>
      <div class="pc-mr-lines">${o.rows.map((w, i) => line([w, i])).join("")}</div>
      <dl class="pc-dl"><div><dt>В наличии</dt><dd>${t.ok} из ${t.n}</dd></div>${delivery(o) ? `<div><dt>Доставка</dt><dd>${t.ship ? rub(t.ship) : "бесплатно"}</dd></div>` : ""}<div><dt>${delivery(o) ? "Привезёте" : "Можно забрать"}</dt><dd>${dayText(r.days)}</dd></div>${r.note ? `<div><dt>Комментарий</dt><dd>${esc(r.note)}</dd></div>` : ""}</dl>
      <div class="pc-total pc-mr-total"><span>Итого${delivery(o) ? " с доставкой" : ""}</span><strong data-testid="pc-mr-total">${rub(t.total)}</strong></div>
      ${open ? `<div class="row pc-mr-actions"><button type="button" class="btn" data-pc-action="mr-edit" data-testid="pc-mr-edit">Изменить ответ</button><button type="button" class="linkbtn" data-pc-action="mr-demo-chosen" data-testid="pc-mr-demo-chosen">Показать: специалист выбрал вас (демо)</button></div>
      <p class="small">Специалист получил ответ в кабинете и в боте RemCard PROF. Когда он выберет продавца, статус заявки изменится.</p>` : ""}
    </section>`;
}

export function renderMaterialRequest(s, icon, o) {
  const t = o.reply ? totals(o, o.reply) : null;
  const banner = o.mr === "chosen" ? `<div class="pc-mr-banner" data-testid="pc-mr-chosen"><span class="pc-mr-ico">${icon("handshake")}</span><div><strong>${esc(o.from)} выбрал ваше предложение · ${rub(t.total)}</strong><small>Подтвердите заказ со специалистом: ${esc(o.phone)}. Оплату принимаете вы напрямую — RemCard деньги не принимает.</small></div><button type="button" class="btn primary" data-pc-action="mr-done" data-testid="pc-mr-done">${icon("check")} Отметить выполненной</button></div>` : "";
  const body = o.mr === "declined" ? "" : o.reply && !o.edit ? sent(o, icon) : form(o, icon);
  return `<div class="stack pc-section pc-mr" data-testid="pc-mr-view">
    <button type="button" class="linkbtn pc-back" data-pc-action="back" data-testid="pc-order-back">${icon("arrow-left")} ${esc(s.backLabel || "Ко всем заявкам")}</button>
    <section class="panel stack"><div class="pc-order-head"><div><h2>Заявка на материалы № ${esc(o.num)}</h2><small>${esc(o.date)} · от специалиста RemCard</small></div>${pill(o)}</div>
      ${o.mr === "declined" && o.reason ? `<p class="notice">Причина отказа: ${esc(o.reason)}</p>` : ""}</section>
    ${banner}
    <div class="pc-order-grid">
      <div class="stack">${body || `<section class="panel stack"><h3>Что просил специалист</h3><div class="pc-mr-lines">${o.rows.map((w) => `<div class="pc-mr-line"><div class="pc-mr-name"><strong>${esc(w.name)}</strong><small>${num(w.qty)} ${esc(w.unit)}</small></div></div>`).join("")}</div></section>`}</div>
      <div class="stack">
        <section class="panel stack" data-testid="pc-mr-from"><h3>Специалист</h3><p><strong>${esc(o.from)}</strong><br><span class="muted">${esc(o.about)}</span></p>
          <dl class="pc-dl"><div><dt>Объект</dt><dd>${esc(o.object)} · ${esc(o.stage)}</dd></div><div><dt>Нужно к</dt><dd>${esc(o.need)}</dd></div><div><dt>Получение</dt><dd>${delivery(o) ? "Доставка на объект" : "Самовывоз"}</dd></div>${delivery(o) ? `<div><dt>Адрес</dt><dd>${esc(o.address)}</dd></div>` : ""}<div><dt>Телефон</dt><dd>${esc(o.phone)}</dd></div>${o.comment ? `<div><dt>Комментарий</dt><dd>${esc(o.comment)}</dd></div>` : ""}</dl>
          <p class="small pc-next">${icon("info")}<span>Количество рассчитал специалист. Номер квартиры и время доставки он сообщит при заказе.</span></p></section>
        <section class="panel stack"><h3>История</h3><ol class="pc-history">${o.history.map(([when, text]) => `<li><span>${esc(when)}</span>${esc(text)}</li>`).join("")}</ol></section>
      </div>
    </div>
  </div>`;
}

/* Действия заявки на материалы. Возвращает true, если действие обработано. */
export function handleMrAction({ order: o, config, rerender, stamp }, kind) {
  if (!kind.startsWith("mr-")) return false;
  if (!isMr(o)) return true;
  if (kind === "mr-fill") {
    o.draft.lines = o.rows.map((_, i) => ({ price: String(DEMO_PRICES[i % DEMO_PRICES.length]), stock: i === 4 ? "sub" : "yes", sub: i === 4 ? "та же модель, цвет «графит»" : "" }));
    Object.assign(o.draft, { delivery: "600", days: "2", note: "Цена действует до конца недели. Счёт на ИП выставим." }); o.miss = false;
  }
  if (kind === "mr-send") {
    const d = o.draft, t = totals(o, d);
    if (!t.ok) { config.notify("Все позиции отмечены «Нет». Если поставить не можете — нажмите «Не можем поставить».", "info"); return true; }
    if (o.rows.some((_, i) => d.lines[i].stock !== "no" && !(Number(d.lines[i].price) > 0))) {
      o.miss = true; rerender(); config.notify("Укажите цену по каждой позиции или отметьте «Нет» в наличии.", "info");
      document.querySelector(".pc-mr-row.is-miss input")?.focus(); return true;
    }
    const again = !!o.reply;
    o.reply = { lines: d.lines.map((l) => ({ ...l })), delivery: d.delivery, days: d.days, note: d.note.trim(), at: stamp() };
    o.edit = false; o.miss = false; setState(o, "replied");
    o.history.push([stamp(), `${again ? "Ответ изменён" : "Ответ отправлен"}: ${rub(totals(o, o.reply).total)}`]);
    config.notify("Ответ отправлен. Специалист увидит его в заявке и в боте RemCard PROF (демо).");
    window.scrollTo({ top: 0 });
  }
  if (kind === "mr-edit" && o.mr === "replied") { o.edit = true; o.draft = { ...o.reply, lines: o.reply.lines.map((l) => ({ ...l })) }; }
  if (kind === "mr-cancel") { o.edit = false; o.miss = false; }
  if (kind === "mr-demo-chosen" && o.mr === "replied") { setState(o, "chosen"); o.history.push([stamp(), "Специалист выбрал ваше предложение"]); window.scrollTo({ top: 0 }); }
  if (kind === "mr-done" && o.mr === "chosen") { setState(o, "done"); o.history.push([stamp(), "Выполнена"]); config.notify("Заявка выполнена (демо)."); }
  if (kind === "mr-decline") {
    config.openDialog(`Заявка № ${o.num}: не можем поставить`, `<div class="stack" data-pc-mr-decline><p class="muted">Специалист увидит, что вы не участвуете, и причину.</p><label class="field">Причина<select name="reason">${DECLINE.map((x) => `<option>${esc(x)}</option>`).join("")}</select></label><div class="row"><button type="button" class="btn primary" data-pc-action="mr-decline-ok" data-testid="pc-mr-decline-ok">Отказаться</button><button type="button" class="btn" data-action="close-dialog">Отмена</button></div></div>`);
    return true;
  }
  if (kind === "mr-decline-ok") {
    o.reason = document.querySelector("[data-pc-mr-decline] select")?.value || DECLINE[0];
    setState(o, "declined"); o.history.push([stamp(), `Отказ: ${o.reason.toLowerCase()}`]);
    config.closeDialog(); config.notify("Заявка закрыта с отказом (демо).");
  }
  rerender();
  return true;
}

/* Поля ответа. Цена и доставка обновляют суммы на месте, без перерисовки: переход к следующему полю не сбивается. */
export function handleMrInput(e, { order: o, rerender }) {
  const el = e.target.closest?.("[data-pc-mr]");
  if (!el) return false;
  if (!isMr(o)) return true;
  const [key, arg] = el.dataset.pcMr.split(":"), i = Number(arg), d = o.draft;
  const refresh = () => { const t = totals(o, d), box = document.querySelector("[data-pc-mr-total]"); if (box) box.textContent = t.goods ? rub(t.total) : "—"; };
  if (key === "price") {
    const v = digits(el.value); if (el.value !== v) el.value = v;
    d.lines[i].price = v;
    const cell = document.querySelector(`[data-pc-mr-sum="${i}"]`); if (cell) cell.textContent = Number(v) > 0 ? rub(Number(v) * o.rows[i].qty) : "—";
    if (Number(v) > 0) el.closest(".pc-mr-row")?.classList.remove("is-miss");
    refresh(); return true;
  }
  if (key === "delivery") { const v = digits(el.value, 6); if (el.value !== v) el.value = v; d.delivery = v; refresh(); return true; }
  if (key === "sub") { d.lines[i].sub = el.value.slice(0, 80); return true; }
  if (key === "note") { d.note = el.value.slice(0, 300); return true; }
  if (e.type !== "change") return true;
  if (key === "days") { d.days = el.value; return true; }
  if (key === "stock") { d.lines[i].stock = STOCK.some(([k]) => k === el.value) ? el.value : "yes"; if (el.value !== "sub") d.lines[i].sub = ""; rerender(el.dataset.testid); }
  return true;
}
