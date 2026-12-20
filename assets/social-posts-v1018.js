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
    const state = post.status === 'imported' ? 'Из прежней очереди' : post.status === 'skipped' ? 'Отменён' :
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
    if (texts.length) actions.append(queueButton('Скопировать в черновик', () => fillPost(post, true)));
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
      const checkedTime = Date.parse(sender?.checkedAt);
      if (!Number.isFinite(checkedTime)) {
        status('worker-status', 'Первый запуск отправителя ещё не зарегистрирован. Записи сохраняются в очереди.');
        return;
      }
      const checked = date(sender.checkedAt);
      const age = Date.now() - checkedTime;
      if (age < 0 || age >= 5 * 60_000) {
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
        if (ready.length) notes.push('Готовы к отправке: ' + ready.join(', ') + '.');
        if (blocked.length) notes.push('Отправитель не может прочитать подключение: ' + blocked.join(', ') + '. Очередь для этих площадок ждёт.');
        if (waiting.length) {
          notes.push('Ожидают проверки таймером: ' + waiting.join(', ') + '.');
        }
        if (waiting.length || blocked.length) senderStatusTimer = setTimeout(loadWorkerStatus, 30_000);
        if (!ready.length && !blocked.length && !waiting.length) notes.push('У проекта пока нет готовых подключений.');
        status('worker-status', notes.join(' '), blocked.length > 0);
        return;
      }
      const ready = sender?.platforms?.map(id => channels.find(channel => channel.id === id)?.label).filter(Boolean) || [];
      status('worker-status', !sender.enabled ? 'Таймер работает. Отправка выключена. Проверено — ' + checked + '.' :
        ready.length ? 'Отправка включена для площадок: ' + ready.join(', ') + '. Проверено — ' + checked + '.' :
        'Таймер работает. Ключи площадок пока не заданы. Проверено — ' + checked + '.');
    } catch (_) { if (current()) status('worker-status','Статус отправителя недоступен. Обновите очередь, чтобы повторить проверку.', true); }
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
    $('connect-help').textContent = help;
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
      if (action !== 'check' && project.id === $('project').value) closeReview();
      const messages = { disconnect:'Площадка отключена.', check:'Доступ подтверждён · ', save:'Подключено · ' };
      status('connect-status', messages[action] + (action === 'disconnect' ? '' : result.connections[platform].label));
      if (action === 'save') await loadProjects(dirty || editing || busy ? $('project').value : project.id);
      else loadWorkerStatus();
    } catch (error) {
      if (error.code === 'social_link_changed' || error.code === 'not_authenticated' || error.code === 'social_owner_required') {
        await loadConnections(project.id);
      }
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
    if (projects.length) { loadWorkerStatus(); loadQueue(); }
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

  loadProjects();
})();
