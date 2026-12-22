// Demo-only shared dictionary. Nothing is sent to the production platform.
const normalized = (value) =>
  String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");
const key = (value) =>
  normalized(value).toLocaleLowerCase("ru").replace(/ё/g, "е");
let sequence = 0;
export function addDirection(dictionary, group, value) {
  const label = normalized(value);
  if (
    !["products", "services", "stages"].includes(group) ||
    !Array.isArray(dictionary[group])
  )
    return { error: "Выберите категорию или этап." };
  if (label.length < 2 || label.length > 80)
    return { error: "Введите название от 2 до 80 символов." };
  const existing = dictionary[group].find(
    (item) => key(item.label) === key(label),
  );
  if (existing) return { item: existing, created: false };
  const item = {
    id: `demo-custom-${group}-${++sequence}`,
    label,
    custom: true,
    review: "pending",
  };
  dictionary[group].push(item);
  return { item, created: true };
}
/* Свой вариант. Правило (решение 13.12.2026, вариант А): сразу сохраняется в профиль и виден везде —
   в профиле, каталоге, приглашениях и сертификатах. Параллельно уходит администратору на проверку.
   Администратор может подтвердить, исправить название (у партнёра везде становится исправленное),
   заменить на уже существующий пункт справочника (дубль) или отклонить с причиной.
   Каждое событие сопровождается уведомлением в кабинете и в выбранном мессенджере. */
export const OWN_PENDING = "на проверке";
export const OWN_ADDED_NOTE = "Добавлено. Уже видно в профиле и приглашениях. Название проверит администратор — пришлём уведомление.";
export const isOwnPending = (item) => !!item?.custom && item.review === "pending";
export const ownMark = (item, escape = (v) => v) => (isOwnPending(item) ? ` <em class="own-rev" title="Название проверяет администратор">${escape(OWN_PENDING)}</em>` : "");
const ownNotices = [];
const announced = new Set();
const mergedInto = new Set();
/* Строки условий (проценты в приглашениях и сертификатах) для своих вариантов: как у обычной категории. */
export const ownRateItems = (dictionary, ids) => (ids || []).map((id) => ownItem(dictionary, id)).filter(Boolean).map((x) => ({ id: x.id, label: x.label, pending: isOwnPending(x) }));
const groupOf = (dictionary, id) => ["services", "products", "stages"].find((g) => dictionary[g]?.some((x) => x.id === id));
export const ownItem = (dictionary, id) => { const g = groupOf(dictionary, id); return g ? dictionary[g].find((x) => x.id === id) : null; };
export const ownPendingSelected = (dictionary, ids) => (ids || []).map((id) => ownItem(dictionary, id)).filter(isOwnPending);
function pushNotice(n) { ownNotices.unshift({ ...n, unread: true }); if (ownNotices.length > 30) ownNotices.pop(); }
/* Вызывается после сохранения профиля: новый свой вариант — уведомление партнёру (и заявка администратору). */
export function announceOwn(dictionary, ids) {
  for (const item of ownPendingSelected(dictionary, ids)) {
    if (announced.has(item.id)) continue;
    announced.add(item.id);
    pushNotice({ kind: "added", title: `«${item.label}» добавлен в профиль`, text: "Виден в профиле, каталоге, приглашениях и сертификатах. Название проверит администратор." });
  }
}
/* Решение администратора. select(ids) возвращает новый список выбранных пунктов профиля. */
export function reviewOwn(dictionary, id, decision, { label = "", reason = "" } = {}) {
  const group = groupOf(dictionary, id), item = group && dictionary[group].find((x) => x.id === id);
  if (!isOwnPending(item)) return { error: "Заявка уже рассмотрена." };
  const was = item.label, next = normalized(label) || was;
  const drop = () => dictionary[group].splice(dictionary[group].indexOf(item), 1);
  if (decision === "reject") {
    const why = normalized(reason) || "Название не подходит для общего списка.";
    drop();
    pushNotice({ kind: "rejected", title: `«${was}» не добавлен`, text: `${why} Выберите подходящий вид работ из списка. Уже выданные приглашения и сертификаты действуют на прежних условиях.`, action: "mode" });
    return { was, removed: id, select: (ids) => ids.filter((x) => x !== id) };
  }
  const twin = dictionary[group].find((x) => x !== item && key(x.label) === key(next));
  if (twin) {
    drop(); mergedInto.add(twin.id);
    pushNotice({ kind: "merged", title: `«${was}» заменён на «${twin.label}»`, text: "Такой пункт уже есть в общем списке. В профиле, приглашениях и сертификатах теперь он." });
    return { was, removed: id, replacedBy: twin.id, name: twin.label, select: (ids) => [...new Set(ids.map((x) => (x === id ? twin.id : x)))] };
  }
  item.review = "approved";
  if (next !== was) {
    item.label = next; item.was = was;
    pushNotice({ kind: "renamed", title: `Название уточнено: «${next}»`, text: `Было «${was}». В профиле, каталоге, приглашениях и сертификатах уже новое название.` });
    return { was, name: next, renamed: true, select: (ids) => ids };
  }
  pushNotice({ kind: "approved", title: `«${was}» подтверждён`, text: "Добавлен в общий список: теперь его могут выбрать и другие партнёры." });
  return { was, name: was, select: (ids) => ids };
}
export const ownNoticeUnread = () => ownNotices.filter((n) => n.unread).length;
export const readOwnNotices = () => ownNotices.forEach((n) => { n.unread = false; });
export function renderOwnNoticeInbox(escape, channelLabel = "") {
  if (!ownNotices.length) return "";
  return `<section class="stack" aria-label="Уведомления о видах работ" data-testid="own-notices"><h3>Виды работ</h3>
    <ul class="stack payout-notice-list">${ownNotices.map((n) => `<li class="notice" data-own-notice="${escape(n.kind)}"><strong>${escape(n.title)}</strong><p>${escape(n.text)}</p>${n.action === "mode" ? '<button type="button" class="btn ghost" data-own-action="mode">Выбрать вид работ</button>' : ""}</li>`).join("")}</ul>
    <p class="small">Копия: ${channelLabel ? `${escape(channelLabel)} · демо` : "мессенджер не подключён — только в кабинете"}.</p></section>`;
}
/* Прототип: имитация решения администратора прямо в профиле партнёра. Сам экран администратора — в кабинете администратора, «Справочник». */
export function ownReviewDemo(dictionary, ids, escape) {
  const list = ownPendingSelected(dictionary, ids);
  if (!list.length) return "";
  return `<details class="optional own-demo" data-testid="own-demo"><summary>Прототип: решение администратора</summary>${list.map((x) => `<div class="own-demo-row" data-own-demo="${escape(x.id)}"><label class="field">Название в справочнике<input type="text" maxlength="80" value="${escape(x.label)}" data-own-demo-name aria-label="Название в справочнике"></label><div class="row"><button type="button" class="btn" data-own-decide="approve" data-testid="own-approve">Добавить</button><button type="button" class="btn ghost" data-own-decide="reject" data-testid="own-reject">Отклонить</button></div></div>`).join("")}<p class="small">«Добавить» с тем же названием — подтверждение; с изменённым — исправление; с названием из общего списка — замена на существующий пункт. Очередь заявок — в кабинете администратора, раздел «Справочник».</p></details>`;
}
