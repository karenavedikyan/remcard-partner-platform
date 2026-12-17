// Read-only fictional reconciliation from a typed obligation/payment journal.
import { DEMO_DATE, debt, pendingSum, formatDate, formatTime } from "./settlement-analysis.js?v=1c1";
import { legalGroups, legalCaption, renderLegalParties } from "./partner-legal.js";
const cents = (v) => Math.round(v * 100);
const eventDay = (at) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));
const supported = new Set(["obligation", "payment", "cancel"]);
const sign = (event) => event.type === "obligation" ? 1 : -1;
const validDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
export const reconciliationDefaults = () => ({ from: "2026-10-01", to: DEMO_DATE });
export function journal(records) {
  return records.flatMap((r) => r.history.filter((h) => supported.has(h.type) && Number.isFinite(Date.parse(h.at)) && h.amount >= 0).map((h) => ({
    ...h, day: eventDay(h.at), recordId: r.id, direction: r.direction,
    orderId: r.orderId, certificateId: r.certificateId, partnerId: r.partnerId,
    client: r.client, creator: r.creator,
  }))).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}
const emptyDirection = () => ({ opening: 0, obligations: 0, payments: 0, cancellations: 0, closing: 0 });
export function reconcile(records, filter) {
  const invalid = !validDate(filter.from) || !validDate(filter.to) || filter.from > filter.to;
  const result = { invalid, in: emptyDirection(), out: emptyDirection(), events: [] };
  if (invalid) return result;
  for (const event of journal(records)) {
    if (event.day > filter.to) continue;
    const d = result[event.direction], amount = cents(event.amount);
    if (event.day < filter.from) d.opening += sign(event) * amount;
    else {
      const field = event.type === "obligation" ? "obligations" : event.type === "payment" ? "payments" : "cancellations";
      d[field] += amount;
      result.events.push(event);
    }
  }
  for (const direction of ["in", "out"]) {
    const d = result[direction];
    d.closing = d.opening + d.obligations - d.payments - d.cancellations;
  }
  return result;
}

const zero = (v) => !v ? ' class="is-zero"' : "";
// Итого по двум направлениям: кто кому остаётся должен. Справочная разница, взаимозачёт не проводится.
export function netBalance(incoming, outgoing, money, many = false) {
  const net = Math.round((incoming - outgoing) * 100) / 100;
  return { net, tone: net > 0 ? "in" : net < 0 ? "out" : "zero", text: net > 0 ? `${many ? "Партнёры должны вам" : "Партнёр должен вам"} ${money(net)}` : net < 0 ? `${many ? "Вы должны партнёрам" : "Вы должны партнёру"} ${money(-net)}` : `${money(0)} · в расчёте`, short: net > 0 ? `Вам должны ${money(net)}` : net < 0 ? `Вы должны ${money(-net)}` : money(0) };
}
function oneC(records, directions, money, esc, link) {
  const groups = legalGroups(records);
  if (!groups.length) return "";
  const dl = (g, d, f) => g.records.filter((r) => r.direction === d).reduce((n, r) => n + f(r), 0);
  const total = (d, f) => records.filter((r) => r.direction === d).reduce((n, r) => n + f(r), 0);
  const groupAttrs = directions.map(([, label], i) => `data-g${i + 1}="${label}"`).join(" ");
  const cell = (label, value, pending, strong) => `<td data-group="${label}" data-label="${pending ? "В ожидании" : "Подтверждено"}" class="${[!value ? "is-zero" : "", pending && value ? "is-pending" : ""].filter(Boolean).join(" ")}">${strong ? `<strong>${money(value)}</strong>` : money(value)}</td>`;
  const both = directions.length === 2;
  const netCell = (inc, out, strong) => { if (!both) return ""; const n = netBalance(inc, out, money); return `<td class="rec-net is-${n.tone}" data-label="Итого" data-testid="settlement-1c-net">${strong ? `<strong>${n.short}</strong>` : n.short}</td>`; };
  const name = (g) => link ? `<button type="button" class="rec-partner-link" data-settlement-action="partner-rec:${esc(g.partnerId)}" data-testid="settlement-1c-partner" title="Открыть сверку с партнёром">${esc(g.partner)}<span aria-hidden="true"> ›</span></button>` : esc(g.partner);
  const head = directions.map(([d, label]) => `<th colspan="2" scope="colgroup">${label}</th>`).join("") + (both ? '<th rowspan="2" scope="col" class="rec-net-head">Итого</th>' : "");
  const sub = directions.map(() => '<th scope="col">Подтверждено</th><th scope="col">В ожидании</th>').join("");
  const rows = groups.map((g) => `<tr ${groupAttrs}><th scope="row">${name(g)}${g.partnerLegal?.inn ? `<small>ИНН ${esc(g.partnerLegal.inn)}</small>` : ""}</th>${directions.map(([d, label]) => cell(label, dl(g, d, debt), false) + cell(label, dl(g, d, pendingSum), true)).join("")}${netCell(dl(g, "in", debt), dl(g, "out", debt))}</tr>`).join("");
  const foot = `<tr class="settlement-1c-total" ${groupAttrs}><th scope="row">Итого</th>${directions.map(([d, label]) => cell(label, total(d, debt), false, true) + cell(label, total(d, pendingSum), true, true)).join("")}${netCell(total("in", debt), total("out", debt), true)}</tr>`;
  return `<section class="settlement-1c" data-testid="settlement-1c"><div class="rec-section-head"><h4>Сводка для сверки с 1С</h4><span class="rec-hint">${link ? "Нажмите на партнёра — откроется сверка с ним и акт сверки. " : ""}Те же колонки — в Excel, лист «Партнёры»</span></div><div class="settlement-1c-scroll"><table class="settlement-1c-table"><thead><tr><th rowspan="2" scope="col">Контрагент</th>${head}</tr><tr>${sub}</tr></thead><tbody>${rows}${groups.length > 1 ? foot : ""}</tbody></table></div>${both ? '<p class="rec-hint" data-testid="settlement-1c-net-note">«Итого» — разница подтверждённых сумм: кто кому остаётся должен. «В ожидании» не входит. Взаимозачёт сам не проводится.</p>' : ""}</section>`;
}
function groupedEvents(events) {
  const rows = [];
  for (const event of events) {
    const group = event.type === "payment" && event.paymentId && rows.find((r) => r.type === "payment" && r.paymentId === event.paymentId && r.direction === event.direction);
    if (group) {
      group.amount = (cents(group.amount) + cents(event.amount)) / 100;
      group.items.push(event);
    } else rows.push({ ...event, items: [event] });
  }
  return rows;
}
const iso = (date) => date.toISOString().slice(0, 10);
export function reconciliationPresets(today = DEMO_DATE) {
  const [y, m] = today.split("-").map(Number), start = (yy, mm) => iso(new Date(Date.UTC(yy, mm, 1)));
  return [
    ["month", "Этот месяц", { from: start(y, m - 1), to: today }],
    ["prev", "Прошлый месяц", { from: start(y, m - 2), to: iso(new Date(Date.UTC(y, m - 1, 0))) }],
    ["quarter", "3 месяца", { from: start(y, m - 3), to: today }],
    ["year", "Год", { from: start(y, 0), to: today }],
  ];
}
const eventTitle = (event) => event.type === "obligation" ? "Возникло обязательство" : event.type === "cancel" ? "Обязательство отменено" : event.items.length > 1 ? "Подтверждена общая выплата" : "Получение подтверждено";
export function reconciliationView(s) {
  const records = s.partner
    ? s.records.filter((r) => r.partnerId === s.partner && (!s.incomingOnly || r.direction === "in"))
    : s.records.filter((r) => !s.incomingOnly || r.direction === "in");
  const result = reconcile(records, s.reconciliation);
  const directions = s.incomingOnly ? [["in", "Партнёр должен вам"]] : [["in", "Партнёр должен вам"], ["out", "Вы должны партнёру"]];
  const events = groupedEvents(result.events).map((event) => ({ ...event, title: eventTitle(event), partner: records.find((r) => r.id === event.items[0]?.recordId)?.partner || "" }));
  return { records, result, directions, events };
}
const actIcon = '<svg class="rec-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>';
const downloadIcon = '<svg class="rec-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/></svg>';
export function renderReconciliation(s, { money, esc, button, orderSummary, paginate, viewControl = "" }) {
  const { records, result, directions, events } = reconciliationView(s);
  const f = s.reconciliation;
  const page = paginate ? paginate(events) : {items:events,controls:""};
  const title = s.partner ? `Сверка с партнёром ${esc(s.partnerName)}` : "Сверка за период";
  const lead = s.partner
    ? `${s.incomingOnly ? "Только ваши расчёты к получению." : "Оба направления отдельно."} По всем расчётам этого партнёра, независимо от поиска и фильтров вкладки «Обязательства». Это сводка. Документ для подписи — кнопка «Акт сверки».`
  : "Сводка по всем учебным расчётам кабинета за выбранный период. Демо, без юридической силы.";
  const groups = legalGroups(records);
  const presets = reconciliationPresets().map(([id, label, range]) => button(label, id === "month" ? "reconciliation-reset" : `reconciliation-preset:${id}`, `aria-pressed="${range.from === f.from && range.to === f.to}"`)).join("");
  // Движение за период — одна таблица: строки — направления, колонки — начало, движение и конец. Числа в одну линию, без цвета.
  const flowCols = [["opening", "На начало", "Долг на начало периода", ""], ["obligations", "Начислено", "Новые обязательства", "plus"], ["payments", "Выплачено", "Подтверждённые выплаты", "minus"], ["cancellations", "Отменено", "Отмены и возвраты", "minus"]];
  const flow = (direction, d) => flowCols.map(([key, label, , op]) => `<td data-label="${label}" class="${[op, !d[key] ? "is-zero" : ""].filter(Boolean).join(" ")}"><span${key === "opening" || key === "payments" ? ` data-testid="reconciliation-${direction}-${key}"` : ""}>${money(d[key] / 100)}</span></td>`).join("");
  const balance = () => { const n = directions.length === 2 ? netBalance(result.in.closing / 100, result.out.closing / 100, money, !s.partner) : null;
    return `<div class="rec-balance" data-testid="reconciliation-balance"><table class="rec-balance-table"><thead><tr><th scope="col"><span class="rec-sr">Направление</span></th>${flowCols.map(([, label, full]) => `<th scope="col" title="${full}">${label}</th>`).join("")}<th scope="col" title="Долг на конец периода">На конец</th></tr></thead><tbody>${directions.map(([direction, label]) => { const d = result[direction];
      return `<tr data-testid="reconciliation-${direction}"><th scope="row">${label}</th>${flow(direction, d)}<td data-label="На конец" class="rec-end"><strong data-testid="reconciliation-${direction}-closing">${money(d.closing / 100)}</strong></td></tr>`; }).join("")}</tbody>${n ? `<tfoot><tr class="rec-net-line is-${n.tone}" data-testid="reconciliation-net"><th scope="row" colspan="2"><span>Итого на конец периода</span></th><td colspan="4"><strong>${n.text}</strong></td></tr></tfoot>` : ""}</table></div>`; };
  const exportButton = button(`${downloadIcon}<span>${s.exportBusy ? "Готовим Excel…" : "Скачать Excel"}</span>`, "export", `${s.exportBusy || result.invalid ? "disabled" : ""} title="${s.partner ? "Сверка за выбранный период: сводка, акт сверки, операции" : "Сверка за выбранный период: сводка, партнёры, операции"}"`, true);
  // Акт сверки — документ по одному партнёру: кнопка есть только на экране «Сверка с партнёром».
  const actButton = s.partner ? button(`${actIcon}<span>Акт сверки</span>`, "act", `${result.invalid ? "disabled" : ""} title="Акт сверки взаимных расчётов для подписи: лист А4, PDF"`) : "";
  return `<section class="settlement-reconciliation" data-testid="settlement-reconciliation">
    <header class="rec-head"><div><h3>${title}</h3>${result.invalid ? "" : `<p class="rec-range">${formatDate(f.from)} — ${formatDate(f.to)}</p>`}</div><div class="rec-head-actions">${actButton}${exportButton}</div></header>
    ${s.exportMessage ? `<p class="pw-footnote" role="status" data-testid="ledger-export-status">${esc(s.exportMessage)}</p>` : ""}
    <div class="rec-period"><label class="rec-date"><span>С</span><input type="date" required aria-label="Начало периода" data-reconciliation-filter="from" data-testid="reconciliation-from" value="${esc(f.from)}"></label><label class="rec-date"><span>По</span><input type="date" required aria-label="Конец периода включительно" data-reconciliation-filter="to" data-testid="reconciliation-to" value="${esc(f.to)}"></label><div class="rec-presets" role="group" aria-label="Быстрый выбор периода">${presets}</div></div>
    ${result.invalid ? '<p role="alert" class="settlement-error" data-testid="reconciliation-error">Укажите обе даты. Начало периода не должно быть позже окончания.</p>' : `${balance()}${oneC(records, directions, money, esc, !s.partner)}
    <section class="rec-ops"><div class="rec-section-head"><h4>Операции за период · ${events.length}</h4>${viewControl}</div><div class="settlement-reconciliation-events ledger-data-grid" data-testid="reconciliation-events">${page.items.map((event) => {
      const key = `event-${event.paymentId || `${event.direction}-${event.type}-${event.at}-${event.items[0]?.recordId}`}`;
      const [date, time] = formatTime(event.at).split(", ");
      const meta = [event.direction === "in" ? "Мне должны" : "Я должен", s.partner ? "" : esc(event.partner), event.method ? `${event.method === "cash" ? "Наличный" : "Безналичный"} расчёт` : ""].filter(Boolean).join(" · ");
      return `<article class="settlement-reconciliation-event is-${event.type}"><details data-ledger-entry="${esc(key)}" ${(s.expandedEntries || []).includes(key) ? "open" : ""}><summary class="settlement-reconciliation-event-top"><time class="rec-op-date">${date.slice(0, 5)}<small>${(time || "").replace(" МСК", "")}</small></time><span class="rec-op-main"><strong>${event.title}</strong><small>${meta}</small><small class="ledger-card-extra">${esc(event.items[0]?.orderId || "")}${event.items.length > 1 ? ` и ещё ${event.items.length-1}` : ""}</small></span><strong class="rec-op-sum">${event.type === "obligation" ? "+" : "−"}${money(event.amount)}</strong></summary><div class="settlement-detail">
    ${event.items.map((item) => {
      const record = records.find((r) => r.id === item.recordId);
      return `<div class="settlement-reconciliation-source"><small class="ledger-legal-caption">${esc(legalCaption(record?.partnerLegal))}</small><div class="settlement-references">${button(`Заказ ${esc(item.orderId)}`, `order:${item.recordId}`)}${button(`Сертификат ${esc(item.certificateId)}`, `certificate:${item.recordId}`)}</div>${event.items.length > 1 ? `<p>Доля общей выплаты по этому заказу: <strong>${money(item.amount)}</strong></p>` : ""}${event.type === "obligation" ? orderSummary(record, { money, esc }) : ""}</div>`;
    }).join("")}${event.paymentId ? `<small>${esc(event.paymentId)}</small>` : ""}</div></details></article>`;
    }).join("") || '<div class="settlement-ledger-empty"><h4>За этот период операций нет</h4><p>Начальный и конечный долг могут быть ненулевыми, если обязательства возникли раньше.</p></div>'}</div>${page.controls}</section>`}
    <div class="rec-more">
    <details class="rec-how" data-testid="reconciliation-how"><summary>Как считается</summary><p class="rec-formula">Долг на начало + новые обязательства − подтверждённые выплаты − отмены = долг на конец</p><p class="pw-footnote">${lead}</p>${result.invalid ? "" : `<p class="pw-footnote">Период: ${formatDate(f.from)} — ${formatDate(f.to)}. Отбор по датам событий: обязательств, фактически подтверждённых выплат и отмен. Все даты в МСК; учебный снимок на 14.10.2026.</p><p class="pw-footnote">Начальный долг + новые обязательства − подтверждённые выплаты − отменённые обязательства = конечный долг. Скидка клиенту не списывается из долга повторно. Несогласованные обязательства и запросы без подтверждения в расчёт не входят.</p><p class="pw-footnote">«В ожидании» не входит в подтверждённый долг и не считается долгом в сверке. Показано отдельно, чтобы сумма совпадала с остатком в 1С.</p>`}<p class="pw-footnote">Сверка ничего не оплачивает и не подтверждает за партнёра. Данные вымышленные; реального согласования акта и выгрузки пока нет.</p></details>
    <details class="ledger-document-legal" data-testid="reconciliation-legal-parties"><summary>Стороны сверки · ${groups.length}</summary>${groups.map(g=>`${renderLegalParties(g,esc)}<small>Заказов: ${g.records.length}</small>`).join("")}<p class="pw-footnote">Юридические стороны взяты из снимков заказов, не из текущего профиля. Незаполненная сторона отмечена явно.</p></details>
    ${!result.invalid && groups.length>1 ? `<details class="ledger-document-legal" data-testid="reconciliation-by-legal"><summary>Сверка отдельно по юридическим сторонам</summary>${groups.map(g=>{
      const v=reconcile(g.records,f);
      return `<section>${renderLegalParties(g,esc)}${directions.map(([d,label])=>`<p>${label}: начало ${money(v[d].opening/100)} + обязательства ${money(v[d].obligations/100)} − выплаты ${money(v[d].payments/100)} − отмены ${money(v[d].cancellations/100)} = <strong>${money(v[d].closing/100)}</strong></p>`).join("")}</section>`;
    }).join("")}</details>` : ""}
    </div></section>`;
}
