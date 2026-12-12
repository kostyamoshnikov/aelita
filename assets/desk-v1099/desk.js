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
paths.menu='M3 6h18M3 12h18M3 18h18';
paths.refresh='M20 5v6h-6 M4 19v-6h6 M19 10a8 8 0 0 0-15-1 M5 14a8 8 0 0 0 15-1';
const brand=`<button class="brand" data-c="go:today" aria-label="Аэлита Продакшен — сегодня">АЭЛИТА<small>ПРОДАКШЕН</small><svg viewBox="0 0 72 20" aria-hidden="true"><path d="M1 13Q29 -2 58 11" fill="none" stroke="currentColor"/><path d="M61 0Q60 10 72 12Q60 11 58 20Q59 12 47 9Q59 11 61 0" fill="currentColor"/></svg></button>`;
const bell=`<svg class="ic" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M10 20a2.2 2.2 0 0 0 4 0M12 2v2M5.5 10a6.5 6.5 0 0 1 13 0c0 3 0 5 2 7h-17c2-2 2-4 2-7Z"/></svg>`;
const plays=[['ИОВ:материал','Современная мистерия','Катя Абдулова','/images/iov-card-1.jpg','История второго рождения. Что остаётся у человека, когда он потерял всё? В основе спектакля — книга Иова и тексты Кьеркегора, Кафки и Достоевского.'],['Сюжеты. О земном и небесном','Пластический спектакль','Юлия Бычкова и компания «Короче»',base+'stage.jpg','Как выразить в движении лёгкость и тяжесть? В спектакле танец соединяет современную хореографию и традиции ручной вышивки.'],['Послушайте!','Танцевальный спектакль','Юлия Бычкова',base+'listen.jpg','Зрители становятся участниками спектакля и следят за тем, как меняются их чувства.']];

const msk='Europe/Moscow';
const format=(d,options)=>new Date(d).toLocaleString('ru-RU',{timeZone:msk,...options});
const day=d=>Number.isFinite(+new Date(d))&&d!=null?new Date(+new Date(d)+10800000).toISOString().slice(0,10):'';
const calendar=d=>format(d+'T09:00:00+03:00',{day:'numeric',month:'long'});
const when=d=>d&&day(d)?format(d,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' МСК':'Дата уточняется';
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
const active=e=>status(e).group==='current'&&(status(e).priority!==3||day(e.datetime)===day(Date.now()));
const nearest=events=>AelitaWorkEventTime.sorted(events.filter(e=>!isTest(e)&&active(e))).find(e=>status(e).priority<3);
const codeOf=locationHash=>locationHash==='#today'?'today':locationHash.replace(/^#desk-/,'');
const validPage=p=>Object.hasOwn(pages,p)||p==='event';
const initial=()=>({page:'today',tab:0,guest:0,event:'',filter:'all',search:'',limit:50,offset:0,taskPage:1});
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
  if(!getToken()||incomingHandoff||document.documentElement.lang==='en'&&q.get('view')!=='desk'||q.get('view')==='full'||(hash&&!validPage(codeOf(hash)))||
      [...q.keys()].some(k=>k!=='view')||window.AELITA_checkoutMailFocus)return false;
  stop();
  session=getToken();crmSession=staffSessionToken();group='_team';
  try{portrait=localStorage.getItem('aelita:desk:whiplash-cover')==='portrait';}catch{}
  screen=initial();
  if(hash&&validPage(codeOf(hash)))screen.page=codeOf(hash)==='event'?'events':codeOf(hash);
  host=document.createElement('div');host.id='aelita-desk';host.hidden=true;
  root=host.attachShadow({mode:'open'});
  root.innerHTML='<link rel="stylesheet" href="'+base+'workspace.css"><div class="shell"><aside>'+brand+
    '<nav aria-label="Рабочие разделы"></nav><div class="aside-foot"><div class="quick">'+btn('reload','Обновить','link')+btn('exit','Выйти','link')+'</div>'+
    btn('menu',icon('menu')+'Все разделы','more')+'</div></aside><main><header><div><p class="date"></p><h1 tabindex="-1"></h1></div><div class="actions">'+
    btn('issues',bell+'<b hidden></b>','inbox','aria-label="На контроле"')+btn('new',icon('add')+'<span>Создать</span>','add','aria-label="Создать"')+
    '</div></header><div id="content"></div></main></div><dialog aria-labelledby="title"><div id="modal"></div></dialog><div id="live" role="status"></div>';
  dlg=$('dialog');
  const owner=host;
  $('link').onload=()=>{if(host===owner&&current()){host.hidden=false;document.body.classList.add('desk-active');}};
  $('link').onerror=()=>{if(host===owner){stop();location.replace(legacy('overview'));}};
  root.addEventListener('click',click);
  root.addEventListener('input',inputs);
  root.addEventListener('change',change);
  dlg.addEventListener('cancel',e=>{e.preventDefault();closeModal();});
  dlg.addEventListener('click',e=>{if(e.target===dlg)closeModal();});
  document.body.append(host);
  history.replaceState({desk:true,page:screen.page},'',location.href);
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
  return (cache.attention||[]).map(x=>link(legacy(x.tab),icon(x.tab==='refunds'?'bill':'mail')+'<span>'+esc(x.t)+'</span>','')).join('');
}
window.AelitaDesk={start,stop,attention};
window.addEventListener('aelita-staff-session-changed',stop);
window.addEventListener('storage',e=>{if(host&&(!e.key||e.key==='aelita_admin_token')&&e.newValue!==session)stop();});
window.addEventListener('beforeunload',e=>{if(editDirty||saving){e.preventDefault();e.returnValue='';}});
window.addEventListener('pageshow',e=>{if(e.persisted&&host){if(!current())stop();else if(!editDirty&&!saving)load();}});
window.addEventListener('popstate',e=>{
  if(!host||!current())return;
  if(!closeModal()){history.pushState({desk:true,page:screen.page,event:screen.event},'',stateKey());return;}
  if(!e.state?.desk){location.reload();return;}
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
const crew=(action,fields)=>request(ADMIN_SITE_EDIT_URL,{action,...fields});
function load(){
  const n=++jobs;
  abort?.abort();abort=new AbortController();++crmSeq;++guestSeq;++crewSeq;
  cache={events:null,orders:null,projects:null,tasks:null,people:null,guests:null};
  render();
  async function part(key,read){
    try{
      const data=await read();
      if(n!==jobs||!current())return;
      if(!Array.isArray(data))throw Error('shape');
      cache[key]=data;
    }catch{if(n!==jobs||!current())return;cache[key]=false;}
    if(['today','event'].includes(screen.page)||screen.page===key)render();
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
  if(screen.page==='crm')loadContacts();
  if(screen.page==='event'&&screen.tab===3)loadGuests();
}
function go(page,changes={},push=true){
  if(!validPage(page)||!closeModal())return;
  clearTimeout(crmTimer);
  const old=screen.page;
  screen={...initial(),page,...changes};
  if(push&&old!==page)history.pushState({desk:true,page,event:screen.event},'',stateKey());
  if(page==='crm')loadContacts();
  if(page==='team'||old==='team')loadCrew();
  render();window.scrollTo(0,0);
  $('h1').focus({preventScroll:true});
}
function notice(data,name){
  return data===null?empty('Загружаем…'):data===false?'<div class="summary">'+empty('Не удалось загрузить '+name+'.')+btn('reload','Повторить','link')+'</div>':'';
}
const eventItem=()=>cache.events&&cache.events.find(e=>e.ref===screen.event);
const eventOrders=e=>cache.orders&&cache.orders.filter(o=>e.kind==='tickets'&&o.performanceId===e.sourceId);
function hero(e){
  if(!e)return '<article class="hero general"><div class="eyebrow">'+icon('events')+'Афиша компании</div><h2>АЭЛИТА ПРОДАКШЕН</h2>'+
    (notice(cache.events,'афишу')||'<p class="place">Нет ближайших показов с подтверждённым временем.</p>'+btn('go:events','Открыть афишу','ghost'))+'</article>';
  const special=whiplash(e),photo=plays.find(p=>e.title.toLowerCase().includes(p[0].split(/[.:!]/)[0].toLowerCase()));
  const label=status(e).label;
  const place=special?(e.venue?.includes('Креативное бюро')?'Калуга':e.venue||'Площадка уточняется')+(e.offlineOnly?'':' и онлайн'):e.venue||eventType(e);
  return '<article class="hero '+(special?(portrait?'portrait':'light'):'general')+'"'+(!special&&photo?' style="--art:url('+photo[3]+')"':'')+'>'+
    '<div class="eyebrow">'+icon('events')+esc(label==='Предстоит'?'Ближайшее событие':label)+'</div><div class="kind">'+esc(eventType(e))+
    '</div><h2>'+esc(showTitle(e))+'</h2>'+(special?'<div class="host">с Катей Абдуловой</div>':'')+
    '<div class="place">'+esc(when(e.datetime))+'<small>'+esc(place)+'</small></div>'+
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
    [['week','Оплачено',w.rows.length],['offline','В зале',w.count('offline')],['online','Онлайн',w.count('online')]].map(([k,t,n])=>btn('sales:'+k,'<small>'+t+'</small><b>'+n+'</b>','','aria-label="'+t+' · '+n+(k==='week'?' заказов':' билетов')+'"')).join('')+'</div></section>';
}
function issues(orders){
  const list=orders&&orders.filter(problem);
  return '<section class="work">'+top('На контроле',list?btn('sales:issues','Все случаи · '+list.length,'link'):'')+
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
  return bar+(!past?hero(next):'')+(rows.length?'<div class="space">'+rows.map(e=>row('event:'+events.indexOf(e),showTitle(e),[when(e.datetime),e.venue].filter(Boolean).join(' · '),tag(status(e).label))).join('')+'</div>':past?empty('Нет прошедших событий.'):'')+
    (!past?'<div class="space">'+top('Спектакли',btn('tab:1','Репертуар','link'))+repertoire()+'</div>':'');
}
function management(e){
  const anchor=e.kind==='tickets'?legacy('shows','&crmPerformance='+url(e.sourceId)):e.kind==='events'?legacy('events','&crmRegistration='+url(e.sourceId)):legacy('invites');
  modal(showTitle(e),'<p class="sub">'+esc(when(e.datetime))+'</p><div class="section-list">'+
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
function guests(e){
  const data=cache.guests;
  const jump=link(legacy('participants','&workEvent='+url(e.ref)),'Управление участниками','outline');
  if(!data)return notice(data,'гостей')+jump;
  const V=AelitaParticipantsView,groups=['ticket','invite','registration'].map(basis=>V.select(data,{basis,status:'expected'}));
  const rows=groups[screen.guest];
  return tabs(['По билетам','Приглашённые','Регистрации'].map((t,i)=>t+' · '+groups[i].length),screen.guest,'guest')+
    (data.partial?'<p class="warning">Список неполный. Проверьте источники в разделе участников.</p>':'')+jump+
    (rows.slice(0,screen.limit).map(p=>'<div class="row"><span class="flex">'+esc(p.name)+'<small>'+esc(V.modeLabel[p.mode])+'</small></span>'+tag(V.stateLabel(p,{}))+'</div>').join('')||empty('В этом списке пока нет гостей.'))+
    (rows.length>screen.limit?btn('more','Показать ещё'):'');
}
function eventPage(){
  const e=eventItem();
  let body=btn('go:events','К афише','back');
  if(!e)return body+(notice(cache.events,'событие')||empty('Событие больше не найдено в афише.'));
  body+=tabs(['Обзор','Статистика','Заказы','Гости'],screen.tab);
  const orders=eventOrders(e),sold=orders&&orders.filter(paid);
  const salesAvailable=e.kind==='tickets'&&!e.external;
  if(screen.tab===3)return body+guests(e);
  if(screen.tab===0){
    const style=whiplash(e)?'<div class="space">'+top('Обложка в админке')+'<div class="swatch">'+['Свет','Портрет'].map((s,i)=>btn('cover:'+i,s,i===Number(portrait)?'selected':'','aria-pressed="'+(i===Number(portrait))+'"')).join('')+'</div></div>':'';
    return body+'<div class="grid">'+hero(e)+'<section class="panel">'+top('О событии')+line('Начало',when(e.datetime))+
      (e.endsAt?line('Окончание',when(e.endsAt)):'')+line('Площадка',e.venue||'Уточняется')+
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
const filters={all:'Все заказы',issues:'На контроле',paid:'Оплачено',pending_payment:'Ожидают оплаты',week:'Оплаты за 7 дней',offline:'Зал · 7 дней',online:'Онлайн · 7 дней'};
function searchInput(placeholder){
  return '<input id="query" type="search" autocomplete="off" maxlength="160" class="ym-disable-keys" aria-label="'+placeholder+'" placeholder="'+placeholder+'" value="'+esc(screen.search)+'">';
}
function orderView(orders){
  if(!orders)return notice(orders,'заказы');
  const list=Object.entries(filters).concat(week([],Date.now()).dates.map(d=>[d,calendar(d)]));
  return '<div class="tools">'+searchInput('Номер, имя или почта')+'<select id="filter" aria-label="Фильтр заказов">'+opts(list,screen.filter)+'</select></div><div id="results">'+orderList(orders)+'</div>'+
    '<div class="info"><p class="sub">Суммы оплат до возвратов. Тестовые заказы исключены.</p>'+link(legacy('orders'),'Все инструменты')+'</div>';
}
function orderList(orders){
  const q=screen.search.trim().replace(/^[№#]\s*/,'').toLowerCase(),f=screen.filter,dates=week([],Date.now()).dates;
  const rows=orders.filter(o=>{
    if(q&&![o.orderId,o.orderNumber,o.buyerName,o.buyerEmail,o.productionTitle].some(s=>String(s??'').toLowerCase().includes(q)))return false;
    if(f==='all')return true;
    if(f==='issues')return !!problem(o);
    if(f==='pending_payment')return o.status===f;
    if(!paid(o))return false;
    if(f==='paid')return true;
    if(f==='week')return dates.includes(orderDay(o));
    if(f==='offline'||f==='online')return dates.includes(orderDay(o))&&countMode(o,f)>0;
    return orderDay(o)===f;
  });
  const sum=rows.reduce((n,o)=>n+(paid(o)?Number(o.totalAmount||0):0),0);
  return top('Заказы · '+rows.length,'<span>'+rub(sum)+'</span>')+(rows.slice(0,screen.limit).map(o=>{
    const format=o.attendanceMode==='online'?'Онлайн':o.attendanceMode==='offline'?'Зал':'';
    return row('order:'+cache.orders.indexOf(o),'№ '+(o.orderNumber||o.orderId)+' · '+(o.productionTitle||'Заказ'),
      [when(o.paidAt||o.createdAt),format,rub(o.totalAmount)].filter(Boolean).join(' · '),tag(problem(o)||upper(ORDER_STATUS_LABELS[o.status]||o.status||'Статус уточняется'),problem(o)?'warn':paid(o)?'ok':''));
  }).join('')||empty('Подходящих заказов нет.'))+(rows.length>screen.limit?btn('more','Показать ещё'):'');
}
function orderDetail(i){
  const o=cache.orders[i],id=o.orderId;
  const tickets=issued(o);
  modal('Заказ № '+(o.orderNumber||id),'<p class="sub">'+esc(o.productionTitle)+' · '+esc(when(o.eventDatetime))+'</p>'+
    '<div class="steps">'+line('Покупатель',o.buyerName||'Не указан')+line('Статус',ORDER_STATUS_LABELS[o.status]||o.status,paid(o)?'ok':'warn')+
    line(paid(o)?'Оплачено':'Сумма',rub(o.totalAmount))+(o.paidAt?line('Дата оплаты',when(o.paidAt)):'')+
    line('Фискальный чек',({registered:'Зарегистрирован',pending:'В обработке',failed:'Ошибка чека'})[o.receiptStatus]||'Нет данных от кассы')+
    line('Действующие билеты',paid(o)?tickets.length:'—')+(paid(o)&&tickets.length?'<details><summary>Номера билетов</summary>'+tickets.map(t=>line('№ '+t.ticketNumber,t.redeemedAt?'Вход отмечен':t.attendanceMode==='online'?'Онлайн':t.attendanceMode==='offline'?'В зале':'Формат не указан')).join('')+'</details>':'')+
    (problem(o)?'<p class="warning space">'+esc(problem(o))+'</p>':'')+'</div>'+
    '<div class="foot">'+link(legacy('orders','&workOrder='+url(id)),'Открыть заказ','white')+
    (paid(o)?btn('delivery:'+i,'Проверить доставку'):'')+btn('orderTask:'+i,'Создать задачу')+
    (o.buyerEmail?btn('customer:'+i,'Найти в CRM'):'')+'</div><p class="sub space" role="status" id="order-status"></p>');
}
function delivery(i){
  const o=cache.orders[i];
  if(!window.AelitaDeliveryAdmin){$('#order-status').textContent='Откройте полный заказ для проверки доставки.';return;}
  closeModal();
  AelitaDeliveryAdmin.open({orderId:o.orderId,orderNumber:o.orderNumber,apiURL:ADMIN_RESEND_URL,getToken,onUnauthorized(){clearToken();showGate();}});
}
function customer(i){
  const email=window.AelitaHandoff?.cleanEmail(cache.orders[i].buyerEmail);
  if(!email){$('#order-status').textContent='Проверьте почту в заказе.';return;}
  const result=AelitaHandoff.open('/admin/crm/','crm_find',email);
  $('#order-status').textContent=result.ok?'CRM открыта в новой вкладке':AelitaHandoff.reason(result.reason);
}
function contactResults(){
  const data=cache.people,roles={viewer:'Зритель',partner:'Партнёр',artist:'Артист',press:'Пресса',supplier:'Подрядчик',other:'Другое'};
  if(!crmSession)return empty('Для контактов нужен личный вход в CRM.')+link('/admin/crm/','Войти в CRM','white');
  if(!data)return notice(data,'контакты CRM');
  return top('Контакты · '+data.total)+
    (data.items.map((c,i)=>row('contact:'+i,c.name||'Без имени',[(c.roles||[]).map(r=>roles[r]||r).join(', '),c.city,c.emails?.[0]||c.phones?.[0]].filter(Boolean).join(' · '))).join('')||empty('Совпадений нет.'))+
    pagination(screen.offset>0,screen.offset+data.items.length<data.total);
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
  if(screen.page==='crm'&&$('#results'))$('#results').innerHTML=contactResults();
}
function contact(i){
  const c=cache.people.items[i],target='/admin/crm/?workType=contacts&workRecord='+url(c.id);
  const contacts=[...(c.emails||[]).map(v=>['Почта',v]),...(c.phones||[]).map(v=>['Телефон',v])];
  modal(c.name||'Контакт',line('Город',c.city||'Не указан')+
    contacts.map(([k,v])=>line(k,v)+btn('copy:'+url(v),'Копировать','link')).join('')+
    '<div class="foot">'+link(target,'Карточка и журнал касаний','white')+'</div>');
}
function crmPage(){
  return top('База компании',link('/admin/crm/?workTab=contacts&deskNew=contact','Новый контакт'))+
    '<div class="tools">'+searchInput('Имя, почта или метка')+link('/admin/crm/#audience','Аудитория и кастинг','outline')+link('/admin/crm/','Вся CRM','outline')+'</div><div id="results">'+contactResults()+'</div>';
}


async function loadCrew(){
  const n=++crewSeq;
  cache.tasks=null;
  try{
    if(!cache.projects){
      const response=await crew('crew_projects',{scope:'active'});
      if(n!==crewSeq||!current())return;
      cache.projects=response.projects.filter(p=>p.tasks&&!p.archived);
      if(!cache.projects.some(p=>p.id===group))group=cache.projects[0]?.id;
    }
    const team=screen.page==='team';
    const result=group?await crew('crew_tasks',{project:group,view:team?['open','done','all'][screen.tab]:'open',page:team?screen.taskPage:1}):{items:[],pages:0,total:0};
    if(n!==crewSeq||!current())return;
    if(!Array.isArray(result.items))throw Error('shape');
    cache.tasks=result;
  }catch{if(n!==crewSeq||!current())return;cache.tasks=false;}
  if(['team','today'].includes(screen.page))render();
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
function teamPage(){
  const projectPicker=cache.projects?.length?'<select id="group" aria-label="Проект CREW">'+opts(cache.projects.map(p=>[p.id,p.name]),group)+'</select>':'';
  return top('Задачи CREW',btn('newTask','Новая задача','link'))+'<div class="tools">'+projectPicker+
    link('/admin/crew-ops/','Состав и расписание','outline')+'</div>'+tabs(['В работе','Завершены','Все задачи'],screen.tab)+taskRows();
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
    const owner=await crew('crew_project',{project});
    if(mark!==modalSeq||!current())return;
    if(!owner.project?.tasks||owner.project.archived)throw Error('crew_task_locked');
    const names=[...new Set([...(t?.assignees||[]),...owner.participants.filter(p=>p.assignable).map(p=>p.name)])];
    const title=order?(problem(order)||'Проверить заказ')+' · № '+(order.orderNumber||order.orderId):t?.title||'';
    const note=order?[order.productionTitle,when(order.eventDatetime),location.origin+legacy('orders','&workOrder='+url(order.orderId))].filter(Boolean).join('\n'):t?.description||'';
    const formId=modal(t?'Задача CREW':'Новая задача','<form><p class="sub">'+esc(owner.project.name)+(t?' · '+esc(t.status):'')+'</p>'+
      '<label>Задача<input maxlength="3000" name="title" value="'+esc(title)+'" required></label>'+
      '<label>Срок по Москве<input type="date" name="deadline" value="'+esc(t?t.deadline:day(Date.now()))+'"></label>'+
      '<label>Приоритет<select name="priority">'+opts(owner.priorities.map(p=>[p,p]),t?.priority||'Средний')+'</select></label>'+
      (names.length?'<details><summary>Исполнители · '+esc(t?.assignees?.join(', ')||'Выбрать')+'</summary>'+names.map(name=>'<label class="check-person"><input type="checkbox" name="person" value="'+esc(name)+'" '+(t?.assignees?.includes(name)?'checked':'')+'>'+esc(name)+'</label>').join('')+'</details>':'')+
      '<label>Описание<textarea name="description" rows="3" maxlength="30000">'+esc(note)+'</textarea></label>'+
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
          deadline:fd.get('deadline'),priority:fd.get('priority'),assignees:fd.getAll('person'),description:fd.get('description').trim()});
        if(formId!==modalSeq||!current())return;
        saving=editDirty=false;closeModal();toast('Сохранено в CREW');
        if(!t)go('team');else loadCrew();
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
    ['Работа компании',[['Обзор','overview'],['Показы','shows'],['Заказы','orders'],['Пригласительные','invites'],['Участники','participants'],['Регистрации','events'],['Контролёры','staff'],['Входящие','inbox']]],
    ['Продажи и аналитика',[['Статистика','statistics'],['Возвраты','refunds'],['Подписки и карты','money'],['Промокоды','/admin/promocodes/']]],
    ['Команда и CRM',[['Контакты и проекты','/admin/crm/'],['Аудитория и кастинг','/admin/crm/#audience'],['Клиенты','clients'],['Приложение команды','/admin/team/'],['Состав и расписание','/admin/crew-ops/'],['Админка бота','/admin/bot/'],['Справочник','/admin/directory/']]],
    ['Контент',[['Мастер событий','/admin/events/'],['Автопостинг','/admin/social-posts/'],['Рассылки','news'],['Тексты писем','/admin/mail-texts/'],['Сайт','site'],['ИИ · Тест','ai']]],
    ['Редакторы и приложения',[['Редактор сайта','/admin/editor/'],['Новые страницы','/admin/pages/'],['Меню и афиша','/admin/site-nav/'],['Модерация «Ответишь?»','/admin/oderzhimost/'],['Контроль билетов','/tickets-scan/'],['Контроль регистраций','/events-scan/'],['Mini App зрителя','/miniapp/'],['Mini App CREW','/miniapp/crew/']]]
  ];
  modal('Все разделы','<p class="sub">АЭЛИТА ПРОДАКШЕН'+(AelitaStaffSession.read()?.user?.name?' · '+esc(AelitaStaffSession.read().user.name):'')+'</p>'+
    '<div class="foot">'+btn('reload','Обновить','white')+link('/','На сайт','outline')+btn('exit','Выйти')+'</div>'+
    sections.map(([title,items])=>'<h3 class="label">'+title+'</h3><div class="section-list">'+items.map(([t,h])=>link(h.startsWith('/')?h:legacy(h),t)).join('')+'</div>').join('')+
    (crmSession?'<div class="foot">'+btn('exitAll','Выйти на всех устройствах')+'</div>':''));
}
function home(){
  const selected=cache.projects?.find(p=>p.id===group);
  return '<div class="grid">'+hero(cache.events&&nearest(cache.events))+sales(cache.orders)+'</div><div class="grid">'+issues(cache.orders)+
    '<section class="work">'+top('Задачи CREW',btn('go:team','Вся команда','link'))+(selected&&group!=='_team'?'<small>'+esc(selected.name)+'</small>':'')+taskRows(true)+'</section></div><div class="attention" id="attention">'+attentionLinks()+'</div>';
}
function render(){
  if(!root||!current())return;
  host.dataset.page=screen.page;
  const page=screen.page,target=page==='event'?'events':page;
  const focused=root.activeElement,wasInput=focused?.id==='query',cursor=wasInput?focused.selectionStart:0;
  $('nav').innerHTML=Object.entries(pages).map(([k,t])=>btn('go:'+k,icon(k)+t,target===k?'active':'',target===k?'aria-current="page"':'')).join('');
  const n=cache.orders&&cache.orders.filter(problem).length;
  $('.inbox b').hidden=!n;$('.inbox b').textContent=n||'';
  $('.inbox').setAttribute('aria-label','На контроле'+(typeof n==='number'?' · '+n:''));
  $('.date').textContent=upper(format(Date.now(),{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/ г\.$/,''));
  $('h1').textContent=pages[page]||(eventItem()?showTitle(eventItem()):'Событие');
  $('#content').innerHTML=({today:home,events:eventsPage,orders:()=>orderView(cache.orders),crm:crmPage,team:teamPage,event:eventPage})[page]();
  if(wasInput&&$('#query')){$('#query').focus({preventScroll:true});$('#query').setSelectionRange(cursor,cursor);}
}
function openSales(filter){
  if(screen.page==='event'&&filter!=='global'){
    screen.tab=2;screen.filter=filter;screen.search='';screen.limit=50;render();window.scrollTo(0,0);
  }else go('orders',{filter:filter==='global'?'issues':filter});
}
function inputs(e){
  if(!current())return;
  if(e.target.closest('form'))editDirty=true;
  if(e.target.id!=='query')return;
  screen.search=e.target.value;screen.limit=50;screen.offset=0;
  if(screen.page==='crm'){
    clearTimeout(crmTimer);++crmSeq;cache.people=null;
    $('#results').innerHTML=empty('Поиск…');crmTimer=setTimeout(loadContacts,300);
  }else $('#results').innerHTML=orderList(screen.page==='event'?eventOrders(eventItem()):cache.orders);
}
function change(e){
  if(!current())return;
  if(e.target.id==='filter'){screen.filter=e.target.value;screen.limit=50;$('#results').innerHTML=orderList(screen.page==='event'?eventOrders(eventItem()):cache.orders);}
  if(e.target.id==='group'){group=e.target.value;screen.taskPage=1;loadCrew();render();}
}
async function click(e){
  const control=e.target.closest('button[data-c]');
  if(!control||!current()||saving)return;
  const [cmd,v]=control.dataset.c.split(':'),i=Number(v);
  switch(cmd){
    case 'go':go(v);break;
    case 'menu':allTools();break;
    case 'close':closeModal();break;
    case 'exit':case 'exitAll':if(closeModal())document.getElementById(cmd==='exit'?'logoutBtn':'logoutAllBtn').click();break;
    case 'reload':if(closeModal()){load();toast('Обновляем данные…');}break;
    case 'issues':openSales('global');break;
    case 'sales':openSales(v);break;
    case 'event':go('event',{event:cache.events[i].ref});break;
    case 'tab':
      screen.tab=i;screen.search='';screen.filter='all';screen.guest=0;screen.limit=50;screen.taskPage=1;
      if(screen.page==='team')loadCrew();
      if(screen.page==='event'&&i===3)loadGuests();
      render();break;
    case 'guest':screen.guest=i;screen.limit=50;render();break;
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
    case 'order':orderDetail(i);break;
    case 'customer':customer(i);break;
    case 'delivery':delivery(i);break;
    case 'contact':contact(i);break;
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
      const k=cmd==='prev'?-1:1;
      if(screen.page==='crm'){screen.offset=Math.max(0,screen.offset+50*k);loadContacts();}
      else{screen.taskPage=Math.max(1,screen.taskPage+k);loadCrew();}
      render();window.scrollTo(0,0);break;
    }
  }
}
})();

