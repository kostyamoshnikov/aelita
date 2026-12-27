(function () {
  'use strict';

  const $ = name => document.getElementById('crew-' + name);
  const endpoint = 'https://api.aelita-production.ru/admin/site-edit';
  const errors = {
    not_authenticated: 'Войдите в админку снова.',
    crew_store_invalid: 'Сервер не смог прочитать данные проекта.',
    crew_store_busy: 'Данные изменяются. Попробуйте ещё раз.',
    crew_project_conflict: 'Данные проекта уже изменились. Обновите состав. Черновик остался в форме.',
    crew_people_review: 'Коллега изменил состав. Сверьте актуальный список и ваш черновик.',
    crew_not_confirmed: 'Сервер не подтвердил сохранение. Проверьте задачу в CREW перед повторной отправкой.',
    crew_task_conflict: 'Задача уже изменилась. Откройте её снова.',
    crew_task_locked: 'Задачи этого проекта доступны только для просмотра.',
    invalid_assignees: 'Проверьте исполнителей и выберите участников с уникальными именами.',
    bad_project_target: 'Проверьте адреса площадок. Для Telegram нужен @канал или ID, для VK и Instagram — ID.',
    bad_members: 'Укажите имя каждого участника.',
    bad_schedule_rows: 'Проверьте время и название каждой записи.',
    bad_task_deadline: 'Проверьте дату срока.',
    crew_import_conflict: 'В файле есть записи, которые расходятся с сохранёнными. Импорт не изменил данные.',
    bad_import: 'Файл не соответствует формату переноса CREW.',
    preview_required: 'Сначала заново проверьте выбранный файл.',
    schedule_not_configured: 'Модуль расписания выключен в настройках проекта.'
  };
  const panels = ['tasks','schedule','people'];
  let seq = 0, paneSeq = 0, dialogSeq = 0, current = null, day = null;
  let pane = 'tasks', taskPage = 1, draftDirty = false, saving = false, upload = null;
  // Only UI destinations can be requested. Roles, project data and authorization stay server-side.
  const entry = new URL(location.href);
  let launch = panels.includes(entry.searchParams.get('crewPane')) ? entry.searchParams.get('crewPane') : '';
  const compose = launch === 'tasks' && entry.searchParams.get('compose') === 'task';
  let peopleChecked = 0, peopleRequest = null;
  const timestamp = new Intl.DateTimeFormat('ru-RU', {dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Moscow'});

  function token() {
    try { return window.AelitaStaffSession?.read()?.adminToken || localStorage.getItem('aelita_admin_token') || ''; }
    catch (_) { return ''; }
  }
  const actor = token();

  async function api(action, data = {}) {
    if (!actor || token() !== actor) throw { code:'not_authenticated' };
    const response = await fetch(endpoint, { method:'POST', cache:'no-store', signal:AbortSignal.timeout(25000),
      headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + actor }, body:JSON.stringify({ action, ...data }) });
    const result = await response.json();
    if (token() !== actor) throw { code:'not_authenticated' };
    if (!response.ok || result?.error) throw { code:result?.error };
    if (['crew_task_create','crew_task_edit','crew_task_status'].includes(action)) {
      const task = result?.task;
      if (result?.ok === false || !task || task.id !== data.id || task.project !== data.project ||
          typeof task.revision !== 'string' || !task.revision ||
          (action === 'crew_task_status' && task.status !== data.status)) {
        throw {code:'crew_not_confirmed'};
      }
    }
    return result;
  }

  function el(tag, value, css) {
    const item = document.createElement(tag);
    if (value != null) item.textContent = value;
    if (css) item.className = css;
    return item;
  }

  function status(name, value, error = false) {
    $(name).textContent = value;
    $(name).classList.toggle('ed-error', error);
  }

  function errorText(err) {
    return errors[err?.code] || 'Не удалось выполнить запрос. Попробуйте ещё раз.';
  }

  function button(label, click, css = 'ed-quiet') {
    const control = el('button', label, css);
    control.type = 'button';
    control.addEventListener('click', click);
    return control;
  }

  function input(label, name, value = '', { type = 'text', required = false, max } = {}) {
    const wrapper = el('label', label);
    const control = el(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') control.type = type;
    else control.rows = 3;
    control.className = 'ym-disable-keys';
    control.name = name; control.value = value; control.required = required;
    if (max) control.maxLength = max;
    wrapper.append(control);
    return wrapper;
  }

  function select(label, name, options, value) {
    const wrapper = el('label', label);
    const control = el('select'); control.name = name;
    control.append(...options.map(option => new Option(option, option)));
    control.value = value;
    wrapper.append(control);
    return wrapper;
  }

  function check(label, name, checked = false) {
    const wrapper = el('label', null, 'crew-check');
    const control = el('input');
    control.type = 'checkbox'; control.name = name; control.checked = checked;
    wrapper.append(control, document.createTextNode(label));
    return wrapper;
  }

  function field(form, key) { return form.elements.namedItem(key); }

  function date(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value.split('-').reverse().join('.') : value || '';
  }

  function startDialog(section, title, contents) {
    const dialog = $('dialog');
    dialog.dataset.adminTouchSection = section;
    $('dialog-title').textContent = title;
    $('dialog-body').replaceChildren(contents);
    status('dialog-status','');
    draftDirty = false;
    if (!dialog.open) dialog.showModal();
  }

  function closeDialog() {
    if (saving || (draftDirty && !window.confirm('Закрыть форму без сохранения?'))) return;
    ++dialogSeq;
    draftDirty = false;
    $('dialog').close();
  }

  function editor(section, title, controls, save, label = 'Сохранить') {
    ++dialogSeq;
    const form = el('form',null,'crew-field');
    const footer = el('div',null,'ed-actions');
    const submit = el('button',label); submit.type = 'submit';
    const feedback = el('p');
    feedback.setAttribute('role','alert');
    feedback.tabIndex = -1;
    footer.append(submit); form.append(...controls, feedback, footer);
    form.addEventListener('input', () => { draftDirty = true; });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (saving) return;
      saving = true; submit.disabled = true;
      feedback.textContent = '';
      try {
        await save(form);
        draftDirty = false;
        ++dialogSeq;
        $('dialog').close();
      } catch (err) {
        feedback.className = 'ed-error';
        feedback.textContent = errorText(err);
        feedback.focus();
      }
      finally { saving = false; submit.disabled = false; }
    });
    startDialog(section,title,form);
    return form;
  }

  async function listProjects(preferred = '') {
    const ticket = ++seq;
    ++paneSeq;
    peopleChecked = 0;
    current = null; day = null;
    $('project-note').textContent = '';
    $('work').hidden = true;
    $('export').disabled = true;
    $('social').hidden = true;
    $('edit-project').hidden = true;
    $('project-retry').hidden = true;
    $('project').disabled = true;
    $('project').replaceChildren();
    status('status','Загружаем проекты…');
    try {
      const scope = $('scope').value;
      const { projects } = await api('crew_projects',{ scope });
      if (ticket !== seq) return;
      $('project').replaceChildren(...projects.map(project => new Option(project.name,project.id)));
      $('project').disabled = !projects.length;
      if (launch && !preferred && scope === 'active') {
        const first=projects.find(p=>!p.archived && (launch==='people' || p[launch]));
        if(first) preferred=first.id;
      }
      if (projects.some(project => project.id === preferred)) $('project').value = preferred;
      if (projects.length) await loadProject();
      else status('status',scope === 'archive' ? 'Архив пока пуст.' : 'Текущих проектов пока нет.');
    } catch (err) {
      if (ticket !== seq) return;
      status('status',errorText(err),true);
      $('project-retry').hidden = false;
    }
  }

  async function loadProject() {
    const project = $('project').value;
    if (!project) return;
    const ticket = ++seq;
    ++paneSeq;
    taskPage = 1; current = null; day = null;
    $('work').hidden = true;
    $('project-note').textContent = '';
    $('project-retry').hidden = true;
    $('edit-project').hidden = true;
    $('social').hidden = true;
    $('export').disabled = true;
    status('status','Открываем проект…');
    try {
      const result = await api('crew_project',{ project });
      if (ticket !== seq) return;
      current = result;
      peopleChecked = Date.now();
      $('people-reload').disabled = false;
      $('project-note').textContent = [result.project.dates,result.project.archived ? 'Архивный проект' : ''].filter(Boolean).join(' · ');
      $('work').hidden = false;
      $('edit-project').hidden = project === '_team';
      $('export').disabled = false;
      $('social').hidden = !result.project.posts || result.project.archived;
      $('social').href = '/admin/social-posts/?project=' + encodeURIComponent(project);
      status('status','');
      for (const control of document.querySelectorAll('[data-crew-pane]')) {
        control.hidden = control.dataset.crewPane === 'tasks' ? !result.project.tasks :
          control.dataset.crewPane === 'schedule' ? !result.project.schedule : false;
      }
      const target = launch;
      if (target) {
        launch = '';
        pane = target;
        const clean=new URL(location.href);
        clean.searchParams.delete('crewPane');
        clean.searchParams.delete('compose');
        history.replaceState(history.state,'',clean);
      }
      if (pane === 'tasks' && !result.project.tasks || pane === 'schedule' && !result.project.schedule) pane = 'people';
      switchPane(pane);
      if (target) {
        if (pane !== target) {
          status('status',(target==='schedule'?'Расписание':'Задачи')+' для этого проекта недоступны. Выберите другой проект.');
        } else if (compose && pane==='tasks' && !result.project.archived && !$('dialog').open) {
          newTask();
        } else {
          document.querySelector('[data-crew-pane="'+pane+'"]')?.scrollIntoView({block:'center'});
        }
      }
    } catch (err) {
      if (ticket !== seq) return;
      status('status',errorText(err),true);
      $('project-retry').hidden = false;
    }
  }

  function switchPane(next) {
    if (!current) return;
    pane = next;
    ++paneSeq;
    for (const name of panels) $('panel-' + name).hidden = name !== next;
    for (const control of document.querySelectorAll('[data-crew-pane]')) control.setAttribute('aria-pressed',String(control.dataset.crewPane === next));
    if (next === 'tasks') loadTasks();
    else if (next === 'schedule') loadDay(day?.day || '');
    else {
      renderPeople();
      refreshPeople();
    }
  }

// A link is data, never markup. Accept only a single recognised, same-origin staff route.
function taskRefs(description){
  const links=[];
  for(const line of String(description||'').split(/\r?\n/)){
    try{
      const u=new URL(line.trim());
      if(u.origin!==location.origin||u.pathname!=='/admin/'||u.username||u.password||u.searchParams.get('view')!=='full')continue;
      const kind=u.hash==='#orders'?'workOrder':u.hash==='#participants'?'workEvent':'';
      if(!kind||u.searchParams.size!==2)continue;
      const id=u.searchParams.get(kind);
      if(!id||!/^[a-zA-Z0-9._:-]{1,180}$/.test(id))continue;
      if(!links.some(x=>x.kind===kind))links.push({kind,id,href:u.pathname+u.search+u.hash,line});
    }catch{/* regular description */}
  }
  return links;
}
  async function loadTasks() {
    const project = current?.project.id;
    if (!project) return;
    const ticket = ++paneSeq;
    $('task-list').replaceChildren();
    $('task-pages').hidden = true;
    $('new-task').hidden = current.project.archived;
    status('task-status','Загружаем задачи…');
    try {
      const data = await api('crew_tasks',{ project,view:$('tasks-view').value,page:taskPage });
      if (ticket !== paneSeq) return;
      const items = data.items.map(task => {
        const row = el('li');
        const deadline = task.deadline ? 'Срок ' + date(task.deadline) : '';
        const title = el('h3'); title.append(button(task.title,() => showTask(task.id)));
        row.append(title,el('p',[task.status,task.priority,deadline].filter(Boolean).join(' · '),'crew-meta'));
        if (task.assignees.length) row.append(el('p',task.assignees.join(', ')));
        return row;
      });
      $('task-list').replaceChildren(...items);
      taskPage = data.page;
      $('task-pages').hidden = data.pages <= 1;
      $('task-prev').disabled = taskPage === 1; $('task-next').disabled = taskPage >= data.pages;
      $('task-page').textContent = 'Страница ' + taskPage + ' из ' + data.pages;
      status('task-status',items.length ? 'Задач в разделе: ' + data.total : 'Подходящих задач пока нет.');
    } catch (err) { if (ticket === paneSeq) status('task-status',errorText(err),true); }
  }

  async function showTask(id) {
    const owner = current;
    if (!owner) return;
    const job = ++dialogSeq;
    startDialog('tasks','Задача CREW',el('p','Загружаем карточку…'));
    try {
      const data = await api('crew_task',{project:owner.project.id,id});
      if (job !== dialogSeq || current !== owner) return;
      const task = data.task, body = el('div',null,'crew-text');
      $('dialog-title').textContent = task.title;
      body.append(el('p',[task.status,task.priority,task.deadline ? 'Срок ' + date(task.deadline) : ''].filter(Boolean).join(' · '),'crew-meta'));
      if (task.assignees.length) body.append(el('p',task.assignees.join(', ')));
      if (task.description) {
        const refs=taskRefs(task.description);
        body.append(el('p',task.description.split('\n').filter(line=>!refs.some(r=>r.line===line)).join('\n')));
        for(const ref of refs){
          const a=el('a',ref.kind==='workOrder'?'Открыть заказ':'Открыть мероприятие');
          a.href=ref.href;a.className='btn-small';body.append(a);
        }
      }
      if (!owner.project.archived) {
        const form = el('form');
        form.append(select('Статус','status',owner.statuses,task.status));
        const apply = el('button','Обновить статус'); apply.type='submit';
        form.append(apply);
        form.addEventListener('submit', async event => {
          event.preventDefault();
          if (saving) return;
          saving=true; apply.disabled=true;
          try {
            await api('crew_task_status',{project:owner.project.id,id,revision:task.revision,status:field(form,'status').value});
            await showTask(id);
            await loadTasks();
          } catch (err) { status('dialog-status',errorText(err),true); }
          finally { saving=false; apply.disabled=false; }
        });
        body.append(form);
        const actions=el('div',null,'ed-actions');
        actions.append(button('Редактировать задачу',()=>newTask(task)),button('Добавить комментарий',()=>commentTask(task)));
        body.append(actions);
      }
      if (data.subtasks.length) {
        const list = el('ul',null,'crew-items');
        for (const row of data.subtasks) { const item=el('li'); item.append(button(row.title,()=>showTask(row.id))); list.append(item); }
        body.append(el('h3','Подзадачи'),list);
      }
      if (data.comments.length) {
        body.append(el('h3','Комментарии'));
        for (const row of data.comments) {
          const when=Date.parse(row.date);
          body.append(el('p',[row.author,Number.isFinite(when)?timestamp.format(when):''].filter(Boolean).join(' · '),'crew-meta'),el('p',row.text));
        }
      }
      $('dialog-body').replaceChildren(body);
    } catch (err) { if (job === dialogSeq) status('dialog-status',errorText(err),true); }
  }

  function newTask(task) {
    const owner=current;
    if (!owner || owner.project.archived) return;
    const id=task?.id || 'W'+crypto.randomUUID();
    const names=el('details');
    names.append(el('summary','Исполнители'));
    const choices=new Set([...(task?.assignees || []),...owner.participants.filter(row=>row.assignable).map(row=>row.name)]);
    for (const name of choices) {
      const item=check(name,'assignee',task?.assignees.includes(name)); item.querySelector('input').value=name; names.append(item);
    }
    if (names.childElementCount === 1) names.append(el('p','У проекта пока нет участников с уникальными именами.'));
    editor('tasks', task ? 'Редактирование задачи' : 'Новая задача', [
      el('p','Проект · '+owner.project.name,'ed-note'),
      input('Название','title',task?.title,{ required:true,max:3000 }),
      input('Описание','description',task?.description,{ type:'textarea',max:30000 }),
      select('Приоритет','priority',owner.priorities,task?.priority || 'Средний'),
      input('Срок по Москве','deadline',task?.deadline,{ type:'date' }),names
    ],async form=>{
      await api(task?'crew_task_edit':'crew_task_create',{ id,project:owner.project.id,...(task?{revision:task.revision}:{}),
        title:field(form,'title').value,description:field(form,'description').value,
        priority:field(form,'priority').value,deadline:field(form,'deadline').value,assignees:new FormData(form).getAll('assignee') });
      if (!task) { $('tasks-view').value='open'; taskPage=1; }
      await loadTasks();
    },task?'Сохранить задачу':'Создать задачу');
  }

  function commentTask(task) {
    if (!current || current.project.archived) return;
    const commentId='W'+crypto.randomUUID();
    editor('tasks','Комментарий к задаче',[input('Комментарий','text','',{type:'textarea',required:true,max:2200})],async form=>{
      await api('crew_task_comment',{project:task.project,id:task.id,commentId,text:field(form,'text').value});
      status('task-status','Комментарий сохранён в задаче «'+task.title+'».');
    });
  }

  function projectEditor(project) {
    const id=project?.id || 'P'+crypto.randomUUID();
    editor('projects', project ? 'Настройки проекта' : 'Новый проект', [
      input('Название','name',project?.name,{required:true,max:140}),input('Даты или период','dates',project?.dates,{max:140}),
      check('Задачи','tasks',project?.tasks ?? true),check('Расписание','schedule',project?.schedule ?? true),
      check('Публикации в соцсетях','posts',project?.posts ?? false),check('В архиве','archived',project?.archived ?? false),
      input('Telegram · @канал или ID','tg',project?.targets?.tg,{max:60}),
      input('ВКонтакте · ID сообщества','vk',project?.targets?.vk,{max:30}),
      input('Instagram · ID аккаунта','ig',project?.targets?.ig,{max:30})
    ],async form=>{
      const switches=Object.fromEntries(['tasks','schedule','posts','archived'].map(key=>[key,field(form,key).checked]));
      const targets=Object.fromEntries(['tg','vk','ig'].map(key=>[key,field(form,key).value]));
      await api('crew_project_save',{project:id,...switches,targets,...(project ? {baseRevision:project.revision} : {}),
        name:field(form,'name').value,dates:field(form,'dates').value});
      $('scope').value=switches.archived?'archive':'active'; await listProjects(id);
    });
  }

  function peopleItems(people) {
    return people.map(person=>{
      const row=el('li'); row.append(el('strong',person.name));
      if (person.role) row.append(el('p',person.role,'crew-meta'));
      if (!person.assignable) row.append(el('p','Уточните имя перед назначением задачи.','crew-meta'));
      return row;
    });
  }

  function renderPeople() {
    if(!current)return;
    $('people-edit').hidden=current.project.archived;
    const query=$('people-search').value.trim().toLocaleLowerCase('ru');
    const all=current.participants;
    const items=query?all.filter(person=>[person.name,person.role].some(value=>value?.toLocaleLowerCase('ru').includes(query))):all;
    $('people-list').replaceChildren(...peopleItems(items));
    status('people-status',all.length ? (query?'Найдено '+items.length+' из '+all.length:'Участников: '+all.length) : 'Участников пока нет.');
  }

  async function refreshPeople(manual = false) {
    if (!current || pane !== 'people' || document.hidden || $('dialog').open || !manual && Date.now()-peopleChecked < 30000) return;
    if (peopleRequest?.project === current.project.id && peopleRequest?.pane === paneSeq) return;
    const job = {project:current.project.id, seq, pane:paneSeq};
    peopleRequest=job;peopleChecked=Date.now();
    $('people-reload').disabled=true;
    const visible=()=>job.seq===seq&&job.pane===paneSeq&&pane==='people'&&current?.project.id===job.project;
    try {
      const next=await api('crew_project',{project:job.project});
      if (!visible() || $('dialog').open) return;
      const changed=next.membersRevision!==current.membersRevision||next.project.archived!==current.project.archived;
      current={...current,participants:next.participants,membersRevision:next.membersRevision,project:next.project};
      if (changed || manual) renderPeople();
      if (changed) $('people-status').textContent += ' · состав обновлён';
    } catch(err) {
      if (visible()) status('people-status',errorText(err),true);
    } finally {
      if (peopleRequest===job){peopleRequest=null;$('people-reload').disabled=false;}
    }
  }

  function repeatRows(initial, fields, title, max) {
    const wrapper=el('div',null,'crew-field'), rows=el('div');
    function add(values={}) {
      if (rows.childElementCount >= max) return;
      const row=el('div',null,'crew-edit-row');
      for (const [fieldName,label,options] of fields) row.append(input(label,fieldName,values[fieldName],options));
      row.append(button('Убрать строку',()=>{row.remove();draftDirty=true;}));
      rows.append(row);
    }
    initial.forEach(add);
    wrapper.append(rows,button(title,()=>{add();draftDirty=true;}));
    return { wrapper, replace(values){rows.replaceChildren();values.forEach(add);}, values:()=>[...rows.children].map(row=>Object.fromEntries(fields.map(([key])=>[key,row.querySelector('[name="'+key+'"]').value]))) };
  }

  function editPeople() {
    const owner=current;
    if (!owner || owner.project.archived) return;
    const fields=repeatRows(owner.participants,[['name','Имя',{required:true,max:120}],['role','Роль в проекте',{max:100}]],'Добавить участника',500);
    fields.wrapper.classList.add('crew-people-editor');
    const review=el('details',null,'crew-people-review');
    review.hidden=true;
    const latestList=el('ul',null,'crew-items');
    let baseRevision=owner.membersRevision, latest=null;
    const copyCurrent=button('Взять актуальный состав в форму',()=>{
      if (saving || !latest || !window.confirm('Заменить черновик актуальным составом проекта?')) return;
      fields.replace(latest.participants);
      baseRevision=latest.membersRevision;
      latest=null;review.hidden=true;draftDirty=false;
      review.closest('form').querySelector('[role=alert]').textContent='Актуальный состав загружен в форму.';
      fields.wrapper.querySelector('input,button')?.focus();
    });
    review.append(el('summary','Актуальный состав на сервере'),latestList,copyCurrent);
    editor('people','Состав проекта',[review,fields.wrapper],async()=>{
      if(latest && !window.confirm('Вы сверили списки? Сохранить состав из вашей формы вместо актуального?')) {
        throw {code:'crew_people_review'};
      }
      try {
        await api('crew_members_save',{project:owner.project.id,baseRevision:latest?.membersRevision||baseRevision,members:fields.values()});
      } catch(err) {
        if(err.code==='crew_project_conflict'){
          latest=null;review.hidden=true;
          const result=await api('crew_project',{project:owner.project.id}).catch(()=>null);
          if(result&&!result.project.archived){
            latest=result;
            latestList.replaceChildren(...peopleItems(result.participants));
            if(!result.participants.length)latestList.append(el('li','Состав пока пуст.'));
            review.hidden=false;review.open=true;
            throw {code:'crew_people_review'};
          }
        }
        throw err;
      }
      await loadProject();
    });
  }

  async function loadDay(selected = '') {
    const project=current?.project.id;
    if (!project) return;
    const job=++paneSeq;
    day=null;
    $('schedule-day').disabled=true; $('schedule-edit').disabled=true; $('schedule-new').disabled=true; $('schedule-copy').disabled=true;
    status('schedule-status','Загружаем расписание…');
    try {
      const data=await api('crew_schedule',{project,day:selected});
      if (job!==paneSeq) return;
      day=data;
      $('schedule-day').replaceChildren(...data.days.map(key=>new Option(date(key),key)));
      $('schedule-day').disabled=!data.days.length; $('schedule-day').value=data.day;
      $('schedule-edit').disabled=current.project.archived || !data.day;
      $('schedule-new').disabled=current.project.archived;
      $('schedule-copy').disabled=!data.events.length;
      $('schedule-list').replaceChildren(...data.events.map(event=>{
        const item=el('li');
        item.append(el('h3',event.what),el('p',[[event.start,event.end].filter(Boolean).join('–'),event.where,event.who].filter(Boolean).join(' · '),'crew-meta'));
        if (event.note) item.append(el('p',event.note,'crew-text'));
        return item;
      }));
      status('schedule-status',data.events.length ? '' : 'На этот день записей пока нет.');
    } catch (err) { if (job===paneSeq) status('schedule-status',errorText(err),true); }
  }

  function editDay(createDay = false) {
    const owner=current, selected=day;
    if (!selected || owner.project.archived) return;
    const existing=!createDay && !!selected.day;
    const dateField=input('Дата','day',existing ? selected.day : '',{type:'date',required:true});
    if (existing) dateField.querySelector('input').readOnly=true;
    const fields=repeatRows(existing?selected.events:[],[
      ['start','Начало',{type:'time'}],['end','Окончание',{type:'time'}],
      ['what','Что',{required:true,max:260}],['who','Участники',{max:260}],['where','Место',{max:200}],['note','Примечание',{max:1200}]
    ],'Добавить строку',150);
    editor('schedule',existing?'Расписание дня':'Новый день',[dateField,fields.wrapper],async form=>{
      const target=field(form,'day').value;
      const events=fields.values();
      if (!existing && selected.days.includes(target)) throw {code:'crew_project_conflict'};
      if (!events.length && (!existing || !window.confirm('Удалить пустой день из расписания?'))) throw {code:'bad_schedule_rows'};
      await api('crew_schedule_save',{project:owner.project.id,day:target,events,baseRevision:selected.baseRevision});
      await loadDay(events.length ? target : '');
    });
  }

  function saveFile(blob, filename) {
    if (window.AelitaMobileFiles) return window.AelitaMobileFiles.save(blob,filename,{guardToken:actor});
    if (actor!==token()) return;
    const url=URL.createObjectURL(blob), link=el('a');
    link.href=url; link.download=filename;
    document.body.append(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  async function exportProject() {
    const owner=current;
    const control=$('export');
    if (!owner || control.disabled) return;
    control.disabled=true;
    status('status','Готовим Excel…');
    try {
      const data=await api('crew_export',{project:owner.project.id});
      if (current!==owner || actor!==token()) return;
      const book=xlsxBlob([
        {name:'Задачи',title:data.project.name+' · Задачи',rows:[['Задача','Статус','Приоритет','Срок','Исполнители'],...data.tasks.map(t=>[t.title,t.status,t.priority,t.deadline,t.assignees.join(', ')])]},
        {name:'Расписание',title:data.project.name+' · Расписание',rows:[['Дата','Начало','Окончание','Что','Участники','Место','Примечание'],...Object.entries(data.schedule).sort().flatMap(([key,rows])=>rows.map(row=>[key,row.start,row.end,row.what,row.who,row.where,row.note]))]},
        {name:'Участники',title:data.project.name+' · Участники',rows:[['Имя','Роль'],...data.members.map(member=>[member.name,member.role])]},
        {name:'Публикации',title:data.project.name+' · Публикации',rows:[['Название','Срок UTC','Состояние','Telegram','ВКонтакте','Instagram'],...(data.posts||[]).map(p=>[p.label,p.scheduledAt,p.status,p.telegram,p.vk,p.instagram])]}
      ]);
      saveFile(book,'aelita-crew-'+owner.project.id+'.xlsx');
      status('status','Файл Excel подготовлен.');
    } catch (err) {
      if (current===owner && actor===token()) status('status',errorText(err),true);
    } finally {
      if (current===owner && actor===token()) control.disabled=false;
    }
  }

  $('gate').hidden=!!actor;
  if (!actor) return;
  $('app').hidden=false;
  $('import-section').hidden=false;
  $('scope').addEventListener('change',()=>listProjects());
  $('project').addEventListener('change',loadProject);
  $('project-retry').addEventListener('click',()=>{
    if ($('project').value) loadProject();
    else listProjects();
  });
  $('close').addEventListener('click',closeDialog);
  $('dialog').addEventListener('cancel',event=>{event.preventDefault();closeDialog();});
  $('new-project').addEventListener('click',()=>projectEditor());
  $('edit-project').addEventListener('click',()=>{if(current)projectEditor(current.project);});
  $('new-task').addEventListener('click',()=>newTask());
  $('tasks-view').addEventListener('change',()=>{taskPage=1;loadTasks();});
  $('task-prev').addEventListener('click',()=>{taskPage--;loadTasks();});
  $('task-next').addEventListener('click',()=>{taskPage++;loadTasks();});
  $('schedule-day').addEventListener('change',()=>loadDay($('schedule-day').value));
  $('schedule-edit').addEventListener('click',()=>editDay());
  $('schedule-new').addEventListener('click',()=>editDay(true));
  $('schedule-copy').addEventListener('click',async()=>{
    const copy=day;
    if(!copy?.events.length)return;
    const content=[date(copy.day),...copy.events.map(event=>[[event.start,event.end].filter(Boolean).join('–'),event.what,event.where,event.who,event.note].filter(Boolean).join(' · '))].join('\n');
    try{await navigator.clipboard.writeText(content);status('schedule-status','День скопирован.');}
    catch(_){status('schedule-status','Не удалось скопировать расписание.',true);}
  });
  $('people-edit').addEventListener('click',editPeople);
  $('people-search').addEventListener('input',renderPeople);
  $('people-reload').addEventListener('click',()=>refreshPeople(true));
  window.addEventListener('focus',()=>refreshPeople());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPeople();});
  $('export').addEventListener('click',exportProject);
  for (const control of document.querySelectorAll('[data-crew-pane]')) control.addEventListener('click',()=>switchPane(control.dataset.crewPane));
  $('import-file').addEventListener('change',()=>{
    upload=null; $('import-apply').hidden=true; $('import-review').disabled=!$('import-file').files.length; status('import-status','');
  });
  $('import-review').addEventListener('click',async()=>{
    const file=$('import-file').files[0];
    if(!file) return;
    $('import-review').disabled=true;
    try {
      if(file.size>2_000_000)throw {code:'bad_import'};
      const bundle=JSON.parse(await file.text());
      const review=await api('crew_import_preview',{bundle});
      if(file!==$('import-file').files[0]) return;
      upload={bundle,proof:review.proof};
      status('import-status','К добавлению '+review.added+'. Уже совпадают '+review.matched+'.');
      $('import-apply').hidden=review.added===0;
    } catch(err) { if(file===$('import-file').files[0]) status('import-status',errorText(err),true); }
    finally { $('import-review').disabled=!$('import-file').files.length; }
  });
  $('import-apply').addEventListener('click',async()=>{
    if(!upload)return;
    const prepared=upload;
    $('import-apply').disabled=true;
    try {
      const saved=await api('crew_import_apply',prepared);
      if(upload!==prepared)return;
      upload=null; $('import-apply').hidden=true; status('import-status','Добавлено записей: '+saved.added+'.'); await listProjects();
    }catch(err){status('import-status',errorText(err),true);}
    finally{$('import-apply').disabled=false;}
  });
  function register() {
    window.AelitaWorkForms?.register('crew-ops',{dirty:()=>draftDirty,busy:()=>saving,visible:()=>$('dialog').open});
  }
  register();
  if (!window.AelitaWorkForms) window.addEventListener('aelita-work-forms-ready',register,{once:true});
  listProjects();
})();
