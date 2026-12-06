/*
 * AELITA PRODUCTION · Баннер «сбой серверной части» (pack-v650).
 *
 * Заказчик 11.10: «везде на сайте (где нужно) напишем, что сейчас проблемы
 * с заходом в кабинет, покупкой билетов и т.д., где у нас используется
 * инфраструктура Яндекса». Сами страницы лежат на GitHub Pages и работают;
 * не работает всё, что ходит на api.aelita-production.ru: покупка билетов
 * и программок, кабинет, регистрация на события, подарочные карты, отзывы,
 * заявки с сайта.
 *
 * Баннер сообщает, что браузер не получил успешного ответа, и даёт
 * ссылки для проверки билета и связи с командой.
 *
 * MODE:
 *   'auto' — сайт спрашивает сервер; не ответил за 6 с или вернул отказ —
 *            баннер. Сервер ожил (Яндекс восстановился или переехали на
 *            свой сервер) — баннер пропадает сам, выкладка не нужна.
 *   'on'   — баннер всегда; 'off' — никогда.
 * Ответ сервера помнится 3 минуты на вкладку (sessionStorage), закрытый
 * крестиком баннер не показывается до конца визита.
 * Подключается из main.js (почти все страницы) и прямо на страницах без
 * него (покупка билета, страница билета, отмена регистрации).
 */
(function () {
  'use strict';
  var MODE = 'auto';
  if (MODE === 'off' || window.__aelitaOutage) return;
  // Автотесты сайта (Playwright, сеть закрыта) — без баннера, иначе он сдвигал
  // бы проверяемый первый экран; свой тест баннера — с ?outage_test=1.
  if (navigator.webdriver && !/[?&]outage_test=1/.test(location.search)) return;
  window.__aelitaOutage = true;
  var path = location.pathname.replace(/^\/en(?=\/|$)/, '');
  // Служебные страницы команды — там свои сообщения о связи.
  if (/^\/(admin|tickets-scan|events-scan)(\/|$)/.test(path)) return;

  var PROBE = 'https://api.aelita-production.ru/tickets/performances-list?notice=1';
  var KEY = 'aelita_outage_v1';
  var HIDE = 'aelita_outage_hidden';
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var prefix = en ? '/en' : '';
  var removeBanner = null;

  function store(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* приватный режим */ } }
  function load(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

  function show() {
    if (document.getElementById('aelitaOutage') || load(HIDE)) return;
    var el = document.createElement('div');
    el.id = 'aelitaOutage';
    el.setAttribute('role', 'alert');
    el.style.cssText = 'position:relative;z-index:60;background:#3a2410;color:#f1e6d4;border-bottom:1px solid rgba(214,181,122,.55);'
      + 'padding:12px 44px 12px 16px;font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;text-align:center';
    var a = 'color:#D6B57A;text-decoration:underline';
    var help = '<a style="' + a + '" href="' + prefix + '/faq/#ticket-help">' + (en ? 'Find my ticket' : 'Как найти билет') + '</a>';
    var support = '<a style="' + a + '" href="' + prefix + '/contacts/">' + (en ? 'Contact support' : 'Связаться с нами') + '</a>';
    el.innerHTML = en
      ? '<strong>We couldn’t connect to the ticket service.</strong> If you’ve already tried to pay, check your order before paying again. ' + help + ' · ' + support
      : '<strong>Не удалось связаться с билетным сервисом.</strong> Если вы уже переходили к оплате, сначала проверьте заказ. ' + help + ' · ' + support;
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', en ? 'Hide' : 'Скрыть');
    x.textContent = '×';
    x.style.cssText = 'position:absolute;top:6px;right:8px;background:none;border:0;color:#f1e6d4;font-size:22px;line-height:1;padding:6px 10px;cursor:pointer';
    el.appendChild(x);
    document.body.insertBefore(el, document.body.firstChild);
    // Шапка сайта (nav) закреплена сверху и накрыла бы баннер: пока баннер
    // виден, шапка стоит под ним и уезжает вверх вместе с прокруткой.
    var fixed = [].filter.call(document.querySelectorAll('body > nav, body > header, nav'), function (n) {
      var cs = getComputedStyle(n);
      return cs.position === 'fixed' && parseFloat(cs.top) === 0;
    });
    var previousTop = fixed.map(function (n) { return n.style.top; });
    function place() {
      var h = el.parentNode ? el.offsetHeight : 0;
      var top = Math.max(0, h - (window.scrollY || window.pageYOffset || 0));
      fixed.forEach(function (n) { n.style.top = top ? top + 'px' : ''; });
    }
    removeBanner = function () {
      el.remove();
      fixed.forEach(function (n, index) { n.style.top = previousTop[index]; });
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
      removeBanner = null;
    };
    x.onclick = function () { store(HIDE, '1'); removeBanner(); };
    if (fixed.length) {
      place();
      window.addEventListener('scroll', place, { passive: true });
      window.addEventListener('resize', place);
    }
  }

  function showAfterLoad() {
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, {once:true});
  }

  function decide(down) {
    store(KEY, JSON.stringify({ down: down, at: Date.now() }));
    if (down) showAfterLoad();
    else {
      document.removeEventListener('DOMContentLoaded', show);
      if (removeBanner) removeBanner();
    }
  }

  if (MODE === 'on') { decide(true); return; }
  var cached = null;
  try { cached = JSON.parse(load(KEY) || 'null'); } catch (e) { cached = null; }
  if (cached && Date.now() - cached.at < 3 * 60 * 1000) {
    if (cached.down) showAfterLoad();
    return;
  }
  if (!window.fetch) return;
  var done = false;
  var timer = setTimeout(function () { if (!done) { done = true; decide(true); } }, 6000);
  fetch(PROBE, { cache: 'no-store', credentials: 'omit' }).then(function (r) {
    if (done) { if (r.ok) decide(false); return; }
    done = true; clearTimeout(timer);
    decide(!r.ok);
  }, function () {
    if (done) return;
    done = true; clearTimeout(timer);
    decide(true);
  });
})();
