/* AELITA PRODUCTION · company desk. The host checks both sessions before mounting. */
(() => {
'use strict';
const base='/assets/desk-v1099/';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rub=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
const paths={mail:'M3 5h18v14H3z M3 6l9 7 9-7',home:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',events:'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18 M8 14h2m4 0h2M8 17h2',orders:'M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6z M15 5v2m0 4v2m0 4v2',crm:'M4 21c0-9 16-9 16 0 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',team:'M2 20c0-8 14-8 14 0 M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 5a3.4 3.4 0 0 1 0 6.6 M18 14q4 1 4 6',add:'M4 12h16M12 4v16',close:'M5 5l14 14M19 5 5 19',next:'M9 5l7 7-7 7',tick:'M5 12l4 4L19 6',bill:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2z M9 9h6m-6 4h4',note:'M4 4h16v13H9l-5 4z M8 9h8m-8 4h5'};
const icon=k=>'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';

const pages={today:'Сегодня',events:'Афиша',orders:'Заказы',crm:'CRM',team:'Команда'};
paths.today=paths.home;
paths.sun='M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1';
paths.moon='M19 16a9 9 0 0 1-11-12 9 9 0 1 0 11 12';
paths.menu='M3 6h18M3 12h18M3 18h18';
paths.refresh='M20 5v6h-6 M4 19v-6h6 M19 10a8 8 0 0 0-15-1 M5 14a8 8 0 0 0 15-1';
const brand=`<button class="brand" data-c="go:today" aria-label="Аэлита Продакшен — сегодня">АЭЛИТА<small>ПРОДАКШЕН</small><svg viewBox="0 0 72 20" aria-hidden="true"><path d="M1 13Q29 -2 58 11" fill="none" stroke="currentColor"/><path d="M61 0Q60 10 72 12Q60 11 58 20Q59 12 47 9Q59 11 61 0" fill="currentColor"/></svg></button>`;
const bell=`<svg class="ic" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M10 20a2.2 2.2 0 0 0 4 0M12 2v2M5.5 10a6.5 6.5 0 0 1 13 0c0 3 0 5 2 7h-17c2-2 2-4 2-7Z"/></svg>`;
const plays=[['ИОВ:материал','Современная мистерия','Катя Абдулова','/images/iov-card-1.jpg','История второго рождения. Что остаётся у человека, когда он потерял всё? В основе спектакля — книга Иова и тексты Кьеркегора, Кафки и Достоевского.'],['Сюжеты. О земном и небесном','Пластический спектакль','Юлия Бычкова и компания «Короче»',base+'stage.jpg','Как выразить в движении лёгкость и тяжесть? В спектакле танец соединяет современную хореографию и традиции ручной вышивки.'],['Послушайте!','Танцевальный спектакль','Юлия Бычкова',base+'listen.jpg','Зрители становятся участниками спектакля и следят за тем, как меняются их чувства.']];

const msk='Europe/Moscow';
const format=(d,options)=>new Date(d).toLocaleString(window.AelitaAdminLanguage?.locale||'ru-RU',{timeZone:msk,...options});
const day=d=>Number.isFinite(+new Date(d))&&d!=null?new Date(+new Date(d)+10800000).toISOString().slice(0,10):'';
const calendar=d=>format(d+'T09:00:00+03:00',{day:'numeric',month:'long'});
const when=d=>d&&day(d)?format(d,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+(window.AelitaAdminLanguage?.language==='en'?' MSK':' МСК'):'Дата уточняется';
const upper=s=>s[0].toLocaleUpperCase('ru')+s.slice(1);
const url=encodeURIComponent;
const btn=(action,body,cls='outline',attr='')=>'<button type="button" class="'+cls+'" data-c="'+esc(action)+'" '+attr+'>'+body+'</button>';
const link=(href,text,css='link')=>'<a class="'+css+'" href="'+esc(href)+'">'+text+'</a>';
const empty=message=>'<p class="empty">'+esc(message)+'</p>';
const top=(title,extra='')=>'<div class="top"><h2>'+esc(title)+'</h2>'+extra+'</div>';
const line=(key,val,level='')=>'<div class="line"><span class="sub">'+esc(key)+'</span><span class="'+level+'">'+esc(val)+'</span></div>';
const row=(action,name,desc,right='',sym='')=>btn(action,(sym?'<span class="symbol warn">'+icon(sym)+'</span>':'')+'<span class="flex">'+esc(name)+'<small>'+esc(desc)+'</small></span>'+right,'row');
const tag=(text,level='')=>'<span class="tag '+level+'">'+esc(text)+'</span>';
const opts=(entries,val)=>entries.map(([key,label])=>'<option value="'+esc(key)+'"'+(String(key)===String(val)?' selected':'')+'>'+esc(label)+'</option>').join('');
const tabs=(list,value,action='tab')=>'<div class="tabs">'+list.map((label,i)=>btn(action+':'+i,esc(label),i===value?'active':'','aria-pressed="'+(value===i)+'"')).join('')+'</div>';
const legacy=(key,extra='')=>'/admin/?view=full'+extra+'#'+key;
const paid=o=>o.status==='paid'&&!o.isTest;
const issued=o=>(o.tickets||[]).filter(t=>t.ticketNumber!=null&&String(t.ticketNumber).trim()&&!t.refundedAt);
const countMode=(o,mode)=>issued(o).filter(t=>(t.attendanceMode||o.attendanceMode)===mode).length;
const orderDay=o=>day(o.paidAt||o.createdAt);
const problem=o=>{
  if(!paid(o))return '';
  if(o.seatConflict)return 'Конфликт мест';
  const tickets=o.tickets||[];
  if(!tickets.length||tickets.some(t=>!t.refundedAt&&!String(t.ticketNumber??'').trim())||tickets.length<o.ticketsCount)return 'Проверить выдачу билета';
  if(o.deliveryStatus==='failed')return 'Ошибка доставки';
  if(o.receiptStatus==='failed')return 'Ошибка чека';
  return '';
};
const week=(orders,now)=>{
  const dates=Array.from({length:7},(_,i)=>day(now-(6-i)*86400000));
  const rows=orders.filter(o=>paid(o)&&dates.includes(orderDay(o)));
  return {rows,dates,total:rows.reduce((s,o)=>s+Math.round(Number(o.totalAmount||0)*100),0)/100,
    byDay:dates.map(d=>rows.filter(o=>orderDay(o)===d).length),
    count:mode=>rows.reduce((n,o)=>n+countMode(o,mode),0)};
};
const whiplash=e=>e?.sourceId==='oderzhimost-2026-12-20';
const showTitle=e=>whiplash(e)?'Одержимость':e.title;
const eventType=e=>whiplash(e)?'Киноразбор · 16+':e.kind==='invites'?'По приглашениям':e.kind==='events'?'Регистрация':e.external?'Партнёрский показ':'Билеты АЭЛИТЫ';
const isTest=e=>e.isTest||/^test[-_]/i.test(e.sourceId)||/^\[тест\]/i.test(e.title);
const status=e=>AelitaWorkEventTime.status(e);
const showWhen=e=>AelitaWorkEventTime.postponed?.(e)
  ? (window.AelitaAdminLanguage?.language==='en'?'Postponed indefinitely':'Переносится на неопределённый срок')
  : when(e.datetime);
const active=e=>status(e).group==='current'&&(status(e).priority!==3||day(e.datetime)===day(Date.now()));
const nearest=events=>AelitaWorkEventTime.sorted(events.filter(e=>!isTest(e)&&active(e))).find(e=>status(e).priority<3);
const codeOf=locationHash=>locationHash==='#today'?'today':locationHash.replace(/^#desk-/,'');
const validPage=p=>Object.hasOwn(pages,p)||p==='event'||Object.hasOwn(deskTitles,p);
const initial=()=>({page:'today',tab:0,guest:0,event:'',filter:'all',search:'',limit:50,offset:0,taskPage:1,choice:'',detail:false,pane:0,restoreY:0,taskTab:0,mediaTab:0,mediaPage:1,channel:''});
const incomingHandoff=location.hash.startsWith('#handoff=');
let host,root,dlg,session,crmSession,abort,clock,toastTimer,crmTimer,group,screen,cache,stamp,editDirty,saving,portrait=false;
let jobs=0,crmSeq=0,crewSeq=0,guestSeq=0,modalSeq=0;
const $=q=>root.querySelector(q);
const current=()=>!!session&&session===getToken()&&crmSession===staffSessionToken();
const stateKey=()=>screen.page==='today'?'#today':'#desk-'+screen.page;
function toast(message){
  if(!root)return;
  clearTimeout(toastTimer);$('#live').textContent=message;
  toastTimer=setTimeout(()=>{if(root)$('#live').textContent='';},3500);
}
function stop(){
  resetFocus();seats.clear();snapshots.clear();route=0;++mediaSeq;
  ++jobs;++crmSeq;++crewSeq;++guestSeq;++modalSeq;
  clearTimeout(crmTimer);clearTimeout(toastTimer);clearInterval(clock);abort?.abort();
  document.body.classList.remove('desk-active','desk-dialog');
  if(dlg?.open)dlg.close();
  host?.remove();
  root=host=dlg=cache=session=crmSession=screen=null;
  editDirty=saving=false;
}
function start(){
  const q=new URLSearchParams(location.search),hash=location.hash;
  if(!getToken()||incomingHandoff||q.get('view')==='full'||(hash&&!validPage(codeOf(hash)))||
      [...q.keys()].some(k=>k!=='view'&&k!=='lang')||window.AELITA_checkoutMailFocus)return false;
  stop();
  session=getToken();crmSession=staffSessionToken();group='_team';
  try{portrait=localStorage.getItem('aelita:desk:whiplash-cover')==='portrait';}catch{}
  screen=initial();
  if(hash&&validPage(codeOf(hash)))screen.page=codeOf(hash)==='event'?'events':codeOf(hash);
  host=document.createElement('div');host.id='aelita-desk';host.hidden=true;
  root=host.attachShadow({mode:'open'});
  root.innerHTML='<link rel="stylesheet" href="'+base+'workspace.css?v=1102"><div class="shell"><aside>'+brand+
    '<nav aria-label="Рабочие разделы"></nav><div class="aside-foot"><div class="quick">'+btn('reload','Обновить','link')+btn('exit','Выйти','link')+'</div>'+
    btn('menu',icon('menu')+'Все разделы','more')+'</div></aside><main><header><div><p class="date"></p><h1 tabindex="-1"></h1></div><div class="actions">'+
    btn('theme',icon('sun'),'inbox','aria-label="Светлая тема"')+btn('issues',bell+'<b hidden></b>','inbox','aria-label="Ошибки заказов" title="Ошибки заказов"')+btn('new',icon('add')+'<span>Создать</span>','add','aria-label="Создать"')+
    '</div></header><div id="content"></div></main></div><dialog aria-labelledby="title"><div id="modal"></div></dialog><div id="live" role="status"></div>';
  dlg=$('dialog');applyTheme();
  const owner=host;
  $('link').onload=()=>{if(host===owner&&current()){host.hidden=false;document.body.classList.add('desk-active');}};
  $('link').onerror=()=>{if(host===owner){stop();location.replace(legacy('overview'));}};
  root.addEventListener('click',click);
  root.addEventListener('input',inputs);
  root.addEventListener('keydown',e=>{
    if(!current()||e.isComposing||e.key!=='Enter'||e.target.id!=='query'||screen.page!=='today')return;
    e.preventDefault();
    const q=e.target.value.trim();
    if(q)go('orders',{search:q});
  });
  root.addEventListener('change',change);
  dlg.addEventListener('cancel',e=>{e.preventDefault();closeModal();});
  dlg.addEventListener('click',e=>{if(e.target===dlg)closeModal();});
  document.body.append(host);
  history.scrollRestoration='manual';history.replaceState({desk:true,page:screen.page,step:0},'',location.href);
  stamp=day(Date.now());
  clock=setInterval(()=>{
    if(!current()){stop();return;}
    if(day(Date.now())!==stamp){if(!dlg.open){stamp=day(Date.now());load();}}
    else if(!dlg.open&&['today','events'].includes(screen.page)&&!root.activeElement)render();
  },60000);
  load();
  return true;
}
function attention(items){
  if(!cache||!current())return;
  cache.attention=items.filter(x=>['refunds','inbox'].includes(x.tab));
  const box=$('#attention');
  if(box)box.innerHTML=attentionLinks();
}
function attentionLinks(){
  return (cache.attention||[]).map(x=>x.retry&&['site','bot','reviews'].includes(x.queue)?
    btn('retryQueue:'+x.queue,esc(x.t)+' · Повторить','outline'):x.pending?'<small role="status">'+esc(x.t)+'</small>':link(legacy(x.tab,['site','bot','reviews'].includes(x.queue)?'&queue='+x.queue:''),icon(x.tab==='refunds'?'bill':'mail')+'<span>'+esc(x.t)+'</span>','')).join('');
}
window.AelitaDesk={start,stop,attention,navigate(hash){const p=hash?codeOf(hash):'today';if(!current()||!validPage(p))return false;go(p);return true;}};
window.addEventListener('aelita-staff-session-changed',stop);
window.addEventListener('storage',e=>{if(host&&(!e.key||e.key==='aelita_admin_token')&&e.newValue!==session)stop();});
window.addEventListener('beforeunload',e=>{if(editDirty||saving){e.preventDefault();e.returnValue='';}});
window.addEventListener('pageshow',e=>{if(e.persisted&&host){if(!current())stop();else if(!editDirty&&!saving)load();}});
window.addEventListener('popstate',e=>{
  if(!host||!current())return;
  if(!closeModal()){history.pushState({desk:true,page:screen.page,event:screen.event},'',stateKey());return;}
  if(!e.state?.desk){location.reload();return;}
  const saved=snapshots.get(e.state.step);
  if(saved){
    resetFocus();clearTimeout(crmTimer);group=saved.group;
    screen={...saved.screen,restoreY:0};loadCrew();hydrate();
    render();restorePosition(saved.y);return;
  }
  const page=e.state.page||'today';
  go(page==='event'&&!e.state.event?'events':page,{event:e.state.event||''},false);
});
function modal(title,html){
  ++modalSeq;
  $('#modal').innerHTML='<div class="top"><h2 id="title">'+esc(title)+'</h2>'+btn('close',icon('close'),'close','aria-label="Закрыть"')+'</div>'+html;
  if(!dlg.open)dlg.showModal();
  document.body.classList.add('desk-dialog');dlg.scrollTop=0;editDirty=false;
  return modalSeq;
}
function closeModal(){
  if(!dlg?.open)return true;
  if(saving||editDirty&&!confirm('Закрыть без сохранения изменений?'))return false;
  ++modalSeq;editDirty=false;dlg.close();$('#modal').replaceChildren();document.body.classList.remove('desk-dialog');
  return true;
}
async function request(endpoint,body,crm=false){
  if(!current()||crm&&!crmSession)throw Error('session');
  const n=jobs;
  const response=await fetch(endpoint,{cache:'no-store',referrerPolicy:'no-referrer',
    method:body?'POST':'GET',signal:AbortSignal.any([abort.signal,AbortSignal.timeout(25000)]),
    headers:{Authorization:'Bearer '+(crm?crmSession:session),...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined});
  if(!current()||jobs!==n)throw Error('stale');
  if(response.status===401&&!crm){clearToken();showGate();throw Error('session');}
  const out=await response.json();
  if(!current()||jobs!==n)throw Error('stale');
  if(!response.ok||out.error)throw Error(out.error||'server');
  return out;
}
const crew=async(action,data)=>{
  const result=await request(ADMIN_SITE_EDIT_URL,{action,...data});
  if (['crew_task_create','crew_task_edit','crew_task_status'].includes(action)) {
    const task = result?.task;
    if (result?.ok === false || !task || task.id !== data.id || task.project !== data.project ||
        typeof task.revision !== 'string' || !task.revision ||
        (action === 'crew_task_status' && task.status !== data.status)) {
      throw Error('crew_not_confirmed');
    }
  }
  return result;
};
function load(){
  const n=++jobs;
  abort?.abort();abort=new AbortController();++crmSeq;++guestSeq;++crewSeq;
  resetFocus();++mediaSeq;
  cache={events:null,orders:null,projects:null,tasks:null,people:null,guests:null,queue:null,links:new Map()};
  screen.pane=0;
  render();
  async function part(key,read){
    try{
      const data=await read();
      if(n!==jobs||!current())return;
      if(!Array.isArray(data))throw Error('shape');
      cache[key]=data;
      if(key==='orders'&&isTasks()&&screen.page==='event'&&cache.taskSource)loadCrew();
    }catch{if(n!==jobs||!current())return;cache[key]=false;}
    if(['today','event','finance','team'].includes(screen.page)||screen.page===key)render();
  }
  part('events',async()=>{
    const r=await request(ADMIN_ORDERS_URL+'?view=participant_events');
    if(r.protocol!=='aelita.participants/v1')throw Error('version');
    return AelitaWorkEventTime.sorted(r.events.filter(e=>e.ref&&!isTest(e)));
  });
  part('orders',async()=>{
    const r=await request(ADMIN_ORDERS_URL);
    return r.orders.filter(o=>!o.isTest).sort((a,b)=>Date.parse(b.paidAt||b.createdAt)-Date.parse(a.paidAt||a.createdAt));
  });
  loadCrew();
  loadRefunds();loadReviewsAdmin();loadAppsAdmin();loadLeadsAdmin();
  hydrate();
}
function go(page,changes={},push=true){
  if(!validPage(page)||!closeModal())return;
  clearTimeout(crmTimer);
  if(push)savePosition();
  resetFocus();++mediaSeq;
  const oldTasks=isTasks();
  const next={...initial(),page,...changes};
  const restore=push&&!Object.keys(changes).length?seats.get(scope(next)):null;
  screen=restore?{...restore.screen,detail:false}:next;
  if(push)advance();
  if(oldTasks||isTasks()||['orders','event'].includes(page))loadCrew();
  hydrate();render();restorePosition(restore?.y||0);$('h1').focus({preventScroll:true});
}
function notice(data,name){
  return data===null?empty('Загружаем…'):data===false?'<div class="summary">'+empty('Не удалось загрузить '+name+'.')+btn('reload','Повторить','link')+'</div>':'';
}
const eventItem=()=>cache.events&&cache.events.find(e=>e.ref===screen.event);
const eventOrders=e=>cache.orders&&cache.orders.filter(o=>e.kind==='tickets'&&o.performanceId===e.sourceId);
function hero(e){
  if(!e)return '<article class="panel">'+top('Афиша')+
    (notice(cache.events,'афишу')||'<p class="place">Нет ближайших показов с подтверждённым временем.</p>'+btn('go:events','Открыть афишу','outline'))+'</article>';
  const special=whiplash(e),photo=plays.find(p=>e.title.toLowerCase().includes(p[0].split(/[.:!]/)[0].toLowerCase()));
  const label=status(e).label;
  const place=special?(e.venue?.includes('Креативное бюро')?'Калуга':e.venue||'Площадка уточняется')+(e.offlineOnly?'':' и онлайн'):e.venue||eventType(e);
  return '<article class="hero '+(special?(portrait?'portrait':'light'):'general')+'"'+(!special&&photo?' style="--art:url('+photo[3]+')"':'')+'>'+
    '<div class="eyebrow">'+icon('events')+esc(label==='Предстоит'?'Ближайшее событие':label)+'</div><div class="kind">'+esc(eventType(e))+
    '</div><h2>'+esc(showTitle(e))+'</h2>'+(special?'<div class="host">с Катей Абдуловой</div>':'')+
    '<div class="place">'+esc(showWhen(e))+'<small>'+esc(place)+'</small></div>'+
    (screen.page==='event'?btn('manage','Управление событием','ghost'):btn('event:'+cache.events.indexOf(e),'Открыть событие','ghost'))+'</article>';
}
function sales(orders){
  const warning=notice(orders,'продажи');
  if(warning)return '<section class="panel">'+top('Продажи')+warning+'</section>';
  const w=week(orders,Date.now()),max=Math.max(...w.byDay,1);
  const period=(w.dates[0].slice(0,7)===w.dates[6].slice(0,7)?Number(w.dates[0].slice(-2)):calendar(w.dates[0]))+'–'+calendar(w.dates[6]);
  const chart=w.byDay.map((n,i)=>btn('sales:'+w.dates[i],'<span class="v">'+n+'</span><i class="bar" style="height:'+(n?Math.round(n/max*64)+'%':'2px;opacity:.3')+'"></i><span>'+Number(w.dates[i].slice(-2))+'</span>','','aria-label="'+esc(calendar(w.dates[i])+', оплат '+n)+'"')).join('');
  return '<section class="panel sales"><div class="between"><h2>Продажи</h2><small>'+esc(period)+'</small></div><div class="between">'+btn('sales:week',rub(w.total),'sum')+
    '<small class="unit">За 7 дней</small></div><div class="chart" role="group" aria-label="Оплаты по дням">'+chart+'</div><div class="stats">'+
    [['week','Заказы',w.rows.length],['offline','Билеты в зал',w.count('offline')],['online','Билеты онлайн',w.count('online')]].map(([k,t,n])=>btn('sales:'+k,'<small>'+t+'</small><b>'+n+'</b>','','aria-label="'+t+' · '+n+'"')).join('')+'</div></section>';
}
function issues(orders){
  const list=orders&&orders.filter(problem);
  return '<section class="work">'+top('Ошибки заказов',list?btn('sales:issues','Все случаи · '+list.length,'link'):'')+
    (notice(orders,'заказы')||list.slice(0,3).map(o=>row('order:'+cache.orders.indexOf(o),problem(o),'№ '+(o.orderNumber||o.orderId)+' · '+(o.productionTitle||'Заказ'),'',o.deliveryStatus==='failed'?'mail':'orders')).join('')||
    '<p class="empty">В оплаченных заказах нет известных проблем с выдачей билетов.</p>')+'</section>';
}


function drafts(){
  try{
    const scope=AelitaStaffSession.adminScope();
    if(!scope)return [];
    return Object.entries(JSON.parse(sessionStorage.getItem('aelita_event_master_drafts_v830:'+scope)||'{}'))
      .filter(([,v])=>v?.event&&v.schema==='aelita.event-draft/v1').sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at)));
  }catch{return [];}
}
function repertoire(){
  return '<div class="items">'+plays.map(([title,type,author,img],i)=>btn('play:'+i,'<img alt="" src="'+img+'"><div><small>'+esc(type)+'</small><h2>'+esc(title)+'</h2><small>'+esc(author)+'</small></div>','item')).join('')+'</div>';
}
function eventsPage(){
  const local=drafts(),events=cache.events,next=events&&nearest(events);
  const bar=tabs(['Ближайшие','Спектакли','Черновики · '+local.length,'Прошедшие'],screen.tab);
  if(screen.tab===1)return bar+repertoire();
  if(screen.tab===2)return bar+link('/admin/events/?deskNew=event','Новый черновик','white')+'<div class="space">'+
    (local.map(([key,{event,at}])=>link('/admin/events/?deskDraft='+url(key),'<span class="flex">'+esc(event.title||'Без названия')+'<small>Изменён · '+esc(when(at))+'</small></span>','row')).join('')||empty('В этой вкладке пока нет черновиков.'))+'</div>';
  if(!events)return bar+notice(events,'афишу');
  const past=screen.tab===3,rows=events.filter(e=>past?!active(e):active(e)&&e!==next);
  return bar+(!past?hero(next):'')+(rows.length?'<div class="space">'+rows.map(e=>row('event:'+events.indexOf(e),showTitle(e),[showWhen(e),e.venue].filter(Boolean).join(' · '),tag(status(e).label))).join('')+'</div>':past?empty('Нет прошедших событий.'):'')+
    (!past?'<div class="space">'+top('Спектакли',btn('tab:1','Репертуар','link'))+repertoire()+'</div>':'');
}
function management(e){
  const anchor=e.kind==='tickets'?legacy('shows','&crmPerformance='+url(e.sourceId)):e.kind==='events'?legacy('events','&crmRegistration='+url(e.sourceId)):legacy('invites');
  modal(showTitle(e),'<p class="sub">'+esc(showWhen(e))+'</p><div class="section-list">'+
    link(anchor,e.kind==='tickets'?'Параметры показа':e.kind==='events'?'Регистрации':'Приглашения')+
    link(legacy('participants','&workEvent='+url(e.ref)),'Все участники')+
    (e.kind==='tickets'?link(legacy('orders','&crmOrders='+url(e.sourceId)),'Заказы и билеты'):'')+
    (e.kind!=='invites'?link(legacy('invites'),'Пригласительные'):'')+link('/admin/events/','Мастер событий')+
    (whiplash(e)?link('/razgovor-o-kino-oderzhimost/','Страница события'):'')+'</div>');
}
async function loadGuests(){
  const id=++guestSeq,ref=screen.event;
  cache.guests=null;
  try{
    const data=await request(ADMIN_ORDERS_URL+'?view=participants&ref='+url(ref));
    if(id!==guestSeq||ref!==screen.event||!current())return;
    if(data.protocol!=='aelita.participants/v1'||data.event?.ref!==ref||!Array.isArray(data.rows))throw Error('version');
    cache.guests=data;
  }catch{if(id!==guestSeq||!current())return;cache.guests=false;}
  render();
}
function eventPage(){
  const e=eventItem();
  let body=btn('go:events','К афише','back');
  if(!e)return body+(notice(cache.events,'событие')||empty('Событие больше не найдено в афише.'));
  body=eventNav(e);
  if(screen.tab===4)return body+taskWorkspace();
  if(screen.tab===5)return body+mediaPage();
  const orders=eventOrders(e),sold=orders&&orders.filter(paid);
  const salesAvailable=e.kind==='tickets'&&!e.external;
  if(screen.tab===3)return body+guestPage(e);
  if(screen.tab===0){
    const style=whiplash(e)?'<div class="space">'+top('Обложка в админке')+'<div class="swatch">'+['Свет','Портрет'].map((s,i)=>btn('cover:'+i,s,i===Number(portrait)?'selected':'','aria-pressed="'+(i===Number(portrait))+'"')).join('')+'</div></div>':'';
    return body+'<div class="grid"><section class="panel">'+top('Сейчас в работе')+
      (salesAvailable?(notice(orders,'заказы')||row('sales:issues','Заказы на контроле','Оплаченные заказы с ошибками',tag(String(orders.filter(problem).length),'warn'))):'')+
      row('tab:3','Гости','Билеты, приглашения и регистрации',icon('next'))+row('tab:4','Задачи','Проект CREW',icon('next'))+row('tab:5','Медиа','Очередь проекта',icon('next'))+
      '</section><section class="panel">'+top('О событии')+line('Начало',showWhen(e))+
      (e.endsAt&&!AelitaWorkEventTime.postponed?.(e)?line('Окончание',when(e.endsAt)):'')+line('Площадка',e.venue||'Уточняется')+
      line('Формат',eventType(e))+(whiplash(e)?line('Ведущая','Катя Абдулова'):'')+style+'</section></div>'+
      (salesAvailable?'<div class="grid">'+sales(orders)+issues(orders)+'</div>':'');
  }
  if(!salesAvailable)return body+empty(e.external?'Продажи ведёт партнёр. На сайте доступны списки гостей.':'Для этого события доступны списки участников.')+btn('tab:3','Открыть гостей','white');
  if(screen.tab===2)return body+orderView(orders);
  return body+'<div class="grid">'+sales(orders)+'<section class="panel">'+top('За всё время')+(notice(orders,'статистику')||
    line('Оплаченных заказов',sold.length)+line('Сумма оплат',rub(sold.reduce((a,o)=>a+Number(o.totalAmount||0),0)))+
    line('Билетов без возврата',sold.reduce((n,o)=>n+issued(o).length,0))+
    line('Вход по билету',sold.reduce((n,o)=>n+issued(o).filter(t=>t.redeemedAt).length,0))+
    btn('tab:2','Проверить заказы','link'))+'</section></div>';
}
const filters={all:'Все',issues:'На контроле',paid:'Оплачено',pending_payment:'Ожидают оплаты',week:'Оплаты за 7 дней',offline:'Зал · 7 дней',online:'Онлайн · 7 дней'};
function searchInput(placeholder){
  return '<input id="query" type="search" autocomplete="off" maxlength="160" class="ym-disable-keys" aria-label="'+placeholder+'" placeholder="'+placeholder+'" value="'+esc(screen.search)+'">';
}
// Состояние списков живёт только в текущем сеансе. В history нет имён, запросов и почты.
const narrow=matchMedia('(max-width: 899px)');
const snapshots=new Map(), seats=new Map();
let route=0, recordSeq=0, mailReader=null;
const deskTitles={finance:'Финансы',media:'Медиа'};
function scope(p=screen){return [p.page,p.event,p.tab,p.guest].join('|');}
function savePosition(){
  if(!screen)return;
  const snapshot={screen:{...screen},group,y:window.scrollY};
  if(history.state?.desk)snapshots.set(history.state.step,snapshot);
  if(!screen.detail)seats.set(scope(),snapshot);
  if(snapshots.size>100)snapshots.delete(snapshots.keys().next().value);
}
function advance(){
  history.pushState({desk:true,page:screen.page,event:screen.event,from:history.state?.step,step:++route},'',stateKey());
}
function restorePosition(y=0){
  const view=screen;
  function move(){if(current()&&screen===view){window.scrollTo(0,y);view.restoreY=window.scrollY+2<y?y:0;}}
  move();requestAnimationFrame(move);
}
function resetFocus(){
  if(cache?.record?.waiting)cache.record=null;
  if(cache?.mail?.view?.busy)cache.mail=null;
  ++recordSeq;
  mailReader?.close();mailReader=null;
}
function forgetSelection(){
  resetFocus();
  Object.assign(screen,{choice:'',detail:false,pane:0,restoreY:0});
}
function focusRecord(key){
  savePosition();resetFocus();
  screen.choice=String(key);screen.pane=0;
  if(narrow.matches&&!screen.detail){screen.detail=true;advance();}
  render();
  if(narrow.matches)restorePosition();
  $('.sheet')?.focus({preventScroll:true});
  if(!narrow.matches&&$('.sheet')?.getBoundingClientRect().top<0) $('.sheet').scrollIntoView({block:'start'});
}
function closeRecord(){
  resetFocus();
  if(history.state?.step&&snapshots.has(history.state.from)&&window.self===window.top){history.back();return;}
  screen.detail=false;screen.pane=0;render();restorePosition(seats.get(scope())?.y);
}
function choice(rows,key){
  const selected=rows.find(x=>String(key(x))===screen.choice);
  if(!selected){screen.detail=false;screen.pane=0;screen.choice=rows.length?String(key(rows[0])):'';}
  return selected||rows[0];
}
function split(list,detail,title){
  const open=screen.detail&&!!detail;
  return '<div class="duo'+(open?' inspect':'')+'"><div class="rail">'+list+'</div>'+
    (detail?'<section class="sheet" tabindex="-1" aria-label="Подробности"><div class="return">'+btn('return','‹ '+esc(title),'link')+tag('АЭЛИТА')+'</div>'+detail+'</section>':'')+'</div>';
}
function ticketAmount(n){
  const k=n%100;
  return n+' '+(k>=11&&k<=14?'билетов':n%10===1?'билет':n%10>=2&&n%10<=4?'билета':'билетов');
}
const shortTitle=o=>'№ '+(o.orderNumber||o.orderId);
const fullOrder=o=>legacy('orders','&workOrder='+url(o.orderId));
const buyer=o=>o.buyerName||'Покупатель не указан';
const modeName=o=>({online:'Онлайн',offline:'Зал'})[o.attendanceMode]||'';
function avatar(name){return '<span class="avatar" aria-hidden="true">'+esc((name||'А').trim().split(/\s+/).slice(0,2).map(p=>p.charAt(0)).join('').toUpperCase())+'</span>';}
function entry(action,x,label,meta,summary='',stat='',tone='',face=false){
  return btn(action,(face?avatar(label):'')+'<span class="flex">'+esc(label)+'<small>'+esc(meta)+'</small></span>'+
    (summary||stat?'<span class="total">'+esc(summary)+'<small class="'+tone+'">'+esc(stat)+'</small></span>':'')+icon('next'),
    'row entry'+(x?' picked':''),x?'aria-current="true"':'');
}
function ordersMatching(orders){
  const f=screen.filter,dates=week([],Date.now()).dates;
  return AelitaWork.rankOrders(orders,screen.search).filter(o=>{
    if(f==='all')return true;
    if(f==='issues')return !!problem(o);
    if(f==='pending_payment')return o.status===f;
    if(!paid(o))return false;
    if(f==='paid')return true;
    if(f==='week')return dates.includes(orderDay(o));
    if(f==='offline'||f==='online')return dates.includes(orderDay(o))&&countMode(o,f)>0;
    if(f==='hall'||f==='remote')return countMode(o,f==='hall'?'offline':'online')>0;
    return orderDay(o)===f;
  });
}
function orderView(orders){
  if(!orders)return notice(orders,'заказы');
  const list=Object.entries(filters).concat([['hall','Зал · весь период'],['remote','Онлайн · весь период']],week([],Date.now()).dates.map(d=>[d,calendar(d)]));
  const rows=ordersMatching(orders),visible=rows.slice(0,screen.limit),chosen=choice(visible,o=>o.orderId);
  const sum=rows.reduce((n,o)=>n+(paid(o)?Number(o.totalAmount||0):0),0);
  const filtersBar=[['all','Все',orders.length],['issues','На контроле',orders.filter(problem).length],['hall','Зал'],['remote','Онлайн']];
  const head=top('Заказы · '+rows.length,'<span class="amount">'+esc(rub(sum))+'</span>')+
    '<div class="searchbox">'+searchInput('Заказ, билет, телефон, имя, почта или показ')+'<select id="filter" aria-label="Фильтр заказов">'+opts(list,screen.filter)+'</select></div>'+
    '<div class="tabs choices">'+filtersBar.map(([k,t,n])=>btn('filter:'+k,t+(n==null?'':' <small>'+n+'</small>'),screen.filter===k?'active':'','aria-pressed="'+(screen.filter===k)+'"')).join('')+'</div>';
  const entries=visible.map(o=>{
    const issue=problem(o),mode=modeName(o);
    return entry('order:'+cache.orders.indexOf(o),chosen===o,buyer(o),[shortTitle(o),mode,screen.page==='event'?(paid(o)?ticketAmount(o.ticketsCount||issued(o).length):''):o.productionTitle].filter(Boolean).join(' · '),
      rub(o.totalAmount),issue||upper(ORDER_STATUS_LABELS[o.status]||o.status||'Нет статуса'),issue?'warn':paid(o)?'ok':'',true);
  }).join('');
  return split(head+(entries||empty('По этим условиям заказов нет.')+btn('clearOrders','Сбросить фильтры'))+
    (rows.length>screen.limit?btn('more','Показать ещё'):'')+
    '<div class="info"><p class="sub">Сумма оплат до возвратов, без тестовых заказов.</p>'+link(screen.page==='event'?legacy('orders','&crmOrders='+url(eventItem().sourceId)):legacy('orders'),'Все инструменты')+'</div>',
    chosen?orderCard(chosen):'','Заказы');
}
function statusStrip(o){
  const item=(t,v,c='')=>'<div><small>'+t+'</small><span class="'+c+'">'+esc(v)+'</span></div>';
  const mail={delivered:'Доставлено',accepted:'Принято почтой',sent:'Отправлено',failed:'Ошибка',pending:'Ожидает',queued:'В очереди'};
  return '<div class="strip">'+item('Оплата',paid(o)?'Прошла':ORDER_STATUS_LABELS[o.status]||'Уточнить',paid(o)?'ok':'')+
    item('Чек',({registered:'Готов',pending:'В обработке',failed:'Ошибка'})[o.receiptStatus]||'Нет данных',o.receiptStatus==='registered'?'ok':o.receiptStatus==='failed'?'warn':'')+
    item('Письмо',mail[o.deliveryStatus]||'Нет данных',o.deliveryStatus==='failed'?'warn':o.deliveryStatus==='delivered'?'ok':'')+'</div>';
}
function orderCard(o){
  const i=cache.orders.indexOf(o),tickets=issued(o),issue=problem(o);
  const title='<p class="cap">'+esc([o.productionTitle,modeName(o)].filter(Boolean).join(' · ')||'АЭЛИТА')+'</p>'+
    top('Заказ '+shortTitle(o),'<span class="amount">'+esc(rub(o.totalAmount))+'</span>')+
    tabs(['Заказ','Контакт CRM','История',...(paid(o)?['Доставка']:[])],screen.pane,'pane');
  const person=btn('pane:1',avatar(buyer(o))+'<span class="flex">'+esc(buyer(o))+'<small>'+esc(o.buyerEmail||'Почта не указана')+'</small></span>'+icon('next'),'row person');
  const all=link(fullOrder(o),'Полный заказ','outline');
  if(screen.pane===1)return title+crmBlock(o);
  if(screen.pane===2){
    const events=[[o.createdAt,'Заказ оформлен'],[o.paidAt,'Оплата получена · '+rub(o.totalAmount)],
      ...((o.tickets||[]).flatMap(t=>[[t.redeemedAt,'Вход · билет № '+t.ticketNumber],[t.refundedAt,'Билет аннулирован · № '+t.ticketNumber]]))];
    const visible=events.filter(([at])=>at&&day(at)).sort(([a],[b])=>Date.parse(b)-Date.parse(a));
    return title+(visible.map(([at,text])=>line(when(at),text)).join('')||empty('У заказа нет записанных дат.'))+
      '<div class="foot">'+(paid(o)?btn('pane:3','История доставки'):'')+all+'</div>';
  }
  if(screen.pane===3&&paid(o))return title+mailPanel(o,i);
  const hints={'Ошибка доставки':'Проверьте получателя и последнюю попытку отправки.','Ошибка чека':'Проверьте ответ кассы. Повторно оплачивать заказ не нужно.',
    'Конфликт мест':'Сверьте места в полном заказе перед выдачей билетов.','Проверить выдачу билета':'Сверьте количество и номера билетов в полном заказе.'};
  const related=linkedTasks(o);
  return title+person+statusStrip(o)+
    '<div class="prompt'+(issue?' attentionBox':'')+'"><h3>'+esc(issue||upper(ORDER_STATUS_LABELS[o.status]||o.status||'Уточните статус'))+'</h3>'+
    (issue?'<p>'+esc(hints[issue])+'</p>':'')+
    '<div class="foot">'+(paid(o)?btn('pane:3','Проверить доставку',issue&&issue!=='Ошибка доставки'?'outline':'white'):'')+
    btn('orderTask:'+i,'Передать задачу','outline')+'</div></div>'+
    related+line('Показ',AelitaWorkEventTime.postponed?.({...o,datetime:o.eventDatetime})?showWhen({...o,datetime:o.eventDatetime}):when(o.eventDatetime))+(o.paidAt?line('Оплачено',when(o.paidAt)):'')+
    (paid(o)&&tickets.length?'<details><summary>Действующие билеты · '+tickets.length+'</summary>'+tickets.map(t=>line('№ '+t.ticketNumber,t.redeemedAt?'Вход отмечен':modeName(t)||modeName(o)||'Без формата')).join('')+'</details>':line('Действующие билеты',paid(o)?'0':'—'))+
    '<div class="foot">'+all+btn('pane:2','История заказа','link')+'</div>';
}
// Только штатная проверка read-only. Повторная отправка остаётся в диалоге с подтверждением.
function mailPanel(o,i){
  const d=cache.mail?.id===o.orderId?cache.mail.view:null;
  const data=d?.data;
  return '<div aria-live="polite">'+(data?
    line('Получатель',data.policy?.recipient||'Не проверен')+line('Проверено',when(data.checkedAt))+
    data.rows.map(r=>'<div class="log">'+line(({after_show:'После показа','online-reminder':'Онлайн-напоминание','offline-reminder':'Офлайн-напоминание'})[r.type]||'Билеты',
      r.confirmation==='legacy_application_marker'?'Старая отметка':AelitaDeliveryAdmin.STATES[r.state]||'Нет данных',r.state==='failed'?'warn':'')+
      '<p class="sub">'+esc(AelitaDeliveryAdmin.REASONS[r.reason]||'')+'</p>'+(r.attemptedAt?'<small>'+esc(when(r.attemptedAt))+'</small>':'')+'</div>').join(''):
    empty(d?.status||(d?.busy?'Проверяем доставку…':'Нажмите «Обновить», чтобы проверить доставку.')))+'</div>'+
    '<div class="foot">'+(!d?.busy?btn('refreshMail','Обновить','link'):'')+
    (data?btn('delivery:'+i,'Детали и повторная отправка'):'')+link(fullOrder(o),'Полный заказ')+'</div>';
}
function readMail(o){
  resetFocus();
  const seq=recordSeq;
  if(!o||!paid(o))return;
  function update(view){
    if(!view||seq!==recordSeq||!current())return;
    cache.mail={id:o.orderId,view};
    if(screen.choice===String(o.orderId)&&screen.pane===3)render();
  }
  if(!window.AelitaDeliveryAdmin?.createController){update({status:'Откройте полный заказ для проверки доставки.'});return;}
  mailReader=AelitaDeliveryAdmin.createController({getToken,onView:update,onUnauthorized(){clearToken();showGate();},
    transport:async(body,{token,signal})=>{
      if(!['delivery_capabilities','delivery_read'].includes(body.action)||body.mode!=='view')throw Error('action');
      const r=await fetch(ADMIN_RESEND_URL,{method:'POST',signal:AbortSignal.any([signal,AbortSignal.timeout(25000)]),cache:'no-store',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(r.status===401)throw {code:'not_authenticated'};
      const data=await r.json();if(!r.ok||data.error)throw {code:data.error};return data;
    }});
  mailReader.open(o.orderId);
}
function delivery(i){
  const o=cache.orders[i];
  if(!o||!paid(o)||!window.AelitaDeliveryAdmin)return;
  AelitaDeliveryAdmin.open({orderId:o.orderId,orderNumber:o.orderNumber,apiURL:ADMIN_RESEND_URL,getToken,onUnauthorized(){clearToken();showGate();}});
}

const crmCall=fields=>request('https://api.aelita-production.ru/crm',fields,true);
const normalMail=v=>String(v||'').trim().toLowerCase();
const profileURL=c=>'/admin/crm/?workType=contacts&workRecord='+url(c.id);
function currentOrder(){
  if(screen.page==='orders'||(screen.page==='event'&&screen.tab===2))return cache.orders?.find?.(o=>String(o.orderId)===screen.choice);
}
function contactPreview(){
  return cache.people?.items?.find(c=>String(c.id)===screen.choice);
}
function contactKey(o,c){return o?'order/'+o.orderId:'person/'+c?.id;}
function crmBlock(o,c){
  if(!crmSession)return empty('Для работы с контактами нужен личный вход в CRM.')+link('/admin/crm/','Войти в CRM','white');
  const view=cache.record?.key===contactKey(o,c)?cache.record:null;
  if(o&&!o.buyerEmail)return empty('В заказе нет адреса для поиска.')+link('/admin/crm/','Открыть CRM');
  const more=o?btn('lookup','Поиск в CRM','link'):link(profileURL(c),'Полная карточка','link');
  if(view?.message)return empty(view.message)+'<div class="foot">'+more+btn('loadRecord','Обновить','link')+'</div>';
  if(view?.waiting)return empty('Открываем контакт…');
  const item=view?.item||c;
  if(!item)return empty('Контакт не загружен.')+btn('loadRecord','Найти по почте');
  const fields=[...(item.emails||[]).map(v=>['Почта',v]),...(item.phones||[]).map(v=>['Телефон',v])];
  const summary=top(item.name||'Контакт',avatar(item.name))+fields.map(([name,value])=>'<div class="personField"><div><small>'+name+'</small><p>'+esc(value)+'</p></div>'+btn('copy:'+url(value),'Копировать','link')+'</div>').join('')+
    (item.city?line('Город',item.city):'')+'<div class="foot">'+link(profileURL(item),'Полная карточка','outline')+(o?btn('pane:0','К заказу','link'):'')+'</div>';
  if(!view)return summary+btn('loadRecord','Журнал касаний','link');
  const labels={created:'Карточка создана',updated:'Изменения',note_added:'Заметка',note:'Заметка',archived:'В архиве',restored:'Восстановление'};
  return summary+'<div class="space">'+top('Журнал касаний',view.edit?btn('recordNote','+ Записать','link'):'')+
    (view.logs.map(e=>'<div class="log"><small>'+esc([when(e.at),e.actorName].filter(Boolean).join(' · '))+'</small><p class="note">'+esc(e.note||labels[e.kind]||'Изменение в CRM')+'</p></div>').join('')||empty('Записей пока нет.'))+
    (view.next!=null?btn('older','Ещё записи','link'):'')+btn('loadRecord','Обновить','link')+'</div>';
}
async function loadRecord(older=false){
  const o=currentOrder(),c=screen.page==='crm'?contactPreview():null;
  if(!crmSession||(!o&&!c))return;
  const key=contactKey(o,c),prior=older&&cache.record?.key===key?cache.record:null;
  const seq=++recordSeq;
  const valid=()=>current()&&seq===recordSeq;
  cache.record={key,waiting:true};render();
  try{
    const me=await crmCall({action:'me'}),u=me.user;
    if(!valid())return;
    if(me.accessVersion!==1||!u||u.mustChange||u.smmProject||me.identityVersion>=796&&!u.emailVerified||u.access?.sections?.contacts==='none')throw Error('access');
    let id=c?.id;
    const email=normalMail(o?.buyerEmail);
    if(o){
      if(!email)throw Error('unmatched');
      const list=await crmCall({action:'find_email',email});
      if(!valid())return;
      if(list.items.length>1||list.total>1)throw Error('duplicates');
      if(!list.items[0]?.id||list.items[0].archived)throw Error('unmatched');
      id=list.items[0].id;
    }
    const {entity:item}=await crmCall({action:'get',type:'contacts',id});
    if(!valid())return;
    if(!item||item.id!==id||item.mergedInto||item.archived||item.archivedAt||o&&!item.emails?.some(v=>normalMail(v)===email)||prior&&prior.item.id!==id)throw Error('unmatched');
    const result=await crmCall({action:'timeline',type:'contacts',id,offset:prior?.next||0});
    if(!valid())return;
    if(!Array.isArray(result.items))throw Error('shape');
    const access=u.access;
    const edit=u.role!=='viewer'&&(!access||((!access.sections?.contacts||access.sections.contacts==='write')&&(access.editScope==='all'||item.ownerId===u.id)));
    cache.record={key,item,edit,logs:[...(prior?.logs||[]),...result.items],next:result.next};
  }catch(err){
    if(!valid())return;
    cache.record={key,message:({unmatched:'Нет однозначного совпадения. Проверьте контакт в CRM.',duplicates:'Для этого адреса нужно выбрать контакт вручную.',access:'Проверьте доступ к контактам в CRM.'})[err.message]||'Не удалось открыть карточку. Проверьте вход в CRM.'};
  }
  render();
}
function noteForm(){
  const view=cache.record;
  if(!view?.edit||!crmSession||view.key!==contactKey(currentOrder(),contactPreview()))return;
  const item=view.item,ref=currentOrder(),prefix=ref?'Заказ '+shortTitle(ref)+' · ':'';
  const mark=modal('Запись в CRM','<p class="sub">'+esc(prefix+(item.name||'Контакт'))+'</p><form><label>Итог разговора<textarea class="ym-disable-keys" name="text" rows="5" required maxlength="'+(4000-prefix.length)+'"></textarea></label><p class="warning" role="alert"></p><div class="foot"><button class="white" type="submit">Сохранить заметку</button>'+btn('close','Отмена')+'</div></form>');
  const form=$('#modal form'),submit=form.querySelector('button');
  let last='',requestId;
  form.onsubmit=async ev=>{
    ev.preventDefault();if(!current()||saving||mark!==modalSeq)return;
    const value=form.elements.text.value.trim();
    if(!value){form.elements.text.focus();return;}
    if(last!==value){last=value;requestId=crypto.randomUUID().replace(/-/g,'');}
    submit.disabled=saving=true;
    try{
      await crmCall({action:'note_add',type:'contacts',id:item.id,text:prefix+value,request_id:requestId});
      if(!current()||mark!==modalSeq)return;
      editDirty=saving=false;closeModal();toast('Заметка сохранена в CRM');loadRecord();
    }catch{if(current()&&mark===modalSeq)form.querySelector('[role=alert]').textContent='Нет подтверждения записи. Проверьте журнал до повтора.';}
    finally{if(mark===modalSeq){saving=submit.disabled=false;}}
  };
}
function contactResults(){
  const data=cache.people,roles={viewer:'Зритель',partner:'Партнёр',artist:'Артист',press:'Пресса',supplier:'Подрядчик',other:'Другое'};
  if(!crmSession)return empty('Для контактов нужен личный вход в CRM.')+link('/admin/crm/','Войти в CRM','white');
  const head='<div class="searchbox">'+searchInput('Имя, почта или метка')+'</div>';
  if(!data)return head+notice(data,'контакты CRM');
  const selected=choice(data.items,c=>c.id);
  return split(top('Контакты · '+data.total)+head+data.items.map((c,i)=>entry('contact:'+i,c===selected,c.name||'Без имени',
    [(c.roles||[]).map(r=>roles[r]||r).join(', '),c.city,c.emails?.[0]||c.phones?.[0]].filter(Boolean).join(' · '),'','','',true)).join('')+
    (!data.items.length?empty('Совпадений нет.'):'')+pagination(screen.offset>0,screen.offset+data.items.length<data.total),
    selected?crmBlock(null,selected):'','Контакты');
}
function crmPage(){
  return '<div class="jump">'+link('/admin/crm/?workTab=contacts&deskNew=contact','Новый контакт','outline')+
    link('/admin/crm/?workTab=audience&group=casting#audience','Актёры и кастинг','outline')+link('/admin/crm/#audience','Аудитория','outline')+
    link('/admin/crm/','Вся CRM','outline')+'</div><div id="results">'+contactResults()+'</div>';
}
function guestPage(e){
  const data=cache.guests,jump=link(legacy('participants','&workEvent='+url(e.ref)),'Все инструменты участников','outline');
  if(!data||data.event.ref!==e.ref)return notice(data||data===null?null:false,'гостей')+jump;
  const V=AelitaParticipantsView,groups=['ticket','invite','registration'].map(basis=>V.select(data,{basis,status:'expected'}));
  const rows=groups[screen.guest].filter(p=>!screen.search||V.norm([p.name,...(p.originalNames||[]),...p.sources.map(x=>x.label)].join(' ')).includes(V.norm(screen.search)));
  const shown=rows.slice(0,screen.limit),chosen=choice(shown,p=>p.id??data.rows.indexOf(p));
  const items=shown.map((p,i)=>entry('guestInfo:'+data.rows.indexOf(p),p===chosen,p.name||'Гость',V.modeLabel[p.mode],V.stateLabel(p,{}),'','',true)).join('');
  return tabs(['По билетам','Приглашённые','Регистрации'].map((t,i)=>t+' · '+groups[i].length),screen.guest,'guest')+
    (data.partial?'<p class="warning">Список неполный. Проверьте источники в разделе участников.</p>':'')+
    split('<div class="searchbox">'+searchInput('Имя гостя или основание')+'</div>'+(items||empty(screen.search.trim()?'Нет совпадений в этой группе. Проверьте другие основания или очистите поиск.':'В этой группе нет ожидаемых гостей.'))+
      (rows.length>screen.limit?btn('more','Показать ещё'):'')+'<div class="foot">'+jump+'</div>',
      chosen?top(chosen.name||'Гость',avatar(chosen.name))+line('Формат',V.modeLabel[chosen.mode])+line('Статус',V.stateLabel(chosen,{}))+
        (chosen.arrivalLabel?line('Вход',chosen.arrivalLabel):'')+chosen.sources.map(x=>line('Основание',V.sourceLabel(x))).join('')+
        (chosen.possibleDuplicate||chosen.identityConflict?'<p class="warning">Проверьте совпадение имён в списке участников.</p>':'')+'<div class="foot">'+jump+'</div>':'','Гости');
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
const eventAddress=ref=>location.origin+legacy('participants','&workEvent='+url(ref));
function concernsEvent(task,ref){
  return taskRefs(task.description).some(r=>r.kind==='workEvent'?r.id===ref:
    (cache.orders||[]).some(o=>o.orderId===r.id&&o.performanceId&&ref==='tickets:'+o.performanceId));
}
function linkedTasks(o){
  const href=location.origin+fullOrder(o),items=new Map();
  for(const t of cache.tasks?.items||[]){
    if(t.description?.split('\n').includes(href))items.set(t.id,t);
  }
  for(const t of cache.links.get(o.orderId)||[])if(!items.has(t.id))items.set(t.id,t);
  const links=[...items.values()];
  return links.length?'<div class="space">'+top('Связанные задачи')+links.map(t=>row('related:'+url(t.id),t.title,t.status||'Открыть в CREW',icon('next'))).join('')+'</div>':'';
}
function originOrder(t){
  if(!cache.orders)return;
  const lines=String(t.description||'').split('\n');
  return cache.orders.find(o=>lines.includes(location.origin+fullOrder(o))||cache.links.get(o.orderId)?.some(link=>link.id===t.id));
}
async function relatedTask(id){
  const o=currentOrder(),t=(cache.links.get(o?.orderId)||[]).find(t=>t.id===id)||cache.tasks?.items?.find(t=>t.id===id);
  if(!t||!o)return;
  const mark=modal('Задача CREW',empty('Открываем задачу…'));
  try{
    const r=await crew('crew_task',{id,project:t.project||group});
    if(!current()||mark!==modalSeq)return;
    const task=r.task;
    if(task.id!==id)throw Error('mismatch');
    const list=cache.links.get(o.orderId)||[];
    cache.links.set(o.orderId,[task,...list.filter(v=>v.id!==id)]);
    render();
    modal(task.title,taskInfo(task)+'<div class="foot">'+btn('close','К заказу','white')+btn('editRelated','Изменить')+'</div>');
    $('[data-c="editRelated"]').onclick=()=>taskForm(task);
  }catch{if(current()&&mark===modalSeq)modal('Задача CREW',empty('Не удалось открыть задачу.')+link('/admin/crew-ops/','Открыть CREW'));}
}
function taskInfo(t){
  const refs=taskRefs(t.description);
  const actions=refs.map(r=>{
    const index=r.kind==='workEvent'?(cache.events||[]).findIndex(e=>e.ref===r.id):-1;
    if(index>=0)return btn('event:'+index,'К событию · '+esc(showTitle(cache.events[index])),'link');
    if(r.kind==='workOrder'&&originOrder(t))return '';
    return link(r.href,r.kind==='workOrder'?'К заказу':'К событию');
  }).join(' ');
  return actions+line('Статус',t.status)+line('Исполнители',t.assignees?.join(', ')||'Не назначены')+
    line('Срок',t.deadline?calendar(t.deadline)+' '+t.deadline.slice(0,4):'Без срока',t.deadline&&t.deadline<day(Date.now())&&!['Готово','Отменена'].includes(t.status)?'warn':'')+
    line('Приоритет',t.priority||'Не задан')+
    '<p class="note">'+esc(String(t.description||'').split('\n').filter(a=>!refs.some(ref=>ref.line===a)).join('\n'))+'</p>';
}
function taskWorkspace(){
  const data=cache.tasks;
  const picker=cache.projects?.length?'<select id="group" aria-label="Проект CREW">'+opts(cache.projects.map(p=>[p.id,p.name]),group)+'</select>':'';
  const event=screen.page==='event'?eventItem():null;
  const header=top('Задачи CREW',btn('newTask','Новая задача','link'))+'<div class="tools">'+picker+link('/admin/crew-ops/','Состав и расписание','outline')+'</div>'+
    tabs(['В работе','Завершены','Все задачи'],event?screen.taskTab:screen.tab,event?'taskTab':'tab');
  if(!data)return header+notice(data,'задачи CREW');
  const chosen=choice(data.items,t=>t.id);
  const list=data.items.map((t,i)=>entry('pickTask:'+i,t===chosen,t.title,(t.assignees||[]).join(', ')||'Без исполнителя',t.deadline?calendar(t.deadline):'',t.status,
    ['Готово','Отменена'].includes(t.status)?'ok':t.deadline&&t.deadline<day(Date.now())?'warn':'')).join('')||empty('В этом списке пока нет задач.');
  let card='';
  if(chosen){
    const i=data.items.indexOf(chosen),o=originOrder(chosen),done=['Готово','Отменена'].includes(chosen.status);
    card=top(chosen.title)+taskInfo(chosen)+(o?btn('origin:'+cache.orders.indexOf(o),'‹ Заказ '+esc(shortTitle(o)),'link'):'')+
      '<div class="foot">'+btn('check:'+i,done?'Вернуть в работу':'Завершить задачу','white')+btn('task:'+i,'Изменить')+'</div>';
  }
  return header+(event?'<p class="sub context">Задачи проекта по событию «'+esc(showTitle(event))+'».</p>':'')+
    split(list+pagination(data.page>1,data.page<data.pages),card,'К задачам');
}
let mediaSeq=0;
function isMedia(){return screen.page==='media'||screen.page==='event'&&screen.tab===5;}
async function loadMedia(){
  const seq=++mediaSeq;
  cache.queue=null;
  try{
    if(!cache.channels){
      const projects=await crew('social_projects');
      if(!current()||seq!==mediaSeq||!isMedia())return;
      if(!Array.isArray(projects.projects))throw Error('shape');
      cache.channels=projects.projects;
    }
    if(!cache.channels.some(p=>p.id===screen.channel))screen.channel=cache.channels[0]?.id;
    const data=screen.channel?await crew('social_list',{project:screen.channel,view:['queue','review','history','all'][screen.mediaTab],page:screen.mediaPage}):{posts:[],page:1,pages:1};
    if(!current()||seq!==mediaSeq||!isMedia())return;
    if(!Array.isArray(data.posts))throw Error('shape');
    cache.queue=data;
  }catch{if(!current()||seq!==mediaSeq||!isMedia())return;cache.queue=false;}
  render();
}
function canOpenRandomizer(){
  const staff=window.AelitaStaffSession?.read?.();
  return !!staff?.crmToken && staff.user?.role==='owner' && !staff.user?.disabled && !staff.user?.mustChange;
}
function mediaPage(){
  const data=cache.queue;
  const target='/admin/social-posts/'+(screen.channel?'?project='+url(screen.channel):'');
  const nav='<div class="jump">'+(cache.channels?.length?'<select id="channel" aria-label="Проект публикаций">'+opts(cache.channels.map(p=>[p.id,p.name]),screen.channel)+'</select>':'')+
    link(target+'#social-form','Редактор публикаций','outline')+(canOpenRandomizer()?link('/admin/randomizer/','Рандомайзер','outline'):'')+link(legacy('news'),'Рассылки','outline')+link('/admin/mail-texts/','Тексты писем','outline')+link('/admin/bot/','Админка бота','outline')+'</div>';
  if(!data)return nav+notice(data,'публикации');
  const header=tabs(['В очереди','На сверке','История','Все'],screen.mediaTab,'mediaTab');
  const names={telegram:'Telegram',vk:'ВКонтакте',instagram:'Instagram'};
  const channels=p=>Object.keys(names).filter(k=>p.platforms?.[k]);
  const label=p=>p.status==='published'?'Опубликовано':p.status==='skipped'?'Отменено':p.status==='imported'?'Из прежней очереди':
    Object.values(p.delivery?.channels||{}).some(s=>s.state==='review')?'Нужна сверка':p.awaitingApproval?'Ждёт подтверждения':channels(p).some(k=>p.publishedAt?.[k])?'Частично опубликовано':p.approvedAt?'Подтверждено':'В очереди';
  const post=choice(data.posts,p=>p.id);
  const list=data.posts.map((p,i)=>entry('post:'+i,p===post,p.label||'Публикация',when(p.scheduledAt),channels(p).map(k=>names[k]).join(' · '),label(p),p.awaitingApproval?'warn':'')).join('')||empty('Нет публикаций в этом разделе.');
  const detail=post?'<p class="cap">'+esc(when(post.scheduledAt))+'</p>'+top(post.label||'Публикация')+tag(label(post))+
    channels(post).map(k=>'<div class="space">'+top(names[k])+'<p class="note">'+esc(post.platforms[k].text||'Без текста')+'</p></div>').join('')+
    '<div class="foot">'+link(target+'&deskView='+['queue','review','history','all'][screen.mediaTab]+'&deskPage='+Number(data.page||1)+'&deskPost='+url(post.id),'Открыть в очереди','white')+'</div>':'';
  return nav+header+(screen.page==='event'?'<p class="sub context">Публикации всего выбранного проекта.</p>':'')+split(list+pagination(data.page>1,data.page<data.pages),detail,'К публикациям');
}
function financePage(){
  const orders=cache.orders;
  const header='<div class="jump">'+link(legacy('statistics'),'Статистика и Timepad','outline')+link(legacy('metrika'),'Яндекс Метрика','outline')+link(legacy('refunds'),'Возвраты','outline')+
    link(legacy('money'),'Подписки и карты','outline')+link('/admin/promocodes/','Промокоды','outline')+'</div>';
  if(!orders)return header+notice(orders,'продажи');
  const paidOrders=orders.filter(paid),byEvent=new Map();
  for(const o of paidOrders){
    const id=o.performanceId||o.productionTitle||'Без названия';
    const item=byEvent.get(id)||{name:o.productionTitle||'Без названия',source:o.performanceId,sum:0,count:0};
    item.sum+=Math.round(Number(o.totalAmount||0)*100);item.count++;byEvent.set(id,item);
  }
  return header+'<div class="grid">'+sales(orders)+'<section class="panel">'+top('За весь период')+
    line('Сумма оплат',rub(paidOrders.reduce((n,o)=>n+Math.round(Number(o.totalAmount||0)*100),0)/100))+
    line('Оплаченные заказы',paidOrders.length)+line('Ошибки чеков',paidOrders.filter(o=>o.receiptStatus==='failed').length)+
    '<div class="foot">'+btn('sales:paid','К оплатам','white')+btn('sales:issues','На контроле')+'</div></section></div>'+
    '<div class="space">'+top('По показам')+'<p class="sub context">Оплаты АЭЛИТЫ до возвратов, без тестовых заказов. Внешние продажи — в статистике.</p>'+
    ([...byEvent.values()].slice(0,screen.limit).map(p=>{
      const event=cache.events?.findIndex?.(e=>e.kind==='tickets'&&e.sourceId===p.source);
      return event>=0?row('paidFor:'+event,p.name,'Оплачено заказов · '+p.count,tag(rub(p.sum/100))):line(p.name+' · '+p.count,rub(p.sum/100));
    }).join('')||empty('Нет оплаченных заказов.'))+(byEvent.size>screen.limit?btn('more','Показать ещё'):'')+'</div>';
}
function sections(){
  return '<div class="jump">'+link(legacy('inbox'),icon('mail')+'Входящие','outline')+
    btn('go:finance',icon('bill')+'Финансы')+
    link('/admin/crm/?workTab=audience&group=casting#audience','Актёры и кастинг','outline')+'</div>';
}
function eventNav(e){
  const art=whiplash(e)?(portrait?'portrait':'light'):'';
  return '<div class="eventNav">'+btn('go:events','‹ Афиша','link')+btn('manage','Управление событием','link')+'</div>'+
    '<div class="ribbon '+art+'">'+(art?'<img alt="" src="'+(portrait?'/images/katya-abdulova-club-chair.jpg':base+'cover.webp')+'">':'')+'<p class="cap">'+esc(eventType(e))+'</p><h2>'+esc(showTitle(e))+'</h2><p>'+esc(showWhen(e))+'</p></div>'+
    tabs(['Обзор','Статистика','Заказы','Гости','Задачи','Медиа'],screen.tab);
}
function applyTheme(toggle=false){
  let light=host.hasAttribute('data-light');
  if(toggle)light=!light;
  try{if(toggle)localStorage.setItem('aelita:desk:theme',light?'light':'dark');else light=localStorage.getItem('aelita:desk:theme')==='light';}catch{}
  host.toggleAttribute('data-light',light);
  const button=$('[data-c="theme"]');
  button.innerHTML=icon(light?'moon':'sun');
  button.title=light?'Тёмная тема':'Светлая тема';
  button.setAttribute('aria-label',button.title);
}
function isTasks(){return screen.page==='team'||screen.page==='event'&&screen.tab===4;}
function hydrate(){
  if(screen.page==='crm')loadContacts();
  if(screen.page==='event'&&screen.tab===3)loadGuests();
  if(isMedia())loadMedia();
}
function selectTab(i,isGuest=false){
  const leavingTasks=isTasks();
  savePosition();resetFocus();clearTimeout(crmTimer);
  const next={...initial(),page:screen.page,event:screen.event,tab:isGuest?screen.tab:i,guest:isGuest?i:0};
  const saved=seats.get(scope(next));
  screen=saved?{...saved.screen,detail:false}:next;
  if(isTasks()||leavingTasks)loadCrew();
  hydrate();render();restorePosition(saved?.y);
}
function viewPane(i){
  if(!currentOrder())return;
  resetFocus();screen.pane=i;
  if(i===1)loadRecord();
  if(i===3)readMail(currentOrder());
  render();
  if(narrow.matches)restorePosition();
}


function pagination(prev,next){
  return prev||next?'<div class="foot">'+(prev?btn('prev','Назад'):'')+(next?btn('next','Далее'):'')+'</div>':'';
}
async function loadContacts(){
  const id=++crmSeq;
  cache.people=null;
  if(!crmSession)return;
  try{
    const result=await request('https://api.aelita-production.ru/crm',{action:'list',type:'contacts',search:screen.search.trim(),offset:screen.offset},true);
    if(!current()||id!==crmSeq)return;
    if(!Array.isArray(result.items))throw Error('shape');
    cache.people=result;
  }catch{if(!current()||id!==crmSeq)return;cache.people=false;}
  if(screen.page==='crm')render();
}
async function loadCrew(){
  const n=++crewSeq;
  cache.tasks=null;
  cache.links.clear();
  try{
    if(!cache.projects){
      const response=await crew('crew_projects',{scope:'active'});
      if(n!==crewSeq||!current())return;
      cache.projects=response.projects.filter(p=>p.tasks&&!p.archived);
      if(!cache.projects.some(p=>p.id===group))group=cache.projects[0]?.id;
    }
    const team=isTasks(),taskTab=screen.page==='event'?screen.taskTab:screen.tab;
    const view=team?['open','done','all'][taskTab]:screen.page==='orders'?'all':'open';
    const eventRef=team&&screen.page==='event'?screen.event:'';
    const read=page=>crew('crew_tasks',{project:group,view,page});
    let result=group?await read(team&&!eventRef?screen.taskPage:1):{items:[],pages:0,total:0};
    if(n!==crewSeq||!current())return;
    if(!Array.isArray(result.items))throw Error('shape');
    // Filter all pages of this project, then paginate the relevant tasks.
    if(group&&(eventRef||screen.page==='orders'||screen.page==='event')){
      const rows=new Map(result.items.map(t=>[t.id,t]));
      const last=result.pages;
      for(let page=2;page<=last;page++){
        const part=await read(page);
        if(n!==crewSeq||!current())return;
        if(part.pages!==last||part.page!==page||part.total!==result.total)throw Error('task_list_changed');
        for(const task of part.items)rows.set(task.id,task);
      }
      if(last>1&&rows.size!==result.total)throw Error('task_list_changed');
      const items=[...rows.values()];
      if(eventRef){
        const matches=items.filter(t=>concernsEvent(t,eventRef));
        const pages=Math.max(1,Math.ceil(matches.length/20)),page=Math.min(screen.taskPage,pages);
        result={...result,total:matches.length,pages,page,items:matches.slice((page-1)*20,page*20)};
        screen.taskPage=page;
      }else result={...result,items};
    }
    cache.tasks=result;
    if(eventRef)cache.taskSource=eventRef;
  }catch{if(n!==crewSeq||!current())return;cache.tasks=false;}
  if(isTasks()||['today','orders','event'].includes(screen.page))render();
}
function taskRows(home=false){
  const data=cache.tasks;
  if(!data)return notice(data,'задачи CREW')+link('/admin/crew-ops/','Открыть CREW');
  const today=day(Date.now());
  const html=data.items.slice(0,home?3:undefined).map((t,i)=>{
    const done=['Готово','Отменена'].includes(t.status),due=t.deadline;
    const sub=[(t.assignees||[]).join(', ')||'Без исполнителя',!due?'Без срока':due===today?'Сегодня':calendar(due)+(due.slice(0,4)!==today.slice(0,4)?' '+due.slice(0,4):'')].join(' · ');
    return '<div class="row task '+(done?'done':'')+'">'+
      btn('check:'+i,'<i>'+(done?icon('tick'):'')+'</i>','check','aria-label="'+esc((done?'Вернуть в работу':'Завершить')+' · '+t.title)+'"')+
      btn('task:'+i,esc(t.title)+'<small class="'+(!done&&due&&due<today?'warn':'')+'">'+esc(sub)+'</small>','flex')+
      (!home?tag(t.status):'')+'</div>';
  }).join('');
  return (html||empty('В этом списке пока нет задач.'))+(!home?pagination(data.page>1,data.page<data.pages):'');
}
function crewError(err){
  return ({crew_task_conflict:'Задачу уже изменили. Обновите список перед правкой.',crew_task_locked:'Задачи доступны только для чтения.',
    bad_task_title:'Укажите название задачи.',invalid_assignees:'Состав проекта изменился. Проверьте исполнителей.'})[err.message]||'Не удалось подтвердить результат. Проверьте задачу в CREW.';
}
async function toggleTask(i){
  if(saving||!cache.tasks)return;
  const t=cache.tasks.items[i],done=['Готово','Отменена'].includes(t.status);
  const mark=modal(done?'Вернуть в работу?':'Завершить задачу?','<p class="note">'+esc(t.title)+'</p><div class="foot">'+
    btn('close','Отмена')+btn('confirmTask:'+i,done?'Вернуть в работу':'Завершить','white')+'</div><p role="alert" class="warning space"></p>');
  const button=$('[data-c^="confirmTask:"]');
  button.onclick=async()=>{
    if(saving||!current())return;
    saving=true;button.disabled=true;
    try{
      await crew('crew_task_status',{id:t.id,project:t.project,revision:t.revision,status:done?'В работе':'Готово'});
      if(mark!==modalSeq||!current())return;
      saving=false;closeModal();toast(done?'Задача снова в работе':'Задача завершена');loadCrew();
    }catch(error){if(mark===modalSeq&&current())$('#modal [role=alert]').textContent=crewError(error);}
    finally{if(mark===modalSeq&&button.isConnected){button.disabled=false;saving=false;}}
  };
}
async function taskForm(t,order){
  const project=t?.project||group||'_team';
  const mark=modal(t?'Задача CREW':'Новая задача',empty('Загружаем исполнителей…'));
  try{
    if(t&&typeof t.description!=='string'){
      const detail=await crew('crew_task',{id:t.id,project});
      if(mark!==modalSeq||!current())return;
      if(detail.task?.id!==t.id)throw Error('mismatch');
      t=detail.task;
    }
    const owner=await crew('crew_project',{project});
    if(mark!==modalSeq||!current())return;
    if(!owner.project?.tasks||owner.project.archived)throw Error('crew_task_locked');
    const names=[...new Set([...(t?.assignees||[]),...owner.participants.filter(p=>p.assignable).map(p=>p.name)])];
    const event=screen.page==='event'?eventItem():null;
    const ref=order?.performanceId?'tickets:'+order.performanceId:event?.ref;
    const targets=t?taskRefs(t.description).map(x=>x.line):[order&&location.origin+fullOrder(order),ref&&eventAddress(ref)].filter(Boolean);
    const title=order?(problem(order)||'Проверить заказ')+' · № '+(order.orderNumber||order.orderId):t?.title||'';
    const note=order?[order.productionTitle,when(order.eventDatetime)].filter(Boolean).join('\n'):t?String(t.description||'').split('\n').filter(x=>!targets.includes(x)).join('\n'):(event?showTitle(event)+' · '+when(event.datetime):'');
    const formId=modal(t?'Задача CREW':'Новая задача','<form><p class="sub">'+esc(owner.project.name)+(t?' · '+esc(t.status):'')+'</p>'+
      '<label>Задача<input maxlength="3000" name="title" value="'+esc(title)+'" required></label>'+
      '<label>Срок по Москве<input type="date" name="deadline" value="'+esc(t?t.deadline:day(Date.now()))+'"></label>'+
      '<label>Приоритет<select name="priority">'+opts(owner.priorities.map(p=>[p,p]),t?.priority||'Средний')+'</select></label>'+
      (names.length?'<details><summary>Исполнители · '+esc(t?.assignees?.join(', ')||'Выбрать')+'</summary>'+names.map(name=>'<label class="check-person"><input type="checkbox" name="person" value="'+esc(name)+'" '+(t?.assignees?.includes(name)?'checked':'')+'>'+esc(name)+'</label>').join('')+'</details>':'')+
      (targets.length?'<p class="sub">Связи · '+targets.map(h=>h.endsWith('#orders')?'Заказ':'Мероприятие').join(' · ')+'</p>':'')+
      '<label>Описание<textarea name="description" rows="3" maxlength="'+(30000-targets.join('\n').length-1)+'">'+esc(note)+'</textarea></label>'+
      '<p class="warning" role="alert"></p><div class="foot"><button class="white" type="submit">Сохранить</button>'+btn('close','Отмена')+'</div></form>');
    const id=t?.id||'W'+crypto.randomUUID();
    const form=$('form');
    form.onsubmit=async ev=>{
      ev.preventDefault();if(saving||!current()||formId!==modalSeq)return;
      const fd=new FormData(form),name=fd.get('title').trim();
      if(!name){form.elements.namedItem('title').focus();return;}
      saving=true;form.querySelector('[type=submit]').disabled=true;
      try{
        await crew(t?'crew_task_edit':'crew_task_create',{project,id,...(t?{revision:t.revision}:{}),title:name,
          deadline:fd.get('deadline'),priority:fd.get('priority'),assignees:fd.getAll('person'),description:[fd.get('description').trim(),...targets].filter(Boolean).join('\n')});
        if(formId!==modalSeq||!current())return;
        saving=editDirty=false;closeModal();toast('Сохранено в CREW');
        if(order){
          const links=cache.links.get(order.orderId)||[];
          cache.links.set(order.orderId,[{id,project,title:name},...links]);render();loadCrew();
        }else{
          if(t)for(const [key,links] of cache.links)cache.links.set(key,links.map(x=>x.id===t.id?{...x,title:name}:x));
          if(!t&&!isTasks()&&event)go('event',{event:event.ref,tab:4,choice:id});
          else if(!t&&!isTasks())go('team');
          else{
            if(!t){if(screen.page==='event')screen.taskTab=0;else screen.tab=0;screen.taskPage=1;screen.choice=id;}
            loadCrew();render();
          }
        }
      }catch(error){if(formId===modalSeq&&current())form.querySelector('[role=alert]').textContent=crewError(error);}
      finally{if(form.isConnected){saving=false;form.querySelector('[type=submit]').disabled=false;}}
    };
  }catch(error){if(mark===modalSeq&&current())modal('Задачи CREW',empty(crewError(error))+link('/admin/crew-ops/','Открыть CREW','white'));}
}
function allTools(){
  if(window.AelitaWorkMenu?.open({
    reload:()=>{load();toast('Обновляем данные…');},
    exit:()=>document.getElementById('logoutBtn').click(),
    exitAll:crmSession?()=>document.getElementById('logoutAllBtn').click():null
  }))return;
  const sections=[
    ['Рабочий кабинет',[['Медиа','/admin/?view=desk#desk-media'],['Полный режим','overview']]],
    ['Работа компании',[['Обзор','overview'],['Показы','shows'],['Заказы','orders'],['Пригласительные','invites'],['Участники','participants'],['Регистрации','events'],['Контролёры','staff'],['Входящие','inbox']]],
    ['Продажи и аналитика',[['Статистика','statistics'],['Яндекс Метрика','metrika'],['Возвраты','refunds'],['Подписки и карты','money'],['Промокоды','/admin/promocodes/']]],
    ['Команда и CRM',[['Контакты и проекты','/admin/crm/'],['Аудитория и кастинг','/admin/crm/#audience'],['Клиенты','clients'],['Приложение команды','/admin/team/'],['Состав и расписание','/admin/crew-ops/'],['Админка бота','/admin/bot/'],['Справочник','/admin/directory/']]],
    ['Контент',[['Мастер событий','/admin/events/'],['Автопостинг','/admin/social-posts/'],...(canOpenRandomizer()?[['Рандомайзер','/admin/randomizer/']]:[]),['Рассылки','news'],['Тексты писем','/admin/mail-texts/'],['Сайт','site'],['ИИ · Тест','ai']]],
    ['Редакторы и приложения',[['Редактор сайта','/admin/editor/'],['Новые страницы','/admin/pages/'],['Меню и афиша','/admin/site-nav/'],['Модерация «Ответишь?»','/admin/oderzhimost/'],['Контроль билетов','/tickets-scan/'],['Контроль регистраций','/events-scan/'],['Mini App зрителя','/miniapp/'],['Mini App CREW','/miniapp/crew/']]]
  ];
  modal('Все разделы','<p class="sub">АЭЛИТА ПРОДАКШЕН'+(AelitaStaffSession.read()?.user?.name?' · '+esc(AelitaStaffSession.read().user.name):'')+'</p>'+
    '<div class="foot">'+btn('reload','Обновить','white')+link('/','На сайт','outline')+btn('exit','Выйти')+'</div>'+
    sections.map(([title,items])=>'<h3 class="label">'+title+'</h3><div class="section-list">'+items.map(([t,h])=>link(h.startsWith('/')?h:legacy(h),t)).join('')+'</div>').join('')+
    (crmSession?'<div class="foot">'+btn('exitAll','Выйти на всех устройствах')+'</div>':''));
}
function todayResults(){
  const q=screen.search.trim();
  if(!q)return '';
  const list=cache.orders?AelitaWork.rankOrders(cache.orders,q):null;
  const results=list?list.slice(0,3).map(o=>row('match:'+cache.orders.indexOf(o),shortTitle(o)+' · '+buyer(o),
    [o.productionTitle,when(o.eventDatetime),ORDER_STATUS_LABELS[o.status]].filter(Boolean).join(' · '))).join(''):notice(cache.orders,'заказы');
  const more=list?.length>3?btn('searchOrders','Другие заказы · '+list.length,'link'):'';
  const people=crmSession?btn('searchPeople','В контактах CRM','outline'):'';
  return '<section class="panel">'+(results||empty('В заказах совпадений нет.'))+'<div class="foot">'+more+people+'</div></section>';
}
function home(){
  return '<div class="searchbox">'+searchInput('Заказ, билет или контакт')+'</div>'+
    '<div id="todayResults" aria-live="polite">'+todayResults()+'</div><div id="todayMain">'+todayMain()+'</div>';
}
function todayMain(){
  const selected=cache.projects?.find?.(p=>p.id===group);
  const postponed=cache.events?.find?.(e=>AelitaWorkEventTime.postponed?.(e));
  return sections()+'<div class="attention" id="attention">'+attentionLinks()+'</div>'+(postponed?'<div class="panel">'+row('event:'+cache.events.indexOf(postponed),showTitle(postponed),showWhen(postponed),tag('Перенос'))+'</div>':'')+'<div class="grid">'+hero(cache.events&&nearest(cache.events))+sales(cache.orders)+'</div><div class="grid">'+issues(cache.orders)+
    '<section class="work">'+top('Задачи CREW',btn('go:team','Вся команда','link'))+(selected&&group!=='_team'?'<small>'+esc(selected.name)+'</small>':'')+taskRows(true)+'</section></div>';
}
function render(){
  if(!root||!current())return;
  host.dataset.page=screen.page;
  const page=screen.page,target=page==='event'?'events':page;
  const focused=root.activeElement,wasInput=focused?.id==='query',cursor=wasInput?focused.selectionStart:0;
  $('nav').innerHTML=Object.entries(pages).map(([k,t])=>btn('go:'+k,icon(k)+t,target===k?'active':'',target===k?'aria-current="page"':'')).join('');
  const n=cache.orders&&cache.orders.filter(problem).length;
  $('.inbox b').hidden=!n;$('.inbox b').textContent=n||'';
  $('[data-c="issues"]').setAttribute('aria-label','Ошибки заказов'+(typeof n==='number'?' · '+n:''));
  $('.date').textContent=upper(format(Date.now(),{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/ г\.$/,''));
  $('h1').textContent=pages[page]||deskTitles[page]||(eventItem()?showTitle(eventItem()):'Событие');
  // Keep the actual input mounted during IME composition and background data loads.
  if(page==='today'&&wasInput&&$('#todayMain')){
    $('#todayResults').innerHTML=todayResults();
    $('#todayMain').innerHTML=todayMain();
    return;
  }
  $('#content').innerHTML=({today:home,events:eventsPage,orders:()=>orderView(cache.orders),crm:crmPage,team:taskWorkspace,event:eventPage,media:mediaPage,finance:financePage})[page]();
  host.toggleAttribute('data-open',!!$('.inspect'));
  host.toggleAttribute('data-event',page==='event'&&!!eventItem());
  if(screen.restoreY>0)restorePosition(screen.restoreY);
  if(wasInput&&$('#query')){$('#query').focus({preventScroll:true});$('#query').setSelectionRange(cursor,cursor);}
}
function openSales(filter){
  if(screen.page==='event'&&filter!=='global'){
    go('event',{event:screen.event,tab:2,filter});
  }else go('orders',{filter:filter==='global'?'issues':filter});
}
function inputs(e){
  if(!current())return;
  if(e.target.closest('form'))editDirty=true;
  if(e.target.id!=='query')return;
  if(screen.page==='today'&&e.isComposing)return;
  forgetSelection();screen.search=e.target.value;screen.limit=50;screen.offset=0;
  if(screen.page==='today'){
    $('#todayResults').innerHTML=todayResults();
    return;
  }
  if(screen.page==='crm'){
    clearTimeout(crmTimer);++crmSeq;cache.people=null;crmTimer=setTimeout(loadContacts,300);
  }
  render();
}
function setFilter(value){forgetSelection();screen.filter=value;screen.limit=50;render();}
function change(e){
  if(!current())return;
  if(e.target.id==='filter')setFilter(e.target.value);
  if(e.target.id==='group'){group=e.target.value;screen.taskPage=1;forgetSelection();loadCrew();render();}
  if(e.target.id==='channel'){screen.channel=e.target.value;screen.mediaPage=1;forgetSelection();loadMedia();render();}
}
narrow.addEventListener('change',()=>{if(current()){screen.detail=false;render();}});
async function click(e){
  const control=e.target.closest('button[data-c]');
  if(!control||!current()||saving)return;
  const [cmd,v]=control.dataset.c.split(':'),i=Number(v);
  switch(cmd){
    case 'go':go(v);break;
    case 'match':{
      const o=cache.orders?.[i],q=screen.search.trim();
      if(!o||!q||!AelitaWork.orderRank(o,q))break;
      go('orders',{search:q,choice:String(o.orderId),detail:narrow.matches});
      $('.sheet')?.focus({preventScroll:true});break;
    }
    case 'searchOrders':go('orders',{search:screen.search.trim()});break;
    case 'searchPeople':if(crmSession)go('crm',{search:screen.search.trim()});break;
    case 'menu':allTools();break;
    case 'close':closeModal();break;
    case 'exit':case 'exitAll':if(closeModal())document.getElementById(cmd==='exit'?'logoutBtn':'logoutAllBtn').click();break;
    case 'reload':if(closeModal()){load();toast('Обновляем данные…');}break;
    case 'retryQueue': if(['site','bot','reviews'].includes(v))({site:loadLeadsAdmin,bot:loadAppsAdmin,reviews:loadReviewsAdmin})[v]();break;
    case 'issues':openSales('global');break;
    case 'sales':openSales(v);break;
    case 'event':go('event',{event:cache.events[i].ref});break;
    case 'tab':selectTab(i);break;
    case 'guest':selectTab(i,true);break;
    case 'guestInfo':focusRecord(cache.guests.rows[i].id??i);break;
    case 'mediaTab':screen.mediaTab=i;screen.mediaPage=1;forgetSelection();loadMedia();render();break;
    case 'post':focusRecord(cache.queue.posts[i].id);break;
    case 'taskTab':screen.taskTab=i;screen.taskPage=1;forgetSelection();loadCrew();render();break;
    case 'pickTask':focusRecord(cache.tasks.items[i].id);break;
    case 'related':relatedTask(decodeURIComponent(v));break;
    case 'theme':applyTheme(true);break;
    case 'filter':setFilter(v);break;
    case 'clearOrders':screen.search='';setFilter('all');break;
    case 'return':closeRecord();break;
    case 'pane':viewPane(i);break;
    case 'refreshMail':readMail(currentOrder());break;
    case 'loadRecord':loadRecord();break;
    case 'older':loadRecord(true);break;
    case 'recordNote':noteForm();break;
    case 'lookup':go('crm',{search:currentOrder()?.buyerEmail||''});break;
    case 'paidFor':go('event',{event:cache.events[i].ref,tab:2,filter:'paid'});break;
    case 'manage':management(eventItem());break;
    case 'cover':
      portrait=!!i;
      try{localStorage.setItem('aelita:desk:whiplash-cover',portrait?'portrait':'light');}catch{toast('Обложка выбрана до закрытия страницы');}
      render();break;
    case 'play':{
      const [title,type,author,src,about]=plays[i];
      modal(title,'<img alt="" class="dialog-art" src="'+src+'"><p class="sub">'+esc(type)+' · '+esc(author)+'</p><p class="note">'+esc(about)+'</p><div class="foot">'+
        link('/admin/events/?deskNew=show&deskTitle='+url(title),'Запланировать показ','white')+link(['/iov/','/stories/','/listen/'][i],'Страница спектакля','outline')+'</div>');
      break;
    }
    case 'more':screen.limit+=50;render();break;
    case 'origin':case 'order':{
      const o=cache.orders[i];
      if(!o)break;
      if(cmd==='order'&&(screen.page==='today'||(screen.page==='event'&&screen.tab===0))){
        const here=screen.page==='event';
        const params={filter:'issues',choice:String(o.orderId),detail:narrow.matches};
        if(here)go('event',{...params,event:screen.event,tab:2});
        else go('orders',params);
        $('.sheet')?.focus({preventScroll:true});
        break;
      }
      if(cmd==='origin'){
        const prev=[...seats.values()].reverse().find(x=>x.screen.choice===String(o.orderId)&&(x.screen.page==='orders'||x.screen.page==='event'&&x.screen.tab===2));
        if(prev)go(prev.screen.page,{...prev.screen,detail:false,pane:0});
        else go('orders',{search:String(o.orderNumber||o.orderId),choice:String(o.orderId)});
      }
      focusRecord(o.orderId);break;
    }
    case 'delivery':delivery(i);break;
    case 'contact':focusRecord(cache.people.items[i].id);loadRecord();break;
    case 'copy':try{await navigator.clipboard.writeText(decodeURIComponent(v));control.textContent='Скопировано';}catch{control.textContent='Выделите значение выше';}break;
    case 'check':toggleTask(i);break;
    case 'task':taskForm(cache.tasks.items[i]);break;
    case 'orderTask':taskForm(null,cache.orders[i]);break;
    case 'newTask':taskForm();break;
    case 'new':
      modal('Создать',row('newTask','Задачу','Исполнители и срок в CREW','','tick')+
        link('/admin/events/?deskNew=event','<span class="symbol warn">'+icon('events')+'</span><span class="flex">Событие<small>Черновик в мастере событий</small></span>','row')+
        link('/admin/crm/?workTab=contacts&deskNew=contact','<span class="symbol warn">'+icon('crm')+'</span><span class="flex">Контакт<small>Карточка в CRM</small></span>','row'));break;
    case 'prev':case 'next':{
      forgetSelection();const k=cmd==='prev'?-1:1;
      if(screen.page==='crm'){screen.offset=Math.max(0,screen.offset+50*k);loadContacts();}
      else if(isMedia()){screen.mediaPage=Math.max(1,screen.mediaPage+k);loadMedia();}
      else{screen.taskPage=Math.max(1,screen.taskPage+k);loadCrew();}
      render();window.scrollTo(0,0);break;
    }
  }
}
})();

