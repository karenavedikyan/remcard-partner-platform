/* RemCard — предпросмотр каталога продавца (прототип).
   Кабинет партнёра открывает сайт с параметрами ?rc_preview=<id продавца>&rc_hidden=<id моделей через точку>
   (или передаёт их объектом window.__RC_PREVIEW__, когда встраивает сайт в свою страницу),
   чтобы показать каталог так, как его видит клиент: без моделей, которые партнёр скрыл.
   Товары поставщика (признак supplierOnly) клиенту видны, только если партнёр добавил их в свой каталог:
   кабинет передаёт их в ?rc_added=<id или id-цена через точку> либо в window.__RC_PREVIEW__.added.
   Скрипт подключается после catalog-data.js и catalog-facets.js (когда список товаров собран) и ничего не хранит. */
(function () {
  /* Кабинет встраивает сайт готовым документом (srcdoc) и передаёт параметры в window.__RC_PREVIEW__:
     у такого документа нет адреса с параметрами. При открытии в новой вкладке параметры приходят в адресе. */
  const boot = window.__RC_PREVIEW__ && typeof window.__RC_PREVIEW__ === 'object' ? window.__RC_PREVIEW__ : null;
  let params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { params = new URLSearchParams(''); }
  const clean = (x) => String(x == null ? '' : x).slice(0, 16);
  const ok = (x) => /^[a-z0-9]+$/i.test(x);
  if (!window.RCCatalogData) return;
  /* Модели поставщика: остаются только добавленные партнёром; цена — та, что партнёр назначил клиентам. */
  const addedRaw = boot ? (Array.isArray(boot.added) ? boot.added : []) : (params.get('rc_added') || '').split('.');
  const added = new Map();
  addedRaw.slice(0, 200).forEach((x) => {
    const m = /^([a-z0-9]{1,16})(?:-(\d{1,7}))?$/i.exec(String(x == null ? '' : x));
    if (m) added.set(m[1], m[2] ? Number(m[2]) : null);
  });
  const all = window.RCCatalogData.products;
  for (let i = all.length - 1; i >= 0; i -= 1) {
    if (!all[i].supplierOnly) continue;
    if (!added.has(all[i].id)) all.splice(i, 1);
    else if (added.get(all[i].id) > 0) { all[i].rrc = all[i].price; all[i].price = added.get(all[i].id); }
  }
  window.RCSupplierAdded = [...added.keys()];
  /* Модели без фото, которые партнёр решил показать клиентам: в списке сайта их нет (в 1С нет фото),
     поэтому кабинет передаёт их данные (boot.nophoto или ?rc_nophoto=<base64 JSON>); карточка получает серую заглушку. */
  const PH = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#eceff1"/><path d="M200 92l-52 44v56h36v-34h32v34h36v-56z" fill="none" stroke="#9aa5ad" stroke-width="7" stroke-linejoin="round"/><text x="200" y="252" text-anchor="middle" font-family="Arial,sans-serif" font-size="30" fill="#6b7780">Фото скоро появится</text></svg>');
  let phRaw = [];
  try {
    if (boot) phRaw = Array.isArray(boot.nophoto) ? boot.nophoto : [];
    else if (params.get('rc_nophoto')) phRaw = JSON.parse(decodeURIComponent(escape(atob(params.get('rc_nophoto')))));
  } catch (e) { phRaw = []; }
  const phSeller = clean(boot ? boot.seller : params.get('rc_preview')) || 's6';
  const txt = (x, n) => String(x == null ? '' : x).slice(0, n);
  (Array.isArray(phRaw) ? phRaw : []).slice(0, 40).forEach((x) => {
    if (!x || !ok(clean(x.id)) || all.some((p) => p.id === clean(x.id))) return;
    const specs = {};
    if (x.specs && typeof x.specs === 'object') Object.keys(x.specs).slice(0, 12).forEach((k) => { specs[txt(k, 40)] = txt(x.specs[k], 80); });
    const price = Number(x.price);
    if (!(price > 0)) return;
    all.push({ id: clean(x.id), cat: txt(x.cat, 20), name: txt(x.name, 120), variant: txt(x.variant, 120), price, unit: txt(x.unit, 12) || 'шт', imgs: [PH], noPhoto: true, seller: phSeller, colors: [], sizes: [], sub: '', brand: '', gamma: 'grey', rooms: [], styles: [], attrs: {}, specs, avail: 'in', tags: [], desc: '' });
  });
  const seller = clean(boot ? boot.seller : params.get('rc_preview'));
  if (!ok(seller)) return;
  const list = boot ? (Array.isArray(boot.hidden) ? boot.hidden : []) : (params.get('rc_hidden') || '').split('.');
  const hidden = new Set(list.map(clean).filter(ok).slice(0, 500));
  const products = window.RCCatalogData.products;
  for (let i = products.length - 1; i >= 0; i -= 1) {
    if (products[i].seller === seller && hidden.has(products[i].id)) products.splice(i, 1);
  }
  window.RCSellerPreview = { seller, hidden: hidden.size, embedded: !!boot };
  document.documentElement.classList.add('rc-seller-preview');
  /* Сообщаем кабинету, что сайт отрисован: без этого сигнала он покажет подсказку вместо пустой рамки. */
  if (window.parent && window.parent !== window) {
    let told = false;
    document.addEventListener('rc:rendered', () => {
      if (told) return; told = true;
      try { window.parent.postMessage({ source: 'rc-seller-preview', type: 'ready' }, '*'); } catch (e) { /* кабинет недоступен */ }
    });
  }
})();
