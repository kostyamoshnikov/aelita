(function(){
 'use strict';
 const API='https://api.aelita-production.ru/crm';
 const KEY='aelita_crm_session_v1';
 const $=s=>document.querySelector(s),root=$('#root'),dialog=$('#editor');
 const labels={audience:'Аудитория и кастинг',workbench:'Порядок в базе',projects:'Проекты и события',contacts:'Контакты',organizations:'Организации',tasks:'Задачи',deals:'Сделки',team:'Команда',dashboard:'Обзор',journal:'Журнал',management:'Управление',segments:'Сегменты рассылки',analytics:'Отчёты',calendar:'Календарь'};
 const roles={owner:'Владелец',manager:'Менеджер',viewer:'Просмотр'};
 const contactRoles={viewer:'Зритель',partner:'Партнёр',artist:'Участник / артист',press:'Пресса',supplier:'Подрядчик',other:'Другое'};
 let orgTypes={venue:'Площадка',partner:'Партнёр',company:'Компания',press:'Медиа',supplier:'Подрядчик',other:'Другое'};
 const stages={new:'Новая',contacted:'Контакт установлен',proposal:'Предложение',negotiation:'Переговоры',agreement:'Договор',won:'Выиграна',lost:'Закрыта без сделки'};
 const pipelines={partnerships:'Партнёрства',touring:'Гастроли',corporate:'Корпоративные показы'};
 const projectStatuses={planning:'Планируется',active:'В работе',completed:'Завершён',cancelled:'Отменён'};
 const projectKinds={project:'Проект',event:'Мероприятие'};
 const statuses={open:'Открыта',in_progress:'В работе',done:'Выполнена',cancelled:'Отменена'};
 const eventKinds={promo_issued:'Отмечена выдача промокода',promo_unlinked:'Связь с промокодом снята',created:'Создана карточка',updated:'Изменена карточка',archived:'В архив',restored:'Восстановлена',erased:'Персональные данные удалены',buyer_contact_removed:'Контакты покупателя удалены',backup_purged:'Копия удалена по сроку (30 дней)',note:'Заметка',merged:'Объединение контактов',created_from_source:'Создано из источника',created_from_csv:'Создано из CSV',source_linked:'Связан источник',source_phone_filled:'Телефон заполнен из источника',reassigned:'Сменён ответственный',bulk_reassigned:'Массовое переназначение',backup_created:'Создана резервная копия',backup_checked:'Проверено восстановление',login:'Вход в CRM',logout:'Выход со всех устройств',logout_current:'Выход из CRM',password_changed:'Изменён пароль',password_reset:'Сброшен пароль',bootstrap:'Создан первый владелец',schema_upgraded:'Включены проекты и мероприятия',task_started:'Задача взята в работу',task_completed:'Задача выполнена',task_reopened:'Задача возвращена',task_cancelled:'Задача отменена'};
 Object.assign(eventKinds,{christmas_prepared:'Подготовлен рождественский заказ',christmas_order_confirm:'Согласована дата рождественского вечера',christmas_order_cancel:'Отменён рождественский заказ',christmas_order_complete:'Рождественский вечер проведён'});
 const fieldNames={name:'имя',emails:'email',phones:'телефон',roles:'тип контакта',city:'город',tags:'метки',organizationIds:'организации',notes:'описание',ownerId:'ответственный',title:'название',description:'описание',status:'статус',priority:'приоритет',dueAt:'срок',contactId:'контакт',organizationId:'организация',dealId:'сделка',pipeline:'воронка',stage:'этап',amountMinor:'плановая сумма',closeDate:'дата',lostReason:'причина отказа',documentLinks:'документы',type:'тип',website:'сайт',projectId:'проект',kind:'тип проекта',startsAt:'начало',endsAt:'окончание',contactIds:'участники',hostContactId:'ведущий',venueOrganizationId:'площадка',sourceRef:'событие каталога',pageUrl:'публичная страница',publicDirectoryId:'связь с публичной карточкой',access:'права доступа'};
 const work=window.AelitaWork;
 const mobile=window.AelitaCrmMobile;
 let bootGeneration=0;
 let incomingCrewVoice=/^#crew-voice=([0-9a-f]{64})$/.exec(location.hash)?.[1]||'';
 if(incomingCrewVoice)history.replaceState(history.state,'',location.pathname+location.search+'#workbench');
 const state={token:'',user:null,tab:'dashboard',offset:0,items:[],lookups:{contacts:[],organizations:[],deals:[],projects:[],staff:[]},filters:{},entity:null,type:null,importItems:[],importCursor:null};
 function currentStaffToken(){
  const shared=window.AelitaStaffSession?.read()?.crmToken;
  if(shared)return shared;
  try{return localStorage.getItem(KEY)||'';}catch{return '';}
 }
 state.token=currentStaffToken();
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const rid=()=>crypto.randomUUID?crypto.randomUUID().replace(/-/g,''):'r'+Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
 const mutate=(action,data={},requestId=rid())=>api({action,...data,request_id:requestId});
 const canRead=t=>t==='audience'?canRead('contacts'):!Object.hasOwn(labels,t)||!['contacts','organizations','tasks','deals','projects'].includes(t)||state.user?.access?.sections?.[t]!=='none';
 const canWrite=(type=state.tab,row=null)=>{if(!state.user||state.user.role==='viewer')return false;const a=state.user.access;if(a&&a.sections[type]&&a.sections[type]!=='write')return false;const x=row||(state.type===type?state.entity:null);return !x||!a||a.editScope==='all'||x.ownerId===state.user.id;};
 const isOwner=()=>state.user&&state.user.role==='owner';
 const canSegments=()=>isOwner()||state.user?.access?.tools?.prepareAudience===true&&state.user?.access?.visibility==='all'&&state.user?.access?.sections?.contacts!=='none'&&state.user?.access?.externalHistory===true;
 const workbenchAllowed=()=>isOwner()||['prepareImport','applyImport','qualityReview','mergeRecords'].some(k=>state.user?.access?.tools?.[k]);
 const date=v=>v?new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'medium',timeStyle:'short'}).format(new Date(v)): 'Не указан';
 const money=v=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'}).format((v||0)/100);
 function clearDownload(){clearTimeout(state.downloadTimer);if(state.downloadURL)URL.revokeObjectURL(state.downloadURL);state.downloadURL=null;$('#download-ready')?.remove();}
 function deliverFile(blob,filename,target=null){
  clearDownload();const url=URL.createObjectURL(blob),box=document.createElement('section'),label=document.createElement('p'),a=document.createElement('a');
  box.id='download-ready';box.className='download-ready';box.setAttribute('aria-label','Подготовленный файл');
  label.className='hint';label.textContent='Файл подготовлен. Ссылка доступна на этой странице 15 минут.';
  a.className='button';a.href=url;a.download=filename;a.textContent='Скачать '+filename;box.append(label,a);
  const place=target&&target.isConnected?target:$('#notice');if(place)place.insertAdjacentElement('afterend',box);else $('#view').prepend(box);
  state.downloadURL=url;a.click();state.downloadTimer=setTimeout(clearDownload,15*60000);
 }
 function notice(s,bad=false){$('#notice').textContent=s||'';$('#notice').className=bad?'error':'';}
 function clearSession(clearStored=true){state.find=null;state.taskDraft=null;state.inviteDraft=null;$('#task-draft-bar')?.remove();state.workbenchDraft=null;state.aiBatchDraft=null;state.workbenchJob=null;state.calendarFilters=null;state.calendarBack=false;clearDownload();clearTimeout(state.indexTimer);state.indexView=null;state.analyticsView=null;state.segmentView=null;state.segmentEditor=null;state.relationship=null;state.directoryJob=null;state.directoryEditor=null;state.publicDirectoryEnabled=false;if(state.backupDownload)state.backupDownload.parts.length=0;state.viewJob=null;state.projectView=null;state.projectRefJob=null;state.editorJob=null;state.opsJob=null;state.assignment=null;state.backupDownload=null;state.backupCreateJob=null;state.backupCreateRequestId=null;state.backupCheckJob=null;state.backupCheckRequests={};state.lastOperation=null;state.journalView=null;state.backupView=null;state.token='';state.user=null;state.items=[];state.entity=null;state.staff=[];state.importItems=[];state.activity=null;state.activityEnabled=false;state.export=null;state.csvImport=null;state.followupJob=null;state.lookups={contacts:[],organizations:[],deals:[],projects:[],staff:[]};if(clearStored){window.AelitaStaffSession?.clear();try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);}catch{}}if(dialog.open)dialog.close();dialog.innerHTML='';dialog.dataset.forced='';mobile?.release();$('#identity').innerHTML='';$('#crm-person').textContent='';}
 async function api(body){
   const requestToken=state.token;
   let res,data;
   try{res=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8',...(requestToken&&body.action!=='status'?{Authorization:'Bearer '+requestToken}:{})},body:JSON.stringify(body),cache:'no-store'});}catch{const err=new Error('Нет соединения с сервером CRM. Повторите проверку соединения.');err.code='crm_connection_unavailable';throw err;}
   try{data=await res.json();}catch{const err=new Error('Сервер CRM вернул неожиданный ответ (HTTP '+res.status+'). Повторите проверку соединения.');err.code='crm_invalid_response';err.status=res.status;throw err;}
   if(!data||typeof data!=='object'||Array.isArray(data)){const err=new Error('Сервер CRM вернул неожиданный ответ (HTTP '+res.status+').');err.code='crm_invalid_response';err.status=res.status;throw err;}
   if(requestToken!==state.token||requestToken!==currentStaffToken())throw Error('Рабочий сеанс изменился.');
   if(!res.ok){if(res.status===401&&!['status','login','password_change','logout','logout_current'].includes(body.action)){if(hasUnsavedWork()){notice('Сеанс истёк. Введённое осталось в форме. Войдите снова, затем повторите сохранение.',true);reauthenticate();}else{clearSession();gate();}}const err=new Error(data.message||'Не удалось выполнить действие. Попробуйте ещё раз.');err.code=data.error;err.details=data.details;err.status=res.status;throw err;}return data;
 }
 function reauthenticate(){
  if(document.getElementById('crm-reauth'))return;
  const box=document.createElement('dialog');box.id='crm-reauth';box.innerHTML='<h2>Войдите снова</h2><p>Изменённая карточка остаётся открыта. Войдите в ту же учётную запись.</p><form><label>Логин или почта<input class="ym-disable-keys" name="login" autocomplete="username" required></label><label>Пароль<input class="ym-disable-keys" name="password" type="password" autocomplete="current-password" required></label><p role="alert"></p><button class="primary">Войти</button><button type="button" data-later>Вернуться к форме</button></form>';
  box.querySelector('form').setAttribute('data-work-untracked','');document.body.append(box);box.querySelector('[data-later]').onclick=()=>box.close();box.onclose=()=>box.remove();box.showModal();
  box.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;try{const r=await api({action:'login',login:f.elements.login.value,password:f.elements.password.value});if(r.user.id!==state.user.id){try{await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+r.token},body:JSON.stringify({action:'logout_current',request_id:rid()})});}catch{}throw Error('Войдите в учётную запись, в которой открыта карточка.');}state.token=r.token;state.user=r.user;window.AelitaStaffSession?.set(r);try{localStorage.setItem(KEY,r.token);}catch{}if(state.editorJob)state.editorJob.token=r.token;box.close();notice('Вход восстановлен. Проверьте данные и повторите сохранение.');}catch(err){f.querySelector('[role=alert]').textContent=err.message;}finally{b.disabled=false;}};
 }
 function gate(){
   root.innerHTML='<section class="panel gate"><div class="eyebrow">Только для команды</div><h1>Вход в CRM</h1><p class="muted">Единый вход в CRM и админку. Используйте логин или подтверждённую почту сотрудника.</p><form id="login"><label for="crm-login">Логин или электронная почта</label><input class="ym-disable-keys" id="crm-login" name="login" autocomplete="username" maxlength="254" required><label for="crm-password">Пароль</label><input class="ym-disable-keys" id="crm-password" name="password" type="password" autocomplete="current-password" maxlength="256" required><p id="login-error" class="form-error" role="alert"></p><button class="primary">Войти</button></form><p class="hint"><a href="/admin/">Вернуться в админку</a></p></section>';
   $('#login').onsubmit=async e=>{
     e.preventDefault();
     const form=e.currentTarget,button=form.querySelector('button'),error=form.querySelector('#login-error');
     if(!form.isConnected||button.disabled)return;
     button.disabled=true;
     error.textContent='';
     try{
       const r=await api({action:'login',login:form.elements.namedItem('login').value,password:form.elements.namedItem('password').value});
       if(!form.isConnected)return;
       state.token=r.token;
       if(window.AelitaStaffSession)window.AelitaStaffSession.set(r);
       else try{localStorage.setItem(KEY,r.token);}catch{}
       state.user=r.user;
       await start();
     }catch(err){
       if(form.isConnected)error.textContent=err.message;
     }finally{
       if(form.isConnected)button.disabled=false;
     }
   };
 }
 function navPins(){try{const x=JSON.parse(localStorage.getItem('aelita-crm-pins:'+state.user.id)||'[]');return Array.isArray(x)?x.filter(k=>Object.hasOwn(labels,k)).slice(0,4):[];}catch{return state.navPins||[];}}
 const NAV_GROUPS=[
   ['Работа',['dashboard','tasks','deals','projects','calendar']],
   ['База',['contacts','audience','organizations']],
   ['Управление',['workbench','journal','analytics','segments','management','team']],
 ];
 function availableTabs(){
   return ['dashboard',...(state.calendarReady&&['deals','tasks'].some(canRead)?['calendar']:[]),
     'projects','contacts','audience','organizations','tasks','deals','journal',...((state.analyticsEnabled||isOwner())?['analytics']:[]),
     ...(workbenchAllowed()?['workbench']:[]),...(canSegments()?['segments']:[]),...(isOwner()?['management','team']:[])].filter(canRead);
 }
 function navButton(tab){
   return '<button type="button" class="crm-section-button" data-tab="'+tab+'"'+(state.tab===tab?' aria-current="true"':'')+'>'+labels[tab]+'</button>';
 }
 function tabs(available=availableTabs()){
   const shortcuts=work.quickTabs('crm',available,navPins());
   const groups=NAV_GROUPS.map(([heading,keys])=>[heading,keys.filter(k=>available.includes(k)&&!shortcuts.includes(k))]).filter(([,keys])=>keys.length);
   const active=available.includes(state.tab)?state.tab:'dashboard';
   return '<div class="crm-navbox crm-directory"><nav class="tabs crm-section-navigation" aria-label="Разделы CRM">'+
     '<div class="crm-section-top"><span class="crm-section-kicker">РАЗДЕЛ CRM</span><strong>'+labels[active]+'</strong></div>'+
     '<div class="crm-quick-tabs">'+shortcuts.map(navButton).join('')+'</div>'+
     (groups.length?'<details class="crm-directory-more"><summary>Все разделы</summary><div class="crm-directory-groups">'+
       groups.map(([title,keys])=>'<section class="crm-directory-group"><h2>'+title+'</h2>'+keys.map(navButton).join('')+'</section>').join('')+
       '</div></details>':'')+'</nav></div>';
 }
 function restoreNavFocus(){
   const nav=root.querySelector('.crm-section-navigation'),current=nav?.querySelector('[aria-current=true]');
   if(current&&!current.closest('details:not([open])'))current.focus({preventScroll:true});
   else if(document.body.classList.contains('crm-compact'))document.querySelector('[aria-controls=crm-sections]')?.focus({preventScroll:true});
   else nav?.querySelector('.crm-directory-more > summary')?.focus({preventScroll:true});
 }
 function shell(){
   const restoreFocus=root.contains(document.activeElement)&&document.activeElement.matches('.crm-directory [data-tab]');
   const available=availableTabs();
   root.innerHTML=tabs(available)+'<details class="crm-nav-settings"><summary>Избранные разделы</summary><p class="hint">До 4 разделов рядом с обзором.</p><div data-nav-pins></div></details><div id="view"></div>';
   const pinBox=root.querySelector('[data-nav-pins]'),pinnable=work.orderTabs('crm',available).filter(k=>k!=='dashboard');
   pinBox.innerHTML=pinnable.map(k=>'<label><input type="checkbox" data-pin-tab="'+k+'" '+(navPins().includes(k)?'checked':'')+'> '+labels[k]+'</label>').join('');
   pinBox.onchange=e=>{
     if(!e.target.matches('[data-pin-tab]'))return;
     const checked=new Set([...pinBox.querySelectorAll(':checked')].map(x=>x.dataset.pinTab)),key=e.target.dataset.pinTab;
     if(checked.size>4){e.target.checked=false;notice('Можно закрепить до 4 разделов');return;}
     const pins=[...navPins().filter(k=>checked.has(k)&&k!==key),...(e.target.checked?[key]:[])];
     state.navPins=pins;
     try{localStorage.setItem('aelita-crm-pins:'+state.user.id,JSON.stringify(pins));}catch{}
     root.querySelector('.crm-directory')?.replaceWith(document.createRange().createContextualFragment(tabs(available)));
     mobile?.connect();
   };
   mobile?.release();
   renderAccount();
   mountWorkSearch();
   mobile?.mount();
   if(restoreFocus)restoreNavFocus();
 }
 function renderAccount(){
   const name=String(state.user.name||'').trim();
   const displayName=/^(аэлита\s*продакшен|aelita\s*production)$/i.test(name)?'':name;
   $('#crm-person').textContent=[displayName,roles[state.user.role]].filter(Boolean).join(' · ');
   $('#identity').innerHTML='<details class="crm-header-more"><summary>Аккаунт</summary><div class="crm-header-menu">'+
     '<button type="button" data-email>Почта</button><button type="button" data-password>Пароль</button>'+
     '<button type="button" data-logout-all>Выйти на всех устройствах</button></div></details>'+
     '<button type="button" data-logout>Выйти</button>';
 }
 root.addEventListener('keydown',e=>{
   const more=e.target.closest('.crm-directory-more[open]');
   if(e.key==='Escape'&&more){e.preventDefault();more.open=false;more.querySelector('summary').focus({preventScroll:true});}
 });
 window.addEventListener('aelita-staff-session-changed',()=>{clearSession(false);gate();});
 window.addEventListener('storage',e=>{if(e.key===KEY&&!window.AelitaStaffSession&&!e.newValue){clearSession(false);gate();}});

 async function start(){
   bootGeneration++;
   const r=await api({action:'me'});if(r.accessVersion!==1){clearSession();gate();notice('Вход закрыт. Сервер CRM не подтвердил права доступа. Обновите сервер CRM.',true);return;}state.user=r.user;state.importEnabled=r.importEnabled;state.aiBatchReady=r.aiBatchVersion===1;state.externalAllowed=r.user.access?.externalHistory!==false;state.activityEnabled=r.activityEnabled===true&&state.externalAllowed;state.historyEnabled=r.historyEnabled===true&&state.externalAllowed;state.segmentsEnabled=r.segmentsEnabled===true;state.analyticsCompatible=r.analyticsVersion===1;state.analyticsEnabled=r.analyticsEnabled===true&&state.analyticsCompatible;state.indexEnabled=r.indexEnabled===true&&r.indexVersion===1;state.publicDirectoryEnabled=r.publicDirectoryEnabled===true;state.mailEnabled=r.mailEnabled===true;state.productionReady=r.productionVersion===804&&!!production;state.showEventsReady=r.showEventVersion===1&&!!window.AelitaCrmShowEvents;state.entriesReady=r.entryVersion===1&&!!window.AelitaCrmEntries;state.obligationsReady=r.obligationVersion===1&&!!window.AelitaCrmObligations;state.settlementReady=r.settlementVersion===1&&!!window.AelitaCrmSettlement;state.calendarReady=r.calendarVersion===1&&!!window.AelitaCrmCalendar;state.christmasEditorialReady=r.christmasEditorialVersion===1;state.christmasCmsReady=r.christmasCmsVersion===1&&!!window.AelitaChristmasCms;state.christmasQRReady=r.christmasQRVersion===1&&r.christmasQREnabled===true;state.christmasBookingsReady=r.christmasBookingVersion===1&&r.christmasBookingsEnabled===true&&!!window.AelitaChristmasBookings;state.organizationContactsReady=r.organizationContactVersion>=1;if(state.productionReady)orgTypes=production.orgTypes;
   if(r.user.mustChange){passwordForm(true);return;}
   if(r.identityVersion>=796&&!r.user.emailVerified){emailForm(true);return;}
   if(r.user.smmProject){
     const token=window.AelitaStaffSession?.read()?.adminToken;
     if(!token){clearSession();gate();notice('Не удалось открыть рабочий сеанс SMM. Войдите снова.',true);return;}
     location.replace('/admin/social-posts/?project='+encodeURIComponent(r.user.smmProject));
     return;
   }
   state.lookups=await api({action:'lookups'});
   const incoming=new URLSearchParams(location.search), initialTab=incomingCrewVoice?'workbench':incoming.get('workTab')||location.hash.slice(1);
   const crewVoiceUnavailable=Boolean(incomingCrewVoice&&!(state.aiBatchReady&&r.crewVoiceDraftVersion===1));
   if(incomingCrewVoice&&!crewVoiceUnavailable){
     const draft=state.aiBatchDraft||={};
     draft.crewVoiceId=incomingCrewVoice;
     draft.open=true;
     incomingCrewVoice='';
   }
   state.workInitial=true;
   state.tab=work.tabValid('crm',initialTab)&&canOpenTab(initialTab)?initialTab:'dashboard';
   shell();await showTab(state.tab);
   if(incoming.get('deskNew')==='contact' && state.tab==='contacts' && !state.entity &&
      canWrite('contacts') && !state.find && !state.taskDraft && !state.inviteDraft && !dialog.open) {
     const next=new URL(location.href);
     next.searchParams.delete('deskNew');
     history.replaceState(history.state,'',next);
     await guarded(()=>edit('contacts'));
   }
   if(crewVoiceUnavailable)notice('Откройте ссылку под учётной записью владельца CRM с включённым импортом и подключением AELITA CREW.',true);
   if(work.recordValid(incoming.get('workType'),incoming.get('workRecord'))){
     const type=incoming.get('workType'),id=incoming.get('workRecord');
     if(canRead(type)){
       const draft=incoming.get('workDraft');
       if(work.recordValid('contacts',draft)||work.recordValid('organizations',draft))state.workResume={type,id,recipient:draft,show:incoming.get('workDraftShow'),organization:incoming.get('workDraftOrg'),reply:incoming.get('workDraftReply'),addressKey:incoming.get('workDraftChannel'),addressHash:incoming.get('workDraftHash'),address:incoming.has('workDraftAddress')?Number(incoming.get('workDraftAddress')):null};
       await guarded(()=>detail(type,id));
     }
   }
   const showId=new URLSearchParams(location.search).get('show')||'';
   if(state.showEventsReady&&window.AelitaCrmShowEvents.showPattern.test(showId))await guarded(()=>detail('deals',showId));
   const url=new URLSearchParams(location.search),entryId=url.get('entry')||'',entryType=url.get('entryType')||'',entryEntity=url.get('entryEntity')||'';
   if(state.entriesReady&&/^d_[a-f0-9]{24}$/.test(entryId)&&/^[ocpd]_[a-f0-9]{24}$/.test(entryEntity)&&['organizations','contacts','projects','deals'].includes(entryType)){
     state.entryFocus={id:entryId,type:entryType,entity:entryEntity};
     await guarded(()=>detail(entryType,entryEntity));
   }
   const mailContact=url.get('contact')||'',mailId=url.get('mail')||'';
   if(state.entriesReady&&/^c_[a-f0-9]{24}$/.test(mailContact)&&/^\d{13}-[a-f0-9]{24}$/.test(mailId)){
     state.focusMail={contactId:mailContact,id:mailId};await guarded(()=>detail('contacts',mailContact));
   }
   const mailOrganization=url.get('organization')||'';
   if(state.entriesReady&&/^o_[a-f0-9]{24}$/.test(mailOrganization)&&/^\d{13}-[a-f0-9]{24}$/.test(mailId)){
     state.focusMail={organizationId:mailOrganization,id:mailId};await guarded(()=>detail('organizations',mailOrganization));
   }
   state.workInitial=false;
   if(state.entity&&work.recordValid(state.type,state.entity.id))markWorkRoute(state.type,state.entity.id,true);
   else markWorkRoute(state.tab,null,true);
   if(state.inviteDraft)await showInviteDraft();
   if(state.find)await showFind(); // pack-v750: поиск из заказа — после входа
   if(state.taskDraft)await showTaskDraft(); // pack-v751: задача из заказа — после входа
 }
 function hasUnsavedWork(){return !!(dialog.open&&dialog.crmDirty?.()||window.AelitaWorkForms?.hasChanges()||$('#view')?.crmWorkbenchDirty?.()||state.aiBatchDraft?.raw?.trim()||$('#christmas-cms-panel')?.crmCmsDirty?.()||[...root.querySelectorAll('[data-crm-mail-editor]')].some(panel=>panel.crmMailDirty?.()));}
 function canCloseEditor(){if(dialog.dataset.forced==='1')return false;if(window.AelitaWorkForms)return AelitaWorkForms.canClose(dialog);return !dialog.crmDirty?.()||confirm('Закрыть форму без сохранения изменений?');}
 async function leaveMail(){
   if(state.tab==='audience'&&$('#view')?.auCanLeave&&!$('#view').auCanLeave())return false;
   if(state.aiBatchDraft?.applying){notice('Дождитесь результата записи пакета CRM.',true);return false;}
   if(dialog.open){if(!canCloseEditor())return false;dialog.close();}

   if($('#christmas-cms-panel')?.crmCmsBeforeLeave&&!$('#christmas-cms-panel').crmCmsBeforeLeave())return false;
   if(state.tab==='workbench'&&$('#view')?.crmWorkbenchBeforeLeave&&!await $('#view').crmWorkbenchBeforeLeave())return false;
   for(const panel of root.querySelectorAll('[data-crm-mail-editor]')){
     if(panel.crmMailBeforeLeave&&!await panel.crmMailBeforeLeave())return false;
   }
   return true;
 }
 function canOpenTab(tab){
   return canRead(tab)&&(!['team','management'].includes(tab)||isOwner())&&(tab!=='workbench'||workbenchAllowed())&&(tab!=='segments'||canSegments())&&
     (tab!=='calendar'||state.calendarReady&&['deals','tasks'].some(canRead))&&
     (tab!=='analytics'||state.analyticsEnabled||isOwner());
 }
 function markWorkRoute(type,id,replace=false){
   if(state.workInitial||state.workBack||!work.tabValid('crm',type))return;
   const route={type,id:id||null};
   const old=history.state?.aelitaCrm;
   if(!replace&&old?.type===route.type&&old?.id===route.id)return;
   const href=replace?location.pathname+location.search+location.hash:
     id?work.recordUrl(type,id):work.tabUrl('crm',type);
   if(href)history[replace||!old?'replaceState':'pushState']({aelitaCrm:route},'',href);
 }
 function rememberList(){
   if(!state.user||!work.recordSection(state.tab)||!$('#filters'))return;
   work.write('crm:list:'+state.tab,{filters:work.filters(state.tab,state.filters,true),offset:state.offset,scroll:window.scrollY},{actor:state.user.id});
 }
 function recallList(tab){
   const previous=work.read('crm:list:'+tab,{actor:state.user?.id});
   return {filters:work.filters(tab,previous?.filters,true),offset:Number.isInteger(previous?.offset)&&previous.offset>=0?previous.offset:0,
     scroll:Number.isFinite(previous?.scroll)&&previous.scroll>=0?previous.scroll:0};
 }
 document.addEventListener('click',event=>{
   const link=event.target.closest('a[href]');
   if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||
      link.target&&link.target!=='_self'||link.hasAttribute('download')||!root.querySelector('[data-crm-mail-editor]'))return;
   const target=new URL(link.href,location.href);
   if(target.origin!==location.origin||!target.pathname.startsWith('/admin/')||
      target.pathname===location.pathname&&target.search===location.search)return;
   event.preventDefault();
   guarded(async()=>{if(await leaveMail()){rememberList();location.assign(target.href);}});
 });
 window.addEventListener('beforeunload',event=>{if(dialog.open&&dialog.crmDirty?.()||$('#view')?.crmWorkbenchDirty?.()||state.aiBatchDraft?.raw?.trim()){event.preventDefault();event.returnValue='';}});
 window.addEventListener('pagehide',rememberList);
 window.AelitaCrmCanLeave=()=>{const panels=[...root.querySelectorAll('[data-crm-mail-editor]')];if(panels.some(p=>p.crmMailBusy?.())){notice('Дождитесь результата отправки письма.',true);return false;}if($('#view')?.crmWorkbenchDirty?.()||panels.some(p=>p.crmMailDirty?.()))return confirm('Есть несохранённый текст или исходный файл. Уйти со страницы?');return !!window.AelitaWorkForms||!dialog.open||!dialog.crmDirty?.()||confirm('Есть несохранённые изменения карточки. Уйти без сохранения?');};
 window.addEventListener('popstate',event=>guarded(async()=>{
   if(!state.user||state.workInitial)return;
   const route=event.state?.aelitaCrm;
   if(!route||!work.tabValid('crm',route.type)||!canOpenTab(route.type))return;
   const from={type:state.tab,id:state.entity?.id||null};
   if(!await leaveMail()){
     const href=work.recordValid(from.type,from.id)?work.recordUrl(from.type,from.id):work.tabUrl('crm',from.type);
     if(href)history.pushState({aelitaCrm:from},'',href);
     return;
   }
   state.workBack=true;
   try{
     if(work.recordValid(route.type,route.id))await detail(route.type,route.id);
     else await showTab(route.type);
   }finally{state.workBack=false;}
 }));
 async function showTab(tab,queryFromSearch){if(!await leaveMail())return;rememberList();if(!canOpenTab(tab))tab='dashboard';state.workResume=null;state.listReturn=null;state.calendarBack=false;clearDownload();clearTimeout(state.indexTimer);state.indexView=null;state.analyticsView=null;state.segmentView=null;state.segmentEditor=null;state.relationship=null;state.viewJob=null;state.projectView=null;state.projectRefJob=null;state.editorJob=null;state.opsJob=null;state.followupJob=null;state.tab=tab;const saved=typeof queryFromSearch==='string'&&work.recordSection(tab)
     ?{offset:0,filters:{search:queryFromSearch},scroll:0}:recallList(tab);state.offset=saved.offset;state.filters=saved.filters;state.entity=null;state.type=null;state.activity=null;if(!canRead(tab)){state.tab='dashboard';tab='dashboard';}shell();markWorkRoute(tab);notice('');const view=$('#view');view.innerHTML='<p role="status" data-work-loading>Загружаем раздел…</p>';try{
     if(tab==='audience')return await window.AelitaCrmAudience(view,{
       api,mutate,ownerId:state.user.id,owner:isOwner(),editable:x=>canWrite('contacts',x),
       requestId:rid,download:deliverFile,refresh:async()=>{state.lookups=await api({action:'lookups'});}
     });
     if(tab==='dashboard')return await dashboard();if(tab==='analytics')return await analyticsOpen();if(tab==='calendar')return await calendarOpen();if(tab==='workbench'){const resumeJob=state.workbenchJob;state.workbenchJob=null;const result=window.AelitaCrmWorkbench($('#view'),{api,mutate,openSegment:openSavedSegmentRun,resumeJob,draftState:state.workbenchDraft||{},onDraft:d=>{state.workbenchDraft=d;},actor:state.user.id,openRecord:detail,refreshLookups:async()=>{state.lookups=await api({action:'lookups'});}});if(state.aiBatchReady)window.AelitaCrmAiBatch?.mount($('#view'),{api,mutate,draft:(state.aiBatchDraft||={}),requestId:rid,openRecord:(type,id)=>guarded(()=>detail(type,id))});return result;}if(tab==='segments')return await segmentList();if(tab==='team')return await team();if(tab==='journal'){state.journalView={filters:{},cursors:[''],page:0};return await renderJournal();}if(tab==='management'){state.backupView={cursors:[''],page:0};return await management();}state.workRestore=saved.scroll;return await list();}catch(error){if(state.tab!==tab||$('#view')!==view)return;view.innerHTML='<section class="panel"><h1>'+esc(labels[tab])+'</h1><p class="error" role="alert">'+esc(error.message)+'</p><button data-work-retry>Повторить загрузку</button></section>';view.querySelector('[data-work-retry]').onclick=()=>guarded(()=>showTab(tab));}}
 function mountWorkSearch(){
   const host=document.createElement('details');
   host.className='work-search';
   host.innerHTML='<summary>Поиск по CRM</summary><form><input class="ym-disable-keys" type="search" maxlength="160" aria-label="Поиск по CRM" placeholder="Название, имя, email или телефон"><button>Найти</button></form><div class="work-results" role="status"></div>';
   root.querySelector('.crm-navbox')?.after(host);
   const form=host.querySelector('form'),results=host.querySelector('.work-results');
   let sequence=0;
   form.querySelector('input').addEventListener('input',()=>{++sequence;results.replaceChildren();});
   form.onsubmit=async e=>{
     e.preventDefault();
     const search=form.querySelector('input').value.trim(),current=++sequence;
     if(search.length<2){results.textContent='Введите хотя бы два символа.';return;}
     results.textContent='Ищем…';
     try{
       const response=await api({action:'work_search',search});
       if(!host.isConnected||sequence!==current)return;
       results.replaceChildren();
       if(!response.groups.length){results.textContent='Совпадений нет.';return;}
       for(const group of response.groups){
         const title=document.createElement('h3');title.textContent=labels[group.type]+(group.total>group.items.length?' · '+group.items.length+' из '+group.total:'');results.append(title);
         for(const item of group.items){
           const button=document.createElement('button'),meta=document.createElement('small');
           button.type='button';button.dataset.open=item.id;button.dataset.type=item.type;button.textContent=item.title;
           meta.textContent=[item.city,statuses[item.status]||stages[item.status]||projectStatuses[item.status],item.at?date(item.at)+' · МСК':''].filter(Boolean).join(' · ');
           button.append(meta);results.append(button);
         }
         if(group.total>group.items.length&&work.recordSection(group.type)&&canOpenTab(group.type)){
           const more=document.createElement('button');
           more.type='button';
           more.textContent='Продолжить поиск в разделе «'+labels[group.type]+'»';
           more.onclick=event=>{event.stopPropagation();if(host.isConnected&&sequence===current)guarded(()=>showTab(group.type,search));};
           results.append(more);
         }
       }
     }catch(error){if(host.isConnected&&sequence===current)results.textContent=error.message;}
   };
 }
 function calendarOpen(){
   const view=$('#view'),token=state.token;
   window.AelitaCrmCalendar.mount(view,{api,esc,lookups:state.lookups,filters:state.calendarFilters||window.AelitaCrmCalendar.defaults(),
    active:()=>state.tab==='calendar'&&state.token===token&&view.isConnected,
    remember:filters=>{if(state.token===token)state.calendarFilters={...filters};},
    open:(type,id)=>guarded(async()=>{state.calendarBack=true;await detail(type,id);})});
 }
 async function dashboard(){
   const job={token:state.token};state.viewJob=job;
   const [d,t,f]=await Promise.all([api({action:'dashboard'}),api({action:'task_overview'}),api({action:'deal_followups'})]);
   if(state.viewJob!==job||state.token!==job.token||state.tab!=='dashboard')return;
   const stats=[['tasks',d.openTasks,'Открытых задач'],['overdue',d.overdue,'Просрочено'],['contacts',d.contacts,'Контактов'],['organizations',d.organizations,'Организаций'],['projects',d.projects,'Проектов в работе']];
   const shortcuts=[['today',t.mine.today,'На сегодня'],['overdue',t.mine.overdue,'Просроченные'],['week',t.mine.week,'На 7 дней'],['all',t.mine.open,'Все мои'],['none',t.mine.none,'Без срока']];
   $('#view').innerHTML='<h1>Рабочий день</h1><p class="muted">Задачи, следующие действия и текущие договорённости команды.</p><div class="stats" data-work-summary>'+stats.filter(([key])=>canRead(key==='overdue'?'tasks':key)).map(([key,n,label])=>'<div class="stat"><strong>'+n+'</strong><button '+(key==='overdue'?'data-task-view="overdue"':'data-tab="'+key+'"')+'>'+label+'</button></div>').join('')+'</div><section class="panel" data-task-overview style="margin-top:22px"><h2>Мои задачи</h2><p class="hint">Сроки — по Москве. Здесь только незавершённые задачи, назначенные вам.</p><div class="actions task-shortcuts">'+(canRead('tasks')?shortcuts:[]).map(([key,n,label])=>'<button data-task-view="'+key+'" data-task-mine="1">'+label+' · '+n+'</button>').join('')+'</div></section><section class="panel" data-deal-pipeline style="margin-top:22px"><h2>Сделки по этапам</h2><p class="hint">Суммы в CRM — план договорённостей. Статусы CRM не подтверждают платежи.</p><div class="actions">'+Object.entries(stages).map(([k,v])=>'<span class="badge">'+v+': '+(d.deals[k]||0)+'</span>').join('')+'</div><button data-tab="deals" style="margin-top:18px" '+(!canRead('deals')?'hidden':'')+'>Открыть сделки</button></section>'+(canRead('deals')?followupSummary(f.summary):'')+'<section class="panel" data-daily-work><h2>Продолжить работу</h2><div data-daily-jobs></div>'+(isOwner()?'<details><summary>Готовность рабочих сервисов</summary><div data-service-health></div></details>':'')+'</section>';
   const area=$('#view'),tasks=area.querySelector('[data-task-overview]'),pipeline=area.querySelector('[data-deal-pipeline]');
   if(!canRead('tasks'))tasks?.remove();if(!canRead('deals'))pipeline?.remove();
   const followup=[...area.querySelectorAll('section')].find(x=>x.querySelector('h2')?.textContent==='Следующие действия по сделкам');
   for(const node of [area.querySelector('[data-work-summary]'),tasks,followup,pipeline,area.querySelector('[data-daily-work]')])if(node?.isConnected)area.append(node);
   dailyWork(job);
 }

 const workStatus=k=>({uploading:'Загрузка источника',ready:'Предпросмотр готов',running:'Нужно продолжить обработку',prepared:'План ожидает проверки',paused:'Приостановлено',done:'Завершено'})[k]||'Нужна проверка';
 async function adminRead(action){const token=window.AelitaStaffSession?.read()?.adminToken;if(!token)throw Error('Требуется персональный доступ в админку');const r=await fetch('https://api.aelita-production.ru/admin/inbox',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action}),cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.message||({pilot_disabled:'Помощник выключен в настройках',key_not_configured:'Помощник ещё не подключён'})[data.error]||'Сервис не ответил');return data;}
 async function dailyWork(job){const valid=()=>state.viewJob===job&&state.tab==='dashboard'&&state.token===job.token,area=$('[data-daily-jobs]');if(!area)return;const responses=await Promise.allSettled([workbenchAllowed()?api({action:'wb_jobs'}):Promise.resolve({items:[]}),canSegments()&&state.segmentsEnabled?api({action:'segment_jobs'}):Promise.resolve({items:[]})]);if(!valid())return;const rows=[];if(responses[0].status==='fulfilled')for(const x of responses[0].value.items.filter(x=>x.kind==='import'?x.remaining>0:!['done','cancelled'].includes(x.status)).slice(0,4))rows.push('<p><button data-daily-import="'+x.id+'" data-import-kind="'+x.kind+'">'+esc(x.sourceName||'План импорта')+'</button> · '+esc(workStatus(x.status))+'</p>');if(responses[1].status==='fulfilled')for(const x of responses[1].value.items.filter(x=>x.status==='running').slice(0,4))rows.push('<p><button data-daily-segment="'+x.id+'" data-segment-id="'+x.segmentId+'">'+esc(x.segmentName)+'</button> · проверено '+x.progress.scanned+' из '+x.progress.total+'</p>');area.innerHTML=rows.join('')||'<p class="hint">Незавершённых партий и расчётов не найдено.</p>';if(responses.some(x=>x.status==='rejected'))area.insertAdjacentHTML('beforeend','<p class="hint">Часть заданий недоступна. Обновите раздел, чтобы проверить их.</p>');if(!rows.length&&responses.every(x=>x.status==='fulfilled'))$('#view').append(area.closest('[data-daily-work]'));for(const b of area.querySelectorAll('[data-daily-import]'))b.onclick=()=>guarded(async()=>{state.workbenchJob={id:b.dataset.dailyImport,kind:b.dataset.importKind};await showTab('workbench');});for(const b of area.querySelectorAll('[data-daily-segment]'))b.onclick=()=>guarded(()=>openSavedSegmentRun(b.dataset.segmentId,b.dataset.dailySegment));if(!isOwner())return;const health=$('[data-service-health]');health.textContent='Проверяем подключения…';const result=await Promise.allSettled([adminRead('nl_capabilities'),adminRead('ai_capabilities')]);if(!valid()||!health.isConnected)return;const mail=result[0],ai=result[1];health.innerHTML='<dl><dt>Импорт</dt><dd>'+ (state.importEnabled?'Включён':'Выключен — проверьте настройки CRM')+'</dd><dt>Почта рассылок</dt><dd>'+(mail.status==='fulfilled'?(mail.value.mail.configured?'Подключена':'Не подключена — проверьте отправителя'):'Проверка недоступна')+'</dd><dt>Фоновая отправка</dt><dd>'+(mail.status==='fulfilled'&&mail.value.mail.workerReady?'Есть свежий отклик обработчика':'Работа не подтверждена — откройте состояние рассылки')+'</dd><dt>Помощник</dt><dd>'+(ai.status==='fulfilled'&&ai.value.configured?'Подключён; доступность запроса проверяется отдельно':ai.status==='rejected'?esc(ai.reason.message):'Не подключён')+'</dd></dl><a href="/admin/?view=full#news">Открыть рассылку и диагностику</a><button data-health-copy>Скопировать диагностику</button>';health.querySelector('[data-health-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify({checkedAt:new Date().toISOString(),importEnabled:state.importEnabled,newsletter:mail.status==='fulfilled'?{configured:mail.value.mail.configured,workerReady:mail.value.mail.workerReady,workerSeenAt:mail.value.mail.workerSeenAt,flags:mail.value.flags}:{error:String(mail.reason.message)},assistant:ai.status==='fulfilled'?{configured:ai.value.configured}:{error:String(ai.reason.message)}},null,2));notice('Диагностика скопирована');}catch{notice('Копирование недоступно',true);}};}
 function placeEditorReview(form, panel) {
   const footer=form.querySelector(':scope > .actions');
   footer.before(panel);
   panel.tabIndex=-1;
 }
 function showRecordConflict(f,row,type){let box=f.querySelector('[data-save-conflict]');if(!box){box=document.createElement('section');box.dataset.saveConflict='';box.className='panel';placeEditorReview(f,box);}box.innerHTML='<h3>Карточку уже изменили</h3><p>Ваши поля остаются в форме. Сравните с сохранённой карточкой и перенесите нужное в актуальную версию.</p><button type="button" data-compare-current>Сравнить с текущей карточкой</button><button type="button" data-copy-own>Скопировать введённые тексты</button><div data-conflict-fields></div>';box.querySelector('[data-copy-own]').onclick=async()=>{try{await navigator.clipboard.writeText([...f.querySelectorAll('input:not([type=checkbox]):not([type=radio]),textarea')].map(el=>(el.closest('label')?.querySelector('span')?.textContent||el.name)+': '+el.value).join('\n'));notice('Ваши тексты скопированы');}catch{notice('Выделите текст в сохранённой форме',true);}};box.querySelector('[data-compare-current]').onclick=async()=>{try{const current=(await api({action:'get',type,id:row.id})).entity;if(!f.isConnected)return;const own=Object.fromEntries(new FormData(f)),labels={name:'Название / имя',title:'Название',city:'Город',website:'Сайт',notes:'Описание',description:'Описание',ownerId:'Наш сотрудник',emails:'Почта',phones:'Телефоны',status:'Состояние',type:'Тип',dueAt:'Срок'};box.querySelector('[data-conflict-fields]').innerHTML=Object.entries(own).filter(([k])=>k!=='allow_duplicate'&&Object.hasOwn(current,k)&&(Array.isArray(current[k])||typeof current[k]!=='object')).map(([k,v])=>{const value=Array.isArray(current[k])?current[k].join('; '):current[k]??'';return String(v)!==String(value)?'<article><strong>'+esc(labels[k]||'Поле карточки')+'</strong><p>У вас: '+esc(v)+'</p><p>Сохранено: '+esc(value)+'</p></article>':'';}).join('')+'<a href="'+esc(work.recordUrl(type,row.id))+'" target="_blank" rel="noopener">Открыть актуальную карточку отдельно</a>';}catch(e){box.querySelector('[data-conflict-fields]').textContent=e.message;}};}
 const options=(map,value='')=>Object.entries(map).map(([v,l])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(l)+'</option>').join('');
 function projectEventLabel(event){
  const dateLabel=event.datetime?date(event.datetime)+' МСК':'Дата не объявлена';
  const status=event.status==='canceled'?'Отменён':'';
  return [event.title,dateLabel,status,event.city,event.venueName].filter(Boolean).join(' · ');
 }
 const lookup=(type,value='',empty='Не выбрано')=>'<option value="">'+empty+'</option>'+(state.lookups[type]||[]).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===value?'selected':'')+'>'+esc(x.label)+(x.archived?' · архив':'')+'</option>').join('');
 const who=id=>(state.lookups.staffLabels||state.lookups.staff).find(x=>x.id===id)?.label||'Сотрудник';
 function filterStaff(value){return '<option value="">Все</option>'+(state.lookups.staffLabels||state.lookups.staff).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===value?'selected':'')+'>'+esc(x.label)+(x.disabled?' · доступ выключен':'')+'</option>').join('');}
 function citySuggestions(){
  let list=document.getElementById('crm-city-options');
  if(!list){list=document.createElement('datalist');list.id='crm-city-options';root.appendChild(list);}
  list.replaceChildren();for(const city of state.lookups.cities||[]){const option=document.createElement('option');option.value=city;list.appendChild(option);}
 }
 function citySort(t,f){return ['contacts','organizations','projects'].includes(t)?'<label>Сортировка<select name="sort">'+options({updated:'Недавно изменённые',city:'Город · А–Я'},f.sort||'updated')+'</select></label>':'';}
 function toolbar(){
   const f=state.filters,t=state.tab;let extra='';citySuggestions();
   if(t==='contacts')extra='<label>Город<input class="ym-disable-keys" name="city" list="crm-city-options" placeholder="Выберите или введите свой город" maxlength="120" value="'+esc(f.city)+'"></label><label>Метка целиком<input class="ym-disable-keys" name="tag" maxlength="40" value="'+esc(f.tag)+'"></label><label>Тип контакта<select name="contactRole"><option value="">Все</option>'+options(contactRoles,f.contactRole)+'</select></label><label>Источник<select name="source"><option value="">Все</option>'+options({leads:'Заявки сайта',subscribers:'Подписчики',accounts:'Личные кабинеты',invitations:'Пригласительные',csv:'Импорт CSV'},f.source)+'</select></label>';
   if(t==='organizations')extra='<label>Город<input class="ym-disable-keys" name="city" list="crm-city-options" placeholder="Выберите или введите свой город" maxlength="120" value="'+esc(f.city)+'"></label><label>Тип организации<select name="organizationType"><option value="">Все</option>'+options(orgTypes,f.organizationType)+'</select></label>';
   if(t==='projects')extra='<label>Тип<select name="projectKind"><option value="">Все</option>'+options(projectKinds,f.projectKind)+'</select></label><label>Статус<select name="projectStatus"><option value="">Все</option>'+options(projectStatuses,f.projectStatus)+'</select></label><label>Город<input class="ym-disable-keys" name="city" list="crm-city-options" placeholder="Выберите или введите свой город" maxlength="120" value="'+esc(f.city)+'"></label>';
   if(t==='deals')extra+='<label><input type="checkbox" name="venueMissing" '+(f.venueMissing?'checked':'')+'> Показы без привязанной площадки</label>';
   if(t!=='projects')extra+='<label>Проект или событие<select name="projectId">'+lookup('projects',f.projectId,'Все проекты')+'</select></label>';
   const active=['projectId','projectKind','projectStatus','city','tag','contactRole','source','organizationType','archived','venueMissing'].filter(k=>f[k]).length;
   return '<form id="filters" class="toolbar"><label class="search">Поиск<input class="ym-disable-keys" name="search" value="'+esc(f.search)+'" placeholder="Имя, название, почта или метка"></label><label>Ответственный<select name="ownerId">'+filterStaff(f.ownerId)+'</select></label>'+citySort(t,f)+(t==='tasks'?'<label>Статус<select name="status"><option value="">Все</option>'+options(statuses,f.status)+'</select></label><label>Срок (Москва)<select name="dueWindow"><option value="">Любой</option>'+options({today:'Сегодня',overdue:'Просрочено',week:'На 7 дней',none:'Без срока'},f.dueWindow||(f.overdue?'overdue':''))+'</select></label><label class="check"><input name="openOnly" type="checkbox" '+(f.openOnly?'checked':'')+'> Только незавершённые</label>':'')+(t==='deals'?'<label>Воронка<select name="pipeline"><option value="">Все</option>'+options(pipelines,f.pipeline)+'</select></label><label>Этап<select name="stage"><option value="">Все</option>'+options(stages,f.stage)+'</select></label>':'')+'<details class="extra-filters" '+(active?'open':'')+'><summary>Дополнительные фильтры'+(active?' ('+active+')':'')+'</summary><div class="filter-fields">'+extra+'<label class="check"><input name="archived" type="checkbox" '+(f.archived?'checked':'')+'> Архив</label></div></details><div class="actions crm-filter-actions"><button type="submit" class="primary">Найти</button><button type="button" data-clear-filters>Сбросить</button></div></form>';
 }
 function card(x,t){return '<article class="record"><h3><button data-open="'+x.id+'" data-type="'+t+'">'+esc(x.name||x.title)+'</button></h3>'+(state.productionReady?production.badges(t,x):'')+(t==='projects'?'<p class="eyebrow">'+projectKinds[x.kind]+' · '+projectStatuses[x.status]+'</p><p>'+esc(x.startsAt?date(x.startsAt)+' · МСК':'Дата не назначена')+'</p>'+(x.city?'<p class="muted">'+esc(x.city)+'</p>':''):'')+(t==='contacts'?'<p>'+esc(x.city||'Город не указан')+'</p><p>'+esc([(x.emails||[]).join(', '),(x.phones||[]).join(', ')].filter(Boolean).join(' · '))+'</p><div>'+x.roles.map(r=>'<span class="badge">'+contactRoles[r]+'</span>').join('')+'</div>':'')+(t==='organizations'?'<p>'+orgTypes[x.type]+(x.city?' · '+esc(x.city):'')+'</p>':'')+(t==='tasks'?'<p>'+statuses[x.status]+'</p><p class="'+(x.dueAt&&Date.parse(x.dueAt)<Date.now()&&!['done','cancelled'].includes(x.status)?'bad':'muted')+'">'+date(x.dueAt)+' · МСК</p>':'')+(t==='deals'?'<p>'+stages[x.stage]+' · '+pipelines[x.pipeline]+'</p><p>'+money(x.amountMinor)+' <span class="hint">план</span></p>':'')+(['tasks','deals'].includes(t)&&(x.effectiveProjectId||x.projectId)?'<p class="hint">Проект: '+esc((state.lookups.projects||[]).find(p=>p.id===(x.effectiveProjectId||x.projectId))?.label||'Связанный проект')+'</p>':'')+'<p class="meta">'+esc(who(x.ownerId))+(x.archivedAt?' · В архиве':'')+'</p>'+(t==='tasks'&&canWrite('tasks',x)&&!x.archivedAt&&!['done','cancelled'].includes(x.status)?'<div class="actions"><button data-complete="'+x.id+'">Выполнить</button></div>':'')+'</article>';}
 const newRecordLabels={contacts:'Новый контакт',organizations:'Новая организация',projects:'Новый проект',tasks:'Новая задача',deals:'Новая сделка'};
 function listHeading(type,total){
   const primary=canWrite()?'<button type="button" class="primary" data-new>'+newRecordLabels[type]+'</button>':'';
   const csv=isOwner()?'<button type="button" data-export-csv aria-label="Скачать CSV текущей выборки" '+(state.export?'disabled':'')+'>CSV · '+total+'</button>':'';
   const imports=isOwner()&&type==='contacts'?'<details class="crm-list-import"><summary>Импорт</summary><div class="actions"><button type="button" data-csv-import>Импорт CSV</button>'+(state.importEnabled?'<button type="button" data-import>Из существующих данных</button>':'')+'</div></details>':'';
   const followup=type==='deals'?'<button type="button" data-followup-kind="attention">Следующие действия</button>':'';
   const controls=primary+csv+followup+imports+(type==='contacts'?'<button type="button" data-tab="audience">Аудитория и кастинг</button>':'');
   return '<div class="crm-list-heading"><h1>'+labels[type]+'</h1>'+(controls?'<div class="actions crm-list-actions">'+controls+'</div>':'')+'</div>';
 }
 function activeListFilter(filters){
   return Object.entries(filters).some(([key,value])=>key!=='sort'&&Boolean(value));
 }
 function listFilterValues(form){
   const data=new FormData(form), filters=Object.fromEntries(data);
   for(const key of ['archived','overdue','openOnly','venueMissing'])filters[key]=data.has(key);
   return filters;
 }
 function focusFeedback(node){
   node.focus({preventScroll:true});
   node.scrollIntoView?.({block:'nearest'});
 }
 async function applyListFilters(filters){
   const form=$('#filters'),feedback=$('#crm-list-feedback');
   if(!form||!feedback||form.dataset.loading==='true')return;
   const token=state.token,tab=state.tab,controls=[...form.elements].map(el=>[el,el.disabled]);
   const startedInForm=form.contains?.(document.activeElement);
   form.dataset.loading='true';
   form.setAttribute('aria-busy','true');
   controls.forEach(([el])=>el.disabled=true);
   feedback.classList.remove('error');
   feedback.textContent='Загружаем результаты…';
   try{
     await list({filters,offset:0,form,focus:true});
   }catch(error){
     if(state.token===token&&state.tab===tab&&form.isConnected){
       feedback.classList.add('error');
       feedback.textContent=(error.message||'Не удалось обновить результаты.')+' Введённые условия сохранены. Нажмите «Найти» для повтора.';
       if(startedInForm&&(document.activeElement===document.body||form.contains(document.activeElement)))focusFeedback(feedback);
     }
   }finally{
     if(form.isConnected){
       delete form.dataset.loading;
       form.removeAttribute('aria-busy');
       controls.forEach(([el,disabled])=>el.disabled=disabled);
     }
   }
 }
 async function list(view={}){
   state.relationship=null;
   const job={token:state.token},t=state.tab;
   const filters=view.filters??state.filters,offset=view.offset??state.offset;
   const current=()=>state.viewJob===job&&state.token===job.token&&state.tab===t&&(!view.form||view.form.isConnected);
   state.viewJob=job;state.projectView=null;
   let r;
   try{r=await api({action:'list',type:t,offset,...filters});}
   catch(error){
     if(!current())return;
     if(error.code==='not_found'&&filters.projectId){
       const available={...filters};delete available.projectId;
       return list({...view,filters:available,offset:0,warning:'Сохранённый проект больше недоступен. Фильтр по проекту снят.'});
     }
     throw error;
   }
   if(!current())return;
   if(!r.items.length&&r.total>0&&offset){
     const lastPage=Math.max(0,Math.floor((r.total-1)/50)*50);
     if(lastPage!==offset&&!view.correctedOffset)return list({...view,filters,offset:lastPage,correctedOffset:true});
   }
   state.filters=filters;state.offset=offset;state.items=r.items;
   const count='Показано '+r.items.length+' из '+r.total+(offset?' · с '+(offset+1):'');
   const body=t==='deals'&&r.items.length?'<p class="hint crm-board-hint" id="crm-board-hint">Листайте доску в стороны, чтобы увидеть все этапы.</p><div class="board" tabindex="0" role="region" aria-label="Сделки по этапам" aria-describedby="crm-board-hint">'+Object.entries(stages).map(([key,label])=>'<section class="column"><h2>'+label+'</h2>'+r.items.filter(x=>x.stage===key).map(x=>card(x,t)).join('')+'</section>').join('')+'</div>':'<div class="list">'+r.items.map(x=>card(x,t)).join('')+'</div>';
   const empty='<p class="empty">'+(activeListFilter(filters)?'По этим условиям записей нет. Измените или сбросьте фильтры.':(canWrite()?'Пока нет записей. Создайте первую карточку.':'Пока нет записей.'))+'</p>';
   $('#view').innerHTML=listHeading(t,r.total)+toolbar()+'<p id="crm-list-feedback" class="hint crm-list-feedback" role="status" tabindex="-1">'+esc((view.warning?view.warning+' ':'')+count)+'</p>'+(r.items.length?body:empty)+'<div class="pages"><span class="hint">'+esc(count)+'</span>'+(offset?'<button data-prev>Назад</button>':'')+(r.next!==null?'<button data-next="'+r.next+'">Дальше</button>':'')+'<button data-refresh>Обновить</button></div>';
   markWorkRoute(t);
   const restore=state.workRestore;
   state.workRestore=null;
   const tools=document.createElement('div'),form=$('#filters');
   form.before(tools);
   work.mountPresets(tools,{area:'crm',type:t,actor:state.user.id,get:()=>state.filters,
     apply:applyListFilters,reset:()=>applyListFilters({})});
   window.AelitaCrmUsability?.selectMenu(form.querySelector('[name=organizationType]'),'Тип организации');
   window.AelitaCrmUsability?.longMenus(form);
   mobile?.list();
   if(Number.isFinite(restore))window.scrollTo({top:restore,behavior:'instant'});
   window.AelitaCrmUsability?.filterSummary(form,state.filters,key=>{
     const next={...state.filters};delete next[key];
     if(key==='dueWindow')delete next.overdue;
     return applyListFilters(next);
   });
   rememberList();
   form.onsubmit=event=>{event.preventDefault();return applyListFilters(listFilterValues(form));};
   if(view.focus)focusFeedback($('#crm-list-feedback'));
 }
 async function exportCSV(){
   if(!isOwner()||state.export)return;
   const job={type:state.tab,filters:{...state.filters},token:state.token},parts=[];state.export=job;
   const active=()=>state.export===job&&state.token===job.token&&isOwner();
   const button=root.querySelector('[data-export-csv]');if(button)button.disabled=true;
   try{
     let cursor='',filename='';
     do{const r=await api({action:'export_csv',type:job.type,...job.filters,cursor});if(!active())return;parts.push(r.csv);filename=r.filename;cursor=r.next||'';notice('Выгрузка '+labels[job.type].toLowerCase()+': '+r.processed+' из '+r.total);}while(cursor);
     if(!active())return;deliverFile(new Blob(parts,{type:'text/csv;charset=utf-8'}),filename);notice('CSV подготовлен. Выгружены все записи, подходящие выбранным фильтрам. Разрешения на рассылку в CSV не передаются.');
   }catch(err){if(active())notice('Выгрузка не завершена. '+err.message,true);}
   finally{parts.length=0;if(state.export===job){state.export=null;const b=root.querySelector('[data-export-csv]');if(b)b.disabled=false;}}
 }
 const link=(type,id)=>{const x=(state.lookups[type]||[]).find(x=>x.id===id);if(id&&!x)return '<span class="hint">Связь вне вашего доступа</span>';return id?'<button class="name-link" data-open="'+esc(id)+'" data-type="'+type+'">'+esc(x?x.label:'Связанная карточка')+'</button>':'—';};
 const production=window.AelitaCrmProduction?.({state,esc,input,select,options,link,date,money,who,api,mutate,canRead,canWrite,openDialog,dialog,notice,stages,stageNames:{new:'В проработке',contacted:'На связи',proposal:'Предложение отправлено',negotiation:'Переговоры',agreement:'На согласовании',won:'Подтверждён',lost:'Не состоится'}});
 Object.assign(eventKinds,{show_event_linked:'Событие привязано',show_event_unlinked:'Связь снята',show_event_synced:'Сведения события сверены',show_draft_started:'Подготовлен черновик события',show_draft_closed:'Черновик закрыт',show_draft_published:'Событие черновика привязано',show_draft_renewed:'Доступ к черновику обновлён'});
 Object.assign(eventKinds,{interaction_call:'Записан звонок',interaction_meeting:'Записана встреча',interaction_email:'Записано письмо',interaction_message:'Записано сообщение',interaction_other:'Записано общение'});
 Object.assign(fieldNames,{email:'электронная почта организации',phone:'телефон организации'});
 Object.assign(fieldNames,{showPlan:'даты показа',showEvent:'событие',showDraft:'черновик события'});
 Object.assign(fieldNames,{socialLinks:'соцсети',venueDetails:'данные площадки',organizationRoles:'роли в организациях',show:'потенциальный показ',commitment:'обязательство'});
 function mountObligations(view,type,x,job){
   if(!state.obligationsReady||!canRead('tasks')||!['projects','organizations','deals'].includes(type)||type==='deals'&&!x.show)return;
   const panel=document.createElement('section');panel.className='panel production-panel';view.append(panel);
   window.AelitaCrmObligations.mount(panel,type,x,{state,api,esc,date,active:()=>state.viewJob===job&&state.token===job.token&&panel.isConnected});
 }
 function mountEntries(view,type,x,job,related={}){
   if(!state.entriesReady)return;
   const panel=document.createElement('div');
   view.append(panel);
   const focus=state.entryFocus?.entity===x.id&&state.entryFocus.type===type?state.entryFocus.id:null;
   window.AelitaCrmEntries.mount(panel,type,x,{state,active:()=>state.viewJob===job&&state.token===job.token&&panel.isConnected,
    api,mutate,esc,input,select,options,date,openDialog,dialog,edit,notice,
    canWrite:canWrite(type,x)&&!x.archivedAt&&!x.mergedInto,canWriteTasks:canWrite('tasks'),focus});
   if(state.mailEnabled&&state.externalAllowed&&(type==='organizations'||canRead('contacts'))&&window.AelitaCrmMail&&(['organizations','projects'].includes(type)||type==='deals'&&x.show)){
     const mail=document.createElement('section');mail.className='panel production-panel';mail.id='crm-work-mail';view.append(mail);
     window.AelitaCrmEntries.contextMail(mail,type,x,{state,api,esc,date,related,
      active:()=>state.viewJob===job&&state.token===job.token&&mail.isConnected,
      canWriteContact:entity=>canWrite('contacts',entity),canWriteTasks:canWrite('tasks'),edit,canSend:canWrite(type,x)&&(type==='organizations'||canWrite('contacts'))&&!x.archivedAt});
   }
 }
 Object.assign(eventKinds,{entry_edit:'Рабочая запись изменена',entry_delete:'Рабочая запись удалена',entry_restore:'Рабочая запись восстановлена',entry_erased:'Персональные данные записи удалены'});
 async function projectDetail(id){state.analyticsView=null;state.segmentView=null;state.segmentEditor=null;state.relationship=null;
  const job={token:state.token};state.viewJob=job;state.projectView=null;state.projectRefJob=null;state.opsJob=null;state.followupJob=null;state.activity=null;
  const r=await api({action:'get',type:'projects',id});if(state.viewJob!==job||state.token!==job.token)return;
  if(state.tab!=='projects'){state.tab='projects';state.offset=0;state.filters={};shell();}
  const x=r.entity;state.entity=x;state.type='projects';markWorkRoute('projects',x.id);const v={id:x.id,type:['tasks','deals','contacts','organizations'].find(canRead)||'tasks',offset:0,search:'',archived:false,token:state.token,request:0};state.projectView=v;
  $('#view').innerHTML='<div class="actions"><button data-back-list>← Проекты и события</button>'+(canWrite()?'<button data-edit>Редактировать</button><button data-archive>'+(x.archivedAt?'Восстановить':'В архив')+'</button>':'')+'<button data-project-refresh>Обновить карточку</button></div><header class="project-heading"><p class="eyebrow">'+projectKinds[x.kind]+' · '+projectStatuses[x.status]+(x.archivedAt?' · В архиве':'')+'</p><h1>'+esc(x.title)+'</h1><p class="muted">'+esc(x.startsAt?date(x.startsAt)+' · МСК':'Дата не назначена')+(x.endsAt?' — '+esc(date(x.endsAt))+' · МСК':'')+(x.city?' · '+esc(x.city):'')+'</p><p class="hint">Ответственный: '+esc(who(x.ownerId))+'</p></header><section class="panel project-info">'+(x.description?'<p class="project-description">'+esc(x.description)+'</p>':'')+'<dl>'+(x.venueOrganizationId?'<dt>Площадка</dt><dd>'+link('organizations',x.venueOrganizationId)+'</dd>':'')+(x.hostContactId?'<dt>Ведущий / куратор</dt><dd>'+link('contacts',x.hostContactId)+'</dd>':'')+'</dl>'+(x.pageUrl?'<p><a href="'+esc(x.pageUrl)+'" target="_blank" rel="noopener noreferrer">Открыть страницу события на сайте ↗</a></p>':'')+(x.sourceRef?'<details class="project-extra"><summary>Событие сайта</summary><p class="hint">Связь сохранена. Дату, площадку, перенос и отмену можно проверить ниже; внутренний план CRM не меняется автоматически.</p><button data-project-reference>Проверить сведения</button><div id="project-reference" role="status" aria-live="polite"></div></details>':'')+'</section>'+(state.productionReady?production.rolesPanel('projects',x):'')+'<div id="project-summary" aria-live="polite"></div><section class="project-work"><div class="row between"><h2>Работа по проекту</h2>'+(!x.archivedAt?'<div class="actions">'+(canWrite('tasks')?'<button class="primary" data-project-create="tasks">Добавить задачу</button>':'')+(canWrite('deals')?'<button data-project-create="deals">Добавить сделку</button>':'')+(state.productionReady?(canWrite('deals')?'<button data-project-create="deals" data-new-show>Добавить показ</button>':'')+(canWrite('tasks')?'<button data-project-create="tasks" data-new-commitment>Добавить обязательство</button>':''):'')+'</div>':'')+'</div><div class="actions project-sections" aria-label="Связанные записи">'+['tasks','deals','contacts','organizations'].filter(canRead).map(t=>'<button data-project-section="'+t+'" aria-pressed="'+(t===v.type)+'">'+labels[t]+'</button>').join('')+'</div><div id="project-workspace"></div></section><details class="panel project-history"><summary>История и заметки проекта</summary>'+(canWrite()&&!state.entriesReady?'<form id="note" class="inline-form"><label for="note-text">Добавить заметку</label><textarea class="ym-disable-keys" id="note-text" name="text" maxlength="4000" required></textarea><button>Сохранить заметку</button></form>':'')+'<div id="history"></div></details>';
  if($('#note'))$('#note').onsubmit=e=>{e.preventDefault();const f=e.currentTarget,button=f.querySelector('button'),text=f.text.value;button.disabled=true;guarded(async()=>{try{await mutate('note_add',{type:'projects',id,text});if(state.projectView!==v||state.token!==v.token)return;f.reset();await timeline(0);notice('Заметка сохранена');}finally{button.disabled=false;}});};
  mountEntries($('#view'),'projects',x,job);mountObligations($('#view'),'projects',x,job);
  await Promise.all([projectWorkspace(v),timeline(0)]);
 }
 async function projectWorkspace(v){
  if(state.projectView!==v)return;if(!['tasks','deals','contacts','organizations'].some(canRead)){$('#project-workspace').innerHTML='<p class="hint">Связанные разделы недоступны по вашим правам.</p>';return;}const request=++v.request,input={type:v.type,offset:v.offset,search:v.search,archived:v.archived,...(state.productionReady&&v.productionOnly?(v.type==='tasks'?{commitments:true}:v.type==='deals'?{shows:true}:{}):{})};
  const active=()=>state.projectView===v&&state.token===v.token&&request===v.request&&!!$('#project-workspace');
  $('#project-workspace').setAttribute('aria-busy','true');
  try{const r=await api({action:'project_workspace',id:v.id,...input,...(input.offset&&v.revision?{revision:v.revision}:{})});if(!active())return;v.revision=r.revision;state.items=r.items;
   for(const button of root.querySelectorAll('[data-project-section]')){const t=button.dataset.projectSection;button.setAttribute('aria-pressed',String(t===v.type));button.textContent=labels[t]+' · '+(v.archived?r.counts[t].archived:r.counts[t].active);}
   const n=r.summary;$('#project-summary').innerHTML='<div class="stats project-stats">'+[[n.openTasks,'Открытых задач'],[n.overdue,'Просрочено'],[n.openDeals,'Открытых сделок']].map(([n,l])=>'<div class="stat"><strong>'+n+'</strong><span>'+l+'</span></div>').join('')+'</div>'+(n.nextTask?'<p class="project-next">Следующая задача: <button class="name-link" data-open="'+n.nextTask.id+'" data-type="tasks">'+esc(n.nextTask.title)+'</button><span>'+esc(date(n.nextTask.dueAt))+' · МСК · '+esc(who(n.nextTask.ownerId))+'</span></p>':'<p class="hint">Ближайшая задача со сроком не назначена.</p>')+(n.noDeadline?'<p class="hint">Без срока: '+n.noDeadline+' незавершённых задач.</p>':'')+(n.openDeals?'<p class="hint">Открытые договорённости: '+esc(money(n.plannedMinor))+' — план, без подтверждения оплаты.</p>':'');
   $('#project-workspace').innerHTML='<form id="project-filters" class="toolbar"><label class="search">Поиск в связанных записях<input class="ym-disable-keys" name="search" maxlength="160" value="'+esc(v.search)+'"></label><label class="check"><input type="checkbox" name="archived" '+(v.archived?'checked':'')+'> Архив связей</label>'+(state.productionReady&&['tasks','deals'].includes(v.type)?'<label class="check"><input type="checkbox" name="productionOnly" '+(v.productionOnly?'checked':'')+'> '+(v.type==='tasks'?'Только обязательства':'Только показы')+'</label>':'')+'<button>Найти</button></form><p class="hint">Контакты и организации включают прямые связи проекта и связи его действующих задач и сделок. Архив проекта не закрывает задачи и сделки.</p><div class="list project-records">'+r.items.map(x=>card(x,v.type)).join('')+'</div>'+(!r.items.length?'<p class="empty">'+(v.search?'Поиск не дал результатов.':v.archived?'Связанных архивных записей нет.':'Связанных записей пока нет. Участников и партнёров можно выбрать в редакторе проекта.')+'</p>':'')+'<div class="pages"><span class="hint">Показано '+r.items.length+' из '+r.total+(r.offset?' · с '+(r.offset+1):'')+'</span>'+(r.offset?'<button data-project-page="'+Math.max(0,r.offset-50)+'">Назад</button>':'')+(r.next!==null?'<button data-project-page="'+r.next+'">Дальше</button>':'')+'</div>';
   $('#project-filters').onsubmit=e=>{e.preventDefault();const d=new FormData(e.currentTarget);v.search=String(d.get('search')||'');v.archived=d.has('archived');v.productionOnly=d.has('productionOnly');v.offset=0;guarded(()=>projectWorkspace(v));};
  }catch(err){if(active()){if(err.code==='project_changed'){v.offset=0;v.revision=null;}$('#project-workspace').innerHTML='<p class="error">'+esc(err.message)+'</p><button data-project-page="0">Загрузить заново</button>';}}
  finally{if(active())$('#project-workspace').removeAttribute('aria-busy');}
 }
 async function projectReference(){
  const v=state.projectView;if(!v||!state.entity?.sourceRef)return;const job={v,token:state.token};state.projectRefJob=job;const button=$('[data-project-reference]');button.disabled=true;
  try{const r=await api({action:'event_reference',sourceRef:state.entity.sourceRef});if(state.projectRefJob!==job||state.projectView!==v||state.token!==job.token||!$('#project-reference'))return;const x=r.item||r.catalog;
   $('#project-reference').innerHTML=(r.message?'<p class="error">'+esc(r.message)+'</p>':'')+(x?'<p>'+esc(x.title)+'</p><p>'+esc(x.datetime?date(x.datetime)+' · МСК':'Дата не объявлена')+'</p><p>'+esc([x.venueName,x.venueAddress].filter(Boolean).join(' · '))+'</p><p class="hint">Статус источника: '+esc(({published:'Опубликовано, статус продаж проверяется отдельно',on_sale:'В продаже',closed:'Закрыто',canceled:'Отменено',postponed:'Перенесено',open:'Регистрация открыта',draft:'Черновик'})[x.status]||x.status)+'</p>':'')+(r.item?.datetime&&state.entity.startsAt&&Date.parse(r.item.datetime)!==Date.parse(state.entity.startsAt)?'<p class="password-note">Дата источника отличается от внутреннего плана CRM. Проверьте сроки проекта.</p>':'')+'<p class="hint">Внутренние сроки, задачи, билеты и письма не изменялись.</p>';
  }catch(err){if(state.projectView===v&&state.token===job.token&&$('#project-reference'))$('#project-reference').textContent=err.message;}
  finally{if(state.projectRefJob===job&&state.projectView===v)button.disabled=false;}
 }

 function showWorkPanel(host,x,showWork){
   const panel=document.createElement('section');
   panel.className='panel work-show';
   const canAdmin=state.user.adminAccess===true&&state.user.emailVerified===true;
   const showDate=value=>value&&Number.isFinite(Date.parse(value))?date(value)+' · МСК':'';
   const venue=state.lookups.organizations.find(o=>o.id===x.show.venueOrganizationId)?.label;
   const status={published:'Опубликовано',on_sale:'В продаже',closed:'Продажи закрыты',open:'Регистрация открыта',postponed:'Перенесён',canceled:'Отменён',draft:'Черновик'};
   const adminLink=(tab,key,value,label)=>'<a href="/admin/?'+key+'='+encodeURIComponent(value)+'#'+tab+'">'+label+'</a>';
   const render=view=>{
     const current=view?.current,ref=/^(tickets|events):([a-zA-Z0-9_-]{1,120})$/.exec(current?.sourceRef||x.showEvent?.sourceRef||'');
     const when=showDate(current?.datetime||x.showPlan?.confirmedAt||x.showPlan?.plannedAt)||[x.show.dateFrom,x.show.dateTo].filter(Boolean).join(' — ');
     const where=[current?.venueName||venue||x.showPlan?.hall,current?.city||x.show.city].filter(Boolean).join(' · ');
     const needs=[...(!where?['Указать площадку']:[]),...(!when?['Уточнить дату']:[]),
       ...(view?.differences&&Object.values(view.differences).some(Boolean)?['Сверить данные с источником']:[]),
       ...(view?.conflicts?.length?['Проверить пересечения по площадке']:[]),
       ...(showWork?.overdue?['Просроченные задачи: '+showWork.overdue]:[])];
     let links='';
     if(canAdmin&&ref?.[1]==='tickets'){
       links+=adminLink('orders','crmOrders',ref[2],'Заказы по показу');
       links+=adminLink('refunds','crmRefunds',ref[2],'Возвраты по показу');
     }
     if(canAdmin&&ref?.[1]==='events')links+=adminLink('events','crmRegistration',ref[2],'Регистрации по показу');
     if(host.querySelector('#crm-work-documents'))links+='<button type="button" data-work-jump="crm-work-documents">Документы</button>';
     if(host.querySelector('#crm-work-mail'))links+='<button type="button" data-work-jump="crm-work-mail">Письма по показу</button>';
     const next=showWork?.next;
     const line=(label,value)=>'<dt>'+label+'</dt><dd>'+value+'</dd>';
     panel.innerHTML='<h2>Показ</h2><dl>'+line('Дата',esc(when||'Уточняется'))+line('Площадка',esc(where||'Уточняется'))+
      line('Статус',esc(status[current?.status||x.showEvent?.status]||stages[x.stage]||'Уточняется'))+
      (showWork?line('Ближайшая задача',next?'<button type="button" data-open="'+esc(next.id)+'" data-type="tasks">'+esc(next.title)+'</button>'+ (next.dueAt?' · '+esc(showDate(next.dueAt)):''):'Открытых задач нет'):'')+
      '</dl>'+(needs.length?'<p class="hint">'+esc(needs.join(' · '))+'</p>':'')+
      (links?'<div class="work-links">'+links+'</div>':'');
   };
   host.querySelector('h1').after(panel);
   return render;
 }
 function recordHeader(type,row){
   const active=!row.mergedInto;
   const writable=active&&canWrite();
   const primary=(writable?'<button type="button" class="primary" data-edit>Редактировать</button>':'')+
     (type==='contacts'&&active?'<button type="button" data-orders-admin>Заказы в админке</button>':'')+
     (canWrite('tasks')&&active?'<button type="button" data-context-task>Добавить задачу</button>':'');
   const secondary=(writable?'<button type="button" data-archive>'+(row.archivedAt?'Восстановить':'В архив')+'</button>':'')+
     (isOwner()&&type==='contacts'&&!row.archivedAt?'<button type="button" data-merge>Объединить контакт</button>':'')+
     (isOwner()&&type==='contacts'&&active&&row.name!=='Удалённый контакт'?'<button type="button" class="danger" data-erase>Удалить персональные данные</button>':'');
   return '<div class="crm-record-header"><div class="actions crm-record-back"><button type="button" data-back-list>← '+labels[type]+'</button></div>'+
     '<h1>'+esc(row.name||row.title)+'</h1><div class="actions crm-record-actions">'+primary+'</div>'+
     (secondary?'<details class="crm-record-more"><summary>Другие действия</summary><div class="actions">'+secondary+'</div></details>':'')+'</div>';
 }
 function contactField(label,buttonLabel,values){
   const entries=(values||[]).filter(value=>typeof value==='string'&&value.trim());
   return '<dt>'+label+'</dt><dd class="crm-contact-values">'+(entries.length?entries.map(value=>
     '<div class="crm-contact-value"><span data-contact-value>'+esc(value)+'</span>'+
     '<div class="actions crm-copy-actions"><button type="button" data-copy-contact aria-label="'+buttonLabel+': '+esc(value)+'">'+buttonLabel+'</button>'+
     '<span role="status" data-copy-status></span></div>'+
     '<input type="text" class="ym-disable-keys" data-copy-fallback readonly hidden inputmode="none" aria-label="'+label+' для ручного копирования"></div>'
   ).join(''):'—')+'</dd>';
 }
 async function copyContact(button){
   const token=state.token;
   const current=()=>button.isConnected&&token&&token===state.token&&token===currentStaffToken();
   if(!current()||button.hasAttribute('aria-busy'))return;
   const row=button.closest('.crm-contact-value');
   const value=row.querySelector('[data-contact-value]').textContent;
   const status=row.querySelector('[data-copy-status]');
   const fallback=row.querySelector('[data-copy-fallback]');
   button.setAttribute('aria-busy','true');
   status.textContent='';
   fallback.hidden=true;
   fallback.value='';
   try{
     await navigator.clipboard.writeText(value);
     if(current())status.textContent='Скопировано';
   }catch{
     if(!current())return;
     status.textContent='Скопируйте выделенное значение.';
     fallback.value=value;
     fallback.hidden=false;
     fallback.focus();
     fallback.select();
   }finally{
     button.removeAttribute('aria-busy');
   }
 }
 async function detail(type,id){if(!await leaveMail())return;rememberList();state.analyticsView=null;state.segmentView=null;state.segmentEditor=null;state.relationship=null;state.directoryJob=null;state.directoryEditor=null;
   if(type==='projects')return projectDetail(id);
   state.projectView=null;state.projectRefJob=null;const job={token:state.token};state.viewJob=job;
   state.opsJob=null;
   state.followupJob=null;
   state.activity=null;
   const r=await api({action:'get',type,id});if(state.viewJob!==job||state.token!==job.token)return;if(state.tab!==type){state.tab=type;state.offset=0;state.filters={};shell();}state.entity=r.entity;state.type=type;const x=r.entity;markWorkRoute(type,id);
   if(type==='deals'&&x.show)work.write('recent:show',{id},{actor:state.user.id,durable:true});
   let rows=[];
   if(type==='contacts')rows=[['Город',x.city],['Тип контакта',x.roles.map(k=>contactRoles[k]).join(', ')],['Метки',x.tags.join(', ')],['Описание',x.notes]];
   if(type==='organizations')rows=[['Тип',orgTypes[x.type]],['Город',x.city],['Фактический адрес',x.physicalAddress],['Сайт',x.website],['Описание',x.notes]];
   if(type==='tasks')rows=[['Статус',statuses[x.status]],['Срок (Москва)',date(x.dueAt)],['Приоритет',x.priority==='high'?'Высокий':'Обычный'],['Описание',x.description],...(x.buyerContact?[['Контакты покупателя',[x.buyerContact.name,x.buyerContact.email,x.buyerContact.accountEmail&&'кабинет: '+x.buyerContact.accountEmail,x.buyerContact.phone].filter(Boolean).join(' · ')+' — удалятся '+date(x.buyerContact.expiresAt)]]:[])];
   if(type==='deals')rows=[['Воронка',pipelines[x.pipeline]],['Этап',stages[x.stage]],['Плановая сумма',money(x.amountMinor)],['Плановая дата',x.closeDate],['Причина отказа',x.lostReason],['Описание',x.description]];
   const organizationContacts=type==='organizations'&&state.organizationContactsReady?window.AelitaOrgChannels.detail(x):'';
   const contacts=type==='contacts'?contactField('Электронная почта','Копировать почту',x.emails)+contactField('Телефон','Копировать телефон',x.phones):'';
   const fields='<dl>'+contacts+rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v||'—')+'</dd>').join('')+organizationContacts+'<dt>Наш ответственный сотрудник</dt><dd>'+esc(who(x.ownerId))+'</dd></dl>';
   const relations=(x.effectiveProjectId||x.projectId?link('projects',x.effectiveProjectId||x.projectId):'')+(x.organizationIds||[]).map(id=>link('organizations',id)).join('')+(x.contactId?link('contacts',x.contactId):'')+(x.organizationId?link('organizations',x.organizationId):'')+(x.dealId?link('deals',x.dealId):'')+Object.entries(r.related).filter(([t])=>t!=='projects'||!['tasks','deals'].includes(type)).map(([t,items])=>items.length?'<p class="hint">'+labels[t]+'</p>'+items.map(y=>'<button class="name-link" data-open="'+esc(y.id)+'" data-type="'+t+'">'+esc(y.label)+'</button>').join(''):'').join('');
   $('#view').innerHTML=recordHeader(type,x)+(x.mergedInto?'<p class="password-note">Карточка объединена. '+link(type,x.mergedInto)+'</p>':'')+(type==='contacts'?'<section class="panel contact-summary-panel" id="contact-context" aria-live="polite"><p class="hint">Загружаем сводку…</p></section>':'')+'<div class="detail"><section class="panel">'+fields+'<h2>Связи</h2>'+(relations||'<p class="muted">Пока нет связей.</p>')+(x.documentLinks?.length?'<h2>Документы</h2>'+x.documentLinks.map(u=>'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">'+esc(u)+'</a></p>').join(''):'')+(x.externalRefs?.length?'<h2>Источники</h2>'+x.externalRefs.map(s=>'<p class="source">'+esc({leads:'Заявка сайта',subscribers:'Подписчик',accounts:'Личный кабинет',invitations:'Пригласительный'}[s.source]||s.source)+' · '+esc(s.label||s.key)+'</p>').join('')+'<p class="hint">Связь с источником не создаёт разрешение на рассылку. Это копия контактных полей на момент переноса.</p>':'')+'</section><section class="panel"><h2>'+(type==='contacts'?'Заметки и история карточки':'История')+'</h2>'+(canWrite()&&!x.mergedInto&&!(type==='organizations'&&state.productionReady)&&!state.entriesReady?'<form id="note" class="inline-form"><label for="note-text">Добавить заметку</label><textarea class="ym-disable-keys" id="note-text" name="text" maxlength="4000" required></textarea><button>Сохранить заметку</button></form>':'')+(type==='contacts'?'<details class="history-extra"><summary>История только этой карточки</summary>':'')+'<div id="history"></div>'+(type==='contacts'?'</details>':'')+'</section></div>';
   let refreshShow=null,showView=null;
   if(type==='deals'&&x.show){
     const docs=$('#view .detail .panel h2:last-of-type');
     if(x.documentLinks?.length&&docs?.textContent==='Документы')docs.id='crm-work-documents';
     refreshShow=showWorkPanel($('#view'),x,r.showWork);
   }
   if(type==='organizations'){
     const actions=$('#view .crm-record-actions');
     if(canWrite('contacts')&&!x.archivedAt&&!x.mergedInto){const add=document.createElement('button');add.type='button';add.textContent='Добавить контактное лицо';add.onclick=()=>guarded(()=>edit('contacts',{organizationIds:[x.id]}));actions.append(add);}
     if(x.mergedInto){const link=document.createElement('button');link.textContent='Открыть основную организацию';link.onclick=()=>guarded(()=>detail('organizations',x.mergedInto));actions.append(link);}
     if(x.mergedFrom?.length){const section=document.createElement('details');section.className='panel';const summary=document.createElement('summary');summary.textContent='История объединённых организаций';section.append(summary);for(const id of x.mergedFrom){const button=document.createElement('button');button.textContent='Прежняя карточка, заметки и письма';button.onclick=()=>guarded(()=>detail('organizations',id));section.append(button);}$('#view').append(section);}
   }
   if(state.calendarBack)$('#view .crm-record-back').insertAdjacentHTML('afterbegin','<button type="button" data-tab="calendar">← Календарь</button>');
   if(state.productionReady){
     const view=$('#view');
     if(type==='contacts')view.insertAdjacentHTML('beforeend',production.rolesPanel(type,x));
     if(type==='organizations'){
       view.insertAdjacentHTML('beforeend',production.orgOverview(x,r.organization)+'<div data-production-history></div>');
       production.orgHistory(view,x,job,state.entriesReady);
     }
     if(type==='deals'){
       view.insertAdjacentHTML('beforeend',production.showPanel(x));
       if(x.show&&!x.christmas&&state.showEventsReady){
         const panel=document.createElement('section');panel.className='panel production-panel';panel.setAttribute('aria-live','polite');view.append(panel);
         window.AelitaCrmShowEvents.mount(panel,x,{api,mutate,openDialog,dialog,esc,input,canWrite:canWrite(type,x)&&!x.archivedAt,
           canAdmin:state.user.adminAccess&&state.user.emailVerified,isOwner:isOwner(),active:()=>state.viewJob===job&&state.token===job.token&&panel.isConnected,
           refresh:()=>detail(type,id),onSummary:value=>{showView=value;refreshShow?.(value);},notice,venues:state.lookups.organizations.filter(o=>!o.archived&&(o.venueEligible||o.type==='venue'||o.type==='theatre')),relatedOrg:state.lookups.organizations.find(y=>y.id===x.show.venueOrganizationId)?.label||''});
       }
     }
     if(type==='tasks')view.insertAdjacentHTML('afterbegin',production.badges(type,x));
   }
   if(['contacts','organizations'].includes(type))$('#view').insertAdjacentHTML('beforeend',publicDirectoryPanel(type,x));
   if(type==='tasks'){
     $('#view .crm-record-header').insertAdjacentHTML('beforeend',taskActions(x));
     const salonLead = /^lead:([0-9a-z-]{8,64})$/.exec(x.sourceRef || '');
     if(salonLead&&state.user.adminAccess&&state.user.emailVerified)$('#view').insertAdjacentHTML('beforeend',
       '<section class="panel production-panel"><h2>Источник задачи</h2><p><a href="/admin/?lead='+encodeURIComponent(salonLead[1])+'#inbox">Открыть заявку с сайта ↗</a></p></section>');
     if(state.entriesReady&&r.taskSource)$('#view').insertAdjacentHTML('beforeend','<section class="panel production-panel"><h2>Источник задачи</h2>'+
      (r.taskSource.unavailable?'<p class="hint">Источник недоступен.</p>':'<p><a href="'+esc(window.AelitaCrmEntries.linkFor(r.taskSource))+'">Открыть запись общения ↗</a></p>')+'</section>');
   }
   if(state.christmasBookingsReady&&((type==='deals'&&x.christmas)||(type==='tasks'&&/^lead:/.test(x.sourceRef||'')&&x.description?.startsWith('Рождество 2026–2027')))){
     const panel=document.createElement('section');panel.className='panel production-panel';$('#view').append(panel);
     window.AelitaChristmasBookings.mount(panel,type,x,{api,mutate,lookups:state.lookups,isOwner:isOwner(),qrReady:state.christmasQRReady,
       canWrite:canWrite('deals',type==='deals'?x:null)&&(type!=='tasks'||canWrite('tasks',x))&&state.user.adminAccess&&state.user.emailVerified,
       active:()=>state.viewJob===job&&state.token===job.token&&panel.isConnected,open:orderId=>guarded(()=>detail('deals',orderId))});
   }
   mountEntries($('#view'),type,x,job,r.related);
   if(type==='organizations'&&x.email&&$('#view [data-mail-choose]'))$('#view .crm-record-actions').insertAdjacentHTML('beforeend','<button type="button" data-write-organization>Написать организации</button>');
   mountObligations($('#view'),type,x,job);
   refreshShow?.(showView);
   if(state.settlementReady&&type==='deals'&&x.show&&(isOwner()||state.user.adminAccess&&x.showEvent)){
     const panel=document.createElement('section');panel.className='panel production-panel';$('#view').append(panel);
     window.AelitaCrmSettlement.mount(panel,x,{api,mutate,esc,date,money,input,openDialog,dialog,
      owner:isOwner(),admin:state.user.adminAccess,active:()=>state.viewJob===job&&state.token===job.token&&panel.isConnected,refresh:()=>detail(type,x.id)});
   }
   if(type==='tasks'&&state.obligationsReady)$('#view').insertAdjacentHTML('beforeend',window.AelitaCrmObligations.detail(x,esc,date,link));
   if(type==='contacts'&&!x.mergedInto&&isOwner()){ $('#view').insertAdjacentHTML('beforeend',promoLinksPanel(x)); guarded(()=>loadPromoLinks(id)); }
   if(type==='contacts'&&!x.mergedInto){$('#view').insertAdjacentHTML('beforeend',relationshipPanel()+activityPanel());guarded(()=>startRelationship(id));}else if(type==='contacts'&&$('#contact-context'))$('#contact-context').innerHTML='<p class="hint">Откройте основную карточку объединённого контакта.</p>';
   if(type==='contacts'&&state.mailEnabled&&!x.mergedInto&&x.name!=='Удалённый контакт'&&window.AelitaCrmMail){
     const mail=document.createElement('section');mail.className='panel';$('#view').append(mail);
     const resume=state.workResume?.type==='contacts'&&state.workResume.id===id&&state.workResume.recipient===id?state.workResume:null;
     window.AelitaCrmMail(mail,{api,contact:x,canSend:!x.archivedAt&&canWrite(type,x),draftDelete:state.entriesReady,
      autoOpen:!!resume,resume,workOrigin:{type,id,actor:state.user.id},
      focusMail:state.focusMail?.contactId===x.id?state.focusMail.id:'',
      onTask:state.entriesReady&&canWrite('tasks')?item=>edit('tasks',{contactId:x.id,mailSource:{contactId:x.id,id:item.id}}):null});
   }
   await timeline(0);if($('#note'))$('#note').onsubmit=async e=>{e.preventDefault();const text=e.currentTarget.text.value;await guarded(async()=>{await mutate('note_add',{type,id,text});await detail(type,id);notice('Заметка сохранена');});};
 }
 function promoLinksPanel(x){return '<section class="panel" id="crm-promo-links"><div class="row between"><h2>Выданные промокоды</h2><a href="/admin/promocodes/" target="_blank" rel="noopener noreferrer">Открыть промокоды ↗</a></div><p class="hint">Здесь фиксируется выдача: код можно передать вручную. Отметка не отправляет сообщение, не привязывает код к покупателю и не оформляет подписку.</p><div id="crm-promo-items" aria-live="polite"><p class="hint">Загружаем…</p></div>'+(!x.archivedAt?'<form id="crm-promo-form" class="inline-form"><label>Код из раздела промокодов<input class="ym-disable-keys" name="code" maxlength="32" required autocomplete="off" spellcheck="false"></label><button class="primary">Проверить код</button><div id="crm-promo-preview" aria-live="polite"></div></form>':'<p class="hint">Для изменения восстановите карточку из архива.</p>')+'<p id="crm-promo-status" role="status" aria-live="polite"></p></section>';}
 async function loadPromoLinks(id){const token=state.token,box=$('#crm-promo-links');if(!box)return;const r=await api({action:'promo_assignments',id});if(state.token!==token||state.entity?.id!==id||!$('#crm-promo-links'))return;const el=$('#crm-promo-items');el.innerHTML=r.items.length?r.items.map(x=>'<article class="record"><h3>'+esc(x.code)+'</h3><p>'+esc(x.campaign||'Без названия акции')+(x.testOnly?' · тест':'')+' · '+esc(({unknown:'состояние неизвестно',inactive:'выключен',scheduled:'ещё не начался',expired:'срок истёк',active:'включён'})[x.state]||'состояние неизвестно')+'</p><p class="hint">Отмечен '+esc(date(x.assignedAt))+' · МСК. '+(x.usedCount===null?'Счётчик не удалось проверить.':'Применений по коду: '+x.usedCount+'; в резерве: '+x.activeReservations+'.')+'</p><p class="hint">Счётчик относится к коду и не доказывает, что его применил этот контакт.</p>'+(!state.entity.archivedAt?'<button type="button" data-crm-promo-remove="'+esc(x.code)+'">Снять отметку</button>':'')+'</article>').join(''):'<p class="hint">Выдача кодов пока не отмечена.</p>';
  const f=$('#crm-promo-form');if(f){
   f.oninput=()=>{$('#crm-promo-preview').replaceChildren();};
   f.onsubmit=async e=>{e.preventDefault();const code=f.elements.code.value.trim().toUpperCase();if(!code)return;const button=f.querySelector('button'),preview=$('#crm-promo-preview');button.disabled=true;preview.textContent='Проверяем…';
    try{const item=await api({action:'promo_assignment_preview',id,code});if(state.token!==token||state.entity?.id!==id||!f.isConnected||f.elements.code.value.trim().toUpperCase()!==code)return;
     const discount=item.type==='percent'?item.value+'%':item.value+' ₽ на заказ',limit=item.maxUses==null?'без лимита':item.maxUses+' применений',status=({inactive:'код выключен',scheduled:'ещё не начался',expired:'срок истёк',active:'включён'})[item.status]||'статус неизвестен';
     preview.innerHTML='<p><b>'+esc(item.code)+'</b> · '+esc(item.campaign||'Без названия акции')+'</p><p>'+esc(discount)+' · '+esc(limit)+' · '+esc(status)+(item.testOnly?' · ТЕСТОВЫЙ КОД':'')+'</p><p class="hint">'+(item.validFrom?'С '+esc(date(item.validFrom))+' · МСК. ':'')+(item.validUntil?'До '+esc(date(item.validUntil))+' · МСК. ':'')+(item.usedCount===null?'Счётчик недоступен.':'Применений: '+item.usedCount+'; в резерве: '+item.activeReservations+'.')+'</p>'+(item.already?'<p class="bad">Код уже отмечен в этой карточке.</p>':item.elsewhere?'<p class="bad">Одноразовый код уже отмечен у другого контакта.</p>':item.status==='inactive'?'<p class="bad">Код выключен.</p>':'<button type="button" data-crm-promo-confirm>Отметить, что код выдан</button>');
     const confirmButton=preview.querySelector('[data-crm-promo-confirm]');if(confirmButton)confirmButton.onclick=async()=>{if(!confirm('Отметить код '+code+' как выданный этому контакту? Никакое сообщение отправлено не будет.'))return;confirmButton.disabled=true;try{await mutate('promo_assign',{id,base_revision:item.revision,code,confirmed:true});if(state.token!==token||state.entity?.id!==id)return;await detail('contacts',id);notice('Выдача промокода отмечена.');}catch(err){if($('#crm-promo-status'))$('#crm-promo-status').textContent=err.message;}finally{confirmButton.disabled=false;}};
    }catch(err){if(preview.isConnected)preview.textContent=err.message;}finally{button.disabled=false;}
   };
  }
  el.querySelectorAll('[data-crm-promo-remove]').forEach(button=>button.onclick=async()=>{const code=button.dataset.crmPromoRemove;if(!confirm('Снять отметку о выдаче '+code+'? Сам код останется без изменений.'))return;button.disabled=true;try{await mutate('promo_unassign',{id,base_revision:state.entity.revision,code,confirmed:true});if(state.token!==token||state.entity?.id!==id)return;await detail('contacts',id);notice('Отметка снята.');}catch(err){if($('#crm-promo-status'))$('#crm-promo-status').textContent=err.message;}finally{button.disabled=false;}});
 }
 function publicDirectoryPanel(type,x){
  if(!['contacts','organizations'].includes(type))return '';
  const id=x.publicDirectoryId||'',valid=(type==='contacts'?/^person-[a-f0-9]{32}$/:/^venue-[a-f0-9]{32}$/).test(id),can=canWrite(type,x)&&!x.mergedInto&&(!x.archivedAt||valid);
  const link=valid?'<p><a href="/directory/#'+esc(id)+'" target="_blank" rel="noopener noreferrer">Открыть публичную карточку ↗</a></p><button type="button" data-directory-check>Проверить публичные сведения</button>':'<p class="muted">Публичная карточка не выбрана.</p>';
  const action=can&&(state.publicDirectoryEnabled||valid)?'<button type="button" data-directory-edit>'+(valid?'Изменить или снять связь':'Связать с публичной карточкой')+'</button>':'';
  return '<section class="panel directory-panel"><h2>Публичная карточка</h2><p class="hint">Связь видна только в CRM. Телефоны, email и служебные заметки не переносятся на сайт.</p>'+link+(action?'<div class="actions">'+action+'</div>':'')+(type==='organizations'&&!(state.productionReady?production.isVenue(x):x.type==='venue')&&!valid?'<p class="hint">Для связи укажите тип «Площадка» или «Театр» либо заполните данные площадки.</p>':'')+(!state.publicDirectoryEnabled&&!valid?'<p class="hint">Подключение справочника пока выключено.</p>':'')+'<div id="directory-reference" role="status" aria-live="polite"></div></section>';
 }
 async function directoryCheck(){
  const row=state.entity,type=state.type,job={token:state.token,id:row?.id,type};state.directoryJob=job;const button=$('[data-directory-check]');if(!row||!button)return;button.disabled=true;
  try{const r=await api({action:'directory_reference',type,id:row.id});if(state.directoryJob!==job||state.token!==job.token||state.entity?.id!==job.id||!$('#directory-reference'))return;
   const x=r.item;$('#directory-reference').innerHTML='<p class="hint">'+esc(r.catalogStatus.message)+'</p>'+(x?'<p><b>'+esc(x.name)+'</b></p>'+(x.description?'<p class="directory-description">'+esc(x.description)+'</p>':'')+(x.city||x.address?'<p>'+esc([x.city,x.address].filter(Boolean).join(' · '))+'</p>':''):'<p class="hint">Публичные сведения не найдены. Связь в CRM не удалена.</p>');
  }catch(err){if(state.directoryJob===job&&$('#directory-reference'))$('#directory-reference').textContent=err.message;}
  finally{if(state.directoryJob===job&&state.entity?.id===job.id&&button.isConnected)button.disabled=false;}
 }
 async function directoryForm(){
  const row=state.entity,type=state.type;if(!row||!['contacts','organizations'].includes(type)||!canWrite(type,row))return;
  const job={token:state.token,id:row.id,type},current=row.publicDirectoryId||'';state.directoryEditor=job;
  openDialog('Связь с публичной карточкой','<p class="hint">Выберите карточку вручную. На сайт не отправляются имя из CRM, контакты или заметки; публичная карточка при этом не меняется.</p><p id="directory-load" role="status">Загружаем публичные карточки…</p><div id="directory-editor"></div>');
  try{const r=await api({action:'directory_catalog',type});if(state.directoryEditor!==job||state.token!==job.token||!dialog.open||!$('#directory-editor'))return;
   const ready=r.catalogStatus.state==='ready',items=r.items||[],opts='<option value="">Не связывать</option>'+items.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===current?'selected':'')+'>'+esc(x.name)+'</option>').join('')+(current&&!items.some(x=>x.id===current)?'<option value="'+esc(current)+'" selected>Сохранённая связь временно недоступна</option>':'');
   $('#directory-load').textContent=r.catalogStatus.message;
   $('#directory-editor').innerHTML='<form id="directory-form"><p>Запись CRM: <b>'+esc(row.name)+'</b></p><label class="field"><span>'+(type==='contacts'?'Человек на сайте':'Площадка на сайте')+'</span><select name="directoryId">'+opts+'</select></label><div id="directory-choice" class="directory-choice" aria-live="polite"></div><label class="row directory-confirm"><input type="checkbox" name="confirm" required><span>Я проверил выбранную связь</span></label><p class="form-error" role="alert"></p><button class="primary" type="submit">Сохранить связь</button></form>';
   const f=$('#directory-form');let request=rid();const render=()=>{const id=f.elements.directoryId.value,x=items.find(y=>y.id===id),box=$('#directory-choice');request=rid();f.elements.confirm.checked=false;box.innerHTML=x?'<p><b>'+esc(x.name)+'</b></p>'+(x.description?'<p class="directory-description">'+esc(x.description)+'</p>':'')+(x.city||x.address?'<p>'+esc([x.city,x.address].filter(Boolean).join(' · '))+'</p>':'')+'<p><a href="/directory/#'+esc(x.id)+'" target="_blank" rel="noopener noreferrer">Посмотреть карточку на сайте ↗</a></p>':id?'<p class="hint">Сведения временно недоступны. Можно сохранить прежнюю связь или снять её.</p>':'<p class="hint">Связь будет отсутствовать. Публичная карточка останется на сайте.</p>';f.querySelector('button.primary').disabled=id===current||!!id&&!ready||(type==='organizations'&&row.type!=='venue'&&!!id);};
   f.elements.directoryId.onchange=render;render();f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button.primary'),id=f.elements.directoryId.value;if(id===current||!!id&&!ready)return;btn.disabled=true;try{
    const saved=await api({action:'directory_link',type,id:row.id,base_revision:row.revision,directoryId:id,directoryRevision:r.catalogStatus.revision,confirmed:f.elements.confirm.checked,request_id:request});
    if(state.directoryEditor!==job||state.token!==job.token||!f.isConnected||!dialog.open)return;dialog.close();await detail(type,row.id);notice(saved.replayed?'Связь уже была сохранена.':'Связь сохранена. Публичная карточка и частные поля CRM не менялись.');
   }catch(err){if(f.isConnected)f.querySelector('.form-error').textContent=err.message;}finally{if(f.isConnected)btn.disabled=false;}};
  }catch(err){if(state.directoryEditor===job&&$('#directory-load'))$('#directory-load').textContent=err.message;}
 }
 const historySources={all:'Все источники',crm:'CRM',leads:'Заявки',tickets:'Билеты и возвраты',newsletter:'Рассылка'};
 const historyKinds={all:'Все события',contact:'Карточка контакта',note:'Заметки',task:'Задачи',deal:'Сделки',project:'Проекты',lead:'Заявки',purchase:'Покупки',refund:'Возвраты',admission:'Контроль входа',subscription:'Подписка',mail:'Письма'};
 const subscriptionStates={none:'Подписка не найдена',confirmed:'Адрес подтверждён · подписка активна',unconfirmed:'Активная запись без подтверждения адреса',pending:'Ожидает подтверждения',unsubscribed:'Отписан',complained:'Отписан после жалобы',bounced:'Доставка приостановлена: отказы',expired:'Подтверждение просрочено',unknown:'Статус требует проверки',invalid:'Запись требует проверки',unavailable:'Не удалось проверить'};
 const processStates={queued:'В очереди',skipped:'Пропущено',accepted:'Почтовый сервис принял отправку',failed:'Отправка завершилась ошибкой',unknown:'Результат отправки неизвестен',unrecorded:'Индивидуальный результат не сохранён'};
 const providerStates={none:'Подтверждения доставки нет',delivered:'Сервер адресата принял письмо',delivery_delayed:'Доставка задержана',bounced:'Получен отказ доставки',unsubscribed:'Получена отписка',complained:'Получена жалоба',unknown:'Статус доставки требует проверки'};
 function relationshipPanel(){return '<section class="panel relationship" id="relationship"><div class="row between"><h2>Единая история</h2><button data-relationship-refresh>Обновить историю</button></div><p class="hint">События контакта и связанных рабочих карточек. Событие проекта само по себе не означает разговор с человеком.</p><div id="identity-review"></div><div id="subscription-state"></div><div id="relationship-filters"></div><p id="relationship-status" role="status" aria-live="polite"></p><div id="relationship-items"></div><div id="relationship-pages" class="pages"></div><div id="relationship-load" class="actions"></div></section>';}
 const relationshipActive=v=>v&&state.relationship===v&&state.token===v.token&&state.type==='contacts'&&state.entity?.id===v.id&&!!$('#relationship');
 function relationshipFilters(v){const f=v.filters;$('#relationship-filters').innerHTML='<form id="history-filters" class="toolbar"><label>Источник<select name="source">'+options(historySources,f.source||'all')+'</select></label><label>Тип события<select name="kind">'+options(historyKinds,f.kind||'all')+'</select></label><button>Показать</button><details class="extra-filters" '+(f.fromDate||f.toDate?'open':'')+'><summary>Период по Москве</summary><div class="filter-fields"><label>С даты<input class="ym-disable-keys" type="date" name="fromDate" value="'+esc(f.fromDate)+'"></label><label>По дату включительно<input class="ym-disable-keys" type="date" name="toDate" value="'+esc(f.toDate)+'"></label></div></details></form>';$('#history-filters').onsubmit=e=>{e.preventDefault();const filters=Object.fromEntries(new FormData(e.currentTarget)),scan=v.externalStarted;guarded(async()=>{await startRelationship(v.id,filters);if(scan&&relationshipActive(state.relationship))await scanRelationship(state.relationship,false);});};}
 async function startRelationship(id,filters={source:'all',kind:'all'}){
  const v={id,token:state.token,filters,items:new Map(),reviews:new Map(),page:0,crmNext:null,externalNext:null,externalStarted:false,externalComplete:false,busy:false,auto:false,sourceStates:{},issues:{missing:0,invalid:0,unavailable:0,review:0},subscriptions:[],progress:null,context:null,error:''};state.relationship=v;
  if(!$('#relationship'))return;relationshipFilters(v);$('#relationship-items').innerHTML='';$('#relationship-pages').innerHTML='';$('#subscription-state').innerHTML='';$('#identity-review').innerHTML='';$('#relationship-status').textContent='Загружаем события CRM…';
  try{const r=await api({action:'contact_context',id,...filters});if(!relationshipActive(v))return;v.context=r;v.crmNext=r.next;addRelationshipItems(v,r.items);renderContactContext(v);renderRelationship(v);}catch(err){if(relationshipActive(v)){v.error=err.message;$('#contact-context').innerHTML='<p class="bad">'+esc(err.message)+'</p>';renderRelationship(v);}}
 }
 function addRelationshipItems(v,items){if(new Set([...v.items.keys(),...items.map(x=>x.id)]).size>10000)throw Error('Загружено слишком много событий. Сузьте период или тип истории.');for(const x of items)v.items.set(x.id,x);}
 function renderContactContext(v){if(!relationshipActive(v)||!v.context||!$('#contact-context'))return;const s=v.context.summary,latest=[s.lastCrmEvent,...v.items.values()].filter(x=>x?.at).sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id))[0];
  $('#contact-context').innerHTML='<div class="contact-metrics"><p><span>Ответственный</span><b>'+esc(s.ownerName)+'</b></p><p><span>Последнее известное событие</span><b>'+(latest?esc(date(latest.at))+' · МСК':'Пока нет событий')+'</b></p></div><p class="hint">'+s.openTasks+' открытых задач · '+s.overdue+' просрочено · '+s.openDeals+' открытых сделок · '+s.activeProjects+' проектов в работе</p>'+(s.nextTask?'<div class="contact-next"><span class="hint">Ближайшая задача</span><button class="name-link" data-open="'+s.nextTask.id+'" data-type="tasks">'+esc(s.nextTask.title)+'</button><p class="hint">'+esc(date(s.nextTask.dueAt))+' · МСК · '+esc(s.nextTask.ownerName)+'</p></div>':'<p class="hint">Ближайшая задача со сроком не назначена.</p>')+(s.noDeadline?'<p class="hint">Задач без срока: '+s.noDeadline+'</p>':'')+(v.context.matching.conflicts.length?'<p class="bad">Есть неоднозначные email или телефоны. <a href="#identity-review">Проверить связи</a></p>':'')+'<p class="hint">Внешние события учитываются по мере проверки источников.</p>';
 }
 function renderIdentityReview(v){const m=v.context?.matching;if(!m)return;const rows=m.conflicts||[],reviews=[...v.reviews.values()];$('#identity-review').innerHTML=(rows.length||reviews.length)?'<details class="history-review" open><summary>Нужна проверка связей · '+(rows.length+reviews.length)+'</summary><p class="hint">Общие адреса и телефоны не используются для автоматического сопоставления. Уточните данные в карточках; объединяйте только записи одного человека.</p>'+rows.map(x=>'<div class="review-entry"><p>'+esc(x.field==='email'?'Email':'Телефон')+': '+esc(x.value)+'</p>'+x.others.map(c=>c.restricted?'<span class="hint">'+esc(c.name)+'</span>':'<button class="name-link" data-open="'+c.id+'" data-type="contacts">'+esc(c.name)+(c.archived?' · архив':'')+'</button>').join('')+'</div>').join('')+reviews.map(x=>'<p class="hint">Заявка '+esc(x.reference)+' · '+esc(x.reason==='conflicting_identifiers'?'Email и телефон указывают на разные связи':'Общий адрес или телефон')+'. Сверьте запись в разделе заявок.</p>').join('')+'</details>':m.state==='no_identifiers'?'<p class="hint">Для сопоставления заявок добавьте email или телефон. Билеты и рассылка проверяются по однозначному email.</p>':'';}
 function renderSubscriptions(v){if(!v.externalStarted){$('#subscription-state').innerHTML='<p class="hint">Состояние подписки ещё не проверено.</p>';return;}const stateInfo=v.sourceStates.newsletter;if(stateInfo==='not_requested'){$('#subscription-state').innerHTML='';return;}
  $('#subscription-state').innerHTML='<details class="subscription-panel" open><summary>Подписка на новости Аэлиты</summary>'+(!v.subscriptions.length?'<p class="hint">'+esc(stateInfo==='no_unique_email'?'Нет однозначного email для проверки.':stateInfo==='unavailable'?'Не удалось прочитать источник подписки.':stateInfo==='stale'?'Состояние требует повторной проверки. Обновите историю.':'Записей подписки не найдено.')+'</p>':v.subscriptions.map(x=>'<article class="subscription-row"><p>'+esc(x.email)+'</p><p class="'+(['unsubscribed','complained','bounced','invalid','unavailable'].includes(x.state)?'bad':'')+'">'+esc(subscriptionStates[x.state]||x.state)+'</p><p class="hint">Согласие: '+esc(({recorded:'есть отдельная запись',soft:'есть мягкая запись — требуется проверка',missing:'отдельная запись не найдена',unknown:'не проверено'})[x.consent]||'не проверено')+'</p>'+(x.confirmedAt?'<p class="hint">Подтверждение: '+esc(date(x.confirmedAt))+' · МСК</p>':'')+(x.unsubscribedAt?'<p class="hint">Отключение: '+esc(date(x.unsubscribedAt))+' · МСК</p>':'')+(x.softBounces?'<p class="hint">Временных отказов подряд: '+x.softBounces+'</p>':'')+(x.purged?'<p class="hint">В источнике сохранена запись с удалёнными контактными данными.</p>':'')+'</article>').join(''))+(v.checkedAt?'<p class="hint">Проверено: '+esc(date(v.checkedAt))+' · МСК</p>':'')+'<p class="hint">Покупка билета не создаёт подписку. Состояния по разным адресам показаны отдельно; эта карточка их не меняет.</p></details>';
 }
 function relationshipEntry(e){
  const head='<p class="meta">'+esc(historySources[e.source])+' · '+esc(e.at?date(e.at)+' · МСК':'Дата в источнике не сохранена')+'</p><h3>'+(e.entityId?'<button class="name-link" data-open="'+e.entityId+'" data-type="'+e.entityType+'">'+esc(e.title)+'</button>':esc(e.title))+'</h3>';let body='';
  if(e.source==='crm')body='<p>'+esc(eventKinds[e.action]||e.action)+(e.actorName?' · '+esc(e.actorName):'')+'</p>'+(e.relation==='related'?'<p class="hint">'+esc(({tasks:'Связанная задача',deals:'Связанная сделка',projects:'Связанный проект'})[e.entityType]||'Связанная карточка')+(e.archived?' · архив':'')+'</p>':'')+(e.fields?.length?'<p class="hint">'+e.fields.map(k=>esc(fieldNames[k]||k)).join(', ')+'</p>':'')+(e.note?'<details class="history-note"><summary>Заметка</summary><p>'+esc(e.note)+'</p></details>':'');
  if(e.kind==='lead')body='<p>Получена заявка'+(e.done?' · отмечена обработанной':'')+'</p><p class="hint">Сопоставление: '+esc(e.method==='phone'?'точный телефон':'точный email')+' · № '+esc(e.reference)+'</p>';
  if(e.kind==='subscription')body='<p>'+esc(({subscription_requested:'Записана подписка',subscription_confirmed:'Адрес подтверждён',subscription_unsubscribed:'Записана отписка',subscription_bounced:'Подписка остановлена из-за отказов',subscription_complained:'Подписка остановлена после жалобы'})[e.action]||e.action)+'</p><p class="hint">'+esc(e.email)+'</p>';
  if(e.kind==='mail')body='<p>'+esc(processStates[e.processState]||e.processState)+'</p><p>'+esc(providerStates[e.providerState]||e.providerState)+'</p><p class="hint">'+esc(e.email)+'</p>'+(e.action==='mail_legacy'?'<p class="hint">История v1: известно включение адреса в список. Итог конкретной отправки не выводится из общих счётчиков. Показана дата создания кампании.</p>':(e.acceptedAt?'<p class="hint">Отправка принята: '+esc(date(e.acceptedAt))+' · МСК</p>':'')+(e.deliveredAt?'<p class="hint">Сервер адресата принял: '+esc(date(e.deliveredAt))+' · МСК</p>':'')+'<p class="hint">Принятие письма сервером не подтверждает прочтение.</p>');
  if(e.source==='tickets'){
   if(e.action==='purchase')body='<p>Оплаченный заказ № '+esc(e.orderReference)+' · билетов: '+e.tickets+'</p><p>'+esc(e.moneyMinor===null?'Сумма деньгами не сохранена':'Деньгами: '+money(e.moneyMinor))+'</p>'+(e.giftMinor?'<p class="hint">Подарочной картой: '+esc(money(e.giftMinor))+'</p>':'')+(e.attendanceMode?'<p class="hint">'+esc(e.attendanceMode==='online'?'Онлайн':'Офлайн')+'</p>':'')+(e.dateBasis==='createdAt'?'<p class="hint">Отдельная дата оплаты отсутствует; показана дата записи.</p>':'')+(e.seatConflict?'<p class="bad">В заказе есть конфликт мест — проверьте билетную систему.</p>':'');
   else if(e.action==='refund')body='<p>'+esc(({new:'Заявление на рассмотрении',approved:'Заявление одобрено',rejected:'Заявление отклонено',processing:'Платёжный сервис обрабатывает возврат',provider_succeeded:'Сохранено подтверждение платёжного сервиса',manual_paid:'Сотрудник отметил возврат выполненным',unverified:'Выполнение возврата требует проверки'})[e.state]||e.state)+'</p><p>Заказ № '+esc(e.orderReference)+' · заявление № '+esc(e.refundReference)+'</p><p>'+esc(e.amountMinor===null?'Сумма требует проверки':money(e.amountMinor))+'</p>'+(e.amountConflict?'<p class="bad">Суммы источника расходятся.</p>':'');
   else body='<p>'+esc(e.action==='redemption'?'Отмечено погашение билетов на входе':'Билеты аннулированы')+': '+e.count+' · заказ № '+esc(e.orderReference)+'</p><p class="hint">'+esc(e.action==='redemption'?'Покупатель мог брать билеты для других людей; отметка не подтверждает просмотр трансляции.':'Аннулирование билетов не подтверждает возврат денег.')+'</p>';
  }
  return '<article class="relationship-event" data-history-id="'+esc(e.id)+'" data-history-kind="'+esc(e.kind)+'">'+head+body+'</article>';
 }
 function renderRelationship(v){if(!relationshipActive(v))return;const all=[...v.items.values()].sort((a,b)=>(b.at||'').localeCompare(a.at||'')||a.id.localeCompare(b.id)),pages=Math.max(1,Math.ceil(all.length/50));v.page=Math.min(v.page,pages-1);const shown=all.slice(v.page*50,v.page*50+50);
  renderIdentityReview(v);renderSubscriptions(v);renderContactContext(v);
  const states={ready:'проверяется',partial:'есть ошибки',unavailable:'недоступен',disabled:'не подключён',no_unique_email:'нет однозначного email',no_unique_identifier:'нет однозначного email или телефона'};
  $('#relationship-status').textContent=(v.error?v.error+' ':'')+'Загружено событий: '+all.length+'. '+(v.externalStarted?'Источники: '+(v.progress?.processed||0)+' из '+(v.progress?.total||0)+' записей проверено'+(v.externalComplete?' · проход завершён':'')+'. '+Object.entries(v.sourceStates).filter(([,s])=>s!=='not_requested').map(([k,s])=>historySources[k]+': '+(s==='ready'&&v.externalComplete?'проверен':states[s]||s)).join(' · ')+'.':'Внешние источники ещё не проверены.')+(v.issues.unavailable||v.issues.invalid||v.issues.missing?' Не удалось прочитать: '+v.issues.unavailable+'; некорректных записей: '+v.issues.invalid+'; удалённых во время проверки: '+v.issues.missing+'.':'')+(v.sourceIndex?' Кандидаты истории найдены по фоновому индексу: '+date(v.sourceIndex.startedAt)+' — '+date(v.sourceIndex.completedAt)+' · МСК. Сами записи проверены сейчас.'+(v.sourceIndex.refreshIssue?' '+v.sourceIndex.refreshIssue.message:''):'');
  $('#relationship-status').className=v.error||v.issues.unavailable?'bad':'hint';$('#relationship-items').innerHTML=shown.map(relationshipEntry).join('')||'<p class="empty">'+(v.busy?'Проверяем источники…':'В загруженных данных по выбранным условиям событий нет.')+'</p>';
  $('#relationship-pages').innerHTML='<span class="hint">Показано '+shown.length+' из загруженных '+all.length+' · страница '+(v.page+1)+' из '+pages+'</span>'+(v.page?'<button data-relationship-page="'+(v.page-1)+'">Назад</button>':'')+(v.page+1<pages?'<button data-relationship-page="'+(v.page+1)+'">Дальше</button>':'');
  $('#relationship-load').innerHTML=(v.crmNext?'<button data-relationship-crm '+(v.busy?'disabled':'')+'>Ещё события CRM</button>':'')+(state.historyEnabled?(!v.externalStarted?'<button class="primary" data-relationship-scan '+(v.busy?'disabled':'')+'>Проверить источники</button>':v.externalNext?'<button data-relationship-scan '+(v.busy?'disabled':'')+'>Следующие записи источников</button><button data-relationship-all '+(v.busy?'disabled':'')+'>Проверить всё оставшееся</button>':''):'<p class="hint">'+(state.externalAllowed===false?'Внешняя история недоступна по вашим правам.':'Внешняя история не подключена. Порядок включения — в инструкции обновления.')+'</p>')+(v.auto?'<button data-relationship-stop>Остановить после текущей страницы</button>':'');
 }
 async function moreRelationshipCRM(v){if(!relationshipActive(v)||v.busy||!v.crmNext)return;v.busy=true;v.error='';renderRelationship(v);try{const r=await api({action:'contact_context',id:v.id,...v.filters,cursor:v.crmNext});if(!relationshipActive(v))return;addRelationshipItems(v,r.items);v.crmNext=r.next;}catch(err){if(relationshipActive(v))v.error=err.message;}finally{if(relationshipActive(v)){v.busy=false;renderRelationship(v);}}}
 async function scanRelationship(v,all=false){if(!relationshipActive(v)||v.busy||!state.historyEnabled||v.externalStarted&&!v.externalNext)return;v.busy=true;v.auto=all;v.error='';renderRelationship(v);
  try{do{const r=await api({action:'contact_history',id:v.id,...v.filters,cursor:v.externalStarted?v.externalNext||'':''});if(!relationshipActive(v))return;addRelationshipItems(v,r.items);v.externalStarted=true;v.externalNext=r.next;v.externalComplete=r.progress.complete;v.progress=r.progress;v.checkedAt=r.checkedAt;v.sourceIndex=r.sourceIndex||null;v.sourceStates=r.sourceStates;v.subscriptions=r.subscriptions;for(const key of Object.keys(v.issues))v.issues[key]+=r.issues[key]||0;for(const x of r.review||[])v.reviews.set(x.source+':'+x.reference,x);renderRelationship(v);}while(v.auto&&v.externalNext&&relationshipActive(v));}
  catch(err){if(relationshipActive(v)){v.error=err.message;if(['history_changed','history_source_changed','history_cursor'].includes(err.code)){v.externalNext=null;v.externalComplete=false;v.subscriptions=[];v.sourceStates.newsletter='stale';v.checkedAt=null;v.sourceIndex=null;v.error+=' Начните заново кнопкой «Обновить историю».';}}}
  finally{if(relationshipActive(v)){v.busy=false;v.auto=false;renderRelationship(v);}}
 }

 function activityPanel(){return '<section class="panel viewer-activity" id="viewer-activity"><div class="row between"><h2>Билеты и возвраты</h2>'+(state.activityEnabled?'<button data-activity-refresh>Загрузить историю</button>':'')+'</div><p class="hint">'+(state.activityEnabled?'Сопоставление по email контакта. Проверка запускается по кнопке и не меняет заказы.':'Подключение истории пока выключено. В новой функции CRM нужно включить CRM_ACTIVITY_ENABLED.')+'</p><p id="activity-status" role="status" aria-live="polite"></p><div id="activity-summary"></div><div id="activity-items"></div><button data-activity-more hidden>Проверить следующие записи</button><p class="hint">Погашение билетов показывает работу контроля входа: покупатель мог брать билеты для нескольких человек. Для онлайн-заказа оно не подтверждает просмотр трансляции.</p></section>';}
 const activityDate=v=>v?date(v)+' · МСК':'Дата не сохранена';
 function activityMoney(value){const n=typeof value==='bigint'?value:BigInt(value);return (n/100n).toLocaleString('ru-RU')+','+(n%100n).toString().padStart(2,'0')+' ₽';}
 function activityEntry(e){
   const reference='Заказ № '+esc(e.orderReference),head='<small>'+esc(activityDate(e.at))+'</small><h3>'+esc(e.title)+'</h3>';
   let body='';
   if(e.kind==='purchase')body='<p>Оплаченный заказ · '+reference+(e.attendanceMode?' · '+({online:'онлайн',offline:'офлайн'}[e.attendanceMode]):'')+'</p><p>Билетов: '+esc(e.tickets)+' · Деньгами: '+(e.moneyMinor===null?'сумма не сохранена':esc(activityMoney(e.moneyMinor)))+'</p>'+(e.giftMinor!==null&&e.giftMinor>0?'<p>Подарочной картой: '+esc(activityMoney(e.giftMinor))+'</p>':'')+(e.giftMinor===null?'<p class="hint">Разбивка по подарочной карте не сохранена.</p>':'')+(e.dateBasis==='createdAt'?'<p class="hint">Показана дата записи: отдельная дата оплаты отсутствует.</p>':'')+(e.seatConflict?'<p class="error">В заказе отмечен конфликт мест — требуется проверка в билетной системе.</p>':'');
   if(e.kind==='redemption')body='<p>Погашено на входе: '+esc(e.count)+' · '+reference+'</p>';
   if(e.kind==='ticket_voided')body='<p>Билеты аннулированы: '+esc(e.count)+' · '+reference+'</p><p class="hint">Отметка об аннулировании не подтверждает возврат денег.</p>';
   if(e.kind==='refund'){
    const title={new:'Заявление на рассмотрении',approved:'Заявление одобрено',rejected:'Заявление отклонено',processing:'Платёжный сервис обрабатывает возврат',provider_succeeded:'В источнике сохранено подтверждение платёжного сервиса',manual_paid:'Сотрудник отметил возврат выполненным',unverified:'Выполнение возврата требует проверки'}[e.state]||'Статус требует проверки';
    body='<p>'+title+' · Заявление № '+esc(e.refundReference)+'</p><p>'+reference+'</p><p>Сумма по заявлению: '+(e.amountMinor===null?'не определена':esc(activityMoney(e.amountMinor)))+'</p>'+(e.amountConflict?'<p class="error">Суммы в источнике расходятся — требуется сверка.</p>':'')+'<p class="hint">Заявление подано: '+esc(activityDate(e.requestedAt))+'. Причины и документы возврата в CRM не переносятся.</p>';
   }
   return '<article class="activity-record" data-activity-kind="'+esc(e.kind)+'">'+head+body+'</article>';
 }
 async function loadActivity(fresh=false){
   if(!state.entity||state.type!=='contacts'||!$('#viewer-activity'))return;
   if(state.activity?.busy)return;
   if(fresh||!state.activity)state.activity={contactId:state.entity.id,items:new Map(),summary:{},cursor:null,busy:false,issues:0};
   const view=state.activity;if(!fresh&&!view.cursor&&view.items.size)return;
   const current=()=>state.activity===view&&state.entity?.id===view.contactId&&!!$('#viewer-activity');
   view.busy=true;const refresh=$('[data-activity-refresh]'),more=$('[data-activity-more]');refresh.disabled=true;more.disabled=true;
   $('#activity-status').textContent='Проверяем записи билетной системы…';$('#activity-status').className='';
   if(fresh){$('#activity-items').innerHTML='';$('#activity-summary').innerHTML='';more.hidden=true;}
   try{
    const r=await api({action:'contact_activity',id:view.contactId,cursor:fresh?'':view.cursor||''});if(!current())return;
    view.cursor=r.next;
    const messages={no_email:'Добавьте email контакту, чтобы сопоставить его заказы.',ambiguous:'Email указан у нескольких контактов CRM. Уточните карточки: история по общему адресу не приписывается одному человеку.',merged:'Откройте основную карточку объединённого контакта.'};
    if(r.match.state!=='ready'){view.items.clear();view.summary={};view.cursor=null;$('#activity-summary').innerHTML='';$('#activity-items').innerHTML='';$('#activity-status').textContent=messages[r.match.state]||'Сопоставление требует проверки.';more.hidden=true;return;}
    for(const e of r.items)view.items.set(e.id,e);
    for(const [k,v] of Object.entries(r.summary))view.summary[k]=['knownMoneyMinor','knownGiftMinor'].includes(k)?(view.summary[k]||0n)+BigInt(v):(view.summary[k]||0)+v;
    view.issues+=(r.issues?.missing||0)+(r.issues?.invalid||0);
    const sum=view.summary;$('#activity-summary').innerHTML='<div class="activity-metrics"><div><strong>'+esc(sum.orders)+'</strong><span>Найдено оплаченных заказов</span></div><div><strong>'+esc(activityMoney(sum.knownMoneyMinor))+'</strong><span>Деньгами по сохранённой разбивке</span></div><div><strong>'+esc(sum.refundRequests)+'</strong><span>Заявлений на возврат</span></div></div>'+(sum.unknownMoneyOrders?'<p class="password-note">В '+esc(sum.unknownMoneyOrders)+' заказах точная сумма деньгами не сохранена. Они не включены в сумму выше.</p>':'')+(sum.knownGiftMinor?'<p class="hint">Подарочными картами по сохранённой разбивке: '+esc(activityMoney(sum.knownGiftMinor))+'.</p>':'')+(r.match.excludedEmails.length?'<p class="password-note">Общие для нескольких контактов адреса исключены: '+r.match.excludedEmails.map(esc).join(', ')+'.</p>':'');
    const items=[...view.items.values()].sort((a,b)=>(b.at||'').localeCompare(a.at||'')||a.id.localeCompare(b.id));$('#activity-items').innerHTML=items.map(activityEntry).join('')||(r.progress.complete?'<p class="muted">По email контакта оплаченных заказов и связанных возвратов не найдено.</p>':'');
    $('#activity-status').textContent='Проверено записей сайта: '+r.progress.processed+' из '+r.progress.total+'. '+(r.progress.complete?'Проверка завершена.':'История ещё неполная — проверьте следующие записи.')+' Обновлено: '+activityDate(r.checkedAt)+(view.issues?' Часть записей удалена или требует проверки: '+view.issues+'.':'');
    $('#activity-status').className=r.progress.complete?'hint':'password-note';more.hidden=!r.next;refresh.textContent='Обновить историю';
   }catch(err){if(!current())return;$('#activity-status').textContent='История не обновлена. '+err.message;$('#activity-status').className='error';if(['activity_source_changed','activity_cursor_expired'].includes(err.code)){view.cursor=null;view.items.clear();view.summary={};$('#activity-summary').innerHTML='';$('#activity-items').innerHTML='';more.hidden=true;}else more.hidden=!view.cursor;}
   finally{view.busy=false;if(current()){refresh.disabled=false;more.disabled=false;}}
 }
 async function timeline(offset){const type=state.type,id=state.entity.id,token=state.token;const r=await api({action:'timeline',type,id,offset});if(state.type!==type||state.entity?.id!==id||state.token!==token||!$('#history'))return;const h=r.items.map(e=>'<div class="event"><small>'+esc(date(e.at))+' · МСК · '+esc(e.actorName)+'</small><p>'+esc(eventKinds[e.kind]||e.kind)+'</p>'+(e.fields?.length?'<p class="hint">'+e.fields.map(k=>esc(fieldNames[k]||k)).join(', ')+'</p>':'')+(e.note?'<p>'+esc(e.note)+'</p>':'')+'</div>').join('');if(!offset)$('#history').innerHTML='';$('#history-more')?.remove();$('#history').insertAdjacentHTML('beforeend',h+(r.next!==null?'<button id="history-more" data-history="'+r.next+'">Ещё события</button>':''));}
 function input(name,label,value='',type='text',full=false,required=false){if(name==='city')citySuggestions();return '<label class="field '+(full?'full':'')+'"><span>'+label+(required?' *':'')+'</span>'+(type==='textarea'?'<textarea class="ym-disable-keys" name="'+name+'" maxlength="4000" '+(required?'required':'')+'>'+esc(value)+'</textarea>':'<input class="ym-disable-keys" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(required?'required':'')+' '+(name==='city'?'list="crm-city-options" placeholder="Выберите или введите свой город" ':'')+'maxlength="'+(({city:120,physicalAddress:300,password:256}[name]||1500))+'">')+'</label>';}
 function select(name,label,html,full=false){return '<label class="field '+(full?'full':'')+'"><span>'+label+'</span><select name="'+name+'">'+html+'</select></label>';}
 // pack-v750 (ТЗ LINK-01…07): переходы «заказ ↔ CRM». Адрес — только в памяти вкладки (assets/staff-handoff-v1.js),
// поиск — точный адрес на сервере (find_email) среди карточек, видимых этому сотруднику. Ничего не создаётся и не объединяется.
function openOrders(email){const H=window.AelitaHandoff;if(!H)return notice('Переход в админку недоступен: обновите страницу.',true);const r=H.open('/admin/','orders_find',email);notice(r.ok?'Открыли админку в новой вкладке: там — заказы с этим адресом. Если админка попросит вход, после входа поиск продолжится.':H.reason(r.reason),!r.ok);}
function ordersInAdmin(x){const list=[...new Set((x&&x.emails||[]).map(e=>String(e).trim().toLowerCase()).filter(Boolean))];if(!list.length)return notice('У контакта нет адреса почты — искать заказы не по чему. Заказы в админке ищутся по почте покупателя.',true);if(list.length===1)return openOrders(list[0]);openDialog('Заказы в админке','<p>У контакта несколько адресов. По какому искать заказы?</p><div class="actions">'+list.map(e=>'<button data-orders-email="'+esc(e)+'">'+esc(e)+'</button>').join('')+'</div>');}
async function showInviteDraft(){
 const draft=state.inviteDraft;if(!draft||!state.user)return;
 if(draft.err){state.inviteDraft=null;return openDialog('Гость в CRM','<p>Данные не переданы. Вернитесь к пригласительному и нажмите кнопку ещё раз.</p>');}
 if(!isOwner()||!state.importEnabled)return openDialog('Гость в CRM','<p>Для переноса нужен владелец CRM и включённый импорт контактов.</p>');
 if(draft.loading&&ownsDialog(draft.loading))return;
 openDialog('Гость в CRM','<p role="status">Проверяем пригласительный…</p>');
 const loading=dialog.firstElementChild;
 draft.loading=loading;
 const current=()=>state.inviteDraft===draft&&ownsDialog(loading);
 try{
  const p=await api({action:'source_preview',source:'invitations',key:draft.key}),item=p.items[0];
  if(!current())return;
  if(!item?.eligible)throw new Error('В пригласительном нет доступных контактных данных.');
  const found=item.emails.length?await api({action:'find_email',email:item.emails[0]}):{items:[],total:0};
  if(!current())return;
  if(found.total>20)throw new Error('Слишком много совпадений. Уточните контакт в CRM.');
  openDialog('Добавить гостя в CRM','<p><b>'+esc(item.name)+'</b> · '+esc(item.emails.join(', '))+'</p><p>'+esc(item.sourceLabel)+'</p><p class="hint">Сохраним связь с пригласительным. Подписка на рассылку не включается.'+(!item.emails.length?' Почты нет: совпадение по имени не проверяется.':'')+'</p><form id="invite-crm-form">'+(found.items.length?'<label>Контакт с этой почтой<select name="contactId">'+found.items.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+(c.archived?' · в архиве':'')+'</option>').join('')+'</select></label>':'<p>Создадим новый контакт.</p>')+'<p class="form-error" role="alert"></p><button class="primary">'+(found.items.length?'Связать с контактом':'Создать контакт')+'</button></form>');
  $('#invite-crm-form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,btn=f.querySelector('button');btn.disabled=true;try{const out=await mutate('source_import',{source:'invitations',items:[{key:item.key,digest:item.digest}],...(f.contactId?{contactId:f.contactId.value}: {})});const id=out.created[0]||out.linked[0];if(!id)throw new Error('Контакт не связан: проверьте совпадения в CRM.');state.inviteDraft=null;dialog.close();state.tab='contacts';shell();await detail('contacts',id);notice(out.created.length?'Гость добавлен в CRM':'Пригласительный связан с контактом');}catch(err){f.querySelector('.form-error').textContent=err.message;btn.disabled=false;}};
 }catch(err){
  if(current())openDialog('Гость в CRM','<p class="error">'+esc(err.message)+'</p><button data-invite-retry>Повторить</button>');
 }finally{
  if(draft.loading===loading)delete draft.loading;
 }
}
async function showFind(){
  const f=state.find;if(!f||!state.user)return;
  if(f.err){state.find=null;openDialog('Поиск по почте из заказа','<p>'+esc(window.AelitaHandoff?AelitaHandoff.reason(f.err):'Адрес не передан.')+'</p>');return;}
  if(f.loading&&ownsDialog(f.loading))return;
  openDialog('Поиск по почте из заказа','<p class="hint" role="status">Ищем точное совпадение адреса <b>'+esc(f.email)+'</b> среди доступных вам контактов…</p>');
  const loading=dialog.firstElementChild;
  f.loading=loading;
  let r,error;
  try{r=await api({action:'find_email',email:f.email});}catch(err){error=err;}
  if(state.find!==f||f.loading!==loading)return;
  state.find=null;
  if(!ownsDialog(loading))return;
  if(error){openDialog('Поиск по почте из заказа','<p class="error">'+esc(error.message)+'</p>');return;}
  const row=c=>'<li><button data-find-open="'+esc(c.id)+'">'+esc(c.name)+(c.city?' · '+esc(c.city):'')+(c.archived?' · в архиве':'')+'</button></li>';
  const head='<p>Адрес: <b>'+esc(f.email)+'</b> (точное совпадение).</p>';
  if(!r.items.length)return openDialog('Поиск по почте из заказа',head+'<p>Среди доступных вам контактов такого адреса нет. Карточку не создаём автоматически: если человек нужен в CRM, добавьте его в «Контактах».</p>');
  openDialog('Поиск по почте из заказа',head+(r.items.length===1?'<p>Найден один контакт:</p>':'<p>Найдено несколько контактов ('+r.total+'). Выберите нужный — ничего не объединяется и не выбирается само.</p>')+'<ul class="find-list">'+r.items.map(row).join('')+'</ul>'+(r.total>r.items.length?'<p class="hint">Показаны первые '+r.items.length+'.</p>':''));
}
// pack-v751 (ТЗ TASK-01…06): «Создать задачу в CRM» из незавершённого заказа в админке. Черновик — в памяти вкладки;
// сервер (task_from_source) сам не даёт создать вторую задачу по той же попытке, повтор после сбоя — тот же request_id.
const TASK_TITLE='Связаться с покупателем и помочь оформить покупку';
function taskDraftText(d){const f=d.facts||{},L=[];if(f.title)L.push('Покупка: '+f.title+(f.when?' — '+f.when:''));if(f.stage)L.push('Где остановился: '+f.stage+(f.why?' ('+f.why+')':''));if(f.seats)L.push('Выбрано: '+f.seats);if(f.amount)L.push('Сумма: '+f.amount);if(f.attempts)L.push('Попыток оплаты: '+f.attempts);L.push('Из «Незавершённых заказов» в админке. Контакты покупателя — в отдельном поле задачи, удалятся сами через 30 дней: не переписывайте их сюда.');return L.join('\n');}
const taskBuyer=d=>{const f=d.facts||{};return {name:f.name||'',email:d.email||'',accountEmail:d.accountEmail||'',phone:f.phone||''};};
const taskStatus={open:'Открыта',in_progress:'В работе',done:'Выполнена',cancelled:'Отменена'};
function taskExisting(d,r){const list=r.items.map(t=>'<li><button data-task-open="'+esc(t.id)+'">'+esc(t.title)+' · '+esc(taskStatus[t.status]||t.status)+(t.ownerName?' · '+esc(t.ownerName):'')+(t.archived?' · в архиве':'')+'</button></li>').join('');
 openDialog('Задача по этой покупке уже есть','<p>По этой попытке покупки задача уже создана'+(r.items.length?':':'.')+'</p>'+(list?'<ul class="find-list">'+list+'</ul>':'')+(r.hidden?'<p class="hint">Ещё задач, недоступных вам: '+r.hidden+'. Уточните у владельца CRM.</p>':'')+'<p class="hint">Создавать вторую нужно, только если первая не про то же самое: появится ещё одна задача по той же покупке.</p><div class="actions"><button data-task-again>Всё равно создать ещё одну</button></div>');}
async function showTaskDraft(again=false){
 const d=state.taskDraft;if(!d||!state.user)return;
 if(d.err){state.taskDraft=null;return openDialog('Задача из заказа','<p>'+esc(window.AelitaHandoff?AelitaHandoff.reason(d.err):'Данные не переданы.')+'</p>');}
 if(!canWrite('tasks'))return openDialog('Задача из заказа','<p>У вас нет права создавать задачи в CRM. Попросите владельца CRM открыть доступ к разделу «Задачи» или передайте покупку коллеге.</p>');
 if(d.loading&&ownsDialog(d.loading))return;
 if(again)d.again=true;
 const checkStatus=!again&&!d.checked,lookupContact=d.matches===undefined&&d.email;
 if(checkStatus||lookupContact){
   const message=checkStatus?'Проверяем, нет ли уже задачи по этой покупке…':'Ищем контакт по почте из заказа…';
   openDialog('Задача из заказа','<p class="hint" role="status">'+message+'</p>');
   const loading=dialog.firstElementChild;
   d.loading=loading;
   const current=()=>state.taskDraft===d&&ownsDialog(loading);
   try{
     if(checkStatus){
       const r=await api({action:'task_source_status',sourceRef:d.sourceRef});
       if(!current())return;
       if(r.items.length||r.hidden){d.seen=r.items.length+r.hidden;return taskExisting(d,r);}
       d.checked=true;
     }
     if(lookupContact){
       let matches=null;
       try{matches=(await api({action:'find_email',email:d.email})).items;}catch{}
       if(!current())return;
       d.matches=matches;
     }
   }catch(err){
     if(current())openDialog('Задача из заказа','<p class="error">'+esc(err.message)+'</p><div class="actions"><button data-task-retry>Попробовать ещё раз</button></div>');
     return;
   }finally{
     if(d.loading===loading)delete d.loading;
   }
 }
 if(d.matches===undefined)d.matches=null;
 const m=d.matches||[],pick=d.contactId!==undefined?d.contactId:(m.length===1?m[0].id:(m.length?null:''));
 const contacts=(d.email?(d.matches===null?'<p class="hint">Контакты по почте сейчас не проверить — можно сохранить без связи и связать потом.</p>':!m.length?'<p class="hint">Среди доступных вам контактов адреса '+esc(d.email)+' нет. Контакт не создаётся автоматически.</p>':m.length>1?'<p class="hint">С этим адресом несколько контактов — выберите нужный или сохраните без связи.</p>':''):'<p class="hint">В заказе нет почты — задача сохранится без связи с контактом.</p>')
  +'<fieldset class="task-contact"><legend>Контакт</legend>'+m.map(c=>'<label><input type="radio" name="contactId" value="'+esc(c.id)+'"'+(pick===c.id?' checked':'')+'> '+esc(c.name)+(c.archived?' · в архиве':'')+'</label>').join('')+'<label><input type="radio" name="contactId" value=""'+(pick===''?' checked':'')+'> Без связи с контактом</label></fieldset>';
 const own=state.user.role!=='owner'&&state.user.access&&state.user.access.editScope==='assigned';const staff=(state.lookups.staff||[]).filter(x=>!own||x.id===state.user.id),owner=d.ownerId||(staff.some(x=>x.id===state.user.id)?state.user.id:'');
 const bc=taskBuyer(d),buyerBox='<div class="task-buyer"><p class="eyebrow">Контакты покупателя</p><p>'+([bc.name,bc.email,bc.accountEmail&&'кабинет: '+bc.accountEmail,bc.phone].filter(Boolean).map(esc).join(' · ')||'в записи покупки контактов нет')+'</p><p class="hint">Сохранятся в задаче отдельным полем и удалятся сами через 30 дней или когда покупатель удалит свои данные.</p></div>';
 openDialog(d.again?'Ещё одна задача по этой покупке':'Задача из заказа','<form id="task-draft">'+(d.again?'<p class="error">По этой покупке уже есть задача — эта будет второй.</p>':'')
  +'<label for="td-title">Название</label><input class="ym-disable-keys" id="td-title" name="title" maxlength="180" required value="'+esc(d.title||TASK_TITLE)+'">'
  +'<label for="td-desc">Описание</label><textarea class="ym-disable-keys" id="td-desc" name="description" rows="8" maxlength="4000">'+esc(d.description!==undefined?d.description:taskDraftText(d))+'</textarea>'
  +'<label for="td-owner">Ответственный</label><select id="td-owner" name="ownerId" required><option value="">Выберите сотрудника</option>'+staff.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===owner?' selected':'')+'>'+esc(x.label)+'</option>').join('')+'</select>'
  +buyerBox+contacts+'<p class="form-error" id="td-error" role="alert"></p><div class="actions"><button class="primary" type="submit">Создать задачу</button></div></form>');
 const form=$('#task-draft'),keep=()=>{d.title=form.title.value;d.description=form.description.value;d.ownerId=form.ownerId.value;const c=form.querySelector('[name=contactId]:checked');d.contactId=c?c.value:undefined;};
 form.addEventListener('input',keep);form.addEventListener('change',keep);
 form.onsubmit=e=>{e.preventDefault();keep();guarded(()=>saveTaskDraft(d));};
}
async function saveTaskDraft(d){
 const form=$('#task-draft'),err=$('#td-error'),btn=form&&form.querySelector('[type=submit]');if(!form)return;err.textContent='';
 if(!d.ownerId){err.textContent='Выберите ответственного.';return;}
 if(d.contactId===undefined){err.textContent='Выберите контакт или «Без связи с контактом».';return;}
 d.rid=d.rid||rid();btn.disabled=true;let r;
 try{r=await api({action:'task_from_source',sourceRef:d.sourceRef,again:d.again===true,...(d.again?{seen:d.seen}:{}),buyer:taskBuyer(d),request_id:d.rid,data:{title:d.title,description:d.description,ownerId:d.ownerId,contactId:d.contactId||null,status:'open',priority:'normal'}});}
 catch(e){if(state.taskDraft!==d)return;btn.disabled=false;if(e.code&&!['crm_connection_unavailable','crm_invalid_response'].includes(e.code)&&!(e.status>=500)){d.rid=null;err.textContent=e.message;return;}
  err.innerHTML=esc('Ответ CRM не дошёл — неизвестно, сохранилась ли задача. Черновик на месте.')+' <button type="button" data-task-check>Проверить</button>';return;}
 if(state.taskDraft!==d)return;
 if(r.created===false){d.checked=true;d.rid=null;d.again=false;d.seen=r.seen;return taskExisting(d,{items:r.existing||[],hidden:r.hidden||0});}
 state.taskDraft=null;openDialog('Задача создана','<p>Задача «'+esc(d.title)+'» создана'+(r.replayed?' (повтор запроса — вторая не создана)':'')+'.</p><div class="actions"><button class="primary" data-task-open="'+esc(r.id)+'">Открыть задачу</button></div>');
}
function taskDraftBar(){$('#task-draft-bar')?.remove();if(!state.taskDraft||!$('#view'))return;const b=document.createElement('div');b.id='task-draft-bar';b.className='task-draft-bar';b.setAttribute('role','status');b.innerHTML='Черновик задачи из заказа не сохранён. <button type="button" data-task-back>Вернуться к черновику</button> <button type="button" data-task-drop>Удалить черновик</button>';b.addEventListener('click',e=>{if(e.target.closest('[data-task-back]')){b.remove();guarded(()=>showTaskDraft(state.taskDraft&&state.taskDraft.again));}if(e.target.closest('[data-task-drop]')){state.taskDraft=null;b.remove();notice('Черновик удалён, в CRM ничего не изменилось.');}});$('#view').before(b);}
async function checkTaskDraft(){const d=state.taskDraft;if(!d)return;const err=$('#td-error');let r;try{r=await api({action:'task_source_status',sourceRef:d.sourceRef});}catch(e){if(err)err.textContent='Проверить не удалось: '+e.message+' Попробуйте ещё раз.';return;}
 if(state.taskDraft!==d)return;if(r.items.length&&!d.again){state.taskDraft=null;return openDialog('Задача создана','<p>Задача сохранилась, повторять не нужно.</p><ul class="find-list">'+r.items.map(t=>'<li><button data-task-open="'+esc(t.id)+'">'+esc(t.title)+'</button></li>').join('')+'</ul>');}
 if(err)err.textContent='Задача не найдена — можно нажать «Создать задачу» ещё раз: повтор безопасен, вторая не появится.';}
function ownsDialog(content){return dialog.open&&dialog.firstElementChild===content;}
function openDialog(title,body){dialog.dataset.forced='';let changed=false;dialog.crmDirty=()=>changed;dialog.oninput=dialog.onchange=()=>{changed=true;};dialog.innerHTML='<div class="row between"><h2 id="editor-title">'+title+'</h2><button type="button" data-dialog-close aria-label="Закрыть">×</button></div>'+body;if(!dialog.open)dialog.showModal();
 // Native dialog can keep scrollTop and focus a field near the bottom on reopening.
 const heading=dialog.querySelector('#editor-title');
 heading.tabIndex=-1;heading.focus({preventScroll:true});dialog.scrollTop=0;
 queueMicrotask(()=>{for(const form of dialog.querySelectorAll('form'))window.AelitaWorkForms?.clean(form);});}
 async function edit(type,row={}){
   if(dialog.open&&!canCloseEditor())return;
   const job={token:state.token};state.editorJob=job;let catalog=null;if(type==='projects'){catalog=await api({action:'event_catalog'});if(state.editorJob!==job||state.token!==job.token)return;}
   const x={ownerId:state.user.id,...row},extra=state.productionReady?production.editor(type,x):{fields:''};let fields='';
   if(type==='contacts')fields=input('name','Имя',x.name,'text',true,true)+input('emails','Email — по одному на строке',(x.emails||[]).join('\n'),'textarea')+input('phones','Телефоны с кодом страны (+…) — по одному на строке',(x.phones||[]).join('\n'),'textarea')+input('city','Город',x.city)+input('tags','Метки через запятую',(x.tags||[]).join(', '))+'<div class="field full"><span>Тип контакта</span><div class="checkset">'+Object.entries(contactRoles).map(([k,v])=>'<label><input type="checkbox" name="roles" value="'+k+'" '+((x.roles||[]).includes(k)?'checked':'')+'>'+v+'</label>').join('')+'</div></div><label class="field full"><span>Организации — можно выбрать несколько</span><select multiple name="organizationIds">'+state.lookups.organizations.map(y=>'<option value="'+y.id+'" '+((x.organizationIds||[]).includes(y.id)?'selected':'')+'>'+esc(y.label)+'</option>').join('')+'</select></label>'+input('notes','Описание',x.notes,'textarea',true);
   if(type==='organizations')fields=input('name','Название',x.name,'text',true,true)+select('type','Тип',options(orgTypes,x.type||'other'))+input('city','Город',x.city)+input('physicalAddress','Фактический адрес',x.physicalAddress,'text',true)+input('website','Сайт https://',x.website,'url',true)+(state.organizationContactsReady?
     window.AelitaOrgChannels.editor(x):'')+(extra.social||'')+input('notes','Описание',x.notes,'textarea',true);
   if(type==='organizations'&&state.entriesReady)fields+='<section class="field full crm-inline-notes" aria-label="Заметки"></section>';
   if(type==='tasks')fields=input('title','Задача',x.title,'text',true,true)+select('status','Статус',options(statuses,x.status||'open'))+select('priority','Приоритет',options({normal:'Обычный',high:'Высокий'},x.priority||'normal'))+input('dueAt','Срок — Москва',moscowInput(x.dueAt),'datetime-local')+select('contactId','Контакт',lookup('contacts',x.contactId))+select('organizationId','Организация',lookup('organizations',x.organizationId))+select('dealId','Сделка',lookup('deals',x.dealId))+input('description','Описание',x.description,'textarea',true);
   if(type==='deals')fields=input('title','Название сделки',x.title,'text',true,true)+select('pipeline','Воронка',options(pipelines,x.pipeline||'partnerships'))+select('stage','Этап',options(state.productionReady&&x.show?production.stageNames:stages,x.stage||'new'))+input('amountRub','Плановая сумма, ₽',x.amountMinor==null?'':String(x.amountMinor/100))+input('closeDate','Плановая дата',x.closeDate,'date')+select('contactId','Контакт',lookup('contacts',x.contactId))+select('organizationId','Организация',lookup('organizations',x.organizationId))+input('lostReason','Причина закрытия без сделки',x.lostReason,'textarea',true)+input('description','Описание',x.description,'textarea',true)+input('documentLinks','Ссылки на документы https:// — по одной на строке',(x.documentLinks||[]).join('\n'),'textarea',true)+'<p class="hint full">Плановая сумма не является оплатой. CRM не выставляет счёт и не меняет билет.</p>';
   if(['tasks','deals'].includes(type))fields+=select('projectId','Проект или событие',lookup('projects',x.projectId,type==='tasks'?'Не задан — наследовать из сделки':'Без проекта'),true)+(type==='tasks'?'<p id="task-project-hint" class="hint full"></p>':'');
   if(type==='projects'){const multi=(name,label,kind,values)=>'<label class="field full"><span>'+label+'</span><select multiple name="'+name+'">'+(state.lookups[kind]||[]).map(y=>'<option value="'+y.id+'" '+((values||[]).includes(y.id)?'selected':'')+'>'+esc(y.label)+(y.archived?' · архив':'')+'</option>').join('')+'</select></label>';const sourceOptions='<option value="">Не связывать</option>'+catalog.items.map(y=>'<option value="'+esc(y.sourceRef)+'" '+(y.sourceRef===x.sourceRef?'selected':'')+'>'+esc(projectEventLabel(y))+'</option>').join('')+(x.sourceRef&&!catalog.items.some(y=>y.sourceRef===x.sourceRef)?'<option selected value="'+esc(x.sourceRef)+'">Связанное событие временно недоступно</option>':'');fields=input('title','Название',x.title,'text',true,true)+select('kind','Тип',options(projectKinds,x.kind||'project'))+select('status','Статус',options(projectStatuses,x.status||'planning'))+input('startsAt','Начало — Москва',moscowInput(x.startsAt),'datetime-local')+input('endsAt','Окончание — Москва',moscowInput(x.endsAt),'datetime-local')+input('city','Город',x.city)+select('venueOrganizationId','Площадка','<option value="">Площадка не выбрана</option>'+(state.lookups.organizations||[]).filter(y=>(state.productionReady?production.isVenue(y):y.type==='venue')||y.id===x.venueOrganizationId).map(y=>'<option value="'+esc(y.id)+'" '+(y.id===x.venueOrganizationId?'selected':'')+'>'+esc(y.label)+(y.archived?' · архив':'')+'</option>').join(''))+input('description','Описание',x.description,'textarea',true)+'<details class="field full project-extra" '+(x.hostContactId||x.contactIds?.length||x.organizationIds?.length?'open':'')+'><summary>Участники и партнёры</summary><div class="form-grid">'+select('hostContactId','Ведущий / куратор',lookup('contacts',x.hostContactId),true)+multi('contactIds','Контакты — можно выбрать несколько','contacts',x.contactIds)+multi('organizationIds','Организации — можно выбрать несколько','organizations',x.organizationIds)+'</div></details><details class="field full project-extra" '+(x.sourceRef||x.pageUrl?'open':'')+'><summary>Связь с сайтом</summary><div class="form-grid">'+select('sourceRef','Событие сайта или кассы',sourceOptions,true)+input('pageUrl','Публичная страница Аэлиты',x.pageUrl,'url',true)+'<p class="hint full">Связь справочная: внутренние сроки и задачи CRM остаются отдельными. Перенос или отмену можно проверить в карточке события.</p>'+(catalog.catalogStatus&&catalog.catalogStatus.state!=='ready'?'<p class="password-note full" role="status">'+esc(catalog.catalogStatus.message)+'</p>':'')+'</div></details>';}
   const obligation=state.obligationsReady&&type==='tasks'?window.AelitaCrmObligations.editor(x,{input,select,options}):null;
   fields+=extra.fields+(obligation?.html||'')+select('ownerId','Ответственный',state.user.access?.editScope==='assigned'?'<option value="'+esc(state.user.id)+'">'+esc(state.user.name)+'</option>':lookup('staff',x.ownerId,'Выберите сотрудника'));
   const editorTitle=(row.id?{contacts:'Контакт',organizations:'Организация',tasks:'Задача',deals:'Сделка',projects:'Проект или событие'}:{contacts:'Новый контакт',organizations:'Новая организация',tasks:'Новая задача',deals:'Новая сделка',projects:'Новый проект или событие'})[type]||labels[type];
   openDialog(editorTitle,'<form id="entity-form"><div class="form-grid">'+fields+'</div><p class="form-error" role="alert" tabindex="-1"></p><div class="actions"><button class="primary">Сохранить</button><button type="button" data-dialog-close>Отмена</button></div></form>');
   // Keep existing restricted relationships selected without disclosing their labels.
   for(const key of ['contactId','organizationId','dealId','projectId','venueOrganizationId','hostContactId','organizationIds','contactIds']){const el=$('#entity-form [name='+key+']');if(!el)continue;for(const id of (Array.isArray(x[key])?x[key]:x[key]?[x[key]]:[]))if(![...el.options].some(o=>o.value===id)){const option=document.createElement('option');option.value=id;option.textContent='Связь вне вашего доступа';option.selected=true;el.append(option);}}
   if(type==='tasks'){const form=$('#entity-form'),hint=()=>{const deal=state.lookups.deals.find(d=>d.id===form.dealId.value),p=(state.lookups.projects||[]).find(p=>p.id===deal?.projectId);$('#task-project-hint').textContent=p?'У сделки проект «'+p.label+'». Без отдельного проекта задача наследует эту связь.':'Без проекта и без сделки с проектом задача остаётся общей.';};form.dealId.onchange=hint;hint();}
   const editor=$('#entity-form'),usability=window.AelitaCrmUsability;
   if(type==='organizations')window.AelitaOrgChannels.mount(editor);
   if(type==='organizations')usability?.selectMenu(editor.elements.namedItem('type'),'Тип организации');
   {
     const dirty=()=>{job.dirty=true;};
     dialog.crmDirty=()=>window.AelitaWorkForms?AelitaWorkForms.dirty(editor):job.dirty;
     editor.addEventListener('input',dirty);
     editor.addEventListener('change',dirty);
     editor.addEventListener('click',e=>{if(e.target.closest('.crm-inline-notes button')?.textContent==='Отменить удаление')dirty();});
   }
   const noteRoot=editor.querySelector('.crm-inline-notes');
   const collectNotes=noteRoot&&usability?.notes(noteRoot,x,api,state.user.id,date);
   let savedPayload='',saveRequest,suggestionReviewed='';
   if(state.productionReady)production.wireEditor(editor,type);
   if(obligation)window.AelitaCrmObligations.wire(editor,x,state,obligation,esc);
   usability?.longMenus(editor);usability?.groupEditor(editor,type);window.AelitaWorkForms?.clean(editor);
   if(type==='contacts'){
     editor.elements.namedItem('emails').inputMode='email';
     if(!row.id)editor.elements.namedItem('name').focus();
   }
   $('#entity-form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,btn=f.querySelector('button.primary');if(f.dataset.saving==='1')return;const errorNote=f.querySelector('.form-error');errorNote.textContent='';if(window.AelitaWorkUI&&!AelitaWorkUI.validateURLs(f))return;f.dataset.saving='1';btn.disabled=true;btn.setAttribute('aria-busy','true');const oldLabel=btn.textContent;btn.textContent='Проверяем…';let locked=[];const unlock=()=>{for(const {el,disabled} of locked)el.disabled=disabled;locked=[];};try{
     const d=new FormData(f),data=Object.fromEntries(d);const split=v=>String(v||'').split(/[\n,;]+/).map(v=>v.trim()).filter(Boolean);
     if(type==='contacts'){data.emails=split(data.emails);data.phones=split(data.phones);data.tags=split(data.tags);data.roles=d.getAll('roles');data.organizationIds=d.getAll('organizationIds');}
     if(type==='projects'){for(const k of ['startsAt','endsAt'])data[k]=data[k]?new Date(data[k]+':00+03:00').toISOString():null;data.contactIds=d.getAll('contactIds');data.organizationIds=d.getAll('organizationIds');}
     if(type==='tasks')data.dueAt=data.dueAt?new Date(data.dueAt+':00+03:00').toISOString():null;
     if(type==='deals'){const value=String(data.amountRub||'0').trim();if(!/^\d+(?:[.,]\d{1,2})?$/.test(value))throw Error('Сумма: рубли и не больше двух знаков после запятой');const parts=value.replace(',','.').split('.');data.amountMinor=Number(parts[0])*100+Number((parts[1]||'').padEnd(2,'0'));delete data.amountRub;data.documentLinks=String(data.documentLinks||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);}
     if(state.productionReady)production.collect(f,type,data);
     if(type==='organizations'&&state.organizationContactsReady)window.AelitaOrgChannels.collect(f,data);
     if(obligation)window.AelitaCrmObligations.collect(f,data,x);
     if(state.showEventsReady&&type==='deals')window.AelitaCrmShowEvents.collect(data,!!data.show,state.calendarReady);
     const notes=collectNotes?.();
     const payload={type,id:row.id,base_revision:row.revision,data,allow_duplicate:!!f.querySelector('[name=allow_duplicate]:checked'),...(notes?.length?{notes}:{})};
     locked=[...f.querySelectorAll('input,select,textarea,button')].map(el=>({el,disabled:el.disabled}));for(const {el} of locked)el.disabled=true;
     if(['organizations','contacts'].includes(type)){
       delete data.allow_duplicate;const fingerprint=JSON.stringify(data);if(suggestionReviewed!==fingerprint){const found=await api({action:'record_suggestions',type,id:row.id,data});if(!f.isConnected||state.editorJob!==job)return;let box=f.querySelector('[data-record-suggestions]');if(!box){box=document.createElement('section');box.className='full panel';box.dataset.recordSuggestions='';placeEditorReview(f,box);}if(found.candidates.length||found.fields.length){box.innerHTML='<h3>Проверьте перед сохранением</h3>'+found.candidates.map(c=>'<p><a href="'+esc(work.recordUrl(type,c.id))+'" target="_blank" rel="noopener">'+esc(c.name)+'</a> · '+esc(c.city||'Город не указан')+' · '+esc(c.reasons.join(', '))+'</p>').join('')+(found.fields.length?'<p>'+found.fields.map(p=>esc(p.before)+' → '+esc(p.proposed)).join('; ')+'</p><button type="button" data-use-city>Принять название города из справочника</button>':'')+(type==='contacts'&&isOwner()&&!f.querySelector('[name=allow_duplicate]')?'<label class="check"><input type="checkbox" name="allow_duplicate"> Это разные люди — сохранить отдельную карточку</label>':'')+'<p class="hint">Карточки открываются отдельно; введённые поля остаются здесь. Повторное сохранение подтверждает выбранные данные.</p>';const city=box.querySelector('[data-use-city]');if(city)city.onclick=()=>{f.elements.city.value=found.fields.find(x=>x.field==='city').proposed;suggestionReviewed='';box.remove();};suggestionReviewed=fingerprint;btn.textContent=found.candidates.length&&!row.id?'Сохранить как отдельную карточку':'Сохранить проверенные данные';focusFeedback(box);return;}box.remove();suggestionReviewed=fingerprint;}
     }
     btn.textContent='Сохраняем…';const serialized=JSON.stringify(payload);
     if(serialized!==savedPayload){savedPayload=serialized;saveRequest=rid();}
     const r=row.interactionSource?await mutate('task_from_interaction',{entryId:row.interactionSource.id,additional:row.interactionSource.additional,data}):
       row.mailSource?await mutate('task_from_mail',{contactId:row.mailSource.contactId,organizationId:row.mailSource.organizationId,messageId:row.mailSource.id,data}):
       await mutate('save',payload,saveRequest);
     if(r.restricted)throw Error('Из записи уже создана задача вне вашего доступа.');if(state.editorJob!==job||state.token!==job.token||!dialog.open||$('#entity-form')!==f)return;window.AelitaWorkForms?.clean(f);dialog.close();const lookups=await api({action:'lookups'});if(state.editorJob!==job||state.token!==job.token)return;state.lookups=lookups;await detail(type,r.id);notice('Карточка сохранена');
   }catch(err){
     unlock();
     if(!f.isConnected||state.editorJob!==job)return;
     const fieldError=['invalid_url','project_url'].includes(err.code)&&window.AelitaWorkUI?.urlError(f,err.details?.field,err.message);
     if(err.code==='revision_conflict'&&row.id)showRecordConflict(f,row,type);
     if(!fieldError){
       errorNote.textContent=(err.message||'Не удалось сохранить карточку.')+(err.details?.ids?.length?' Откройте существующий контакт и при необходимости объедините карточки.':'');
       focusFeedback(errorNote);
     }
     if(err.code==='duplicate_contact'&&isOwner()&&!f.querySelector('[name=allow_duplicate]'))errorNote.insertAdjacentHTML('afterend','<label class="row crm-duplicate-choice"><input type="checkbox" name="allow_duplicate">Это разные люди — сохранить отдельный контакт</label>');
   }finally{unlock();delete f.dataset.saving;btn.disabled=false;btn.removeAttribute('aria-busy');if(['Проверяем…','Сохраняем…'].includes(btn.textContent))btn.textContent=oldLabel;window.AelitaWorkForms?.refresh();}};
 }
 function moscowInput(v){if(!v)return '';const p=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(v));return p.replace(' ','T');}
 function passwordForm(forced=false){openDialog(forced?'Задайте личный пароль':'Изменить пароль','<p class="password-note">'+(forced?'Первый вход: замените временный пароль.':'Смена пароля завершит сеансы CRM и админки.')+'</p><form id="password-form"><div class="form-grid">'+input('oldPassword','Текущий пароль','','password',true,true)+input('newPassword','Новый пароль — от 12 символов','','password',true,true)+input('repeat','Повторите новый пароль','','password',true,true)+'</div><p class="form-error" role="alert"></p><button class="primary">Сохранить пароль</button></form>');dialog.dataset.forced=forced?'1':'';$('#password-form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget;if(f.newPassword.value!==f.repeat.value){f.querySelector('.form-error').textContent='Новые пароли не совпадают';return;}f.querySelector('button').disabled=true;try{await mutate('password_change',{oldPassword:f.oldPassword.value,newPassword:f.newPassword.value});dialog.dataset.forced='';clearSession();gate();notice('Пароль изменён. Войдите с новым паролем.');}catch(err){f.querySelector('.form-error').textContent=err.message;f.querySelector('button').disabled=false;}};}
 async function team(){const r=await api({action:'staff_list'});state.staff=r.items;$('#view').innerHTML='<div class="crm-list-heading"><h1>Команда</h1><div class="actions crm-list-actions"><button class="primary" data-staff-new>Пригласить сотрудника</button></div></div><p class="hint">Логин и подтверждённая почта подходят для входа. Права CRM и доступ к админке назначаются отдельно. Смена доступа завершает прежние сеансы.</p><div class="list">'+r.items.map(u=>'<article class="record"><h3>'+esc(u.name)+'</h3><p>'+esc(u.login)+' · '+roles[u.role]+(u.disabled?' · Доступ выключен':'')+'</p><p>'+esc(u.email||'Почта ещё не привязана')+(u.email?(u.emailVerified?' · подтверждена':' · ожидает подтверждения'):'')+'</p>'+(u.accessInvitation?'<p class="hint">'+esc(accessMailLabel(u.accessInvitation))+' · ссылка до '+esc(date(u.accessInvitation.expiresAt))+'</p>':'')+'<p class="hint">'+(u.smmProject?'Только SMM · '+esc(u.smmProject):u.adminAccess?'Админка сайта: доступ открыт':'Админка сайта: доступа нет')+' · '+(u.customAccess?'Индивидуальные права CRM':'Стандартные права роли')+'</p><div class="actions"><button data-staff-edit="'+u.id+'">Доступ</button><button data-staff-send="'+u.id+'" '+(!u.email||u.disabled?'disabled':'')+'>Отправить доступ на почту</button><button data-staff-reset="'+u.id+'">Временный пароль</button></div></article>').join('')+'</div>';}

 function accessMailLabel(d){return ({accepted:'письмо принято почтовым сервером',failed:'отправка не удалась',unknown:'результат отправки не подтверждён',pending:'отправка ожидается',sending:'отправка ещё не подтверждена'})[d.state]||'проверьте отправку';}
 function deliveryText(d){return d?.state==='accepted'?'Почтовый сервер принял приглашение. Сотрудник задаст пароль по ссылке из письма.':d?.state==='failed'?'Письмо не принято почтовым сервером. Запись сохранена; повторите отправку из карточки сотрудника.':d?.state==='superseded'?'Приглашение уже заменено новым или доступ изменён. Обновите команду.':'Результат отправки пока не подтверждён. Обновите команду; повторная отправка отдельной кнопкой заменит прежнюю ссылку.';}
 function emailForm(forced=false){openDialog('Почта для единого входа','<p>Подтвердите адрес, чтобы входить по логину или почте и получать доступ к рабочим разделам.</p><form id="staff-email-form">'+input('email','Электронная почта',state.user.email||(/@/.test(state.user.login)?state.user.login:''),'email',true,true)+'<p class="form-error" role="status"></p><button class="primary">Прислать подтверждение</button><button type="button" id="staff-email-signout">Выйти из учётной записи</button></form>');dialog.dataset.forced=forced?'1':'';const f=$('#staff-email-form');$('#staff-email-signout').onclick=()=>guarded(()=>signOut(false));f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button');btn.disabled=true;try{const r=await mutate('staff_email_request',{email:f.elements.namedItem('email').value});f.querySelector('.form-error').textContent=r.delivery?.state==='accepted'?'Письмо принято сервером. Подтвердите адрес по ссылке, затем войдите снова.':deliveryText(r.delivery);}catch(err){f.querySelector('.form-error').textContent=err.message;}finally{btn.disabled=false;}};}
 async function sendStaffAccess(id,button){const u=state.staff.find(x=>x.id===id);if(!u)return;button.disabled=true;try{const r=await mutate('staff_send_access',{id:u.id,base_revision:u.revision});await team();notice(deliveryText(r.delivery),r.delivery?.state!=='accepted');}catch(err){notice(err.message,true);}finally{button.disabled=false;}}

 function staffForm(u={},reset=false){
  const existing=!!u.id,types=['contacts','organizations','tasks','deals','projects'],a=u.access||{visibility:'all',editScope:'all',externalHistory:true,sections:Object.fromEntries(types.map(t=>[t,'write']))};
  let fields=reset?input('password','Новый временный пароль — от 12 символов','','password',true,true):input('name','Имя сотрудника',u.name,'text',true,true)+input('email','Электронная почта',u.email,'email',true,true)+(existing?'':input('login','Личный логин','','text',true,true))+select('role','Роль',options(roles,u.role||'manager'))+'<label class="field full access-choice"><input type="checkbox" name="adminAccess" '+(u.adminAccess?'checked':'')+'> Админка сайта — полный доступ к операциям</label>'+(existing?'<label class="field full access-choice"><input type="checkbox" name="disabled" '+(u.disabled?'checked':'')+'> Выключить доступ</label>':'')+'<label class="field full access-choice"><input name="customAccess" type="checkbox" '+(u.customAccess?'checked':'')+'> Индивидуальные права CRM</label><fieldset class="full access-settings"><legend>Доступ сотрудника</legend><p class="hint">Разрешения применяются сервером к спискам, поиску, связям, журналу и изменениям. Доступ к проекту сам по себе не открывает чужие карточки.</p><div class="form-grid">'+select('accessVisibility','Какие карточки видит',options({all:'Все в разрешённых разделах',assigned:'Только свои'},a.visibility),true)+select('accessEdit','Какие карточки меняет',options({all:'Все доступные для изменения',assigned:'Только свои'},a.editScope),true)+types.map(t=>select('access_'+t,labels[t],options({none:'Нет доступа',read:'Просмотр',write:'Изменение'},a.sections[t]),true)).join('')+'<label class="field full access-choice"><input name="externalHistory" type="checkbox" '+(a.externalHistory?'checked':'')+'> Внешняя история контакта: заявки, билеты и рассылка</label></div></fieldset><div class="full access-preview" id="access-preview" hidden></div>';
  if(!reset)fields+=input('smmProject','Только SMM · ID проекта CREW',u.smmProject||'','text',true)+
    '<p class="hint full">Укажите ID проекта для работы с календарём и черновиками. Полный доступ к админке при этом должен быть выключен.</p>';
  if(!reset)fields+='<fieldset class="full"><legend>Рабочие инструменты CRM</legend><p class="hint">Применение импорта требует права менять организации и людей и видеть остальные разделы. Объединение требует права менять все связанные разделы. Подготовленную партию можно явно передать владельцу.</p>'+Object.entries({prepareImport:'Подготовка импорта без применения',applyImport:'Применение утверждённого импорта',qualityReview:'Разбор качества и командные решения',mergeRecords:'Объединение карточек и связей',prepareAudience:'Подготовка аудиторий и черновиков рассылки',launchCampaign:'Запуск кампаний и тестовых отправок'}).map(([key,label])=>'<label class="field full access-choice"><input type="checkbox" name="tool_'+key+'" '+(a.tools?.[key]?'checked':'')+'> '+label+'</label>').join('')+'</fieldset>';
  openDialog(reset?'Сброс пароля':existing?'Доступ сотрудника':'Новый сотрудник','<form id="staff-form"><div class="form-grid">'+fields+'</div><p class="form-error" role="alert"></p><button class="primary">Сохранить</button></form>');
  const form=$('#staff-form'),job={token:state.token};state.staffEditor=job;let reviewed=null;
  const accessOf=()=>{if(!form.customAccess?.checked||form.role.value==='owner')return null;return {version:1,visibility:form.accessVisibility.value,editScope:form.accessEdit.value,externalHistory:form.externalHistory.checked,tools:Object.fromEntries(['prepareImport','applyImport','qualityReview','mergeRecords','prepareAudience','launchCampaign'].map(k=>[k,form.elements['tool_'+k]?.checked===true])),sections:Object.fromEntries(types.map(t=>[t,form.elements['access_'+t].value]))};};
  const fieldsState=()=>{if(reset)return;const role=form.role.value,custom=form.customAccess;form.adminAccess.disabled=role==='owner';if(role==='owner')form.adminAccess.checked=true;custom.disabled=role==='owner';if(role==='owner')custom.checked=false;for(const box of form.querySelectorAll('fieldset')){box.hidden=!custom.checked;box.disabled=!custom.checked;}for(const k of ['applyImport','qualityReview','mergeRecords','launchCampaign']){const el=form.elements['tool_'+k];if(el){el.disabled=role==='viewer';if(role==='viewer')el.checked=false;}}for(const t of types){const select=form.elements['access_'+t],write=[...select.options].find(o=>o.value==='write');write.disabled=role==='viewer';if(role==='viewer'&&select.value==='write')select.value='read';}if(role==='viewer'||form.accessVisibility.value==='assigned')form.accessEdit.value='assigned';form.accessEdit.disabled=form.accessVisibility.value==='assigned'||role==='viewer';};fieldsState();
  form.oninput=()=>{reviewed=null;fieldsState();if($('#access-preview'))$('#access-preview').hidden=true;form.querySelector('.primary').textContent='Сохранить';};
  form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('.primary');btn.disabled=true;try{const d=new FormData(form),v=Object.fromEntries(d),access=reset?undefined:accessOf(),data={name:v.name,role:v.role,login:v.login,password:v.password,id:u.id,base_revision:u.revision,disabled:d.has('disabled'),...(reset?{}:{access,email:v.email,adminAccess:form.adminAccess.checked,smmProject:(v.smmProject||'').trim()})};
   const fingerprint=JSON.stringify({role:data.role,disabled:data.disabled,access,smmProject:data.smmProject,adminAccess:data.adminAccess});
   if(existing&&!reset&&(u.customAccess||access||u.smmProject||data.smmProject)&&reviewed!==fingerprint){const r=await api({action:'staff_access_preview',...data});if(state.staffEditor!==job||state.token!==job.token||!form.isConnected||!dialog.open)return;const box=$('#access-preview');box.hidden=false;box.innerHTML='<p><b>После изменения доступа</b></p>'+types.map(t=>'<p>'+labels[t]+': видно '+r.counts[t].visibleBefore+' → '+r.counts[t].visibleAfter+'; можно менять '+r.counts[t].writableAfter+'; назначено действующих '+r.counts[t].assigned+'</p>').join('')+'<p class="hint">На момент проверки. Прежние сеансы завершатся. Назначенные карточки автоматически не переназначаются.</p>';reviewed=fingerprint;btn.textContent='Применить доступ';return;}
   const result=await mutate(reset?'staff_reset':existing?'staff_update':'staff_create_invite',data);if(state.staffEditor!==job||state.token!==job.token||!form.isConnected||!dialog.open)return;dialog.close();if(u.id===state.user.id&&!reset){clearSession();gate();notice('Доступ обновлён. Войдите снова.');return;}await team();notice(existing?'Доступ обновлён. Сотруднику потребуется войти снова.':deliveryText(result.delivery),result.delivery&&result.delivery.state!=='accepted');
  }catch(err){if(form.isConnected)form.querySelector('.form-error').textContent=err.message;}finally{btn.disabled=false;}};
 }
 function taskActions(x){if(!canWrite('tasks',x)||x.archivedAt)return '';const actions=x.status==='open'?[['in_progress','Взять в работу'],['done','Выполнить'],['cancelled','Отменить']]:x.status==='in_progress'?[['done','Выполнить'],['open','Вернуть в открытые'],['cancelled','Отменить']]:[['open','Вернуть в работу']];return '<div class="actions task-actions">'+actions.map(([k,l])=>'<button data-task-status="'+k+'">'+l+'</button>').join('')+'</div>';}
 function taskStatusForm(status){const x=state.entity;if(state.type!=='tasks'||!x||!canWrite('tasks',x))return;const names={in_progress:'Взять задачу в работу',done:'Завершить задачу',open:'Вернуть задачу в открытые',cancelled:'Отменить задачу'},job={token:state.token,id:x.id};openDialog(names[status]||'Изменить задачу','<form id="task-status-form"><p>'+esc(x.title)+'</p>'+input('note',status==='cancelled'?'Причина отмены':'Результат или комментарий', '', 'textarea',true,status==='cancelled')+'<p class="form-error" role="alert"></p><button class="primary">'+esc(names[status])+'</button></form>');const f=$('#task-status-form');let request=rid();f.oninput=()=>{request=rid();};f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{await api({action:'task_transition',id:x.id,base_revision:x.revision,status,note:f.note.value,request_id:request});if(state.token!==job.token||!f.isConnected||!dialog.open||state.entity?.id!==job.id)return;dialog.close();await detail('tasks',x.id);notice('Статус задачи обновлён');}catch(err){if(f.isConnected)f.querySelector('.form-error').textContent=err.message;}finally{b.disabled=false;}};}
 async function mergeForm(){const keep=state.entity;openDialog('Объединить контакты','<p>Основная карточка: <b>'+esc(keep.name)+'</b>. Её имя, город, описание и ответственный сохраняются. Контакты, метки и связи объединятся; вторая карточка останется в архиве с описанием и историей. Если публичные карточки различаются, сначала уточните связь; единственная публичная связь сохранится у основной карточки.</p><form id="merge-form">'+select('otherId','Вторая карточка','<option value="">Выберите контакт</option>'+state.lookups.contacts.filter(x=>x.id!==keep.id&&!x.archived).map(x=>'<option value="'+x.id+'">'+esc(x.label)+'</option>').join(''))+'<label class="row" style="margin:18px 0"><input type="checkbox" required> Подтверждаю объединение</label><p class="form-error" role="alert"></p><button class="primary">Объединить</button></form>');$('#merge-form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget;f.querySelector('button').disabled=true;try{const other=(await api({action:'get',type:'contacts',id:f.otherId.value})).entity;await mutate('merge_contacts',{keepId:keep.id,otherId:other.id,keep_revision:keep.revision,other_revision:other.revision});dialog.close();state.lookups=await api({action:'lookups'});await detail('contacts',keep.id);notice('Контакты объединены');}catch(err){f.querySelector('.form-error').textContent=err.message;f.querySelector('button').disabled=false;}};}
 function importForm(){state.importItems=[];state.importCursor=null;openDialog('Связать существующие данные','<p class="hint">Переносятся имя, email и телефон. У найденного контакта заполняется только пустой телефон; свой номер сохраняется. Источник и согласия не меняются.</p><form id="import-form"><div class="row">'+select('source','Источник',options({leads:'Заявки сайта',subscribers:'Подписчики',accounts:'Личные кабинеты',invitations:'Пригласительные'}))+'<button type="button" data-import-preview>Показать записи</button></div><div id="import-rows"></div><p class="form-error" role="alert"></p><div class="actions"><button class="primary" disabled>Перенести выбранные</button><button type="button" id="import-next" hidden>Следующие записи</button></div></form>');$('#import-form').source.onchange=()=>{state.importCursor=null;state.importItems=[];$('#import-rows').innerHTML='';$('#import-form button.primary').disabled=true;$('#import-next').hidden=true;};$('#import-form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,btn=f.querySelector('button.primary');const selected=Array.from(f.querySelectorAll('[name=selection]:checked')).map(x=>state.importItems[Number(x.value)]);if(!selected.length)return;btn.disabled=true;try{const r=await mutate('source_import',{source:f.source.value,items:selected.map(x=>({key:x.key,digest:x.digest}))});dialog.close();state.lookups=await api({action:'lookups'});state.tab='contacts';state.offset=0;await list();notice('Создано: '+r.created.length+'; связано: '+r.linked.length+'; пропущено: '+r.skipped.length+'; телефонов заполнено: '+(r.phoneFilled||[]).length+(r.skipped.some(x=>['phone_conflict','ambiguous'].includes(x.reason))?'. Есть конфликт контактов — проверьте пропущенные записи вручную.':''));}catch(err){f.querySelector('.form-error').textContent=err.message;btn.disabled=false;}};$('#import-next').onclick=()=>guarded(()=>importPreview(state.importCursor));}
 async function importPreview(cursor=null){const f=$('#import-form');const r=await api({action:'source_preview',source:f.source.value,cursor:cursor||''});state.importItems=r.items;state.importCursor=r.next;$('#import-rows').innerHTML='<p class="hint">Записей на странице: '+r.items.length+' · всего: '+r.total+'</p><div class="import-list">'+r.items.map((x,i)=>'<label class="import-row"><input name="selection" type="checkbox" value="'+i+'" '+(!x.eligible?'disabled':'')+'><div><b>'+esc(x.name||x.emails[0]||x.phones[0]||'Нет контактных данных')+'</b><div>'+esc([...x.emails,...x.phones].join(' · '))+'</div><div class="hint">'+esc(x.sourceLabel)+(!x.eligible?' · нет подходящего email или телефона':'')+'</div></div></label>').join('')+'</div>';f.querySelector('button.primary').disabled=!r.items.some(x=>x.eligible);$('#import-next').hidden=!r.next;}
 function followupSummary(s){
  return '<section class="panel followup-panel"><h2>Следующие действия по сделкам</h2><p class="hint">Только открытые сделки и их незавершённые задачи. Всего открытых сделок: '+s.open+'.</p><div class="actions task-shortcuts">'+[['attention','Требуют внимания',s.attention],['no_task','Нет задачи',s.no_task],['overdue','Есть просрочка',s.overdue],['no_deadline','Нет срока',s.no_deadline]].map(([kind,label,n])=>'<button data-followup-kind="'+kind+'">'+label+' · '+n+'</button>').join('')+'</div></section>';
 }
 async function followupList(offset=0){
  const f=state.followup||{kind:'attention',ownerId:''},job={token:state.token};state.followupJob=job;
  const r=await api({action:'deal_followups',...f,offset});
  if(state.followupJob!==job||state.token!==job.token||state.tab!=='deals')return;
  const reasons={no_task:'Нет следующей задачи',overdue:'Есть просроченная задача',no_deadline:'У задач не указан срок'};
  $('#view').innerHTML='<div class="row between"><h1>Следующие действия</h1><button data-tab="deals">Все сделки</button></div><p class="hint">Данные на '+esc(date(r.checkedAt))+' · МСК. Закрытые и архивные сделки, выполненные и отменённые задачи исключены.</p><form id="followup-filters" class="toolbar"><label>Показать<select name="kind">'+options({attention:'Нужно действие',all:'Все открытые',no_task:'Нет задачи',overdue:'Просрочка',no_deadline:'Без срока'},f.kind)+'</select></label><label>Ответственный за сделку<select name="ownerId">'+filterStaff(f.ownerId)+'</select></label><button>Показать</button></form><p class="hint">Открытых: '+r.summary.open+' · требуют внимания: '+r.summary.attention+'</p>'+(r.items.length?'<div class="list">'+r.items.map(x=>'<article class="record followup-record"><h3><button data-open="'+x.id+'" data-type="deals">'+esc(x.title)+'</button></h3><p class="meta">'+esc(stages[x.stage])+' · '+esc(x.ownerName)+'</p><p class="'+(x.reasons.length?'bad':'muted')+'">'+esc(x.reasons.map(k=>reasons[k]).join(' · ')||'Следующее действие запланировано')+'</p>'+(x.nextTask?'<p><button class="name-link" data-open="'+x.nextTask.id+'" data-type="tasks">'+esc(x.nextTask.title)+'</button></p><p>'+esc(date(x.nextTask.dueAt))+' · МСК</p><p class="meta">Исполнитель: '+esc(x.nextTask.ownerName)+' · открытых задач: '+x.openTasks+'</p>':'')+(canWrite('tasks')?'<div class="actions"><button data-followup-task="'+x.id+'">Добавить задачу</button></div>':'')+'</article>').join('')+'</div>':'<p class="empty">По выбранным условиям сделок нет.</p>')+'<div class="pages"><span class="hint">Показано '+r.items.length+' из '+r.total+(offset?' · с '+(offset+1):'')+'</span>'+(offset?'<button data-followup-page="'+Math.max(0,offset-50)+'">Назад</button>':'')+(r.next!==null?'<button data-followup-page="'+r.next+'">Дальше</button>':'')+'<button data-followup-page="'+offset+'">Обновить</button></div>';
  $('#followup-filters').onsubmit=e=>{e.preventDefault();state.followup=Object.fromEntries(new FormData(e.currentTarget));guarded(()=>followupList());};
 }
 function csvImportForm(){
  state.csvImport=null;
  openDialog('Импорт контактов из CSV','<p class="hint">UTF-8, до 64 КиБ и 200 записей. Сначала проверьте столбцы и результат. Переносятся только выбранные новые контакты; существующие карточки не перезаписываются. Подписка на новости не оформляется.</p><form id="csv-form"><div class="form-grid"><label class="field full"><span>CSV-файл</span><input type="file" name="csvFile" accept=".csv,.tsv,text/csv,text/tab-separated-values"></label>'+select('csvDelimiter','Разделитель',options({auto:'Определить автоматически',';':'Точка с запятой',',':'Запятая','\t':'Табуляция'},'auto'))+'<div class="field actions"><button type="button" data-csv-read>Прочитать файл</button><button type="button" data-csv-template>Пример CSV</button></div></div><div id="csv-columns"></div><div id="csv-preview"></div><p class="form-error" role="alert"></p><div class="actions"><button type="button" data-csv-preview disabled>Проверить перед импортом</button><button type="button" class="primary" data-csv-commit hidden>Импортировать выбранные</button><button type="button" data-dialog-close>Закрыть</button></div></form>');
  const form=$('#csv-form');
  form.onsubmit=e=>e.preventDefault();
  form.onchange=e=>{
   if(e.target.name==='csvFile'||e.target.name==='csvDelimiter'){state.csvImport=null;$('#csv-columns').innerHTML='';$('#csv-preview').innerHTML='';form.querySelector('[data-csv-preview]').disabled=true;form.querySelector('[data-csv-commit]').hidden=true;return;}
   const view=state.csvImport;if(!view)return;
   if(e.target.name==='csvRow'){view.commitRequestId=rid();csvSelection(form,view);}
   else if(e.target.closest('#csv-mapping'))csvInvalidate(form,view);
  };
  form.onclick=e=>{
   const button=e.target.closest('button');if(!button)return;
   if(button.hasAttribute('data-csv-template')){
    const csv='\ufeffИмя;Email;Телефоны;Город;Метки;Описание\r\nПример контакта;contact@example.invalid;;Калуга;партнёр;Замените эту строку своими данными\r\n';
    deliverFile(new Blob([csv],{type:'text/csv;charset=utf-8'}),'aelita-crm-contacts-template.csv',form);return;
   }
   if(button.hasAttribute('data-csv-read'))return csvRead(form);
   if(button.hasAttribute('data-csv-preview'))return csvPreview(form);
   if(button.hasAttribute('data-csv-commit'))return csvCommit(form);
   if(button.hasAttribute('data-csv-all')){for(const box of form.querySelectorAll('[name=csvRow]:not(:disabled)'))box.checked=button.dataset.csvAll==='1';if(state.csvImport){state.csvImport.commitRequestId=rid();csvSelection(form,state.csvImport);}}
  };
 }
 function csvInvalidate(form,view){view.result=null;view.commitRequestId=null;view.generation=(view.generation||0)+1;$('#csv-preview').innerHTML='';form.querySelector('[data-csv-preview]').disabled=false;form.querySelector('[data-csv-commit]').hidden=true;form.querySelector('.form-error').textContent='';}
 function csvActive(form,view){return state.csvImport===view&&state.token===view.token&&dialog.open&&$('#csv-form')===form;}
 async function csvRead(form){
  const button=form.querySelector('[data-csv-read]'),file=form.csvFile.files[0];button.disabled=true;
  const view={token:state.token,generation:0,result:null};state.csvImport=view;
  $('#csv-columns').innerHTML='';$('#csv-preview').innerHTML='';form.querySelector('[data-csv-preview]').disabled=true;form.querySelector('[data-csv-commit]').hidden=true;form.querySelector('.form-error').textContent='';
  try{
   if(!file)throw Error('Выберите CSV-файл');if(file.size>64*1024)throw Error('Файл больше 64 КиБ. Разделите его на несколько файлов');
   try{view.csv=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}catch{throw Error('Сохраните CSV в кодировке UTF-8');}
   if(!csvActive(form,view))return;
   const r=await api({action:'csv_inspect',csv:view.csv,delimiter:form.csvDelimiter.value});if(!csvActive(form,view))return;view.delimiter=r.delimiter;
   const fieldLabels={name:'Имя *',emails:'Email',phones:'Телефоны с кодом страны',city:'Город',tags:'Метки',notes:'Описание'};
   $('#csv-columns').innerHTML='<p class="hint">'+esc(file.name)+' · записей: '+r.total+'. Не выбранные столбцы игнорируются.</p><details id="csv-mapping-panel" open><summary>Столбцы и параметры импорта</summary><div id="csv-mapping" class="form-grid">'+Object.entries(fieldLabels).map(([k,label])=>select('map_'+k,label,'<option value="">Не переносить</option>'+r.headers.map((h,i)=>'<option value="'+i+'" '+(r.suggestedMapping[k]===i?'selected':'')+'>'+esc((i+1)+'. '+(h||'Без названия'))+'</option>').join(''))).join('')+select('csvOwner','Ответственный',lookup('staff',state.user.id,'Выберите сотрудника'))+select('csvOrganization','Организация для всех записей','<option value="">Не связывать</option>'+state.lookups.organizations.filter(x=>!x.archived).map(x=>'<option value="'+x.id+'">'+esc(x.label)+'</option>').join(''))+select('csvRole','Тип контакта для всех записей','<option value="">Не задавать</option>'+options(contactRoles))+'</div><p class="hint">У каждой записи нужен email или телефон. По совпадению с активной, архивной или объединённой карточкой запись будет пропущена. Для разных людей с общим контактом используйте обычное добавление карточки.</p></details>';
   form.querySelector('[data-csv-preview]').disabled=false;
  }catch(err){if(csvActive(form,view))form.querySelector('.form-error').textContent=err.message;}
  finally{if($('#csv-form')===form)button.disabled=false;}
 }
 function csvInput(form,view){const mapping={};for(const k of ['name','emails','phones','city','tags','notes']){const v=form.elements['map_'+k].value;mapping[k]=v===''?null:Number(v);}return {csv:view.csv,delimiter:view.delimiter,mapping,options:{ownerId:form.csvOwner.value,organizationId:form.csvOrganization.value||null,role:form.csvRole.value}};}
 async function csvPreview(form){
  const view=state.csvImport;if(!view)return;csvInvalidate(form,view);const generation=view.generation,button=form.querySelector('[data-csv-preview]');button.disabled=true;
  try{
   const input=csvInput(form,view),r=await api({action:'csv_preview',...input});if(!csvActive(form,view)||view.generation!==generation)return;
   view.input=input;view.result=r;view.commitRequestId=rid();
   const status={ready:'Можно импортировать',duplicate:'Уже есть в CRM',in_file_duplicate:'Повтор в этом файле',error:'Нужно исправить'};
   $('#csv-preview').innerHTML='<h3 id="csv-preview-title" tabindex="-1">Результат проверки</h3><p class="hint">Готово: '+r.counts.ready+' · совпадений в CRM: '+r.counts.duplicate+' · повторов в файле: '+r.counts.in_file_duplicate+' · ошибок: '+r.counts.error+'.</p><div class="actions"><button type="button" data-csv-all="1">Выбрать готовые</button><button type="button" data-csv-all="0">Снять выбор</button></div><div class="csv-preview-list">'+r.rows.map(x=>'<label class="import-row csv-preview-row"><input name="csvRow" type="checkbox" value="'+x.number+'" '+(x.status==='ready'?'checked':'disabled')+'><div><b>Запись '+x.number+(x.data?' · '+esc(x.data.name):'')+'</b><div class="'+(x.status==='ready'?'hint':'bad')+'">'+esc(status[x.status])+'</div>'+(x.data?'<div>'+esc([...x.data.emails,...x.data.phones].join(' · '))+'</div>':'')+(x.errors.length?'<p>'+x.errors.map(esc).join(' · ')+'</p>':'')+(x.duplicates.length?'<p class="hint">'+x.duplicates.map(c=>esc(c.name)+(c.archived?' · архив':'')).join('; ')+'</p>':'')+'</div></label>').join('')+'</div><p class="hint">Файл и параметры проверены. Если CRM изменится до импорта, потребуется повторная проверка.</p>';
   csvSelection(form,view);$('#csv-mapping-panel').open=false;$('#csv-preview-title').focus({preventScroll:true});$('#csv-preview').scrollIntoView({block:'start'});
  }catch(err){if(csvActive(form,view)&&view.generation===generation)form.querySelector('.form-error').textContent=err.message;}
  finally{if(csvActive(form,view)&&view.generation===generation)button.disabled=false;}
 }
 function csvSelection(form,view){const button=form.querySelector('[data-csv-commit]'),n=form.querySelectorAll('[name=csvRow]:checked:not(:disabled)').length;button.hidden=!view.result;button.disabled=!n;button.textContent='Импортировать выбранные · '+n;}
 async function csvCommit(form){
  const view=state.csvImport;if(!view?.result)return;const selectedRows=Array.from(form.querySelectorAll('[name=csvRow]:checked:not(:disabled)'),x=>Number(x.value));if(!selectedRows.length)return;
  const button=form.querySelector('[data-csv-commit]'),generation=view.generation;button.disabled=true;form.querySelector('.form-error').textContent='';
  const controls=Array.from(form.querySelectorAll('input,select,button')).map(el=>({el,disabled:el.disabled}));for(const {el} of controls)el.disabled=true;
  try{
   const r=await api({action:'csv_commit',...view.input,selectedRows,previewToken:view.result.previewToken,request_id:view.commitRequestId});if(!csvActive(form,view)||view.generation!==generation)return;
   dialog.close();state.csvImport=null;state.lookups=await api({action:'lookups'});state.tab='contacts';state.filters={source:'csv'};state.offset=0;state.entity=null;shell();await list();notice('Импортировано контактов: '+r.count+'. Существующие карточки и подписки не изменены.');
  }catch(err){if(csvActive(form,view)&&view.generation===generation){form.querySelector('.form-error').textContent=err.message;if(['csv_preview_changed','csv_preview_expired'].includes(err.code)){view.result=null;button.hidden=true;}else form.querySelector('.form-error').textContent+=' При сбое связи повторите эту же кнопку: повтор не создаст вторые карточки.';}}
  finally{if(csvActive(form,view)){for(const {el,disabled} of controls)el.disabled=disabled;csvSelection(form,view);}}
 }
 function operationActive(job,tab){return state.opsJob===job&&state.token===job.token&&state.tab===tab;}
 const backupCounts=c=>['contacts','organizations','tasks','deals'].map(k=>labels[k]+': '+c[k]).join(' · ')+' · История: '+(c.events+c.maintenanceEvents);
 async function management(){
  if(!isOwner())return;const view=state.backupView||(state.backupView={cursors:[''],page:0}),job={token:state.token};state.opsJob=job;
  const r=await api({action:'backup_list',cursor:view.cursors[view.page]});if(!operationActive(job,'management'))return;view.next=r.next;
  const last=state.lastOperation, existingCms=$('#christmas-cms-panel');
  $('#view').innerHTML='<h1>Управление CRM</h1><section class="panel"><div class="row between"><h2>Резервные копии</h2><button class="primary" data-backup-create '+(state.backupCreateJob?'disabled':'')+'>Создать копию</button></div><p class="hint">Карточки, связи, заметки и история. Сотрудники сохраняются как имена и роли, без паролей. Пробное восстановление проверяет отдельную копию данных. Копии в облаке хранятся 30 дней и удаляются сами; скачанный файл держите на компьютере в России и удалите через 30 дней.</p><p id="backup-progress" role="status"></p>'+(r.items.length?'<div class="backup-list">'+r.items.map(x=>'<article class="backup-card"><h3>Копия от '+esc(date(x.createdAt))+'</h3><p class="meta">'+esc(x.createdBy.name)+' · '+(x.reason==='manual'?'По кнопке владельца':'Перед попыткой переназначения')+'</p><p class="hint">'+esc(backupCounts(x.counts))+'</p><p class="hint">'+(x.bytes/1024).toLocaleString('ru-RU',{maximumFractionDigits:1})+' КиБ</p><p class="'+(x.lastCheck?.verified?'verified':'hint')+'">'+(x.lastCheck?.verified?'Пробное восстановление проверено: '+esc(date(x.lastCheck.checkedAt)):'Пробное восстановление ещё не запускалось')+'</p><div class="actions"><button data-backup-download="'+x.id+'" '+(state.backupDownload?'disabled':'')+'>Скачать JSON</button><button data-backup-check="'+x.id+'" '+(state.backupCheckJob?'disabled':'')+'>Проверить восстановление</button></div></article>').join('')+'</div>':'<p class="empty">Копий пока нет. Создайте первую перед изменением базы.</p>')+'<div class="pages"><span class="hint">Показано '+r.items.length+' из '+r.total+'</span>'+(view.page?'<button data-backup-page="prev">Назад</button>':'')+(r.next?'<button data-backup-page="next">Дальше</button>':'')+'<button data-backup-refresh>Обновить</button></div></section><section class="panel management-section"><h2>Передача ответственности</h2><p class="hint">Выберите прежнего и нового ответственного, проверьте список и передайте выбранные либо все найденные карточки. Перед записью автоматически сохраняется резервная копия.</p><button data-assignment-open>Переназначить карточки</button></section>'+(last?'<section class="panel management-section"><h2>Последний перенос</h2><p>Передано карточек: '+last.changed+'</p><p class="hint">'+Object.entries(last.counts).map(([k,n])=>esc(labels[k])+': '+n).join(' · ')+'</p><div class="actions"><button data-journal-operation="'+last.operationId+'">Показать в журнале</button><button data-backup-download="'+last.backupId+'">Скачать копию до переноса</button></div></section>':'')+'<section class="panel management-section index-panel" id="source-index-panel"></section>';
  if (state.christmasCmsReady && state.user.emailVerified && state.user.adminAccess) {
    const panel = existingCms || document.createElement('section');
    panel.className = 'panel management-section';
    panel.id = 'christmas-cms-panel';
    $('#view').prepend(panel);
    if (!existingCms) window.AelitaChristmasCms.mount(panel, { api, mutate, requestId: rid, editorial: state.christmasEditorialReady,
      active: () => state.tab === 'management' && state.token === job.token && isOwner() && $('#christmas-cms-panel') === panel });
  }
  await indexOpen();
 }
 async function createBackup(){
  if(!isOwner()||state.backupCreateJob)return;const job={token:state.token,request:state.backupCreateRequestId||(state.backupCreateRequestId=rid())};state.backupCreateJob=job;const button=root.querySelector('[data-backup-create]');if(button){button.disabled=true;button.textContent='Сохраняем копию…';}
  try{const r=await api({action:'backup_create',request_id:job.request});if(state.token!==job.token)return;state.backupCreateRequestId=null;notice('Резервная копия сохранена.');if(state.tab==='management'){state.backupView={cursors:[''],page:0};await management();}}
  catch(err){if(state.token===job.token)notice('Копия не подтверждена. '+err.message+' При сбое связи повторите ту же кнопку.',true);}
  finally{if(state.backupCreateJob===job){state.backupCreateJob=null;const b=root.querySelector('[data-backup-create]');if(b){b.disabled=false;b.textContent='Создать копию';}}}
 }
 async function checkBackup(id){
  if(!isOwner()||state.backupCheckJob)return;const requests=state.backupCheckRequests||(state.backupCheckRequests={}),job={token:state.token,id,request:requests[id]||(requests[id]=rid())};state.backupCheckJob=job;root.querySelectorAll('[data-backup-check]').forEach(b=>b.disabled=true);notice('Создаём отдельную копию и проверяем восстановление…');
  try{const r=await api({action:'backup_check',backupId:id,request_id:job.request});if(state.token!==job.token)return;delete requests[id];notice('Восстановление проверено. Карточки, связи и история совпали.');if(state.tab==='management'){state.backupView={cursors:[''],page:0};await management();}}
  catch(err){if(state.token===job.token)notice('Проверка восстановления не завершена. '+err.message,true);}
  finally{if(state.backupCheckJob===job){state.backupCheckJob=null;root.querySelectorAll('[data-backup-check]').forEach(b=>b.disabled=false);}}
 }
 async function downloadBackup(id){
  if(!isOwner()||state.backupDownload)return;const job={token:state.token,parts:[]};state.backupDownload=job;const active=()=>state.backupDownload===job&&state.token===job.token&&isOwner();root.querySelectorAll('[data-backup-download]').forEach(b=>b.disabled=true);
  try{let offset=0,downloadToken,received=0,total,sha,filename;
   do{const r=await api({action:'backup_download',backupId:id,offset,...(downloadToken?{downloadToken}:{})});if(!active())return;if(r.offset!==offset||!Number.isSafeInteger(r.totalBytes)||r.totalBytes<1||r.totalBytes>12*1024*1024||!/^[a-f0-9]{64}$/.test(r.sha256)||total!==undefined&&(total!==r.totalBytes||sha!==r.sha256))throw Error('Части файла не совпадают');
    const bytes=Uint8Array.from(atob(r.chunkBase64),c=>c.charCodeAt(0));job.parts.push(bytes);received+=bytes.length;total=r.totalBytes;sha=r.sha256;filename=r.filename;downloadToken=r.downloadToken;offset=r.next;if(offset!==null&&(!Number.isSafeInteger(offset)||offset!==received||offset>=total))throw Error('Неверная последовательность частей');notice('Скачивание копии: '+Math.round(received/total*100)+'%');
   }while(offset!==null);
   if(received!==total||!crypto.subtle)throw Error('Не удалось проверить полный файл');const bytes=new Uint8Array(total);let n=0;for(const part of job.parts){bytes.set(part,n);n+=part.length;}const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(!active())return;if(sum!==sha)throw Error('Контрольная сумма скачанного файла не совпала');
   deliverFile(new Blob([bytes],{type:'application/json;charset=utf-8'}),filename,$('#backup-progress'));notice('Копия скачана, контрольная сумма проверена.');
  }catch(err){if(active())notice('Скачивание не завершено. '+err.message,true);}
  finally{job.parts.length=0;if(state.backupDownload===job){state.backupDownload=null;root.querySelectorAll('[data-backup-download]').forEach(b=>b.disabled=false);}}
 }
 async function renderJournal(){
  const view=state.journalView||(state.journalView={filters:{},cursors:[''],page:0}),job={token:state.token};state.opsJob=job;
  const r=await api({action:'journal',...view.filters,cursor:view.cursors[view.page]});if(!operationActive(job,'journal'))return;view.next=r.next;const f=view.filters;
  const types={projects:'Проекты и события',contacts:'Контакты',organizations:'Организации',tasks:'Задачи',deals:'Сделки',...(isOwner()?{staff:'Сотрудники',system:'Служебные действия'}:{})};
  const activeExtra=!!(f.kind||f.fromDate||f.toDate||f.operationId);
  $('#view').innerHTML='<h1>Журнал действий</h1><p class="hint">Кто и когда менял CRM. Время — по Москве.'+(isOwner()?' Включены сотрудники, копии и массовые операции.':' Здесь только события рабочих карточек.')+'</p><form id="journal-filters" class="toolbar"><label class="search">Поиск<input class="ym-disable-keys" name="search" maxlength="160" value="'+esc(f.search)+'" placeholder="Карточка, заметка или автор"></label><label>Раздел<select name="entityType"><option value="">Все доступные</option>'+options(types,f.entityType)+'</select></label><label>Автор<select name="actorId">'+filterStaff(f.actorId)+'</select></label><button>Найти</button><button type="button" data-journal-reset>Сбросить</button><details class="extra-filters" '+(activeExtra?'open':'')+'><summary>Период и действие</summary><div class="filter-fields"><label>С даты<input class="ym-disable-keys" type="date" name="fromDate" value="'+esc(f.fromDate)+'"></label><label>По дату включительно<input class="ym-disable-keys" type="date" name="toDate" value="'+esc(f.toDate)+'"></label><label>Действие<select name="kind"><option value="">Все</option>'+options(Object.fromEntries(r.kinds.map(k=>[k,eventKinds[k]||k])),f.kind)+'</select></label>'+input('operationId','Номер массовой операции',f.operationId)+'</div></details></form><p class="hint">Найдено событий: '+r.total+'</p><div class="journal-list">'+r.items.map(e=>'<article class="journal-entry" data-event-id="'+esc(e.id)+'"><p class="meta">'+esc(date(e.at))+' · МСК · '+esc(e.actorName)+'</p><h3>'+esc(eventKinds[e.kind]||e.kind)+'</h3><p>'+(e.canOpen?'<button class="name-link" data-open="'+esc(e.entityId)+'" data-type="'+e.entityType+'">'+esc(e.entityLabel)+'</button>':'<span class="hint">'+esc(types[e.entityType]||e.entityType)+'</span>')+'</p>'+(e.fields.length?'<p class="hint">'+e.fields.map(k=>esc(fieldNames[k]||({passwordHash:'пароль',role:'роль',disabled:'доступ'}[k])||k)).join(', ')+'</p>':'')+(e.note?(e.note.length>180?'<details class="journal-note"><summary>'+esc(e.note.slice(0,140))+'…</summary><p>'+esc(e.note)+'</p></details>':'<p class="journal-note-text">'+esc(e.note)+'</p>'):'')+(e.summary?'<p class="hint">'+Object.entries(e.summary).map(([k,n])=>esc(labels[k])+': '+n).join(' · ')+'</p>':'')+'<div class="actions">'+(e.operationId?'<button data-journal-operation="'+esc(e.operationId)+'">Все события операции</button>':'')+(e.backupId&&isOwner()?'<button data-backup-download="'+esc(e.backupId)+'">Скачать копию</button>':'')+'</div></article>').join('')+'</div>'+(!r.items.length?'<p class="empty">По выбранным условиям событий нет.</p>':'')+'<div class="pages"><span class="hint">Показано '+r.items.length+' из '+r.total+'</span>'+(view.page?'<button data-journal-page="prev">Назад</button>':'')+(r.next?'<button data-journal-page="next">Дальше</button>':'')+'<button data-journal-refresh>Обновить</button></div>';
  $('#journal-filters').onsubmit=e=>{e.preventDefault();state.journalView={filters:Object.fromEntries(new FormData(e.currentTarget)),cursors:[''],page:0};guarded(renderJournal);};
 }
 function assignmentForm(){
  const view={token:state.token,generation:0,pageRequest:0,selected:new Set(),result:null,commitRequest:null};state.assignment=view;
  openDialog('Передача ответственности','<p class="hint">Передаются действующие карточки: архив, объединённые контакты, завершённые задачи и закрытые сделки исключены. Связанные карточки передаются только при выборе их разделов.</p><form id="assignment-form"><details id="assignment-settings" open><summary>Условия переноса</summary><div class="form-grid">'+select('fromOwnerId','Прежний ответственный',filterStaff(''))+select('toOwnerId','Новый ответственный',lookup('staff',state.user.id,'Выберите сотрудника'))+input('query','Имя, название, почта или метка','','text',true)+'<div class="field full"><span>Разделы</span><div class="checkset">'+['contacts','organizations','tasks','deals',...(state.lookups.schemaVersion===2?['projects']:[])].map(t=>'<label><input type="checkbox" name="kinds" value="'+t+'" checked>'+labels[t]+'</label>').join('')+'</div></div></div></details><p class="form-error" role="alert"></p><div id="assignment-preview"></div><div class="actions"><button type="button" data-assignment-preview>Показать карточки</button><button type="button" class="primary" data-assignment-commit hidden>Передать выбранные</button><button type="button" data-dialog-close>Закрыть</button></div></form>');
  const form=$('#assignment-form');form.onsubmit=e=>e.preventDefault();form.oninput=e=>{if(e.target.name==='query')invalidateAssignment(form,view);};
  form.onchange=e=>{if(e.target.name==='selectedId'){if(e.target.checked&&view.selected.size>=200){e.target.checked=false;form.querySelector('.form-error').textContent='Выберите до 200 отдельных карточек или режим всех найденных';return;}if(e.target.checked)view.selected.add(e.target.value);else view.selected.delete(e.target.value);view.commitRequest=rid();assignmentSelection(form,view);}else if(e.target.name==='allMatching'){view.commitRequest=rid();assignmentSelection(form,view);}else invalidateAssignment(form,view);};
  form.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-assignment-preview'))return previewAssignment(form,view);if(b.hasAttribute('data-assignment-offset'))return previewAssignment(form,view,Number(b.dataset.assignmentOffset));if(b.hasAttribute('data-assignment-commit'))return commitAssignment(form,view);};
 }
 const assignmentActive=(f,v)=>state.assignment===v&&state.token===v.token&&dialog.open&&$('#assignment-form')===f;
 function invalidateAssignment(f,v){v.generation++;v.result=null;v.selected.clear();v.commitRequest=null;$('#assignment-preview').innerHTML='';f.querySelector('[data-assignment-commit]').hidden=true;f.querySelector('[data-assignment-preview]').disabled=false;f.querySelector('.form-error').textContent='';}
 function assignmentSelection(f,v){const all=!!f.querySelector('[name=allMatching]:checked'),n=all?v.result?.total||0:v.selected.size;for(const box of f.querySelectorAll('[name=selectedId]')){box.disabled=all;box.checked=all||v.selected.has(box.value);}const b=f.querySelector('[data-assignment-commit]');b.hidden=!v.result;b.disabled=!n;b.textContent=(all?'Передать все найденные':'Передать выбранные')+' · '+n;$('#assignment-selected')&&($('#assignment-selected').textContent='Выбрано: '+n+' · найдено: '+(v.result?.total||0));}
 async function previewAssignment(form,view,offset=0){
  if(!assignmentActive(form,view))return;const more=offset>0||view.result&&offset===-1;let input;
  if(!more&&offset===0){invalidateAssignment(form,view);const d=new FormData(form);input={fromOwnerId:d.get('fromOwnerId'),toOwnerId:d.get('toOwnerId'),types:d.getAll('kinds'),search:String(d.get('query')||'')};view.input=input;view.offset=0;}else input=view.input;
  if(offset===-1)offset=Math.max(0,(view.offset||0)-50);const generation=view.generation,page=++view.pageRequest,button=form.querySelector('[data-assignment-preview]');button.disabled=true;form.querySelector('.form-error').textContent='';
  try{const r=await api({action:'assignment_preview',...input,offset,...(view.result?{previewToken:view.result.previewToken}:{})});if(!assignmentActive(form,view)||generation!==view.generation||page!==view.pageRequest)return;const all=!!form.querySelector('[name=allMatching]:checked');view.result=r;view.offset=offset;view.commitRequest=view.commitRequest||rid();
   $('#assignment-preview').innerHTML='<h3 id="assignment-title" tabindex="-1">'+esc(r.fromName)+' → '+esc(r.toName)+'</h3><p class="hint">'+Object.entries(r.counts).map(([k,n])=>esc(labels[k])+': '+n).join(' · ')+'</p><label class="row assignment-all"><input type="checkbox" name="allMatching" '+(all?'checked':'')+' '+(!r.total?'disabled':'')+'><span>Перенести все найденные карточки · '+r.total+'</span></label><p id="assignment-selected" class="hint"></p><div class="assignment-list">'+r.items.map(x=>'<label class="import-row"><input type="checkbox" name="selectedId" value="'+x.id+'" '+(view.selected.has(x.id)?'checked':'')+'><div><b>'+esc(x.label)+'</b><p class="hint">'+esc(labels[x.type])+' · '+esc(x.ownerName)+'</p>'+(x.context?'<p class="hint">'+esc(x.context)+'</p>':'')+'</div></label>').join('')+'</div><div class="pages">'+(offset?'<button type="button" data-assignment-offset="-1">Назад</button>':'')+(r.next!==null?'<button type="button" data-assignment-offset="'+r.next+'">Дальше</button>':'')+'</div><p class="hint">Перед записью сохранится копия. Если CRM изменилась, потребуется повторная проверка.</p>';assignmentSelection(form,view);$('#assignment-settings').open=false;$('#assignment-title').focus({preventScroll:true});$('#assignment-preview').scrollIntoView({block:'start'});
  }catch(err){if(assignmentActive(form,view)&&generation===view.generation){if(['bulk_preview_changed','bulk_preview_expired'].includes(err.code))invalidateAssignment(form,view);form.querySelector('.form-error').textContent=err.message;}}
  finally{if(assignmentActive(form,view)&&generation===view.generation)button.disabled=false;}
 }
 async function commitAssignment(form,view){
  if(!assignmentActive(form,view)||!view.result)return;const selection=form.querySelector('[name=allMatching]:checked')?{mode:'all'}:{mode:'selected',ids:[...view.selected]};if(selection.mode==='selected'&&!selection.ids.length)return;const controls=Array.from(form.querySelectorAll('input,select,button')).map(el=>({el,disabled:el.disabled}));controls.forEach(({el})=>el.disabled=true);form.querySelector('.form-error').textContent='';form.querySelector('[data-assignment-commit]').textContent='Сохраняем копию и передаём карточки…';
  try{const r=await api({action:'assignment_commit',...view.input,selection,previewToken:view.result.previewToken,request_id:view.commitRequest});if(state.token!==view.token)return;const visible=assignmentActive(form,view);if(visible)dialog.close();state.assignment=null;state.lastOperation=r;state.lookups=await api({action:'lookups'});notice('Ответственный изменён у '+r.changed+' карточек. Копия до переноса сохранена.');if(state.tab==='management'){state.backupView={cursors:[''],page:0};await management();}}
  catch(err){if(assignmentActive(form,view)){if(['bulk_preview_changed','bulk_preview_expired'].includes(err.code))invalidateAssignment(form,view);form.querySelector('.form-error').textContent=err.message+(['bulk_preview_changed','bulk_preview_expired'].includes(err.code)?'':' При сбое связи повторите ту же кнопку: повтор не передаст карточки второй раз.');}}
  finally{if(assignmentActive(form,view)){controls.forEach(({el,disabled})=>el.disabled=disabled);assignmentSelection(form,view);}}
 }
 const segmentKinds={all_subscribers:'Подтверждённые подписчики',event_buyers:'Покупатели события',repeat_buyers:'Повторные покупатели',no_purchases:'Без покупок в сохранённой истории',project_contacts:'Контакты проекта',event_registrants:'Зрители из регистраций'};
 const segmentReasons={eligible:'Включён',deleted:'Контакт подписчика удалён',unsubscribed:'Отписался',complained:'Жалоба',undeliverable:'Отказы доставки',unconfirmed:'Адрес не подтверждён',consent_missing:'Нет отдельной достоверной записи согласия',manual_exclusion:'Исключён вручную',filter_mismatch:'Не подходит фильтр профиля',ambiguous_contact:'Email у нескольких CRM-карточек',archived_contact:'CRM-контакт в архиве',out_of_segment:'Не подходит правило CRM',mode_unknown:'Формат участия не сохранён',invalid_subscriber:'Некорректная запись подписчика',crm_outside_segment:'Не входит в расчёт CRM'};
 const segmentActive=v=>v&&state.segmentView===v&&state.token===v.token&&state.tab==='segments'&&canSegments();
 async function segmentList(offset=0,archived=false){
  const v={token:state.token,offset,archived};state.segmentView=v;state.opsJob=null;state.followupJob=null;state.relationship=null;
  if(!state.segmentsEnabled){$('#view').innerHTML='<h1>Сегменты рассылки</h1><p class="empty">Подключение CRM-сегментов пока выключено. Порядок включения находится в инструкции обновления.</p>';return;}
  const r=await api({action:'segment_list',offset,archived});if(!segmentActive(v))return;
  $('#view').innerHTML='<div class="crm-list-heading"><h1>Сегменты рассылки</h1><div class="actions crm-list-actions"><button class="primary" data-segment-new>Добавить сегмент</button><button data-segment-definitions>Скачать правила JSON</button></div></div><p class="hint">Существующие сегменты рассылки с дополнительным отбором CRM. Правило не создаёт подписку. Аудитория рассчитывается перед новой рассылкой.</p><div class="actions"><button data-segment-list="0" data-archived="'+(!archived)+'">'+(archived?'Действующие сегменты':'Архив')+'</button><button data-segment-list="'+offset+'" data-archived="'+archived+'">Обновить</button></div><div class="list segment-list">'+r.items.map(x=>'<article class="record"><h3><button data-segment-open="'+esc(x.id)+'">'+esc(x.name)+'</button></h3><p>'+esc(segmentKinds[x.filter?.crm?.kind]||'Фильтры профиля подписчика')+'</p><p class="hint">Языки: '+esc((x.filter?.langs||[]).join(', ').toUpperCase())+(x.archivedAt?' · архив':'')+'</p></article>').join('')+'</div>'+(!r.items.length?'<p class="empty">Сегментов в этом списке нет.</p>':'')+'<div class="pages"><span class="hint">Показано '+r.items.length+' из '+r.total+'</span>'+(offset?'<button data-segment-list="'+Math.max(0,offset-50)+'" data-archived="'+archived+'">Назад</button>':'')+(r.next!==null?'<button data-segment-list="'+r.next+'" data-archived="'+archived+'">Дальше</button>':'')+'</div>';
 }
 async function segmentDetail(id){
  const v={token:state.token,id,busy:false,auto:false,run:null,view:'included',offset:0,error:'',request:null};state.segmentView=v;state.relationship=null;
  const [r,l,c,d]=await Promise.all([api({action:'segment_get',id}),api({action:'lookups'}),api({action:'event_catalog'}),api({action:'segment_drafts'})]);if(!segmentActive(v))return;v.segment=r.segment;v.catalog=c;v.drafts=d.items;state.lookups=l;
  const x=r.segment,rule=x.filter?.crm||{kind:'all_subscribers'};$('#view').innerHTML='<div class="actions"><button data-segment-list="0">← Сегменты</button><button data-segment-edit>Редактировать правило</button><button data-segment-archive>'+(x.archivedAt?'Восстановить':'В архив')+'</button></div><h1>'+esc(x.name)+'</h1><p class="eyebrow">'+esc(segmentKinds[rule.kind])+(x.archivedAt?' · архив':'')+'</p><section class="panel segment-rule"><p>'+esc(rule.kind==='event_buyers'?((c.items.find(e=>e.source==='tickets'&&e.id===rule.performanceId)?.title||rule.performanceId)+' · '+({any:'любой формат',online:'онлайн',offline:'офлайн'})[rule.attendanceMode]):rule.kind==='event_registrants'?'Событий: '+rule.eventIds.length+' · регистрации '+(rule.from||'с начала')+' — '+(rule.to||'по сегодня')+' · '+(rule.match==='all'?'все выбранные':'хотя бы одно'):rule.kind==='repeat_buyers'?'Не меньше '+rule.minOrders+' оплаченных заказов с действующими билетами':rule.kind==='project_contacts'?((l.projects||[]).find(p=>p.id===rule.projectId)?.label||'Проект не найден'):'Среди текущих подписчиков с подтверждённым адресом и записью согласия')+'</p><p class="hint">Языки: '+esc((x.filter.langs||[]).join(', ').toUpperCase())+'. Другие сохранённые фильтры профиля также применяются.</p><p class="hint">Отписки, жалобы, ошибки доставки и общие email исключаются. «Без покупок» означает отсутствие оплаченных заказов в доступной сохранённой истории.</p></section><section class="panel segment-calculate"><h2>Рассчитать аудиторию</h2><label>Черновик для передачи<select id="segment-target-draft"><option value="">Создать новый email-черновик</option>'+d.items.map(z=>'<option value="'+esc(z.id)+'">Обновить аудиторию: '+esc(z.title||'Без названия')+'</option>').join('')+'</select></label><p class="hint">У существующего черновика заменится аудитория, текст сохранится. Если черновик изменится во время расчёта, передача остановится.</p><div class="actions"><button class="primary" data-segment-start '+(x.archivedAt?'disabled':'')+'>Рассчитать заново</button><button data-segment-continue hidden>Продолжить расчёт</button><button data-segment-stop hidden>Остановить после текущего шага</button></div><p id="segment-progress" role="status" aria-live="polite"></p><div id="segment-results"></div><div id="segment-handoff"></div></section>';
 }
 async function segmentEditor(row=null){
  const job={token:state.token};state.segmentEditor=job;const [l,c]=await Promise.all([api({action:'lookups'}),api({action:'event_catalog'})]);if(state.segmentEditor!==job||state.token!==job.token||state.tab!=='segments')return;state.lookups=l;
  const r=row?.filter?.crm||{kind:'all_subscribers',attendanceMode:'any',minOrders:2},multi='<div class="field full"><span>Язык получателей</span><div class="checkset">'+['ru','en'].map(lg=>'<label><input type="checkbox" name="langs" value="'+lg+'" '+((row?.filter?.langs||['ru']).includes(lg)?'checked':'')+'>'+lg.toUpperCase()+'</label>').join('')+'</div></div>';
  openDialog(row?'Правило сегмента':'Новый сегмент','<form id="segment-form"><div class="form-grid">'+input('name','Название',row?.name||'','text',true,true)+select('kind','Кого отобрать',options(segmentKinds,r.kind),true)+select('performanceId','Событие', '<option value="">Выберите событие</option>'+c.items.filter(x=>x.source==='tickets').map(x=>'<option value="'+esc(x.id)+'" '+(x.id===r.performanceId?'selected':'')+'>'+esc(x.title)+(x.datetime?' · '+esc(date(x.datetime)):'')+'</option>').join('')+(r.performanceId&&!c.items.some(x=>x.source==='tickets'&&x.id===r.performanceId)?'<option selected value="'+esc(r.performanceId)+'">Сохранённое событие временно недоступно</option>':''),true)+select('attendanceMode','Формат покупки',options({any:'Любой',online:'Онлайн',offline:'Офлайн'},r.attendanceMode||'any'))+input('minOrders','Минимум оплаченных заказов',r.minOrders||2,'number')+select('projectId','Проект',lookup('projects',r.projectId),true)+multi+(c.catalogStatus&&c.catalogStatus.state!=='ready'?'<p class="password-note full" role="status">'+esc(c.catalogStatus.message)+'</p>':'')+'<p class="hint full">Существующие фильтры города, интересов, меток и исключений сохраняются. Они редактируются в разделе рассылки.</p></div><p class="form-error" role="alert"></p><div class="actions"><button class="primary">Сохранить правило</button><button type="button" data-dialog-close>Отмена</button></div></form>');
  const registrationFields=document.createElement('div');registrationFields.className='full form-grid';registrationFields.dataset.registrationFields='';registrationFields.innerHTML='<fieldset class="field full"><legend>События фестиваля</legend><label>Найти событие<input class="ym-disable-keys" data-event-search type="search" placeholder="Название, дата, город"></label><p data-event-count role="status"></p><div class="event-picker-list">'+c.items.filter(x=>x.source==='events').map(x=>'<label data-event-option data-event-text="'+esc([x.title,x.datetime,x.city].filter(Boolean).join(' ').toLowerCase())+'"><input type="checkbox" name="eventIds" value="'+esc(x.id)+'" '+((r.eventIds||[]).includes(x.id)?'checked':'')+'> '+esc(x.title)+(x.datetime?' · '+esc(date(x.datetime)):'')+'</label>').join('')+'</div></fieldset>'+select('registrationMatch','Участие',options({any:'Хотя бы одно событие',all:'Все выбранные'},r.match||'any'))+select('registrationStatus','Статус регистрации',options({registered:'Действующая',cancelled:'Отменённая',any:'Любая'},r.registrationStatus||'registered'))+select('registrationAttendance','Посещение',options({registered:'Достаточно регистрации',attended:'Есть отметка прохода'},r.attendance||'registered'))+input('registrationFrom','Регистрация с · Москва',r.from||'','date')+input('registrationTo','Регистрация по · Москва',r.to||'','date');$('#segment-form .form-grid').append(registrationFields);
  const form=$('#segment-form');const eventCount=()=>{const selected=[...registrationFields.querySelectorAll('[name=eventIds]:checked')];registrationFields.querySelector('[data-event-count]').textContent='Выбрано: '+selected.length+(selected.length?' · '+selected.map(x=>x.closest('label').textContent.trim()).join('; '):'');};registrationFields.addEventListener('input',e=>{if(e.target.matches('[data-event-search]'))for(const label of registrationFields.querySelectorAll('[data-event-option]'))label.hidden=!label.dataset.eventText.includes(e.target.value.trim().toLowerCase());eventCount();});eventCount();let request=rid();const fields=()=>{const k=form.kind.value;registrationFields.hidden=k!=='event_registrants';for(const field of ['performanceId','attendanceMode','minOrders','projectId'])form.querySelector('[name='+field+']').closest('label').hidden=!((k==='event_buyers'&&['performanceId','attendanceMode'].includes(field))||(k==='repeat_buyers'&&field==='minOrders')||(k==='project_contacts'&&field==='projectId'));};form.oninput=()=>{request=rid();fields();};fields();
  form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('.primary');button.disabled=true;try{const d=new FormData(form),langs=d.getAll('langs');if(!langs.length)throw Error('Выберите хотя бы один язык');const r=await api({action:'segment_save',id:row?.id,base_revision:row?.revision,name:d.get('name'),langs,rule:{kind:d.get('kind'),performanceId:d.get('performanceId'),attendanceMode:d.get('attendanceMode'),minOrders:Number(d.get('minOrders')),projectId:d.get('projectId'),eventIds:d.getAll('eventIds'),match:d.get('registrationMatch'),registrationStatus:d.get('registrationStatus'),attendance:d.get('registrationAttendance'),from:d.get('registrationFrom'),to:d.get('registrationTo'),label:d.get('name')},request_id:request});if(state.segmentEditor!==job||state.token!==job.token||!dialog.open)return;dialog.close();await segmentDetail(r.segment.id);notice('Правило сохранено. Аудитория будет рассчитана отдельно.');}catch(err){if(form.isConnected)form.querySelector('.form-error').textContent=err.message;}finally{button.disabled=false;}};
 }
 async function openSavedSegmentRun(segmentId,runId){if(!canSegments())return;state.tab='segments';shell();await segmentDetail(segmentId);const v=state.segmentView,r=await api({action:'segment_status',runId});if(!segmentActive(v))return;v.run=r.run;segmentRunRender(v);if(v.run.status==='ready')await segmentPage(v);}
 async function startSegment(){const v=state.segmentView;if(!segmentActive(v)||v.busy)return;v.busy=true;v.error='';v.run=null;v.request=rid();$('#segment-handoff').innerHTML='';$('#segment-results').innerHTML='';const target=$('#segment-target-draft').value,d=v.drafts.find(x=>x.id===target);segmentRunRender(v);try{const r=await api({action:'segment_start',segmentId:v.id,targetDraftId:d?.id,targetDraftRevision:d?.revision,request_id:v.request});if(!segmentActive(v))return;v.run=r.run;v.busy=false;await continueSegment(v);}catch(err){if(segmentActive(v)){v.busy=false;v.error=err.message;segmentRunRender(v);}}}
 async function continueSegment(v){if(!segmentActive(v)||v.busy||!v.run||v.run.status!=='running')return;v.busy=true;v.auto=true;v.error='';segmentRunRender(v);try{while(segmentActive(v)&&v.auto&&v.run.status==='running'){const request=rid(),revision=v.run.revision;v.stepRequest={request,revision};let r;try{r=await api({action:'segment_step',runId:v.run.id,base_revision:revision,request_id:request});}catch(err){if(!segmentActive(v))return;const current=await api({action:'segment_status',runId:v.run.id});if(current.run.revision<=revision)throw err;r=current;}if(!segmentActive(v))return;v.run=r.run;v.stepRequest=null;segmentRunRender(v);}if(segmentActive(v)&&v.run.status==='ready'){v.offset=0;await segmentPage(v);}}catch(err){if(segmentActive(v))v.error=err.message;}finally{if(segmentActive(v)){v.busy=false;v.auto=false;segmentRunRender(v);}}}
 function segmentRunRender(v){if(!segmentActive(v)||!$('#segment-progress'))return;const r=v.run;$('#segment-progress').className=v.error||r&&['incomplete','stale'].includes(r.status)?'bad':'hint';$('#segment-progress').textContent=v.error||(!r?(v.busy?'Готовим расчёт…':''):(r.status==='running'?'Чтение: '+r.progress.scanned+' из '+r.progress.total+' · повторная проверка: '+r.progress.verified+' из '+r.progress.total:r.status==='ready'?'Расчёт завершён · '+date(r.completedAt)+' · МСК · получателей: '+r.counts.eligible+' · исключено: '+r.counts.excluded:(r.issue?.message||'Расчёт не завершён. Начните заново.')));const start=$('[data-segment-start]'),more=$('[data-segment-continue]'),stop=$('[data-segment-stop]');start.disabled=v.busy||!!v.segment.archivedAt;more.hidden=!r||r.status!=='running'||v.busy;stop.hidden=!v.busy||!r;$('#segment-target-draft').disabled=v.busy;if(r?.status==='ready'&&!$('#segment-export'))$('#segment-handoff').innerHTML='<p class="hint">Это выборка на момент проверки. Перед отправкой подписка проверяется ещё раз. Для следующей рассылки нужен новый расчёт.</p><button class="primary" id="segment-export" data-segment-export '+(!r.counts.eligible?'disabled':'')+'>Передать в обычный редактор рассылки</button>';
 }
 async function segmentPage(v){if(!segmentActive(v)||v.run?.status!=='ready')return;const r=await api({action:'segment_page',runId:v.run.id,view:v.view,offset:v.offset});if(!segmentActive(v))return;
  $('#segment-results').innerHTML='<div class="actions segment-views"><button data-segment-view="included" aria-pressed="'+(v.view==='included')+'">Получатели · '+v.run.counts.eligible+'</button><button data-segment-view="excluded" aria-pressed="'+(v.view==='excluded')+'">Исключения · '+v.run.counts.excluded+'</button></div>'+(v.view==='excluded'?'<p class="hint">'+Object.entries(v.run.counts.reasons).map(([k,n])=>esc(segmentReasons[k]||k)+': '+n).join(' · ')+'</p>':'')+'<div class="segment-rows">'+r.items.map(x=>'<article class="segment-recipient" data-recipient="'+x.id+'"><p>'+esc(x.email||'Контактные данные удалены')+'</p>'+(x.name?'<h3>'+esc(x.name)+'</h3>':'')+'<p class="'+(x.eligible?'hint':'bad')+'">'+esc(segmentReasons[x.reason]||x.reason)+(x.detail?' · '+esc(x.detail):'')+'</p>'+(x.contactId?'<button class="name-link" data-open="'+x.contactId+'" data-type="contacts">Карточка CRM</button>':'')+'</article>').join('')+'</div>'+(!r.items.length?'<p class="empty">В этом списке записей нет.</p>':'')+'<div class="pages"><span class="hint">Показано '+r.items.length+' из '+r.total+'</span>'+(v.offset?'<button data-segment-page="'+Math.max(0,v.offset-50)+'">Назад</button>':'')+(r.next!==null?'<button data-segment-page="'+r.next+'">Дальше</button>':'')+'</div>';
 }
 async function segmentHandoff(){const v=state.segmentView;if(!segmentActive(v)||v.busy||v.run?.status!=='ready')return;const b=$('#segment-export');b.disabled=true;v.exportRequest=v.exportRequest||rid();try{const r=await api({action:'segment_draft_export',runId:v.run.id,request_id:v.exportRequest});if(!segmentActive(v))return;$('#segment-handoff').innerHTML='<p class="hint">Готово к передаче: '+r.recipients+' адресов. Действует до '+esc(date(r.expiresAt))+' · МСК. В редакторе рассылки используется его обычный вход.</p><a class="button primary" id="segment-draft-link" href="'+esc(r.url)+'" target="_blank" rel="noopener">'+(r.targetDraftId?'Открыть и обновить аудиторию черновика':'Открыть и создать черновик')+'</a><p class="hint">Текст и отправка проверяются в обычном редакторе. Передача ничего не отправляет.</p>';}catch(err){if(segmentActive(v)){v.error=err.message;segmentRunRender(v);b.disabled=false;}}}
 async function downloadSegmentDefinitions(){const token=state.token,tab=state.tab,r=await api({action:'segment_definitions'});if(state.token!==token||state.tab!==tab||!isOwner())return;deliverFile(new Blob([JSON.stringify(r,null,2)+'\n'],{type:'application/json;charset=utf-8'}),'aelita-newsletter-segments-'+new Date(Date.now()+10800000).toISOString().slice(0,10)+'.json');}

 function indexActive(v){return v&&state.indexView===v&&state.token===v.token&&state.tab==='management'&&isOwner()&&!!$('#source-index-panel');}
 async function indexOpen(){
  clearTimeout(state.indexTimer);const v={token:state.token,generation:0,busy:false,data:null,error:''};state.indexView=v;
  if(!state.indexEnabled){$('#source-index-panel').innerHTML='<h2>Обновление источников</h2><p class="hint">Для фонового индекса нужны функция CRM R11, CRM_INDEX_ENABLED=1 и закрытый обработчик по инструкции внедрения.</p>';return;}
  await indexCheck(v);
 }
 function indexRender(v){
  if(!indexActive(v))return;clearTimeout(state.indexTimer);const r=v.data,j=r?.job;
  const phase={scan:'Обновляем записи',verify:'Проверяем состав источников',publish:'Готовим новую версию'};
  const groups={orders:'Заказы',refunds:'Возвраты',leads:'Заявки',campaigns1:'Архивные рассылки',campaigns2:'Рассылки',deliveries:'Журнал отправок',subscribers:'Подписчики',controls:'Состояния кампаний'};
  const status=j?.status==='running'?(phase[j.phase]||'Обновление')+(j.group?' · '+(groups[j.group]||'Источники'):''):r?.queued?'Запрос обновления в очереди':r?.ready?r.stale?'Данные устарели':'Готовый индекс доступен':'Первый индекс ещё не готов';
  $('#source-index-panel').innerHTML='<h2>Обновление источников</h2><p class="'+(r?.stale||r?.issue?'bad':'hint')+'" role="status">'+esc(v.error||status)+'</p>'+
   (r?.sourceIndex?'<p class="index-meta">Обход источников: '+esc(date(r.sourceIndex.startedAt))+' — '+esc(date(r.sourceIndex.completedAt))+' · МСК.</p>':'')+
   (j?'<p class="hint">Обработано: '+j.processed+' · из готового индекса: '+j.reused+' · прочитано заново: '+j.read+' · удалено: '+(j.removed||0)+' · проверено: '+j.verified+'</p>':'')+
   (r?.lastTickAt?'<p class="hint">Последний запуск фона: '+esc(date(r.lastTickAt))+' · МСК.</p>':'<p class="hint">Фоновый обработчик ещё не отмечал запуск. Проверьте его подключение по инструкции внедрения.</p>')+
   (r?.issue?'<p class="bad">'+esc(r.issue.message)+'</p>':'')+
   '<div class="actions"><button data-index-refresh '+(v.busy?'disabled':'')+'>Запросить обновление</button><button data-index-check '+(v.busy?'disabled':'')+'>Проверить состояние</button></div><details class="index-extra"><summary>Полное перестроение</summary><p class="hint">Заново прочитать исходные записи вместо переиспользования готовых данных. Подходит после исправления повреждённого индекса или изменения настроек. Это дольше обычного обновления.</p><button data-index-rebuild '+(v.busy?'disabled':'')+'>Перестроить полностью</button></details><p class="hint">Обновление продолжится при закрытой странице. Новый индекс станет доступен целиком после проверки; время его актуальности видно в отчёте. Данные заказов и подписчиков этим действием не меняются.</p>';
  if(!v.busy&&(r?.queued||j?.status==='running'))state.indexTimer=setTimeout(()=>{if(indexActive(v))indexCheck(v);},15000);
 }
 async function indexCheck(v=state.indexView){
  if(!indexActive(v)||v.busy)return;const generation=++v.generation;v.busy=true;v.error='';
  if(!v.data)$('#source-index-panel').innerHTML='<h2>Обновление источников</h2><p class="hint" role="status">Проверяем состояние…</p>';else indexRender(v);
  try{const r=await api({action:'index_status'});if(!indexActive(v)||v.generation!==generation)return;v.data=r;}catch(err){if(indexActive(v)&&v.generation===generation)v.error=err.message;}
  finally{if(indexActive(v)&&v.generation===generation){v.busy=false;indexRender(v);}}
 }
 async function indexRefresh(force=false){
  const v=state.indexView;if(!indexActive(v)||v.busy)return;const generation=++v.generation;v.busy=true;v.error='';indexRender(v);
  const request=v.request&&v.request.force===force?v.request:(v.request={id:rid(),force});
  try{const r=await api({action:'index_refresh',force,request_id:request.id});if(!indexActive(v)||v.generation!==generation)return;v.data=r;v.request=null;}catch(err){if(indexActive(v)&&v.generation===generation)v.error=err.message;}
  finally{if(indexActive(v)&&v.generation===generation){v.busy=false;indexRender(v);}}
 }

 const analyticsKinds={deals:'Сделки',team:'Команда и задачи',events:'События и продажи',newsletter:'Рассылка'};
 const analyticsQuality={unknownCreatedDates:'Нет корректной даты создания сделки',closedWithoutCompletionDate:'Закрытые задачи без достоверной даты завершения',unknownMoneyOrders:'Заказы без денежной разбивки',unknownGiftOrders:'Заказы без разбивки подарочных карт',ordersWithoutPaidAt:'Заказы без даты оплаты',ordersWithoutBuyer:'Заказы без email для повторных покупок',refundsWithoutDecisionDate:'Возвраты без даты решения',refundsWithoutAmount:'Подтверждённые возвраты без достоверной суммы',refundsUnverified:'Возвраты без подтверждённого исхода',eventsWithoutOccupancy:'События без снимка занятости',eventsWithoutCapacity:'События без известной вместимости',externalSalesEvents:'События внешнего сервиса: учтены только наши сохранённые заказы',eventsOutsideCatalog:'События вне доступного каталога',optoutsWithoutDate:'Отписки без даты',legacyCampaigns:'Кампании v1 без журнала доставки',campaignsWithoutControl:'Кампании без текущего состояния'};
 const analyticsActive=v=>v&&state.analyticsView===v&&state.token===v.token&&state.tab==='analytics';
 const analyticsValue=(value,type)=>value===null||value===undefined?'<span class="muted">Нет данных</span>':type==='money'?esc(money(value)):type==='date'?esc(value?date(value)+' · МСК':'Нет данных'):type==='percent'?esc(value+'%'):esc(value);
 async function analyticsOpen(){
  const v={token:state.token,generation:0,options:null,run:null,busy:false,auto:false,tableId:'',offset:0,exportJob:null};state.analyticsView=v;
  if(!state.analyticsEnabled){$('#view').innerHTML='<h1>Отчёты</h1><p class="empty">'+(state.analyticsCompatible?'Отчёты выключены в настройках сервера CRM.':'Для отчётов требуется обновление сервера CRM.')+'</p>';return;}
  const r=await api({action:'analytics_options'});if(!analyticsActive(v))return;v.options=r;if(!r.kinds.length){$('#view').innerHTML='<h1>Отчёты</h1><p class="empty">По вашим правам нет доступных отчётов. Обратитесь к владельцу CRM.</p>';return;}
  const today=new Date(Date.now()+10800000).toISOString().slice(0,10),from=new Date(Date.now()+10800000-29*86400000).toISOString().slice(0,10);
  $('#view').innerHTML='<h1>Отчёты</h1><p class="hint">Карточки и задачи учитываются в пределах ваших прав. Общие отчёты билетов и рассылок доступны владельцу при включённых источниках.</p>'+(r.catalogStatus&&r.catalogStatus.state!=='ready'?'<p class="password-note" role="status">'+esc(r.catalogStatus.message)+'</p>':'')+'<form id="analytics-filters"><fieldset class="analytics-filter-box"><div class="toolbar"><label>Отчёт<select name="kind">'+options(Object.fromEntries(r.kinds.map(k=>[k,analyticsKinds[k]])),r.kinds[0])+'</select></label><label>С даты — Москва<input class="ym-disable-keys" type="date" name="fromDate" value="'+from+'"></label><label>По дату включительно<input class="ym-disable-keys" type="date" name="toDate" value="'+today+'"></label><label data-analytics-field="projectId">Проект<select name="projectId"><option value="">Все проекты</option>'+r.projects.map(p=>'<option value="'+esc(p.id)+'" data-ticket-source="'+esc(p.sourceRef||'')+'">'+esc(p.label)+'</option>').join('')+'</select></label><label data-analytics-field="ownerId">Ответственный<select name="ownerId"><option value="">Все доступные</option>'+r.staff.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.label)+(p.disabled?' · доступ выключен':'')+'</option>').join('')+'</select></label><label data-analytics-field="performanceId">Билетное событие<select name="performanceId"><option value="">Все события</option>'+r.performances.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.label)+'</option>').join('')+'</select></label><label data-analytics-field="campaignQuery">Название кампании<input class="ym-disable-keys" name="campaignQuery" maxlength="160" placeholder="Все кампании периода"></label><label class="check" data-analytics-field="includeArchived"><input name="includeArchived" type="checkbox"> Включить архив CRM</label></div><div class="actions"><button class="primary" type="submit">Сформировать отчёт</button><button type="button" data-analytics-all-time>За всё время</button></div></fieldset></form><p id="analytics-progress" role="status" aria-live="polite"></p><div id="analytics-controls" class="actions"></div><div id="analytics-result"></div>';
  const form=$('#analytics-filters');const fields=()=>{const k=form.kind.value;for(const [field,show]of Object.entries({projectId:k!=='newsletter',ownerId:['deals','team'].includes(k),performanceId:k==='events',campaignQuery:k==='newsletter',includeArchived:['deals','team'].includes(k)})){const label=form.querySelector('[data-analytics-field='+field+']');label.hidden=!show;for(const input of label.querySelectorAll('select,input'))input.disabled=!show;}for(const option of form.projectId.options){if(!option.value)continue;option.disabled=k==='events'&&!option.dataset.ticketSource.startsWith('tickets:');}if(form.projectId.selectedOptions[0]?.disabled)form.projectId.value='';};fields();
  form.oninput=()=>{clearDownload();fields();v.generation++;v.run=null;v.auto=false;v.busy=false;v.exportJob=null;v.tableId='';$('#analytics-result').innerHTML='';$('#analytics-controls').innerHTML='';$('#analytics-progress').textContent='Условия изменились. Сформируйте отчёт заново.';};
  const query=new URLSearchParams(location.search),performance=query.get('performance')||'',settlementShow=query.get('settlementShow')||'';
  if(state.settlementReady&&/^d_[a-f0-9]{24}$/.test(settlementShow)&&/^[a-zA-Z0-9_-]{1,120}$/.test(performance)&&r.kinds.includes('events')){
    form.kind.value='events';fields();
    if([...form.performanceId.options].some(o=>o.value===performance)){
      form.performanceId.value=performance;v.settlementShow=settlementShow;v.settlementPerformance=performance;
      for(const [field,param]of [['fromDate','from'],['toDate','to']])if(/^\d{4}-\d{2}-\d{2}$/.test(query.get(param)||''))form[field].value=query.get(param);
    }else $('#analytics-progress').textContent='Связанное событие отсутствует в каталоге отчётов. Обновите каталог и повторите.';
  }
  form.onsubmit=e=>{e.preventDefault();guarded(()=>analyticsStart(v));};
 }
 function analyticsRenderProgress(v){if(!analyticsActive(v)||!$('#analytics-progress'))return;const run=v.run,phase={metadata:'Выбираем кампании',planning:'Готовим список источников',scan:'Читаем источники',verify:'Повторно проверяем записи',verify_lists:'Проверяем состав источников',ready:'Готово'}[run?.phase]||'Готовим отчёт';$('#analytics-progress').className=v.error||['incomplete','stale'].includes(run?.status)?'bad':'hint';$('#analytics-progress').textContent=v.error||(run?.status==='ready'?'Отчёт готов. Начало расчёта: '+date(run.createdAt)+' · МСК. Проверен: '+date(run.completedAt)+' · МСК.'+(run.sourceIndex?' Источники по фоновому индексу: '+date(run.sourceIndex.startedAt)+' — '+date(run.sourceIndex.completedAt)+' · МСК.'+(run.sourceIndex.refreshIssue?' '+run.sourceIndex.refreshIssue.message:''):''):run&&run.status!=='running'?(run.issue?.message||'Не удалось получить полный отчёт. Начните заново.'):v.busy||run?phase+' · прочитано '+(run?.progress.processed||0)+' из '+(run?.progress.total||0)+' · повторно проверено '+(run?.progress.verified||0):'');$('#analytics-filters fieldset').disabled=v.busy;$('#analytics-controls').innerHTML=(v.busy&&run?'<button data-analytics-stop>Остановить после текущего шага</button>':'')+(!v.busy&&run?.status==='running'?'<button data-analytics-continue>Продолжить расчёт</button>':'');}
 async function analyticsStart(v){if(!analyticsActive(v)||v.busy)return;const form=$('#analytics-filters'),d=new FormData(form),kind=String(d.get('kind')),f={fromDate:String(d.get('fromDate')||''),toDate:String(d.get('toDate')||'')};for(const k of ['projectId','ownerId','performanceId','campaignQuery'])if(d.has(k))f[k]=String(d.get(k)||'');if(d.has('includeArchived'))f.includeArchived=true;const generation=++v.generation;v.run=null;v.error='';v.busy=true;v.auto=false;v.exportJob=null;$('#analytics-result').innerHTML='';analyticsRenderProgress(v);try{const r=await api({action:'analytics_start',kind,filters:f,request_id:rid()});if(!analyticsActive(v)||v.generation!==generation)return;v.run=r.run;v.busy=false;if(r.run.status==='ready')await analyticsRenderResult(v);else await analyticsContinue(v);}catch(err){if(analyticsActive(v)&&v.generation===generation){v.error=err.message;v.busy=false;analyticsRenderProgress(v);}}}
 async function analyticsContinue(v){if(!analyticsActive(v)||v.busy||v.run?.status!=='running')return;const generation=v.generation;v.busy=true;v.auto=true;v.error='';analyticsRenderProgress(v);try{while(analyticsActive(v)&&v.generation===generation&&v.auto&&v.run.status==='running'){const revision=v.run.revision;let r;try{r=await api({action:'analytics_step',runId:v.run.id,base_revision:revision,request_id:rid()});}catch(err){if(!analyticsActive(v)||v.generation!==generation)return;const status=await api({action:'analytics_status',runId:v.run.id});if(status.run.revision<=revision)throw err;r=status;}if(!analyticsActive(v)||v.generation!==generation)return;v.run=r.run;analyticsRenderProgress(v);}if(analyticsActive(v)&&v.generation===generation&&v.run.status==='ready')await analyticsRenderResult(v);}catch(err){if(analyticsActive(v)&&v.generation===generation){v.error=err.message;v.run=null;$('#analytics-result').innerHTML='';}}finally{if(analyticsActive(v)&&v.generation===generation){v.busy=false;v.auto=false;analyticsRenderProgress(v);}}}
 async function analyticsRenderResult(v){if(!analyticsActive(v)||v.run?.status!=='ready')return;const r=v.run.report;v.tableId=r.tables[0]?.id||'';v.offset=0;v.tablePosition=null;const quality=Object.entries(r.quality||{}).filter(([,n])=>n>0);$('#analytics-result').innerHTML='<div class="stats analytics-metrics '+(r.summary.length===4?'analytics-metrics-four':'')+'">'+r.summary.map(x=>'<article class="stat"><strong>'+analyticsValue(x.value,x.type)+'</strong><span>'+esc(x.label)+'</span>'+(x.detail?'<p class="hint">'+esc(x.detail)+'</p>':'')+'</article>').join('')+'</div>'+(quality.length?'<section class="analytics-quality"><h2>Полнота данных</h2><ul>'+quality.map(([k,n])=>'<li>'+esc(analyticsQuality[k]||k)+': '+n+'</li>').join('')+'</ul></section>':'')+'<details class="analytics-notes"><summary>Как рассчитан отчёт</summary>'+r.notes.map(n=>'<p class="hint">'+esc(n)+'</p>').join('')+'<p class="hint">Данные источников читаются последовательно. Это не общая транзакция всех систем; для обновления сформируйте новый отчёт.</p></details><div class="actions analytics-tables">'+r.tables.map(t=>'<button data-analytics-table="'+t.id+'">'+esc(t.label)+' · '+t.total+'</button>').join('')+'</div><div class="actions">'+(v.options.exportAllowed?'<button data-analytics-export>Скачать эту таблицу CSV</button>':'<p class="hint">Выгрузка отчётов CSV доступна владельцу.</p>')+'</div><p id="analytics-export-status" role="status" aria-live="polite"></p><div id="analytics-table" tabindex="-1"></div>';if(v.settlementShow&&v.run.kind==='events'&&v.run.filters.performanceId===v.settlementPerformance){
   const a=document.createElement('a');a.href='/admin/crm/?show='+encodeURIComponent(v.settlementShow)+'&run='+encodeURIComponent(v.run.id);a.textContent='Вернуться к сверке с этим отчётом ↗';$('#analytics-result').prepend(a);
  }await analyticsPage(v);analyticsRenderProgress(v);}
 async function analyticsPage(v){
   if(!analyticsActive(v)||v.run?.status!=='ready')return;
   const {tableId,offset,generation,run}=v;
   const table=run.report.tables.find(item=>item.id===tableId),host=$('#analytics-table');
   if(!table||!host)return;
   const previousTable=host.querySelector('.analytics-table-scroll');
   if(v.tablePosition?.tableId===tableId){
     if(previousTable)v.tablePosition.left=previousTable.scrollLeft;
   }else{
     v.tablePosition={tableId,left:0};
   }
   const left=v.tablePosition.left;
   if(host.contains(document.activeElement))host.focus({preventScroll:true});
   const job={};
   v.pageJob=job;
   const current=()=>analyticsActive(v)&&v.pageJob===job&&v.generation===generation&&v.run===run&&host.isConnected;
   for(const button of root.querySelectorAll('[data-analytics-table]'))button.setAttribute('aria-pressed',String(button.dataset.analyticsTable===tableId));
   host.innerHTML='<p class="hint" role="status">Загружаем таблицу…</p>';
   try{
     const result=await api({action:'analytics_page',runId:run.id,tableId,offset});
     if(!current())return;
     if(result.reportDigest!==run.report.digest){
       const error=new Error('Версия отчёта изменилась. Сформируйте заново.');
       error.code='analytics_changed';
       throw error;
     }
     host.innerHTML=analyticsTableView(result,table.label,offset);
     const scroll=host.querySelector('.analytics-table-scroll');
     if(scroll){
       scroll.scrollLeft=left;
       if(document.activeElement===host)scroll.focus({preventScroll:true});
     }
   }catch(error){
     if(!current())return;
     if(analyticsReportUnavailable(error)){
       discardAnalyticsReport(v,error);
       return;
     }
     host.innerHTML='<p class="bad" role="status">'+esc(error.message||'Не удалось загрузить таблицу.')+'</p><button type="button" data-analytics-retry>Обновить таблицу</button>';
     if(document.activeElement===host)host.querySelector('[data-analytics-retry]').focus({preventScroll:true});
   }
 }
 function analyticsReportUnavailable(error){
   return [401,403,404].includes(error.status)||['analytics_changed','analytics_expired','analytics_not_ready','analytics_disabled'].includes(error.code);
 }
 function discardAnalyticsReport(view,error){
   view.error=error.message;
   view.run=null;
   view.exportJob=null;
   clearDownload();
   $('#analytics-result').replaceChildren();
   analyticsRenderProgress(view);
 }
 function analyticsTableView(result,label,offset){
   if(!result.items.length)return '<p class="empty" role="status">По этим условиям записей нет.</p>';
   const heads=result.columns.map(column=>'<th scope="col">'+esc(column.label)+'</th>').join('');
   const rows=result.items.map(row=>'<tr>'+result.columns.map((column,i)=>{
     const value=analyticsValue(row[column.key],column.type);
     return i===0?'<th scope="row">'+value+'</th>':'<td>'+value+'</td>';
   }).join('')+'</tr>').join('');
   return '<p class="hint" id="analytics-scroll-hint">Прокрутите таблицу в стороны. Первый столбец остаётся на месте.</p>'+
     '<div class="analytics-table-scroll" tabindex="0" role="region" aria-label="'+esc(label)+'" aria-describedby="analytics-scroll-hint">'+
     '<table class="analytics-data" style="min-width:'+Math.max(520,result.columns.length*152)+'px"><thead><tr>'+heads+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+
     '<div class="pages"><span class="hint">Показано '+result.items.length+' из '+result.total+(offset?' · с '+(offset+1):'')+'</span>'+
     (offset?'<button type="button" data-analytics-page="'+Math.max(0,offset-50)+'">Назад</button>':'')+
     (result.next!==null?'<button type="button" data-analytics-page="'+result.next+'">Дальше</button>':'')+'</div>';
 }
 async function analyticsExport(v){
   if(!analyticsActive(v)||v.run?.status!=='ready'||v.exportJob)return;
   const button=$('[data-analytics-export]'),status=$('#analytics-export-status');
   const {run,tableId,generation}=v;
   const parts=[],job={};
   v.exportJob=job;
   const current=()=>analyticsActive(v)&&v.exportJob===job&&v.run===run&&v.generation===generation&&v.tableId===tableId&&status.isConnected;
   button.disabled=true;
   status.textContent='Готовим CSV…';
   let offset=0,filename='report.csv';
   try{
     do{
       const result=await api({action:'analytics_export',runId:run.id,tableId,offset});
       if(!current())return;
       if(result.reportDigest!==run.report.digest){
         const error=new Error('Версия отчёта изменилась. Сформируйте заново.');
         error.code='analytics_changed';
         throw error;
       }
       parts.push(result.csv);
       filename=result.filename;
       offset=result.next;
       status.textContent='Подготовлено '+result.processed+' из '+result.total+' строк';
     }while(offset!==null);
     deliverFile(new Blob(parts,{type:'text/csv;charset=utf-8'}),filename,status);
     status.textContent='CSV готов: выгружена вся таблица.';
   }catch(error){
     if(!current())return;
     if(analyticsReportUnavailable(error))discardAnalyticsReport(v,error);
     else status.textContent='Выгрузка не завершена: '+error.message;
   }finally{
     parts.length=0;
     if(v.exportJob===job){
       v.exportJob=null;
       if(button.isConnected)button.disabled=false;
     }
   }
 }

 async function guarded(fn){try{await fn();}catch(err){notice(err.message,true);}}
 root.addEventListener('click',e=>{
   let b=e.target.closest('button');
   if(!b&&!e.defaultPrevented&&!e.target.closest('a,input,select,textarea,label,summary,[role=button],[contenteditable]')&&!window.getSelection()?.toString())
     b=e.target.closest('.record')?.querySelector(':scope > h3 > button[data-open]');
   if(!b)return;guarded(async()=>{
   if(b.hasAttribute('data-copy-contact'))return copyContact(b);
   if(b.hasAttribute('data-index-check'))return indexCheck();
   if(b.hasAttribute('data-index-refresh'))return indexRefresh(false);
   if(b.hasAttribute('data-index-rebuild'))return indexRefresh(true);
   if(b.hasAttribute('data-analytics-stop')){if(state.analyticsView)state.analyticsView.auto=false;return;}
   if(b.hasAttribute('data-analytics-continue'))return analyticsContinue(state.analyticsView);
   if(b.hasAttribute('data-analytics-table')){
     const v=state.analyticsView;
     if(!analyticsActive(v)||v.run?.status!=='ready')return;
     if(v.tableId!==b.dataset.analyticsTable){
       clearDownload();
       v.exportJob=null;
       const exportButton=$('[data-analytics-export]');
       if(exportButton)exportButton.disabled=false;
       $('#analytics-export-status').textContent='';
     }
     v.tableId=b.dataset.analyticsTable;
     v.offset=0;
     return analyticsPage(v);
   }
   if(b.hasAttribute('data-analytics-retry'))return analyticsPage(state.analyticsView);
   if(b.hasAttribute('data-analytics-page')){const v=state.analyticsView;if(v){v.offset=Number(b.dataset.analyticsPage);return analyticsPage(v);}return;}
   if(b.hasAttribute('data-analytics-export'))return analyticsExport(state.analyticsView);
   if(b.hasAttribute('data-analytics-all-time')){const f=$('#analytics-filters');f.fromDate.value='';f.toDate.value='';f.dispatchEvent(new Event('input',{bubbles:true}));return;}
   if(b.hasAttribute('data-segment-new'))return segmentEditor();
   if(b.hasAttribute('data-segment-open'))return segmentDetail(b.dataset.segmentOpen);
   if(b.hasAttribute('data-segment-list'))return segmentList(Number(b.dataset.segmentList)||0,b.dataset.archived==='true');
   if(b.hasAttribute('data-segment-edit'))return segmentEditor(state.segmentView?.segment);
   if(b.hasAttribute('data-segment-definitions'))return downloadSegmentDefinitions();
   if(b.hasAttribute('data-segment-archive')){const v=state.segmentView;if(!segmentActive(v))return;await mutate('segment_archive',{id:v.id,base_revision:v.segment.revision,archived:!v.segment.archivedAt});return segmentDetail(v.id);}
   if(b.hasAttribute('data-segment-start'))return startSegment();
   if(b.hasAttribute('data-segment-continue'))return continueSegment(state.segmentView);
   if(b.hasAttribute('data-segment-stop')){if(state.segmentView)state.segmentView.auto=false;return;}
   if(b.hasAttribute('data-segment-view')){const v=state.segmentView;if(v){v.view=b.dataset.segmentView;v.offset=0;return segmentPage(v);}return;}
   if(b.hasAttribute('data-segment-page')){const v=state.segmentView;if(v){v.offset=Number(b.dataset.segmentPage);return segmentPage(v);}return;}
   if(b.hasAttribute('data-segment-export'))return segmentHandoff();
   if(b.hasAttribute('data-backup-create'))return createBackup();
   if(b.hasAttribute('data-backup-check'))return checkBackup(b.dataset.backupCheck);
   if(b.hasAttribute('data-backup-download'))return downloadBackup(b.dataset.backupDownload);
   if(b.hasAttribute('data-backup-refresh')){state.backupView={cursors:[''],page:0};return management();}
   if(b.hasAttribute('data-backup-page')){const v=state.backupView;if(b.dataset.backupPage==='next'){v.cursors[++v.page]=v.next;}else v.page=Math.max(0,v.page-1);return management();}
   if(b.hasAttribute('data-journal-page')){const v=state.journalView;if(b.dataset.journalPage==='next'){v.cursors[++v.page]=v.next;}else v.page=Math.max(0,v.page-1);return renderJournal();}
   if(b.hasAttribute('data-journal-refresh')){state.journalView={filters:state.journalView?.filters||{},cursors:[''],page:0};return renderJournal();}
   if(b.hasAttribute('data-journal-reset')){state.journalView={filters:{},cursors:[''],page:0};return renderJournal();}
   if(b.hasAttribute('data-journal-operation')){state.opsJob=null;state.tab='journal';state.journalView={filters:{operationId:b.dataset.journalOperation},cursors:[''],page:0};shell();return renderJournal();}
   if(b.hasAttribute('data-assignment-open')){const token=state.token,l=await api({action:'lookups'});if(state.token===token&&state.tab==='management'&&isOwner()){state.lookups=l;return assignmentForm();}return;}
   if(b.hasAttribute('data-export-csv'))return exportCSV();
   if(b.hasAttribute('data-csv-import'))return csvImportForm();
   if(b.hasAttribute('data-followup-kind')){state.tab='deals';state.entity=null;state.followup={kind:b.dataset.followupKind,ownerId:''};shell();return followupList();}
   if(b.hasAttribute('data-followup-page'))return followupList(Number(b.dataset.followupPage));
   if(b.hasAttribute('data-followup-task')){state.followupJob=null;const [r,l]=await Promise.all([api({action:'get',type:'deals',id:b.dataset.followupTask}),api({action:'lookups'})]);const x=r.entity;state.lookups=l;if(x.archivedAt||['won','lost'].includes(x.stage)){notice('Сделка уже закрыта или в архиве. Список обновлён.');return followupList();}return edit('tasks',{projectId:x.projectId||null,dealId:x.id,contactId:x.contactId,organizationId:x.organizationId,ownerId:state.lookups.staff.some(u=>u.id===x.ownerId)?x.ownerId:state.user.id});}
   if(b.hasAttribute('data-clear-filters'))return applyListFilters({});
   if(b.hasAttribute('data-task-view')){state.tab='tasks';state.offset=0;state.entity=null;state.activity=null;state.filters={openOnly:true,dueWindow:b.dataset.taskView==='all'?'':b.dataset.taskView,ownerId:b.dataset.taskMine==='1'?state.user.id:''};shell();return list();}
   if(b.hasAttribute('data-relationship-refresh'))return startRelationship(state.entity.id);
   if(b.hasAttribute('data-relationship-scan'))return scanRelationship(state.relationship,false);
   if(b.hasAttribute('data-relationship-all'))return scanRelationship(state.relationship,true);
   if(b.hasAttribute('data-relationship-stop')){if(state.relationship)state.relationship.auto=false;return;}
   if(b.hasAttribute('data-relationship-crm'))return moreRelationshipCRM(state.relationship);
   if(b.hasAttribute('data-relationship-page')){const v=state.relationship;if(v){v.page=Number(b.dataset.relationshipPage);renderRelationship(v);}return;}
   if(b.hasAttribute('data-activity-refresh'))return loadActivity(true);
   if(b.hasAttribute('data-activity-more'))return loadActivity(false);
   if(b.dataset.overdue){state.tab='tasks';state.offset=0;state.filters={overdue:true};shell();return list();}
   if(b.hasAttribute('data-project-section')){const v=state.projectView;if(!v)return;v.type=b.dataset.projectSection;v.offset=0;v.search='';v.archived=false;v.productionOnly=false;return projectWorkspace(v);}
   if(b.hasAttribute('data-project-page')){const v=state.projectView;if(!v)return;v.offset=Number(b.dataset.projectPage);return projectWorkspace(v);}
   if(b.hasAttribute('data-project-refresh'))return projectDetail(state.entity.id);
   if(b.hasAttribute('data-project-reference'))return projectReference();
   if(b.hasAttribute('data-directory-check'))return directoryCheck();
   if(b.hasAttribute('data-directory-edit'))return directoryForm();
   if(b.hasAttribute('data-project-create')){
    const x=state.entity,show=b.hasAttribute('data-new-show');
    return edit(b.dataset.projectCreate,{projectId:x.id,ownerId:state.lookups.staff.some(u=>u.id===x.ownerId)?x.ownerId:state.user.id,
     organizationId:x.venueOrganizationId,contactId:x.hostContactId||x.contactIds?.[0]||null,
     ...(show?{title:x.title.slice(0,172)+' · показ',pipeline:'touring',show:{city:x.city,venueOrganizationId:x.venueOrganizationId}}:{}),
     ...(b.hasAttribute('data-new-commitment')?{commitment:'other'}:{})});
   }
   if(b.dataset.workJump){
     const target=document.getElementById(b.dataset.workJump);
     if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
     return;
   }
   if(b.dataset.tab)return showTab(b.dataset.tab);
   if(b.dataset.open){
     if($('#filters')&&b.closest('.record'))state.listReturn={tab:state.tab,filters:{...state.filters},offset:state.offset,scroll:window.scrollY,id:b.dataset.open};
     return detail(b.dataset.type,b.dataset.open);
   }
   if(b.hasAttribute('data-new'))return edit(state.tab);
   if(b.hasAttribute('data-edit'))return edit(state.type,state.entity);
   if(b.hasAttribute('data-write-organization')){
     const compose=$('#view [data-mail-choose]');
     if(compose){compose.scrollIntoView({block:'center'});compose.querySelector('button.primary')?.focus({preventScroll:true});}
     return;
   }
   if(b.hasAttribute('data-back-list')){
     if(!await leaveMail())return;
     const previous=state.listReturn;
     state.listReturn=null;
     state.tab=previous?.tab||state.type;
     state.entity=null;state.type=null;
     const saved=previous||recallList(state.tab);
     state.filters=saved.filters;state.offset=saved.offset;state.workRestore=saved.scroll;shell();
     await list();
     if(previous){
       root.querySelector('[data-open="'+CSS.escape(previous.id)+'"]')?.focus({preventScroll:true});
       window.scrollTo({top:previous.scroll,behavior:'instant'});
     }
     return;
   }
   if(b.hasAttribute('data-refresh')){state.lookups=await api({action:'lookups'});return list();}
   if(b.hasAttribute('data-prev')){state.offset=Math.max(0,state.offset-50);return list();}
   if(b.dataset.next){state.offset=Number(b.dataset.next);return list();}
   if(b.dataset.history)return timeline(Number(b.dataset.history));
   if(b.hasAttribute('data-orders-admin'))return ordersInAdmin(state.entity);
   if(b.hasAttribute('data-erase')){const x=state.entity;const w=prompt('Будут стёрты имя, почта, телефоны, город, метки, описание и заметки этого контакта (и объединённых с ним). Связи со сделками и задачами останутся, карточка уйдёт в архив. Отменить нельзя. Резервные копии CRM удалятся сами через 30 дней.\n\nЧтобы подтвердить, впишите: УДАЛИТЬ');if(w===null)return;if(String(w).trim()!=='УДАЛИТЬ'){alert('Не удалено: нужно вписать слово УДАЛИТЬ');return;}await mutate('contact_erase',{id:x.id,base_revision:x.revision,confirm:'УДАЛИТЬ'});state.lookups=await api({action:'lookups'});return detail(state.type,x.id);}
   if(b.hasAttribute('data-archive')){const x=state.entity;await mutate('archive',{type:state.type,id:x.id,base_revision:x.revision,archived:!x.archivedAt});state.lookups=await api({action:'lookups'});return detail(state.type,x.id);}
   if(b.dataset.complete){const v=state.projectView,x=state.items.find(x=>x.id===b.dataset.complete);b.disabled=true;await mutate('task_transition',{id:x.id,base_revision:x.revision,status:'done'});if(v&&state.projectView===v)return projectWorkspace(v);return list();}
   if(b.dataset.taskStatus)return taskStatusForm(b.dataset.taskStatus);
   if(b.hasAttribute('data-context-task')){if(state.type==='projects')return;const x={ownerId:state.user.id};x[{contacts:'contactId',organizations:'organizationId',deals:'dealId',tasks:'dealId'}[state.type]]=state.type==='tasks'?state.entity.dealId:state.entity.id;if(['tasks','deals'].includes(state.type))x.projectId=state.entity.effectiveProjectId||state.entity.projectId||null;return edit('tasks',x);}
   if(b.hasAttribute('data-merge'))return mergeForm();
   if(b.hasAttribute('data-import'))return importForm();
   if(b.hasAttribute('data-staff-new'))return staffForm();
   if(b.dataset.staffEdit)return staffForm(state.staff.find(x=>x.id===b.dataset.staffEdit));
   if(b.dataset.staffSend)return sendStaffAccess(b.dataset.staffSend,b);
   if(b.dataset.staffReset)return staffForm(state.staff.find(x=>x.id===b.dataset.staffReset),true);
 });});
 async function signOut(all){
  const token=state.token;
  if(!token||token!==currentStaffToken())return;
  if(all&&!confirm('Завершить все ваши сеансы CRM и админки, включая этот?'))return;
  try{await mutate(all?'logout':'logout_current');}catch(err){if(err.status!==401)throw err;}
  if(token!==state.token||token!==currentStaffToken())return;
  clearSession();gate();notice(all?'Вы вышли из CRM и админки на всех устройствах.':'Вы вышли из CRM и админки в этом браузере.');
 }
 document.addEventListener('click', event => {
   const account = $('#identity .crm-header-more[open]');
   if (account && (!account.contains(event.target) || event.target.closest('.crm-header-menu > button'))) account.open = false;
 });
 $('#identity').addEventListener('keydown', event => {
   const account = event.target.closest('.crm-header-more[open]');
   if (event.key !== 'Escape' || !account) return;
   event.preventDefault();
   account.open = false;
   account.querySelector('summary').focus();
 });
 $('#identity').addEventListener('click',e=>guarded(async()=>{
  if(e.target.closest('[data-logout-all]'))return signOut(true);
  if(e.target.closest('[data-logout]'))return signOut(false);
  if(e.target.closest('[data-password]'))passwordForm(false);
  if(e.target.closest('[data-email]'))emailForm(false);
 }));
 dialog.addEventListener('click',e=>{if(e.target.closest('[data-invite-retry]')){guarded(showInviteDraft);return;}const tb=e.target.closest('[data-task-open],[data-task-again],[data-task-retry],[data-task-check]');if(tb){if(tb.dataset.taskOpen){const id=tb.dataset.taskOpen;dialog.close();state.tab='tasks';shell();guarded(()=>detail('tasks',id));}else if(tb.hasAttribute('data-task-again'))guarded(()=>showTaskDraft(true));else if(tb.hasAttribute('data-task-retry'))guarded(()=>showTaskDraft());else guarded(checkTaskDraft);return;}const hb=e.target.closest('[data-orders-email],[data-find-open]');if(hb){dialog.close();if(hb.dataset.findOpen){const id=hb.dataset.findOpen;state.tab='contacts';shell();guarded(()=>detail('contacts',id));}else openOrders(hb.dataset.ordersEmail);return;}if(e.target.closest('[data-dialog-close]')){if(dialog.dataset.forced==='1'){clearSession();gate();}else if(canCloseEditor())dialog.close();}if(e.target.closest('[data-import-preview]'))guarded(()=>importPreview());});
 dialog.addEventListener('cancel',e=>{
   if(dialog.dataset.forced==='1'){e.preventDefault();clearSession();gate();}
   else if(!canCloseEditor())e.preventDefault();
 });
 dialog.addEventListener('close',()=>{state.csvImport=null;state.assignment=null;state.directoryEditor=null;if(state.taskDraft&&!state.taskDraft.err)taskDraftBar();});
 // pack-v750: открыли кнопкой «Найти в CRM» из админки — адрес придёт сообщением; входа нет — поиск после входа.
 if(window.AelitaHandoff)AelitaHandoff.receive('crm_invite',(data,err)=>{state.inviteDraft=data?{...data}:{err};if(state.user&&$('#view'))guarded(showInviteDraft);});
 if(window.AelitaHandoff)AelitaHandoff.receive('crm_task',(data,err)=>{state.taskDraft=data?{...data}:{err};if(state.user&&$('#view'))guarded(()=>showTaskDraft());});
 if(window.AelitaHandoff)AelitaHandoff.receive('crm_find',(email,err)=>{state.find={email,err};if(state.user&&$('#view'))guarded(showFind);});
 async function boot(){
  const job=++bootGeneration,token=state.token,shared=currentStaffToken();
  const current=()=>job===bootGeneration&&token===state.token&&shared===currentStaffToken();
  try{const r=await api({action:'status'});
   if(!current())return;
   if(!r.enabled||!r.configured){connectionProblem(new Error('CRM ещё не включена или не настроена на сервере. Проверьте aelita-crm и CRM_ENABLED.'));return;}
   if(state.token)await guarded(start);else gate();
  }catch(err){if(current())connectionProblem(err);}
 }
 function connectionProblem(err){
  // A transport/configuration failure does not revoke a valid shared login.
  clearSession(false);state.token=currentStaffToken();gate();notice(err.message,true);
  const retry=document.createElement('button');retry.type='button';retry.textContent='Проверить соединение с CRM';
  retry.onclick=async()=>{retry.disabled=true;try{await boot();}finally{if(retry.isConnected)retry.disabled=false;}};
  root.append(retry);
 }
 boot();
})();
