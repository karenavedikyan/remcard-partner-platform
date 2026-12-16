/* Прототип: калькулятор открыт внутри раздела «Калькулятор» кабинета партнёра (режим мастера).
   Тот же калькулятор, что на сайте: без шапки сайта и клиентских кнопок; итог передаётся в кабинет. Хранилище браузера не используется. */
(function () {
  /* Кабинет встраивает калькулятор готовым документом (srcdoc) и передаёт параметры в window.__RC_HUB_BOOT__:
     у такого документа нет адреса с параметрами. При открытии по адресу параметры приходят в адресе. */
  var boot = window.__RC_HUB_BOOT__ && typeof window.__RC_HUB_BOOT__ === 'object' ? window.__RC_HUB_BOOT__ : null;
  var q; try { q = new URLSearchParams(boot ? String(boot.search || '') : location.search); } catch (e) { return; }
  if (q.get('calc_hub') !== '1') return;
  window.RC_HUB = { on: true };
  if (boot && q.get('rc_demo_release') === '2') { try { rcDemoMemory.setItem('rc_release', '2'); } catch (e) {} }
  document.documentElement.setAttribute('data-calc-hub', '1');
  var t = q.get('hub_theme');
  if (t === 'dark' || t === 'light') { try { rcDemoMemory.setItem('rc_theme', t); } catch (e) {} }
})();
