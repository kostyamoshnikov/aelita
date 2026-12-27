(function () {
  'use strict';

  const endpoint = 'https://api.aelita-production.ru/admin/site-edit';
  const $ = id => document.getElementById('social-' + id);
  const channels = [
    { id: 'telegram', label: 'Telegram', field: 'textTg', target: 'tg' },
    { id: 'vk', label: 'ВКонтакте', field: 'textVk', target: 'vk' },
    { id: 'instagram', label: 'Instagram', field: 'textIg', target: 'ig' }
  ];
  const mediaHosts = new Set(['youtube.com', 'youtu.be', 'rutube.ru', 'vimeo.com', 'tiktok.com',
    'vm.tiktok.com', 'vt.tiktok.com', 'vk.com', 'vk.ru', 'vkvideo.ru', 'instagram.com', 'dzen.ru', 'ok.ru']);
  const companySocialProject = 'Аэлита Продакшен · Соцсети';
  const fieldIds = { project: 'project', label: 'label', localTime: 'date', mode: 'mode', textTg: 'telegram',
    textVk: 'vk', textIg: 'instagram', photoUrl: 'photo', linkText: 'link-text', linkUrl: 'link-url' };
  const messages = {
    social_scope_only: 'Это действие выполняет администратор проекта.',
    social_project_forbidden: 'Запись или проект вне вашего доступа. Откройте назначенный проект.',
    social_preparation_only: 'Сохраните публикацию с подтверждением администратора.',
    social_owner_required: 'Подключать соцсети может владелец админки.',
    social_links_unavailable: 'Хранилище подключений пока недоступно.',
    bad_social_destination: 'Проверьте имя канала или числовой ID.',
    bad_social_token: 'Проверьте, что токен скопирован целиком.',
    crew_connect_timeout:'Пока нет связи с CREW. Проверьте связь ещё раз.',
    social_provider_unavailable: 'Площадка не ответила. Попробуйте ещё раз.',
    social_provider_denied: 'Площадка отклонила доступ. Проверьте токен, аккаунт и право публикации.',
    social_link_changed: 'Подключение уже изменилось. Повторите действие с актуальными настройками.',
    social_link_disconnected: 'Площадка отключена. Подключите её снова или уберите текст для этой площадки.',
    social_link_missing: 'Для одной из выбранных площадок ещё нет подключения. Откройте «Подключить соцсети» или уберите текст для этой площадки.',
    social_vk_photo_access: 'У токена ВКонтакте нет доступа к фотографиям. Обновите токен или уберите фото.',
    social_sender_not_ready: 'Таймер отправителя ещё не подтвердил готовность. Проверьте строку статуса в очереди.',
    social_sender_link_waiting: 'Отправитель ещё не проверил это подключение. Подождите до следующего запуска таймера и нажмите «Запланировать» снова.',
    social_sender_link_unreadable: 'Отправитель не может прочитать сохранённый токен. Подключение нужно проверить до планирования.',
    not_authenticated: 'Войдите в админку снова.',
    social_not_configured: 'Очередь AELITA CREW ещё не подключена к админке.',
    crew_upgrade_required: 'Для доступа к очереди нужно обновить веб-приложение AELITA CREW.',
    invalid_project: 'Модуль публикаций у проекта выключен или проект в архиве.',
    bad_project: 'Выберите проект.', bad_label: 'Введите название для очереди.',
    bad_schedule: 'Проверьте дату и время по Москве.', schedule_passed: 'Укажите время в будущем.',
    bad_telegram: 'Сократите текст для Telegram. С фото доступно до 1 024 символов, без фото — до 4 096.',
    bad_vk: 'Проверьте длину текста ВКонтакте.', bad_instagram: 'В подписи Instagram доступно до 2 200 символов.',
    no_text: 'Введите текст хотя бы для одной площадки.',
    bad_photo: 'Укажите публичную HTTPS-ссылку на фото.', instagram_photo_required: 'Для Instagram нужна публичная ссылка на фото.',
    bad_link: 'Укажите HTTPS-адрес и фразу, которая встречается в тексте Telegram ровно один раз.',
    destination_changed: 'У проекта изменился адрес публикации. Откройте предпросмотр снова.',
    preview_required: 'Откройте свежий предпросмотр и проверьте данные.',
    post_conflict: 'Запись уже изменилась. Сверьтесь с очередью.',
    campaign_source_changed: 'Событие изменилось или к дате публикации уже начнётся. Обновите черновик по каталогу или снимите привязку.',
    crew_catalog_unavailable: 'Каталог событий пока недоступен. Попробуйте повторить проверку.',
    post_locked: 'Время публикации наступило или запись уже отправлена. Обновите очередь.',
    crew_store_invalid: 'Хранилище очереди недоступно.',
    crew_store_busy: 'Очередь занята. Попробуйте ещё раз.'
  };
  const time = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow' });
  const moscowDay = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Europe/Moscow' });
  const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const dayName = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full', timeZone: 'UTC' });
  const queueViews = { queue: 'В очереди', review: 'Требуют сверки', history: 'История', all: 'Все публикации' };
  const workspaceKey = 'aelita.smm.workspace.v1';
  const workspaceAge = 7 * 86400000;
  let preparationOnly = false, workspaceLoaded = false, savedDraft = false;
  let draftId = '', review = null, projects = [], listRequest = 0, queuePage = 1;
  let calendarDate = moscowDay.format(), calendarRequest = 0, calendarPosts = null;
  let senderStatusRequest = 0, senderStatusTimer = 0;
  let connectionProjects = [], connectionBusy = false, connectionVersion = '';
  let dirty = false, busy = false, editing = null, aiChannel = '', aiDraftId = '', campaignSources = {};

  function token() {
    try { return window.AelitaStaffSession?.read()?.adminToken || localStorage.getItem('aelita_admin_token') || ''; }
    catch (_) { return ''; }
  }

  function node(tag, text, css) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    if (css) element.className = css;
    return element;
  }

  function status(id, text, error = false) {
    $(id).textContent = text;
    $(id).classList.toggle('ed-error', error);
  }

  function actionError(id, message) {
    status(id, message, true);
    $(id).focus();
  }

  function errorMessage(error) {
    return messages[error.code] || 'Очередь AELITA CREW временно недоступна. Попробуйте обновить раздел.';
  }

  async function api(body) {
    if (!activeToken || token() !== activeToken) throw { code: 'not_authenticated' };
    const connectionRequest = body.action.startsWith('social_connection_');
    const response = await fetch(endpoint, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(25000),
      ...(connectionRequest ? { redirect:'error', credentials:'omit', referrerPolicy:'no-referrer' } : {}),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + activeToken }, body: JSON.stringify(body) });
    const data = await response.json();
    if (activeToken !== token()) throw { code: 'not_authenticated' };
    if (!response.ok || data.error) throw { code: data.error };
    return data;
  }

  function setBusy(value) {
    busy = value;
    $('fields').disabled = value;
    $('project').disabled = value || !!editing;
    $('preview').disabled = value || !projects.length;
    $('schedule').disabled = value;
    $('review-close').disabled = value;
    $('edit-close').disabled = value;
  }

  function date(value) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? time.format(parsed) + ' МСК' : 'Время не задано';
  }

  function mode(value) {
    return value === 'auto' ? 'Автоматически' : 'Подтверждение в админке';
  }

  function snapshot() {
    const values = Object.fromEntries(Object.entries(fieldIds).map(([key,id]) => [key, $(id).value]));
    const sources = Object.fromEntries(channels.filter(channel => values[channel.field].trim() && campaignSources[channel.id])
      .map(channel => [channel.id,campaignSources[channel.id]]));
    return { id: draftId, ...(editing ? { revision: editing.revision } : {}), ...values,
      ...(Object.keys(sources).length ? { sources } : {}) };
  }

  function readMediaCard(value) {
    const text = value.replace(/\r\n?/g, '\n').trim();
    const parts = text.split(/\n[ \t]*\n+/).map(part => part.trim());
    const last = parts.pop();
    if (!parts[0] || !/^https:\/\/\S+$/i.test(last)) {
      throw Error('Вставьте подпись целиком. После текста должна идти ссылка на видео.');
    }
    let url;
    try { url = new URL(last); } catch (_) { throw Error('Проверьте адрес видео.'); }
    const host = url.hostname.replace(/^(?:www\.|m\.)/, '');
    if (!mediaHosts.has(host) || url.username || url.password || url.port || url.pathname === '/') {
      throw Error('Укажите прямую HTTPS-ссылку на видео с поддерживаемой площадки.');
    }
    let videoId = '';
    if (host === 'youtu.be') videoId = url.pathname.slice(1);
    if (host === 'youtube.com') {
      videoId = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)\/?$/)?.[1];
    }
    const source = /^[\w-]{11}$/.test(videoId || '') ? 'https://www.youtube.com/watch?v=' + videoId : url.href;
    const label = parts[0].replace(/\s+/g, ' ').slice(0, 100).replace(/[\ud800-\udbff]$/, '').trim();
    return { label, text: [...parts, source].join('\n\n') };
  }

  function workspaceScope() {
    const session = window.AelitaStaffSession?.read();
    const project = $('project').value;
    if (!preparationOnly || !project || session?.adminToken !== activeToken ||
        typeof session?.user?.id !== 'string') return null;
    return {owner:session.user.id, project};
  }

  function clearWorkspace() {
    try { window.sessionStorage.removeItem(workspaceKey); } catch (_) { /* Storage may be unavailable. */ }
  }

  function showLocalState(manualText = $('manual-text').value) {
    $('local-draft-note').hidden = !preparationOnly || !dirty;
    $('local-manual-note').hidden = !preparationOnly || !manualText;
    $('discard-local').hidden = !preparationOnly || !dirty || !!editing;
    const message = savedDraft ? 'Черновик сохранён в этой вкладке. Его можно открыть после обновления страницы.'
      : 'Черновик сейчас доступен только в открытой форме.';
    $('local-draft-note').textContent = message;
    $('local-manual-note').textContent = message;
  }

  function persistWorkspace() {
    const scope = workspaceScope();
    if (!scope) return;
    const manualText = $('manual-text').value;
    try {
      window.sessionStorage.setItem(workspaceKey, JSON.stringify({version:1, ...scope, savedAt:Date.now(),
        date:calendarDate, platform:$('calendar-platform').value, post:dirty ? snapshot() : null, manualText}));
      savedDraft = true;
    } catch (_) { savedDraft = false; }
    showLocalState(manualText);
  }

  function restoreWorkspace() {
    const scope = workspaceScope();
    if (!scope) return;
    let record;
    try { record = JSON.parse(window.sessionStorage.getItem(workspaceKey)); } catch (_) { return; }
    if (!record) return;
    const age = Date.now() - record.savedAt;
    if (record.version !== 1 || record.owner !== scope.owner || record.project !== scope.project ||
        !Number.isFinite(age) || age < 0 || age > workspaceAge) {
      clearWorkspace();
      return;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(record.date) && Number.isFinite(Date.parse(record.date))) calendarDate = record.date;
    if (channels.some(channel => channel.id === record.platform)) $('calendar-platform').value = record.platform;
    if (typeof record.manualText === 'string') $('manual-text').value = record.manualText;
    const post = record.post;
    if (post?.project === scope.project && /^web-[0-9a-f-]{36}$/i.test(post.id)) {
      draftId = post.id;
      for (const [key,id] of Object.entries(fieldIds)) {
        if (!['project','mode'].includes(key) && typeof post[key] === 'string') $(id).value = post[key];
      }
      if (typeof post.revision === 'string' && /^[A-Za-z0-9_-]{43}$/.test(post.revision)) {
        editing = {revision:post.revision};
        $('form-title').textContent = 'Редактирование публикации';
        $('edit-close').hidden = false;
        $('project').disabled = true;
      }
      campaignSources = post.sources && typeof post.sources === 'object' ? {...post.sources} : {};
      showSourceBindings();
      dirty = true;
    }
    savedDraft = true;
    showLocalState();
  }

  function showSourceBindings() {
    const bar = $('campaign-sources');
    const linked = channels.filter(channel=>campaignSources[channel.id]);
    bar.hidden = !linked.length;
    bar.replaceChildren(...linked.map(channel => queueButton('Снять привязку · ' + channel.label, () => {
      delete campaignSources[channel.id];
      dirty = true;
      closeReview();
      showSourceBindings();
      persistWorkspace();
    })));
    if (linked.length) bar.prepend(node('p','Проверка события по каталогу включена для выбранных площадок.','ed-note'));
  }

  function closeReview() {
    review = null;
    $('review').hidden = true;
    $('review-body').replaceChildren();
    status('review-status', '');
  }

  function renderReview(data) {
    const { post, targets } = data;
    const rows = [node('p', [data.projectName, date(post.scheduledAt), mode(post.mode)].join(' · '))];
    for (const channel of channels) {
      if (!post[channel.field]) continue;
      const area = node('article', null, 'social-copy');
      area.append(node('h3', channel.label), node('p', targets[channel.target] || 'Аккаунт по умолчанию в AELITA CREW'), node('pre', post[channel.field]));
      rows.push(area);
    }
    if (post.photoUrl) rows.push(node('p', 'Фото · ' + post.photoUrl));
    if (post.linkUrl) rows.push(node('p', 'Ссылка Telegram · «' + post.linkText + '» → ' + post.linkUrl));
    $('review-body').replaceChildren(...rows);
    $('schedule').textContent = editing ? 'Сохранить изменения' : preparationOnly ? 'Передать на подтверждение' : 'Запланировать публикацию';
    $('review').hidden = false;
    $('review').focus();
  }

  function resetDraft() {
    const project = $('project').value;
    $('form').reset();
    if ($('media-card-status')) status('media-card-status', '');
    if (preparationOnly) $('mode').value = 'manual';
    $('project').value = project;
    $('project').disabled = busy;
    $('form-title').textContent = 'Новая публикация';
    $('edit-close').hidden = true;
    draftId = 'web-' + crypto.randomUUID();
    editing = null;
    dirty = false;
    campaignSources = {};
    showSourceBindings();
    aiDraftId = '';
    closeReview();
    $('ai-result').replaceChildren();
    showLocalState();
  }

  function fillPost(post, copy = false) {
    if (busy || (dirty && !window.confirm('Заменить текущий черновик текстом из очереди?'))) return;
    resetDraft();
    const p = post.platforms;
    if (!copy) {
      editing = { revision: post.revision };
      draftId = post.id;
      $('form-title').textContent = 'Редактирование публикации';
      $('edit-close').hidden = false;
      $('project').disabled = true;
      $('date').value = new Date(Date.parse(post.scheduledAt) + 3 * 3600_000).toISOString().slice(0, 16);
    }
    $('label').value = post.label;
    $('mode').value = preparationOnly ? 'manual' : post.mode;
    for (const channel of channels) $(channel.id).value = p[channel.id]?.text || '';
    $('photo').value = (p.telegram || p.vk || p.instagram)?.photoUrl || '';
    $('link-text').value = p.telegram?.linkText || '';
    $('link-url').value = p.telegram?.linkUrl || '';
    campaignSources = { ...(post.sources || {}) };
    showSourceBindings();
    dirty = copy;
    persistWorkspace();
    status('form-status', copy ? 'Тексты скопированы в новый черновик. Выберите для него дату.' : 'После правок откройте новый предпросмотр.');
    $('label').focus();
  }

  function queueButton(label, run) {
    const button = node('button', label, 'ed-quiet');
    button.type = 'button';
    button.addEventListener('click', () => run(button));
    return button;
  }

  async function queueChange(button, payload, success = '') {
    const messageId = button.closest('#social-calendar-posts') ? 'calendar-action-status' : 'queue-status';
    if (messageId === 'calendar-action-status') status(messageId, '');
    button.disabled = true;
    const project = $('project').value;
    try {
      await api(payload);
      if (project === $('project').value) {
        loadCalendar();
        await loadQueue();
        if (success && project === $('project').value) status(messageId === 'calendar-action-status' ? messageId : 'status', success);
      }
    }
    catch (error) { if (project === $('project').value) status(messageId, errorMessage(error), true); }
    finally { button.disabled = false; }
  }

  function deliveryRow(post, channel) {
    const slot = post.delivery?.channels?.[channel.id];
    const state = post.publishedAt?.[channel.id] ? 'Опубликовано' : {
      sending: 'Идёт отправка', review: 'Требуется сверка', ready: 'Повтор разрешён', skipped:'Отменено'
    }[slot?.state] || 'Ожидает отправки';
    const item = node('div', null, 'social-delivery');
    item.append(node('p', channel.label + ' · ' + state));
    if (slot?.url && /^https:\/\/(?:t\.me\/[a-zA-Z0-9_/-]+|vk\.com\/wall-?\d+_\d+)$/.test(slot.url)) {
      const link = node('a', 'Открыть публикацию в ' + channel.label);
      link.href = slot.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      item.append(link);
    }
    if(channel.id==='telegram'&&post.tg){
      if(post.tg.removed)item.firstChild.textContent='Telegram · Удалено';
      tgControls(item,post);
      if(slot?.state==='review'&&slot.reason!=='connection_changed')return item;
    }
    if (slot?.state === 'review' && post.status === 'pending') {
      const note = slot.reason === 'event_changed' ? 'Событие изменилось. Подготовьте новый текст по текущему каталогу.' :
        slot.reason === 'destination_unconfigured' ? 'Сначала укажите аккаунт площадки в настройках проекта или воркера.' :
        slot.reason === 'connection_changed' ? 'Подключение изменилось. Сверьте аккаунт и создайте публикацию на нужную площадку.' :
        slot.reason === 'destination_changed' ? 'Адрес проекта изменился. Сверьте настройки AELITA CREW.' :
        slot.reason === 'invalid_media' ? 'Площадке требуется фото.' : 'Проверьте площадку перед выбором действия.';
      item.append(node('p', note, 'ed-note'));
      if (preparationOnly) return item;
      const actions = node('div', null, 'ed-actions');
      if (slot.reason === 'connection_changed') {
        actions.append(queueButton('Отменить отправку сюда', button => queueChange(button,
          { action:'social_resolve', id:post.id, platform:channel.id, attempt:slot.attempt, decision:'skip' }, 'Отправка на эту площадку отменена.')));
        item.append(actions);
        return item;
      }
      function resolve(decision, button) {
        const existing = decision === 'published';
        if (!window.confirm(existing ? 'Публикация в ' + channel.label + ' уже есть и вы её проверили?' :
          'Вы проверили ' + channel.label + ' и убедились, что публикации там нет?')) return;
        const success = existing ? 'Отметка об отправке сохранена.' : post.mode === 'auto'
          ? 'Повтор для площадки разрешён. Запись подхватит таймер.'
          : 'Повтор для площадки разрешён. Если публикация уже подтверждена, её подхватит таймер.';
        queueChange(button, { action:'social_resolve', id:post.id, platform:channel.id, attempt:slot.attempt, decision }, success);
      }
      actions.append(queueButton('Отметить опубликованной', button => resolve('published', button)));
      if (!['invalid_media','event_changed'].includes(slot.reason)) actions.append(queueButton('Разрешить повтор', button => resolve('retry', button)));
      item.append(actions);
    }
    return item;
  }

  function postRow(post) {
    const li = node('li');
    const remaining = channels.filter(ch => post.platforms?.[ch.id] && !post.publishedAt?.[ch.id]);
    const needsReview = Object.values(post.delivery?.channels || {}).some(slot => slot.state === 'review');
    const state = post.tg?.removed?'Удалён':post.status === 'imported' ? 'Из прежней очереди' : post.status === 'skipped' ? 'Отменён' :
      post.status === 'published' ? 'Опубликован' : needsReview ? 'Нужна сверка' : post.awaitingApproval ? 'Ждёт подтверждения' : post.approvedAt && post.status === 'pending' ? 'Подтверждена' :
      remaining.length < channels.filter(ch => post.platforms?.[ch.id]).length ? 'Опубликован частично' : 'В очереди';
    li.append(node('h3', post.label || 'Публикация без названия'),
      node('p', [date(post.scheduledAt), mode(post.mode), state].join(' · ')));
    for (const channel of channels) {
      if (post.platforms?.[channel.id]) li.append(deliveryRow(post, channel));
    }
    if (post.delivery?.available === false) li.append(node('p', messages.post_schema_conflict, 'ed-error'));
    const texts = channels.filter(channel => post.platforms?.[channel.id]?.text);
    if (texts.length) {
      const details = node('details', null, 'social-copy');
      details.append(node('summary', 'Тексты публикации'));
      for (const channel of texts) {
        details.append(node('h4', channel.label), node('pre', post.platforms[channel.id].text));
      }
      li.append(details);
    }
    const actions = node('div', null, 'ed-actions social-queue-actions');
    if (post.editable && Date.parse(post.scheduledAt) > Date.now()) {
      actions.append(queueButton('Редактировать', () => fillPost(post)));
    }
    if (post.cancellable ?? post.editable) {
      const cancel = queueButton('Отменить публикацию', button => {
        if (!window.confirm('Отменить «' + (post.label || 'Публикация без названия') + '»?')) return;
        queueChange(button, { action: 'social_cancel', id: post.id, revision: post.revision }, 'Публикация отменена. Запись доступна в истории.');
      });
      actions.append(cancel);
    }
    if (post.awaitingApproval && !preparationOnly) actions.append(queueButton('Подтвердить отправку', button => {
      const later = Date.parse(post.scheduledAt) > Date.now() ? ' Отправка начнётся не раньше ' + date(post.scheduledAt) + '.' : '';
      if (!window.confirm('Подтвердить отправку «' + (post.label || 'Публикация без названия') + '»?' + later)) return;
      queueChange(button, { action:'social_approve', id:post.id, revision:post.revision }, 'Публикация подтверждена. Запись ждёт отправки в очереди.');
    }));
    // Copying an unresolved Telegram delivery creates a new, unrelated ID.
    const uncertain=post.tg&&post.status==='pending'&&(post.delivery?.channels?.telegram||post.id===tgId);
    if (texts.length&&!uncertain) actions.append(queueButton(post.tg?'Скопировать текст':'Скопировать в черновик', () => {
      if(!post.tg||!$('tg')||$('tg').hidden)return fillPost(post,true);
      if(pendingTg){note('Сначала сверьте статус текущей записи.',true);return}
      if(fastBusy||((t('text').value||image)&&!window.confirm('Заменить текущий текст и убрать вложение?')))return;
      editFast();image='';tgId='web-'+crypto.randomUUID();t('write').reset();t('text').value=post.platforms.telegram.text;
      t('url').value=post.tg.originalUrl||post.tg.url||'';t('utm').checked=!!post.tg.campaign;t('button').value=post.tg.button||'';t('action').open=!!post.tg.url;syncTg();
      if(post.tg.photo)note('Текст скопирован. Прикрепите фото заново.');t('text').focus();
    }));
    if (actions.childElementCount) li.append(actions);
    return li;
  }

  async function loadQueue() {
    const project = $('project').value;
    if (!project) return;
    const job = ++listRequest;
    const view = $('queue-view').value;
    status('queue-status', 'Загружаем очередь…');
    try {
      const data = await api({ action: 'social_list', project, view, page: queuePage });
      if (job !== listRequest) return;
      queuePage = data.page || 1;
      $('queue').replaceChildren(...data.posts.map(postRow));
      const entry=new URLSearchParams(location.search);
      if(entry.has('deskPost')&&entry.get('project')===project){
        const index=data.posts.findIndex(post=>String(post.id)===entry.get('deskPost'));
        const card=$('queue').children[index];
        const replace=new URL(location.href);
        for(const name of ['deskPost','deskPage','deskView'])replace.searchParams.delete(name);
        history.replaceState(history.state,'',replace);
        if(card){
          card.classList.add('aw-picked');card.tabIndex=-1;
          card.querySelectorAll('details.social-copy').forEach(el=>el.open=true);
          card.scrollIntoView({block:'center'});card.focus({preventScroll:true});
        }else{
          const warning=node('p','Запись переместилась или изменилась. Найдите публикацию в очереди проекта.','ed-note');
          $('queue').before(warning);warning.scrollIntoView({block:'center'});
        }
      }
      for (const option of $('queue-view').options) {
        const count = data.counts?.[option.value];
        option.textContent = queueViews[option.value] + (Number.isInteger(count) ? ' (' + count + ')' : '');
      }
      const last = data.pages || 1;
      $('queue-pages').hidden = last <= 1;
      $('queue-prev').disabled = queuePage <= 1;
      $('queue-next').disabled = queuePage >= last;
      $('queue-page').textContent = 'Страница ' + queuePage + ' из ' + last;
      status('queue-status', data.posts.length ? 'Публикаций в разделе: ' + data.total : 'Таких публикаций у проекта пока нет.');
    } catch (error) { if (job === listRequest) status('queue-status', errorMessage(error), true); }
  }

  function renderCalendar(restoreFocus = false) {
    const today = moscowDay.format();
    const month = calendarDate.slice(0, 7);
    const first = new Date(month + '-01T00:00:00Z');
    const [year, monthIndex] = [first.getUTCFullYear(), first.getUTCMonth()];
    const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    const dayOffset = (first.getUTCDay() + 6) % 7;
    const platform = $('calendar-platform').value;
    const byDay = new Map();
    for (const post of calendarPosts || []) {
      const scheduled = Date.parse(post.scheduledAt);
      if (!Number.isFinite(scheduled) || (platform && !post.platforms?.[platform])) continue;
      const day = moscowDay.format(scheduled);
      if (!day.startsWith(month)) continue;
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day).push(post);
    }
    $('calendar-month').textContent = monthName.format(first);
    $('calendar-date').textContent = dayName.format(new Date(calendarDate + 'T00:00:00Z'));
    const days = document.createDocumentFragment();
    for (let i = 0; i < dayOffset; i++) days.append(node('span'));
    let selectedButton;
    for (let i = 1; i <= daysInMonth; i++) {
      const day = month + '-' + String(i).padStart(2, '0');
      const count = byDay.get(day)?.length || 0;
      const button = node('button', null, 'social-calendar-day ed-quiet');
      button.type = 'button';
      button.append(node('span', String(i)));
      if (count) button.append(node('small', String(count)));
      const readableDate = dayName.format(new Date(day + 'T00:00:00Z'));
      button.setAttribute('aria-label', readableDate + (calendarPosts ? ', публикаций: ' + count : ''));
      button.setAttribute('aria-pressed', String(day === calendarDate));
      if (day === today) button.setAttribute('aria-current', 'date');
      button.addEventListener('click', () => { calendarDate = day; renderCalendar(true); persistWorkspace(); });
      if (day === calendarDate) selectedButton = button;
      days.append(button);
    }
    $('calendar-days').replaceChildren(days);
    if (restoreFocus) selectedButton?.focus();
    $('calendar-draft').hidden = !$('project').value || calendarDate < moscowDay.format();
    const selected = byDay.get(calendarDate) || [];
    selected.sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
    $('calendar-posts').replaceChildren(...selected.map(postRow));
    if (calendarPosts) status('calendar-status', selected.length ? 'Публикаций на эту дату: ' + selected.length : 'В этот день записей нет.');
  }

  function shiftCalendarMonth(offset) {
    const first = new Date(calendarDate.slice(0, 7) + '-01T00:00:00Z');
    first.setUTCMonth(first.getUTCMonth() + offset);
    calendarDate = first.toISOString().slice(0, 10);
    persistWorkspace();
    loadCalendar();
  }

  async function loadCalendar() {
    const project = $('project').value;
    const month = calendarDate.slice(0, 7);
    const job = ++calendarRequest;
    calendarPosts = null;
    $('calendar-refresh').disabled = !project;
    if (!project) {
      $('calendar-posts').replaceChildren();
      $('calendar-days').replaceChildren();
      return status('calendar-status', 'Выберите проект, чтобы увидеть публикации.');
    }
    renderCalendar();
    status('calendar-status', 'Загружаем публикации проекта…');
    try {
      const readPage = page => api({ action: 'social_list', project, view: 'all', page, month });
      const first = await readPage(1);
      if (job !== calendarRequest) return;
      const pages = first.pages || 1;
      if (first.month !== month && pages > 20) {
        return status('calendar-status', 'Для этого архива нужно обновить сервер календаря. Записи доступны в списке публикаций.', true);
      }
      const posts = new Map(first.posts.map(post => [post.id, post]));
      for (let page = 2; page <= pages; page += 4) {
        const pageCount = Math.min(4, pages - page + 1);
        const results = await Promise.all(Array.from({ length: pageCount }, (_, index) => readPage(page + index)));
        if (job !== calendarRequest) return;
        for (const result of results) {
          if (result.month !== first.month || result.total !== first.total || result.pages !== first.pages) {
            return status('calendar-status', 'Очередь изменилась. Нажмите «Обновить».', true);
          }
          for (const post of result.posts) posts.set(post.id, post);
        }
      }
      if (Number.isSafeInteger(first.total) && posts.size !== first.total) {
        return status('calendar-status', 'Очередь изменилась. Нажмите «Обновить».', true);
      }
      calendarPosts = Array.from(posts.values());
      renderCalendar();
    } catch (error) {
      if (job === calendarRequest) status('calendar-status', errorMessage(error), true);
    }
  }

  async function loadWorkerStatus() {
    clearTimeout(senderStatusTimer);
    const project = $('project').value;
    const job = ++senderStatusRequest;
    const current = () => job === senderStatusRequest && activeToken === token() && project === $('project').value;
    try {
      const { sender } = await api({ action:'social_sender_status', ...(project ? {project} : {}) });
      if (!current()) return;
      const telegram=project===companyId&&sender?.connectionStatus?.telegram==='ready';
      const health=telegram?healthLine(sender.telegramHealth):null;
      if(project===companyId&&t('health')&&!telegram)t('health').textContent='Планировщик ещё не подтвердил подключение.';
      const checkedTime = Date.parse(sender?.checkedAt);
      if (!Number.isFinite(checkedTime)) {
        status('worker-status', 'Первый запуск отправителя ещё не зарегистрирован. Записи сохраняются в очереди.');
        return;
      }
      const checked = date(sender.checkedAt);
      const age = Date.now() - checkedTime;
      if (age < 0 || age >= 5 * 60_000) {
        if(project===companyId&&t('health')){
          t('health').textContent='Таймер давно не проверял очередь. '+(health?.label||'Проверьте связь.');
          t('health').classList.add('ed-error');
          senderStatusTimer=setTimeout(loadWorkerStatus,60000);
        }
        status('worker-status', 'Отправитель давно не проверял очередь. Последняя проверка — ' + checked + '.', true);
        return;
      }
      if (project && sender.connectionStatus) {
        const connectionStatus = sender.connectionStatus;
        const legacy = sender.legacyPlatforms ?? (sender.enabled ? sender.platforms || [] : []);
        const ready = channels.filter(channel => Object.hasOwn(connectionStatus,channel.id)
          ? connectionStatus[channel.id] === 'ready'
          : legacy.includes(channel.id)).map(channel => channel.label);
        const waiting = channels.filter(channel => connectionStatus[channel.id] === 'waiting').map(channel => channel.label);
        const blocked = channels.filter(channel => connectionStatus[channel.id] === 'unreadable').map(channel => channel.label);
        const notes = ['Таймер работает. Проверено — ' + checked + '.'];
        if(health){
          const i=ready.indexOf('Telegram');if(i!==-1)ready.splice(i,1);
          notes.push('Telegram. '+health.label);
        }
        if (ready.length) notes.push('Готовы к отправке: ' + ready.join(', ') + '.');
        if (blocked.length) notes.push('Отправитель не может прочитать подключение: ' + blocked.join(', ') + '. Очередь для этих площадок ждёт.');
        if (waiting.length) {
          notes.push('Ожидают проверки таймером: ' + waiting.join(', ') + '.');
        }
        if (waiting.length || blocked.length || health) senderStatusTimer = setTimeout(loadWorkerStatus,health?60000:30000);
        if (!health && !ready.length && !blocked.length && !waiting.length) notes.push('У проекта пока нет готовых подключений.');
        status('worker-status', notes.join(' '), blocked.length > 0 || !!health?.error);
        return;
      }
      const ready = sender?.platforms?.map(id => channels.find(channel => channel.id === id)?.label).filter(Boolean) || [];
      status('worker-status', !sender.enabled ? 'Таймер работает. Отправка выключена. Проверено — ' + checked + '.' :
        ready.length ? 'Отправка включена для площадок: ' + ready.join(', ') + '. Проверено — ' + checked + '.' :
        'Таймер работает. Ключи площадок пока не заданы. Проверено — ' + checked + '.');
    } catch (_) {
      if(current()&&project===companyId&&t('health')){
        t('health').textContent='Состояние Telegram недоступно. Проверьте связь ещё раз.';
        t('health').classList.add('ed-error');
        senderStatusTimer=setTimeout(loadWorkerStatus,60000);
      }
      if (current()) status('worker-status','Статус отправителя недоступен. Обновите очередь, чтобы повторить проверку.', true); }
  }

  const connectionFields = {
    telegram: {
      label: 'Канал', placeholder: '@имя_канала или числовой ID',
      help: 'Возьмите токен бота в @BotFather. Добавьте бота в администраторы нужного канала и дайте ему право «Публикация сообщений». Введите имя канала с @ или его числовой ID.',
      docs: 'https://core.telegram.org/bots/features#botfather'
    },
    vk: {
      label: 'ID сообщества', placeholder: 'Числовой ID',
      help: 'Получите в приложении VK пользовательский токен администратора или редактора сообщества с доступом к стене. Для постов с фото добавьте доступ к фотографиям. Введите числовой ID сообщества.',
      docs: 'https://github.com/VKCOM/vk-api-schema/blob/master/wall/methods.json'
    },
    instagram: {
      label: 'ID аккаунта', placeholder: 'Числовой ID',
      help: 'В приложении Meta выберите Instagram API с входом через Facebook. Подготовьте токен с правом instagram_content_publish для профессионального аккаунта, связанного со страницей Facebook. Введите числовой ID аккаунта Instagram.',
      docs: 'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/v21.0/'
    }
  };

  function currentConnection() {
    const project = connectionProjects.find(item => item.id === $('connect-project').value);
    const platform = $('connect-platform').value;
    return { project, platform, row:project?.connections?.[platform] };
  }

  function renderConnection() {
    const { project, platform, row } = currentConnection();
    const { label, placeholder, help, docs } = connectionFields[platform];
    for (const option of $('connect-platform').options) {
      const channel = channels.find(item => item.id === option.value);
      const connected = project?.connections?.[option.value]?.connected;
      option.textContent = channel.label + (connected ? ' · подключено' : ' · без подключения');
    }
    const target = channels.find(channel => channel.id === platform).target;
    const suggestedChannel = project?.name === companySocialProject && platform === 'telegram' ? '@aelita_production' : '';
    $('connect-label').textContent = label;
    $('connect-destination').placeholder = placeholder;
    $('connect-destination').value = row?.destination || project?.targets?.[target] || suggestedChannel;
    $('connect-token').value = '';
    $('connect-token').disabled = !project || connectionBusy;
    $('connect-help').textContent = project?.id===companyId&&platform==='telegram'?
      'Для этого канала используйте @aelita_production. Для подключения через CREW в поле доступа введите @aelita_crew_bot. Если канал уже подключён, достаточно проверить доступ.':help;
    $('connect-docs').href = docs;
    $('connect-current').textContent = row?.connected ? 'Подключено · ' + row.label : 'Площадка ещё не подключена к этому проекту.';
    $('connect-save').textContent = row?.connected ? 'Проверить и обновить' : 'Проверить и подключить';
    $('connect-save').disabled = !project || connectionBusy;
    $('connect-check').hidden = !row?.connected;
    $('connect-disconnect').hidden = !row?.connected;
    $('connect-disconnect').disabled = connectionBusy;
    connectionVersion = row?.revision || '';
  }

  async function loadConnections(preferredProject = $('project').value) {
    const form = $('connect-form');
    const availability = $('connect-availability');
    form.hidden = true;
    $('connect-token').value = '';
    $('connect-token').disabled = true;
    availability.hidden = false;
    status('connect-availability', 'Проверяем доступ к настройкам…');
    try {
      const data = await api({ action:'social_connection_list' });
      connectionProjects = data.projects;
      enableFast();
      if (!connectionProjects.length) {
        status('connect-availability', 'Нет активных проектов. Проверьте проекты в настройках CREW.');
        return;
      }
      const query = new URLSearchParams(location.search);
      const selectedProject = query.get('project');
      const shortcutProject = query.get('connect') === 'vk' && !selectedProject
        ? connectionProjects.find(project => project.name === companySocialProject)?.id : '';
      const previous = $('connect-project').value || selectedProject || shortcutProject || preferredProject;
      $('connect-project').replaceChildren(...connectionProjects.map(project => new Option(project.name, project.id)));
      if (connectionProjects.some(project => project.id === previous)) $('connect-project').value = previous;
      renderConnection();
      form.hidden = false;
      availability.hidden = true;
    } catch (error) {
      connectionProjects = [];
      const message = error.code === 'social_owner_required'
        ? 'Для привязки войдите с персональной учётной записью владельца админки.'
        : errorMessage(error);
      status('connect-availability', message, true);
    }
  }

  async function changeConnection(action) {
    const { project, platform, row } = currentConnection();
    if ($('connect-form').hidden || !project || connectionBusy || action !== 'save' && !row?.connected) return;
    if (action === 'disconnect' && !window.confirm('Отключить ' + row.label + '? Запланированные для этого подключения записи потребуют сверки.')) return;
    const fields = ['connect-project','connect-platform','connect-destination','connect-token','connect-save','connect-check','connect-disconnect'];
    const payload = { action:'social_connection_' + action, project:project.id, platform, version:connectionVersion };
    if (action === 'save') Object.assign(payload, { destination:$('connect-destination').value, token:$('connect-token').value });
    $('connect-token').value = '';
    connectionBusy = true;
    for (const field of fields) $(field).disabled = true;
    status('connect-status', action === 'disconnect' ? 'Отключаем площадку…' : 'Проверяем доступ…');
    try {
      const result = await api(payload);
      project.connections = result.connections;
      if(action!=='check')enableFast();
      if (action !== 'check' && project.id === $('project').value) closeReview();
      const messages = { disconnect:'Площадка отключена.', check:'Доступ подтверждён · ', save:'Подключено · ' };
      status('connect-status', messages[action] + (action === 'disconnect' ? '' : result.connections[platform].label));
      if (action === 'save') await loadProjects(dirty || editing || busy ? $('project').value : project.id);
      else loadWorkerStatus();
    } catch (error) {
      if (error.code === 'social_link_changed' || error.code === 'not_authenticated' || error.code === 'social_owner_required') {
        await loadConnections(project.id);
      }
      if(action==='check'&&platform==='telegram')loadWorkerStatus();
      status('connect-status', errorMessage(error), true);
    } finally {
      connectionBusy = false;
      for (const field of fields) $(field).disabled = false;
      if (!$('connect-form').hidden) renderConnection();
      else $('connect-token').disabled = true;
    }
  }

  function registerWorkGuard() {
    window.AelitaWorkForms?.register('social-posts', { dirty: () => dirty && !savedDraft, busy: () => busy, visible: () => !$('app').hidden });
  }

  function initAi() {
    const ai = window.AelitaAI;
    if (!ai) return status('ai-status', 'Модуль черновиков ИИ недоступен.', true);
    const runner = ai.runner({ lang: 'ru', token, status: $('ai-status'), submit: $('ai-submit'),
      cancel: $('ai-cancel'), result: $('ai-result'), readyMessage: 'Варианты готовы. Сверьте текст и выберите нужный.',
      done(result) {
        if (aiDraftId !== draftId) return;
        function insertText(entries) {
          if (busy || activeToken !== token() || aiDraftId !== draftId) return;
          const edited = entries.filter(({channel, value}) => $(channel.id).value && $(channel.id).value !== value);
          if (edited.length && !window.confirm('Заменить текущий текст для ' + edited.map(e=>e.channel.label).join(', ') + '?')) return;
          for (const {channel, value} of entries) {
            $(channel.id).value = value;
            if (aiChannel === 'social_campaign' && result.source) campaignSources[channel.id] = result.source;
            else delete campaignSources[channel.id];
          }
          showSourceBindings();
          $(entries[0].channel.id).dispatchEvent(new Event('input', { bubbles: true }));
          status('status', 'Черновик вставлен. Проверьте тексты перед планированием.');
          $(entries[0].channel.id).focus();
        }
        function previewText(channel, value, title) {
          const article = node('article', null, 'social-copy');
          const insert = node('button', 'Вставить в ' + channel.label, 'ed-quiet');
          insert.type = 'button';
          insert.setAttribute('data-ai-feature', '');
          insert.addEventListener('click', () => insertText([{channel, value}]));
          article.append(node('h3', title), node('pre', value), insert);
          $('ai-result').append(article);
        }
        if (aiChannel === 'social_campaign') {
          const entries = channels.map(channel => ({channel, value: result.campaign?.[channel.id]}));
          if (entries.some(entry => typeof entry.value !== 'string' || !entry.value.trim())) return;
          const all = node('button', 'Вставить все три текста', 'ed-quiet');
          all.type = 'button'; all.setAttribute('data-ai-feature', '');
          all.addEventListener('click', () => insertText(entries));
          $('ai-result').append(all);
          for (const {channel, value} of entries) previewText(channel, value, channel.label);
        } else {
          const channel = channels.find(item => item.id === aiChannel);
          const variants = (result.variants || [result.text]).filter(value => typeof value === 'string' && value.trim());
          variants.forEach((value, index) => previewText(channel, value, channel.label + ' · вариант ' + (index + 1)));
        }
      }
    });

    ai.api({ action: 'ai_capabilities' }, activeToken).then(data => {
      if (activeToken !== token()) return;
      if (!data.configured) throw { code: 'key_not_configured' };
      if (data.features?.socialCampaign === true) {
        $('ai-campaign').hidden = false;
        $('ai-campaign').disabled = false;
      }
      const events = Array.isArray(data.events) ? data.events : [];
      $('ai-event').replaceChildren(...events.map(event => new Option(event.title || event.id, event.id)));
      $('ai-submit').disabled = !events.length;
      if (!events.length) status('ai-status', 'В каталоге пока нет событий для черновика.');
    }).catch(error => { if (activeToken === token()) status('ai-status', ai.message(error.code, 'ru'), true); });

    $('ai-form').addEventListener('submit', event => {
      event.preventDefault();
      if ($('ai-submit').disabled || !$('ai-event').value) return;
      aiChannel = $('ai-channel').value;
      aiDraftId = draftId;
      const include = Array.from($('ai-facts').querySelectorAll('input:checked'), field => field.value)
        .filter(value => aiChannel !== 'instagram' || value !== 'tickets');
      runner.send({ kind: aiChannel, eventId: $('ai-event').value, lang: $('ai-lang').value,
        text: $('ai-wishes').value, settings: { type: $('ai-type').value, length: $('ai-length').value, tone: $('ai-tone').value,
          include } });
    });
  }

  const activeToken = token();
  $('gate').hidden = !!activeToken;
  if (!activeToken) return;
  draftId = 'web-' + crypto.randomUUID();
  $('app').hidden = false;
  registerWorkGuard();
  if (!window.AelitaWorkForms) window.addEventListener('aelita-work-forms-ready', registerWorkGuard, { once: true });

  $('form').addEventListener('input', event => {
    if (event?.target === $('media-card')) { status('media-card-status', ''); return; }
    dirty = true;
    closeReview();
    if ($('form-status').classList.contains('ed-error')) status('form-status', '');
    persistWorkspace();
  });
  $('media-card-apply')?.addEventListener('click', () => {
    if (busy || activeToken !== token()) return;
    if ($('telegram').value.trim() || $('link-text').value.trim() || $('link-url').value.trim()) {
      status('media-card-status', 'Сначала очистите текст и ссылку Telegram в текущем черновике.', true);
      return;
    }
    try {
      const card = readMediaCard($('media-card').value);
      const limit = $('photo').value.trim() ? 1024 : 4096;
      if (card.text.length > limit) throw Error('Сократите подпись до ' + limit + ' символов и сохраните ссылку.');
      if (!$('label').value.trim()) $('label').value = card.label;
      $('telegram').value = card.text;
      delete campaignSources.telegram;
      showSourceBindings();
      $('media-card').value = '';
      if ($('media-card-status')) status('media-card-status', '');
      $('telegram').dispatchEvent(new Event('input', { bubbles: true }));
      status('form-status', 'Карточка добавлена в черновик Telegram.');
      $('telegram').focus();
    } catch (error) {
      status('media-card-status', error.message, true);
    }
  });
  function showFirstPage() {
    queuePage = 1;
    $('queue').replaceChildren();
    $('queue-pages').hidden = true;
    loadQueue();
  }
  function showProject() {
    displayFast();
    $('form-project').textContent = projects.find(project => project.id === $('project').value)?.name || 'Выбрать проект ↑';
    status('calendar-action-status', '');
    loadCalendar();
  }
  $('project').addEventListener('change', () => {
    closeReview();
    showProject();
    showFirstPage();
    loadWorkerStatus();
  });
  $('staff-signout').addEventListener('click', async () => {
    if (!preparationOnly) return;
    if (dirty && !window.confirm('Выйти без сохранения текста?')) return;
    const session = window.AelitaStaffSession?.read();
    if (!session?.crmToken) return status('status', 'Сеанс уже закрыт. Обновите страницу.');
    const button = $('staff-signout');
    button.disabled = true;
    try {
      const result = await fetch('https://api.aelita-production.ru/crm', {
        method:'POST', cache:'no-store', signal:AbortSignal.timeout(15_000),
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.crmToken},
        body:JSON.stringify({action:'logout_current',request_id:crypto.randomUUID()})
      });
      if (!result.ok && result.status !== 401) throw Error('logout_failed');
      if (window.AelitaStaffSession.read()?.crmToken !== session.crmToken) return;
      clearWorkspace();
      window.AelitaStaffSession.clear();
      location.replace('/admin/crm/');
    } catch (_) {
      status('status', 'Не удалось завершить сеанс. Повторите выход.', true);
    } finally { button.disabled = false; }
  });
  $('calendar-prev').addEventListener('click', () => shiftCalendarMonth(-1));
  $('calendar-next').addEventListener('click', () => shiftCalendarMonth(1));
  $('calendar-today').addEventListener('click', () => {
    const today = moscowDay.format();
    const monthChanged = calendarDate.slice(0, 7) !== today.slice(0, 7);
    calendarDate = today;
    persistWorkspace();
    if (monthChanged) loadCalendar();
    else renderCalendar();
  });
  $('calendar-platform').addEventListener('change', () => { renderCalendar(); persistWorkspace(); });
  $('calendar-refresh').addEventListener('click', loadCalendar);
  $('calendar-draft').addEventListener('click', () => {
    if (busy || editing) return actionError('form-status', 'Закройте редактирование, чтобы создать отдельную публикацию.');
    if (preparationOnly && dirty && $('date').value && $('date').value.slice(0,10) !== calendarDate) {
      return actionError('form-status', 'Уже открыт черновик на другой день. Измените дату в форме или очистите черновик.');
    }
    const preset = calendarDate + 'T19:00';
    const next = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 16);
    $('date').value = preset >= next ? preset : next;
    dirty = true;
    closeReview();
    persistWorkspace();
    $('label').focus();
  });
  $('connect-form').addEventListener('submit', event => { event.preventDefault(); changeConnection('save'); });
  $('connect-check').addEventListener('click', () => changeConnection('check'));
  $('connect-disconnect').addEventListener('click', () => changeConnection('disconnect'));
  for (const id of ['connect-project', 'connect-platform']) $(id).addEventListener('change', () => {
    renderConnection();
    status('connect-status', '');
  });
  const openVkConnection = new URLSearchParams(location.search).get('connect') === 'vk';
  if (openVkConnection) $('connect-platform').value = 'vk';
  if (openVkConnection || location.hash === '#social-connections') $('connections').open = true;
  $('connections').addEventListener('toggle', () => {
    if (!$('connections').open) $('connect-token').value = '';
  });
  window.addEventListener('pagehide', () => { $('connect-token').value = ''; });
  $('manual-text').addEventListener('input', () => { status('manual-status', ''); persistWorkspace(); });
  $('discard-local').addEventListener('click', () => {
    if (busy || !preparationOnly || !window.confirm('Очистить текущий черновик публикации?')) return;
    resetDraft();
    persistWorkspace();
    status('form-status', 'Черновик очищен.');
    $('label').focus();
  });
  $('manual-copy').addEventListener('click', async () => {
    const field = $('manual-text');
    if (!field.value.trim()) {
      field.focus();
      return status('manual-status', 'Введите текст для публикации.');
    }
    try {
      await navigator.clipboard.writeText(field.value);
      status('manual-status', 'Текст скопирован.');
    } catch (_) {
      field.focus();
      field.select();
      status('manual-status', 'Текст выделен. Скопируйте его через меню устройства.');
    }
  });
  $('queue-view').addEventListener('change', showFirstPage);
  $('queue-prev').addEventListener('click', () => { if (queuePage > 1) { queuePage--; loadQueue(); } });
  $('queue-next').addEventListener('click', () => { if (!$('queue-next').disabled) { queuePage++; loadQueue(); } });
  $('reload').addEventListener('click', () => {
    if (projects.length) {
      loadWorkerStatus();loadQueue();
      if(!tgOwner&&!preparationOnly&&!connectionBusy&&!fastBusy&&$('project').value===companyId)loadConnections();
    }
    else loadProjects();
  });
  $('review-close').addEventListener('click', () => { closeReview(); $('preview').focus(); });
  $('edit-close').addEventListener('click', () => {
    if (dirty && !window.confirm('Закрыть редактирование без сохранения?')) return;
    resetDraft();
    persistWorkspace();
    status('form-status', '');
    $('label').focus();
  });
  $('form').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const post = snapshot();
    closeReview();
    setBusy(true);
    status('form-status', 'Проверяем дату, тексты и площадки…');
    try {
      const data = await api({ action: 'social_preview', post });
      review = { post, preview: data.preview };
      status('form-status', '');
      renderReview(data);
    } catch (error) { actionError('form-status', errorMessage(error)); }
    finally { setBusy(false); }
  });

  $('schedule').addEventListener('click', async () => {
    if (busy || !review) return;
    setBusy(true);
    const wasEditing = !!editing;
    const pending = review;
    status('review-status', wasEditing ? 'Сохраняем изменения…' : 'Добавляем публикацию в очередь…');
    try {
      const scheduledDay = review.post.localTime.slice(0, 10);
      const saved = await api({ action: 'social_schedule', ...review });
      if (review !== pending) return;
      if (!pending.post.id || saved?.ok === false || saved?.id !== pending.post.id) {
        actionError('review-status', 'Сервер не подтвердил запись. Черновик сохранён в форме. Проверьте очередь перед повторной отправкой.');
        return;
      }
      resetDraft();
      calendarDate = scheduledDay;
      persistWorkspace();
      if (!wasEditing) { $('queue-view').value = 'queue'; queuePage = 1; }
      status('form-status', wasEditing ? 'Изменения публикации сохранены.' : preparationOnly ? 'Публикация добавлена на согласование.' : 'Публикация добавлена в очередь.');
      $('form-status').focus();
      loadCalendar();
      loadQueue();
    } catch (error) {
      if (review !== pending) return;
      const message = messages[error.code] || 'Ответ очереди потерян. Проверьте список или повторите планирование с этого предпросмотра.';
      const expired = ['destination_changed', 'preview_required', 'schedule_passed', 'invalid_project', 'post_conflict', 'post_locked','campaign_source_changed','social_link_changed','social_link_disconnected','social_vk_photo_access'].includes(error.code);
      if (expired) closeReview();
      actionError(expired ? 'form-status' : 'review-status', message);
    } finally { setBusy(false); }
  });

  async function loadProjects(preferredProject = $('project').value) {
    $('reload').disabled = true;
    try {
      const data = await api({ action: 'social_projects' });
      projects = data.projects;
      preparationOnly = data.preparationOnly === true;
      $('preparation-note').hidden = !preparationOnly;
      $('staff-signout').hidden = !preparationOnly;
      $('admin-back').hidden = preparationOnly;
      $('project-settings').hidden = preparationOnly;
      $('connections').hidden = preparationOnly;
      $('ai-panel').hidden = preparationOnly;
      $('mode').disabled = preparationOnly;
      if (preparationOnly) $('mode').value = 'manual';
      if (!workspaceLoaded && !preparationOnly) {
        loadConnections();
        initAi();
      }
      const initial = !workspaceLoaded;
      workspaceLoaded = true;
      status('status', '');
      $('project').replaceChildren(...projects.map(project => new Option(project.name, project.id)));
      const requested = preferredProject || new URLSearchParams(location.search).get('project');
      if (requested && projects.some(project => project.id === requested)) $('project').value = requested;
      if (initial) restoreWorkspace();
      const entry=new URLSearchParams(location.search);
      const focusPost=initial&&entry.get('project')===$('project').value&&entry.get('deskPost');
      if(focusPost&&Object.hasOwn(queueViews,entry.get('deskView'))){
        $('queue-view').value=entry.get('deskView');
        const page=Number(entry.get('deskPage'));
        queuePage=Number.isSafeInteger(page)&&page>=1&&page<=10000?page:1;
      }
      showProject();
      loadWorkerStatus();
      $('preview').disabled = !projects.length;
      if (projects.length) { status('queue-status', ''); await loadQueue(); }
      else status('queue-status', 'Подключите площадку в этом разделе или включите публикации в настройках проекта CREW.');
    } catch (error) {
      status('queue-status', errorMessage(error), true);
      if (error.code === 'not_authenticated') { $('app').hidden = true; $('gate').hidden = false; }
      else status('status', errorMessage(error), true);
    }
    finally { $('reload').disabled = false; }
  }

  // Owner-only Telegram composer. The original multi-channel form remains independent.
  const companyId='Pbb08035d-5b2e-4e0c-b30a-c5c1d4e1cd32';
  const t=k=>document.getElementById('tg-'+k);
  const talk=(op,args={})=>api({action:'social_connection_tg_'+op,project:companyId,...args});
  const slotKey='aelita-telegram-slots-v1';
  const baseSlots=['10:00','14:00','19:00'];
  function parseSlots(input){
    const values=String(input).trim().split(/[,;\s]+/).filter(Boolean);
    if(!values.length||values.length>12||values.some(v=>!/^([01]?\d|2[0-3]):[0-5]\d$/.test(v)))return null;
    return [...new Set(values.map(v=>v.padStart(5,'0')))].sort();
  }
  let slots=baseSlots;
  try{slots=parseSlots(localStorage.getItem(slotKey)||'')||baseSlots}catch{}
  function renderSlots(){
    const text=slots.join(', ');
    t('hours').value=text;t('hours').defaultValue=text;
    t('hours-label').textContent='Часы выхода · '+text+' МСК';
  }
  function saveSlots(value){
    const times=parseSlots(value);
    if(!times){t('hours-state').textContent='Укажите до 12 значений в формате ЧЧ:ММ через запятую.';return}
    slots=times;renderSlots();
    try{localStorage.setItem(slotKey,times.join(','));t('hours-state').textContent='Сохранено в этом браузере. Нажмите «Ближайшее свободное время» для новой подсказки.'}
    catch{t('hours-state').textContent='Настройка действует до перезагрузки страницы.'}
  }
  if(t('hours')){
    renderSlots();
    t('hours-save').onclick=()=>saveSlots(t('hours').value);
    t('hours-reset').onclick=()=>saveSlots(baseSlots.join(','));
    t('hours').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();saveSlots(t('hours').value)}};
  }
  function healthLine(data){
    const now=Date.now();
    const parts=[],hasError=[];
    for(const [key,name] of [['admin','Из формы'],['scheduler','По расписанию']]){
      const row=data?.[key],age=now-row?.at;
      const valid=Number.isFinite(age)&&age>=-120000&&age<(key==='admin'?15:13)*60000;
      const stamp=valid?' '+new Date(row.at+10800000).toISOString().slice(11,16):'';
      const text=!valid?'нет свежей проверки':({ok:'доступ есть',offline:'нет связи с CREW',denied:'доступ отклонён',unconfirmed:'нет ответа'})[row.status]||'нет ответа';
      if(valid&&row.status!=='ok')hasError.push(key);
      parts.push(name+' — '+text+stamp);
    }
    const label=parts.join('. ')+'. Время по Москве.';
    if(t('health')){t('health').textContent=label;t('health').classList.toggle('ed-error',hasError.length>0)}
    return {label,error:hasError.length>0};
  }
  if(t('ping'))t('ping').onclick=async()=>{
    if(!tgOwner||$('tg').hidden||connectionBusy||fastBusy)return;
    const button=t('ping'),info=t('health'),row=connectionProjects.find(p=>p.id===companyId)?.connections?.telegram;
    if(!row?.connected||!row.revision){info.textContent='Обновите список подключений.';return}
    button.disabled=true;info.textContent='Проверяем права бота без отправки сообщений…';
    let failure='';
    try{
      await api({action:'social_connection_check',project:companyId,platform:'telegram',version:row.revision});
    }catch(e){failure=tgError(e)}
    finally{
      await loadWorkerStatus();
      if(failure){info.textContent=failure+' '+info.textContent;info.classList.add('ed-error')}
      button.disabled=false;
    }
  };
  const tgClock=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const stamped=x=>tgClock.format(new Date(x))+' МСК';
  const local=x=>new Date(x+10800000).toISOString().slice(0,16);
  const ttlText=n=>n===20?'20 секунд':n%3600===0?n/3600+' ч':n/60+' мин';
  let tgId='web-'+crypto.randomUUID(),image='',checked=null,fastBusy=false,tgOwner=false,timer,latest='',restored=false;
  const note=(s='',err=false)=>{t('note').textContent=s;t('note').classList.toggle('ed-error',err)};
  const tgError=e=>({bad_timer:'Выберите от 1 до 2 820 минут или короткий тест на 20 секунд.',bad_photo:'Выберите другое фото в формате JPEG, WebP или PNG.',tg_busy_time:'На эту минуту уже есть пост. Выберите другое время.',tg_unconfirmed:'Подтверждения от Telegram пока нет. Проверьте канал и обновите статус.',bad_link:'Укажите название кнопки и полную ссылку с https://.'}[e?.code]||messages[e?.code]||'Нет ответа. Проверьте историю и канал перед повтором.');
  let pendingTg='';
  function lock(v){
    fastBusy=v;
    t('inputs').disabled=t('send').disabled=t('back').disabled=v||!!pendingTg;
    t('recover').hidden=!pendingTg;
    t('lookup').disabled=t('release').disabled=v;
  }
  const images=()=>!image?[]:image.startsWith('album:')?JSON.parse(image.slice(6)):[image];
  const jpg=v=>'data:image/jpeg;base64,'+v;
  const encodeImages=a=>a.length<2?a[0]||'':'album:'+JSON.stringify(a);
  let pageStart=0,photosShown='',collectionReq=0;
  function showPhotos(a){
    if(photosShown===image)return;
    photosShown=image;
    const host=t('tray');host.replaceChildren();
    t('photo').hidden=a.length!==1;
    if(a.length===1)t('photo').src=jpg(a[0]);else t('photo').removeAttribute('src');
    a.forEach((v,i)=>{
      const card=node('div',null,'tpiece');
      if(a.length>1){
        const pic=node('img');pic.alt='Фото '+(i+1);pic.src=jpg(v);card.append(pic);
        if(i)card.append(queueButton('Раньше',()=>{[a[i-1],a[i]]=[a[i],a[i-1]];image=encodeImages(a);syncTg()}));
      }
      card.append(queueButton('Убрать',()=>{a.splice(i,1);image=encodeImages(a);syncTg();note()}));
      host.append(card);
    });
  }
  async function compress(file,limit=800000,edge=1600){
    if(file.size>30000000||!/^image\/(jpeg|webp|png|avif)$/.test(file.type))throw Error();
    const bitmap=await createImageBitmap(file);
    try{
      if(Math.max(bitmap.width,bitmap.height)>20*Math.min(bitmap.width,bitmap.height))throw Error();
      const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
      for(const size of [edge,edge*.83,edge*.68,edge*.54,edge*.4,edge*.3]){
        const ratio=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
        cv.width=Math.max(1,Math.round(bitmap.width*ratio));cv.height=Math.max(1,Math.round(bitmap.height*ratio));
        ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(bitmap,0,0,cv.width,cv.height);
        const data=cv.toDataURL('image/jpeg',size>edge*.6?.84:.77).split(',')[1];
        if(data.length<=limit)return data;
      }
      throw Error();
    }finally{bitmap.close()}
  }
  const blobOf=data=>new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/jpeg'});
  async function addImages(files){
    const values=images(),len=values.length+files.length;
    if(len>10){note('В альбоме может быть до 10 фотографий.',true);return}
    const limit=Math.min(800000,Math.floor(2230000/len));
    for(let i=0;i<values.length;i++)if(values[i].length>limit)values[i]=await compress(blobOf(values[i]),limit);
    for(const f of files)values.push(await compress(f,limit));
    image=encodeImages(values);syncTg();
    note(len>1?'Порядок фотографий можно изменить. Ссылка появится в подписи к первому фото.':'');
  }
  async function gallery(start=0){
    if(!tgOwner||$('tg').hidden)return;
    const seq=++collectionReq,box=t('library');box.replaceChildren(node('small','Открываем медиатеку…'));
    try{
      const data=await talk('media_list',{start});
      if(seq!==collectionReq||!tgOwner||$('tg').hidden)return;
      if(!data.items.length&&start>0)return gallery(start-6);
      pageStart=start;
      box.replaceChildren();
      if(!data.items.length)box.append(node('small','Пока нет сохранённых фотографий.'));
      for(const item of data.items){
        const card=node('div',null,'tpiece'),pic=node('img');pic.src=jpg(item.thumb);pic.alt=item.label||'Фото';
        card.append(pic,node('small',item.label),queueButton('Добавить',async()=>{
          lock(true);
          try{const data=await talk('media_get',{id:item.id});await addImages([blobOf(data.image)])}
          catch{note('Не удалось добавить фото. Обновите медиатеку.',true)}finally{lock(false)}
        }),queueButton('Удалить',async()=>{
          if(!confirm('Удалить фото из медиатеки? В готовых и запланированных постах оно останется.'))return;
          lock(true);
          try{await talk('media_delete',{id:item.id});await gallery(pageStart);note('Удалено из медиатеки.')}
          catch(e){note(tgError(e),true)}finally{lock(false)}
        }));box.append(card);
      }
      if(start>0)box.append(queueButton('Назад',()=>gallery(start-6)));
      if(data.total>start+6)box.append(queueButton('Дальше',()=>gallery(start+6)));
    }catch{if(seq===collectionReq)box.replaceChildren(node('small','Не удалось открыть медиатеку. Закройте её и попробуйте снова.'))}
  }
  if(t('pick')){
    t('pick').onclick=()=>t('file').click();
    t('file').onchange=async()=>{
      const files=[...t('file').files];if(!files.length)return;
      t('file').value='';lock(true);note('Готовим фото…');
      try{await addImages(files)}
      catch{note('Выберите JPEG, PNG, AVIF или WebP до 30 МБ. Для слишком узких фото нужна обрезка.',true)}
      finally{lock(false)}
    };
    t('media').ontoggle=()=>{
      if(t('media').open)gallery();else{collectionReq++;t('library').replaceChildren()}
    };
    t('keep').onclick=async()=>{
      const a=images();if(!a.length)return;
      lock(true);let n=0;
      try{
        for(const v of a){
          note('Сохраняем '+(n+1)+' из '+a.length+'…');
          const thumb=await compress(blobOf(v),26000,200);
          const title=t('name').value.trim()||'Фото от '+stamped(Date.now());
          await talk('media_add',{image:v,thumb,label:title+(a.length>1?' · '+(n+1):'')});n++;
        }
        t('name').value='';await gallery();note('Сохранено в медиатеке · '+n);
      }catch{note('Сохранено '+n+' из '+a.length+'. Проверьте медиатеку перед повтором.',true)}
      finally{lock(false)}
    };
  }
  function syncTg(){
    const later=t('when').value==='later',other=t('ttl').value==='-1';
    t('plan').hidden=!later;t('at').required=later;t('at').disabled=!later;
    t('min-wrap').hidden=!other;t('min').required=other;t('min').disabled=!other;
    const a=images(),multi=a.length>1;
    const max=image?1024:4096,n=t('text').value.length+(multi&&t('url').value.trim()?(t('button').value.trim()||'Купить билеты').length+2:0);
    t('count').textContent=n+' / '+max;t('count').classList.toggle('ed-error',n>max);
    t('pick').textContent=image?'Ещё фото · '+a.length+' из 10':'Добавить фото';
    t('pick').disabled=a.length>=10;t('savebox').hidden=!image;
    t('action-name').textContent=multi?'Ссылка в подписи альбома':'Кнопка под постом';
    showPhotos(a);
  }
  function displayFast(){
    if(!$('tg'))return;
    $('tg').hidden=!(tgOwner&&$('project').value===companyId&&!preparationOnly);
    if($('tg').hidden&&checked&&!fastBusy)editFast();
  }
  let fastCheck=0;
  async function enableFast(){
    const current=++fastCheck;
    const row=connectionProjects.find(p=>p.id===companyId)?.connections?.telegram;
    tgOwner=false;displayFast();
    if(!$('tg')||!row?.connected||preparationOnly)return;
    try{
      const data=await talk('info');
      if(current!==fastCheck||data.channel!=='@aelita_production')return;
      if(!restored)await restoreTgDraft();
      if(current!==fastCheck||activeToken!==token())return;
      tgOwner=true;displayFast();syncTg();
      if($('status').textContent.startsWith('Редактор Telegram не загрузился.'))status('status','');
      if(location.hash==='#social-tg'&&!$('tg').hidden)$('tg').scrollIntoView();
      loadQueue();loadCalendar();
    }catch{
      if(current===fastCheck&&$('project').value===companyId)
        status('status','Редактор Telegram не загрузился. Восстановите связь и нажмите «Обновить очередь».',true);
    }
  }
  const draftFields=['text','url','button','when','ttl','at','min'];
  const draftScope=async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(activeToken)))).join('-');
  const draftKey='aelita-tg-owner-v2';
  async function restoreTgDraft(){
    const session=await draftScope();
    if(restored||activeToken!==token())return;
    restored=true;
    try{
      const raw=sessionStorage.getItem(draftKey);
      if(!raw)return;
      const d=JSON.parse(raw);
      if(d.session!==session||!(Date.now()-d.time>=0&&Date.now()-d.time<86400000)){
        sessionStorage.removeItem(draftKey);return;
      }
      if(!/^web-[0-9a-f-]{36}$/.test(d.id)||!d.fields||typeof d.image!=='string')throw Error();
      const a=d.image.startsWith('album:')?JSON.parse(d.image.slice(6)):d.image?[d.image]:[];
      if(!Array.isArray(a)||a.length>10||a.some(v=>typeof v!=='string'||!v.startsWith('/9j/')))throw Error();
      for(const [k,v] of Object.entries(d.fields))if(draftFields.includes(k))t(k).value=v;
      image=d.image;t('utm').checked=d.autoUtm!==false;tgId=d.id;t('silent').checked=d.silent;t('action').open=!!t('url').value;
      pendingTg=d.pending||'';
      lock(false);
      if(pendingTg)pendingNotice();
      else note('Черновик восстановлен в этой вкладке.');
    }catch{note('Не удалось прочитать черновик. Проверьте очередь перед отправкой.',true)}
  }
  async function saveTgDraft(pending=''){
    const session=await draftScope();
    if(activeToken!==token())throw Error();
    const fields=Object.fromEntries(draftFields.map(k=>[k,t(k).value]));
    sessionStorage.setItem(draftKey,JSON.stringify({session,time:Date.now(),id:tgId,fields,image,pending,
      autoUtm:t('utm').checked,silent:t('silent').checked}));
  }
  function pendingNotice(){
    note('Нет подтверждения. Текст и фото сохранены в этой вкладке. Сверьте запись и канал. Не создавайте копию.',true);
  }
  function clearTgDraft(){
    try{
      if(JSON.parse(sessionStorage.getItem(draftKey))?.id===tgId)sessionStorage.removeItem(draftKey);
    }catch{}
    pendingTg='';tgId='web-'+crypto.randomUUID();image='';
    t('media').open=false;t('write').reset();t('action').open=false;
    editFast();syncTg();lock(fastBusy);
  }
  function editFast(){checked=null;t('write').hidden=false;t('check').hidden=true;t('before').removeAttribute('src');t('preview-grid').replaceChildren();note()}
  if(t('write')){
  t('draft').onclick=async()=>{
    if(fastBusy||pendingTg)return;
    lock(true);
    try{
      await saveTgDraft();
      note('Сохранено в этой вкладке на сутки. После закрытия вкладки черновик исчезнет.');
    }catch{note('Не удалось сохранить черновик. Оставьте вкладку открытой.',true)}
    finally{lock(false)}
  };
  t('slot').onclick=async()=>{
    lock(true);
    try{
      const occupied=new Set((await talk('info')).occupied.map(x=>local(Date.parse(x))));
      const base=Date.now()+120000;
      for(let d=0;d<60;d++)for(const hh of slots){
        const v=local(base+d*86400000).slice(0,10)+'T'+hh;
        if(v>local(base)&&!occupied.has(v)){t('at').value=v;note('Предложено свободное время. Проверьте его перед планированием.');return}
      }
      note('Выберите другое время вручную.',true);
    }catch(e){note(tgError(e),true)}finally{lock(false)}
  };
  t('inputs').oninput=()=>{note();syncTg()};

  t('back').onclick=editFast;
  t('write').onsubmit=async ev=>{
    ev.preventDefault();if(fastBusy||pendingTg||$('tg').hidden)return;
    const post={id:tgId,text:t('text').value,when:t('when').value,localTime:t('at').value,image,autoUtm:t('utm').checked,
      silent:t('silent').checked,ttl:t('ttl').value==='-1'?60*Number(t('min').value):Number(t('ttl').value),
      button:t('button').value.trim(),url:t('url').value.trim()};
    if(post.url&&!post.button)post.button='Купить билеты';
    lock(true);note('Проверяем публикацию…');
    try{
      try{await saveTgDraft()}catch{note('Не удалось сохранить черновик в этой вкладке. Освободите место. Отправки не было.',true);return}
      const r=await talk('preview',{post});
      if($('tg').hidden||!r.preview||r.channel!=='@aelita_production')throw Error();
      if(typeof r.digest!=='string'||!/^[a-f0-9]{64}$/.test(r.digest)){note('Обновите редактор и повторите предпросмотр. Отправки не было.',true);return}
      checked={post,preview:r.preview,digest:r.digest};
      const photos=images(),album=photos.length>1;
      t('before').hidden=photos.length!==1;if(photos.length===1)t('before').src=jpg(photos[0]);
      t('preview-grid').replaceChildren();
      if(album)for(const v of photos){const pic=node('img');pic.alt='Фото альбома';pic.src=jpg(v);t('preview-grid').append(pic)}
      t('copy').textContent=r.text;t('cta').hidden=!r.button;t('cta').textContent=(album?'В подписи · ':'')+r.button+' ↗';
      const now=post.when==='now';
      t('foot').textContent=[r.channel,now?'Сейчас':date(r.scheduledAt),r.silent?'Без звука':'Обычное уведомление',
        r.ttl?'Удалить через '+ttlText(r.ttl)+' после выхода'+(r.ttl>=60?' (проверка раз в минуту)':''):'Без автоудаления',r.url].filter(Boolean).join(' · ');
      t('send').textContent=now?'Опубликовать сейчас':'Запланировать';
      t('check').hidden=false;t('write').hidden=true;note();t('check').focus();
    }catch(e){note(tgError(e),true)}finally{lock(false)}
  };
  }
  function editTelegram(container,p,btn){
    const m=p.tg,slot=p.delivery.channels.telegram,box=node('div',null,'tedit');
    btn.disabled=true;
    const field=node('textarea',null,'ym-disable-keys'),timeField=node('input'),msg=node('small');
    field.value=p.platforms.telegram.text;field.rows=5;field.maxLength=m.photo?1024-(m.count>1&&m.button?m.button.length+2:0):4096;
    field.setAttribute('aria-label','Новый текст Telegram');box.append(field);
    if(!slot){
      timeField.type='datetime-local';timeField.value=local(Date.parse(p.scheduledAt));timeField.setAttribute('aria-label','Время по Москве');
      box.append(node('small','Дата и время по Москве'),timeField);
    }
    const close=()=>{box.remove();btn.disabled=false};
    const back=queueButton('Отмена',close);
    const save=queueButton(slot?'Обновить в канале':'Сохранить в очереди',async()=>{
      if(!field.value.trim()||field.value.length>field.maxLength||!slot&&!timeField.value){msg.textContent='Проверьте текст и время.';return}
      if(slot&&!confirm('Обновить этот пост в @aelita_production? Вложения, ссылка и таймер сохранятся.'))return;
      save.disabled=back.disabled=field.disabled=timeField.disabled=true;msg.textContent='Сохраняем…';
      try{
        const r=await talk('edit',{id:p.id,revision:p.revision,attempt:slot?.attempt||'',text:field.value,localTime:slot?'':timeField.value});
        close();if(latest===p.id)showReceipt(r.post);
        loadQueue();loadCalendar();note(slot?'Текст обновлён в канале.':'Публикация обновлена в очереди.');
      }catch(e){msg.textContent=e.code==='tg_unconfirmed'?'Нет подтверждения. Сверьте текст в канале. Повторить правку можно через минуту.':tgError(e);save.disabled=back.disabled=field.disabled=timeField.disabled=false}
    });
    box.append(save,back,msg);container.append(box);field.focus();
  }
  if(t('versions'))t('versions').onclick=()=>{
    const body=t('text').value.trim(),url=t('url').value.trim(),label=t('button').value.trim()||'Купить билеты';
    if(!body)return note('Сначала введите текст для Telegram.',true);
    if(url&&(!/^https:\/\//.test(url)||!t('url').checkValidity()))return note('Проверьте ссылку.',true);
    if(busy||editing)return note('Завершите редактирование в общей форме.',true);
    if(dirty&&!confirm('Заменить черновик в общей форме? Исходный текст Telegram останется здесь.'))return;
    resetDraft();
    $('label').value=Array.from(body.split('\n')[0]).slice(0,42).join('');
    $('mode').value='manual';$('vk').value=body+(url&&!body.includes(url)?'\n\n'+label+' → '+url:'');
    const clipped=body.length>2200;
    $('instagram').value=clipped?body.slice(0,2199).replace(/[\uD800-\uDBFF]$/,'').trimEnd()+'…':body;
    if(t('when').value==='later')$('date').value=t('at').value;
    $('telegram').value='';dirty=true;showSourceBindings();persistWorkspace();
    status('form-status','Созданы два черновика. Отправки нет. '+(clipped?'Подпись Instagram сокращена до 2 200 знаков. ':'')+'Для Instagram добавьте публичный адрес фото. Для отправки нужны подключения.');
    $('vk').focus();$('vk').scrollIntoView({block:'center'});
  };
  function parseSales(raw){
    const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(x=>x.trim());
    if(!lines.length)throw Error();
    const sep=lines[0].includes(';')?';':lines[0].includes('\t')?'\t':',';
    const split=line=>{
      const a=[];let s='',quote=false;
      for(let i=0;i<line.length;i++){
        const c=line[i];
        if(c==='"'){if(quote&&line[i+1]==='"'){s+='"';i++}else quote=!quote}
        else if(c===sep&&!quote){a.push(s.trim());s=''}else s+=c;
      }
      if(quote)throw Error();a.push(s.trim());return a;
    };
    const cols=split(lines.shift()).map(x=>x.toLowerCase().replace(/[\s_-]/g,''));
    const index=(...names)=>cols.findIndex(x=>names.includes(x));
    const campaign=index('utmcampaign','кампания','campaign','utmкампания'),visits=index('visits','визиты'),orders=index('orders','заказы','покупки','purchases'),revenue=index('revenue','доход','выручка','выручка,₽','выручка₽');
    if([campaign,orders,revenue].includes(-1))throw Error();
    const map=new Map();
    function number(value,money=false){
      const str=(value||'').replace(/[\s₽]/g,'').replace(',','.');
      if(!(money?/^\d+(?:\.\d{1,2})?$/:/^\d+$/).test(str)||!Number.isSafeInteger(Math.round(Number(str)*100)))throw Error();
      return Number(str);
    }
    for(const line of lines){
      const r=split(line),id=r[campaign];
      if(!/^tg_[0-9a-f]{16}$/.test(id))continue;
      if(r.length!==cols.length||map.has(id))throw Error();
      map.set(id,{visits:visits<0?null:number(r[visits]),orders:number(r[orders]),revenue:number(r[revenue],true)});
    }
    return map;
  }
  if(t('stats')){
    let seq=0;
    const from=t('from'),to=t('to'),out=t('report');
    from.value=local(Date.now()-30*86400000).slice(0,10);to.value=local(Date.now()-86400000).slice(0,10);
    from.max=to.max=to.value;
    from.onchange=to.onchange=()=>{seq++;out.replaceChildren()};
    const show=async(file)=>{
      const job=++seq;
      out.textContent='Готовим отчёт…';
      try{
        let rows,heading;
        if(file){
          if(file.size>3000000)throw Error();
          rows=parseSales(await file.text());heading='Заказы и выручка по данным CSV. Период берётся из файла.';
        }else{
          if(!from.value||!to.value||from.value>to.value||to.value>to.max||Date.parse(to.value)-Date.parse(from.value)>=90*86400000){
            out.textContent='Выберите до 90 завершённых дней.';return;
          }
          if(!activeToken||activeToken!==token())throw Error();
          const query=new URLSearchParams({view:'metrika',performance_id:'__metrika_admin_v1__',part:'report_campaigns',counter:'104681911',from:from.value,to:to.value});
          const res=await fetch('https://api.aelita-production.ru/admin/tickets-orders?'+query,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Authorization:'Bearer '+activeToken},signal:AbortSignal.timeout(26000)});
          if(!res.ok||token()!==activeToken)throw Error();
          const r=await res.json();
          if(r.source!=='aelita-metrika-table-v1'||r.by!=='campaigns'||r.counter!=='104681911'||r.from!==from.value||r.to!==to.value||!Array.isArray(r.rows))throw Error();
          rows=new Map();
          for(const row of r.rows){
            const id=String(row[0]).match(/\btg_[a-f0-9]{16}\b/)?.[0];
            if(id&&Number.isFinite(row[1]))rows.set(id,{visits:(rows.get(id)?.visits||0)+row[1]});
          }
          heading='Метрика · '+from.value+' — '+to.value+'.'+(r.sampled?' Применена выборка.':'')+(r.truncated?' Отчёт неполный. Сократите период.':'');
        }
        const data=await talk('campaigns');
        if(job!==seq)return;
        out.replaceChildren(node('p',heading));
        let found=0;
        for(const p of data.items){
          const value=rows.get(p.campaign);if(!value)continue;found++;
          const line=[stamped(p.at),value.visits==null?'':value.visits.toLocaleString('ru-RU')+' визитов'];
          if(file)line.push('заказов — '+value.orders,value.revenue.toLocaleString('ru-RU')+' ₽',value.visits?'конверсия '+(100*value.orders/value.visits).toLocaleString('ru-RU',{maximumFractionDigits:2})+'%':'');
          out.append(node('strong',p.label),node('p',line.filter(Boolean).join(' · ')+' · '+p.campaign));
        }
        if(!found)out.append(node('p','Совпадений с опубликованными постами пока нет. Данные могут поступить позже.'));
      }catch{
        if(job===seq)out.textContent=file?'Проверьте столбцы, суммы и повторы кампаний в CSV. До 3 МБ, кодировка UTF-8.':'Отчёт недоступен. Проверьте период и доступ к Метрике.';
      }
    };
    t('stats').onclick=()=>show();
    t('csv').onclick=()=>t('data').click();
    t('data').onchange=()=>{const f=t('data').files[0];t('data').value='';if(f)show(f)};
  }
  function tgControls(container,p){
    const m=p.tg,slot=p.delivery.channels.telegram;
    const info=node('small',[m.count>1?'Альбом · '+m.count:m.photo?'Фото':'',m.edited?'Изменено '+stamped(m.edited):'',m.campaign||'',m.silent?'Без звука':'',m.button||'',m.removed?'Удалено '+stamped(m.removed):
      m.issue?'Удаление не подтверждено':m.removeAt?'Автоудаление · '+stamped(m.removeAt):m.ttl?'Удаление через '+ttlText(m.ttl):''].filter(Boolean).join(' · '));
    if(info.textContent)container.append(info);
    if(slot?.reason==='crew_connect_timeout'&&p.status==='pending'&&slot.state==='review'){
      if(slot.retryable===true){
        container.append(node('p','Связь прервалась до отправки. Проверьте связь. Можно отправить эту же запись с вложениями.','ed-note'));
        if(tgOwner)container.append(queueButton('Отправить эту запись',async button=>{
          if(fastBusy||!tgOwner||!confirm('Отправить сейчас в @aelita_production «'+p.label+'»?'))return;
          button.disabled=true;lock(true);
          try{
            const r=await talk('retry',{id:p.id,attempt:slot.attempt});
            acceptTg(r.post,p.id);
          }catch(e){
            button.disabled=false;
            container.append(node('p','Статус мог измениться. Сверьте запись в очереди. '+tgError(e),'ed-error'));
            loadQueue();loadCalendar();
          }finally{lock(false)}
        }));
        if(tgOwner)container.append(queueButton('Закрыть без отправки',async button=>{
          if(fastBusy||!tgOwner||!confirm('Снять запись с очереди? Сервер удалит вложения.'))return;
          button.disabled=true;lock(true);
          try{
            const r=await api({action:'social_resolve',id:p.id,platform:'telegram',attempt:slot.attempt,decision:'skip'});
            if(r.ok!==true)throw Error();
            if(latest===p.id)t('receipt').replaceChildren(node('strong','Снято с очереди без отправки.'));
            if(pendingTg&&tgId===p.id)await keepCancelled();
            loadQueue();loadCalendar();
          }catch(e){button.disabled=false;container.append(node('p',tgError(e),'ed-error'))}
          finally{lock(false)}
        }));
        return;
      }
      container.append(node('p','Нет подтверждения безопасного повтора. Сверьте запись и канал.','ed-error'));
    }
    if(!tgOwner||m.removed||slot?.reason==='connection_changed'||p.status==='skipped')return;
    if((!slot&&p.cancellable&&Date.parse(p.scheduledAt)>Date.now())||
       (m.published&&Date.now()-m.published<169200000&&(!m.removeAt||m.removeAt>Date.now()+20000)))
      container.append(queueButton(slot?'Изменить текст':'Изменить текст и время',btn=>editTelegram(container,p,btn)));
    if(!slot)return;
    const act=async (button,remove)=>{
      if(remove&&!window.confirm('Удалить из @aelita_production '+(m.count>1?'весь альбом из '+m.count+' фото':'пост')+' «'+p.label+'»? Восстановить его нельзя.'))return;
      button.disabled=true;const msg=node('p','Проверяем Telegram…','ed-note');container.append(msg);
      try{
        const r=await talk(remove?'remove':'status',{id:p.id,attempt:slot.attempt});
        if(r.post?.id!==p.id||r.post.delivery?.channels?.telegram?.attempt!==slot.attempt)throw Error();
        if(pendingTg&&tgId===p.id)acceptTg(r.post,p.id);
        else if(latest===p.id)showReceipt(r.post);
        loadQueue();loadCalendar();msg.textContent=r.post.tg.removed?'Удалено из канала.':'Статус обновлён.';
      }catch(e){msg.textContent=tgError(e);msg.classList.add('ed-error')}finally{button.disabled=false}
    };
    if(m.published&&Date.now()-m.published<172800000)container.append(queueButton('Удалить из Telegram',b=>act(b,true)));
    if(!m.published||m.ttl)container.append(queueButton('Сверить статус',b=>act(b,false)));
  }
  function showReceipt(p){
    clearTimeout(timer);latest=p.id;
    const box=t('receipt'),slot=p.delivery.channels.telegram;
    box.replaceChildren(node('strong',p.tg.removed?'Удалено из Telegram':p.tg.published?'Опубликовано в Telegram':p.status==='skipped'?'Снято с очереди':slot?.retryable?'Нет связи с CREW':slot?'Нет подтверждения. Сверьте канал':'Запланировано · '+date(p.scheduledAt)),node('p',p.label));
    if(slot?.url&&/^https:\/\/t\.me\/aelita_production\/\d+$/.test(slot.url)){
      const a=node('a','Открыть пост ↗');a.href=slot.url;a.target='_blank';a.rel='noopener noreferrer';box.append(a)
    }
    tgControls(box,p);
    if(p.tg.removeAt&&!p.tg.removed&&!p.tg.issue&&p.tg.removeAt>Date.now()-5000&&p.tg.removeAt-Date.now()<=900000){
      timer=setTimeout(async()=>{
        if(latest!==p.id)return;
        try{
          const r=await talk('status',{id:p.id,attempt:slot.attempt});
          if(latest===p.id&&r.post.tg.removed){showReceipt(r.post);loadQueue();loadCalendar()}
        }catch{}
      },Math.max(3000,p.tg.removeAt-Date.now()+2500));
    }
  }
  function acceptTg(p,id){
    if(!p||p.id!==id||!p.tg||!p.delivery?.channels||!Number.isFinite(Date.parse(p.scheduledAt)))throw Error();
    const slot=p.delivery.channels.telegram;
    const published=p.status==='published'&&Number.isSafeInteger(p.tg.published)&&p.tg.published>0&&
      !!slot?.attempt&&slot.state==='sent';
    const planned=p.status==='pending'&&p.tg.instant===false&&!slot&&p.cancellable===true&&
      (id!==tgId||t('when').value==='later');
    const waiting=p.status==='pending'&&slot?.attempt&&['review','sending'].includes(slot.state);
    if(!published&&!planned&&!waiting)throw Error();
    if(id===tgId&&pendingTg){
      if(published||planned)clearTgDraft();
      else{editFast();pendingNotice()}
    }
    if(!pendingTg||tgId===id){
      showReceipt(p);
      t('receipt').scrollIntoView({block:'center'});
    }
    calendarDate=local(Date.parse(p.scheduledAt)).slice(0,10);
    $('queue-view').value=published?'history':slot?.state==='review'?'review':'queue';
    showFirstPage();loadCalendar();
  }
  async function keepCancelled(){
    // Only a definitive cancellation permits reuse of this content as a different post.
    pendingTg='';tgId='web-'+crypto.randomUUID();
    editFast();
    await saveTgDraft();
    note('Запись отменена. Текст и вложения остались в черновике.');
  }
  if(t('lookup'))t('lookup').onclick=async()=>{
    if(fastBusy||!pendingTg||!tgOwner||$('tg').hidden)return;
    lock(true);note('Ищем запись в журнале…');
    try{
      const r=await talk('lookup',{id:tgId,digest:pendingTg});
      if(r.post===null){
        await saveTgDraft();pendingTg='';
        t('receipt').replaceChildren();
        note('Запись пока не найдена. Проверьте канал. Если нужно, откройте предпросмотр ещё раз. Номер записи сохранён.');
        return;
      }
      if(r.post?.id===tgId&&r.post.status==='skipped'&&r.post.tg&&!r.post.tg.published&&
        (!r.post.delivery?.channels?.telegram||r.post.delivery.channels.telegram.state==='skipped')){await keepCancelled();t('receipt').replaceChildren();return}
      acceptTg(r.post,tgId);
    }catch(e){pendingNotice()}
    finally{lock(false)}
  };
  if(t('release'))t('release').onclick=()=>{
    if(fastBusy||!pendingTg||!confirm('Убрать текст и фото из этой вкладки? Запись в очереди не изменится и может выйти в канале. Не отправляйте её заново.'))return;
    clearTgDraft();note('Форма очищена. Проверьте прежнюю запись в очереди.');
  };
  if(t('send'))t('send').onclick=async()=>{
    if(!checked||fastBusy||pendingTg||$('tg').hidden)return;
    const {post,preview,digest}=checked;
    lock(true);
    try{
      // The per-tab marker precedes the request. A reload must never start another send.
      try{await saveTgDraft(digest)}catch{note('Не удалось сохранить черновик. Отправки не было. Оставьте вкладку открытой.',true);return}
      pendingTg=digest;
      t('receipt').replaceChildren();latest='';clearTimeout(timer);
      note(post.when==='now'?'Отправляем…':'Сохраняем в очереди…');
      const r=await talk('save',{post,preview});
      acceptTg(r.post,post.id);
    }catch(e){
      if(pendingTg){
        editFast();pendingNotice();
        if(e.code&&messages[e.code])note(messages[e.code]+' Сверьте запись. Черновик сохранён.',true);
      }
    }finally{lock(false)}
  };

  loadProjects();
})();
