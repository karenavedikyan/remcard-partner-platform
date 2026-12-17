// Акт сверки взаимных расчётов с одним партнёром за период: одни данные для листа А4 (act.html, PDF) и листа Excel.
// В акт входят только подтверждённые события журнала: обязательства, подтверждённые выплаты и отмены. «В ожидании» не входит.
// Дебет — партнёр стал должен нам больше (или мы заплатили), кредит — мы стали должны партнёру больше (или он заплатил).
import { reconcile } from "./settlement-reconciliation.js?v=rec6";
import { legalGroups } from "./partner-legal.js";

const ONES = [["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"], ["", "одна", "две", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"]];
const TEENS = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
const TENS = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
const HUNDREDS = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
const plural = (n, forms) => { const a = n % 100, b = n % 10; return a > 10 && a < 20 ? forms[2] : b === 1 ? forms[0] : b >= 2 && b <= 4 ? forms[1] : forms[2]; };
const triad = (n, feminine) => { const t = n % 100; return [HUNDREDS[Math.floor(n / 100)], ...(t >= 10 && t < 20 ? [TEENS[t - 10]] : [TENS[Math.floor(t / 10)], ONES[feminine ? 1 : 0][t % 10]])].filter(Boolean); };
// Сумма прописью: 200000 копеек → «Две тысячи рублей 00 копеек».
export function rublesInWords(kopecks) {
  const value = Math.abs(Math.round(kopecks)), rub = Math.floor(value / 100), kop = value % 100, words = [];
  let rest = rub;
  for (const [size, forms, feminine] of [[1e9, ["миллиард", "миллиарда", "миллиардов"], false], [1e6, ["миллион", "миллиона", "миллионов"], false], [1e3, ["тысяча", "тысячи", "тысяч"], true]]) {
    const n = Math.floor(rest / size); rest %= size;
    if (n) words.push(...triad(n, feminine), plural(n, forms));
  }
  words.push(...(rest ? triad(rest, false) : rub ? [] : ["ноль"]));
  const text = words.join(" ");
  return `${text[0].toUpperCase()}${text.slice(1)} ${plural(rub, ["рубль", "рубля", "рублей"])} ${String(kop).padStart(2, "0")} ${plural(kop, ["копейка", "копейки", "копеек"])}`;
}
const cents = (v) => Math.round(v * 100);
const day = (iso) => iso.split("-").reverse().join(".");
export const actMoney = (kopecks) => new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(kopecks / 100);
const party = (legal) => legal ? { name: legal.name, inn: legal.inn || "", kpp: legal.kpp || "" } : { name: "", inn: "", kpp: "" };
const BLANK = "____________________";
function rows(events) {
  const list = [];
  for (const e of events) {
    const amount = cents(e.amount), debit = (e.direction === "in") === (e.type === "obligation");
    const same = e.type === "payment" && e.paymentId && list.find((r) => r.paymentId === e.paymentId && r.direction === e.direction);
    if (same) { same.orders.push(e.orderId); same[debit ? "dt" : "kt"] += amount; continue; }
    list.push({ day: e.day, type: e.type, direction: e.direction, paymentId: e.type === "payment" ? e.paymentId || "" : "", method: e.method || "", orders: [e.orderId], dt: debit ? amount : 0, kt: debit ? 0 : amount });
  }
  return list.map((r) => {
    const order = r.orders.length > 1 ? `по заказам ${r.orders.join(", ")}` : `по заказу ${r.orders[0]}`;
    const doc = r.type === "obligation" ? `Вознаграждение ${order}` : r.type === "cancel" ? `Отмена обязательства ${order}` : `Оплата ${order}${r.method ? ` (${r.method === "cash" ? "наличный" : "безналичный"} расчёт)` : ""}`;
    return { date: day(r.day), doc, dt: r.dt, kt: r.kt };
  });
}
// s — состояние экрана «Сверка с партнёром». Один акт на каждую пару юридических сторон (обычно одна).
export function buildActs(s) {
  const records = s.records.filter((r) => r.partnerId === s.partner && (!s.incomingOnly || r.direction === "in"));
  const { from, to } = s.reconciliation;
  const acts = legalGroups(records).map((g) => {
    const v = reconcile(g.records, s.reconciliation), list = rows(v.events);
    const opening = v.in.opening - v.out.opening, dt = list.reduce((n, r) => n + r.dt, 0), kt = list.reduce((n, r) => n + r.kt, 0), closing = opening + dt - kt;
    const our = party(g.ourLegal), partner = party(g.partnerLegal);
    if (!partner.name) partner.name = g.partner;
    const ourName = our.name || BLANK;
    const conclusion = closing === 0
      ? `На ${day(to)} задолженность отсутствует.`
      : `На ${day(to)} задолженность ${closing > 0 ? partner.name : ourName} перед ${closing > 0 ? ourName : partner.name} составляет ${actMoney(Math.abs(closing))} ₽ (${rublesInWords(closing)}).`;
    return { our, partner, opening, rows: list, dt, kt, closing, conclusion };
  });
  return { from, to, period: `${day(from)} — ${day(to)}`, partnerName: s.partnerName, file: `Акт сверки ${s.partnerName} ${day(from)}-${day(to)}`, acts };
}
// Адрес листа акта для общего просмотра документов: данные идут в адресе, как у остальных документов прототипа.
export function actHref(model) {
  return `${new URL("./act.html", import.meta.url).href}#${btoa(unescape(encodeURIComponent(JSON.stringify(model))))}`;
}
