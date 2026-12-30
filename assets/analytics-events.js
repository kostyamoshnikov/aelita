// JavaScript goals use exact identifiers in the site counter.
// Only track after consent. Test checkouts do not enter the sales funnel.
// ⚠️ pack-v101: расширено с 4 категорий кликов до полного покрытия
// кнопок сайта (карточки спектаклей, спикеров, партнёров; внешние
// ссылки на билеты и cuire-fest.ru; PWA-установка; Google Drive).
// Порядок проверок важен — от самого специфичного к самому общему,
// иначе более широкое правило (например, «любая ссылка на
// cuire-fest.ru») перехватит клик раньше специфичного
// («ссылка на билеты cuire-fest.ru»).
(function () {
  // === Собственная статистика (pack-v110) — дополняет Метрику, не ===
  // === заменяет её. См. Site/README.md, раздел «Аналитика».       ===
  // ⚠️ Адрес воркера (_tools/Analytics/worker.js) подставляется из
  // реестра `_tools/Endpoints/endpoints.json` — генератор
  // `build_endpoints.py`. Править здесь руками бессмысленно:
  // следующая генерация затрёт.
  // ПУСТО — рабочее состояние, а не забытый плейсхолдер: сбор просто
  // не отправляется никуда, ошибок нет. Выкладке сайта это не мешает.
  const OWN_ANALYTICS_URL = /* ENDPOINT:analytics_worker:BEGIN */''/* ENDPOINT:analytics_worker:END */;

  let ownBuffer = [];
  let ownFlushTimer = null;

  function ownConsent() {
    return !window.AELITA_checkoutExcluded && !!(window.AelitaCookies && window.AelitaCookies.canTrack());
  }

  function sessionId() {
    try {
      let id = sessionStorage.getItem('aelita_sid');
      if (!id) {
        id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem('aelita_sid', id);
      }
      return id;
    } catch (e) { return ''; }
  }

  function deviceType() {
    return window.matchMedia && window.matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop';
  }

  function pageLang() {
    return /^\/en\//.test(location.pathname) ? 'en' : 'ru';
  }

  function utmParam(name) {
    try { return cleanCampaign(new URLSearchParams(location.search))[name] || ''; } catch (e) { return ''; }
  }

  function ownFlush(useBeacon) {
    if (!ownConsent()) { ownBuffer = []; return; }
    if (!ownBuffer.length || !OWN_ANALYTICS_URL) { ownBuffer = []; return; }
    const payload = JSON.stringify({ events: ownBuffer });
    ownBuffer = [];
    if (useBeacon && navigator.sendBeacon) {
      try {
        navigator.sendBeacon(OWN_ANALYTICS_URL, new Blob([payload], { type: 'application/json' }));
        return;
      } catch (e) { /* падаем на fetch ниже */ }
    }
    try {
      fetch(OWN_ANALYTICS_URL, { method: 'POST', body: payload, keepalive: true }).catch(function () {});
    } catch (e) { /* тихо игнорируем — статистика никогда не должна ломать сайт */ }
  }

  function ownTrack(eventName, extra) {
    if (!ownConsent() || !OWN_ANALYTICS_URL) return;
    ownBuffer.push(Object.assign({
      event: eventName,
      page: location.pathname,
      ref: document.referrer ? new URL(document.referrer).origin : '',
      utm_source: utmParam('utm_source'),
      utm_medium: utmParam('utm_medium'),
      utm_campaign: utmParam('utm_campaign'),
      device: deviceType(),
      lang: pageLang(),
      session: sessionId(),
      ts: Date.now(),
    }, extra || {}));
    // Раз в ~8 секунд, если накопилось что отправить — не по одному
    // запросу на каждое событие. Финальная отправка при уходе со
    // страницы — через pagehide/visibilitychange ниже, sendBeacon'ом.
    if (!ownFlushTimer) {
      ownFlushTimer = setTimeout(function () { ownFlushTimer = null; ownFlush(false); }, 8000);
    }
  }

  // Вызывается из main.js в двух точках — как и loadMetrika(): если
  // согласие уже было дано раньше (при заходе на новую страницу) и
  // сразу в момент нажатия «Принять» на баннере. До согласия — не
  // фиксируем вообще ничего, ни один просмотр страницы.
  window.AELITA_initOwnStats = function () {
    if (!ownConsent()) return;
    ownTrack('pageview', {});
    trackEventView();
  };
  // Сама инициализация — не здесь, а из main.js (см. вызовы
  // window.AELITA_initOwnStats() рядом с loadMetrika()) — та же схема,
  // что и у Метрики: этот файл только определяет функцию, запускает
  // её main.js в двух точках (уже принято раньше / только что нажали
  // «Принять»), чтобы не запускать дважды.

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') ownFlush(true);
  });
  window.addEventListener('pagehide', function () { ownFlush(true); });

  var eventViewSent = false;
  function trackEventView() {
    // When consent is granted after DOMContentLoaded, main.js also calls
    // this function after queueing init. Never replay previous interactions.
    if (eventViewSent || !ownConsent() || typeof window.ym !== 'function') return;
    if (/^\/(?:en\/)?(?:tickets(?:-buy)?\/?)?$/.test(location.pathname)) return;
    var links = Array.from(document.querySelectorAll('[data-performance-id]'));
    if (!links.length || new Set(links.map(function (el) { return el.dataset.performanceId; })).size !== 1) return;
    var id = links[0].dataset.performanceId;
    if (!id || /^test(?:-|$)/i.test(id)) return;
    eventViewSent = true;
    track('ticket_event_view', { performance: id });
  }
  document.addEventListener('DOMContentLoaded', trackEventView);
  function track(goal, params) {
    if (!ownConsent()) return;
    params = Object.assign({}, params || {});
    // Keep the conversion category, never a contact address, query string or access fragment.
    for (const k of ['page','link_url','slug']) {
      if (typeof params[k] !== 'string') continue;
      const clean = params[k].split(/[?#]/)[0];
      if (/^(?:mailto|tel|sms):/i.test(clean)) params[k] = clean.split(':')[0];
      else if (/^https?:/i.test(clean)) {
        try { const u = new URL(clean); params[k] = u.origin + (u.origin===location.origin ? u.pathname : ''); }
        catch (_) { delete params[k]; }
      } else params[k] = clean;
    }
    var stages={ticket_event_view:'page',ticket_step_selection:'selection',ticket_step_contacts:'contacts',ticket_payment_click:'payment_click',ticket_code_sent:'code_sent',ticket_code_verified:'code_verified',ticket_payment_provider:'provider',ticket_payment_confirmed:'confirmed'};
    if(stages[goal]&&/^[a-z0-9-]{1,100}$/.test(String(params.performance||''))){try{var data={p:location.pathname,l:pageLang(),d:deviceType()==='mobile'?'m':'d',a:['online','offline'].includes(params.attendance)?params.attendance:undefined,f:params.performance,g:stages[goal]};navigator.sendBeacon('https://api.aelita-production.ru/tickets/availability?hit=1',new Blob([JSON.stringify(data)],{type:'text/plain'}));}catch(_){}}
    if (window.ym) {
      try { window.ym(104681911, 'reachGoal', goal, params); } catch (e) {}
    }
    // Пиксель VK Рекламы (window._tmr, см. loadVkPixel() в main.js) —
    // грузится только после cookie-согласия и только если VK_PIXEL_ID
    // заполнен, поэтому window._tmr сам по себе уже достаточная
    // проверка готовности, отдельно проверять согласие здесь не нужно.
    // Цель VK принимает только имя (латиница/цифры), без params — те
    // же goal, что уже используются для Метрики, этому требованию
    // удовлетворяют.
    if (window._tmr && window.VK_PIXEL_ID) {
      try { window._tmr.push({ id: window.VK_PIXEL_ID, type: 'reachGoal', goal: goal }); } catch (e) {}
    }
    ownTrack(goal, params);
  }

  // pack-v515: наружу — для целей, которые наступают не по клику, а по
  // результату (оплата билета подтверждена, см. /tickets-buy/).
  window.AELITA_track = track;

  // Latest tagged entry in this tab, for at most 30 min. Never merge campaigns.
  const sourceKey = 'aelita_ticket_source_v1';
  const fields = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
  function cleanCampaign(input) {
    const out = {};
    for (const k of fields) {
      const v = input instanceof URLSearchParams ? input.get(k) : input?.[k];
      if (typeof v !== 'string' || !/^[\p{L}\p{N}_. -]{1,100}$/u.test(v)) continue;
      if (!v.trim() || /^(?:[78][ .-]?)?(?:\d[ .-]?){10}$/.test(v.trim())) continue;
      out[k] = v.trim();
    }
    return out;
  }
  function ticketSource() {
    try {
      if (!window.AelitaCookies?.hasConsent()) {
        sessionStorage.removeItem(sourceKey);
        return;
      }
      if (!ownConsent()) return;
      const query = new URLSearchParams(location.search);
      if (query.get('aelita_paid')==='1' || /^test(?:-|$)/i.test(query.get('performance')||'')) return;
      if (fields.some(k=>query.has(k))) {
        const campaign = cleanCampaign(query);
        try { sessionStorage.setItem(sourceKey, JSON.stringify({at:Date.now(), campaign})); } catch (_) {}
        return {consent:true,campaign};
      }
      const saved = JSON.parse(sessionStorage.getItem(sourceKey)||'null');
      const age = Date.now()-saved?.at;
      if (age>=0 && age<1800000) return {consent:true,campaign:cleanCampaign(saved.campaign)};
      sessionStorage.removeItem(sourceKey);
    } catch (_) {}
    if (ownConsent()) return {consent:true,campaign:{}};
  }
  window.AELITA_ticketSource = ticketSource;
  window.addEventListener('aelita:cookie-choice', ticketSource);
  if (window.AelitaCookies) ticketSource();

  // Session storage is just an optimization. Cross-tab authorization comes from my-orders.
  const sentPurchases = new Set(), pending = new Map();
  function seen(key) {
    if (sentPurchases.has(key)) return true;
    try { return !!sessionStorage.getItem(key); } catch (_) { return false; }
  }
  function remember(key) {
    sentPurchases.add(key);
    try { sessionStorage.setItem(key,'1'); } catch (_) {}
  }
  function lines(performance,title,qty,cents) {
    const each = Math.floor(cents/qty), extra = cents%qty;
    return [[each,qty-extra],[each+1,extra]].filter(([,n])=>n>0).map(([price,quantity])=>({
      id:performance, name:title||performance, category:'tickets', price:price/100, quantity
    }));
  }
  async function sendTicket(o,key) {
    const active = () => ownConsent() && o.active() && typeof window.ym==='function';
    if (!active() || seen(key) || !window.__ticketTagReady ||
        (o.kind==='paid' && !Array.isArray(window.dataLayer))) return;
    let timer;
    try {
      const loaded = await Promise.race([window.__ticketTagReady,new Promise(resolve=>{
        timer=setTimeout(()=>resolve(false),5000);
      })]);
      if (!loaded || !active() || seen(key)) return;
    } finally { clearTimeout(timer); }

    // One nonce per document attempt, never shared through sessionStorage.
    const body = JSON.stringify({action:'ticket_analytics_claim',order_id:o.id,
      performance_id:o.performance,payment_id:o.paymentId,kind:o.kind,consent:true,nonce:crypto.randomUUID()});
    let data;
    for (let i=0;i<2;i++) {
      if (!active() || seen(key)) return;
      const abort = new AbortController();
      const timeout = setTimeout(()=>abort.abort(),4000);
      try {
        const r = await fetch('https://api.aelita-production.ru/tickets/my-orders',{
          method:'POST',cache:'no-store',referrerPolicy:'no-referrer',signal:abort.signal,
          headers:{'Authorization':'Bearer '+o.token,'Content-Type':'application/json'},body
        });
        if (r.ok) { data=await r.json(); break; }
        if (r.status<500) return;
      } catch (_) { /* retry the SAME nonce after an ambiguous response */ }
      finally { clearTimeout(timeout); }
      if (!i) await new Promise(resolve=>setTimeout(resolve,200));
    }
    if (!active() || seen(key) || data?.send!==true || data.id!==o.id ||
        data.kind!==o.kind || data.performance!==o.performance) return;
    const params = {performance:o.performance,...cleanCampaign(data.campaign)};
    if (data.seatConflict) params.seat_conflict=1;
    if (o.kind==='zero') {
      if (data.moneyKop!==0) return;
      remember(key);
      track('ticket_zero_amount',params);
      return;
    }
    const {moneyKop,qty}=data;
    if (!Number.isSafeInteger(moneyKop) || moneyKop<=0 || !Number.isSafeInteger(qty) ||
        qty<1 || qty>100 || !Array.isArray(window.dataLayer)) return;
    // The marker grants a single submission, not proof of receipt by Yandex.
    remember(key);
    window.dataLayer.push({ecommerce:{currencyCode:'RUB',purchase:{
      actionField:{id:o.id,revenue:moneyKop/100},products:lines(o.performance,data.title,qty,moneyKop)
    }}});
    if (active()) track('ticket_payment_confirmed',{performance:o.performance,attendance:data.attendance});
    if (active()) track('ticket_purchase',params);
  }
  window.AELITA_ticketConversion = function(o) {
    if (!o?.id || !o.token || o.consent!==true || !ownConsent()) return;
    const key = 'aelita_ecom_'+o.id;
    if (!pending.has(key)) {
      const work = sendTicket(o,key).catch(()=>{}).finally(()=>pending.delete(key));
      pending.set(key,work);
    }
    return pending.get(key);
  };

  // The checkout goals and the purchase must share a single decision.
  // Remember successful pushes in this document even if storage is unavailable.
  window.AELITA_ecomPurchase = function (order) {
    if (!ownConsent() || !order || !order.id) return false;
    var key = 'aelita_ecom_' + order.id;
    if (sentPurchases.has(key)) return false;
    try { if (sessionStorage.getItem(key)) return false; } catch (_) {}
    sentPurchases.add(key);
    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        ecommerce: {
          currencyCode: 'RUB',
          purchase: {
            actionField: { id: String(order.id), revenue: Number(order.revenue) || 0 },
            products: order.products || [],
          },
        },
      });
    } catch (error) {
      sentPurchases.delete(key);
      throw error;
    }
    try { sessionStorage.setItem(key, '1'); } catch (_) {}
    return true;
  };

  // pack-v540: «начал заполнять форму» — первый ввод в любую форму на
  // странице (одна цель на форму за визит страницы). Раньше воронка
  // форм состояла из одной точки «нажал отправить», и нельзя было
  // отличить «не доходят до формы» от «бросают на середине» (идея из
  // пака Культурности, их цель brief_start). Только тип поля и имя
  // формы — содержимое не передаётся никогда.
  var startedForms = {};
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || !el.matches || !el.matches('input, textarea, select')) return;
    if (el.type === 'checkbox' || el.type === 'radio' || el.type === 'hidden') return;
    var box = el.closest('form, [id$="Form"], [id$="-form"], [class*="form"]');
    var name = box ? (box.id || (box.className && String(box.className).split(' ')[0]) || 'form') : 'page';
    if (startedForms[name]) return;
    startedForms[name] = true;
    track('form_start', { form: name, page: location.pathname });
  }, true);


  // Достаёт слаг страницы из внутренней ссылки вида /slug/ или /en/slug/.
  // Для внешних ссылок возвращает href как есть — тоже годится как
  // идентификатор, просто менее компактный.
  function slugFromHref(href) {
    var m = href.match(/^\/(?:en\/)?([a-z0-9-]+)\/?(?:[?#].*)?$/);
    return m ? m[1] : href;
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (a) {
      var href = a.getAttribute('href') || '';
      var cls = ' ' + (a.className || '') + ' ';

      // --- способы связи ---
      if (href.indexOf('tel:') === 0) {
        track('phone_click', { link_url: href });
        return;
      }
      if (href.indexOf('mailto:') === 0) {
        track('email_click', { link_url: href });
        return;
      }
      if (href.indexOf('t.me/') !== -1) {
        track(href.indexOf('_bot') !== -1 ? 'telegram_bot_click' : 'telegram_channel_click', { link_url: href });
        return;
      }

      // --- билеты: сначала более специфичный случай (внешняя продажа
      //     на cuire-fest.ru), потом внутренняя страница /tickets ---
      if (href.indexOf('cuire-fest.ru/tickets') !== -1) {
        track('festival_tickets_click', { link_url: href, page: location.pathname });
        return;
      }
      // pack-v515: своя продажа билетов (/tickets-buy/?performance=…,
      //     например «Бред» 10.10 в Калуге) — до этой правки клик по
      //     «Купить билет» туда не считался вообще: правило ниже ловит
      //     только /tickets, а не /tickets-buy.
      if (href.indexOf('/tickets-buy') !== -1) {
        var perf = (href.match(/performance=([^&#]+)/) || [])[1] || '';
        if (/^test(?:-|$)/i.test(perf)) return;
        track('own_tickets_click', { link_url: href, performance: perf, page: location.pathname });
        return;
      }
      // pack-v515: регистрация на Timepad (лекции, арт-квест) — прямая
      //     ссылка на событие; кнопка-виджет ловится ниже, вне <a>.
      if (href.indexOf('timepad.ru') !== -1) {
        track('timepad_register_click', { link_url: href, page: location.pathname });
        return;
      }
      if (/\/tickets\/?($|[?#])/.test(href)) {
        track('tickets_page_click', { link_url: href });
        return;
      }

      // --- PDF: юридические документы + CV отдельным событием поверх ---
      if (/\/documents-pdf\/.+\.pdf$/.test(href)) {
        track('legal_pdf_download', { link_url: href });
        // Регэксп на имя файла, не жёсткий список имён — новый CV
        // (любое имя-cv.pdf в этой папке) подхватится сам, без правки
        // сюда каждый раз при появлении нового человека.
        var cvMatch = href.match(/\/documents-pdf\/([a-z-]+)-cv\.pdf$/);
        if (cvMatch) {
          track('cv_download', { link_url: href, person: cvMatch[1] });
        }
        return;
      }

      // --- карточки спектаклей/проектов, ведущие на детальную страницу
      //     (work-card — страницы спектаклей, show-card — «Человеческое»/
      //     «Послушайте», proj-card — карточки ИОВ и др. на /projects,
      //     prog-item — карточки программы фестиваля на /tochkacuire) ---
      //     ⚠️ pack-v540: + `card` — карточки спектаклей на главной и на
      //     /projects давно размечены классом `card`, и клик по ним не был
      //     целью вообще: нашёл браузерный тест metrika-coverage.test.py
      //     (класс сменили, правило здесь осталось старым — ровно случай
      //     пака «Короче», их v41).
      if (/ (work-card|show-card|proj-card|prog-item|card) /.test(cls)) {
        var cardType = cls.match(/ (work-card|show-card|proj-card|prog-item|card) /)[1];
        track('show_card_click', { link_url: href, slug: slugFromHref(href), card_type: cardType, page: location.pathname });
        return;
      }

      // --- карточки людей: спикеры деловой/кино-программы, партнёры ---
      if (/ (speaker-card|partner-card) /.test(cls)) {
        var personCardType = cls.match(/ (speaker-card|partner-card) /)[1];
        track('person_card_click', { link_url: href, slug: slugFromHref(href), card_type: personCardType, page: location.pathname });
        return;
      }

      // --- документы на Google Drive (например, партнёрская колода) ---
      if (href.indexOf('drive.google.com') !== -1) {
        track('drive_doc_click', { link_url: href, page: location.pathname });
        return;
      }

      // --- любая другая ссылка на сайт фестиваля «Точка Кюри», не
      //     попавшая в правила выше (оферта, open call, сама
      //     cuire-fest.ru как площадка и т.п.) — общий улов, чтобы
      //     новый тип ссылки на cuire-fest.ru не остался незамеченным,
      //     если появится раньше, чем сюда допишут отдельное правило ---
      if (href.indexOf('cuire-fest.ru') !== -1) {
        track('cuire_fest_outbound_click', { link_url: href, page: location.pathname });
        return;
      }

      return;
    }

    // --- pack-v515: кнопка-виджет Timepad (<button id="timepad_twf_register_<id>">)
    //     — главная конверсия лекций и арт-квеста; факт регистрации
    //     видит только Timepad, отсюда виден клик «Записаться» ---
    var tpBtn = e.target.closest('[id^="timepad_twf_register_"]');
    if (tpBtn) {
      track('timepad_register_click', { event_id: tpBtn.id.replace('timepad_twf_register_', ''), page: location.pathname });
      return;
    }

    // --- pack-v540: «Оплатить» у подписок, консьержа, сертификата и
    //     программок (Payments). Раньше клик не был целью: видно было
    //     только серверную конверсию — нельзя понять, сколько людей нажали
    //     и не дошли до оплаты. ---
    var payBtn = e.target.closest('[onclick^="AELITA_pay("]');
    if (payBtn) {
      var pm = (payBtn.getAttribute('onclick') || '').match(/^AELITA_pay\('([a-z_]+)'/);
      track('product_pay_click', { product: pm ? pm[1] : '', page: location.pathname });
      return;
    }

    // --- pack-v515: «Оплатить» на странице своей продажи билетов ---
    if (e.target.closest('#buy-btn')) {
      track('ticket_checkout_click', { page: location.pathname });
      return;
    }

    // --- кнопка установки PWA — не <a>, обычная <button> ---
    var installBtn = e.target.closest('.install-btn');
    if (installBtn) {
      track('pwa_install_click', { page: location.pathname });
      return;
    }
  }, true);

  // Клик по кнопке отправки форм (handleForm/subscribe/joinClub/handleSubmit и т.п.)
  // Отмечает попытку отправки; доставка — AELITA_sendLead (main.js) на наш сервер /leads (pack-v601).
  var FORM_TRIGGERS = ['handleForm', 'subscribe', 'joinClub', 'handleSubmit'];
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[onclick]');
    if (!el) return;
    const onclick = (el.getAttribute('onclick') || '').trim();
    const matched = FORM_TRIGGERS.filter(function (fn) { return onclick.indexOf(fn + '(') === 0; })[0];
    if (matched) {
      track('form_submit_click', { form_handler: matched, page: location.pathname });
    }
  }, true);

  // Включение звука на hero-видео (страницы спектаклей) — сигнал вовлечённости
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('#teaser-sound-btn, .teaser-sound-btn');
    if (!btn) return;
    setTimeout(function () {
      if (btn.classList.contains('on')) {
        track('video_sound_on', { page: location.pathname });
      }
    }, 0);
  }, true);
})();
