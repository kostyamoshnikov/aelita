/* Site invitations. Only explicit submissions go to the existing inbox. */
(function () {
 'use strict';
 if (window.__aelitaNewsletterInvite) return;
 window.__aelitaNewsletterInvite=true;
 const pages={"iov":["iov","show","ИОВ: материал","IOV: Material"],"porfiriy":["porfiriy","show","Порфирий","Porfiry"],"human":["human","show","Археология человеческого","Archaeology of the Human"],"listen":["listen","show","Послушайте!","Listen!"],"bred":["bred","show","{И ВЕСЬ ЭТОТ БРЕД ТОЖЕ}","{AND ALL THIS NONSENSE TOO}"],"crave":["crave","show","Жажда","Thirst"],"jazz-dance":["jazz-dance","show","Jazz 'n' Dance","Jazz 'n' Dance"],"stories":["stories","show","Сюжеты. О земном и небесном","Stories. Of the Earthly and the Heavenly"],"instruction":["instruction","show","Инструкция для начинающих странников","A Guide for Novice Wanderers"],"corner":["corner","show","Stand-up «Живой уголок»","Stand-up “Living Corner”"],"gogol":["gogol","show","Гоголь. Сюита","Gogol. Suite"],"tochkacuire":["tochkacuire","project","Точка Кюри","Point Cuire"],"budu":["budu","project","Фестиваль «БудуТанцы»","“I Will Dance” Festival"],"community":["community","project","Комьюнити AELITA PRODUCTION","The AELITA PRODUCTION community"],"alexandra-chubenko":["alexandra-chubenko","artist","Александра Чубенко","Alexandra Chubenko"],"alexandra-gubanova":["alexandra-gubanova","artist","Александра Губанова","Alexandra Gubanova"],"alexey-tsymlov":["alexey-tsymlov","artist","Алексей Цымлов","Alexey Tsymlov"],"anastasia-silantyeva":["anastasia-silantyeva","artist","Анастасия Силантьева","Anastasia Silantyeva"],"anton-vdovichenko":["anton-vdovichenko","artist","Антон Вдовиченко","Anton Vdovichenko"],"ekaterina-ilyina":["ekaterina-ilyina","artist","Екатерина Ильина","Ekaterina Ilyina"],"ivan-sachkov":["ivan-sachkov","artist","Иван Сачков","Ivan Sachkov"],"katya-abdulova":["katya-abdulova","artist","Катя Абдулова","Katya Abdulova"],"konstantin-moshnikov":["konstantin-moshnikov","artist","Константин Мошников","Konstantin Moshnikov"],"ksenia-shamarina":["ksenia-shamarina","artist","Ксения Шамарина","Kseniya Shamarina"],"maria-pavlova":["maria-pavlova","artist","Мария Павлова","Maria Pavlova"],"mikhail-kazmiruk":["mikhail-kazmiruk","artist","Михаил Казмирук","Mikhail Kazmiruk"],"svetlana-nikiforova":["svetlana-nikiforova","artist","Светлана Никифорова","Svetlana Nikiforova"],"valentina-bykova":["valentina-bykova","artist","Валентина Быкова","Valentina Bykova"],"vanya-dyba":["vanya-dyba","artist","Ваня Дыба","Vanya Dyba"],"viktor-ignatov":["viktor-ignatov","artist","Виктор Игнатов","Viktor Ignatov"],"yulia-bychkova":["yulia-bychkova","artist","Юлия Бычкова","Yulia Bychkova"],"whip":["razgovor-o-kino-oderzhimost","event","Одержимость","Whiplash"],"salon":["rozhdestvenskiy-salon-khorosho-chto-ty-est","project","Хорошо, что ты есть","I’m Glad You Exist"],"cinema":["razgovory-o-kino","project","Разговоры о кино","Film discussions"],"filmw":["films/oderzhimost","article","Одержимость","Whiplash"],"filmm":["films/matritsa","article","Матрица","The Matrix"],"home":["","list","Главная","Home"],"tickets":["tickets","list","Афиша","Calendar"],"projects":["projects","list","Проекты","Projects"],"press":["press","article","Пресса","Press"],"about":["about","article","О компании","About"],"team":["team","list","Команда","Team"],"rezidents":["rezidents","list","Резиденты","Residents"]}, reasons={"dates":["Следующий показ","Next performance"],"city":["Ждать в своём городе","Bring it to my city"],"onSale":["Старт продаж","Ticket release"],"seats":["Новые места","More seats"],"actor":["Проекты артиста","Artist updates"],"similar":["Похожие события","Similar events"],"save":["Изменения в избранном","Updates to a saved event"],"feature":["Культурная подборка","Culture picks"],"personal":["Моя афиша","Personal picks"],"first":["Ранний доступ","Early access"],"read":["Новые публикации","New articles"],"gift":["Киношпаргалка","Film guide"],"month":["Афиша на месяц","Monthly calendar"],"project":["Новости проекта","Project news"]};
 const en=/^en/i.test(document.documentElement.lang);
 const t=(ru,eng)=>en?eng:ru, base=en?'/en/':'/';
 const $=(s,root=document)=>root.querySelector(s), all=(s,root=document)=>Array.from(root.querySelectorAll(s));
 const pathOf=p=>p.replace(/\/index\.html$/,'/').replace(/^\/en(?=\/|$)/,'').replace(/^\/+|\/+$/g,'');
 const codeFor=p=>Object.keys(pages).find(k=>pages[k][0]===pathOf(p));
 const here=codeFor(location.pathname);
 const title=k=>pages[k][en?3:2],label=i=>reasons[i][en?1:0];
 const day=86400000, PREF='aelita_news_invite_v1', SEEN='aelita_news_invite_session_v1', FAV='aelita_saved_v1';
 function read(k,session=false){try{return JSON.parse((session?sessionStorage:localStorage).getItem(k))}catch{return null}}
 function write(k,x,session=false){try{(session?sessionStorage:localStorage).setItem(k,JSON.stringify(x));return true}catch{return false}}
 let autoCard, timer, sheet, retired=false, watcher=null;
 function remember(k){const p=read(PREF)||{};return write(PREF,{...p,[k]:Date.now()})}
 function stop(){retired=true;clearInterval(timer);watcher?.disconnect();autoCard?.remove();autoCard=null}
 function submitted(){remember('submittedAt');stop()}
 function suppress(){
   try{if(sessionStorage.getItem(SEEN))return true}catch{return true}
   const p=read(PREF)||{};
   return [['deferredAt',30],['shownAt',7],['submittedAt',180]].some(([k,n])=>p[k]&&Date.now()-p[k]<n*day);
 }
 window.addEventListener('aelita:newsletter-submitted',submitted);
 function init(){
  const original=window.AELITA_sendLead;
  if(typeof original==='function'){
   window.AELITA_sendLead=async function(name,fields,options){
    const ok=await original.apply(this,arguments);
    if(ok===true&&options?.newsletter===true)window.dispatchEvent(new CustomEvent('aelita:newsletter-submitted'));
    return ok;
   };
  }
  if(!here||!$('main')||!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
  const css=document.createElement('link');
  css.rel='stylesheet';css.href='/assets/interest-dec18.css?view1';
  css.onload=mount;document.head.append(css);
 }
 const el=(tag,cls='',txt='')=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt)x.textContent=txt;return x};
 function button(name,fn,cls='aw-link'){
   const b=el('button',cls,name);b.type='button';b.addEventListener('click',fn);return b
 }
 function link(name,url,cls='aw-link'){const a=el('a',cls,name);a.href=url;return a}
 function bot(k,why,source=here){
   const start=['w',en?'en':'ru',k,why,source].join('_');
   const a=link(t('Продолжить в Telegram','Continue in Telegram'),'https://t.me/aelita_production_bot?start='+start,'aw-primary');
   a.rel='noopener noreferrer';a.target='_blank';
   a.addEventListener('click',()=>{stop();write(SEEN,1,true);remember('shownAt')});
   return a
 }
 function modal(h,subtitle){
   stop();write(SEEN,1,true);
   const reuse=sheet?.open;
   if(!reuse){
    const d=el('dialog','aw-sheet');d.setAttribute('aria-labelledby','aw-title');
    d.addEventListener('close',()=>d.remove());
    d.addEventListener('click',ev=>{if(ev.target===d)d.close()});
    document.body.append(d);sheet=d;
   }
   const inside=el('div','aw-in'),x=button('×',()=>sheet.close(),'aw-x');
   x.setAttribute('aria-label',t('Закрыть','Close'));
   const heading=el('h2','',h);heading.id='aw-title';heading.tabIndex=-1;
   inside.append(x,el('div','aw-kicker',t('АЭЛИТА ПРОДАКШЕН','AELITA PRODUCTION')),heading);
   if(subtitle)inside.append(el('p','aw-note',subtitle));
   sheet.replaceChildren(inside);if(!reuse)sheet.showModal();sheet.scrollTop=0;heading.focus({preventScroll:true});return inside
 }
 function guide(){
  const box=modal(t('Три фильма после «Одержимости»','Three films after Whiplash'),t('Три вечера и один вопрос к каждому фильму.','Three evenings, one question for each film.'));
  for(const [h,q] of [
   [t('01   Чёрный лебедь','01   Black Swan'),t('Когда стремление к точности начинает мешать танцу?','When does the pursuit of precision get in the way of dancing?')],
   [t('02   Звук металла','02   Sound of Metal'),t('Что остаётся у музыканта, когда привычный звук исчезает?','What remains for a musician when familiar sounds disappear?')],
   [t('03   Билли Эллиот','03   Billy Elliot'),t('Кто первым видит в мальчике артиста? А в какой сцене это замечаете вы?','Who first sees an artist in the boy? When do you notice it yourself?')]
  ])box.append(el('h3','aw-guide',h),el('p','aw-note',q));
  box.append(button(t('Получать киноподборки','Get film picks'),()=>offer('cinema','gift'),'aw-primary'))
 }
 function offer(k,why,source=here){
  const city=why==='city', name=title(k);
  const h=({dates:t('Когда следующий показ?','When is the next show?'),seats:t('Если появятся места','If seats open up'),actor:t('Следить за проектами','Follow new projects'),first:t('Узнавать о старте продаж','Hear about ticket releases'),onSale:t('Напомнить о старте продаж','Ticket release news'),gift:t('Киноподборки «Аэлиты»','AELITA film picks'),save:t('Новости из избранного','Updates on a saved event')})[why]||label(why);
  const box=modal(h,(city||why==='personal')&&['tickets','projects','home'].includes(k)?'':name);
  const intro=t('Учтём ваш выбор в анонсах «Аэлиты».','Your choice helps us plan our announcements.');
  box.append(el('p','aw-note',city?t('Укажите город, чтобы мы учли его при планировании гастролей.','Your city helps us plan future tours.'):why==='seats'?t('Сообщите о своём интересе. Место за вами не бронируется.','Let us know you’re interested. This does not reserve a seat.'):why==='first'?t('Запишем ваш интерес к предпродажам. Ранний доступ зависит от события.','Register interest in presales. Early access depends on the event.'):intro));
  const channels=el('div','aw-switch'),form=el('form','aw-form'),tg=el('div','aw-tg');
  const emailTab=button(t('По почте','Email'),()=>tab(false)),tgTab=button('Telegram',()=>tab(true));
  function tab(isTg){
   emailTab.setAttribute('aria-pressed',String(!isTg));tgTab.setAttribute('aria-pressed',String(isTg));
   form.hidden=isTg;tg.hidden=!isTg;
  }
  channels.append(emailTab,tgTab);tab(false);
  tg.append(el('p','aw-note',city?t('Нажмите «Старт» в боте. Там вы сможете подтвердить подписку и указать город.','Tap Start in the bot to confirm your subscription and enter your city.'):t('Нажмите «Старт» в боте и подтвердите выбор. Переход по ссылке не оформляет подписку.','Tap Start in the bot and confirm your choice. Opening the link alone won’t subscribe you.')),bot(k,why,source));
  if((city||why==='personal')&&['tickets','projects','home'].includes(k)){
   const wrap=el('label','aw-field',t('Проект','Project')),select=el('select');
   select.append(new Option(t('Вся афиша','All events'),k));
   for(const [code,x] of Object.entries(pages))if(['project','show','event'].includes(x[1]))select.append(new Option(title(code),code));
   select.onchange=()=>{k=select.value;tg.replaceChild(bot(k,why,source),tg.lastElementChild)};
   wrap.append(select);box.append(wrap)
  }
  box.append(channels,form,tg);
  function input(label,type,autocomplete){
   const wrapper=el('label','aw-field',label),v=el('input','ym-disable-keys');
   v.required=true;v.type=type;v.autocomplete=autocomplete;v.maxLength=type==='email'?254:64;
   wrapper.append(v);form.append(wrapper);return v;
  }
  const town=city?input(t('Город','City'),'text','address-level2'):null;
  const address=input(t('Электронная почта','Email address'),'email','email');
  function consent(a,b,hash=''){
   const wrap=el('label','aw-check'),c=el('input'),s=el('span'),l=link(b,base+'consent/'+hash,'');
   l.target='_blank';l.rel='noopener noreferrer';c.type='checkbox';c.required=true;s.append(a,' ',l);wrap.append(c,s);form.append(wrap);return c
  }
  const pd=consent(t('Даю согласие на','I agree to the'),t('обработку персональных данных','processing of my personal data'));
  const consentMail=consent(t('Хочу получать','I agree to receive'),t('новости и рекламные анонсы «Аэлиты»','AELITA news and promotions'),'#rassylka');
  const send=el('button','aw-primary',t('Подписаться по почте','Subscribe by email'));send.type='submit';
  const notice=el('p','aw-note');notice.setAttribute('role','status');
  form.append(send,notice,el('p','aw-foot',t('Подтверждение по ссылке из письма. Отписаться можно в каждом выпуске.','Confirm via email. Unsubscribe in any newsletter.')));
  let pending=false;
  function refresh(){send.disabled=pending||!pd.checked||!consentMail.checked}
  form.addEventListener('change',refresh);refresh();
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(pending||!pd.checked||!consentMail.checked||!form.reportValidity())return;
   const email=address.value.trim(),place=town?.value.trim().replace(/\s+/g,' ');
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){notice.textContent=t('Проверьте адрес почты.','Check your email address.');address.focus();return}
   if(city&&!/^[\p{L}][\p{L} .’'()-]{1,63}$/u.test(place||'')){notice.textContent=t('Укажите название города.','Enter a city name.');town.focus();return}
   const fields={Email:email,'Интерес':pages[k][2],'Запрос':reasons[why][0],'Источник':why==='similar'?'После покупки':pages[source][2],'Канал':'Email'};
   if(city)fields['Город']=place;
   pending=true;refresh();notice.textContent=t('Отправляем…','Sending…');
   box.querySelectorAll('input,select,.aw-switch button').forEach(x=>x.disabled=true);
   try{
    let response={};
    const ok=await window.AELITA_sendLead(('Подписки · '+fields['Запрос']+' · '+fields['Интерес']).slice(0,120),fields,{newsletter:true,onSuccess:r=>response=r||{}});
    if(!ok||!['confirm_sent','confirm_queued','pending','subscribed'].includes(response.newsletter))throw Error();
    const active=response.newsletter==='subscribed';
    const msg=el('p','aw-ok',active?t('Адрес уже подтверждён. Мы записали ваш выбор.','Email already confirmed. Your preferences have been saved.'):t('Откройте ссылку из письма и нажмите «Подтвердить подписку». Если письма нет, проверьте папку «Спам».','Open the link in your email and tap “Confirm subscription”. Check Spam if needed.'));
    msg.setAttribute('role','status');msg.tabIndex=-1;
    form.reset();box.replaceChildren(...Array.from(box.children).slice(0,3),msg,button(t('Готово','Done'),()=>sheet.close(),'aw-primary'));msg.focus()
   }catch{
    notice.textContent=t('Подписку подтвердить не удалось. Проверьте почту или повторите позже.','Could not verify the request. Check your inbox or try again later.');
   }finally{pending=false;box.querySelectorAll('input,select,.aw-switch button').forEach(x=>x.disabled=false);refresh()}
  });
 }

 let kept=[],flash;
 const hearts=[],hubs=[];
 const listing=['home','projects','tickets'].includes(here);
 function loadKept(){
  const raw=read(FAV);
  if(Array.isArray(raw))kept=[...new Set(raw.filter(k=>typeof k==='string'&&Object.hasOwn(pages,k)))].slice(0,60)
 }
 function savedList(){
  const box=modal(t('Избранное','Saved'),kept.length?t('Сохранено на этом устройстве.','Saved on this device.'):t('Нажмите на сердце рядом с проектом, чтобы сохранить его здесь.','Tap the heart on a project to save it here.'));
  for(const k of kept){
   const item=el('div','aw-item'),actions=row();
   const a=link(title(k),base+pages[k][0]+'/','aw-name');
   actions.append(button(t('Получать новости','Get updates'),()=>offer(k,'save')),button(t('Убрать','Remove'),()=>{toggle(k);savedList()}));
   item.append(a,actions);box.append(item);
  }
  box.append(button(t('К выбору подписки','Choose updates'),options,'aw-soft'));
 }
 function paint(){
   for(const [b,k] of hearts){
    const checked=kept.includes(k),txt=checked?t('Убрать из избранного','Remove from saved'):t('В избранное','Save');
    b.setAttribute('aria-pressed',String(checked));b.title=txt;b.setAttribute('aria-label',txt+' · '+title(k));
   }
   for(const b of hubs){
    b.textContent=b.dataset.label+(kept.length?' · '+kept.length:'');
   }
 }
 function toggle(k){
   stop();
   const add=!kept.includes(k);
   kept=add?[k,...kept]:kept.filter(x=>x!==k);
   const saved=write(FAV,kept);paint();
   const status=$('#aw-status');
   if(status&&!sheet?.open){
    status.textContent=!saved?t('Изменения действуют до обновления страницы','Changes apply until reload'):add?t('В избранном','Saved'):t('Убрано из избранного','Removed from saved');
    clearTimeout(flash);flash=setTimeout(()=>status.textContent='',1750);
   }
   return saved
 }
 function heart(k){
   const b=button('',()=>toggle(k),'aw-heart aw-corner');
   b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.25 3.9 12.5C-1 7.3 5.3 0.3 10.6 5.5L12 7l1.4-1.5c5.3-5.2 11.6 1.8 6.7 7Z"/></svg>';
   hearts.push([b,k]);return b
 }
 function row(){return el('div','aw-inline')}
 function cta(k,why,text){return button(text||label(why),()=>offer(k,why))}
 function options(){
  const box=modal(listing?t('Избранное и подписки','Saved and updates'):title(here));
  const links=el('div','aw-choices');
  if(listing){
   links.append(cta('tickets','month',t('Афиша на месяц','Monthly calendar')),cta('tickets','personal',t('Новости проекта','Project updates')),cta('tickets','city'));
  }else{
   const type=pages[here][1];
   if(type==='artist')links.append(cta(here,'actor',t('Следить за проектами','Follow projects')));
   else{
    const why=here==='salon'?'onSale':type==='project'?'project':'dates';
    links.append(cta(here,why,why==='project'?t('Следить за проектом','Follow this project'):why==='onSale'?t('Узнать о старте продаж','Hear when tickets go on sale'):t('Узнать о новых датах','Get new dates')),cta(here,'city'));
   }
   const save=button('',()=>{
    const stored=toggle(here);sync();
    note.textContent=stored?t('Изменения сохранены на этом устройстве.','Updated on this device.'):t('Только до обновления страницы.','For this page only.');
   });
   const note=el('p','aw-note');note.setAttribute('role','status');
   function sync(){save.textContent=kept.includes(here)?t('Убрать из избранного','Remove from saved'):t('В избранное','Save on this device')}
   sync();links.append(save,note);
  }
  links.append(button(t('Открыть избранное','View saved'),savedList));
  box.append(links)
 }
 function hub(){
  const r=row(),b=button('',options,'aw-link aw-open');
  b.dataset.label=t('Избранное и подписки','Saved and updates');b.setAttribute('aria-haspopup','dialog');
  hubs.push(b);r.append(b);return r
 }
 // Do not suggest extra dates beside an available ticket. Only add an alert if sales change.
 function watchSales(card,k,where){
  const anchors=all('a[data-performance-id],a[href*="tickets-buy"]',card);
  if(!anchors.length)return;
  const r=row(),action=button('',()=>offer(k,action.dataset.reason));r.append(action);
  function set(){
   const unavailable=anchors.some(a=>a.matches('.is-soldout'));
   const pending=anchors.some(a=>a.matches('.is-closed')&&/ещ[её] не началась|not yet open/i.test(a.textContent));
   if(!unavailable&&!pending){r.remove();return}
   action.dataset.reason=unavailable?'seats':'onSale';
   action.textContent=unavailable?t('Узнать о новых местах','Notify me about seats'):t('Узнать о старте продаж','Notify me when sales start');
   if(!r.isConnected)where.append(r)
  }
  const o=new MutationObserver(set);
  anchors.forEach(a=>o.observe(a,{attributes:true,attributeFilter:['class','aria-disabled'],childList:true,subtree:true,characterData:true}));set()
 }
 function signup(native){
  const wrap=$('.wrap',native),field=$('#subEmail',native),submit=$('#subSubmit',native),consents=$('.sub-consents',native);
  if(!wrap||!field?.closest('.sub-form')||!submit||!consents||!$('#subOk',native)||!$('#subErr',native))return;
  const old=$('#notifyTabs',native),ticket=$('#notifyBot a',native);
  if(old&&!ticket)return;
  const byEmail=el('div','aw-mail'),byTg=el('div','aw-tg'),switcher=el('div','aw-switch');
  const email=button(t('По почте','Email'),()=>choose(false)),telegram=button('Telegram',()=>choose(true));
  function choose(tg){
   email.setAttribute('aria-pressed',String(!tg));telegram.setAttribute('aria-pressed',String(tg));
   byEmail.hidden=tg;byTg.hidden=!tg;
  }
  choose(false);switcher.append(email,telegram);
  const title=$('h2',native);
  if(title)title.textContent=here==='tickets'?t('Когда откроются продажи?','When do tickets go on sale?'):t('Афиша «Аэлиты»','AELITA calendar');
  const intro=all(':scope>p:not(#subOk):not(#subErr)',wrap);
  if(intro.length){
   intro[0].textContent=here==='tickets'?t('Сообщим о старте продаж и новых датах.','Get ticket releases and new dates.'):t('Новые показы, города и встречи.','New shows, cities and events.');
   intro.slice(1).forEach(p=>p.remove());
  }
  const area=field.closest('.sub-form');
  const slot=$('#notifySite',native);
  if(old)old.remove();
  if(ticket){
   ticket.textContent=t('Оставить заявку на билет в Telegram','Request a ticket in Telegram');
   ticket.className='aw-link';
   const request=row();request.classList.add('aw-ticket-request');request.append(ticket);
   $('#notifyBot',native).replaceWith(request);
  }
  if(slot)slot.prepend(switcher,byEmail,byTg);else area.before(switcher,byEmail,byTg);
  byEmail.append(area,consents,submit,$('#subErr',native),$('#subOk',native),el('p','aw-foot',t('Подтвердите адрес по ссылке из письма. Отписаться можно в каждом выпуске.','Confirm via the link in your email. Unsubscribe in any issue.')));
  byTg.append(el('p','aw-note',t('В боте нажмите «Старт» и подтвердите подписку.','Tap Start in the bot and confirm your choice.')),bot('tickets',here==='tickets'?'onSale':'month'));
  native.classList.add('aw-signup');
  for(const input of [field,...all('input',consents)])input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!submit.disabled){e.preventDefault();submit.click()}});
 }
 function mount(){
  const type=pages[here][1],main=$('main');loadKept();
  if(!main)return;
  const status=el('div','aw-status');status.id='aw-status';status.setAttribute('role','status');document.body.append(status);
  if(listing){
   const top=$('.tk-grid,.pj-featured,.up-wrap',main);
   if(top){
    const target=here==='tickets'?$('.cinema-notices',main)||top:top;
    const block=hub();block.classList.add('aw-tools');
    if(here==='home'&&target.nextElementSibling?.matches('.hm-mob'))target.nextElementSibling.append(block);
    else target.after(block);
   }
   for(const card of all('article.tk-card,article.up-card,article.cinema-card,.pj-feat',main)){
    const a=$('h3 a,h2 a',card)||$('.up-img,.tk-img,.pj-feat-img',card),k=a&&codeFor(a.pathname);
    if(!k)continue;
    card.classList.add('aw-host');card.append(heart(k));
    if(card.matches('.up-card')&&a.closest('h3'))a.classList.add('aw-more');
    const details=$('.tk-actions .btn-outline',card);
    if(details&&details.href===a.href&&a.closest('h2,h3')){
     a.classList.add('aw-more');details.remove()
    }
    if(card.matches('.cinema-card')){
     const r=row();r.append(cta(k,'onSale',t('Узнать о старте продаж','Ticket release news')));card.append(r)
    }else if(!card.matches('.pj-feat'))watchSales(card,k,$('.tk-body',card)||card)
   }
   for(const a of all('.hm-proj-grid > a.hm-proj, .cat-section a.card',main)){
    const k=codeFor(a.pathname);if(!k)continue;
    const wrap=el('div','aw-host aw-tile');
    a.before(wrap);wrap.append(a,heart(k))
   }
  }
  if(['show','project','event'].includes(type)){
    const area=$('#afisha .wrap',main),old=$('#afisha .no-shows',main);
    const r=hub();
    if(old){
     const oldLink=$('a[href*="#subscribe"]',old);
     if(oldLink)oldLink.replaceWith(r);else old.append(r);
    }else if(area){const heading=$('.iv-head,h2',area);if(heading)heading.after(r);else area.append(r)}
    else{
     const host=$('#wc-tickets',main)||$('.cinema-hero,header,.hero-cta',main);
     const block=el('div','aw-line');block.append(r);if(host)host.after(block);else main.append(block);
    }
    if(here==='whip'&&$('#wc-tickets'))watchSales($('#wc-tickets'),here,$('#wc-tickets'));
    if(here==='salon'){
     const notify=cta(here,'onSale',t('Узнать о старте продаж','Notify me when sales start'));
     notify.classList.add('aw-important');r.prepend(notify);
    }
    for(const a of all('a[href$="#subscribe"]')){
     if(a.closest('#subscribe')||!a.closest('main,#mob-cta'))continue;
     a.addEventListener('click',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();offer(here,here==='salon'?'onSale':'dates')}})
    }
  }
  if(type==='artist')($('.bio-info',main)||main).append(hub());
  if(here==='team'||here==='rezidents'){const strip=el('div','aw-line'),r=row();r.append(cta(here,'project',t('Получать новости команды','Get team updates')));strip.append(r);main.append(strip)}
  if(type==='article'||here==='cinema'||here==='whip'){
   const r=row();if(type==='article')r.append(cta(here,'read',t('Получать новые публикации','Get new articles')));
   if(['filmw','filmm','cinema','whip'].includes(here)){
    const read=button(t('Три фильма после «Одержимости»','Three films after Whiplash'),guide);read.classList.add('aw-guide-link');
    const fold=$('.ap-film',main);if(fold)fold.append(read);else r.append(read);
   }
   if(r.childElementCount){const strip=el('div','aw-line');strip.append(r);main.append(strip)}
  }
  const native=$('#subscribe',main);
  if(native&&['home','tickets'].includes(here))signup(native);
  paint();
  window.addEventListener('storage',e=>{if(e.key===FAV){kept=[];loadKept();paint()}if(e.key===PREF&&suppress())stop()});
  if(here==='tickets'){
   const match=location.hash.match(/^#after-(whip|iov|cinema|tickets|salon)$/);
   if(match){
    const r=row();
    const strip=el('div','aw-line');strip.id='aw-after';strip.append(r);
    ($('.tk-grid',main)||main.firstElementChild).before(strip);
    r.append(button(t('Получать анонсы похожих событий','Get similar events'),()=>offer(match[1],'similar','tickets')));
    offer(match[1],'similar','tickets');
   }else if(location.hash==='#saved')savedList()
  }
  if(location.hash==='#subscribe'&&native){stop();native.scrollIntoView({block:'center',behavior:'instant'})}
  if(!retired)invitations(type)
 }

 function invitations(type){
  if(suppress()||document.documentElement.classList.contains('a11y'))return;
  const viewKey='aw_views_v1',returnKey='aw_return_v1';
  const tracked=()=>window.AelitaCookies?.canTrack()===true;
  let pair=false,returning=false,recorded=false;
  function historySignals(){
    if(!tracked()){pair=false;returning=false;try{localStorage.removeItem(returnKey);sessionStorage.removeItem(viewKey)}catch{}return}
    if(recorded)return;recorded=true;
    const visited=read(viewKey,true)||{};
    const prev=read(returnKey);
    returning=Boolean(prev&&Date.now()-prev>1800000&&Date.now()-prev<day*30);
    if(type==='show'&&visited.first&&visited.first!==here)visited.pair=true;
    if(type==='show'&&!visited.first)visited.first=here;
    pair=visited.pair===true;
    write(viewKey,visited,true);write(returnKey,Date.now());
  }
  historySignals();window.addEventListener('aelita:cookie-choice',historySignals);
  const visible=x=>{const b=x.getBoundingClientRect(),s=getComputedStyle(x);return b.width&&b.height&&b.bottom>0&&b.top<innerHeight&&b.left<innerWidth&&b.right>0&&s.visibility!=='hidden'&&s.display!=='none'&&s.opacity!=='0'};
  function blocked(){
   return document.hidden||innerWidth<320||innerHeight<495||document.documentElement.classList.contains('a11y')||
    document.activeElement?.matches('input,textarea,select,[contenteditable=true]')||
    all('#cookie-banner,dialog[open],#mMenu.open,.thanks-modal.open,#ios-hint,[aria-modal=true]:not(#mMenu),[data-newsletter-invite-block],#subscribe,.whiplash-formats,.checkout-form').some(visible)
  }
  const descriptions={
    feature:[t('Что посмотреть дальше?','What to see next?'),t('Культурная подборка «Аэлиты» и новые даты показов.','Picks from AELITA and new show dates.')],
    personal:[t('Соберите свою афишу','Build your calendar'),t('Сохраняйте спектакли и выбирайте, о чём получать новости.','Save shows and choose your updates.')],
    first:[t('Узнавать о продажах раньше?','Hear about ticket releases?'),t('Отметьте интерес к раннему доступу на события «Аэлиты».','Register interest in AELITA presales.')],
    read:[t('Читать дальше','More to read'),t('Новые материалы и анонсы «Аэлиты».','New stories and events from AELITA.')],
    gift:[t('Три фильма после «Одержимости»','Three films after Whiplash'),t('Мини-гид с вопросами к каждому фильму. Можно открыть сразу.','A short guide with questions for each film. Read it now.')]
  };
  function dismiss(){remember('deferredAt');stop()}
  function show(why){
   if(retired||autoCard||blocked()||suppress())return;
   const box=el('aside','aw-hint');box.id='aelita-news-invite';box.setAttribute('aria-labelledby','aw-offer');
   const close=button('×',dismiss,'aw-x');close.setAttribute('aria-label',t('Закрыть предложение на 30 дней','Dismiss for 30 days'));
   const h=el('h2','',descriptions[why][0]);h.id='aw-offer';
   const r=row();
   r.append(button(why==='gift'?t('Открыть мини-гид','Read the guide'):t('Выбрать подписку','Choose updates'),()=>why==='gift'?guide():offer(here,why),'aw-primary'));
   box.append(close,h,el('p','aw-note',descriptions[why][1]),r);
   box.style.visibility='hidden';document.body.append(box);
   const coords=box.getBoundingClientRect();
   const overlap=all('.whiplash-buy,.up-buy,.tk-actions,[data-performance-id],.buy-btn,form,.hero-cta,#mob-cta:not(.hidden),#tg-widget.visible,#back-to-top.visible,.aw-inline').filter(visible).some(n=>{
    const rect=n.getBoundingClientRect();return rect.bottom>coords.top-8&&rect.top<coords.bottom+8&&rect.right>coords.left&&rect.left<coords.right
   });
   if(overlap||!write(SEEN,1,true)||!remember('shownAt')){box.remove();return}
   autoCard=box;box.style.visibility='';clearInterval(timer);
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&autoCard)dismiss()});
   const hide=()=>{if(autoCard)stop()};
   const check=()=>{if(autoCard&&(blocked()||all('.whiplash-buy,.up-buy,.tk-actions,[data-performance-id],form,.hero-cta,#mob-cta:not(.hidden),.aw-line,.aw-inline').filter(x=>!autoCard.contains(x)&&visible(x)).some(n=>{
     const x=n.getBoundingClientRect();return x.bottom>coords.top-8&&x.top<coords.bottom+8&&x.right>coords.left&&x.left<coords.right
   })))hide()};
   const observer=watcher=new MutationObserver(()=>{if(autoCard)check()});
   observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden','class','style']});
   window.addEventListener('scroll',check,{passive:true});
   window.addEventListener('resize',hide,{once:true});
   document.addEventListener('focusin',e=>{if(autoCard&&!autoCard.contains(e.target))stop()});
   document.addEventListener('visibilitychange',hide,{once:true})
  }
  let elapsed=0,settled=performance.now(),scrolled=false,last=settled;
  window.addEventListener('scroll',()=>{scrolled=true;settled=performance.now()},{passive:true});
  document.addEventListener('mouseleave',e=>{if(!e.relatedTarget&&e.clientY<=0&&elapsed>=12000&&matchMedia('(hover:hover) and (pointer:fine)').matches)show('gift')});
  timer=setInterval(()=>{
    const now=performance.now(),delta=now-last;last=now;
    if(retired||suppress())return stop();
    if(blocked())return;
    elapsed+=Math.min(delta,1250);
    if(now-settled<2000||elapsed<6000)return;
    const bottom=$('main').getBoundingClientRect().bottom;
    if(type==='article'&&scrolled&&bottom<innerHeight+140)return show('read');
    if(pair&&tracked())return show('personal');
    if(returning&&tracked()&&elapsed>=10000)return show('first');
    if(elapsed>=90000)show('feature')
  },1000)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

