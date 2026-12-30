// AELITA PRODUCTION — общий помощник для кнопок «Оплатить».
// Бэкенд — Yandex Cloud Function (_tools/Payments/create-payment.js),
// НЕ Cloudflare — первичный приём персональных данных для платежа
// должен физически происходить на территории РФ (152-ФЗ), см.
// _tools/Payments/README.md.
//
// С pack-v117 оплата без входа в личный кабинет невозможна (раньше
// была доступна гостевым образом, заказчик попросил закрыть). Это
// ПРОВЕРЯЕТСЯ НА СЕРВЕРЕ (create-payment.js отклоняет запрос без
// валидного токена — см. там), а не только здесь — проверка тут нужна
// исключительно для того, чтобы не пытаться платить впустую, а сразу
// отправить человека войти, не дожидаясь ошибки уже после клика.
//
// Один файл на RU и EN версию сайта (общий <script src="/assets/payments.js">
// на обеих) — переводческий пайплайн (_tools/DesignSystem/i18n/) сюда не
// заходит, script/style не переводятся (см. i18n/README.md). Язык — по
// document.documentElement.lang, тот же паттерн, что у reviews.js и
// account.js (см. `var LANG` там).
(function () {
  var LANG = document.documentElement.lang === 'en' ? 'en' : 'ru';
  var drafts = window.AelitaCustomerDrafts;
  var paymentOwner = drafts.owner(drafts.token());

  var TEXT = {
    ru: {
      notConfigured: 'Оплата на сайте ещё не подключена — напишите нам напрямую, поможем оформить: aelita.production@yandex.ru',
      badName: 'Укажите имя и фамилию',
      badEmail: 'Проверьте email — похоже, в адресе опечатка',
      badPhone: 'Проверьте телефон — похоже, номер введён не полностью или с ошибкой',
      badAmount: 'Укажите сумму от 500 до 100 000 ₽',
      missingShow: 'Выберите спектакль',
      missingConsent: 'Отметьте согласие на обработку персональных данных — без него мы не можем принять оплату',
      processing: 'Переходим к оплате…',
      testUnavailable: 'Тестовая касса недоступна. Платёж не создан, деньги не списаны.',
      failed: 'Оплата не началась. Попробуйте ещё раз — или напишите нам напрямую, поможем оформить.',
    },
    en: {
      notConfigured: "Payment isn't connected on the site yet — email us directly and we'll help set it up: aelita.production@yandex.ru",
      badName: 'Please enter your first and last name',
      badEmail: "Check your email — the address doesn't look right",
      badPhone: "Check your phone number — it looks incomplete or incorrect",
      badAmount: 'Enter an amount between 500 and 100,000 ₽',
      missingShow: 'Choose a show',
      missingConsent: "Please check the personal data consent box — we can't process payment without it",
      processing: 'Redirecting to payment…',
      testUnavailable: 'Test checkout is unavailable. No payment was created or charged.',
      failed: "Payment didn't start. Try again — or email us directly and we'll help sort it out.",
    },
  };
  var t = TEXT[LANG];

  // ── Подарочная карта при оплате консьержа и COMMUNITY (ТЗ клиентских
  // текстов, З-5 вариант Б, pack-v470) ──────────────────────────────────
  // ⚠️ Переключатель стоит ПАРОЙ с серверным `_tools/Shared/lib/gift-
  // scope.js` → GIFT_ON_PRODUCTS; порядок включения — в докстринге там.
  // Пока false, поле кода на book-space/book-concierge спрятано и код не
  // отправляется: старый create-payment его молча проигнорировал бы, и
  // человек заплатил бы полную сумму, думая, что карта учтена. Аудит
  // `client_ui` проверяет, что оба переключателя в одном положении.
  var GIFT_ON_PRODUCTS = false;
  var GIFT_PRODUCTS = { community: true, concierge: true };
  var GIFT_TEXT = {
    ru: {
      not_found: 'Такой код подарочной карты не найден. Проверьте его — он в PDF сертификата, вида AELITA-XXXX-XXXX-XXXX.',
      inactive: 'Эта подарочная карта не активна. Напишите нам: aelita.production@yandex.ru',
      depleted: 'На этой подарочной карте не осталось средств. Уберите код, чтобы оплатить без неё.',
      rate_limited: 'Слишком много попыток ввести код. Подождите 10 минут или напишите нам: aelita.production@yandex.ru',
      changed: 'Остаток карты только что изменился. Нажмите «Оплатить» ещё раз.',
      not_applicable: 'Подарочную карту здесь принять нельзя. Уберите код, чтобы оплатить без неё.',
    },
    en: {
      not_found: 'Gift card code not found. Please check it: it is in the gift card PDF and looks like AELITA-XXXX-XXXX-XXXX.',
      inactive: 'This gift card is not active. Write to us: aelita.production@yandex.ru',
      depleted: 'There is no balance left on this gift card. Remove the code to pay without it.',
      rate_limited: 'Too many attempts to enter the code. Wait 10 minutes or write to us: aelita.production@yandex.ru',
      changed: 'The card balance has just changed. Press Pay again.',
      not_applicable: 'A gift card cannot be used here. Remove the code to pay without it.',
    },
  }[LANG];
  window.AELITA_GIFT_ON_PRODUCTS = GIFT_ON_PRODUCTS;

  // A return URL only identifies a visit. Confirmation comes from the API.
  var PRODUCT_STATUS_POLL = true;
  var PAY_ID_KEY = 'product-payment:' + location.pathname;
  var returnParams = new URLSearchParams(location.search);
  var RETURNED_FROM_PAYMENT = returnParams.get('aelita_paid') === '1';
  var leavingFor = null;
  function rememberPayment(id, url) {
    if (!id) return;
    drafts.write(PAY_ID_KEY, paymentOwner, { id: String(id), ref:url.searchParams.get('checkout_ref') });
    leavingFor = url.href;
  }
  window.addEventListener('pageshow', function(event) {
    if (event.persisted && leavingFor && paymentOwner === drafts.owner(drafts.token())) location.replace(leavingFor);
  });
  if (PRODUCT_STATUS_POLL && RETURNED_FROM_PAYMENT) {
    document.addEventListener('DOMContentLoaded', function () {
      var box = document.getElementById('paymentReturnMsg');
      if (!box) return;
      var en = LANG === 'en';
      var stored = drafts.read(PAY_ID_KEY, paymentOwner, 30 * 60 * 1000);
      var ref = returnParams.get('checkout_ref');
      var bound = stored && stored.id && ref && stored.ref === ref;
      var h = box.querySelector('h2'), p = box.querySelector('p');
      var check = document.getElementById('paymentStatusBtn');
      var retry = document.getElementById('paymentRetryBtn');
      var product = box.dataset.product;
      var detail = {
        program: en ? 'Check your email for the programme. Show the confirmation at the venue to collect a printed copy.' : 'Проверьте почту. Чтобы получить печатную программку, покажите письмо на стойке.',
        gift: en ? 'Look for the certificate in your inbox or under Purchases in your account.' : 'Проверьте почту и раздел «Покупки» в кабинете. Там можно найти сертификат.',
        concierge: en ? 'Katya will review your answers and contact you about your first selection.' : 'Катя прочитает анкету и свяжется с вами, чтобы собрать первую подборку.'
      };
      var caution = en ? 'If you were charged, do not pay again. Check your email, including spam, or contact us.' : 'Если деньги списались, не платите повторно. Проверьте почту, в том числе «Спам», или напишите нам.';
      var busy = false;
      // processing confirms payment, not delivery. Keep that evidence for this
      // bound return across automatic polls and manual checks, never from the URL.
      var paymentReceived = false;
      function paint(title, body) { h.textContent = title; p.textContent = body; }
      function current() {
        var row = drafts.read(PAY_ID_KEY, paymentOwner, 30 * 60 * 1000);
        return paymentOwner === drafts.owner(drafts.token()) && row && row.ref === ref && row.id === stored.id;
      }
      async function poll() {
        if (busy || !bound || !current()) return;
        busy = true; check.hidden = true;
        if (!paymentReceived) {
          paint(en ? 'Checking payment' : 'Проверяем оплату', en ? 'Please keep this page open.' : 'Оставьте страницу открытой на несколько секунд.');
        }
        for (var delay of [0, 1500, 3000, 5000, 8000]) {
          if (delay) await new Promise(function(done) { setTimeout(done, delay); });
          if (!current()) return;
          var state = 'unknown';
          var abort = new AbortController(), timeout = setTimeout(function(){abort.abort();}, 5000);
          try {
            var response = await fetch('https://api.aelita-production.ru/payments/order-status?payment_id=' + encodeURIComponent(stored.id),
              {cache:'no-store', referrerPolicy:'no-referrer', signal:abort.signal});
            if (response.ok) state = (await response.json()).status;
          } catch (_) {} finally { clearTimeout(timeout); }
          if (!current()) return;
          if (state === 'delivered' || state === 'canceled') {
            drafts.remove(giftKey); activeGift = null;
            if (state === 'delivered') {
              drafts.remove(draftKey);
              paint(en ? 'Order confirmed' : 'Заказ подтверждён', detail[product]);
            } else {
              paint(en ? 'Payment canceled' : 'Платёж отменён', en ? 'Check your bank statement before retrying.' : 'Перед новой попыткой проверьте операцию в приложении банка.');
              retry.hidden = false;
            }
            return;
          }
          if (state === 'processing' && !paymentReceived) {
            paymentReceived = true;
            paint(en ? 'Payment received' : 'Оплата подтверждена', en ? 'Preparing your order. Please do not pay again.' : 'Оформляем заказ. Повторно платить не нужно.');
          }
        }
        if (!current()) return;
        if (!paymentReceived) paint(en ? 'Payment not yet confirmed' : 'Пока нет подтверждения оплаты', caution);
        check.hidden = false; busy = false;
      }
      check.onclick = poll;
      if (bound) poll();
      else paint(en ? 'Check the order in your email' : 'Проверьте заказ по почте', caution);
    });
  }

  // ── Личное сообщение в PDF сертификата (З-12, pack-v481, ВЫКЛЮЧЕНО) ──
  // ⚠️ Пара с `_tools/Shared/lib/gift-scope.js → GIFT_MESSAGE_IN_PDF`;
  // аудит `client_ui` сверяет. Пока false — поле подписано «Пожелание —
  // передадим, если оформляем вручную» и отдельно не отправляется.
  var GIFT_MESSAGE_IN_PDF = false;
  if (GIFT_MESSAGE_IN_PDF) {
    document.addEventListener('DOMContentLoaded', function () {
      var lbl = document.querySelector('[data-gift-message-label]');
      if (lbl) lbl.textContent = LANG === 'en' ? 'Personal message — we will print it on the certificate' : 'Личное сообщение — напечатаем в сертификате';
      var ta = document.getElementById('j-message');
      if (ta) ta.maxLength = 300;
    });
  }
  if (GIFT_ON_PRODUCTS) {
    document.addEventListener('DOMContentLoaded', function () {
      document.querySelectorAll('[data-gift-code-field]').forEach(function (el) { el.style.display = ''; });
      // pack-v543: на /gift-card обещание COMMUNITY и консьержа появляется
      // только вместе с выключателем — пока он выключен, картой платят за билеты.
      document.querySelectorAll('[data-gift-products-text]').forEach(function (el) {
        el.textContent = LANG === 'en'
          ? 'Any amount from 500 to 100,000 ₽ — you decide, not us. Tickets, the first month of an AELITA COMMUNITY subscription, a one-off Book Concierge selection, or just “something nice”.'
          : 'Любая сумма от 500 до 100 000 ₽ — сами решаете, не мы. Билеты, первый месяц подписки на AELITA COMMUNITY, разовая подборка от книжного консьержа или просто «на что-нибудь приятное».';
      });
    });
  }

  // ── Валидация email/телефона — тот же паттерн и та же нормализация
  // телефона, что на сервере (_tools/Shared/lib/validate.js, pack-v235)
  // — держать оба места в синхроне вручную, единого общего файла между
  // клиентским JS и Node-функциями в этом паке нет технически (разные
  // среды выполнения). Клиентская проверка — только для мгновенной
  // обратной связи человеку; окончательное решение всегда за сервером.
  var EMAIL_RE = /^[^\s@<>"'&]+@[^\s@<>"'&]+\.[^\s@<>"'&]+$/;
  function isValidEmail(raw) {
    return typeof raw === 'string' && EMAIL_RE.test(raw.trim());
  }
  function normalizePhone(raw) {
    if (typeof raw !== 'string') return null;
    var digits = raw.replace(/\D/g, '');
    if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) digits = '7' + digits.slice(1);
    else if (digits.length === 10) digits = '7' + digits;
    else return null;
    return '+' + digits;
  }
  window.AELITA_isValidEmail = isValidEmail;
  window.AELITA_normalizePhone = normalizePhone;

  // ── Подсветка ошибок ПРЯМО ПОД ПОЛЕМ — вместо alert() на весь экран.
  // Вызывается и при потере фокуса (пока человек ещё заполняет форму —
  // подсказать сразу, не дожидаясь клика «Оплатить»), и при отправке
  // формы (последняя проверка перед запросом к серверу).
  function fieldErrorEl(inputEl) {
    var id = inputEl.id + '-err';
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = 'field-err';
      el.style.cssText = 'color:#C98B6B;font-size:0.75rem;margin:-6px 0 10px;min-height:14px';
      inputEl.insertAdjacentElement('afterend', el);
    }
    return el;
  }
  function showFieldError(inputEl, message) {
    if (!inputEl) return;
    fieldErrorEl(inputEl).textContent = message;
    inputEl.style.borderColor = '#C98B6B';
  }
  function clearFieldError(inputEl) {
    if (!inputEl) return;
    var el = document.getElementById(inputEl.id + '-err');
    if (el) el.textContent = '';
    inputEl.style.borderColor = '';
  }
  window.AELITA_showFieldError = showFieldError;
  window.AELITA_clearFieldError = clearFieldError;

  // Подключает live-проверку к полю: показывает/убирает ошибку под
  // полем при потере фокуса и при вводе (если поле уже было отмечено
  // ошибочным — снимаем пометку сразу, как только оно снова стало
  // валидным, не дожидаясь следующего blur). kind — 'email' | 'phone'.
  // Вызывать один раз на странице для каждого поля:
  // AELITA_wireContactValidation('j-email', 'email'); и т.п.
  window.AELITA_wireContactValidation = function (fieldId, kind) {
    var el = document.getElementById(fieldId);
    if (!el) return;
    var check = function () {
      var v = el.value.trim();
      if (!v) { clearFieldError(el); return; } // пустое поле — не подсказываем формат, только «обязательно» при отправке
      var ok = kind === 'email' ? isValidEmail(v) : normalizePhone(v) !== null;
      if (ok) clearFieldError(el);
      else showFieldError(el, kind === 'email' ? t.badEmail : t.badPhone);
    };
    el.addEventListener('blur', check);
    el.addEventListener('input', function () {
      // Пока поле пустое или уже помечено ошибкой — перепроверяем на
      // каждый ввод, чтобы ошибка исчезла сразу, как только человек её
      // исправит, а не только после следующего ухода из поля.
      if (document.getElementById(fieldId + '-err') && document.getElementById(fieldId + '-err').textContent) check();
    });
  };

  // Показывает сообщение о результате отправки формы в заданном месте
  // страницы (id элемента с текстом), а не в alert() — так текст видно
  // рядом с кнопкой, не перекрывая форму модальным окном. Если элемент
  // с таким id на странице не найден — откатываемся на alert(), чтобы
  // сообщение точно не потерялось молча.
  function showPayMsg(msgElId, text) {
    var el = msgElId ? document.getElementById(msgElId) : null;
    if (el) { el.textContent = text; el.style.display = 'block'; }
    else alert(text);
  }

  // ЗАПОЛНИТЬ после деплоя Gateway (см. _tools/Gateway/README.md) —
  // финальное значение https://api.aelita-production.ru/payments/create-payment.
  // Пока пусто — кнопки «Оплатить» показывают понятное сообщение
  // вместо тихой поломки, сайт при этом не ломается.
  var CREATE_PAYMENT_URL = 'https://api.aelita-production.ru/payments/create-payment';

  // ClientID Метрики — нужен, чтобы после реальной оплаты webhook.js мог
  // отправить честную серверную конверсию «purchase» через Measurement
  // Protocol (см. _tools/Payments/webhook.js и README.md, раздел
  // «Аналитика»). getClientID — асинхронный колбэк-метод самой
  // Метрики; если счётчик ещё не загружен (нет cookie-согласия) или
  // не успел ответить за разумное время — просто не передаём id,
  // платёж всё равно проходит как обычно, только без этой конверсии.
  function getYmClientId() {
    return new Promise(function (resolve) {
      if (!window.ym || typeof window.YM_ID === 'undefined') { resolve(null); return; }
      var settled = false;
      var finish = function (id) { if (!settled) { settled = true; resolve(id || null); } };
      try {
        window.ym(window.YM_ID, 'getClientID', finish);
      } catch (e) { finish(null); }
      setTimeout(function () { finish(null); }, 1000);
    });
  }

  // Кнопки «Оплатить» на всех страницах остаются на месте нетронутыми
  // (видны, кликабельны, ведут на реальный флоу) даже пока
  // CREATE_PAYMENT_URL пуст — так попросил заказчик: ЮKassa при
  // модерации магазина смотрит на живой сайт и должна увидеть
  // настоящую кнопку оплаты, а не её отсутствие. Вместо того чтобы
  // прятать кнопку, показываем рядом честное уведомление — см.
  // AELITA_showNotConnectedNotice() ниже, вызывается со страниц с
  // оплатой (community/book-concierge/gift-card/programs). Уведомление
  // само пропадёт, как только сюда впишут реальный URL — ничего не
  // нужно будет чистить вручную на каждой странице по отдельности.
  window.AELITA_paymentsConfigured = !!CREATE_PAYMENT_URL;

  // id — элемент уведомления на конкретной странице (текст уже готов
  // в разметке, тут только показываем/прячем). Вызывать после того как
  // DOM готов — используется как <script>AELITA_showNotConnectedNotice('id')</script>
  // сразу после подключения payments.js на каждой странице с оплатой.
  window.AELITA_showNotConnectedNotice = function (elId) {
    if (window.AELITA_paymentsConfigured) return; // реальный URL уже есть — ничего не показываем
    var el = document.getElementById(elId);
    if (el) el.style.display = 'block';
  };

  var draftKey = 'product:' + location.pathname;
  var loginKey = 'product-login:' + location.pathname;
  var giftKey = 'gift-attempt:' + location.pathname;
  var draftTTL = 30 * 60 * 1000;
  var hasPaymentForm = Boolean(document.getElementById('j-email') && document.getElementById('j-name'));
  try {
    sessionStorage.removeItem('aelita_form_draft:' + location.pathname);
    sessionStorage.removeItem('aelita-last-payment');
  } catch (e) {}

  function formFields() {
    return [...document.querySelectorAll('input[id], textarea[id], select#j-gift-mode')].filter(function (el) {
      return !['password', 'checkbox', 'radio', 'hidden', 'file'].includes(el.type);
    });
  }

  function saveFormDraft(forLogin) {
    if (paymentOwner !== drafts.owner(drafts.token())) return;
    var fields = Object.fromEntries(formFields().map(function (el) { return [el.id, el.value]; }));
    if (forLogin && paymentOwner === 'guest') {
      drafts.write(loginKey, 'guest', { fields: fields, expectedOwner: isValidEmail(fields['j-email']) ? drafts.emailOwner(fields['j-email']) : null });
    } else {
      drafts.write(draftKey, paymentOwner, fields);
    }
  }

  function restoreFormDraft() {
    var fields = null;
    if (!RETURNED_FROM_PAYMENT) {
      fields = drafts.read(draftKey, paymentOwner, draftTTL);
      var handoff = drafts.read(loginKey, 'guest', draftTTL);
      if (!fields && handoff && (paymentOwner === 'guest' || handoff.expectedOwner === paymentOwner)) {
        fields = handoff.fields;
      }
    }
    if (fields) formFields().forEach(function (el) {
      if (Object.hasOwn(fields, el.id)) el.value = fields[el.id];
    });
    // A pending gift may need more than one reload while the connection recovers.
    if (!RETURNED_FROM_PAYMENT && !drafts.read(giftKey, paymentOwner, draftTTL)) drafts.remove(draftKey);
    drafts.remove(loginKey);
  }
  function checkPaymentOwner() {
    if (!hasPaymentForm || paymentOwner === drafts.owner(drafts.token())) return;
    formFields().forEach(function (el) { el.value = ''; });
    drafts.remove(draftKey);
    var handoff = drafts.read(loginKey, 'guest', draftTTL);
    if (paymentOwner !== 'guest' || !handoff || handoff.expectedOwner !== drafts.owner(drafts.token())) drafts.remove(loginKey);
    drafts.remove(PAY_ID_KEY);
    drafts.remove(giftKey);
    activeGift = null;
    location.reload();
  }
  if (hasPaymentForm) restoreFormDraft();
  // History can restore a <select> without firing change. Keep the saved
  // destination visible, even if delivery has since been switched off.
  var deliveryMode = document.getElementById('j-gift-mode');
  var deliveryEmail = document.getElementById('j-gift-email');
  if (deliveryMode && deliveryEmail) {
    var syncRecipient = function () {
      var toOther = deliveryMode.value === 'recipient';
      document.getElementById('j-gift-email-wrap').hidden = !toOther;
      if (toOther) document.getElementById('j-gift-mode-wrap').hidden = false;
    };
    syncRecipient();
    window.addEventListener('pageshow', function (e) {
      syncRecipient();
      if (!e.persisted) return;
      var pay = document.getElementById('payBtn_gift');
      if (pay && pay.disabled && pay.textContent === t.processing) {
        pay.disabled = false;
        var msg = document.getElementById('payMsg_gift');
        if (msg && msg.textContent === t.processing) msg.style.display = 'none';
      }
      activeGift = null;
    });
    var clearRecipientError = function () {
      clearFieldError(deliveryEmail);
      var box = document.getElementById('payMsg_gift');
      if (box && box.dataset.recipientError === box.textContent) {
        box.textContent = '';
        box.style.display = 'none';
        delete box.dataset.recipientError;
      }
    };
    deliveryEmail.addEventListener('input', clearRecipientError);
    deliveryMode.addEventListener('change', clearRecipientError);
  }
  function recipientError(id, message) {
    showPayMsg(id, message);
    var box = document.getElementById(id);
    if (box) box.dataset.recipientError = message;
  }
  window.addEventListener('storage', function (e) { if (e.key === drafts.TOKEN_KEY || e.key === null) checkPaymentOwner(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) checkPaymentOwner(); });

  function goToLogin() {
    saveFormDraft(true);
    // pack-v242: раньше всегда вело на /account (RU), даже с EN-страниц
    // — человек создавал аккаунт и терял языковой контекст, возвращаясь
    // на русскую версию (тот же класс бага, что и на workshop-страницах,
    // см. account.js). LANG уже вычисляется выше в этом же файле.
    // location.pathname САМ по себе уже содержит /en/, если страница
    // английская (это реальный путь браузера) — добавлять префикс
    // повторно сюда нельзя, задвоится в /en/en/....
    // pack-v468 (ТЗ клиентских текстов, З-4): в next кладём якорь формы.
    // Без него человек после входа возвращался в начало длинной
    // страницы и заново искал, где платил.
    var anchor = location.hash || (document.getElementById('join') ? '#join' : (document.getElementById('pay') ? '#pay' : ''));
    location.href = (LANG === 'en' ? '/en' : '') + '/account?next=' + encodeURIComponent(location.pathname + (returnParams.get('aelita_test') === '1' ? '?aelita_test=1' : '') + anchor);
  }

  // product — 'community' | 'concierge' | 'gift' | 'program'. Цену для
  // community/concierge/program сервер знает сам (см. create-payment.js)
  // — amount имеет смысл только для gift. show — только для program
  // (слаг спектакля, для которого покупается программка).
  //
  // 'program' — ЕДИНСТВЕННОЕ исключение из «оплата только после
  // ЛОГИНА» (pack-v126, см. create-payment.js докстринг зачем):
  // гостевая покупка у стойки в фойе без создания аккаунта. ⚠️
  // pack-v235: имя/email/телефон теперь обязательны и здесь тоже (см.
  // opts.msgElId ниже — каждая страница передаёт id своего блока для
  // сообщений) — искючение касается только требования входа, не
  // требования контакта.
  //
  // opts.email/opts.phone — сырые значения из полей формы страницы;
  // opts.msgElId — id элемента, куда вывести сообщение об ошибке или
  // прогрессе (см. showPayMsg выше) — если не передан, используется
  // alert() как отказоустойчивый запасной вариант.
  // Имя и фамилия: два слова, в каждом не меньше двух букв, любой алфавит.
  function fullNameOk(v) {
    return String(v || '').trim().split(/\s+/).filter(function (w) { return /\p{L}.*\p{L}/u.test(w); }).length >= 2;
  }

  // The token is scoped to one gift checkout in this tab. The server
  // independently binds it to the account, recipient, amount and form data.
  var activeGift;

  function giftAttempt() {
    var now = Date.now();
    var pending = activeGift || drafts.read(giftKey, paymentOwner, draftTTL);
    if (!pending || !/^[0-9a-f]{32}$/.test(pending.id) ||
        !Number.isSafeInteger(pending.at) || now < pending.at || now - pending.at >= draftTTL) {
      var bytes = crypto.getRandomValues(new Uint8Array(16));
      pending = { id: Array.from(bytes, function (x) { return x.toString(16).padStart(2, '0'); }).join(''), at: now };
    }
    activeGift = pending;
    drafts.write(giftKey, paymentOwner, pending, pending.at);
    return pending.id;
  }

  var submitting = false;
  window.AELITA_pay = async function (product, opts) {
    if (submitting || leavingFor || RETURNED_FROM_PAYMENT) return;
    submitting = true;
    try { return await startPayment(product, opts); }
    finally { submitting = false; }
  };
  async function startPayment(product, opts) {
    opts = opts || {};
    var name = (opts.name || '').trim();
    var email = (opts.email || '').trim();
    var phoneRaw = (opts.phone || '').trim();
    var amount = opts.amount;
    var show = opts.show || '';
    var comment = opts.comment || '';
    var buttonEl = opts.buttonEl || null;
    var msgElId = opts.msgElId || null;
    var giftEl = document.getElementById(opts.giftFieldId || 'j-gift');
    var giftCode = (GIFT_ON_PRODUCTS && GIFT_PRODUCTS[product] && giftEl) ? giftEl.value.trim().toUpperCase() : '';
    // З-12: получатель и сообщение для PDF сертификата — только при
    // GIFT_MESSAGE_IN_PDF и только у подарочной карты.
    var giftTo, giftMessage;
    if (GIFT_MESSAGE_IN_PDF && product === 'gift') {
      var gtEl = document.getElementById('j-recipient'), gmEl = document.getElementById('j-message');
      giftTo = gtEl && gtEl.value.trim() ? gtEl.value.trim().slice(0, 100) : undefined;
      giftMessage = gmEl && gmEl.value.trim() ? gmEl.value.trim().slice(0, 300) : undefined;
    }
    var giftRecipient;
    if (product === 'gift') {
      var giftMode = document.getElementById('j-gift-mode'), giftRecipientInput = document.getElementById('j-gift-email');
      if (giftMode && giftMode.value === 'recipient') {
        giftRecipient = giftRecipientInput && giftRecipientInput.value.trim();
        if (!giftRecipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(giftRecipient)) {
          var msg = LANG === 'en' ? 'Enter the recipient’s email address.' : 'Укажите электронную почту получателя.';
          showFieldError(giftRecipientInput, msg);
          recipientError(msgElId, msg);
          giftRecipientInput && giftRecipientInput.focus();
          return;
        }
      }
    }
    var isGuestCheckout = product === 'program'; // касается ТОЛЬКО входа/логина, не контакта — см. докстринг выше

    var nameEl = document.getElementById(opts.nameFieldId || 'j-name');
    var emailEl = document.getElementById(opts.emailFieldId || 'j-email');
    var phoneEl = document.getElementById(opts.phoneFieldId || 'j-phone');

    var token = drafts.token();
    if (paymentOwner !== drafts.owner(token)) return;
    if (!token && !isGuestCheckout) {
      // Без входа в кабинет оплата на сайте недоступна — не пытаемся
      // вызывать API впустую (он всё равно откажет), сразу ведём
      // войти/зарегистрироваться и вернуться на эту же страницу.
      goToLogin();
      return;
    }

    if (!CREATE_PAYMENT_URL) {
      showPayMsg(msgElId, t.notConfigured);
      return;
    }

    // Имя, email, телефон — теперь ОБЯЗАТЕЛЬНЫ для любого продукта, в
    // т.ч. program (pack-v235, было раньше опущено для гостевой
    // покупки у стойки, см. докстринг выше про 54-ФЗ). Проверяем по
    // очереди и подсвечиваем ИМЕННО то поле, где ошибка — а не одно
    // общее сообщение — так человек сразу видит, что поправить.
    // pack-v580: в поле формы — имя И фамилия (два слова по 2+ буквы).
    // Имя из кабинета без поля на странице не проверяем строже, чем
    // раньше: старые кабинеты с одним именем не должны терять оплату.
    if (!name || (nameEl && !fullNameOk(name))) {
      showFieldError(nameEl, t.badName);
      showPayMsg(msgElId, t.badName);
      if (nameEl) nameEl.focus();
      return;
    }
    if (!isValidEmail(email)) {
      showFieldError(emailEl, t.badEmail);
      showPayMsg(msgElId, t.badEmail);
      if (emailEl) emailEl.focus();
      return;
    }
    var normalizedPhone = normalizePhone(phoneRaw);
    if (!normalizedPhone) {
      showFieldError(phoneEl, t.badPhone);
      showPayMsg(msgElId, t.badPhone);
      if (phoneEl) phoneEl.focus();
      return;
    }
    // Согласие на обработку персональных данных — отдельный чекбокс
    // (id="pdConsent"), НЕ пассивная надпись у кнопки (той раньше
    // ограничивались все формы на сайте, но пассивное «нажимая кнопку,
    // вы соглашаетесь» — это не «конкретное, информированное и
    // однозначное действие», как того требует ст. 9 152-ФЗ; чекбокс,
    // который нужно осознанно поставить, соответствует требованию
    // напрямую). Есть не на каждой странице — если чекбокса на
    // странице нет, проверку пропускаем, а не блокируем оплату
    // несуществующим полем.
    var consentEl = document.getElementById('pdConsent');
    if (consentEl && !consentEl.checked) {
      showPayMsg(msgElId, t.missingConsent);
      return;
    }
    if (product === 'gift') {
      var n = Number(amount);
      if (!Number.isInteger(n) || n < 500 || n > 100000) {
        showPayMsg(msgElId, t.badAmount);
        return;
      }
    }
    if (product === 'program' && !show) {
      showPayMsg(msgElId, t.missingShow);
      return;
    }

    if (product === 'gift' && buttonEl && buttonEl.disabled) return;
    var originalText = buttonEl ? buttonEl.textContent : '';
    if (buttonEl) { buttonEl.disabled = true; buttonEl.textContent = t.processing; }
    showPayMsg(msgElId, t.processing);

    // Метка в return_url — чтобы страница, на которую ЮKassa вернёт
    // человека, могла показать понятное «мы вас ждали» вместо тишины
    // (см. handlePaymentReturn на страницах с оплатой). Это не
    // подтверждение самой оплаты — та подтверждается асинхронно через
    // webhook.js на сервере, фронтенд об этом узнать в моменте не
    // может — поэтому и текст сообщения формулируется без гарантий.
    var returnUrl = new URL(location.href);
    returnUrl.searchParams.set('aelita_paid', '1');

    try {
      var headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = 'Bearer ' + token; // program и без токена пройдёт — сервер его не требует для этого продукта
      var yandexClientId = await getYmClientId();
      // Тестовый режим — только для внутреннего тестирования, НЕ видно
      // обычным покупателям ни в интерфейсе, ни в URL по умолчанию.
      // Включается вручную дописыванием ?aelita_test=1 к адресу
      // страницы (см. _tools/Payments/README.md, «Тестовые заказы») —
      // сервер (create-payment.js) сам откажет, если тестовые
      // реквизиты ЮKassa не настроены, так что случайно оставленный
      // параметр в ссылке никого не подставит под боевой платёж.
      var isTest = new URLSearchParams(location.search).get('aelita_test') === '1';
      if (token !== drafts.token()) {
        if (buttonEl) { buttonEl.disabled = false; buttonEl.textContent = originalText; }
        return;
      }
      var attemptId;
      if (['gift','concierge','program'].includes(product)) {
        attemptId = giftAttempt();
        returnUrl.searchParams.set('checkout_ref', attemptId);
        saveFormDraft();
      }
      var res = await fetch(CREATE_PAYMENT_URL, {
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
          ? AbortSignal.timeout(40000) : undefined,
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ product: product, name: name, email: email, phone: phoneRaw, amount: amount, show: show, comment: comment, return_url: returnUrl.toString(), yandex_client_id: yandexClientId, test: isTest, gift_code: giftCode || undefined, lang: LANG /* З-11 этап 5, ч. 4 (pack-v479) */, gift_to: giftTo, gift_message: giftMessage, gift_recipient_email: giftRecipient, gift_attempt_id: product === 'gift' ? attemptId : undefined, checkout_attempt_id: product !== 'gift' ? attemptId : undefined }),
      });
      if (token !== drafts.token()) {
        if (buttonEl) { buttonEl.disabled = false; buttonEl.textContent = originalText; }
        return;
      }
      if (res.status === 401) {
        if (isGuestCheckout) {
          // program не требует токена вообще — 401 здесь означает
          // что-то другое (например, случайно протухший токен из
          // localStorage помешал), не «нужно войти». Ведём себя как
          // при обычной ошибке оплаты, не отправляем на /account —

          // это гостевой сценарий, у него нет /account-предыстории.
          showPayMsg(msgElId, t.failed);
        } else {
          // Токен был, но сервер его не принял (истёк/подделан/аккаунт
          // удалён) — с точки зрения человека это то же самое «нужно
          // войти», а не общая ошибка оплаты. Форму тоже сохраняем —
          // это могло случиться посреди заполнения длинной анкеты.
          goToLogin();
          try { localStorage.removeItem(drafts.TOKEN_KEY); } catch (e) {}
        }
        return;
      }
      var data = await res.json();
      if (data && (data.error === 'test_shop_unavailable' || data.error === 'bad_test_flag')) {
        if (token === drafts.token()) showPayMsg(msgElId, t.testUnavailable);
        if (buttonEl) { buttonEl.disabled = false; buttonEl.textContent = originalText; }
        return;
      }
      if ((res.status >= 500 && data?.error !== 'gift_recipient_unavailable') || data?.error === 'checkout_pending') {
        throw new Error('Unconfirmed gift payment');
      }
      if (token !== drafts.token()) {
        if (buttonEl) { buttonEl.disabled = false; buttonEl.textContent = originalText; }
        return;
      }
      // З-5 Б: карта покрыла всю сумму — платить нечего, заказ уже
      // выдан сервером. Ведём на тот же экран «Спасибо», что и после ЮKassa.
      if (res.ok && data && data.zero_amount && data.order_id && data.redirect_url) {
        rememberPayment('gift-' + data.order_id, returnUrl);
        location.href = data.redirect_url;
        return;
      }
      if (data && (data.error === 'gift_code_invalid' || data.error === 'gift_card_changed' || data.error === 'gift_not_applicable')) {
        var gmsg = data.error === 'gift_card_changed' ? GIFT_TEXT.changed
          : data.error === 'gift_not_applicable' ? GIFT_TEXT.not_applicable
          : (GIFT_TEXT[data.reason] || GIFT_TEXT.not_found);
        if (giftEl) showFieldError(giftEl, gmsg);
        showPayMsg(msgElId, gmsg);
        if (buttonEl) { buttonEl.disabled = false; buttonEl.textContent = originalText; }
        return;
      }
      if (res.ok && data && data.payment_id && data.confirmation_url) {
        // pack-v246: сохраняем черновик и перед уходом на ЮKassa, не
        // только перед уходом на /account (goToLogin). Человек часто
        // возвращается со страницы оплаты кнопкой «назад» — передумал,
        // не хватило денег на карте, ошибся реквизитами — и раньше
        // попадал на ПУСТУЮ форму, хотя только что её заполнил
        // (у book-concierge это 9 полей, включая длинные текстовые).
        // restoreFormDraft() уже вызывается при каждой загрузке
        // страницы, так что достаточно просто сохранить здесь.
        saveFormDraft();
        rememberPayment(data.payment_id, returnUrl);
        location.href = data.confirmation_url;
        return; // уходим со страницы — не нужно возвращать кнопку в исходное состояние
      }
      // Сервер — окончательный источник истины по валидации (см.
      // Shared/lib/validate.js) — клиентская проверка выше в норме уже
      // отсекла bad_name/bad_email/bad_phone, но если сервер всё же
      // вернул один из этих кодов (например, другая, более старая
      // версия страницы без обновлённой проверки), подсвечиваем то же
      // поле, а не молчим общей фразой.
      if (data && (data.error === 'bad_gift_recipient' || data.error === 'gift_recipient_unavailable')) {
        recipientError(msgElId, data.error === 'bad_gift_recipient'
          ? (LANG === 'en' ? 'Check the recipient email address.' : 'Проверьте электронную почту получателя.')
          : (LANG === 'en' ? 'Delivery to another address is currently unavailable.' : 'Отправка на другой адрес пока недоступна.'));
        if (buttonEl) { buttonEl.disabled = false; buttonEl.textContent = originalText; }
        return;
      }
      if (data && data.error === 'bad_email') { showFieldError(emailEl, t.badEmail); showPayMsg(msgElId, t.badEmail); }
      else if (data && data.error === 'bad_phone') { showFieldError(phoneEl, t.badPhone); showPayMsg(msgElId, t.badPhone); }
      else if (data && data.error === 'bad_name') { showFieldError(nameEl, t.badName); showPayMsg(msgElId, t.badName); }
      else showPayMsg(msgElId, t.failed);
    } catch (e) {
      if (token !== drafts.token()) return;
      showPayMsg(msgElId, LANG === 'en'
        ? 'No confirmation received. If you were charged, do not pay again. Check your email or contact us. Otherwise, retry in this tab with the same details.'
        : 'Подтверждение не пришло. Если деньги списались, не платите повторно. Проверьте почту или напишите нам. Если списания нет, повторите попытку в этой вкладке с теми же данными.');
    }
    if (buttonEl) { buttonEl.disabled = false; buttonEl.textContent = originalText; }
  };
})();
