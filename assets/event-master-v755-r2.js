(function(){'use strict';
const $=id=>document.getElementById(id),API='https://api.aelita-production.ru/admin/site-edit';
const crmBridge=window.AelitaCrmShowEvents,params=new URLSearchParams(location.search);
const crmEntry={id:params.get('crmShow')||'',event:params.get('event')||'',opened:false};
const S={events:[],revision:0,announcementRevision:0,announcementPublishing:false,announcementScheduling:false,announcementTermsVersion:0,announcementTickets:false,connectedAnnouncements:[],publishedAnnouncement:false,scheduling:false,id:null,step:0,asset:null,socialAsset:null,social:null,epoch:0,edit:0,review:null,locked:false,busy:false,publishing:false,dirty:false,freeEnabled:false};
const errors={announcement_transition_required:'Это анонс из мастера. Дату можно назначить в карточке анонса. Продажи и регистрация закрыты.',announcement_not_found:'Выберите опубликованный анонс.',ticket_date_required:'Сначала назначьте дату анонса.',paid_ticket_program_required:'Эта команда подключает платные билеты.',ticket_terms_incomplete:'Укажите цену и квоту каждого формата в анонсе и опубликуйте его.',ticket_program_exists:'Билеты уже подключены. Откройте «Показы».',free_online_site_not_ready:'Установите обновление сайта с формой онлайн-записи и повторите проверку макета.',ticket_site_not_ready:'Обновите сайт и страницы доступа из этой версии, затем повторите подключение.',ticket_program_operational_locked:'Цены и квоты закреплены за форматом. Для переноса и отмены откройте «Показы».',announcement_schedule_required:'Для изменения даты, формата или площадки откройте «Изменить расписание».',schedule_confirmation_required:'Подтвердите расписание и условия участия.',online_quota_confirmation_required:'Подтвердите, что платформа и правила допускают онлайн без ограничения.',editor_reload_required:'Обновите страницу мастера и проверьте условия публикации заново.',invalid_nav_file:'Не удалось прочитать текущее меню сайта. Публикация остановлена.',event_exists:'Этот идентификатор или адрес уже используется событием.',item_not_in_revision:'В этой версии события ещё нет.',invalid_revision:'Не удалось открыть эту версию.',event_master_disabled:'Мастер событий ещё не включён на сервере.',editor_not_configured:'Не настроено подключение редактора к репозиторию.',not_authenticated:'Войдите в админку снова.',invalid_field:'Проверьте указанное поле.',invalid_catalog:'Каталог событий изменён вне мастера. Нужна сверка текущего файла.',slug_taken:'Этот адрес страницы уже занят. Выберите другой.',image_missing:'Выберите доступную обложку или загрузите фотографию заново.',linked_page_missing:'Проверьте страницы ведущего, площадки, фильма и цикла: нужны версии RU и EN.',next_event_not_ready:'Этот тип события пока доступен только как черновик. Публикация и регистрация ещё не подключены.',unsupported_mode:'Публикация этого формата ещё не подключена.',operational_fields_locked:'Название, дата, площадка, цена и вместимость опубликованного события зафиксированы. Для переноса и отмены откройте «Показы».',event_in_past:'Укажите будущую дату и время события.',event_exists:'Такое событие уже существует.',catalog_too_large:'Каталог достиг ограничения по объёму. Сократите длинные описания перед публикацией.',content_conflict:'Сайт изменился после загрузки. Черновик сохранён. Обновите каталог, восстановите черновик и снова проверьте макет.',preview_required:'Сначала проверьте свежий макет.',preview_expired:'Проверка устарела. Проверьте макет ещё раз.',publication_unknown:'Ответ на публикацию потерян. Повторите эту же публикацию: мастер проверит, успела ли она сохраниться.',github_unreachable:'Нет ответа от сервера публикации. Проверьте связь и повторите.',github_rejected:'Сервис публикации отклонил запрос. Проверьте настройки репозитория.',github_limited:'Доступ к сервису публикации временно ограничен.',layout_changed:'Структура афиши изменилась. Обновление остановлено, чтобы сохранить текущие правки.',no_change:'Изменений для публикации нет.',bad_image:'Подойдёт изображение JPG, PNG или WebP размером до 20 МБ.',image_too_large:'Не удалось уменьшить изображение. Выберите другой файл.',draft_unavailable:'Не получилось сохранить черновик в этой вкладке. Скачайте его файлом.'};
const fields={title:'em-title',slug:'em-slug',titleEn:'em-title-en',datetime:'em-datetime',durationMinutes:'em-duration',price:'em-price',capacity:'em-capacity',onlineCapacity:'em-online-capacity',accessKind:'em-access-kind',mode:'em-mode',seating:'em-seating',hall:'em-hall',priceTable:'em-price-table',kind:'em-kind',ageRating:'em-age',onlinePrice:'em-online-price',filmPage:'em-film-page',seriesPage:'em-series-page',summary:'em-summary',summaryEn:'em-summary-en',description:'em-description',descriptionEn:'em-description-en',image:'em-image',imageAlt:'em-alt','venue.name':'em-venue','venue.address':'em-address','venue.city':'em-city','venue.confirmed':'em-confirmed','venue.page':'em-venue-page'};
function staffScope(){return window.AelitaStaffSession?.adminScope ? window.AelitaStaffSession.adminScope() : 'legacy';}
const editorScope=staffScope();
function token(){try{return editorScope&&editorScope===staffScope()?localStorage.getItem('aelita_admin_token'):null;}catch{return null;}}
const KEY='aelita_event_master_drafts_v830:'+editorScope;
function setStatus(id,text,bad=false){
 const target=$(id);
 target.textContent=text||'';
 target.className=bad?'em-error':'em-ok';
}
function status(text,bad=false){setStatus('em-status',text,bad);}
function message(e){return (e.code==='managed_page_changed'?'Страница события была изменена отдельно от каталога. Публикация остановлена, чтобы сохранить эти правки.':errors[e.code]||'Не получилось выполнить действие. Повторите после проверки соединения.')+(e.field?' Поле: '+e.field:'');}
function gate(){S.paidStatus?.clear();S.freeOnlinePanel?.clear();if($('em-crm-show'))$('em-crm-show').hidden=true;S.epoch++;S.review=null;$('em-app').hidden=true;$('em-gate').hidden=false;document.querySelectorAll('dialog[open]').forEach(d=>d.close());window.AelitaMobileFiles?.clear();S.paidFlow?.clear();}
async function api(body,epoch=S.epoch) {
 const t=token();
 if(!t){gate();throw{code:'not_authenticated'};}
 // The cover catalogue belongs to the session and is shared by all events.
 const current=()=>token()===t&&(epoch===null?!$('em-app').hidden:epoch===S.epoch);
 let r;
 try {
  r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8',Authorization:'Bearer '+t},cache:'no-store',body:JSON.stringify(body)});
 } catch {
  throw{code:current()?'github_unreachable':'superseded'};
 }
 if(!current())throw{code:'superseded'};
 if(r.status===401){gate();throw{code:'not_authenticated'};}
 let d;
 try{d=await r.json();}catch{throw{code:current()?'github_unreachable':'superseded'};}
 if(!current())throw{code:'superseded'};
 if(!r.ok||d.error)throw{code:d.error||'event_master_failed',field:d.field};
 return d;
}
function freshId(){return 'evt-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');}
function optionalNumber(id){const value=$(id).value;return value===''?null:Number(value);}
function currentAnnouncement(){return S.events.find(x=>x.id===S.id&&x.stage==='announcement');}
const freeOnlineRoot = $('em-free-online');
if (freeOnlineRoot) S.freeOnlinePanel = window.AelitaFreeOnlineMaster?.mount(freeOnlineRoot, {
  api,
  selection() {
    const event = S.freeOnlineControl && $('em-select').value === S.id && currentAnnouncement();
    return event ? {id: event.id, epoch: S.epoch, relevant: event.mode === 'online' && event.accessKind === 'free'} : null;
  },
  isCurrent: epoch => epoch === S.epoch && $('em-select').value === S.id && !!token(),
});

// ADDON-v880-STAGED: read-only; requires the existing authenticated api().
const paidStatusRoot = $('em-paid-readonly');
if (paidStatusRoot && window.AelitaPaidStatusReadOnly) {
  S.paidStatus = window.AelitaPaidStatusReadOnly.mount(paidStatusRoot, {
    api,
    selection() {const id=$('em-select').value;return {id,epoch:S.epoch};},
    isCurrent(sel) {return sel.epoch===S.epoch && $('em-select').value===sel.id && !!token();}
  });
  $('em-select').addEventListener('change', () => S.paidStatus.clear());
}

// v928: current-session journal contains technical commands only, never credentials.
let paidFlowScope=null;
const paidFlowRoot=$('em-paid-workflow');
if(paidFlowRoot&&window.AelitaPaidTransition){
 let journal;try{journal=window.sessionStorage;}catch(_){}
 S.paidFlow=window.AelitaPaidTransition.mount(paidFlowRoot,{
  api,journal,
  context(){
   const id=$('em-select').value,event=S.events.find(e=>e.id===id);
   return paidFlowScope&&id===S.id&&!$('em-app').hidden&&event&&event.mode==='offline'&&event.accessKind==='paid'&&S.connectedAnnouncements.includes(id)?{id,scope:paidFlowScope,epoch:S.epoch,title:event.title}:null;
  },
  isCurrent(c){return c.scope===paidFlowScope&&c.epoch===S.epoch&&c.id===S.id&&$('em-select').value===c.id&&!$('em-app').hidden&&!!token();},
  onChange(s){if(paidStatusRoot)paidStatusRoot.hidden=!!s.context;S.paidFlowBusy=s.busy;
   if(!s.context||s.snapshot)S.paidFlowSnapshot=s;S.paidNotices?.syncIfChanged();}
 });
 const noticeRoot=$('em-paid-notices');
 if(noticeRoot&&window.AelitaPaidNotices)S.paidNotices=window.AelitaPaidNotices.mount(noticeRoot,{
  api,journal,
  context(){const s=S.paidFlowSnapshot,p=s?.snapshot?.paid;return s?.context&&p?.state==='active'?{...s.context,operationId:p.operationId}:null;},
  isCurrent(c){return c.scope===paidFlowScope&&c.epoch===S.epoch&&c.id===S.id&&$('em-select').value===c.id&&!$('em-app').hidden&&!!token();},
  onChange(s){S.paidNoticeBusy=s.busy;}
 });
 const capturedToken=token();
 if(capturedToken&&window.crypto?.subtle){
  window.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([editorScope,capturedToken]))).then(bytes=>{
   if(token()!==capturedToken)return;
   paidFlowScope=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');S.paidFlow.sync();
  }).catch(()=>{});
 }
 $('em-select').addEventListener('change',()=>S.paidFlow.clear());
 window.addEventListener('beforeunload',event=>{if(S.paidFlowBusy||S.paidNoticeBusy){event.preventDefault();event.returnValue='';}});
}

function savedOnlineQuota(event){
 if(event?.mode==='online')return event.capacity;
 return event?.mode==='hybrid'?event.onlineCapacity:null;
}
const scheduleFields=['em-datetime','em-duration','em-mode','em-venue','em-address','em-city'];
function collect(){
 const mode=$('em-mode').value,hybrid=mode==='hybrid',free=$('em-access-kind').value==='free';
 const announcement=$('em-stage').value==='announcement',standaloneOnline=mode==='online'&&S.announcementTermsVersion===1;
 let onlineCapacity=optionalNumber('em-online-capacity');
 if(announcement&&S.announcementTermsVersion===1&&(hybrid||standaloneOnline)){
  const quota=$('em-online-quota').value;
  if(quota!=='limited')onlineCapacity=quota==='unlimited'?'unlimited':null;
 }
 const onlinePrice=free?null:optionalNumber('em-online-price');
 const date=$('em-datetime').value;
 const datetime=announcement&&!S.scheduling?currentAnnouncement()?.datetime??null:date?date.slice(0,16)+':00+03:00':null;
 return {
  id:S.id,slug:$('em-slug').value.trim(),title:$('em-title').value,titleEn:$('em-title-en').value,
  summary:$('em-summary').value,summaryEn:$('em-summary-en').value,description:$('em-description').value,descriptionEn:$('em-description-en').value,datetime,
  ...(announcement?{stage:'announcement',filmPage:$('em-film-page').value.trim(),seriesPage:$('em-series-page').value.trim(),
   ...(datetime?{scheduleConfirmed:!S.scheduling||$('em-schedule-confirmed').checked}:{})}:{}),
  durationMinutes:Number($('em-duration').value),price:free?0:standaloneOnline?onlinePrice:optionalNumber('em-price'),
  capacity:standaloneOnline?onlineCapacity:optionalNumber('em-capacity'),
  onlineCapacity:hybrid?onlineCapacity:null,onlinePrice:hybrid?onlinePrice:null,
  accessKind:$('em-access-kind').value,kind:$('em-kind').value,ageRating:$('em-age').value,mode,
  ...($('em-seating').value==='assigned'&&!free&&mode==='offline'?{seating:'assigned',hall:$('em-hall').value,priceTable:$('em-price-table').value}:{}),
  venue:{name:$('em-venue').value,address:$('em-address').value,city:$('em-city').value,confirmed:$('em-confirmed').value,page:$('em-venue-page').value},
  host:{name:$('em-host').value,page:$('em-host-page').value},
  image:$('em-image').value,imageAlt:$('em-alt').value,...(S.social?.get()?{social:S.social.get()}:{})
 };
}
function readDrafts(){const raw=sessionStorage.getItem(KEY);if(!raw)return{};const x=JSON.parse(raw);if(!x||typeof x!=='object'||Array.isArray(x))throw Error('bad_drafts');return x;}
function listDrafts(){try{const val=$('em-drafts').value,items=readDrafts();$('em-drafts').replaceChildren(new Option('Выберите черновик',''));Object.entries(items).sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at))).forEach(([id,d])=>{$('em-drafts').add(new Option((d.event?.title||'Новое событие')+(id.includes(':backup:')?' · запасная копия':'')+' · '+new Date(d.at).toLocaleString('ru-RU'),id));});$('em-drafts').value=items[val]?val:'';}catch{status(errors.draft_unavailable,true);}}
function draft(){
 const event=collect();
 if(S.scheduling)delete event.scheduleConfirmed;
 return {schema:'aelita.event-draft/v1',revision:event.stage==='announcement'?S.announcementRevision:S.revision,event,
  assets:S.asset?[S.asset]:[],socialAsset:S.socialAsset,...(S.scheduling?{scheduleEditing:true}:{}),
  ...(event.stage==='announcement'&&S.announcementTermsVersion===1?{termsVersion:1}:{})};
}
function saveDraft(){if(!S.id||!S.dirty||!token())return true;try{const items=readDrafts();items[S.id]={...draft(),at:new Date().toISOString()};sessionStorage.setItem(KEY,JSON.stringify(items));$('em-save-state').textContent='Черновик сохранён в этой вкладке · '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});listDrafts();return true;}catch{status(errors.draft_unavailable,true);return false;}}
function backupCurrentDraft(){if(!S.dirty)return true;if(!saveDraft())return false;try{const items=readDrafts();if(items[S.id])items[S.id+':backup:'+Date.now()+':'+Math.random().toString(36).slice(2)]=items[S.id];sessionStorage.setItem(KEY,JSON.stringify(items));listDrafts();return true;}catch{status(errors.draft_unavailable,true);return false;}}
function invalidate(){S.dirty=true;S.edit++;S.review=null;$('em-publish').disabled=true;$('em-result').hidden=true;saveDraft();}
function imagePreview(){const v=$('em-image').value,src=v.startsWith('asset:')&&S.asset?'data:'+S.asset.type+';base64,'+S.asset.data:/^\/images\/[A-Za-z0-9_./-]+\.(jpg|jpeg|png|webp)$/i.test(v)?v:'';$('em-image-preview').hidden=!src;$('em-image-preview').src=src||'';photoForm.refresh();imageQuality?.update();}
function ensureOption(id,value,label){if(!value)return;if(!Array.from($(id).options).some(o=>o.value===value))$(id).add(new Option(label||value,value));}
function showStep(n){S.step=Math.max(0,Math.min(2,n));document.querySelectorAll('[data-panel]').forEach(el=>el.hidden=Number(el.dataset.panel)!==S.step);document.querySelectorAll('[data-step]').forEach(el=>{if(Number(el.dataset.step)===S.step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});$('em-prev').disabled=S.step===0;$('em-next').hidden=S.step===2;$('em-check').hidden=S.step!==2;}
// pack-v758: места по схеме зала — цена «от» и вместимость берутся из схемы и ценовых поясов кассы.
const ZONES={'Синий зал':{seats:496,drama:[[1,3,3500],[4,6,2800],[7,9,2200],[10,12,1600],[13,15,1000]],plastic:[[1,3,2500],[4,6,2000],[7,9,1500],[10,12,1200],[13,15,1000]]},'Красный зал':{seats:168,drama:[[1,3,3500],[4,6,2500],[7,9,1800],[10,12,1000]],plastic:[[1,3,2500],[4,6,2000],[7,9,1500],[10,12,1000]]}};
function updateSeating(){const free=$('em-access-kind').value==='free',offline=$('em-mode').value==='offline';const allowed=!free&&offline&&$('em-stage').value!=='announcement';$('em-seating-fields').hidden=!allowed;if(!allowed)$('em-seating').value='general';const on=$('em-seating').value==='assigned';$('em-hall-wrap').hidden=!on;$('em-price-table-wrap').hidden=!on;$('em-zones').hidden=!on;if(on){const z=ZONES[$('em-hall').value],t=z[$('em-price-table').value];$('em-capacity').value=z.seats;$('em-price').value=Math.min(...t.map(x=>x[2]));$('em-zones').textContent='Цены по рядам: '+t.map(x=>'ряды '+x[0]+'–'+x[1]+' — '+x[2].toLocaleString('ru-RU')+' ₽').join('; ')+'. Вместимость '+z.seats+' мест. Покупатель выбирает место на схеме, цену считает касса.';}$('em-capacity').readOnly=on;$('em-price').readOnly=on;}
function updateDraftMode(){
 const mode=$('em-mode').value,free=$('em-access-kind').value==='free',online=mode==='online',hybrid=mode==='hybrid';
 const announcement=!S.locked&&$('em-stage').value==='announcement';
 const published=currentAnnouncement(), scheduled=!!published?.datetime;
 const connected=S.connectedAnnouncements.includes(S.id);
 const canSchedule=announcement&&!!published&&S.announcementScheduling&&!connected;
 const scheduling=canSchedule&&S.scheduling;
 const standaloneOnline=online&&S.announcementTermsVersion===1;
 const separateOnline=hybrid||standaloneOnline;
 const quotaPolicy=announcement&&S.announcementTermsVersion===1&&separateOnline;
 const quota=$('em-online-quota').value;
 $('em-stage').disabled=S.locked||S.publishedAnnouncement;
 $('em-stage-wrap').hidden=!!published;
 $('em-slug').disabled=S.locked||S.publishedAnnouncement;
 $('em-announcement-status').textContent=!announcement?'':connected
  ?'Билеты подключены. Продажей и переносом каждого формата можно управлять в разделе «Показы».':scheduling
  ?'Укажите расписание и подтвердите условия на шаге «Место и билеты». Продажи и регистрация останутся закрытыми.'
  :scheduled?'Дата назначена. Продажи и регистрация закрыты.'
  :S.announcementPublishing?'Дата уточняется. Продажи и регистрация закрыты.':'Для анонса доступен черновой макет.';
 $('em-schedule-start').hidden=!canSchedule;
 $('em-schedule-start').textContent=scheduling?'Отложить работу с датой':scheduled?'Изменить расписание':'Назначить дату';
 $('em-connect-tickets').hidden=!S.announcementTickets||!scheduled||connected||scheduling||published.accessKind!=='paid';
 $('em-connected-shows').hidden=!connected;
 ['em-title-en','em-summary-en','em-description-en'].forEach(id=>$(id).required=announcement&&S.announcementPublishing);
 $('em-english-label').textContent=announcement&&S.announcementPublishing?'English · нужен для публикации анонса':'English · необязательно';
 $('em-english-note').textContent=announcement&&S.announcementPublishing?'Для публикации анонса заполните название и оба описания на английском. Перед публикацией проверьте обе версии.':'Если перевод не заполнен, английская страница покажет исходный текст. Автоматического перевода нет.';
 updateSeating();
 $('em-date-wrap').hidden=announcement&&!scheduled&&!scheduling;
 scheduleFields.slice(1).forEach(id=>$(id).disabled=S.locked||(scheduled&&!scheduling));
 $('em-datetime').disabled=S.locked||(announcement&&!scheduling);
 $('em-datetime').required=!announcement||scheduling;
 $('em-venue-fields').hidden=online;
 $('em-confirmed-wrap').hidden=announcement;
 ['em-venue','em-address','em-city'].forEach(id=>$(id).required=!online&&(!announcement||scheduling));
 $('em-confirmed').required=!online&&!announcement;
 $('em-schedule-confirmation').hidden=!scheduling;
 $('em-schedule-confirmed').required=scheduling;
 $('em-schedule-confirmed').disabled=!scheduling;
 $('em-schedule-confirmation-text').textContent=online?'Дата, время и онлайн-формат подтверждены':'Дата, время, формат и площадка подтверждены';
 $('em-price-wrap').hidden=standaloneOnline;
 $('em-capacity-wrap').hidden=standaloneOnline;
 $('em-price-label').textContent=hybrid?'Цена очного билета, ₽':'Цена одного билета, ₽';
 $('em-price').disabled=S.locked||connected||free||standaloneOnline;
 $('em-price').required=!free&&!announcement&&!standaloneOnline;
 $('em-capacity').disabled=S.locked||connected||standaloneOnline;
 $('em-capacity').required=!announcement&&!standaloneOnline;
 $('em-online-quota-wrap').hidden=!quotaPolicy;
 $('em-online-quota').disabled=!quotaPolicy||connected;
 const showOnlineCapacity=separateOnline&&(!quotaPolicy||quota==='limited');
 $('em-online-capacity-wrap').hidden=!showOnlineCapacity;
 $('em-online-capacity').disabled=S.locked||connected||!showOnlineCapacity;
 $('em-online-capacity').required=showOnlineCapacity&&(!announcement||quotaPolicy);
 $('em-online-price-wrap').hidden=!separateOnline||free;
 $('em-online-price').disabled=S.locked||connected||!separateOnline||free;
 $('em-online-price').required=separateOnline&&!free&&!announcement;
 const confirmUnlimited=quotaPolicy&&quota==='unlimited'&&savedOnlineQuota(published)!=='unlimited';
 $('em-online-confirmation').hidden=!confirmUnlimited;
 $('em-online-confirmed').disabled=!confirmUnlimited;
 $('em-online-confirmed').required=confirmUnlimited;
 if(!confirmUnlimited)$('em-online-confirmed').checked=false;
 ['em-title','em-title-en','em-access-kind','em-kind','em-age'].forEach(id=>$(id).disabled=S.locked||connected);
 $('em-announcement-links').hidden=!announcement;
 $('em-capacity-label').textContent=online?'Лимит онлайн-участников':hybrid?'Лимит очных участников':'Общая вместимость';
 $('em-check').textContent=scheduling?'Проверить дату к публикации':announcement&&S.announcementPublishing?'Проверить анонс к публикации':announcement||mode!=='offline'||(free&&!S.freeEnabled)?'Проверить черновой макет':'Проверить и опубликовать';
}
function fill(e,asset=null,socialAsset=null,scheduleEditing=false){
 S.epoch++;S.uploading=0;S.busy=false;S.id=e.id||freshId();S.asset=asset;S.socialAsset=socialAsset;S.social=null;S.review=null;S.dirty=false;
 const published=currentAnnouncement();
 S.publishedAnnouncement=!!published;
 const connected=S.connectedAnnouncements.includes(S.id);
 S.scheduling=!!published&&S.announcementScheduling&&scheduleEditing&&!connected;
 S.locked=S.events.some(x=>x.id===S.id&&x.stage!=='announcement');
 if(published){
  e={...e,stage:'announcement',slug:published.slug};
  if(connected){
   for(const key of ['title','titleEn','kind','ageRating','accessKind','price','capacity','onlinePrice','onlineCapacity'])e[key]=published[key];
  }
  if(!S.scheduling)e.datetime=published.datetime;
  if(published.datetime&&!S.scheduling){
   if(e.mode!==published.mode){
    e.price=published.price;e.capacity=published.capacity;
    e.onlinePrice=published.onlinePrice;e.onlineCapacity=published.onlineCapacity;
   }
   e.mode=published.mode;e.durationMinutes=published.durationMinutes;
   e.venue={...published.venue,page:e.venue?.page??published.venue?.page};
  }
 }
 if(e.stage==='announcement'&&e.mode==='online')e={...e,venue:{}};
 $('em-form').reset();$('em-schedule-confirmed').checked=false;$('em-online-confirmed').checked=false;
 for(const [key,id] of Object.entries(fields)){const value=key.split('.').reduce((v,k)=>v?.[k],e);if(id==='em-image'||id==='em-venue-page')ensureOption(id,value);$(id).value=key==='datetime'?String(value||'').slice(0,16):value??'';}
 const quota=savedOnlineQuota(e);
 $('em-online-quota').value=quota==='unlimited'?'unlimited':quota==null?'pending':'limited';
 if(quota==='unlimited')$('em-online-capacity').value='';
 if(S.announcementTermsVersion===1&&e.mode==='online'){
  $('em-online-price').value=e.accessKind==='free'?'':e.price??'';
  $('em-online-capacity').value=Number.isInteger(quota)?quota:'';
  $('em-price').value='';
  $('em-capacity').value='';
 }
 $('em-summary-en').value=e.summaryEn||'';$('em-description-en').value=e.descriptionEn||'';$('em-host').value=e.host?.name||'';ensureOption('em-host-page',e.host?.page);$('em-host-page').value=e.host?.page||'';$('em-duration').value=e.durationMinutes||90;$('em-kind').value=e.kind||'talk';$('em-age').value=e.ageRating||'18+';$('em-access-kind').value=e.accessKind||'paid';$('em-mode').value=e.mode||'offline';$('em-stage').value=e.stage==='announcement'?'announcement':'dated';$('em-seating').value=e.seating||'general';$('em-hall').value=e.hall||'Синий зал';$('em-price-table').value=e.priceTable||'drama';
 $('em-directory-link').href='/admin/directory/'+(S.locked?'?event='+encodeURIComponent(S.id):'');document.querySelectorAll('[data-lock]').forEach(el=>el.disabled=S.locked);updateDraftMode();$('em-locked').hidden=!S.locked;$('em-form').hidden=false;$('em-result').hidden=true;$('em-publish').disabled=true;$('em-select').value=S.locked||S.publishedAnnouncement?S.id:'';imagePreview();mountSocial(e.social);showStep(0);$('em-save-state').textContent='Сохранённые данные. Изменения не внесены.';listDrafts();showCrmLink();S.freeOnlinePanel?.sync();S.paidFlow?.sync();}
async function load(){saveDraft();S.epoch++;S.freeOnlinePanel?.clear();const epoch=S.epoch;setStatus('em-catalog-status','Загружаем события…');try{const d=await api({action:'event_list'},epoch);S.events=[...d.events,...(d.announcements||[])];S.announcementRevision=d.announcementRevision||0;S.announcementPublishing=d.announcementPublishing===true;S.announcementScheduling=d.announcementScheduling===true;S.announcementTermsVersion=d.announcementTermsVersion===1?1:0;S.announcementTickets=d.announcementTickets===true;S.freeOnlineControl=d.freeOnlineControl===true;S.connectedAnnouncements=d.connectedAnnouncements||[];S.scheduling=S.scheduling&&S.announcementScheduling&&!S.connectedAnnouncements.includes(S.id);S.freeEnabled=d.freeAvailable===true;$('em-free-status').textContent=S.freeEnabled?'Бесплатная очная регистрация включена. Публикация анонса оставит запись закрытой.':'Бесплатная регистрация пока выключена: доступны черновик и макет.';if(S.id)updateDraftMode();S.revision=d.revision;$('em-select').replaceChildren(new Option('Выберите событие',''));S.events.forEach(e=>$('em-select').add(new Option((e.stage==='announcement'?(e.datetime?'Дата назначена · ':'Анонс · '):'')+e.title,e.id)));$('em-legacy').replaceChildren();d.legacy.forEach(e=>{const li=document.createElement('li');li.textContent=e.title;$('em-legacy').append(li);});const pages=d.pages||[];for(const [id,kind] of [['em-host-page','person'],['em-venue-page','venue']]){const old=$(id).value;$(id).replaceChildren(new Option('Без ссылки',''));pages.filter(x=>x.kind===kind).forEach(p=>$(id).add(new Option(p.title,'/'+p.page+'/')));ensureOption(id,old);$(id).value=old;}
 $('em-venues').replaceChildren();(d.venues||[]).forEach(v=>$('em-venues').append(new Option(v.name,v.name)));S.venues=d.venues||[];listDrafts();setStatus('em-catalog-status',S.events.length?'':'В каталоге мастера пока нет событий.');if(S.id&&S.events.some(e=>e.id===S.id))$('em-select').value=S.id;S.freeOnlinePanel?.sync();S.paidFlow?.sync();await openCrmEntry();
 }catch(e){if(e.code!=='superseded')setStatus('em-catalog-status',message(e),true);}}
async function loadCovers() {
 setStatus('em-cover-status','Загружаем обложки…');
 try {
  const data=await api({action:'editor_assets'},null);
  const images=data.images.filter(path=>/^\/images\/[A-Za-z0-9_./-]+\.(jpg|jpeg|png|webp)$/i.test(path));
  for (const path of images) ensureOption('em-image',path);
  setStatus('em-cover-status',images.length?'':'В каталоге обложек пока нет изображений.');
 } catch (error) {
  if (error.code==='superseded'||$('em-app').hidden) return;
  const detail=error.code==='editor_disabled'
   ? 'Каталог обложек отключён вместе с редактором страниц.'
   : 'Не удалось загрузить каталог обложек. Повторите обновление каталога.';
  setStatus('em-cover-status',detail,true);
 }
}
async function refreshCatalogs() {
 const button=$('em-refresh');
 if (button.disabled) return;
 if (!token()) { gate(); return; }
 button.disabled=true;
 try {
  await Promise.all([load(),loadCovers()]);
 } finally {
  button.disabled=false;
 }
}
function showCrmLink(){
 const panel=$('em-crm-show');if(!panel||!crmBridge)return;
 panel.replaceChildren();panel.hidden=true;if(S.publishedAnnouncement||$('em-stage').value==='announcement')return;
 const eventId=S.id;
 if(crmEntry.event===eventId&&crmBridge.showPattern.test(crmEntry.id)){
  panel.hidden=false;
  const link=document.createElement('a');link.href=crmBridge.crmUrl(crmEntry.id);link.textContent='Открыть показ в CRM';
  panel.append(link);
  if(S.locked){
   const check=document.createElement('button');check.type='button';check.textContent='Проверить связь с опубликованным событием';
   check.onclick=()=>reconcileCrmDraft(eventId);panel.append(check);
  }
  return;
 }
 if(S.locked){
  panel.hidden=false;crmBridge.reverse(panel,'tickets:'+eventId,()=>S.id===eventId&&!!token());
 }
}
async function reconcileCrmDraft(eventId){
 if(!crmBridge||crmEntry.event!==eventId||!crmBridge.showPattern.test(crmEntry.id)||S.id!==eventId)return;
 const panel=$('em-crm-show'),label=document.createElement('p');panel.append(label);label.textContent='Проверяем публикацию и связь с CRM…';
 try{
  const existing=await crmBridge.staffApi({action:'show_event_lookup',sourceRef:'tickets:'+eventId});
  if(existing.id===crmEntry.id){label.textContent='Связь с показом сохранена.';return;}
  const {revision}=await crmBridge.staffApi({action:'show_event_draft_get',id:crmEntry.id,eventId});
  await crmBridge.staffApi({action:'show_event_draft_reconcile',id:crmEntry.id,base_revision:revision,request_id:crmBridge.requestId()});
  if(S.id===eventId)label.textContent='Связь с показом сохранена.';
 }catch(err){if(S.id===eventId)label.textContent=err.message+' Проверку также можно повторить из карточки показа.';}
}
async function openCrmEntry(){
 if(!crmBridge||crmEntry.opened||!crmBridge.masterPattern.test(crmEntry.event))return;
 const published=S.events.find(x=>x.id===crmEntry.event);
 if(published){crmEntry.opened=true;fill(published);if(crmBridge.showPattern.test(crmEntry.id))void reconcileCrmDraft(published.id);return;}
 if(!crmBridge.showPattern.test(crmEntry.id))return;
 const epoch=S.epoch;
 try{
  const {draft}=await crmBridge.staffApi({action:'show_event_draft_get',id:crmEntry.id,eventId:crmEntry.event});
  if(S.epoch!==epoch||!token())return;
  crmEntry.opened=true;
  const saved=readDrafts()[draft.eventId];
  if(saved)fill(saved.event,saved.assets?.[0],saved.socialAsset);
  else{
   const datetime=draft.datetime?new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(draft.datetime)).replace(' ','T'):'';
   fill({id:draft.eventId,title:draft.title,datetime,durationMinutes:draft.durationMinutes||90,kind:'show',venue:{name:draft.venueName,city:draft.city}});
  }
  S.dirty=true;saveDraft();
  status('Черновик из CRM открыт. Проверьте время, место и остальные поля перед предпросмотром.');
 }catch(err){if(S.epoch===epoch)status(err.message,true);}
}
function mountSocial(value){const holder=$('em-social-editor');holder.replaceChildren();const epoch=S.epoch;S.social=window.AelitaContentMedia.mountSocial(holder,value,{api,progress:status,isCurrent:()=>epoch===S.epoch&&!!token(),imageSource:value=>{const a=S.socialAsset;return value?.startsWith('asset:')&&a?'data:'+a.type+';base64,'+a.data:value;},onChange:invalidate,busy:delta=>{if(epoch!==S.epoch)return;S.uploading=Math.max(0,(S.uploading||0)+delta);S.busy=S.uploading>0;$('em-check').disabled=S.busy;},onPhoto:async(file,current)=>{const asset=await compress(file);if(!current())throw{code:'superseded'};asset.hash=await window.AelitaMediaOriginals.digest(Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)));await window.AelitaMediaOriginals.save(file,asset,api,status,current);if(!current())throw{code:'superseded'};S.socialAsset=asset;return'asset:'+asset.hash;},onError:e=>status(message(e),true)});}
function validate(){for(const el of $('em-form').querySelectorAll('[required]')){if(!el.disabled&&!el.checkValidity()){const panel=el.closest('[data-panel]');if(panel)showStep(Number(panel.dataset.panel));const details=el.closest('details');if(details)details.open=true;el.focus();el.reportValidity();return false;}}if(!$('em-image').value){showStep(2);$('em-image').focus();status('Выберите обложку события.',true);return false;}return true;}
async function review(kind){
 const ticketing=kind==='tickets';
 if(S.busy||S.publishing)return;
 if(ticketing&&S.dirty){status('Сначала опубликуйте изменения анонса. Касса возьмёт условия из сохранённой версии.',true);return;}
 if(!ticketing&&!validate())return;
 S.busy=true;$('em-check').disabled=true;saveDraft();status('Собираем макет…');
 const item=collect(),announcement=item.stage==='announcement',publishAnnouncement=announcement&&S.announcementPublishing;
 const scheduling=publishAnnouncement&&S.announcementScheduling&&S.scheduling;
 const next=!publishAnnouncement&&(announcement||item.mode!=='offline'||(item.accessKind==='free'&&!S.freeEnabled));
 const action=scheduling?'event_announcement_schedule_preview':publishAnnouncement?'event_announcement_preview':next?'event_next_preview':'event_preview';
 const terms=publishAnnouncement&&S.announcementTermsVersion===1
  ?{termsVersion:1,unlimitedOnlineConfirmed:$('em-online-confirmed').checked}: {};
 const payload=ticketing?{action:'event_ticket_preview',id:S.id,revision:S.announcementRevision}
  :{action,revision:publishAnnouncement?S.announcementRevision:S.revision,event:item,mediaReviewVersion:1,...terms,
  assets:[...new Map([S.asset,item.social?.image?.startsWith('asset:')?S.socialAsset:null].filter(Boolean).map(a=>[a.hash||a.data,a])).values()]};
 const edit=S.edit,epoch=S.epoch;
 try{
  const d=await api(payload,epoch);if(edit!==S.edit)throw{code:'superseded'};
  S.review={data:d,payload,epoch,edit};
  $('em-review-note').textContent=d.previewOnly?'Черновой макет можно сохранить в этой вкладке или скачать файлом.'
   :d.ticketing?'Касса получит отдельный показ для каждого формата. Продажи открываются в разделе «Показы».'
   :d.schedule?'Расписание обновится на страницах RU/EN, на главной и в афише. Продажи и регистрация останутся закрытыми.'
   :d.connected?'Текст и обложка обновятся на страницах RU/EN. Продажей управляет раздел «Показы».'
   :d.announcement?'Обновляются страницы RU/EN, карточки главной и афиши и карта сайта. Продажи и регистрация закрыты.'
   :d.isNew?(item.accessKind==='free'?'Новая страница и карточки афиши. После публикации регистрация останется закрытой.':'Новая страница и карточки афиши. После публикации продажа останется закрытой.'):'Обновление описания и обложки. Действующее состояние продаж сохраняется.';
  $('em-review-schedule').hidden=!d.schedule;
  $('em-review-schedule').textContent=d.schedule?'Было — '+(d.schedule.previousLabel||'дата уточняется')+'. Будет — '+d.schedule.label+'.':'';
  renderParticipation(d.participation);
  $('em-publish').textContent=d.ticketing?'Подключить билеты':d.schedule?'Подтвердить и опубликовать дату':'Опубликовать анонс';
  $('em-before').disabled=!d.before;$('em-after-en').hidden=!d.afterEn;$('em-frame').srcdoc=d.after;$('em-affected').replaceChildren();
  (d.affected||[]).forEach(p=>{const li=document.createElement('li');li.textContent=p;$('em-affected').append(li);});
  if(d.previewOnly){const li=document.createElement('li');li.textContent='Изменения на сайте пока не вносятся.';$('em-affected').append(li);}
  $('em-publish-status').textContent='';$('em-publish').hidden=!!d.previewOnly;$('em-publish').disabled=!!d.previewOnly;
  $('em-review').showModal();status(d.previewOnly?'Черновой макет готов.':'Макет готов к проверке.');
 }catch(e){
  if(e.code!=='superseded'){
   status(message(e),true);
   const confirmations={scheduleConfirmed:'em-schedule-confirmed',unlimitedOnlineConfirmed:'em-online-confirmed'};
   const onlineFields=item.mode==='online'&&S.announcementTermsVersion===1?{capacity:'em-online-capacity',price:'em-online-price'}:{};
   const el=$(confirmations[e.field]||onlineFields[e.field]||fields[e.field]);
   if(el){const panel=el.closest('[data-panel]');if(panel)showStep(Number(panel.dataset.panel));el.focus();}
  }
 }
 finally{S.busy=false;$('em-check').disabled=false;}
}
async function publish(){
 const r=S.review;if(!r||r.data.previewOnly||r.epoch!==S.epoch||r.edit!==S.edit||S.publishing)return;
 S.publishing=true;$('em-publish').disabled=true;$('em-close-review').disabled=true;$('em-publish-status').textContent='Сохраняем событие и связанные материалы…';
 const scheduling=r.payload.action==='event_announcement_schedule_preview';
 const action=r.data.ticketing?'event_ticket_publish':scheduling?'event_announcement_schedule_publish':r.data.announcement?'event_announcement_publish':'event_publish';
 try{
  const d=await api({...r.payload,action,previewToken:r.data.previewToken},r.epoch);
  S.review=null;if(d.announcement)S.announcementRevision=d.revision;else S.revision=d.revision;
  if(d.ticketing&&!S.connectedAnnouncements.includes(d.event.id))S.connectedAnnouncements.push(d.event.id);
  const local={...d.event},i=S.events.findIndex(x=>x.id===local.id);if(i===-1)S.events.push(local);else S.events[i]=local;
  const label=(d.announcement?(local.datetime?'Дата назначена · ':'Анонс · '):'')+local.title;
  const option=Array.from($('em-select').options).find(o=>o.value===local.id);
  if(option)option.textContent=label;else ensureOption('em-select',local.id,label);
  fill(local);
  try{const items=readDrafts();delete items[local.id];sessionStorage.setItem(KEY,JSON.stringify(items));listDrafts();}catch{}
  $('em-save-state').textContent='Опубликованная версия сохранена';$('em-result-page').href=d.pageURL;
  $('em-directory-link').href='/admin/directory/'+(d.announcement?'':'?event='+encodeURIComponent(local.id));
  $('em-result-next').textContent=d.ticketing?'Откройте «Показы» после сборки сайта. У онлайн-варианта можно сохранить закрытую ссылку Телемоста, затем отдельно открыть продажу.':d.connected?'Продажей можно управлять в разделе «Показы».':d.announcement?(local.datetime?'Дата назначена. Продажи и регистрация закрыты.':'Анонс опубликован отдельно от билетов. Когда согласуете расписание, нажмите «Назначить дату».'):'Затем перейдите в «Показы», выберите событие и откройте продажу или регистрацию. Название нужно подтвердить отдельно.';
  $('em-result-shows').hidden=!!d.announcement&&!d.ticketing&&!d.connected;$('em-result').hidden=false;$('em-review').close();
  status(d.alreadyPublished?'Публикация уже была сохранена. Дождитесь сборки сайта.':scheduling?'Расписание сохранено. Проверьте обе версии страницы и афишу после сборки сайта.':d.announcement?'Анонс сохранён. Проверьте обе версии страницы и афишу после сборки сайта.':'Событие сохранено. Проверьте страницу после сборки сайта.');
  $('em-result').scrollIntoView({block:'start',behavior:'smooth'});if(!d.announcement)void reconcileCrmDraft(local.id);
 }catch(e){if(e.code!=='superseded'){$('em-publish-status').textContent=message(e);if(['content_conflict','preview_required','preview_expired','event_in_past'].includes(e.code)){S.review=null;}else if(S.review===r)$('em-publish').disabled=false;}}
 finally{S.publishing=false;$('em-close-review').disabled=false;}
}

function renderParticipation(plan){
 const list=$('em-review-terms');
 list.replaceChildren();
 list.hidden=!plan;
 if(!plan)return;
 function describe(row){
  if(!row)return 'формат отсутствует';
  const price=row.price.kind==='fixed'?row.price.amount.toLocaleString('ru-RU')+' ₽'
   :row.price.kind==='free'?'бесплатно':'цена уточняется';
  const quota=row.quota.kind==='limited'?'квота '+row.quota.limit.toLocaleString('ru-RU')
   :row.quota.kind==='unlimited'?'квота без ограничения':'квота уточняется';
  return price+' · '+quota;
 }
 for(const [format,label] of [['offline','Очно'],['online','Онлайн']]){
  const previous=plan.before.find(row=>row.format===format),next=plan.after.find(row=>row.format===format);
  if(!previous&&!next)continue;
  const row=document.createElement('li'),before=describe(previous),after=describe(next);
  row.textContent=label+' · '+(plan.before.length&&before!==after?before+' → '+after:after);
  list.append(row);
 }
}

async function compress(file){if(!file||file.size>20*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw{code:'bad_image'};const url=URL.createObjectURL(file);try{const img=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej({code:'bad_image'});im.src=url;});if(img.width*img.height>80000000)throw{code:'bad_image'};let side=1800,q=.86,blob;for(let j=0;j<8;j++){const c=document.createElement('canvas'),k=Math.min(1,side/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(blob&&blob.size<=512*1024)break;side=Math.floor(side*.78);q=Math.max(.55,q-.08);}if(!blob||blob.size>512*1024)throw{code:'image_too_large'};const bytes=new Uint8Array(await blob.arrayBuffer());let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));return{type:blob.type,data:btoa(raw)};}finally{URL.revokeObjectURL(url);}}
function resetOnlineConfirmation(){
 $('em-online-confirmed').checked=false;
 updateDraftMode();
}

$('em-new').onclick=()=>{if(S.busy||!saveDraft())return;fill({id:freshId(),kind:'talk',ageRating:'18+',durationMinutes:90});status('Новое событие. Начните с названия и даты.');};$('em-select').onchange=()=>{if(!S.busy){if(!saveDraft()){$('em-select').value=S.id||'';return;}const e=S.events.find(x=>x.id===$('em-select').value);if(e)fill(e);else S.freeOnlinePanel?.clear();}};$('em-refresh').onclick=refreshCatalogs;$('em-prev').onclick=()=>showStep(S.step-1);$('em-next').onclick=()=>showStep(S.step+1);document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>showStep(Number(b.dataset.step)));$('em-form').onsubmit=e=>e.preventDefault();$('em-form').addEventListener('input',invalidate);$('em-form').addEventListener('change',invalidate);$('em-access-kind').addEventListener('change',updateDraftMode);$('em-mode').addEventListener('change',resetOnlineConfirmation);$('em-online-quota').addEventListener('change',resetOnlineConfirmation);$('em-stage').addEventListener('change',updateDraftMode);['em-seating','em-hall','em-price-table'].forEach(id=>$(id).addEventListener('change',updateDraftMode));$('em-check').onclick=review;$('em-connect-tickets').onclick=()=>review('tickets');$('em-publish').onclick=publish;
$('em-schedule-start').onclick=()=>{
 if(S.busy||S.publishing||!S.announcementScheduling||!currentAnnouncement())return;
 if(S.scheduling){
  if(!backupCurrentDraft())return;
  fill(collect(),S.asset,S.socialAsset);
 }else{
  S.scheduling=true;
  updateDraftMode();
  showStep(0);
  $('em-datetime').focus();
 }
 $('em-schedule-confirmed').checked=false;
 invalidate();
};
$('em-online-capacity').addEventListener('input',()=>{
 if($('em-online-quota-wrap').hidden&&$('em-online-capacity').value)$('em-online-quota').value='limited';
});
scheduleFields.forEach(id=>{
 const clearConfirmation=()=>{if(S.scheduling)$('em-schedule-confirmed').checked=false;};
 $(id).addEventListener('input',clearConfirmation);
 $(id).addEventListener('change',clearConfirmation);
});
const imageQuality=window.AelitaImageQuality?.mount($('em-image-quality'),{
 usage:'eventCover',source:()=>{const value=$('em-image').value;return value==='asset:upload'&&S.asset?'data:'+S.asset.type+';base64,'+S.asset.data:value;},
 context:()=>S.epoch+':'+(token()||''),isCurrent:()=>!!token()&&!$('em-app').hidden&&!$('em-form').hidden
});
const photoForm=window.AelitaMediaOriginalsForm.mount({
 holder:$('em-originals'),api,session:token,snapshot:()=>S.epoch,isCurrent:()=>!!token()&&!$('em-form').hidden,
 selection:()=>({value:$('em-image').value,asset:S.asset}),busy:()=>S.busy,
 setBusy:on=>{S.busy=on;$('em-upload').disabled=on;$('em-check').disabled=on;},compress,
 apply:asset=>{S.asset=asset;ensureOption('em-image','asset:upload','Загруженная обложка');$('em-image').value='asset:upload';imagePreview();invalidate();},
 progress:status,onError:e=>status(window.AelitaMediaOriginals.message(e)||message(e),true)
});
$('em-image').addEventListener('change',()=>{photoForm.changed();if(!$('em-image').value.startsWith('asset:'))S.asset=null;imagePreview();saveDraft();});
$('em-upload').onchange=async()=>{const file=$('em-upload').files[0];$('em-upload').value='';await photoForm.choose(file);};
$('em-venue').addEventListener('change',()=>{if(S.locked)return;const v=S.venues?.find(x=>x.name===$('em-venue').value);if(v){$('em-address').value=v.address||'';saveDraft();}});$('em-host-page').onchange=()=>{if(!$('em-host').value&&$('em-host-page').value)$('em-host').value=$('em-host-page').selectedOptions[0].textContent.split(' — ')[0];saveDraft();};
$('em-close-review').onclick=()=>{if(!S.publishing)$('em-review').close();};$('em-review').addEventListener('cancel',e=>{if(S.publishing)e.preventDefault();});$('em-width').onchange=()=>{$('em-frame').style.width=$('em-width').value+'px';};$('em-before').onclick=()=>{if(S.review?.data.before)$('em-frame').srcdoc=S.review.data.before;};$('em-after').onclick=()=>{if(S.review)$('em-frame').srcdoc=S.review.data.after;};$('em-after-en').onclick=()=>{if(S.review?.data.afterEn)$('em-frame').srcdoc=S.review.data.afterEn;};
$('em-export').onclick=()=>{saveDraft();const data=draft();window.AelitaMobileFiles?.save(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'AELITA_event_'+S.id+'.json',{guardToken:token()});};
function restore(d){
 if(!d||d.schema!=='aelita.event-draft/v1'||!d.event||!/^evt-[a-f0-9]{32}$/.test(d.event.id)||!Array.isArray(d.assets)||d.assets.length>1)throw{code:'invalid_field'};
 if(!backupCurrentDraft())return;
 const event={...d.event},published=S.events.find(e=>e.id===event.id);
 if(S.announcementTermsVersion===1&&d.termsVersion!==1&&savedOnlineQuota(published)==='unlimited'){
  if(event.mode==='online')event.capacity='unlimited';
  if(event.mode==='hybrid')event.onlineCapacity='unlimited';
 }
 fill(event,d.assets[0]||null,d.socialAsset||null,d.scheduleEditing===true);S.dirty=true;saveDraft();
 const revision=$('em-stage').value==='announcement'?S.announcementRevision:S.revision;
 status(d.revision===revision?'Черновик восстановлен. Проверьте макет перед публикацией.':'Черновик восстановлен на текущем каталоге. Изменения проверьте заново.');
}
$('em-restore').onclick=()=>{try{restore(readDrafts()[$('em-drafts').value]);}catch(e){status(message(e),true);}};$('em-delete-draft').onclick=()=>{try{const d=readDrafts();delete d[$('em-drafts').value];sessionStorage.setItem(KEY,JSON.stringify(d));listDrafts();}catch{status(errors.draft_unavailable,true);}};$('em-import').onchange=async()=>{try{const file=$('em-import').files[0];if(!file||file.size>2*1024*1024)throw{code:'invalid_field'};restore(JSON.parse(await file.text()));}catch(e){status(message(e),true);}finally{$('em-import').value='';}};
$('em-history').onclick=async()=>{$('em-history-list').textContent='Загружаем…';$('em-history-dialog').showModal();try{const d=await api({action:'event_history',announcement:S.events.some(e=>e.id===S.id&&e.stage==='announcement')}),root=$('em-history-list');root.replaceChildren();const note=document.createElement('p');note.textContent='Выберите опубликованное событие, чтобы открыть прежние описание и обложку как черновик. Дата, цена и данные кассы останутся текущими.';root.append(note);d.history.forEach(h=>{const row=document.createElement('p'),label=document.createElement('span');label.textContent=(h.date?new Date(h.date).toLocaleString('ru-RU')+' · ':'')+h.message;row.append(label);if(h.sha&&S.id&&S.events.some(e=>e.id===S.id)){const button=document.createElement('button');button.type='button';button.className='ed-quiet';button.textContent='Открыть описание этой версии';button.onclick=async()=>{$('em-history-status').textContent='';button.disabled=true;const epoch=S.epoch,id=S.id;try{const old=await api({action:'event_revision',id,commit:h.sha,announcement:S.events.some(e=>e.id===id&&e.stage==='announcement')},epoch);if(epoch!==S.epoch)return;const current=S.events.find(e=>e.id===id);if(!current)throw{code:'item_not_in_revision'};if(!backupCurrentDraft())return;const restored={...current,summary:old.event.summary,summaryEn:old.event.summaryEn,description:old.event.description,descriptionEn:old.event.descriptionEn,image:old.event.image,imageAlt:old.event.imageAlt,social:old.event.social,host:old.event.host};fill(restored,null);S.dirty=true;saveDraft();$('em-history-dialog').close();status('Прежние описание и обложка открыты как черновик. Дата, цена и касса не изменены; проверьте макет.');}catch(e){if(e.code!=='superseded')$('em-history-status').textContent=message(e);}finally{button.disabled=false;}};row.append(document.createTextNode(' '),button);}root.append(row);});if(!d.history.length){const p=document.createElement('p');p.textContent='Публикаций пока нет.';root.append(p);}}catch(e){$('em-history-list').textContent=message(e);}};$('em-history-close').onclick=()=>$('em-history-dialog').close();
window.addEventListener('pagehide',saveDraft);window.addEventListener('focus',()=>{if(!token())gate();});window.addEventListener('storage',e=>{if(e.key==='aelita_admin_token'&&!token())gate();});
if (token()) {
 $('em-app').hidden=false;
 void refreshCatalogs().then(()=>{
   if (!token() || S.busy || S.dirty || S.id || crmEntry.id || crmEntry.event || $('em-app').hidden) return;
   const mode=params.get('deskNew'), key=params.get('deskDraft');
   if (!key && !['event','show'].includes(mode)) return;
   const next=new URL(location.href);
   ['deskNew','deskDraft','deskTitle'].forEach(k=>next.searchParams.delete(k));
   history.replaceState(history.state,'',next);
   if (key) {
     const entry=Array.from($('em-drafts').options).find(o=>o.value===key);
     if(entry){$('em-drafts').value=key;$('em-restore').click();}
     else status('Черновик недоступен в этом сеансе.',true);
     return;
   }
   $('em-new').click();
   if(mode==='show' && S.id){
     $('em-kind').value='show';
     $('em-title').value=(params.get('deskTitle')||'').slice(0,120);
     $('em-title').dispatchEvent(new Event('input',{bubbles:true}));
   }
   $('em-title').focus();
 });
} else gate();
window.addEventListener('pageshow',e=>{if(e.persisted&&!token())gate();});
})();
