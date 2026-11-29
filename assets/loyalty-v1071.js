(function () {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const t = (ru, english) => en ? english : ru;
  const $ = id => document.getElementById(id);
  const supportUrl = (en ? '/en' : '') + '/contacts/';
  const locale = en ? 'en-GB' : 'ru-RU';
  const errors = {
    email_unverified: t('Подтвердите почту в AELITA ID.', 'Verify your email in AELITA ID.'),
    auth_required: t('Войдите в AELITA ID.', 'Sign in to AELITA ID.'),
    cinema_plan_changed: t('Условия изменились. Обновите раздел и проверьте их снова.', 'The terms have changed. Refresh and review them again.'),
    bad_phone: t('Проверьте номер телефона.', 'Check the phone number.'),
    bad_name: t('Укажите имя и фамилию.', 'Enter your first and last name.'),
    cinema_terms_required: t('Подтвердите условия покупки и согласие на обработку данных.', 'Accept the terms of sale and the data processing consent.')
  };
  const unavailable = t('Сейчас не удалось загрузить данные. Попробуйте ещё раз.', 'Unable to load the details. Try again.');
  const offerNames = {
    birthday: t('День рождения · −20%', 'Birthday · 20% off'),
    pension: t('Пенсионная скидка · −15%', 'Pensioner discount · 15% off'),
    visit: t('Билет за посещения', 'Visit reward ticket'),
    cinema: t('Билет по киноабонементу', 'Use film pass')
  };
  const date = value => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Europe/Moscow' }).format(new Date(value));
  const price = kop => new Intl.NumberFormat(locale, { style: 'currency', currency: 'RUB' }).format(kop / 100);

  function node(tag, content, css) {
    const el = document.createElement(tag);
    if (content) el.textContent = content;
    if (css) el.className = css;
    return el;
  }
  function link(href, label) {
    const a = node('a', label);
    a.href = href;
    return a;
  }
  function action(label, fn) {
    const button = node('button', label, 'loyalty-action');
    button.type = 'button';
    button.addEventListener('click', fn);
    return button;
  }

  function paymentForm(plan, owner) {
    const form = node('form', '', 'loyalty-form');
    const label = (caption, input) => {
      const el = node('label');
      el.append(node('span', caption), input);
      return el;
    };
    const name = node('input'), phone = node('input');
    const terms = node('input'), consent = node('input'), status = node('p');
    name.autocomplete = 'name';
    phone.type = 'tel';
    phone.autocomplete = 'tel';
    name.required = phone.required = true;
    name.value = owner?.name || '';
    phone.value = owner?.phone || '';
    terms.type = consent.type = 'checkbox';
    terms.required = consent.required = true;
    const accept = label(t('Принимаю условия абонемента', 'I accept the pass terms'), terms);
    const dataConsent = label(t('Даю согласие на обработку персональных данных', 'I consent to personal data processing'), consent);
    accept.className = dataConsent.className = 'loyalty-check';
    const submit = node('button', t('Оплатить ', 'Pay ') + price(plan.priceKop), 'loyalty-action');
    submit.type = 'submit';
    status.setAttribute('role', 'status');
    form.append(node('p', t(
      `${plan.visits} посещений · ${plan.validDays} дн. с даты оплаты`,
      `${plan.visits} visits · ${plan.validDays} days from payment`
    )), link(plan.termsUrl, t('Условия абонемента', 'Pass terms')),
    label(t('Имя и фамилия', 'First and last name'), name),
    label(t('Телефон', 'Phone'), phone), accept,
    link((en ? '/en' : '') + '/consent/', t('Согласие на обработку данных', 'Personal data consent')),
    dataConsent, submit, status);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      status.textContent = t('Готовим оплату…', 'Preparing payment…');
      const result = await window.AELITA_account.buyCinemaPass({
        name: name.value.trim(), phone: phone.value.trim(), cinema_version: plan.version,
        cinema_terms_accepted: terms.checked, pd_consent: consent.checked, lang: en ? 'en' : 'ru',
        return_url: new URL(location.pathname + '?loyalty=1#ticket-loyalty', location.origin).href
      });
      if (result.confirmation_url) {
        try {
          const url = new URL(result.confirmation_url);
          if (url.protocol === 'https:' && /(^|\.)(yoomoney|yookassa)\.ru$/.test(url.hostname) && !url.username && !url.password) {
            location.assign(url.href);
            return;
          }
        } catch (_) {}
      }
      status.textContent = errors[result.error] || t('Оплату не удалось открыть. Попробуйте позже.', 'Unable to open payment. Try again later.');
      submit.disabled = false;
    });
    return form;
  }

  async function renderAccount() {
    const root = $('account-loyalty-content');
    root.replaceChildren(node('p', t('Загружаем…', 'Loading…')));
    const result = await window.AELITA_account.loyalty();
    if (result.error) {
      root.replaceChildren(node('p', errors[result.error] || unavailable), action(t('Обновить', 'Refresh'), renderAccount));
      return;
    }
    const visits = node('p', t(
      `Платных посещений: ${result.visits}. Следующий билет за посещения — после ${result.nextRewardAt}.`,
      `Paid visits: ${result.visits}. Next reward ticket at ${result.nextRewardAt} visits.`
    ));
    const support = node('p');
    support.append(link(supportUrl, t('Подтвердить право на пенсионную скидку', 'Verify pensioner eligibility')));
    root.replaceChildren(visits);
    if (!result.pensionerVerified) root.append(support);
    if (result.available.length) {
      const list = node('ul', '', 'loyalty-offers');
      for (const offer of result.available) {
        const row = node('li');
        const label = offerNames[offer.kind];
        const detail = offer.validUntil ? ' · ' + t('до ', 'until ') + date(offer.validUntil) : '';
        row.append(node('span', label + detail));
        if (navigator.clipboard?.writeText) {
          row.append(action(t('Скопировать код', 'Copy code'), async event => {
            try {
              await navigator.clipboard.writeText(offer.code);
              event.target.textContent = t('Скопировано', 'Copied');
            } catch (_) { event.target.replaceWith(node('code', offer.code)); }
          }));
        } else { row.append(node('code', offer.code)); }
        list.append(row);
      }
      root.append(list);
    }
    for (const pass of result.passes) {
      root.append(node('p', t(
        `Киноабонемент · осталось ${pass.remaining} из ${pass.visits} · до ${date(pass.validUntil)}`,
        `Film pass · ${pass.remaining} of ${pass.visits} left · until ${date(pass.validUntil)}`
      )));
    }
    if (result.cinema) {
      const purchase = node('details', '', 'loyalty-purchase');
      purchase.append(node('summary', t('Купить киноабонемент', 'Buy a film pass') + ' · ' + price(result.cinema.priceKop)));
      let opened = false;
      purchase.addEventListener('toggle', async () => {
        if (!purchase.open || opened) return;
        opened = true;
        purchase.append(paymentForm(result.cinema, await window.AELITA_account.me()));
      });
      root.append(purchase);
    }
    root.append(link((en ? '/en' : '') + '/tickets/', t('Выбрать событие', 'Choose an event')));
  }

  const panel = $('ticket-loyalty');
  if (panel) {
    let loaded = false;
    panel.addEventListener('toggle', () => {
      if (!panel.open || loaded) return;
      loaded = true;
      renderAccount();
    });
    if (new URLSearchParams(location.search).get('loyalty') === '1') panel.open = true;
  }

  const checkout = $('checkout-loyalty');
  if (checkout) {
    const pushkin = $('pushkin-checkout');
    const showId = new URLSearchParams(location.search).get('performance');
    if (showId) {
      fetch('https://api.aelita-production.ru/tickets/performances-list?pushkin_for=' + encodeURIComponent(showId), { cache: 'no-store' })
        .then(r => r.ok ? r.json() : null).then(data => {
          if (data?.url) {
            const url = new URL(data.url);
            if (url.protocol === 'https:' && ['www.culture.ru', 'culture.ru'].includes(url.host)) {
              pushkin.href = url.href;
              pushkin.hidden = false;
            }
          }
        }).catch(() => {});
    }
    const options = $('checkout-loyalty-options');
    let request = 0;
    checkout.addEventListener('toggle', async () => {
      if (!checkout.open) return;
      const seq = ++request;
      options.replaceChildren(node('p', t('Загружаем…', 'Loading…')));
      const token = accountToken();
      if (!token) {
        options.replaceChildren(node('p', errors.auth_required));
        return;
      }
      try {
        const r = await apiFetch(API_BASE + '/my-orders?loyalty=1&for_performance=' + encodeURIComponent(showId || ''), {
          headers: { Authorization: 'Bearer ' + token }, cache: 'no-store'
        });
        const result = await r.json();
        if (seq !== request || token !== accountToken() || !checkout.open) return;
        options.replaceChildren();
        if (!r.ok || !result.available.length) {
          options.append(node('p', r.ok ? t('Для этого показа пока нет доступных скидок в вашем кабинете.', 'You have no available benefits for this event.') : (errors[result.error] || unavailable)));
          return;
        }
        for (const offer of result.available) {
          options.append(action(offerNames[offer.kind], () => {
            if (token !== accountToken()) return;
            $('promo-row').hidden = false;
            $('promo-toggle').setAttribute('aria-expanded', 'true');
            $('promo-input').value = offer.code;
            applyPromo();
          }));
        }
      } catch (_) { if (seq === request) options.replaceChildren(node('p', unavailable)); }
    });
  }
})();
