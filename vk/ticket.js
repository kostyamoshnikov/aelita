/* Viewer app — public catalogue, existing purchase flow and personal tickets. */
'use strict';
const pages=['agenda','tickets','wallet','projects','more','casting','partner','news'];
let page='',events=[],orders=[],regs=[],updated=0;
const routes=[['agenda','Афиша'],['wallet','Мои билеты'],['projects','Проекты'],['more','Ещё']];
const items=[['tickets','Билеты'],['agenda','Афиша'],['wallet','Мои билеты'],['projects','Проекты'],['casting','Кастинги'],['partner','Сотрудничество'],['news','Подписка на афишу']];
function menu(keys){
  return items.filter(([id])=>keys.includes(id)).map(([id,t])=>'<button class="line" data-act="go:'+id+'">'+t+'<span>→</span></button>').join('');
}
const localPage=u=>typeof u==='string'&&/^\/[a-z0-9-]+\/?$/.test(u);
const picture=u=>typeof u==='string'&&/^\/images\/[A-Za-z0-9_/-]+\.(?:jpe?g|webp|png)$/i.test(u)?u:'/miniapp/stage.webp';
const readPage=async path=>{
  const template=document.createElement('template');
  template.innerHTML=await request(path,{local:true,html:true});
  return template.content;
};
function printCard(card){
  const read=q=>card.querySelector(q)?.textContent.trim()||'';
  const url=card.querySelector('h3 a[href],.tk-img[href]')?.getAttribute('href')?.replace(/^\/en\//,'/');
  const end=Date.parse(card.dataset.ends),badge=read('.tk-badge'),day=read('.tk-date');
  const clock=badge.match(/\b\d{1,2}:\d\d/)?.[0], hour=clock?.padStart(5,'0');
  const id=card.dataset.masterEvent||card.querySelector('[data-performance-id]')?.dataset.performanceId||card.dataset.coverSlot?.replace(/^performance:/,'');
  const start=hour?Date.parse(card.dataset.ends.slice(0,10)+'T'+hour+':00+03:00'):end;
  const buy=card.querySelector('.tk-actions a[href^="/tickets-buy/?performance="],.tk-actions a[href^="/en/tickets-buy/?performance="]')?.getAttribute('href')?.replace(/^\/en\//,'/');
  if(!localPage(url)||!(end>Date.now())||!read('h3'))return;
  return {id,url,start,end,master:!!card.dataset.masterEvent,title:read('h3'),day,clock,age:badge.match(/\d+\+/)?.[0],
    venue:read('.tk-city')||[...card.querySelectorAll('.tk-formats span')].map(n=>n.textContent.split('·').pop().trim()).join(' / '),
    info:read('.tk-fest'),art:picture(card.querySelector('.tk-img img')?.getAttribute('src')),buy:buy==='/tickets-buy/?performance='+id?buy:''};
}
async function catalogue(){
  const [live,listing,checkout]=await Promise.all([
    request('/tickets/performances-list?catalog=1').catch(()=>null),
    readPage(window.AelitaUI?.en?'/en/tickets/':'/tickets/').catch(()=>null),readPage('/tickets-buy/').catch(()=>null)
  ]);
  const ok=live?.schema==='aelita.public-event-list/v1'&&Array.isArray(live.events);
  if(!listing&&!ok)throw Error('catalog');
  const printed=listing?[...listing.querySelectorAll('article.tk-card[data-ends]')].map(printCard).filter(Boolean):[];
  const byId=new Map(),list=[];
  if(ok)for(const e of live.events){
    if(!e?.id || e.id==='oderzhimost-2026-12-20')continue;
    byId.set(e.id,e);
    if(!e.title||!e.slug||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e.slug)||!Number.isFinite(Date.parse(e.datetime))||
       ['canceled','cancelled','draft','hidden','archived'].includes(e.status)||e.isTest||/^(?:test[-_])/i.test(e.id)||Date.parse(e.datetime)<Date.now())continue;
    const url='/'+e.slug+'/',base=printed.find(x=>x.id===e.id);
    list.push({...base,url,id:e.id,start:Date.parse(e.datetime),end:Date.parse(e.endsAt||e.datetime),title:window.AelitaUI?.en?(e.titleEn||base?.title||e.title):e.title,
      day:date(e.datetime),clock:time(e.datetime),venue:base?.venue||e.venue?.city||e.venue?.name||'',
      art:base?.art||picture(e.image),free:e.accessKind==='free',
      buy:e.salesOpen===true&&e.accessKind!=='free'&&!e.external?'/tickets-buy/?performance='+encodeURIComponent(e.id):''});
  }
  for(const item of printed){
    if(item.id==='oderzhimost-2026-12-20'||byId.has(item.id)||item.master&&ok||list.some(x=>x.url.replace(/\/$/,'')===item.url.replace(/\/$/,'')&&x.start===item.start))continue;
    if(item.master||item.start<Date.now())item.buy='';
    list.push(item);
  }
  const paused=checkout?.querySelector('.ticket-sales-notice');
  if(paused||!checkout)list.forEach(x=>x.buy='');
  return {list:list.sort((a,b)=>a.start-b.start),notice:paused?'Покупка билетов временно недоступна.':!checkout?'Доступность билетов уточняйте на странице события.':''};
}
const movie=e=>e.url.replace(/\/$/,'')==='/razgovor-o-kino-oderzhimost';
const schedule=e=>[e.day,e.clock&&e.clock+(window.AelitaUI?.en?' MSK':' МСК')].filter(Boolean).join(' · ');
function eventButton(e,i){
  return e.buy?button('buy:'+i,'Билеты','solid buy-btn'):link(e.url,e.free?'Участвовать':'О событии','outline');
}
function agendaHTML(list,notice){
  if(!list.length)return '<div class="banner"><img src="/miniapp/stage.webp" alt="">'+meta('Аэлита Продакшен')+'<h1>Афиша</h1></div>'+empty('Новые даты пока не объявлены.')+menu(['projects','news'])+link('/tickets/','Вся афиша')+button('refresh','Обновить','quiet');
  const e=list[0],film=movie(e),cover=film?'/images/katya-abdulova-club-portrait.jpg':picture(e.art);
  const city=film?'Калуга / Онлайн':e.venue;
  return '<article class="hero"><img fetchpriority="high" src="'+cover+'" alt=""><div class="row"><span>'+esc(e.day)+'</span><span>'+esc(e.age||'')+'</span></div><div>'+
    (film?'<p class="actor">Катя Абдулова</p>':'')+'<h1>'+esc(e.title.replace(/[«»]/g,''))+'</h1>'+
    meta(film?'Авторский киноразбор':e.info||city||'Аэлита Продакшен')+'</div></article>'+
    '<div class="buy"><div><strong>'+esc(schedule(e))+'</strong>'+muted(city)+'</div>'+eventButton(e,0)+'</div>'+
    (notice?muted(notice):'')+'<div class="foot">'+(e.buy||e.free?link(e.url,'О событии','quiet'):'')+button('share','Поделиться','quiet')+'</div>'+
    list.slice(1).map((v,i)=>'<div class="entry">'+meta(schedule(v))+'<h3>'+esc(v.title)+'</h3>'+muted(v.venue)+'<div class="foot">'+eventButton(v,i+1)+(v.buy?link(v.url,'Подробнее','quiet'):'')+'</div></div>').join('')+
    menu(['wallet','news'])+link('/tickets/','Вся афиша')+button('refresh','Обновить','quiet');
}
async function agenda(n){
  const {list,notice}=await catalogue();
  if(n!==seq)return;
  events=list;updated=Date.now();
  const postponement = window.AelitaUI?.en ? "The Whiplash film discussion with Katya Abdulova has been postponed indefinitely. We’ll announce the new date separately." : "Киноразбор «Одержимость» с Катей Абдуловой переносится на неопределённый срок. О новой дате сообщим отдельно.";
  root.innerHTML='<p class="entry">'+esc(postponement)+'</p>'+(page==='tickets'?title('Билеты')+(notice?muted(notice):'')+
    (list.map((v,i)=>'<div class="entry">'+meta(schedule(v))+'<h2>'+esc(v.title)+'</h2>'+muted(movie(v)?'Калуга / Онлайн':v.venue)+'<div class="foot">'+eventButton(v,i)+(v.buy?link(v.url,'О событии','quiet'):'')+'</div></div>').join('')||empty('Сейчас в продаже нет событий.'))+menu(['wallet','news'])+link('/tickets/','Касса АЭЛИТЫ'):agendaHTML(list,notice));
}
async function checkout(i){
  const e=events[i];if(!e?.buy)return;
  const n=seq;
  popup('Билеты',muted('Проверяем наличие в кассе…'));const revision=modalRevision;
  try{
    // Published legacy performances may be absent from the master catalogue.
    // Ask the same read-only endpoint as checkout before showing format links.
    const [{list},info]=await Promise.all([catalogue(),
      request('/tickets/availability?performance_id='+encodeURIComponent(e.id))]);
    if(n!==seq||!modal.open||revision!==modalRevision)return;
    const fresh=list.find(x=>x.id===e.id&&x.start===e.start&&x.buy===e.buy&&x.url===e.url);
    if(!fresh||info.isTest||info.salesOpen===false||!['general','assigned','redirect'].includes(info.seating)||
      info.datetime&&Date.parse(info.datetime)!==e.start)throw Error('changed');
    const hybrid=info.seating==='general'&&info.attendance?.enabled&&!info.attendance.dedicated;
    const sold=info.seating==='general'&&info.left===0;
    if(sold&&!hybrid)return popup('Билеты',muted('Свободных мест сейчас нет.')+link(e.url,'О событии','outline'));
    let choose=link(e.buy,'К выбору билетов','solid wide');
    if(hybrid){
      choose=(sold?muted('Места в зале закончились.'):link(e.buy+'&attendance=offline',movie(e)?'В зал · Калуга':'В зал','solid wide'))+
        link(e.buy+'&attendance=online','Онлайн · Телемост',sold?'solid wide':'outline wide');
    }
    const price=info.seating==='general'&&Number.isSafeInteger(info.price)&&info.price>0?' · '+new Intl.NumberFormat('ru-RU').format(info.price)+' ₽':'';
    popup(e.title,meta(schedule(e)+price)+'<div class="foot">'+choose+'</div>'+muted('Выбор билетов и оплата — в кассе АЭЛИТЫ.')+link('/ticket-refund/','Условия возврата','quiet'));
  }catch(err){
    if(n!==seq||!modal.open||revision!==modalRevision)return;
    const reason={sales_closed:'Продажи закрыты.',not_on_sale:'Продажи пока не открыты.',performance_canceled:'Событие отменено.',changed:'Условия изменились. Обновите афишу.'}[err.message];
    const dest=movie(e)&&!reason?e.url+'#wc-tickets':e.url;
    popup('Билеты',muted(reason||'Не удалось проверить наличие мест. Уточните доступность на странице события.')+link(dest,reason?'О событии':'К билетам на сайте','solid'));
  }
}
async function projects(n){
  const data=await request('/content/home-v1.json',{local:true});
  if(n!==seq)return;
  const list=data.projects.filter(p=>localPage(p.href)&&p.ru?.title);
  root.innerHTML=title('Проекты')+'<div class="projects">'+list.map(p=>'<a target="_blank" rel="noopener noreferrer" href="'+company+p.href.replace(/\/$/,'')+'/"><img src="'+picture(p.image)+'" alt="'+esc(p.ru.alt)+'"><strong>'+esc(p.ru.title)+' <svg class="arrow" aria-hidden="true" viewBox="0 0 16 16"><path d="M2 14 14 2M3 2h11v11"/></svg></strong><small>'+esc(p.ru.kicker)+'</small></a>').join('')+'</div>'+link('/projects/','Все проекты')+menu(['casting','partner']);
}
const accountLink=()=>link('/account/','Кабинет АЭЛИТЫ');
function walletLogin(){
  root.innerHTML='<div class="login">'+title('Мои билеты')+muted('Войдите с AELITA ID, чтобы открыть билеты и регистрации.')+signIn(false)+link('/account/','Регистрация и восстановление доступа','quiet')+link('/account/subscription/','Моя подписка')+link('/ticket-refund/','Вернуть билет')+privacy+'</div>';
  $('#login').onsubmit=e=>{e.preventDefault();login(e.currentTarget,false,render);};
}
async function wallet(n){
  if(!session)return walletLogin();
  const token=session.token;
  const [o,r]=await Promise.allSettled(['/tickets/my-orders','/events/my'].map(path=>request(path,{token})));
  if(n!==seq)return;
  if([o,r].every(x=>x.reason?.message==='auth')){session=null;render();note('Войдите снова');return;}
  orders=o.value?.orders||[];regs=r.value?.registrations||[];
  const future=x=>!x.datetime||msk(x.datetime)>=msk();
  const cards=(list,isOrder)=>list.map((x,i)=>{
    const expired=!future(x),closed=x.canceled||x.cancelled||expired;
    const tickets=isOrder?x.ticketPages||[]:x.tickets?.length?x.tickets:[x];
    let actions=closed?'':tickets.map((t,j)=>isOrder?validTicket(t,x)&&button('pass:'+i+':'+j,'Билет '+(j+1),'solid'):t.checkedInAt?muted('Вход отмечен'):t.qrToken&&button('reg:'+i+':'+j,'QR-код '+(j+1),'solid')).filter(Boolean).join('');
    if(isOrder&&!closed&&window.AelitaFilm201226?.matchesOrder(x)){
      (x.onlineTickets||[]).forEach(t=>{
        if(t.mode==='online'&&window.AelitaFilm201226.remoteUrl(t.accessUrl,false))
          actions+=link(t.accessUrl.slice(company.length),(window.AelitaUI?.en?'Online ticket ':'Онлайн-билет ')+t.ticketNumber,'solid');
      });
    }
    return {start:Date.parse(x.datetime)||0,expired,html:'<article class="entry">'+meta(window.AelitaFilm201226?.matchesOrder(x)?(window.AelitaUI?.en?'Postponed indefinitely':'Переносится на неопределённый срок'):when(x.datetime)||'Дата уточняется')+'<h3>'+esc((window.AelitaUI?.en&&x.titleEn)||x.title||'Встреча')+'</h3>'+muted([x.venueName||x.venue,x.canceled||x.cancelled?'Отменено':isOrder?'Заказ'+(x.orderNumber?' № '+x.orderNumber:''):'Регистрация'].filter(Boolean).join(' · '))+
      (actions?'<div class="foot">'+actions+'</div>':!closed?link('/account/dashboard/','Подробнее в кабинете','quiet'):'')+'</article>'};
  });
  const all=[...cards(orders,true),...cards(regs,false)].sort((a,b)=>a.start-b.start);
  const history=all.filter(x=>x.expired).reverse().map(x=>x.html).join('');
  root.innerHTML=title('Мои билеты',button('refresh','Обновить','quiet'))+
    (o.value?.emailUnverified||r.value?.emailUnverified?muted('Подтвердите почту в кабинете АЭЛИТЫ.'):'')+
    (!o.value?muted('Заказы не загрузились.'):'')+(!r.value?muted('Регистрации не загрузились.'):'')+
    (all.filter(x=>!x.expired).map(x=>x.html).join('')||(o.value&&r.value?empty('Ближайших билетов и регистраций пока нет.') : ''))+
    (history?'<details><summary>Прошедшие события</summary>'+history+'</details>':'')+
    accountLink()+link('/account/subscription/','Подписка')+link('/ticket-refund/','Вернуть билет');
}
function validTicket(u,order){
  if(window.AelitaFilm201226?.matchesOrder(order)&&typeof u==='string'&&/^https:\/\/aelita-production\.ru\/ticket\/\?t=[A-Za-z0-9_.-]{20,400}&lang=en$/.test(u))return true;
  return typeof u==='string'&&/^https:\/\/aelita-production\.ru\/ticket\/\?t=[A-Za-z0-9_.-]{20,400}$/.test(u);}
function showQR(x,name,isOrder){
  const film=isOrder&&window.AelitaFilm201226?.paid(x,!!window.AelitaUI?.en);
  if(film){popup(name,'');$('#body').append(film);return;}
  if(x.status==='online'&&/^https:\/\/aelita-production\.ru\/matrix-online\/#access=[\w.-]+$/.test(x.accessUrl)){
    popup(name,link(x.accessUrl.slice(company.length),'Открыть трансляцию','solid'));
    if(window.AelitaTicketFollow)$('#body').append(window.AelitaTicketFollow(!!window.AelitaUI?.en,false));
    return;
  }
  if(x.status!=='valid'||!x.qrToken||x.isTest||x.checkedInAt||x.transitionPending)
    return popup(name,muted('Вход по QR-коду сейчас недоступен. Проверьте статус в личном кабинете.')+accountLink());
  const qr=qrcode(0,'M');qr.addData(x.qrToken);qr.make();
  popup(name,meta(when(x.datetime))+'<div class="qr">'+qr.createSvgTag({cellSize:4,margin:4,scalable:true})+'</div>'+muted('Покажите код на входе.'));
  if(window.AelitaTicketFollow)$('#body').append(window.AelitaTicketFollow(!!window.AelitaUI?.en,false));
}
async function showPass(kind,i,j){
  const n=seq;if(!session)return;
  popup('Билет',muted('Проверяем билет…'));const revision=modalRevision;
  try{
    if(kind==='pass'){
      const u=orders[i]?.ticketPages?.[j];if(!validTicket(u,orders[i]))throw Error();
      const x=await request('/tickets/resend-ticket?t='+encodeURIComponent(new URL(u).searchParams.get('t')));
      if(seq===n&&modal.open&&revision===modalRevision)showQR(x,orders[i].title,true);
    }else{
      const current=regs[i],list=(await request('/events/my',{token:session.token})).registrations;
      const r=list.find(x=>x.eventId===current.eventId&&x.datetime===current.datetime);
      const original=current.tickets?.length?current.tickets[j]:current;
      const t=r?.tickets?.length?r.tickets.find(x=>x.qrToken===original.qrToken):r;
      if(!original?.qrToken||t?.qrToken!==original.qrToken)throw Error();
      if(!r||!t||r.canceled||r.cancelled||!t.qrToken||r.isTest)throw Error();
      if(seq===n&&modal.open&&revision===modalRevision)showQR({datetime:r.datetime,status:'valid',...t},r.title);
    }
  }catch{if(n===seq&&modal.open&&revision===modalRevision)popup('Билет',muted('Код недоступен. Откройте билет из письма или личный кабинет.')+accountLink());}
}
function enquiry(kind){
  const news=kind==='news',casting=kind==='casting';
  const heading=news?'Подписка на афишу':casting?'Кастинги':'Сотрудничество';
  const copy=news?'Анонсы спектаклей и встреч на вашей почте.':casting?'Оставьте ссылку на визитку или портфолио для будущих проб. Это заявка в базу артистов.':'Расскажите о площадке, гастролях или спецпроекте, который хотите сделать вместе с нами.';
  root.innerHTML=title(heading)+muted(copy)+'<form id="enquiry">'+
    (news?'':'<label>Имя<input name="name" autocomplete="name" maxlength="120" required></label><label>Телефон<input type="tel" name="tel" autocomplete="tel" maxlength="25" required></label>')+
    '<label>Почта<input type="email" name="email" autocomplete="email" maxlength="254" required></label>'+
    (casting?'<label>Ссылка на портфолио<input type="url" name="url" placeholder="https://" maxlength="500" required></label>':'')+
    (news?'':'<label>'+(casting?'О себе и желаемой роли':'Проект и организация')+'<textarea rows="4" name="msg" maxlength="2000" required></textarea></label>')+
    '<label class="ck"><input type="checkbox" required name="pd"><span>Соглашаюсь на <a href="'+company+'/consent/" target="_blank" rel="noopener noreferrer">обработку персональных данных</a></span></label>'+
    (news?'<label class="ck"><input type="checkbox" required name="news"><span>Хочу получать <a href="'+company+'/consent/#rassylka" target="_blank" rel="noopener noreferrer">новости и анонсы</a></span></label>':'')+
    '<p role="alert"></p><button class="solid">'+(news?'Подписаться':'Отправить заявку')+'</button></form>'+privacy;
  let previous='',clientId='';
  $('#enquiry').onsubmit=async ev=>{
    ev.preventDefault();const f=ev.currentTarget,btn=f.querySelector('button'),v=Object.fromEntries(new FormData(f));
    if(btn.disabled||!v.pd||news&&!v.news)return;
    if(!news&&(!v.name.trim()||!v.msg.trim()||!/^\d{10,15}$/.test(v.tel.replace(/\D/g,''))))return warn(f,'Заполните имя, телефон и описание.');
    if(casting&&!safeLink(v.url))return warn(f,'Укажите ссылку с https.');
    const form=news?'Главная — подписка на показы':casting?'Для творческих — заявка':'Сотрудничество — заявка';
    const fields={Email:v.email.trim()};
    if(!news)Object.assign(fields,{'Имя':v.name.trim(),'Телефон':v.tel.trim(),'Кто вы':casting?'Артист':'Партнёр','Сообщение':(casting?'Кастинг · VK\n'+v.url+'\n':'Сотрудничество · VK\n')+v.msg.trim()});
    const key=JSON.stringify(fields);
    if(previous!==key){previous=key;clientId='l'+Date.now().toString(36)+'-'+crypto.randomUUID().replaceAll('-','').slice(0,20);}
    btn.disabled=true;warn(f,'');
    try{
      const r=await request('/leads',{plain:true,body:{form,fields,lang:window.AelitaUI?.en?'en':'ru',page:location.pathname,client_id:clientId,pd_consent:true,...(news?{newsletter_consent:true}:{})}});
      if(f.isConnected)root.innerHTML=title(news?'Подписка':'Заявка принята')+muted(news?(r.newsletter==='subscribed'?'Подписка действует.':'Подтвердите подписку по ссылке из письма.'):'Спасибо. Команда АЭЛИТЫ получила вашу заявку.')+button('go:agenda','К афише','solid');
    }catch(e){if(f.isConnected)warn(f,errorText(e));}finally{btn.disabled=false;}
  };
}
async function render(){
  const n=++seq;close();window.scrollTo(0,0);
  page=location.hash.slice(1).replace(/^\/+/,'').split(/[?&]/)[0];if(!pages.includes(page))page='agenda';
  events=[];orders=[];regs=[];
  navbar(routes,page==='tickets'?'agenda':routes.some(([k])=>k===page)?page:'more');
  $('#account').innerHTML=session?button('logout','Выйти','quiet'):'';
  root.innerHTML=muted('Загружаем…');
  try{
    if(page==='agenda'||page==='tickets')await agenda(n);
    else if(page==='projects')await projects(n);
    else if(page==='wallet')await wallet(n);
    else if(page==='more')root.innerHTML=title('АЭЛИТА')+menu(items.map(([id])=>id))+link('/about/','О компании')+link('/contacts/','Контакты')+privacy;
    else enquiry(page);
  }catch{if(n===seq)root.innerHTML=title('АЭЛИТА')+empty('Не удалось загрузить раздел.')+button('refresh','Попробовать снова')+link(page==='wallet'?'/account/':page==='projects'?'/projects/':'/tickets/','Открыть на сайте');}
}
async function share(){
  if(!events.length)return;
  const url=company+(window.AelitaUI?.en?'/en':'')+events[0].url;
  try{
    if(embedded&&vkBridge.supports('VKWebAppShare'))await vkBridge.send('VKWebAppShare',{link:url});
    else if(navigator.share)await navigator.share({title:events[0].title,url});
    else{await navigator.clipboard.writeText(url);note('Ссылка скопирована');}
  }catch(e){if(e.name!=='AbortError')popup('Ссылка на событие','<p>'+esc(url)+'</p>');}
}
run(()=>{
  document.addEventListener('click',ev=>{
    const [act,k,j]=(ev.target.closest('[data-act]')?.dataset.act||'').split(':');
    if(act==='go'){if(location.hash==='#'+k)render();else location.hash=k;}
    if(act==='refresh')render();
    if(act==='buy')checkout(k);
    if(act==='pass'||act==='reg')showPass(act,k,j);
    if(act==='share')share();
    if(act==='logout')logout();
  });
  window.addEventListener('hashchange',render);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&modal.open)close();
    if(!document.hidden&&((page==='wallet'&&session)||(['agenda','tickets'].includes(page)&&Date.now()-updated>60000)))render();
  });
  render();
});

window.addEventListener('aelita-locale',()=>{if(frameOK()&&!modal.open&&['agenda','tickets','projects'].includes(page))render()});
