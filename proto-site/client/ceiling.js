/* Калькулятор натяжных потолков: комнаты с чертежом, смета по позициям, добавление позиций
   из каталога поставщиков, из «Моего прайса» и своих. Экран /calc/materials/ceiling.
   Ориентир по функциям — приложения для потолочников (замер, чертёж, смета, свои цены). Цены — ориентиры по Краснодару.
   Формы: прямоугольник, Г-образная, многоугольник по стенам, без чертежа. Виды сметы: клиенту, закупка, монтажникам, прибыль. */
(function () {
  const { esc, fmt, qs, qsa, go, icon, toast, route, renderApp, uid, modal, modalHead, closeModal } = window.RC;
  const f1 = (n) => String(Math.round((+n || 0) * 100) / 100).replace('.', ',');
  const rub = (n) => `${fmt(Math.round(n))} ₽`;
  const r2 = (n) => Math.round(n * 100) / 100;
  const up = Math.ceil;
  const C = () => window.RCCatalogData;
  /* Режим мастера — калькулятор открыт в кабинете партнёра. На сайте клиент видит только смету:
     виды «Закупка / Монтажникам / Прибыль», наценка, скидка, «Мой прайс» и отправка клиенту доступны только партнёру. */
  const MASTER = !!(window.RCMaster && window.RCMaster.on);

  const FABRICS = { matt: ['Матовое', 420, 'ceil-canvas-matt'], satin: ['Сатин', 480, 'ceil-canvas-satin'], gloss: ['Глянцевое', 520, 'ceil-canvas-gloss'] };
  const PROFILES = { baguette: ['Багет + вставка', 120, 'ceil-baguette'], shadow: ['Теневой профиль', 520, 'ceil-shadow'], float: ['Парящий профиль', 780, 'ceil-float'] };
  const ELEMS = [
    ['spots', 'Споты', 'шт', 0, 1],
    ['lamps', 'Люстры', 'шт', 0, 1],
    ['track', 'Трек / световая линия', 'м', 0, 0.5],
    ['niche', 'Ниша под штору / карниз', 'м', 0, 0.5],
    ['level', 'Второй уровень (короб)', 'м²', 0, 0.5],
    ['curve', 'Дуги и криволинейные участки', 'м', 0, 0.5],
    ['cutout', 'Вырезы (вентиляция, люк)', 'шт', 0, 1],
    ['pipes', 'Обход труб', 'шт', 0, 1],
  ];
  const SEGS = () => [[4.2, 'R'], [2, 'R'], [1.6, 'L'], [1.6, 'R'], [2.6, 'R'], [3.6, 'R']].map(([len, turn]) => ({ len, turn }));
  const room = (name) => ({ id: uid(), name, shape: 'rect', a: 4.2, b: 3.6, c: 1.5, d: 1.2, diag: '', qa: 15, qp: 16, qc: 4, segs: SEGS(), spots: 6, lamps: 1, track: 0, niche: 0, pipes: 0, level: 0, curve: 0, cutout: 0 });
  const CONDS = [['high', 'Потолок выше 3,1 м', 'Надбавка за высоту более 3,1 м', 'area', 'м²', 100], ['lift', 'Подъём без лифта', 'Подъём инструмента и материала без лифта', 'one', 'раз', 500], ['protect', 'Защита пола и мебели', 'Защита пола и мебели плёнкой', 'area', 'м²', 40]];
  const VIEWS = [['client', 'Клиенту'], ['buy', 'Закупка'], ['crew', 'Монтажникам'], ['profit', 'Прибыль']];
  const ui = { rooms: [room('Гостиная')], cur: 0, fabric: 'matt', profile: 'baguette', prices: {}, costs: {}, wages: {}, extra: [], own: [{ id: 'own1', name: 'Полотно тканевое, 5 м', unit: 'м²', price: 1250 }], work: true, markup: 0, disc: 0, min: 0, view: 'client', cond: {}, noteClient: '', noteCrew: '', addQty: 'one', send: { what: 'both', hideClient: false, photos: false } };

  /* многоугольник: стены по порядку, после каждой поворот на 90° направо или налево */
  const polyPts = (r) => {
    let x = 0, y = 0, dx = 1, dy = 0; const pts = [[0, 0]];
    (r.segs || []).forEach((s) => { const l = Math.max(0, +s.len || 0); x = r2(x + dx * l); y = r2(y + dy * l); pts.push([x, y]); [dx, dy] = s.turn === 'L' ? [dy, -dx] : [-dy, dx]; });
    const end = pts[pts.length - 1];
    return { pts: pts.slice(0, -1), end, gap: r2(Math.hypot(end[0], end[1])) };
  };
  const dims = (r) => {
    if (r.shape === 'quick') return { area: r2(+r.qa || 0), perim: r2(+r.qp || 0), corners: Math.max(3, Math.round(+r.qc || 4)) };
    if (r.shape === 'poly') {
      const { pts } = polyPts(r); let s2 = 0;
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; s2 += p[0] * q[1] - q[0] * p[1]; });
      return { area: r2(Math.abs(s2) / 2), perim: r2((r.segs || []).reduce((s, x) => s + (+x.len || 0), 0)), corners: pts.length };
    }
    const a = +r.a || 0, b = +r.b || 0, c = r.shape === 'L' ? +r.c || 0 : 0, d = r.shape === 'L' ? +r.d || 0 : 0;
    return { area: r2(Math.max(0, a * b - c * d)), perim: r2(2 * (a + b)), corners: r.shape === 'L' ? 6 : 4 };
  };
  const cornersWord = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'угол' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'угла' : 'углов');
  const shapeName = (r) => ({ rect: 'прямоугольная', L: 'Г-образная', poly: 'многоугольник', quick: 'без чертежа' }[r.shape] || '');
  const sizeText = (r) => (r.shape === 'poly' ? `стены ${(r.segs || []).map((s) => f1(s.len)).join(' · ')} м` : r.shape === 'quick' ? '' : `${f1(r.a)} × ${f1(r.b)} м`);
  const lightSpots = (r) => Math.max(1, Math.ceil(dims(r).area * 150 / 600));

  /* ---------- расчёт ---------- */
  function compute() {
    const tot = ui.rooms.reduce((s, r) => { const d = dims(r); s.area += d.area; s.perim += d.perim; s.corners += d.corners; s.xcorn += Math.max(0, d.corners - 4); ELEMS.forEach(([k]) => { s[k] = (s[k] || 0) + (+r[k] || 0); }); return s; }, { area: 0, perim: 0, corners: 0, xcorn: 0 });
    tot.area = r2(tot.area); tot.perim = r2(tot.perim);
    const f = FABRICS[ui.fabric], pf = PROFILES[ui.profile];
    const L = (k, n, qty, unit, price, prod) => ({ k, n, qty: r2(qty), unit, price: ui.prices[k] != null ? ui.prices[k] : price, prod });
    const lines = [
      L('canvas', `Полотно ПВХ ${f[0].toLowerCase()}, 3,2 м`, tot.area * 1.08, 'м²', f[1], f[2]),
      L('profile', pf[0], up(tot.perim * 1.05), 'м', pf[1], pf[2]),
    ];
    if (ui.profile === 'baguette') lines.push(L('insert', 'Вставка маскировочная', up(tot.perim * 1.05), 'м', 35));
    lines.push(L('fix', 'Дюбели, саморезы, уголки', up(tot.perim / 5), 'набор', 60));
    if (tot.spots) lines.push(L('ring', 'Платформа и термокольцо под споты', tot.spots, 'шт', 240, 'ceil-spot-ring'));
    if (tot.lamps) lines.push(L('plat', 'Платформа под люстру', tot.lamps, 'шт', 350, 'ceil-chandelier-platform'));
    if (tot.track) lines.push(L('trackp', 'Профиль под трек / световую линию', tot.track, 'м', 2200, 'ceil-track-profile'));
    if (tot.niche) lines.push(L('nichep', 'Потолочный карниз-ниша', tot.niche, 'м', 1300, 'ceil-niche'));
    if (tot.level) lines.push(L('levelp', 'Профиль и подвесы второго уровня', tot.level, 'м²', 650));
    if (tot.curve) lines.push(L('curvep', 'Гибкий профиль для дуг', tot.curve, 'м', 1100));
    if (tot.cutout) lines.push(L('cutp', 'Вставка под вырез', tot.cutout, 'шт', 280));
    if (tot.pipes) lines.push(L('pipe', 'Обход трубы (кольцо)', tot.pipes, 'шт', 150));
    ui.extra.filter((e) => !e.work).forEach((e) => lines.push({ k: e.id, n: e.name, qty: e.qty, unit: e.unit, price: ui.prices[e.id] != null ? ui.prices[e.id] : e.price, extra: e }));
    lines.forEach((l) => { l.sum = l.qty * l.price; l.cost = ui.costs[l.k] != null ? ui.costs[l.k] : Math.round(l.price * 0.65); l.costSum = l.qty * l.cost; });
    const W = (k, n, qty, unit, price) => (qty > 0 ? { k, n, qty: r2(qty), unit, price: ui.prices[k] != null ? ui.prices[k] : price, sum: 0 } : null);
    const works = [
      W('w_main', 'Монтаж полотна и профиля', tot.area, 'м²', ui.profile === 'baguette' ? 450 : 750),
      W('w_spot', 'Установка спотов', tot.spots, 'шт', 350),
      W('w_lamp', 'Установка люстр', tot.lamps, 'шт', 600),
      W('w_track', 'Монтаж трека / световой линии', tot.track, 'м', 900),
      W('w_niche', 'Ниша под штору', tot.niche, 'м', 800),
      W('w_level', 'Монтаж второго уровня', tot.level, 'м²', 900),
      W('w_curve', 'Монтаж по дугам', tot.curve, 'м', 700),
      W('w_cut', 'Выполнение вырезов', tot.cutout, 'шт', 400),
      W('w_pipe', 'Обход труб', tot.pipes, 'шт', 300),
      W('w_corner', 'Дополнительные углы (сверх 4 на комнату)', tot.xcorn, 'шт', 200),
      ...CONDS.map(([k, , n, by, unit, price]) => (ui.cond[k] ? W('w_' + k, n, by === 'area' ? tot.area : 1, unit, price) : null)),
    ].filter(Boolean);
    ui.extra.filter((e) => e.work).forEach((e) => works.push({ k: e.id, n: e.name, qty: e.qty, unit: e.unit, price: ui.prices[e.id] != null ? ui.prices[e.id] : e.price, extra: e }));
    works.forEach((w) => { w.sum = w.qty * w.price; w.cost = ui.wages[w.k] != null ? ui.wages[w.k] : Math.round(w.price * 0.6); w.costSum = w.qty * w.cost; });
    const mat = lines.reduce((s, l) => s + l.sum, 0), work = works.reduce((s, w) => s + w.sum, 0);
    const base = mat + (ui.work ? work : 0), withMk = base * (1 + (+ui.markup || 0) / 100), discSum = withMk * Math.min(100, +ui.disc || 0) / 100, net = withMk - discSum, minUp = +ui.min > net;
    const buy = lines.reduce((s, l) => s + l.costSum, 0), crew = ui.work ? works.reduce((s, w) => s + w.costSum, 0) : 0, total = Math.max(net, +ui.min || 0);
    const rd = Math.round;
    return { tot, lines, works, mat, work, base, k: (1 + (+ui.markup || 0) / 100) * (1 - Math.min(100, +ui.disc || 0) / 100), markupSum: withMk - base, discSum, minUp, total, buy, crew, profit: rd(total) - rd(buy) - rd(crew) };
  }

  /* ---------- чертёж ---------- */
  function polyDrawing(r) {
    const W = 320, H = 200, pad = 30; const { pts, end, gap } = polyPts(r);
    const all = pts.concat([end]), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const minX = Math.min(...xs), minY = Math.min(...ys), bw = Math.max(0.5, Math.max(...xs) - minX), bh = Math.max(0.5, Math.max(...ys) - minY);
    const k = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh), ox = (W - bw * k) / 2, oy = (H - bh * k) / 2;
    const P = (p) => [ox + (p[0] - minX) * k, oy + (p[1] - minY) * k]; const sp = all.map(P);
    let s2 = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; s2 += p[0] * q[1] - q[0] * p[1]; }); const sign = s2 >= 0 ? 1 : -1;
    const inside = (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const lbl = [];
    const nrm = (i) => { const a = sp[i], b = sp[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [sign * (b[1] - a[1]) / len, -sign * (b[0] - a[0]) / len]; };
    pts.forEach((p, i) => {
      const a = sp[i], b = sp[i + 1], [nx, ny] = nrm(i), [px, py] = nrm((i + pts.length - 1) % pts.length);
      lbl.push(`<text x="${(a[0] + b[0]) / 2 + nx * 12}" y="${(a[1] + b[1]) / 2 + ny * 12 + 4}" text-anchor="middle" class="cl-d">${f1(r.segs[i].len)}</text>`);
      lbl.push(`<text x="${a[0] + (nx + px) * 9}" y="${a[1] + (ny + py) * 9 + 4}" text-anchor="middle" class="cl-d cl-d--pt">${String.fromCharCode(65 + i)}</text>`);
    });
    const dots = [], want = Math.min(+r.spots || 0, 24), n = Math.max(2, up(Math.sqrt(want * 2.2)));
    for (let iy = 0; iy < n && dots.length < want; iy++) for (let ix = 0; ix < n && dots.length < want; ix++) { const x = minX + bw * (ix + 0.5) / n, y = minY + bh * (iy + 0.5) / n; if (inside(x, y)) { const q = P([x, y]); dots.push(`<circle cx="${q[0]}" cy="${q[1]}" r="3.2" class="cl-spot"/>`); } }
    const path = 'M' + sp.map((q) => q.join(',')).join(' L') + (gap < 0.02 ? ' Z' : '');
    return `<svg class="cl-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Чертёж комнаты ${esc(r.name)}"><path d="${path}" class="cl-room ${gap < 0.02 ? '' : 'is-open'}"/>${dots.join('')}${lbl.join('')}</svg>`;
  }
  function drawing(r) {
    if (r.shape === 'poly') return polyDrawing(r);
    if (r.shape === 'quick') return `<p class="cl-nodraw">${icon('ruler')} Без чертежа: смета считается по введённым площади, периметру и числу углов.</p>`;
    const W = 320, H = 190, pad = 34;
    const a = Math.max(0.5, +r.a || 0.5), b = Math.max(0.5, +r.b || 0.5);
    const k = Math.min((W - pad * 2) / a, (H - pad * 2) / b);
    const x0 = (W - a * k) / 2, y0 = (H - b * k) / 2, w = a * k, h = b * k;
    let path = `M${x0},${y0} h${w} v${h} h${-w} Z`, cutLbl = '';
    if (r.shape === 'L') {
      const cw = Math.min(+r.c || 0, a - 0.3) * k, ch = Math.min(+r.d || 0, b - 0.3) * k;
      path = `M${x0},${y0} h${w - cw} v${ch} h${cw} v${h - ch} h${-w} Z`;
      cutLbl = `<text x="${x0 + w - cw / 2}" y="${y0 + ch + 14}" text-anchor="middle" class="cl-d">${f1(r.c)} × ${f1(r.d)}</text>`;
    }
    const diag = Math.sqrt(a * a + b * b);
    const diagLine = r.shape === 'rect' ? `<line x1="${x0}" y1="${y0}" x2="${x0 + w}" y2="${y0 + h}" class="cl-diag"/><text x="${x0 + w / 2 + 6}" y="${y0 + h / 2 - 6}" class="cl-d cl-d--diag">${f1(r2(diag))}</text>` : '';
    const dots = [];
    const sp = Math.min(+r.spots || 0, 24), cols = Math.max(1, Math.round(Math.sqrt(sp * a / b))), rows = Math.max(1, up(sp / cols));
    for (let i = 0; i < sp; i++) { const cx = x0 + w * ((i % cols) + 0.5) / cols, cy = y0 + h * (Math.floor(i / cols) + 0.5) / rows; dots.push(`<circle cx="${cx}" cy="${cy}" r="3.2" class="cl-spot"/>`); }
    const lvl = +r.level ? `<rect x="${x0 + w * 0.18}" y="${y0 + h * 0.2}" width="${w * 0.64}" height="${h * 0.6}" rx="3" class="cl-level"/><text x="${x0 + w * 0.5}" y="${y0 + h * 0.2 - 3}" text-anchor="middle" class="cl-d">2-й уровень ${f1(r.level)} м²</text>` : '';
    const lamp = +r.lamps ? `<g class="cl-lamp"><circle cx="${x0 + w / 2}" cy="${y0 + h / 2}" r="9"/><path d="M${x0 + w / 2 - 5},${y0 + h / 2} h10 M${x0 + w / 2},${y0 + h / 2 - 5} v10"/></g>` : '';
    return `<svg class="cl-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Чертёж комнаты ${esc(r.name)}"><path d="${path}" class="cl-room"/>${diagLine}${lvl}${dots.join('')}${lamp}
      <text x="${x0 + w / 2}" y="${y0 - 10}" text-anchor="middle" class="cl-d">${f1(r.a)} м</text><text x="${x0 - 10}" y="${y0 + h / 2}" text-anchor="middle" class="cl-d" transform="rotate(-90 ${x0 - 10} ${y0 + h / 2})">${f1(r.b)} м</text>${cutLbl}</svg>`;
  }
  function diagCheck(r) {
    if (r.shape === 'poly') { const g = polyPts(r).gap; return g < 0.02 ? `<div class="cl-chk is-ok">${icon('check')}<span>Контур замкнут</span></div>` : `<div class="cl-chk is-bad">${icon('alert-triangle')}<span>Контур не замкнут: до точки A не хватает ${f1(r2(g * 100))} см. Проверьте длины стен и повороты.</span></div>`; }
    if (r.shape !== 'rect' || r.diag === '' || r.diag == null) return '';
    const exp = Math.sqrt(r.a * r.a + r.b * r.b), dv = Math.abs((+r.diag) - exp);
    return dv <= 0.03 ? `<div class="cl-chk is-ok">${icon('check')}<span>Диагональ сходится: расчётная ${f1(r2(exp))} м, замер ${f1(+r.diag)} м</span></div>`
      : `<div class="cl-chk is-bad">${icon('alert-triangle')}<span>Не сходится на ${f1(r2(dv * 100))} см (расчётная ${f1(r2(exp))} м). Стены не под прямым углом: замерьте углы и стороны ещё раз.</span></div>`;
  }

  /* ---------- экран ---------- */
  const num = (k, label, v, unit, step = 0.05, min = 0.5) => `<label class="mc-f"><span>${label}</span><div class="mc-num"><input type="number" data-cl="${k}" value="${esc(v)}" min="${min}" step="${step}"><em>${unit}</em></div></label>`;
  const SHAPES = [['rect', 'Прямоугольник'], ['L', 'Г-образная (с выступом)'], ['poly', 'Многоугольник: стены по порядку'], ['quick', 'Без чертежа: площадь и периметр']];
  function shapeFields(r) {
    if (r.shape === 'quick') return num('qa', 'Площадь', r.qa, 'м²', 0.1, 1) + num('qp', 'Периметр', r.qp, 'м', 0.1, 1) + num('qc', 'Углов', r.qc, 'шт', 1, 3);
    if (r.shape === 'poly') return `<div class="mc-f--span cl-segs">${r.segs.map((s, i) => `<div class="cl-seg"><b>${String.fromCharCode(65 + i)}${String.fromCharCode(65 + (i + 1) % r.segs.length)}</b><div class="mc-num"><input type="number" data-cl-seg="${i}" value="${esc(s.len)}" min="0.05" step="0.05" aria-label="Длина стены"><em>м</em></div><button type="button" class="chip" data-cl-turn="${i}" title="Поворот после стены">${s.turn === 'L' ? '↰ налево' : '↱ направо'}</button><button type="button" class="btn btn--ghost btn--sm btn--icon" data-cl-segdel="${i}" aria-label="Убрать стену" ${r.segs.length <= 3 ? 'disabled' : ''}>${icon('x')}</button></div>`).join('')}<button type="button" class="btn btn--ghost btn--sm" id="cl-seg-add">${icon('plus')} Стена</button></div>`;
    return num('a', 'Длина', r.a, 'м') + num('b', 'Ширина', r.b, 'м') + (r.shape === 'L' ? num('c', 'Выступ: длина', r.c, 'м') + num('d', 'Выступ: ширина', r.d, 'м') : `<label class="mc-f mc-f--span"><span>Замер диагонали (для проверки)</span><div class="mc-num"><input type="number" data-cl="diag" value="${esc(r.diag)}" placeholder="не обязательно" min="0" step="0.01"><em>м</em></div></label>`);
  }
  /* строка сметы: в виде «Клиенту» правится цена, в «Закупке» — закупочная, в «Монтажникам» — оплата */
  function row(l, mode) {
    const val = mode === 'client' ? l.price : l.cost, sum = mode === 'client' ? l.sum : l.costSum;
    const attr = mode === 'client' ? 'data-cl-price' : mode === 'buy' ? 'data-cl-cost' : 'data-cl-wage';
    const qty = l.extra ? `<input class="cl-qty" type="number" value="${esc(l.qty)}" min="0" step="0.1" data-cl-qty="${esc(l.k)}" aria-label="Количество"> ${esc(l.unit)}` : `${f1(l.qty)} ${esc(l.unit)}`;
    return `<div class="mc-line ${l.k === 'canvas' ? 'is-main' : ''}"><div><b>${esc(l.n)}</b><small>${qty}${l.extra && l.extra.seller ? ` · ${esc(l.extra.seller)}` : ''}${l.extra ? ` · <a href="#" data-cl-del="${esc(l.k)}">убрать</a>` : ''}</small></div><div class="mc-price"><input type="number" value="${Math.round(val)}" ${attr}="${esc(l.k)}" aria-label="Цена за ${esc(l.unit)}"><em>₽</em></div><b class="mc-line__sum">${rub(sum)}</b></div>`;
  }
  function estimate(res) {
    const v = ui.view, sumRow = (t, val, cls = '') => `<div class="mc-tot ${cls}"><span>${t}</span><b>${val}</b></div>`;
    if (v === 'buy') return `<p class="cl-viewnote">Что купить и по какой цене. Клиент эту смету не видит.</p><div class="mc-lines">${res.lines.map((l) => row(l, 'buy')).join('')}</div><div class="mc-total"><span>Закупка материалов</span><b>${rub(res.buy)}</b></div>`;
    if (v === 'crew') return `<p class="cl-viewnote">Объём работ и оплата бригаде. Клиент эту смету не видит.</p><div class="mc-lines">${res.works.map((w) => row(w, 'crew')).join('')}</div>
      <label class="mc-f cl-note"><span>Примечание монтажникам</span><textarea data-cl-note="noteCrew" rows="2" placeholder="Например, ключи у консьержа, люстру привезёт клиент">${esc(ui.noteCrew)}</textarea></label>
      <div class="mc-total"><span>Оплата монтажникам</span><b>${rub(res.crew)}</b></div>`;
    if (v === 'profit') { const pct = res.total ? Math.round(res.profit / res.total * 100) : 0; return `<p class="cl-viewnote">Сколько остаётся после закупки и оплаты бригаде.</p>${sumRow('Клиент платит', rub(res.total))}${sumRow('Закупка материалов', '−' + rub(res.buy))}${sumRow('Оплата монтажникам', '−' + rub(res.crew))}${sumRow('Себестоимость', rub(res.buy + res.crew))}<div class="mc-total"><span>Прибыль · ${pct}%</span><b class="${res.profit < 0 ? 'cl-neg' : ''}">${rub(res.profit)}</b></div>`; }
    return `<div class="mc-lines">${res.lines.map((l) => row(l, 'client')).join('')}</div>
          <button type="button" class="btn btn--ghost btn--sm cl-addbtn" id="cl-add" data-testid="cl-add">${icon('plus')} Добавить позицию</button>
          <div class="mc-tot"><span>Материалы</span><b>${rub(res.mat)}</b></div>
          <label class="mc-work ${ui.work ? 'is-on' : ''}"><input type="checkbox" data-cl-work ${ui.work ? 'checked' : ''}><div><b>Работы</b><small>Монтаж полотна, света и ниш · Краснодар</small></div><div></div><b>${rub(res.work)}</b></label>
          ${ui.work ? `<div class="mc-lines cl-works">${res.works.map((w) => row(w, 'client')).join('')}</div>` : ''}
          ${MASTER ? `<div class="cl-adj"><label class="mc-f"><span>Наценка</span><div class="mc-num"><input type="number" data-cl-top="markup" value="${esc(ui.markup)}" min="0" step="1"><em>%</em></div></label><label class="mc-f"><span>Скидка</span><div class="mc-num"><input type="number" data-cl-top="disc" value="${esc(ui.disc)}" min="0" max="100" step="1"><em>%</em></div></label><label class="mc-f"><span>Мин. сумма договора</span><div class="mc-num"><input type="number" data-cl-top="min" value="${esc(ui.min)}" min="0" step="500"><em>₽</em></div></label></div>` : ''}
          ${res.markupSum > 0 ? sumRow(`Наценка ${esc(ui.markup)}%`, '+' + rub(res.markupSum)) : ''}${res.discSum > 0 ? sumRow(`Скидка ${esc(ui.disc)}%`, '−' + rub(res.discSum)) : ''}${res.minUp ? sumRow('Доведено до минимальной суммы договора', rub(+ui.min)) : ''}
          ${MASTER ? `<label class="mc-f cl-note"><span>Примечание клиенту</span><textarea data-cl-note="noteClient" rows="2" placeholder="Например, цена действует 7 дней">${esc(ui.noteClient)}</textarea></label>` : ''}
          <div class="mc-total"><span>Итого${ui.work ? ' с работой' : ''}</span><b>${rub(res.total)}</b></div>`;
  }
  function page() {
    ui.view = 'client'; /* виды мастера показывает кабинет партнёра: один общий блок для всех калькуляторов */
    const res = compute();
    const r = ui.rooms[ui.cur] || ui.rooms[0];
    const d = dims(r);
    const tabs = ui.rooms.map((x, i) => `<button type="button" class="chip ${i === ui.cur ? 'is-on' : ''}" data-cl-room="${i}">${esc(x.name)} · ${f1(dims(x).area)} м²</button>`).join('') + `<button type="button" class="chip" id="cl-add-room">${icon('plus')} Комната</button>`;
    const elems = ELEMS.map(([k, label, unit, min, step]) => `<label class="mc-f"><span>${label}</span><div class="mc-num"><input type="number" data-cl="${k}" value="${esc(r[k])}" min="${min}" step="${step}"><em>${unit}</em></div></label>`).join('');
    const ls = lightSpots(r), light = d.area > 0 && +r.spots !== ls ? `<div class="cl-chk cl-chk--tip">${icon('lightbulb')}<span>Свет: на ${f1(d.area)} м² нужно около ${fmt(Math.round(d.area * 150))} лм — это ${ls} спотов по 7 Вт. <a href="#" id="cl-light" data-n="${ls}">Поставить ${ls}</a></span></div>` : '';
    const conds = CONDS.map(([k, t]) => `<label class="cl-keep"><input type="checkbox" data-cl-cond="${k}" ${ui.cond[k] ? 'checked' : ''}> ${t}</label>`).join('');
    const views = VIEWS.map(([k, t]) => `<button type="button" class="chip ${ui.view === k ? 'is-on' : ''}" data-cl-view="${k}">${t}</button>`).join('');
    return `<section class="section--tight"><div class="wrap mc-wrap" data-testid="ceiling-calc">
      <div class="calc-top">
        <a class="btn btn--ghost btn--sm btn--icon calc-top__back" href="#/calc/materials" data-testid="mc-back" aria-label="Назад к списку расчётов" title="Назад к списку расчётов">${icon('arrow-left')}</a>
        <div class="crumbs calc-top__crumbs"><a href="#/calc">Калькулятор</a>${icon('chevron-right')}<a class="calc-top__parent" href="#/calc/materials">Отдельный расчёт</a>${icon('chevron-right')}<span>Натяжные потолки</span></div>
        ${window.RCProjectCalcs ? window.RCProjectCalcs.libraryLink('calc-library-link') : ''}
      </div>
      <div class="mc-head"><span class="mc-card__ico">${icon('layout-grid')}</span><div><h1 class="mc-h1">Натяжные потолки</h1><p class="muted">Комнаты с чертежом, смета по позициям, свои цены и товары из каталога поставщиков · этап «Чистовая отделка»</p></div></div>
      <div class="mc-lay">
        <div class="card mc-form"><h4>Помещения</h4>
          <div class="cl-tabs">${tabs}</div>
          <div class="mc-fields" style="margin-top:.9rem">
            <label class="mc-f mc-f--span"><span>Название комнаты</span><input data-cl="name" value="${esc(r.name)}"></label>
            <label class="mc-f mc-f--span"><span>Форма</span><select data-cl="shape">${SHAPES.map(([k, t]) => `<option value="${k}" ${r.shape === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
            ${shapeFields(r)}
          </div>
          <div class="cl-draw">${drawing(r)}<div class="cl-meta"><span><b>${f1(d.area)} м²</b> площадь</span><span><b>${f1(d.perim)} м</b> периметр</span><span><b>${d.corners}</b> ${cornersWord(d.corners)}</span></div></div>
          ${diagCheck(r)}
          <h4 style="margin-top:1.1rem">Что в комнате</h4>
          <div class="mc-fields">${elems}</div>
          ${light}
          <div class="cl-roomacts"><button type="button" class="btn btn--ghost btn--sm" id="cl-copy-room">${icon('copy')} Дублировать комнату</button>${ui.rooms.length > 1 ? `<button type="button" class="btn btn--ghost btn--sm" id="cl-del-room">${icon('trash')} Удалить комнату</button>` : ''}</div>
          <h4 style="margin-top:1.1rem">Материалы для всех комнат</h4>
          <div class="mc-fields">
            <label class="mc-f"><span>Полотно</span><select data-cl-g="fabric">${Object.entries(FABRICS).map(([k, v]) => `<option value="${k}" ${ui.fabric === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
            <label class="mc-f"><span>Профиль</span><select data-cl-g="profile">${Object.entries(PROFILES).map(([k, v]) => `<option value="${k}" ${ui.profile === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
          </div>
          <h4 style="margin-top:1.1rem">Условия объекта</h4>
          <div class="cl-conds">${conds}</div>
        </div>
        <div class="card mc-res"><div class="mc-res__h"><h4>Смета</h4><span class="pill">${f1(res.tot.area)} м² · ${ui.rooms.length} ${ui.rooms.length === 1 ? 'комната' : ui.rooms.length < 5 ? 'комнаты' : 'комнат'}</span></div>
          ${estimate(res)}
          <div class="mc-acts">
            <button type="button" class="btn btn--primary" id="cl-cart">${icon('shopping-bag')} В список покупок</button>
            <a class="btn btn--ghost" href="#/catalog?sec=goods&cat=ceilings">${icon('store')} Каталог поставщиков</a>
            <a class="btn btn--ghost" href="#/catalog/s/ceiling">${icon('hard-hat')} Нужен мастер</a>
            <button type="button" class="btn btn--ghost" id="cl-budget">${icon('wallet')} В бюджет маршрута</button>
            <button type="button" class="btn btn--ghost btn--icon" id="cl-share" aria-label="Скопировать расчёт">${icon('copy')}</button>
          </div>
        </div>
      </div>
    </div></section>`;
  }

  /* ---------- добавление позиции ---------- */
  const addQtyVal = () => { const t = compute().tot; return ui.addQty === 'area' ? t.area : ui.addQty === 'perim' ? t.perim : 1; };
  function addModal(tab = 'cat', q = '') {
    const d = C(); const sellers = (window.RC.D && window.RC.D.partners) || [];
    const sName = (id) => { const s = sellers.find((x) => x.id === id); return s ? s.name : ''; };
    const tabs = [['cat', 'Каталог поставщиков'], ...(MASTER ? [['own', 'Мой прайс']] : []), ['new', 'Своя позиция']].map(([k, t]) => `<button type="button" class="chip ${k === tab ? 'is-on' : ''}" data-cl-tab="${k}">${t}</button>`).join('');
    const t = compute().tot;
    const qtyRow = tab === 'new' ? '' : `<div class="cl-qtyrow"><span>Количество</span>${[['one', '1'], ['area', `по площади ${f1(t.area)} м²`], ['perim', `по периметру ${f1(t.perim)} м`]].map(([k, l]) => `<button type="button" class="chip ${ui.addQty === k ? 'is-on' : ''}" data-cl-aq="${k}">${l}</button>`).join('')}</div>`;
    let body = '';
    if (tab === 'cat') {
      const cats = ['ceilings', 'lighting', 'electrical'];
      const items = d.products.filter((p) => cats.includes(p.cat) && (!q || (p.name + ' ' + p.variant).toLowerCase().includes(q.toLowerCase())));
      body = `<div class="mc-search" style="margin-bottom:.7rem">${icon('search')}<input id="cl-q" placeholder="Профиль, светильник, лента…" value="${esc(q)}"></div>
        <div class="cl-list">${items.map((p) => `<div class="cl-item"><img src="${esc(p.imgs[0])}" alt="" loading="lazy"><div><b>${esc(p.name)}</b><small>${esc(p.variant)} · ${esc(sName(p.seller))}</small></div><b class="cl-item__p">${rub(p.price)}<small>/${esc(p.unit)}</small></b><button type="button" class="btn btn--ghost btn--sm" data-cl-pick="${p.id}">Добавить</button></div>`).join('') || '<p class="muted">Ничего не нашли</p>'}</div>`;
    } else if (tab === 'own') {
      body = `<div class="cl-list">${ui.own.map((o) => `<div class="cl-item cl-item--own"><span class="mc-card__ico">${icon(o.work ? 'hard-hat' : 'tag')}</span><div><b>${esc(o.name)}</b><small>Мой прайс · ${o.work ? 'работа' : 'материал'}</small></div><b class="cl-item__p">${rub(o.price)}<small>/${esc(o.unit)}</small></b><button type="button" class="btn btn--ghost btn--sm" data-cl-own="${o.id}">Добавить</button></div>`).join('') || '<p class="muted">Прайс пока пуст. Добавьте позицию на вкладке «Своя позиция» и отметьте «Запомнить в моём прайсе».</p>'}</div>`;
    } else {
      body = `<div class="mc-fields"><label class="mc-f mc-f--span"><span>Название</span><input id="cl-n-name" placeholder="Например, Демонтаж старого потолка"></label>
        <label class="mc-f"><span>Тип</span><select id="cl-n-type"><option value="m">Материал</option><option value="w">Работа</option></select></label>
        <label class="mc-f"><span>Единица</span><select id="cl-n-unit"><option>шт</option><option>м²</option><option>м</option><option>компл</option></select></label>
        <label class="mc-f"><span>Количество</span><input id="cl-n-qty" type="number" value="1" min="0" step="0.1"></label>
        <label class="mc-f"><span>Цена за единицу, ₽</span><input id="cl-n-price" type="number" value="0" min="0" step="10"></label></div>
        ${MASTER ? '<label class="cl-keep"><input type="checkbox" id="cl-n-keep" checked> Запомнить в моём прайсе</label>' : ''}
        <button type="button" class="btn btn--primary" id="cl-n-ok" style="margin-top:.8rem">Добавить в смету</button>`;
    }
    modal(`${modalHead('Добавить позицию', 'Цены и количество можно поправить в смете')}<div class="cl-tabs" style="margin-bottom:.8rem">${tabs}</div>${qtyRow}${body}`, { onOpen: () => bindModal(tab, q) });
  }
  function bindModal(tab, q) {
    qsa('[data-cl-tab]').forEach((b) => (b.onclick = () => addModal(b.dataset.clTab)));
    qsa('[data-cl-aq]').forEach((b) => (b.onclick = () => { ui.addQty = b.dataset.clAq; addModal(tab, q || ''); }));
    const qi = qs('#cl-q'); if (qi) { qi.oninput = () => { const v = qi.value; addModal('cat', v); const n = qs('#cl-q'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); } }; }
    qsa('[data-cl-pick]').forEach((b) => (b.onclick = () => {
      const p = C().products.find((x) => x.id === b.dataset.clPick); const s = ((window.RC.D && window.RC.D.partners) || []).find((x) => x.id === p.seller);
      ui.extra.push({ id: 'x' + uid(), name: p.name, unit: p.unit, qty: addQtyVal(), price: p.price, seller: s ? s.name : '', prod: p.id });
      closeModal(); toast(`${p.name} добавлено в смету`); renderApp();
    }));
    qsa('[data-cl-own]').forEach((b) => (b.onclick = () => { const o = ui.own.find((x) => x.id === b.dataset.clOwn); ui.extra.push({ id: 'x' + uid(), name: o.name, unit: o.unit, qty: addQtyVal(), price: o.price, seller: 'мой прайс', work: !!o.work }); closeModal(); renderApp(); }));
    const ok = qs('#cl-n-ok'); if (ok) ok.onclick = () => {
      const name = qs('#cl-n-name').value.trim(); if (!name) { toast('Введите название'); return; }
      const e = { id: 'x' + uid(), name, unit: qs('#cl-n-unit').value, qty: +qs('#cl-n-qty').value || 1, price: +qs('#cl-n-price').value || 0, seller: '', work: qs('#cl-n-type').value === 'w' };
      ui.extra.push(e); if (qs('#cl-n-keep') && qs('#cl-n-keep').checked) ui.own.push({ id: 'own' + uid(), name: e.name, unit: e.unit, price: e.price, work: e.work });
      closeModal(); renderApp();
    };
  }

  function offerText() {
    const res = compute(), sd = ui.send, out = [`Натяжные потолки — ${f1(res.tot.area)} м²`];
    if (sd.what !== 'estimate') out.push('', 'Чертёж:', ...ui.rooms.map((x) => { const d = dims(x); return `${x.name}: ${[shapeName(x), sizeText(x), `${f1(d.area)} м²`, `периметр ${f1(d.perim)} м`].filter(Boolean).join(', ')}`; }));
    if (sd.what !== 'drawing') { out.push('', 'Смета:', ...res.lines.map((l) => `${l.n}: ${f1(l.qty)} ${l.unit} = ${rub(l.sum * res.k)}`)); if (ui.work) out.push(`Работы: ${rub(res.work * res.k)}`); if (res.discSum > 0) out.push(`Скидка ${ui.disc}% учтена`); out.push(`Итого: ${rub(res.total)}`); }
    if (ui.noteClient.trim()) out.push('', ui.noteClient.trim());
    if (!sd.hideClient) out.push('', 'Заказчик: указан в карточке объекта');
    return out.join('\n');
  }
  function sendModal() {
    const sd = ui.send, rd = ([v, t]) => `<label class="cl-opt"><input type="radio" name="cl-what" value="${v}" ${sd.what === v ? 'checked' : ''}><span>${t}</span></label>`;
    modal(`${modalHead('Отправить клиенту', 'Выберите, что войдёт в комплект')}
      <div class="cl-opts">${[['both', 'Смета и чертежи'], ['estimate', 'Только смета'], ['drawing', 'Только чертежи']].map(rd).join('')}</div>
      <label class="cl-keep"><input type="checkbox" id="cl-s-hide" ${sd.hideClient ? 'checked' : ''}> Скрыть данные клиента</label>
      <label class="cl-keep"><input type="checkbox" id="cl-s-photo" ${sd.photos ? 'checked' : ''}> Добавить фотографии объекта</label>
      <pre class="cl-pre" id="cl-s-pre">${esc(offerText())}</pre>
      <button type="button" class="btn btn--primary" id="cl-s-copy" style="margin-top:.8rem">${icon('copy')} Скопировать текст</button>`, { onOpen: () => {
      const upd = () => { sd.what = (qs('input[name=cl-what]:checked') || {}).value || 'both'; sd.hideClient = qs('#cl-s-hide').checked; sd.photos = qs('#cl-s-photo').checked; qs('#cl-s-pre').textContent = offerText(); };
      qsa('input[name=cl-what],#cl-s-hide,#cl-s-photo').forEach((el) => (el.onchange = upd));
      qs('#cl-s-copy').onclick = async () => { upd(); try { await navigator.clipboard.writeText(offerText()); toast('Скопировано — можно отправить в мессенджер'); } catch { toast('Не удалось скопировать'); } };
    } });
  }

  function bind() {
    if (!qs('[data-testid=ceiling-calc]')) return;
    const r = () => ui.rooms[ui.cur] || ui.rooms[0];
    const again = () => { const y = window.scrollY; setTimeout(() => { renderApp(); window.scrollTo(0, y); }, 0); };
    const on = (sel, fn) => { const el = qs(sel); if (el) el.onclick = fn; };
    const setNum = (attr, store) => qsa(`[${attr}]`).forEach((el) => (el.onchange = () => { store[el.getAttribute(attr)] = Math.max(0, +el.value || 0); again(); }));
    qsa('[data-cl]').forEach((el) => (el.onchange = () => { const k = el.dataset.cl; r()[k] = ['name', 'shape'].includes(k) ? el.value : (el.value === '' ? '' : Math.max(0, +el.value)); again(); }));
    qsa('[data-cl-seg]').forEach((el) => (el.onchange = () => { r().segs[+el.dataset.clSeg].len = Math.max(0, +el.value || 0); again(); }));
    qsa('[data-cl-turn]').forEach((b) => (b.onclick = () => { const s = r().segs[+b.dataset.clTurn]; s.turn = s.turn === 'L' ? 'R' : 'L'; again(); }));
    qsa('[data-cl-segdel]').forEach((b) => (b.onclick = () => { r().segs.splice(+b.dataset.clSegdel, 1); again(); }));
    on('#cl-seg-add', () => { r().segs.push({ len: 1, turn: 'R' }); again(); });
    qsa('[data-cl-g]').forEach((el) => (el.onchange = () => { ui[el.dataset.clG] = el.value; ['prices', 'costs'].forEach((s) => { ui[s] = Object.fromEntries(Object.entries(ui[s]).filter(([k]) => !['canvas', 'profile'].includes(k))); }); again(); }));
    qsa('[data-cl-room]').forEach((b) => (b.onclick = () => { ui.cur = +b.dataset.clRoom; again(); }));
    qsa('[data-cl-view]').forEach((b) => (b.onclick = () => { ui.view = b.dataset.clView; again(); }));
    qsa('[data-cl-cond]').forEach((el) => (el.onchange = () => { ui.cond[el.dataset.clCond] = el.checked; again(); }));
    setNum('data-cl-price', ui.prices); setNum('data-cl-cost', ui.costs); setNum('data-cl-wage', ui.wages);
    qsa('[data-cl-qty]').forEach((el) => (el.onchange = () => { const e = ui.extra.find((x) => x.id === el.dataset.clQty); if (e) e.qty = Math.max(0, +el.value || 0); again(); }));
    qsa('[data-cl-note]').forEach((el) => (el.onchange = () => { ui[el.dataset.clNote] = el.value; }));
    qsa('[data-cl-del]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); ui.extra = ui.extra.filter((x) => x.id !== a.dataset.clDel); again(); }));
    qsa('[data-cl-top]').forEach((el) => (el.onchange = () => { ui[el.dataset.clTop] = Math.max(0, +el.value || 0); again(); }));
    on('#cl-light', (e) => { e.preventDefault(); r().spots = +e.currentTarget.dataset.n; again(); });
    const w = qs('[data-cl-work]'); if (w) w.onchange = () => { ui.work = w.checked; again(); };
    qs('#cl-add-room').onclick = () => { ui.rooms.push(room(`Комната ${ui.rooms.length + 1}`)); ui.cur = ui.rooms.length - 1; again(); };
    on('#cl-copy-room', () => { const c = JSON.parse(JSON.stringify(r())); c.id = uid(); c.name = `${c.name} (копия)`; ui.rooms.splice(ui.cur + 1, 0, c); ui.cur += 1; again(); });
    on('#cl-del-room', () => { ui.rooms.splice(ui.cur, 1); ui.cur = 0; again(); });
    on('#cl-add', () => addModal('cat'));
    on('#cl-cart', () => {
      if (!window.RCCat || !window.RCCat.ensureCartWritable()) return;
      const res = compute(); let n = 0;
      res.lines.forEach((l) => { const pid = l.prod || (l.extra && l.extra.prod); if (pid && window.RCCat.addLinesFromMatcalc(pid, Math.max(1, Math.round(l.qty)), null, false)) n++; });
      toast(n ? `В списке покупок: ${n} поз. из каталога поставщиков` : 'В смете нет позиций из каталога'); renderApp();
    });
    on('#cl-budget', () => {
      const res = compute(); const p = window.RC.activeProject();
      if (!p) { toast('Сначала создайте маршрут в навигаторе'); go('#/navigator'); return; }
      const day = new Date().toISOString().slice(0, 10);
      p.expenses.push({ id: uid(), stageL1Id: 'L1-9', category: 'materials', amount: Math.round(res.mat), comment: 'Натяжные потолки: материалы по калькулятору', date: day });
      if (ui.work) p.expenses.push({ id: uid(), stageL1Id: 'L1-9', category: 'work', amount: Math.round(res.work), comment: 'Натяжные потолки: монтаж', date: day });
      toast(`${rub(res.total)} добавлено в бюджет этапа «Чистовая отделка»`);
    });
    on('#cl-share', async () => {
      const res = compute(), head = `Натяжные потолки — расчёт RemCard, ${f1(res.tot.area)} м²`, rooms = ui.rooms.map((x) => `${x.name}: ${sizeText(x) || `${f1(dims(x).area)} м², периметр ${f1(dims(x).perim)} м`}`);
      const txt = (ui.view === 'buy' ? [head, 'Закупка материалов', '', ...res.lines.map((l) => `${l.n}: ${f1(l.qty)} ${l.unit} × ${f1(Math.round(l.cost))} ₽ = ${rub(l.costSum)}`), `Итого закупка: ${rub(res.buy)}`]
        : ui.view === 'crew' ? [head, 'Задание монтажникам', ...rooms, '', ...res.works.map((x) => `${x.n}: ${f1(x.qty)} ${x.unit} × ${f1(Math.round(x.cost))} ₽ = ${rub(x.costSum)}`), `Итого оплата: ${rub(res.crew)}`, ui.noteCrew.trim()]
        : [head, ...rooms, '', ...res.lines.map((l) => `${l.n}: ${f1(l.qty)} ${l.unit} × ${f1(Math.round(l.price))} ₽ = ${rub(l.sum)}`), ui.work ? `Работы: ${rub(res.work)}` : '', `Итого: ${rub(res.total)}`]).filter((x, i) => x !== '' || i === 2 || i === 3).join('\n');
      try { await navigator.clipboard.writeText(txt); toast(ui.view === 'buy' ? 'Список закупки скопирован' : ui.view === 'crew' ? 'Задание монтажникам скопировано' : 'Расчёт скопирован — можно отправить заказчику'); } catch { toast('Не удалось скопировать'); }
    });
  }

  route('/calc/materials/ceiling', page);
  document.addEventListener('rc:rendered', (e) => { if (e.detail.path === '/calc/materials/ceiling') bind(); });
  window.RCCeilingCalc = {
    /* Режим мастера: состояние и итог расчёта для кабинета партнёра. Закупку и оплату бригаде кабинет считает сам по этим строкам. */
    hub: {
      get: () => JSON.parse(JSON.stringify(ui)),
      set: (st) => { Object.assign(ui, JSON.parse(JSON.stringify(st))); if (!ui.rooms || !ui.rooms.length) ui.rooms = [room('Гостиная')]; ui.cur = Math.min(ui.cur || 0, ui.rooms.length - 1); },
      summary: () => {
        const res = compute(), n = ui.rooms.length, ln = (l) => ({ k: l.k, n: l.n, qty: l.qty, unit: l.unit, price: l.price * res.k, sum: l.sum * res.k, cost: l.cost });
        return { calcId: 'ceiling', title: 'Натяжные потолки', meta: `${f1(res.tot.area)} м² · ${n} ${n === 1 ? 'комната' : n < 5 ? 'комнаты' : 'комнат'}`, total: res.total, mat: res.mat * res.k, work: ui.work ? res.work * res.k : 0,
          lines: res.lines.map(ln), works: ui.work ? res.works.map(ln) : [], drawings: ui.rooms.map((x) => { const d = dims(x); return `${x.name}: ${[shapeName(x), sizeText(x), `${f1(d.area)} м²`, `периметр ${f1(d.perim)} м`].filter(Boolean).join(', ')}`; }), noteClient: ui.noteClient, noteCrew: ui.noteCrew, minUp: res.minUp };
      },
    },
    entry: { id: 'ceiling', title: 'Натяжные потолки', icon: 'layout-grid', group: 'finish', cat: 'ceilings', svc: 'ceiling', stage: 'L1-9', lead: 'Чертёж комнат, смета, свои цены и товары из каталога поставщиков', kw: 'потолок потолочник полотно багет теневой парящий профиль споты люстра',
      fields: [['area', 'Площадь потолка', 20, { unit: 'м²', min: 1 }]],
      compute: (v) => ({ lines: [{ k: 'main', n: 'Полотно ПВХ', qty: Math.round(v.area * 1.08 * 10) / 10, unit: 'м²', price: 420 }], work: { n: 'Монтаж потолка', qty: v.area, unit: 'м²', price: 450 } }) },
  };
})();
