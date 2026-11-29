(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const panel = $('loyalty-admin').querySelector('details');
  const customer = $('loyalty-customer-fields');
  const settings = $('loyalty-policy-fields');
  const endpoint = 'https://api.aelita-production.ru/admin/performance-action';
  const messages = {
    support_owner_required: 'Войдите с правами владельца, чтобы менять эти настройки.',
    not_authenticated: 'Сессия завершилась. Войдите в админку снова.',
    not_found: 'Аккаунт с такой почтой не найден.',
    bad_email: 'Проверьте адрес почты.',
    bad_birthday: 'Укажите действительную дату рождения.',
    support_reference_required: 'Укажите номер обращения, например SUP-123.',
    bad_pushkin_url: 'Нужна ссылка на карточку одобренного события на Культура.РФ.',
    bad_pushkin_event: 'Проверьте ID показов для Пушкинской карты.',
    bad_cinema_events: 'Проверьте ID платных показов собственной кассы.',
    bad_cinema_terms: 'Проверьте цену, число посещений, срок и страницу условий.',
    loyalty_policy_changed: 'Настройки уже изменились. Откройте раздел заново и проверьте их.'
  };
  const status = (id, value) => { $(id).textContent = value; };
  const errorText = error => messages[error.message] || 'Не удалось выполнить действие. Попробуйте ещё раз.';
  const email = () => $('loyalty-email').value.trim().toLowerCase();
  const rows = value => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  let target = null;
  let saved = null;

  async function send(body) {
    const token = localStorage.getItem('aelita_admin_token');
    if (!token) throw new Error('not_authenticated');
    const response = await fetch(endpoint, {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body)
    });
    const result = await response.json();
    if (token !== localStorage.getItem('aelita_admin_token')) throw new Error('not_authenticated');
    if (!response.ok) throw new Error(result.error);
    return result;
  }

  $('loyalty-email').addEventListener('input', () => {
    target = null;
    customer.disabled = true;
    $('loyalty-birthday').value = '';
    $('loyalty-pension').checked = false;
    $('loyalty-ref').value = '';
    status('loyalty-customer-status', '');
  });
  $('loyalty-find').addEventListener('click', async () => {
    if (!$('loyalty-email').reportValidity()) return;
    const expected = email();
    const button = $('loyalty-find');
    button.disabled = customer.disabled = true;
    status('loyalty-customer-status', 'Ищем аккаунт…');
    try {
      const found = await send({ action: 'loyalty_customer', email: expected });
      if (email() !== expected) return;
      target = { email: expected, ...found };
      $('loyalty-birthday').value = found.birthday;
      $('loyalty-pension').checked = found.pensionerVerified;
      customer.disabled = false;
      status('loyalty-customer-status', 'Аккаунт найден.');
    } catch (error) {
      if (email() === expected) status('loyalty-customer-status', errorText(error));
    } finally { button.disabled = false; }
  });
  $('loyalty-customer-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!target || target.email !== email()) return;
    const expected = target.email;
    const body = { action: 'loyalty_update_customer', email: expected, supportRef: $('loyalty-ref').value };
    if ($('loyalty-birthday').value !== target.birthday) body.birthday = $('loyalty-birthday').value;
    if ($('loyalty-pension').checked !== target.pensionerVerified) body.pensionerVerified = $('loyalty-pension').checked;
    if (Object.keys(body).length === 3) {
      status('loyalty-customer-status', 'Измените дату рождения или статус льготы.');
      return;
    }
    customer.disabled = true;
    try {
      const updated = await send(body);
      if (email() !== expected) return;
      target = { email: expected, ...updated };
      $('loyalty-ref').value = '';
      status('loyalty-customer-status', 'Изменения сохранены.');
    } catch (error) {
      if (email() === expected) status('loyalty-customer-status', errorText(error));
    } finally { customer.disabled = email() !== expected; }
  });

  panel.addEventListener('toggle', async () => {
    if (!panel.open || !settings.disabled) return;
    try {
      saved = await send({ action: 'loyalty_settings' });
      const plan = saved.cinema;
      $('loyalty-price').value = plan ? plan.priceKop / 100 : '';
      $('loyalty-visits').value = plan?.visits ?? '';
      $('loyalty-days').value = plan?.validDays ?? '';
      $('loyalty-terms').value = plan?.termsUrl ?? '';
      $('loyalty-cinema-enabled').checked = plan?.enabled === true;
      $('loyalty-cinema-events').value = saved.cinemaEvents.join('\n');
      $('loyalty-pushkin').value = saved.pushkin.map(r => r.performanceId + ' ' + r.url).join('\n');
      settings.disabled = false;
      status('loyalty-policy-status', '');
    } catch (error) { status('loyalty-policy-status', errorText(error)); }
  });
  $('loyalty-policy-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!saved || settings.disabled) return;
    const price = $('loyalty-price').value;
    const visits = $('loyalty-visits').value;
    const days = $('loyalty-days').value;
    const termsUrl = $('loyalty-terms').value.trim();
    const enabled = $('loyalty-cinema-enabled').checked;
    const cinema = price || visits || days || termsUrl || enabled
      ? { priceKop: Math.round(Number(price) * 100), visits: Number(visits), validDays: Number(days), termsUrl, enabled }
      : null;
    const pushkin = rows($('loyalty-pushkin').value).map(line => {
      const [performanceId, url] = line.split(/\s+/);
      return { performanceId, url };
    });
    settings.disabled = true;
    try {
      saved = await send({
        action: 'loyalty_save_settings', expectedVersion: saved.version, cinema,
        cinemaEvents: rows($('loyalty-cinema-events').value), pushkin
      });
      settings.disabled = false;
      status('loyalty-policy-status', 'Настройки сохранены.');
    } catch (error) {
      settings.disabled = error.message === 'loyalty_policy_changed';
      status('loyalty-policy-status', errorText(error));
    }
  });
})();
