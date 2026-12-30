// AELITA PRODUCTION — отзывы зрителей.
// Один модуль на все страницы спектаклей: рендерит уже опубликованные
// отзывы и отправляет новые через форму. Каждая страница спектакля
// просто вызывает AelitaReviews.init('slug-спектакля') один раз.
//
// pack-v600: бэкенд — функция aelita-inbox-reviews (_tools/Inbox/
// reviews.js) в Яндекс Облаке, данные — в России (раньше — Apps Script
// и Google Таблица, _tools/Reviews/Code.gs, больше не используются).
// Чистый по спам-фильтру отзыв публикуется сразу, подозрительный — ждёт
// модерации в админке («Отзывы»). Ответ теперь читается: «опубликован»
// или «появится после проверки» — по-честному.

(function () {
  'use strict';

  // Адрес функции отзывов (pack-v600: _tools/Inbox/reviews.js за шлюзом) подставляется из
  // реестра `_tools/Endpoints/endpoints.json` — генератор
  // `build_endpoints.py`. Править здесь руками бессмысленно:
  // следующая генерация затрёт. Вписать адрес после публикации:
  //   python3 _tools/Endpoints/build_endpoints.py --set reviews_webapp=https://.../exec
  var REVIEWS_API_URL = /* ENDPOINT:reviews_webapp:BEGIN */'https://api.aelita-production.ru/reviews'/* ENDPOINT:reviews_webapp:END */;

  // ── Подстраховка на случай недоступности сервера (pack-v111; с pack-v600
  //    сервер — наша функция, ответ читается, очередь — только для полного
  //    сетевого отказа и ответа 5xx; текст ниже — про прежний Apps Script) ──
  // Ответ Apps Script Web App непрозрачен для fetch() без preflight
  // (см. комментарий у самой отправки ниже) — отличить «дошло, но
  // Apps Script упал внутри» от «дошло и всё нормально» с клиента
  // нельзя. НО полный сетевой отказ (adres недоступен, DNS, оффлайн)
  // — отличим: fetch() в этом случае РЕЖЕКТИТСЯ, не просто даёт
  // непрозрачный ответ. Именно эту, самую частую причину «таблица не
  // подключена» (опечатка в URL, деплой ещё не сделан, временно
  // недоступен) и подстраховываем: при сетевом отказе — сохраняем
  // отзыв в localStorage вместо того, чтобы потерять его молча;
  // при следующем заходе на любую страницу спектакля с отзывами —
  // пробуем дослать то, что скопилось (до 10 последних).
  var REVIEWS_BACKLOG_KEY = 'aelita_reviews_backlog';
  var REVIEWS_BACKLOG_MAX = 10;

  function reviewsBacklogGet() {
    try { return JSON.parse(localStorage.getItem(REVIEWS_BACKLOG_KEY) || '[]'); }
    catch (e) { return []; }
  }
  function reviewsBacklogSet(list) {
    try { localStorage.setItem(REVIEWS_BACKLOG_KEY, JSON.stringify(list)); }
    catch (e) { /* localStorage может быть недоступен (приватный режим и т.п.) — тихо игнорируем */ }
  }
  function reviewsBacklogPush(payload) {
    var list = reviewsBacklogGet();
    list.push({ payload: payload, ts: Date.now() });
    while (list.length > REVIEWS_BACKLOG_MAX) list.shift();
    reviewsBacklogSet(list);
  }
  // Пробует дослать всё, что скопилось, старое → новое, останавливаясь
  // на первом же сетевом отказе (значит по-прежнему недоступно — нет
  // смысла долбить остальное в эту же попытку).
  function reviewsBacklogFlush() {
    var list = reviewsBacklogGet();
    if (!list.length) return;
    // Older submissions need a new, independent choice before they can be sent.
    var held = list.filter(function (x) { return !x.payload || x.payload.consent_version !== '2026.12.30' || !x.payload.pd_consent || !x.payload.consent; });
    list = list.filter(function (x) { return held.indexOf(x) < 0; });
    var i = 0;
    function next() {
      if (i >= list.length) { reviewsBacklogSet(held); return; }
      fetch(REVIEWS_API_URL, { method: 'POST', body: JSON.stringify(list[i].payload) })
        .then(function (res) {
          // pack-v600: доставлено (2xx) или отказ навсегда (4xx, кроме 429:
          // повтор ничего не изменит) — из очереди убираем; 429 и 5xx —
          // сервер занят или упал, оставляем до следующего раза.
          if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) { i++; next(); }
          else reviewsBacklogSet(held.concat(list.slice(i)));
        })
        .catch(function () { reviewsBacklogSet(held.concat(list.slice(i))); }); // недосланное — оставляем в очереди
    }
    next();
  }
  reviewsBacklogFlush(); // пробуем при каждой загрузке страницы с отзывами

  // pack-v600: уведомление команде шлёт сервер (alert.js → Telegram);
  // копия текста отзыва с браузера в сторонний вебхук больше не уходит.

  var LANG = document.documentElement.lang === 'en' ? 'en' : 'ru';

  var TEXT = {
    ru: {
      empty: 'Пока нет опубликованных отзывов — станьте первым.',
      loading: 'Загружаем отзывы…',
      formTitle: 'Оставить отзыв',
      namePh: 'Имя или псевдоним, если публикуете с подписью',
      textPh: 'Что вам запомнилось?',
      // pack-v715: доступность — подписи для экранного диктора
      rate: 'Оценка', of5: 'из 5',
      // pack-v585 (заказчик 07.10): одно поле вместо двух — согласие на
      // обработку и на публикацию (распространение) одной галочкой. Сами
      // согласия остаются отдельными документами (/consent и
      // /consent#rasprostranenie, ст. 10.1 152-ФЗ), на оба — ссылки.
      pdConsent: 'Соглашаюсь на <a href="/legal.html#review" target="_blank" rel="noopener">обработку отзыва</a> для проверки и ответа',
      consent: 'Отдельно разрешаю <a href="/consent/#rasprostranenie" target="_blank" rel="noopener">публикацию отзыва</a> с выбранными ниже ограничениями',
      moreTitle: 'Дополнительные условия',
      // ⚠️ Статья 10.1 152-ФЗ и приказ РКН № 18: субъект вправе САМ
      // установить запреты и условия распространения, а оператор
      // обязан довести их до сведения неограниченного круга лиц.
      // До pack-v361 условия были прописаны в тексте согласия
      // единообразно для всех — то есть человек принимал наши
      // условия, а не задавал свои. Эти три поля и есть его выбор;
      // он же показывается рядом с опубликованным отзывом.
      scopeTitle: 'Публиковать отзыв',
      scopeName: 'под моим именем',
      scopePseudo: 'под псевдонимом из поля имени',
      scopeAnon: 'без имени — «Зритель»',
      noQuote: 'Запрещаю использовать мой отзыв вне сайта (соцсети, афиши, рассылки)',
      limitNote: 'Автор разрешил публикацию только на этом сайте',
      submit: 'Отправить отзыв',
      sending: 'Отправляем…',
      thanksTitle: 'Спасибо!',
      thanksBody: 'Отзыв отправлен. Если в нём не нашлось признаков спама — он уже опубликован, иначе появится после проверки.',
      thanksPublished: 'Отзыв опубликован — он уже на странице.',
      thanksPending: 'Отзыв отправлен и появится после проверки.',
      thanksQueued: 'Сервер сейчас не ответил — отзыв сохранён в этом браузере и отправится сам, когда вы снова откроете страницу.',
      errTooMany: 'Слишком много отзывов подряд — попробуйте через час.',
      errName: 'Укажите имя',
      errText: 'Текст отзыва — от 10 до 2000 символов',
      errRating: 'Поставьте оценку',
      errConsent: 'Нужно согласие на обработку персональных данных и публикацию отзыва',
      errNetwork: 'Не получилось отправить — попробуйте ещё раз чуть позже.',
    },
    en: {
      empty: 'No published reviews yet — be the first.',
      loading: 'Loading reviews…',
      formTitle: 'Leave a review',
      namePh: 'Name or alias for a signed review',
      textPh: 'What stayed with you?',
      rate: 'Rating', of5: 'out of 5',
      pdConsent: 'I agree to <a href="/legal-en.html#review" target="_blank" rel="noopener">processing of my review</a> for moderation and a reply',
      consent: 'I separately allow <a href="/en/consent/#rasprostranenie" target="_blank" rel="noopener">publication of my review</a> with the restrictions selected below',
      moreTitle: 'Additional conditions',
      scopeTitle: 'Publish the review',
      scopeName: 'under my name',
      scopePseudo: 'under the pseudonym from the name field',
      scopeAnon: 'without a name — “Visitor”',
      noQuote: 'I prohibit the use of my review outside the site (social media, posters, newsletters)',
      limitNote: 'The author has permitted publication on this site only',
      submit: 'Submit review',
      sending: 'Sending…',
      thanksTitle: 'Thank you!',
      thanksBody: "Your review has been sent. If it didn't trip the spam filter, it's already live — otherwise it'll appear after a quick check.",
      thanksPublished: 'Your review is published — it is already on the page.',
      thanksPending: 'Your review has been sent and will appear after a quick check.',
      thanksQueued: "The server didn't respond just now — your review is saved in this browser and will be sent automatically next time you open the page.",
      errTooMany: 'Too many reviews in a row — please try again in an hour.',
      errName: 'Please enter your name',
      errText: 'Review text — 10 to 2000 characters',
      errRating: 'Please give a rating',
      errConsent: 'Consent to data processing and publication is required',
      errNetwork: "Couldn't send it — please try again in a moment.",
    },
  };
  var t = TEXT[LANG];

  function esc(s) {
    var d = document.createElement('div');
    d.textContent = String(s == null ? '' : s);
    return d.innerHTML;
  }

  function starsHtml(rating) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<span class="aud-star' + (i <= rating ? ' on' : '') + '" aria-hidden="true">★</span>';
    return out;
  }

  // Дописывает aggregateRating в JSON-LD страницы (TheaterEvent/Event
  // с @id вида ".../<slug>/#event", см. Site/<slug>/index.html) — но
  // ТОЛЬКО когда реально пришли опубликованные отзывы с сервера.
  // Намеренно не пишет нулевые/выдуманные значения — Google и Яндекс
  // штрафуют структурированные данные с рейтингом, который нельзя
  // подтвердить на самой странице (см. правила Google Search Central
  // про rating snippets). Пока REVIEWS_API_URL не задеплоен (заглушка,
  // см. начало файла) — reviews всегда пустой массив, эта функция не
  // вызывается вообще, схема остаётся как есть, без aggregateRating.
  function updateAggregateRatingSchema(reviews) {
    if (!reviews || !reviews.length) return;
    try {
      var scripts = document.querySelectorAll('script[type="application/ld+json"]');
      for (var i = 0; i < scripts.length; i++) {
        var data;
        try { data = JSON.parse(scripts[i].textContent); } catch (e) { continue; }
        var nodes = data['@graph'] || [data];
        var found = false;
        for (var j = 0; j < nodes.length; j++) {
          var node = nodes[j];
          if (node && typeof node['@id'] === 'string' && node['@id'].indexOf('#event') !== -1) {
            var sum = 0;
            for (var k = 0; k < reviews.length; k++) sum += Number(reviews[k].rating) || 0;
            var avg = Math.round((sum / reviews.length) * 10) / 10;
            node.aggregateRating = {
              '@type': 'AggregateRating',
              'ratingValue': avg,
              'reviewCount': reviews.length,
              'bestRating': 5,
              'worstRating': 1
            };
            found = true;
          }
        }
        if (found) scripts[i].textContent = JSON.stringify(data);
      }
    } catch (e) { /* структурированные данные — не критично для страницы, тихо пропускаем */ }
  }

  function renderReviews(container, reviews) {
    if (!reviews.length) {
      container.innerHTML = document.querySelector('#audience-reviews [data-audience-selection]') ? '' : '<p class="aud-reviews-empty">' + t.empty + '</p>';
      return;
    }
    var html = '<div class="aud-reviews-grid">';
    reviews.forEach(function (r) {
      html += '<div class="aud-review-card">' +
        // pack-v715: звёзды — картинкой с подписью «Оценка 4 из 5», иначе диктор читает «звезда, звезда…»
        '<div class="aud-stars" role="img" aria-label="' + t.rate + ' ' + (Number(r.rating) || 0) + ' ' + t.of5 + '">' + starsHtml(r.rating) + '</div>' +
        '<p class="aud-review-text">' + esc(r.text) + '</p>' +
        '<p class="aud-review-name">' + esc(r.name) + '<span class="aud-review-date">' + esc(r.date) + '</span></p>' +
        // ⚠️ Запрет, установленный автором, публикуется РЯДОМ с отзывом
        // намеренно: ч. 9-10 ст. 10.1 152-ФЗ обязывает оператора довести
        // установленные субъектом запреты и условия до сведения
        // неограниченного круга лиц. Запрет, известный только нам,
        // требование не закрывает.
        (r.no_quote ? '<p class="aud-review-limit">' + t.limitNote + '</p>' : '') +
        '</div>';
    });
    html += '</div>';
    container.innerHTML = html;
    updateAggregateRatingSchema(reviews);
  }

  var LOADED = []; // pack-v600: что сейчас показано — чтобы добавить свой отзыв без перезагрузки
  function loadReviews(slug, container) {
    container.innerHTML = '<p class="aud-reviews-empty">' + t.loading + '</p>';
    fetch(REVIEWS_API_URL + '?slug=' + encodeURIComponent(slug))
      .then(function (r) { return r.json(); })
      .then(function (data) { LOADED = data.reviews || []; renderReviews(container, LOADED); })
      .catch(function () { renderReviews(container, LOADED); });
  }
  function clientId() {
    var a = new Uint8Array(12);
    try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); }
    return 'c' + Date.now().toString(36) + '-' + Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }

  function buildForm(slug) {
    var wrap = document.createElement('div');
    wrap.className = 'aud-review-form';
    wrap.innerHTML =
      '<h3>' + t.formTitle + '</h3>' +
      '<div class="aud-review-form-fields">' +
        // pack-v715: звёзды — кнопки (Tab, Enter/пробел), с подписью «Оценка 3 из 5» и aria-pressed;
        // поля — с aria-label (одной подсказки-плейсхолдера диктору мало, при вводе она исчезает)
        '<div class="aud-stars-input" id="aud-stars-input" role="group" aria-label="' + t.rate + '">' +
          [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" class="aud-star-btn" data-val="' + i + '" aria-pressed="false" aria-label="' + t.rate + ' ' + i + ' ' + t.of5 + '">★</button>'; }).join('') +
        '</div>' +
        '<input type="text" class="aud-input ym-disable-keys" id="aud-name" placeholder="' + t.namePh + '" aria-label="' + t.namePh + '" maxlength="80" autocomplete="name">' +
        '<textarea class="aud-textarea ym-disable-keys" id="aud-text" placeholder="' + t.textPh + '" aria-label="' + t.textPh + '" maxlength="2000" rows="4"></textarea>' +
        // ⚠️ ТЕКСТ СОГЛАСИЯ ОБЯЗАТЕЛЬНО В <span> (pack-v365).
        // `.aud-consent` — это flex-контейнер, а голые текстовые узлы
        // внутри flex становятся ОТДЕЛЬНЫМИ анонимными flex-элементами.
        // Из-за этого строка «Согласен(на) на [ссылка] (распространение
        // персональных данных)» разъезжалась на мобильном в три колонки:
        // текст до ссылки, сама ссылка и текст после неё вставали рядом
        // как три колонки. Обёртка делает всё это одним элементом,
        // который переносится нормально.
        '<label class="aud-consent"><input type="checkbox" id="aud-pd-consent"><span>' + t.pdConsent + '</span></label>' +
        '<label class="aud-consent"><input type="checkbox" id="aud-consent"><span>' + t.consent + '</span></label>' +
        // ⚠️ t.consent (с pack-v585 — одно согласие вместо двух; раньше
        // отдельный t.pdConsent) содержит <a href> на документы и вставляется
        // как HTML намеренно: во всех остальных формах сайта ссылка на
        // /privacy рядом с чекбоксом есть, и только этот виджет просил
        // согласие без возможности прочитать, на что соглашаешься
        // (pack-v358). Экранировать эту строку нельзя — ссылка исчезнет.
        // Условия публикации — дополнительный параметр, а не ещё три
        // галочки в ряд: три радиокнопки весили визуально столько же,
        // сколько сами согласия, хотя по смыслу это уточнение. Выпадающий
        // список занимает одну строку и по умолчанию показывает вариант,
        // который выберут почти все.
        // pack-v585: условия публикации — под раскрывающимся пунктом
        // «Дополнительные условия» (по умолчанию закрыт: значения по
        // умолчанию подходят почти всем).
        '<details class="aud-more"><summary>' + t.moreTitle + '</summary>' +
        '<div class="aud-scope">' +
          '<label class="aud-scope-row" for="aud-name-scope"><span>' + t.scopeTitle + '</span>' +
            '<select id="aud-name-scope" class="aud-select">' +
              '<option value="name">' + t.scopeName + '</option>' +
              '<option value="pseudonym">' + t.scopePseudo + '</option>' +
              '<option value="anonymous" selected>' + t.scopeAnon + '</option>' +
            '</select>' +
          '</label>' +
          '<label class="aud-consent aud-scope-check"><input type="checkbox" id="aud-no-quote" checked><span>' + t.noQuote + '</span></label>' +
        '</div>' +
        '</details>' +
        '<p class="aud-error" id="aud-error" role="alert" style="display:none"></p>' +
        '<button class="btn-gold" id="aud-submit" type="button">' + t.submit + '</button>' +
        // Honeypot: скрыто от людей (position off-screen), боты часто
        // заполняют все поля формы вслепую — портировано из ReviewsBot
        // Николая Балашова (pack-v70).
        '<input class="ym-disable-keys" type="text" id="aud-website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0" aria-hidden="true">' +
      '</div>' +
      '<p class="aud-thanks" id="aud-thanks" role="status" style="display:none"><strong>' + t.thanksTitle + '</strong><br>' + t.thanksBody + '</p>';

    var rating = 0;
    var starBtns = wrap.querySelectorAll('.aud-star-btn');
    starBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        rating = Number(btn.getAttribute('data-val'));
        starBtns.forEach(function (b) {
          var v = Number(b.getAttribute('data-val'));
          b.classList.toggle('on', v <= rating);
          b.setAttribute('aria-pressed', v === rating ? 'true' : 'false');
        });
      });
    });

    var errorEl = wrap.querySelector('#aud-error');
    function showError(msg) {
      errorEl.textContent = msg;
      errorEl.style.display = 'block';
    }

    wrap.querySelector('#aud-submit').addEventListener('click', function () {
      var name = wrap.querySelector('#aud-name').value.trim();
      var text = wrap.querySelector('#aud-text').value.trim();
      var pdConsent = wrap.querySelector('#aud-pd-consent').checked;
      var consent = wrap.querySelector('#aud-consent').checked;

      errorEl.style.display = 'none';
      if (wrap.querySelector('#aud-name-scope').value === 'anonymous') name = LANG === 'en' ? 'Visitor' : 'Зритель';
      if (!name) return showError(t.errName);
      if (text.length < 10 || text.length > 2000) return showError(t.errText);
      if (!(rating >= 1 && rating <= 5)) return showError(t.errRating);
      if (!pdConsent || !consent) return showError(t.errConsent);

      var submitBtn = wrap.querySelector('#aud-submit');
      submitBtn.disabled = true;
      submitBtn.textContent = t.sending;

      var scopeEl = wrap.querySelector('#aud-name-scope');
      var nameScope = scopeEl ? scopeEl.value : 'anonymous';
      var noQuote = wrap.querySelector('#aud-no-quote').checked;

      var payload = { slug: slug, name: name, rating: rating, text: text, consent: consent, pd_consent: pdConsent, consent_version: "2026.12.30",
        name_scope: nameScope, no_quote: noQuote, lang: LANG, client_id: clientId(),
        website: wrap.querySelector('#aud-website').value }; // honeypot

      // pack-v600: ответ сервера читается. Сеть не ответила вовсе — отзыв
      // не теряется: в localStorage-очередь, дошлётся при следующем заходе.
      fetch(REVIEWS_API_URL, { method: 'POST', body: JSON.stringify(payload) })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            if (res.status === 429) { submitBtn.disabled = false; submitBtn.textContent = t.submit; return showError(t.errTooMany); }
            if (!res.ok) {
              if (res.status >= 500) { reviewsBacklogPush(payload); return done(t.thanksQueued); } // сервер упал — дошлём позже
              submitBtn.disabled = false; submitBtn.textContent = t.submit; return showError(t.errNetwork);
            }
            if (data && data.published === true && data.review) {
              done(t.thanksPublished);
              var listEl = document.getElementById('aud-reviews-list');
              if (listEl && !LOADED.some(function (x) { return x.id === data.review.id; })) { LOADED = [data.review].concat(LOADED); renderReviews(listEl, LOADED); }
            } else done(t.thanksPending);
          });
        })
        .catch(function () { reviewsBacklogPush(payload); done(t.thanksQueued); });

      function done(msg) {
        wrap.querySelector('.aud-review-form-fields').style.display = 'none';
        var th = wrap.querySelector('#aud-thanks');
        th.innerHTML = '<strong>' + t.thanksTitle + '</strong><br>' + esc(msg);
        th.style.display = 'block';
      }
    });

    return wrap;
  }

  // pack-v646: «Оставить отзыв» (кнопки на странице и ссылка из письма …#audience-reviews)
  // приводили не к отзывам, а к фотографиям и «Другим проектам»: браузер прыгал к якорю
  // сразу, а фото выше (loading="lazy", без размеров) догружались и сдвигали страницу
  // вниз на их высоту. Теперь несколько секунд после перехода держим блок отзывов
  // на месте, пока выше что-то догружается; любое касание или прокрутка — отпускаем.
  function holdAnchor() {
    if (location.hash !== '#audience-reviews') return;
    var el = document.getElementById('audience-reviews');
    if (!el) return;
    el.style.scrollMarginTop = '80px';
    var until = Date.now() + 5000;
    var go = function () { if (Date.now() < until) el.scrollIntoView({ block: 'start' }); };
    var stop = function () { until = 0; };
    ['wheel', 'touchmove', 'keydown'].forEach(function (e) { window.addEventListener(e, stop, { once: true, passive: true }); });
    go();
    setTimeout(go, 50);
    Array.prototype.forEach.call(document.images, function (im) {
      if (!im.complete) { im.loading = 'eager'; im.addEventListener('load', go, { once: true }); im.addEventListener('error', go, { once: true }); }
    });
    window.addEventListener('load', go, { once: true });
    [400, 1200, 2500].forEach(function (ms) { setTimeout(go, ms); });
  }

  window.AelitaReviews = {
    init: function (slug) {
      var listEl = document.getElementById('aud-reviews-list');
      var formHost = document.getElementById('aud-reviews-form-host');
      if (listEl) loadReviews(slug, listEl);
      if (formHost) formHost.appendChild(buildForm(slug));
      holdAnchor();
      window.addEventListener('hashchange', holdAnchor);
    },
  };
})();
