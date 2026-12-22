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
function card(d,expanded){
 const txt=d[lang],item=el('article','dr-card'),box=el('div'),side=el('div','dr-side'),actions=el('div','draw-actions');
 item.id=d.id;
 box.append(el('h3','',txt.title),el('p','',txt.prize));
 const meta=el('div','dr-meta');
 meta.append(el('span','',t('Участников — ','Entries · ')+d.count),el('span','',t('Призовых мест — ','Prizes · ')+d.places));
 const details=el('details');details.open=expanded;
 details.append(el('summary','',t('Условия участия','Entry rules')),el('p','',txt.rules));
 box.append(el('p','',t('Окончание — ','Closes · ')+date(d.end)),meta,details);
 if(d.number)side.append(el('span','dr-caption',t('Ваш номер','Your number')+' · '+num(d.number)));
 if(d.state==='open'){
  const clock=el('time');clock.dataset.until=d.end;clock.dateTime=new Date(d.end).toISOString();clock.setAttribute('aria-live','off');
  side.append(el('span','dr-caption',t('До итогов','Time left')),clock);
  if(d.number){side.append(el('p','',t('Вы участвуете. Номер сохранён в кабинете.','You’re in. Your number is saved in your account.')))}
  else if(auth==='yes')actions.append(button(t('Участвовать','Enter draw'),()=>act('join',d)));
  else if(auth!=='verify')actions.append(link(t('Войти для участия','Sign in to enter'),login(page+'#'+d.id),'dr-cta'));
 }else if(d.state==='cancelled')side.append(el('p','',t('Розыгрыш отменён.','Draw cancelled.')));
 else{
  if(d.winners.length){
   side.append(el('span','dr-caption',t('Выигрышные номера','Winning numbers')),el('strong','dr-numbers',d.winners.map(num).join(' · ')));
   if(d.won){
    side.append(el('p','',d.ready?t('Вы выиграли! Билет готов.','You won! Your ticket is ready.'):t('Вы выиграли! Билет появится в кабинете, когда организатор его подготовит.','You won! Your ticket will appear in your account when the organizer adds it.')));
    if(d.ready)actions.append(button(t('Скачать билет · PDF','Download ticket · PDF'),()=>act('ticket',d)));
    else if(!mine)actions.append(link(t('В кабинет','My account'),account));
   }else if(d.number)side.append(el('p','',t('В этот раз выиграл другой номер. Спасибо за участие!','Your number wasn’t drawn this time. Thank you for entering!')));
   else if(auth==='guest')actions.append(link(t('Проверить мой номер','Check my number'),login(page+'#'+d.id)));
   else if(auth==='yes')side.append(el('p','',t('Вы не участвовали в этом розыгрыше.','You did not enter this draw.')));
  }else side.append(el('p','',t('Заявок не было. Розыгрыш завершён.','This draw closed without entries.')));
 }
 if(mine)actions.append(link(t('Страница розыгрыша','View draw')+' ↗',page+'#'+d.id));
 else actions.append(button(t('Скопировать ссылку','Copy link'),()=>share(d.id,actions),'dr-link'));
 side.append(actions);item.append(box,side);return item;
}
function render(focus=false){
 const target=data.find(x=>x.id===selected);
 if(!mine&&target)mode=target.state==='open'?'open':'history';
 tabs.forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.tab)));
 const items=data.filter(x=>mine?x.number:(x.state==='open')===(mode==='open')).sort((a,b)=>mode==='open'?a.end-b.end:b.end-a.end);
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
 const prev=data.find(x=>x.state==='open'&&body.items.some(y=>y.id===x.id&&y.state==='finished'));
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
    if(token&&session()===token){try{localStorage.removeItem(key)}catch{}}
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
   selected=d.id;history.replaceState(null,'','#'+selected);selectHash();apply(result,true);
   notify(t('Заявка принята.','Your entry is confirmed.'));
  }
 }catch(e){
  if(run!==epoch)return;
  if(['login','closed','verify_email'].includes(e.message)){busy=false;return update()}
  notify(t('Не удалось выполнить действие. Повторите попытку.','Something went wrong. Please try again.'));
 }finally{if(run===epoch){busy=false;root.querySelectorAll('button').forEach(b=>b.disabled=false)}}
}
function reset(){epoch++;busy=false;started=false;auth='';data=[];root.replaceChildren();update()}
tabs.forEach(b=>b.onclick=()=>{mode=b.dataset.tab;history.replaceState(null,'',page+(mode==='history'?'#results':''));selectHash();notify('');render()});
window.addEventListener('storage',e=>{if(!e.key||e.key===key)reset()});
window.addEventListener('aelita:account-changed',reset);
window.addEventListener('pageshow',e=>{if(e.persisted)reset()});
if(!mine)window.addEventListener('hashchange',()=>{selectHash();render(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(current!==session())reset();else if(data.some(d=>!mine||d.number))update(true)}});
setInterval(tick,1000);
setInterval(()=>{if(!document.hidden&&data.some(x=>(!mine||x.number)&&(x.state==='open'||(x.won&&!x.ready))))update(true)},45000);
selectHash();update();
})();
