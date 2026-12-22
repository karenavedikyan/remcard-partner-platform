/* Единое правило «как работает партнёр»: ремонт под ключ или отдельные виды работ.
   Один файл для кабинета партнёра и сайта клиента. В профиле хранится только выбор партнёра:
   услуга «Ремонт под ключ» (renovation) и отдельные виды работ. Всё, что входит в ремонт под ключ,
   добавляется при чтении (поиск, фильтры, карточка), а не записывается в профиль. Данные демонстрационные. */
(function (g) {
  const TURNKEY = "renovation";
  const WORKS = ["demolition", "rough", "engineering", "electrical", "plumbing", "tiles", "flooring", "painting", "ceilings", "doors", "finishing"];
  const STAGES = ["L1-0", "L1-1", "L1-4", "L1-5", "L1-7", "L1-8", "L1-9", "L1-10", "L1-11"];
  const uniq = (a) => [...new Set(a)];
  const isTurnkey = (ids) => (ids || []).includes(TURNKEY);
  const kinds = (ids) => (ids || []).filter((id) => id !== TURNKEY);
  const services = (ids) => (isTurnkey(ids) ? uniq([...(ids || []), ...WORKS]) : [...(ids || [])]);
  const stageNo = (id) => Number(String(id).split("-")[1]) || 0;
  const stages = (ids, own) => (isTurnkey(ids) ? uniq([...(own || []), ...STAGES]).sort((a, b) => stageNo(a) - stageNo(b)) : [...(own || [])]);
  const fromMode = (m) => uniq([...(m && m.turnkey ? [TURNKEY] : []), ...((m && m.kinds) || [])]);
  const toMode = (ids) => ({ turnkey: isTurnkey(ids), kinds: kinds(ids) });
  const TURNKEY_TITLE = "Ремонт под ключ · от А до Я";
  /* Подпись для каталога и карточки. labelOf(id) возвращает название вида работ. */
  function describe(ids, labelOf, max) {
    const tk = isTurnkey(ids);
    const names = kinds(ids).map((id) => (labelOf ? labelOf(id) : id)).filter(Boolean);
    const lim = max || 3;
    const shown = names.slice(0, lim).join(", ") + (names.length > lim ? ` и ещё ${names.length - lim}` : "");
    const short = tk ? TURNKEY_TITLE : names.length ? `Отдельные виды работ: ${shown}` : "";
    const extra = tk && names.length ? `Отдельно: ${shown}` : "";
    return { turnkey: tk, kinds: names, has: tk || names.length > 0, short, extra, format: tk ? "Под ключ" : names.length ? "Отдельные виды работ" : "" };
  }
  g.RCWorkMode = { TURNKEY, WORKS, STAGES, TURNKEY_TITLE, isTurnkey, kinds, services, stages, fromMode, toMode, describe };
})(globalThis);
