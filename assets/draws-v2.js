(()=>{
'use strict';
const root=document.querySelector('#draw-root'),note=document.querySelector('#draw-notice');
if(!root)return;
const lang=document.documentElement.lang==='en'?'en':'ru',en=lang==='en',t=(a,b)=>en?b:a;
const prefix=en?'/en':'',page=prefix+'/random/',account=prefix+'/account/dashboard/#draws';
const mine=root.dataset.view==='mine',tabs=[...document.querySelectorAll('.dr-tabs button')];
const endpoint='https://functions.yandexcloud.net/d4e6fkhq38dljnvujudn';
const login=path=>prefix+'/account/?next='+encodeURIComponent(path);
const key='aelita_account_token';
const session=()=>{try{return localStorage.getItem(key)||''}catch{return ''}};
const pad=n=>String(n).padStart(2,'0'),num=n=>'№ '+String(n).padStart(4,'0');
const date=ts=>new Intl.DateTimeFormat(en?'en-GB':'ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(ts)+t(' МСК',' MSK');
let data=[],offset=0,mode='open',auth='',epoch=0,started=false,busy=false,timer,selected='',current='';
function el(tag,cls='',text){
 const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;
}
function link(text,url,cls='dr-link'){const a=el('a',cls,text);a.href=url;return a}
function button(text,fn,cls='dr-cta'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
function notify(text){note.textContent=text}
async function request(action,id='',token=''){
 const r=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,id,token}),signal:AbortSignal.timeout(16000)});
 const body=await r.json();if(!r.ok)throw Error(body.error||'network');return body;
}
function selectHash(){
 const h=location.hash.slice(1);
 selected=/^[0-9a-f-]{36}$/.test(h)?h:'';
 const sw=document.querySelector('.lang-switch');
 if(sw&&!mine)sw.href=(en?'':'/en')+'/random/'+(selected?'#'+selected:'');
 if(h==='results')mode='history';
}
function tick(){
 if(document.hidden)return;
 let due=false;
 for(const clock of root.querySelectorAll('[data-until]')){
  let s=Math.max(0,Math.ceil((Number(clock.dataset.until)-Date.now()-offset)/1000));
  const value=s?(s>=86400?Math.floor(s/86400)+t(' д. ','d '):'')+[Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(pad).join(':'):t('Подводим итоги…','Drawing winners…');
  if(clock.textContent!==value)clock.textContent=value;
  if(!s)due=true;
 }
 if(due&&!busy&&!timer){timer=setTimeout(()=>{timer=0;update(true)},1100)}
}
function empty(){
 const panel=el('div','dr-empty'),box=el('div'),actions=el('div','draw-actions');
 if(mine){box.append(el('p','',t('Вы пока не участвовали в розыгрышах.','You haven’t entered a draw yet.')))}
 else if(mode==='open'){
  box.append(el('h2','',t('Открытых розыгрышей пока нет','No draws are open right now')),el('p','',t('Следите за анонсами в нашем Telegram-канале.','Follow us on Telegram for announcements.')));
  actions.append(link(t('Афиша','What’s on'),prefix+'/tickets/','dr-cta'),link('Telegram ↗','https://t.me/aelita_production'));
 }else{
  box.append(el('h2','',t('Итогов пока нет','No results yet')),el('p','',t('Здесь появятся номера победителей завершённых розыгрышей.','Winning numbers will appear here after each draw.')));
 }
 panel.append(box,actions);return panel;
}
async function share(id,host){
 const url=location.origin+page+'#'+id;
 try{await navigator.clipboard.writeText(url);notify(t('Ссылка скопирована.','Link copied.'))}
 catch{let input=host.querySelector('input');if(!input){input=el('input');input.readOnly=true;input.setAttribute('aria-label',t('Ссылка','Link'));input.value=url;host.append(input)}input.select()}
}
function eventText(d){
 const e=d.event;
 const dates=d.afterJoin?t('Сначала нажмите «Участвовать», затем купите билет до окончания приёма заявок.','Select “Enter draw” before buying your ticket and pay before entries close.'):t('Если билет уже куплен, достаточно нажать «Участвовать». Оплатить билет можно до окончания приёма заявок.','Already bought your ticket? Just select “Enter draw”. Otherwise, pay before entries close.');
 return [el('p','dr-event',e[lang]+' · '+date(e.start)),el('p','dr-policy',dates+' '+t('При покупке на сайте «Аэлиты» укажите почту этого кабинета. Один покупатель получает один шанс. Полностью возвращённые заказы не участвуют.','Use this account’s email at AELITA checkout. Each buyer has one chance. Fully refunded orders are excluded.'))];
}
let purchases=null,loadingOrders=false;
function onOrders(orders){
 // Only a hint for the buyer. Eligibility must still be checked on the server.
 purchases=Array.isArray(orders)?orders.filter(o=>o&&o.role==='buyer').map(o=>{
  const paid=!!o.paymentId&&!/^free-/i.test(o.paymentId)&&!o.isTest&&!o.is_test&&
   (o.totalAmount==null||Number(o.totalAmount)>0)&&
   (o.status==null||['paid','partially_refunded','partial_refund'].includes(o.status));
  return {id:o.performanceId,time:Date.parse(o.paidAt),buyer:paid&&!o.canceled&&!o.cancelled&&!o.transitionPending,
   pending:!!o.transitionPending||o.status==='pending',active:o.ticketsCount>0,refunded:o.refundedCount>0};
 }):null;
 if(mine&&started&&data.some(d=>d.buyers))render();
}
async function checkOrders(){
 if(loadingOrders||!window.AELITA_account||current!==session())return;
 loadingOrders=true;const original=current;
 try{
  const result=await window.AELITA_account.listTicketOrders({signal:AbortSignal.timeout(13000)});
  if(original===session())onOrders(result?.orders);
 }catch{if(original===session())onOrders(null)}finally{loadingOrders=false}
}
function paidBlock(d,side,actions){
 if(!mine){
  const href=prefix+'/account/dashboard/?draw='+d.id+'#draws';
  actions.append(link(d.number?t('Моя заявка','My entry'):t('Участвовать в кабинете','Enter in my account'),current?href:login(href),'dr-cta'));
  return;
 }
 if(!d.number){
  if(auth==='yes'&&d.state==='open')actions.append(button(t('Участвовать','Enter draw'),()=>act('join',d)));
  return;
 }
 const list=(purchases||[]).filter(o=>o.id===d.event.id&&o.buyer);
 const valid=list.find(o=>o.active&&o.time<d.end&&(!d.afterJoin||o.time>d.joinedAt));
 const pending=(purchases||[]).some(o=>o.id===d.event.id&&o.pending);
 const previous=list.some(o=>o.active&&o.time<=d.joinedAt);
 if(valid){
  side.append(el('p','dr-good',t('Оплаченный билет найден','Paid ticket found')),el('p','',t('Перед выбором победителя ещё раз проверим оплату и возвраты.','We will recheck payment and refunds before drawing a winner.')));
 }else if(pending){
  side.append(el('p','',t('Статус заказа или показа уточняется. Обновите статус перед повторной покупкой.','Order or performance status is pending. Refresh before buying again.')));
 }else if(!purchases){
  side.append(el('p','',t('Подтверждения оплаты пока нет. Если билет куплен, обновите статус.','Payment has not been confirmed yet. If you have already paid, refresh your ticket status.')));
 }else if(d.state==='open'){
  const msg=d.afterJoin&&previous?t('По условиям подходят только покупки после подачи заявки.','Only purchases made after entry count for this draw.'):list.some(o=>o.refunded)?t('Заказ возвращён. Для участия нужен оплаченный билет.','The order was refunded. A paid ticket is required.'):t('Заявка сохранена. Для участия оплатите билет на этот показ.','Entry saved. Buy a ticket to this performance to qualify.');
  side.append(el('p','',msg));
 }
 if(!valid&&!pending&&d.state==='open'&&auth==='yes'){
   const buy=link(t('Купить билет','Buy ticket'),prefix+'/tickets-buy/?performance='+encodeURIComponent(d.event.id),'dr-cta');
   buy.target='_blank';buy.rel='noopener';actions.append(buy);
 }
 actions.append(button(t('Проверить оплату','Check payment'),async e=>{const b=e.currentTarget;b.disabled=true;b.textContent=t('Проверяем…','Checking…');try{await checkOrders()}finally{b.disabled=false}},'dr-link'));
}

function card(d,expanded){
 const txt=d[lang],item=el('article','dr-card'),box=el('div'),side=el('div','dr-side'),actions=el('div','draw-actions');
 item.id=d.id;
 box.append(el('h3','',txt.title),el('p','',txt.prize));
 if(d.buyers)box.append(...eventText(d));
 const meta=el('div','dr-meta');
 meta.append(el('span','',d.buyers&&d.state==='finished'?t('Допущено — ','Eligible · ')+d.eligibleCount:t('Заявок — ','Entries · ')+d.count),el('span','',t('Призовых мест — ','Prizes · ')+d.places));
 const details=el('details');details.open=expanded;
 details.append(el('summary','',t('Условия участия','Entry rules')),el('p','',txt.rules));
 box.append(el('p','',t('Окончание — ','Closes · ')+date(d.end)),meta,details);
 if(d.number)side.append(el('span','dr-caption',t('Ваш номер','Your number')+' · '+num(d.number)));
 if(d.state==='open'){
  const clock=el('time');clock.dataset.until=d.end;clock.dateTime=new Date(d.end).toISOString();clock.setAttribute('aria-live','off');
  side.append(el('span','dr-caption',d.buyers?t('До конца приёма','Entries close in'):t('До итогов','Time left')),clock);
  if(d.buyers)paidBlock(d,side,actions);
  else if(d.number){side.append(el('p','',t('Вы участвуете. Номер сохранён в кабинете.','You’re in. Your number is saved in your account.')))}
  else if(auth==='yes')actions.append(button(t('Участвовать','Enter draw'),()=>act('join',d)));
  else if(auth!=='verify')actions.append(link(t('Войти для участия','Sign in to enter'),login(page+'#'+d.id),'dr-cta'));
 }else if(d.state==='awaiting'){
  side.append(el('p','',t('Приём заявок закрыт. Организатор проверяет оплаты. Здесь появятся выигрышные номера.','Entries are closed. The organizer is checking payments. Winning numbers will appear here.')));
  if(mine&&d.number)paidBlock(d,side,actions);
 }else if(d.state==='cancelled')side.append(el('p','',t('Розыгрыш отменён.','Draw cancelled.')));
 else{
  if(d.winners.length){
   side.append(el('span','dr-caption',t('Выигрышные номера','Winning numbers')),el('strong','dr-numbers',d.winners.map(num).join(' · ')));
   if(d.won){
    side.append(el('p','',d.ready?t('Вы выиграли! Билет готов.','You won! Your ticket is ready.'):t('Вы выиграли! Билет появится в кабинете, когда организатор его подготовит.','You won! Your ticket will appear in your account when the organizer adds it.')));
    if(d.ready)actions.append(button(t('Скачать билет · PDF','Download ticket · PDF'),()=>act('ticket',d)));
    else if(!mine)actions.append(link(t('В кабинет','My account'),account));
   }else if(d.number&&d.buyers&&!d.eligible)side.append(el('p','',t('Заявка не прошла проверку оплаты по условиям розыгрыша.','Your entry did not meet the payment requirements.')));
   else if(d.number)side.append(el('p','',t('В этот раз выиграл другой номер. Спасибо за участие!','Your number wasn’t drawn this time. Thank you for entering!')));
   else if(auth==='guest')actions.append(link(t('Проверить мой номер','Check my number'),login(page+'#'+d.id)));
   else if(auth==='yes')side.append(el('p','',t('Вы не участвовали в этом розыгрыше.','You did not enter this draw.')));
  }else side.append(el('p','',t('Заявок не было. Розыгрыш завершён.','This draw closed without entries.')));
 }
 if(mine&&(!d.buyers||d.number||d.state!=='open'))actions.append(link(t('Страница розыгрыша','View draw')+' ↗',page+'#'+d.id));
 else if(!mine)actions.append(button(t('Скопировать ссылку','Copy link'),()=>share(d.id,actions),'dr-link'));
 side.append(actions);item.append(box,side);return item;
}
function render(focus=false){
 const target=data.find(x=>x.id===selected);
 if(!mine&&target)mode=['open','awaiting'].includes(target.state)?'open':'history';
 tabs.forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.tab)));
 const shown=x=>['open','awaiting'].includes(x.state);
 const wanted=mine?new URLSearchParams(location.search).get('draw'):selected;
 const items=data.filter(x=>mine?(x.number||(auth==='yes'&&x.state==='open'&&x.buyers)):shown(x)===(mode==='open')).sort((a,b)=>Number(b.id===wanted)-Number(a.id===wanted)||Number(shown(b))-Number(shown(a))||(mode==='open'?a.end-b.end:b.end-a.end));
 const expanded=new Set([...root.querySelectorAll('details[open]')].map(e=>e.closest('article').id));
 root.replaceChildren();
 if(auth==='verify'){
  const p=el('p','',t('Для участия подтвердите почту в личном кабинете. ','Verify your email in your account to enter. '));p.append(link(t('В кабинет','Open account'),prefix+'/account/dashboard/#tickets'));root.append(p);
 }
 if(!mine&&selected&&!target)root.append(el('p','',t('Розыгрыш по этой ссылке недоступен.','This draw is unavailable.')));
 if(!items.length){if(!mine||auth!=='verify')root.append(empty())}
 else for(const d of items)root.append(card(d,expanded.has(d.id)));
 tick();
 if(focus&&target&&!mine)document.getElementById(selected)?.scrollIntoView({block:'start'});
}
function apply(body,focus){
 const prev=data.find(x=>['open','awaiting'].includes(x.state)&&body.items.some(y=>y.id===x.id&&y.state==='finished'));
 if(prev&&!mine&&!selected&&mode==='open'){mode='history';selected=prev.id;focus=true;history.replaceState(null,'','#'+selected);selectHash()}
 offset=body.now-Date.now();data=body.items;render(focus);started=true;
}
function failed(){
 const p=el('p','',t('Не удалось загрузить розыгрыши. ','Unable to load draws. '));
 p.append(button(t('Повторить','Try again'),()=>update(),'dr-link'));root.replaceChildren(p);
}
async function update(background=false){
 if(busy||mine&&!session())return;
 const run=++epoch,token=session();busy=true;current=token;
 clearTimeout(timer);timer=0;
 try{
  let body,status=token?'yes':'guest';
  try{body=await request(token?'my':'list','',token)}
  catch(e){
   if(run!==epoch||token!==session())return;
   if(e.message==='login'){
    if(token&&session()===token){
     if(window.AelitaCustomerDrafts?.signOut){window.AelitaCustomerDrafts.signOut(token);return}
     try{localStorage.removeItem(key)}catch{}
    }
    current='';status='guest';
    if(mine){location.replace(login(account));return}
   }else if(e.message==='verify_email')status='verify';
   else throw e;
   body=await request('list');
  }
  if(run!==epoch||current!==session())return;
  const myLink=document.querySelector('#draw-account');if(myLink)myLink.href=current?account:login(account);
  if(background&&root.querySelector('article')&&status===auth&&JSON.stringify(data)===JSON.stringify(body.items)){offset=body.now-Date.now();return}
  notify('');auth=status;apply(body,!started);
 }catch{if(run===epoch)failed()}
 finally{if(run===epoch){busy=false;tick()}}
}
async function act(action,d){
 if(busy)return;
 const token=session();if(!token||token!==current)return reset();
 const run=++epoch;busy=true;notify(t('Подождите…','Please wait…'));root.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{
  const result=await request(action,d.id,token);if(run!==epoch||session()!==token)return;
  if(action==='ticket'){
   const bytes=Uint8Array.from(atob(result.pdf),c=>c.charCodeAt(0));
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
   const a=link('',url);a.download='AELITA-'+d.id+'-'+d.number+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),40000);notify('');
  }else{
   if(!mine){selected=d.id;history.replaceState(null,'','#'+selected);selectHash()}
   apply(result,true);
   if(mine){document.getElementById(d.id)?.scrollIntoView({block:'nearest'});if(d.buyers&&!purchases)checkOrders()}
   notify(d.buyers?t('Заявка сохранена. Участие зависит от оплаты билета.','Entry saved. A paid ticket is required.'):t('Заявка принята.','Your entry is confirmed.'));
  }
 }catch(e){
  if(run!==epoch)return;
  if(['login','closed','verify_email'].includes(e.message)){busy=false;return update()}
  if(['event_changed','event_unavailable'].includes(e.message))return notify(t('Продажи закрыты или изменилось время показа. Проверьте афишу.','Sales are closed or the date changed. Check the schedule.'));
  notify(t('Не удалось выполнить действие. Повторите попытку.','Something went wrong. Please try again.'));
 }finally{if(run===epoch){busy=false;root.querySelectorAll('button').forEach(b=>b.disabled=false)}}
}
function reset(){notify('');purchases=null;epoch++;busy=false;started=false;auth='';data=[];root.replaceChildren();update()}
tabs.forEach(b=>b.onclick=()=>{mode=b.dataset.tab;history.replaceState(null,'',page+(mode==='history'?'#results':''));selectHash();notify('');render()});
window.addEventListener('storage',e=>{if(!e.key||e.key===key)reset()});
window.addEventListener('aelita:account-changed',reset);
window.addEventListener('pageshow',e=>{if(e.persisted)reset()});
if(!mine)window.addEventListener('hashchange',()=>{selectHash();render(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(current!==session())reset();else if(data.some(d=>!mine||d.number||d.buyers)){update(true);if(mine&&data.some(d=>d.buyers&&d.number&&d.state==='open'))checkOrders()}}});
setInterval(tick,1000);
setInterval(()=>{if(!document.hidden&&data.some(x=>(!mine||x.number)&&(['open','awaiting'].includes(x.state)||(x.won&&!x.ready))))update(true)},45000);
if(mine){
 window.addEventListener('aelita:draw-orders',e=>onOrders(e.detail));
 window.addEventListener('aelita:draw-verified',()=>update());
 if(typeof NEXT!=='undefined'&&Array.isArray(NEXT?.orders))onOrders(NEXT.orders);
}
selectHash();update();
})();
