/* Страница клиента по ссылке, вариант «Установка дверей» (стр. 190, ?kind=install).
   Одна ссылка на весь заказ: расчёт → дата и мастер → ход работы → гарантия и отзыв.
   Цифры совпадают с демо калькулятора дверей (door-calc/wizard.html?demo=1&mode=both). Текст гарантии не написан: нужно решение. */
(function () {
  const rub = (v) => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "&nbsp;")}&nbsp;₽`;
  const svg = (d) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    door: svg('<path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3"/><path d="M13 20h9"/><path d="M10 12v.01"/><path d="M13 4.6v16.3a1 1 0 0 1-1.2 1l-6-1.3A1 1 0 0 1 5 19.6V5.6a1 1 0 0 1 .8-1l6-1.3a1 1 0 0 1 1.2 1Z"/>'),
    ruler: svg('<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>'),
    cal: svg('<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'),
    tile: svg('<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>'),
    roller: svg('<rect width="16" height="6" x="2" y="2" rx="2"/><path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect width="4" height="6" x="8" y="16" rx="1"/>'),
    drop: svg('<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>'),
    ok: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
    phone: svg('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>'),
    star: '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
    clock: svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  };
  const D = {
    master: "Игорь Волков", masterGen: "Игоря Волкова", phone: "+7 918 222 33 44", client: "Олег Петров", addr: "Краснодар, ул. Северная, 255, кв. 12",
    no: "15", date: "10.12.2026", till: "24.12.2026", title: "Установка 3 дверей", model: "Скандинавия 01 · Фабрика «Север»",
    exec: "Руслан Гаджиев", when: "Пт, 18 декабря, 10:00–14:00", day: "18.12.2026",
    goods: [["Полотно 800 мм", "1 шт", 9800], ["Полотно 650 мм", "2 шт", 19600], ["Полотно 600 мм", "1 шт", 9800], ["Коробка", "5 шт", 7850], ["Добор 100 мм", "3 шт", 3540], ["Добор 150 мм", "3 шт", 5010], ["Наличник", "10 шт", 5900], ["Петли", "8 шт", 3520], ["Ручка", "4 шт", 4720], ["Замок", "3 шт", 2340]],
    svc: [["Установка межкомнатной двери", "1 проём", 4500], ["Установка двустворчатой двери", "1 проём", 9000], ["Установка скрытой двери", "1 проём", 8000], ["Надбавка за высоту", "проём 1: +5 %", 225], ["Монтаж доборов", "2 проёма", 2000], ["Монтаж наличников", "4 стороны", 2000], ["Врезка петель", "4 двери", 2400], ["Врезка замка", "3 шт", 1800], ["Установка ручки", "4 шт", 1200], ["Демонтаж старой двери", "1 проём", 800]],
    ops: [["Спальня", "880 × 2120 мм · распашная", "done", "Установлена · 2 фото"], ["Гостиная", "1300 × 2060 мм · двустворчатая", "now", "В работе"], ["Кладовая", "780 × 2050 мм · скрытая", "wait", "Ждёт"]],
  };
  /* Направление заказа (?dir=): документы и страница клиента относятся к той категории, где сформированы. По умолчанию двери. */
  const DK = new URLSearchParams((window.__rcDocParams || location).search).get("dir") || "";
  const X = { brand: "Установка дверей", gl: "двери", chip: "Двери и комплектующие", sub: "двери и установка", note: "Двери закажу после согласования, срок поставки 5–7 дней. Установка занимает один день.", hint: "К приезду мастера освободите проходы к проёмам. Двери привезёт мастер.", paid: "Двери оплачены 12.12.2026. Услуги оплачиваются мастеру после установки.", done: "Установлено 3 двери. Фото работ: 6.", head: "установка дверей" };
  const DIRX = {
    tiles: { d: { title: "Плитка в ванной, 14 м²", model: "Керамогранит 60×60 · 14 м²", client: "Мария Орехова", addr: "Краснодар, ул. Атарбекова, 44, кв. 12",
        goods: [["Плитка 60×60", "15 м²", 28500], ["Плиточный клей", "4 мешка", 2400], ["Затирка", "7 кг", 1400], ["Крестики и профиль", "1 компл.", 900]],
        svc: [["Укладка плитки", "14 м²", 25200], ["Затирка швов", "14 м²", 4900], ["Гидроизоляция", "14 м²", 6300], ["Подрезка плитки", "12 пог. м", 2800]],
        ops: [["Пол", "8 м² · укладка", "done", "Уложено · 2 фото"], ["Стены", "6 м² · укладка", "now", "В работе"], ["Швы", "затирка и уборка", "wait", "Ждёт"]] },
      x: { ico: "tile", brand: "Укладка плитки", gl: "материалы", chip: "Материалы", sub: "материалы и укладка", note: "Материалы закажу после согласования, срок поставки 3–5 дней. Работа занимает три дня.", hint: "К приезду мастера освободите помещение от мебели и вещей.", paid: "Материалы оплачены 12.12.2026. Работы оплачиваются мастеру после сдачи.", done: "Выполнено 14 м² укладки. Фото работ: 6.", head: "укладка плитки" } },
    wallpaper: { d: { title: "Поклейка обоев, 48 м²", model: "Флизелиновые обои · 48 м²", client: "Алла Мишина", addr: "Краснодар, ул. Сормовская, 120, кв. 33",
        goods: [["Обои флизелиновые", "10 рулонов", 18000], ["Клей для обоев", "3 пачки", 1350], ["Грунтовка", "1 канистра", 1100]],
        svc: [["Подготовка стен", "48 м²", 4800], ["Поклейка обоев", "48 м²", 19200], ["Снятие старых обоев", "48 м²", 4800]],
        ops: [["Гостиная", "28 м² · поклейка", "done", "Поклеено · 2 фото"], ["Спальня", "20 м² · поклейка", "now", "В работе"], ["Уборка", "после работ", "wait", "Ждёт"]] },
      x: { ico: "roller", brand: "Поклейка обоев", gl: "материалы", chip: "Материалы", sub: "материалы и поклейка", note: "Обои закажу после согласования, срок поставки 3–5 дней. Работа занимает два дня.", hint: "К приезду мастера освободите комнаты от мебели или сдвиньте её к центру.", paid: "Материалы оплачены 12.12.2026. Работы оплачиваются мастеру после сдачи.", done: "Поклеено 48 м² стен. Фото работ: 6.", head: "поклейка обоев" } },
    plumbing: { d: { title: "Сантехника в ванной, 6 точек", model: "Установка и подключение", client: "Руслан Гаспарян", addr: "Краснодар, ул. Бершанской, 5, кв. 9",
        goods: [["Гибкая подводка", "6 шт", 1800], ["Сифон", "2 шт", 1500], ["Крепёж и герметик", "1 компл.", 900]],
        svc: [["Установка унитаза", "1 шт", 2500], ["Установка раковины со смесителем", "1 шт", 2200], ["Установка ванны", "1 шт", 4500], ["Разводка труб", "6 точек", 9300]],
        ops: [["Унитаз и раковина", "установка", "done", "Установлено · 2 фото"], ["Ванна", "установка и подключение", "now", "В работе"], ["Проверка", "опрессовка", "wait", "Ждёт"]] },
      x: { ico: "drop", brand: "Установка сантехники", gl: "расходники", chip: "Расходники", sub: "расходники и монтаж", note: "Сантехнику клиент выбирает сам, расходники закуплю после согласования. Монтаж занимает один день.", hint: "К приезду мастера перекройте воду и освободите доступ к стоякам.", paid: "Расходники оплачены 12.12.2026. Работы оплачиваются мастеру после сдачи.", done: "Установлено и проверено 6 точек. Фото работ: 6.", head: "установка сантехники" } },
  };
  if (DIRX[DK]) { Object.assign(D, DIRX[DK].d); Object.assign(X, DIRX[DK].x); }
  const sum = (rows) => rows.reduce((a, r) => a + r[2], 0);
  const G = sum(D.goods), S = sum(D.svc), T = G + S;
  const STAGES = [["calc", "Расчёт"], ["date", "Дата и мастер"], ["work", "Ход работы"], ["done", "Гарантия и отзыв"]];
  const table = (title, rows, total) => `<table class="rt-kp-table kp-in-table"><thead><tr><th class="n">№</th><th>${title}</th><th class="s">Сумма</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td class="n"><i>${i + 1}</i></td><td><b>${r[0]}</b><small>${r[1]}</small></td><td class="s">${rub(r[2])}</td></tr>`).join("")}</tbody><tfoot><tr class="is-total"><td colspan="2">${total}</td><td class="s">${rub(sum(rows))}</td></tr></tfoot></table>`;

  const sheet = (stamp, okDate) => `<div class="kp-sheet" data-testid="kp-sheet"><article class="rt-kp" data-testid="rt-kp-sheet">
    <header class="rt-kp-head"><div class="rt-kp-brand"><span class="rt-kp-logo" aria-hidden="true">ИВ</span><div><strong>${D.master}</strong><small>${X.brand} · Краснодар</small></div></div>
      <div class="rt-kp-meta"><b>Расчёт заказа</b><span>№ ${D.no} от ${D.date}</span><span>Действует до ${D.till}</span></div></header>
    <section class="rt-kp-hero"><div class="rt-kp-title"><small>Для: <b>${D.client}</b></small><h2>${D.title}</h2><p>${D.addr} · ${D.model}</p></div>
      <div class="rt-kp-price"><small>Итого</small><strong>${rub(T)}</strong><span>${X.sub}</span></div>
      <div class="rt-kp-chips"><span class="rt-kp-chip">${I[X.ico || "door"]}<span><small>${X.chip}</small><b>${rub(G)}</b></span></span><span class="rt-kp-chip">${I.ruler}<span><small>Услуги</small><b>${rub(S)}</b></span></span><span class="rt-kp-chip">${I.cal}<span><small>Замер</small><b>${D.date}</b></span></span></div></section>
    ${table(X.chip, D.goods, "Товары")}
    ${table("Услуги", D.svc, "Услуги")}
    <table class="rt-kp-table kp-in-table kp-in-grand"><tfoot><tr class="is-total"><td colspan="2">Итого по заказу</td><td class="s" data-testid="kp-in-total">${rub(T)}</td></tr></tfoot></table>
    <div class="rt-kp-note"><h3>Комментарий мастера</h3><p>${X.note}</p></div>
    ${stamp ? `<p class="rt-kp-stamp" data-testid="rt-kp-stamp">${I.ok}<span>Согласовано заказчиком: ${D.client} · ${okDate}</span></p>` : ""}
    <div class="rt-kp-fine"><p>Расчёт составлен по замеру ${D.date}.</p></div>
    <footer class="rt-kp-foot"><div class="rt-kp-contacts" data-testid="rt-kp-contacts"><b>${D.master}</b><span>${D.phone}</span><span>remcard.ru/p/igor-volkov</span></div></footer>
  </article></div>`;

  const steps = (stage) => { const at = STAGES.findIndex((x) => x[0] === stage); return `<ol class="kp-steps" data-testid="kp-steps" aria-label="Ход заказа">${STAGES.map(([k, name], i) => `<li class="${i < at ? "is-done" : i === at ? "is-now" : ""}"${i === at ? ' aria-current="step"' : ""}><i>${i < at ? "✓" : i + 1}</i><span>${name}</span></li>`).join("")}</ol>`; };
  const past = (stage, okDate) => { const at = STAGES.findIndex((x) => x[0] === stage); return `<div class="kp-past" data-testid="kp-past">
      <details class="kp-fold"><summary>${I.ok}<span><b>Расчёт согласован ${okDate}</b><small>${X.gl} ${rub(G)} · услуги ${rub(S)} · итого ${rub(T)}</small></span></summary>${sheet(true, okDate)}</details>
      ${at > 1 ? `<div class="kp-fold kp-fold--line">${I.ok}<span><b>${D.when}</b><small>мастер ${D.exec} · ${D.addr}</small></span></div>` : ""}</div>`; };
  const money = (paid, note) => `<dl class="kp-dl"><div><dt>Сумма заказа</dt><dd>${rub(T)}</dd></div><div><dt>Оплачено</dt><dd>${rub(paid)}</dd></div><div class="is-main"><dt>${T - paid ? "Осталось оплатить" : "Оплачено полностью"}</dt><dd>${T - paid ? rub(T - paid) : ""}</dd></div></dl><p class="kp-hint">${note}</p>`;

  function body(c) {
    const { stage, state, okDate, ask, err, editing, review } = c;
    if (stage === "calc") return `${c.tools}${sheet(state === "approved", okDate)}${c.answer}`;
    if (stage === "date") return `${past(stage, okDate)}<section class="kp-card" data-testid="kp-date"><h2>Дата и мастер</h2>
        <div class="kp-when">${I.cal}<span><b>${D.when}</b><small>${D.addr}</small></span></div>
        <div class="kp-person"><span class="kp-ava" aria-hidden="true">РГ</span><span><b>${D.exec}</b><small>мастер команды ${D.masterGen} · приедет к вам</small></span></div>
        ${state === "changes" ? `<div class="kp-note">${c.icon.msg}<span><strong>Вы попросили перенести:</strong> «${c.esc(ask)}»<br>Мастер получил запрос и предложит новое время.</span></div>` : ""}
        <div class="kp-actions"><a class="kp-btn primary" href="tel:+79182223344" data-testid="kp-call">${I.phone} Позвонить мастеру</a>${editing || state === "changes" ? "" : `<button type="button" class="kp-btn" data-act="edit" data-testid="kp-move">Попросить перенести</button>`}</div>
        ${editing ? `<label class="kp-field">Когда вам удобно<textarea id="kp-ask" maxlength="300" placeholder="Например: в субботу после 12:00"></textarea></label><p class="kp-err" role="alert" ${err ? "" : "hidden"}>${c.esc(err)}</p><div class="kp-actions"><button type="button" class="kp-btn" data-act="ask">Отправить мастеру</button></div>` : ""}
        <p class="kp-hint">${X.hint}</p></section>
      <section class="kp-card" data-testid="kp-money"><h2>Оплата</h2>${money(G, X.paid)}</section>`;
    if (stage === "work") return `${past(stage, okDate)}<section class="kp-card" data-testid="kp-work"><h2>Ход работы</h2><p class="kp-hint">${I.clock} Сегодня, 18 декабря. Мастер на объекте с 10:05.</p>
        <ul class="kp-ops">${D.ops.map(([room, what, st, label]) => `<li class="is-${st}"><i aria-hidden="true">${st === "done" ? "✓" : ""}</i><span><b>${room}</b><small>${what}</small></span><em>${label}</em></li>`).join("")}</ul>
        <div class="kp-actions"><a class="kp-btn" href="tel:+79182223344">${I.phone} Позвонить мастеру</a></div></section>
      <section class="kp-card" data-testid="kp-money"><h2>Оплата</h2>${money(G, "Услуги оплачиваются мастеру после установки.")}</section>`;
    return `${past(stage, okDate)}<section class="kp-card" data-testid="kp-done"><h2>Работа завершена ${D.day}</h2><p class="kp-hint">${X.done} Оплачено полностью: ${rub(T)}.</p></section>
      <section class="kp-card" data-testid="kp-warranty"><h2>Гарантия</h2><dl class="kp-dl"><div><dt>Гарантия на работы</dt><dd>до 18.12.2027</dd></div></dl>
        <p class="kp-todo">Срок указывает мастер. Текст условий гарантии в прототипе не написан: нужен согласованный текст.</p>
        <div class="kp-actions"><button type="button" class="kp-btn" data-act="issue" data-testid="kp-issue">Сообщить о проблеме</button></div>
        ${c.issue ? `<div class="kp-note">${c.icon.msg}<span><strong>Сообщение отправлено мастеру.</strong> Он свяжется с вами по телефону.</span></div>` : ""}</section>
      <section class="kp-card" data-testid="kp-review"><h2>Оцените работу</h2>
        ${review.sent ? `<div class="kp-note is-ok">${c.icon.check}<span><strong>Спасибо за отзыв.</strong> Его увидит мастер${review.stars >= 4 ? ", а оценка появится в его профиле" : ""}.</span></div><div class="kp-actions"><button type="button" class="kp-btn" data-act="share" data-testid="kp-share">Поделиться контактом мастера</button></div>${review.shared ? `<p class="kp-hint">Ссылка на профиль мастера: remcard.ru/p/igor-volkov</p>` : ""}`
          : `<div class="kp-stars" role="group" aria-label="Оценка">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" aria-pressed="${review.stars >= n}" aria-label="${n} из 5">${I.star}</button>`).join("")}</div>
            <label class="kp-field">Что понравилось или что улучшить<textarea id="kp-review-text" maxlength="500" placeholder="Необязательно"></textarea></label><p class="kp-err" role="alert" ${err ? "" : "hidden"}>${c.esc(err)}</p>
            <div class="kp-actions"><button type="button" class="kp-btn primary" data-act="review" data-testid="kp-review-send">Отправить отзыв</button></div>`}</section>`;
  }

  window.RCKpInstall = {
    STAGES,
    demo: (stage) => `<b>Демо: стадия заказа</b>${STAGES.map(([k, name]) => `<button type="button" data-stage="${k}" aria-pressed="${k === stage}">${name}</button>`).join("")}`,
    head: () => `<div class="kp-head"><h1>Ваш заказ: ${X.head}</h1><p>Страницу прислал мастер ${D.master}. Регистрация не нужна. Ссылка одна на весь заказ: здесь расчёт, дата, ход работы и гарантия.</p></div>`,
    steps, body,
  };
})();
