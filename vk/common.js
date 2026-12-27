/* Shared runtime. A VK launch is never an AELITA user session. */
'use strict';
const $=s=>document.querySelector(s), root=$('#app'), app=document.body.dataset.app;
const esc=v=>String(v??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const company='https://aelita-production.ru', api='https://api.aelita-production.ru';
const official=o=>/^https:\/\/(?:m\.|www\.|web\.)?vk\.(ru|com)$/.test(o);
function frameOK(){
  if(window.top===window)return true;
  try {
    const chain=Array.from(location.ancestorOrigins||[]);
    if(chain.length)return chain.every(official);
    return parent===top&&official(new URL(document.referrer).origin);
  }catch{return false;}
}
const embedded=frameOK()&&window.vkBridge?.isEmbedded();
if(embedded) {
  vkBridge.subscribe(({detail})=>{
    if(detail?.type!=='VKWebAppUpdateConfig')return;
    const inset=detail.data?.insets;
    for(const dir of ['top','bottom'])if(Number.isFinite(inset?.[dir]))
      document.documentElement.style.setProperty('--'+dir,Math.min(96,Math.max(inset[dir],0))+'px');
  });
  vkBridge.send('VKWebAppInit').catch(()=>{});
}
function link(path,text,cls='line'){
  return '<a class="'+cls+'" target="_blank" rel="noopener noreferrer" href="'+esc(company+path)+'">'+esc(text)+' <svg class="arrow" aria-hidden="true" viewBox="0 0 16 16"><path d="M2 14 14 2M3 2h11v11"/></svg></a>';
}
function button(key,text,cls='outline'){
  return '<button type="button" class="'+cls+'" data-act="'+esc(key)+'">'+esc(text)+'</button>';
}
const opts=(entries,val)=>entries.map(([key,label])=>'<option value="'+esc(key)+'"'+(String(val)===String(key)?' selected':'')+'>'+esc(label)+'</option>').join('');
const fmt=(x,opt)=>Number.isFinite(Date.parse(x))?new Intl.DateTimeFormat(window.AelitaUI?.en?'en-GB':'ru-RU',{timeZone:'Europe/Moscow',...opt}).format(new Date(x)):'';
const date=x=>fmt(x,{day:'numeric',month:'long'}), time=x=>fmt(x,{hour:'2-digit',minute:'2-digit'});
const when=x=>[date(x),time(x)&&time(x)+(window.AelitaUI?.en?' MSK':' МСК')].filter(Boolean).join(' · ');
const msk=(x=Date.now())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date(x));
const stamp=x=>date(x+'T12:00:00+03:00');
const muted=t=>'<p class="muted">'+esc(t)+'</p>';
const empty=t=>'<p class="empty">'+esc(t)+'</p>';
const meta=t=>'<div class="eyebrow">'+esc(t)+'</div>';
const title=(t,action='')=>'<div class="bar"><h1>'+esc(t)+'</h1>'+action+'</div>';
const tabs=(rows,selected)=>'<div class="tabs">'+rows.map(([value,name])=>button('tab:'+value,name,value===selected?'on':'')).join('')+'</div>';
const paths={
  agenda:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M8 14h2 M14 14h2 M8 17h2',
  wallet:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M15 5v3m0 3v2m0 3v3',
  projects:'M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z',
  more:'M3 6h18 M3 12h18 M3 18h18',
  tasks:'M8 5h13M8 12h13M8 19h13 M2 4l1.5 2L6 3M2 12h2 M2 19h2',
  people:'M16 20v-1a6 6 0 0 0-12 0v1 M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 7 M17 14q4 1 4 6',
  docs:'M5 2h10l4 4v16H5z M14 2v5h5 M9 12h6 M9 16h6',
  new:'M3 21l5-1L21 7l-4-4L4 16z M14 6l4 4',
  stats:'M4 21V10 M12 21V3 M20 21V7'
};
function navbar(rows,active){
  $('nav').hidden=!rows.length;document.body.classList.toggle('has-nav',!!rows.length);
  $('#nav').innerHTML=rows.map(([key,label,icon])=>'<button data-act="go:'+key+'"'+(key===active?' aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[icon||key]+'"/></svg>'+esc(label)+'</button>').join('');
}
let toastId;
function note(msg){clearTimeout(toastId);$('#notice').textContent=msg;$('#notice').hidden=false;toastId=setTimeout(()=>$('#notice').hidden=true,4600);}
const modal=$('dialog');
function popup(name,html){
  modalRevision++;
  $('#dialogTitle').textContent=name;$('#body').innerHTML=html;
  if(!modal.open)modal.showModal();modal.scrollTop=0;
}
let modalRevision=0;
function close(){modalRevision++;modal.close();$('#body').replaceChildren();}
$('#close').onclick=close;
modal.oncancel=e=>{e.preventDefault();close();};
function warn(form,t){const n=form.querySelector('[role=alert]');if(n){n.textContent=t;n.scrollIntoView({block:'nearest'});}else note(t);}
const errorText=e=>({
  auth:'Войдите снова. Проверьте логин и пароль АЭЛИТЫ.',denied:'Нет доступа к этому разделу. Проверьте права в АЭЛИТЕ.',
  slow:'Слишком много попыток. Попробуйте позже.',post_conflict:'Публикацию уже изменили. Обновите список.',
  crew_task_conflict:'Задачу уже изменили. Обновите список.',crew_task_locked:'Задачи сейчас доступны только для чтения.',
  schedule_passed:'Выберите время в будущем по Москве.',invalid_time:'Проверьте время публикации по Москве.',
  destination_changed:'Получатель изменился. Повторите проверку.',preview_required:'Повторите предпросмотр.',
  login_code_required:'Войдите через личный кабинет на сайте.',invalid_credentials:'Проверьте данные для входа в АЭЛИТУ.',
  invalid_login:'Проверьте данные для входа в АЭЛИТУ.',invalid_project:'Проверьте права на проект.',
  bad_login:'Проверьте данные для входа в АЭЛИТУ.',social_link_disconnected:'Подключите площадку в разделе автопостинга.'
}[e.message]||'Не удалось получить подтверждение от сервера. Проверьте соединение и обновите данные.');
async function request(path,{body,token,plain=false,html=false,local=false}={}){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),local?6500:15000);
  try{
    const r=await fetch((local?'':api)+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
      headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body&&!plain?{'Content-Type':'application/json'}:{})},
      cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:abort.signal});
    if(html){if(!r.ok)throw Error('catalog');return r.text();}
    const data=await r.json().catch(()=>null);
    if(!r.ok||!data||data.error)throw Error(r.status===429?'slow':r.status===401?'auth':r.status===403?'denied':data?.error||'network');
    return data;
  }finally{clearTimeout(timer);}
}
let session=null,seq=0;
function signIn(staff){
  return '<form id="login"><label>'+(staff?'Логин или почта сотрудника':'Почта, указанная при покупке')+'<input autocomplete="username" name="user" maxlength="254" type="'+(staff?'text':'email')+'" required></label>'+
    '<label>Пароль АЭЛИТЫ<input type="password" name="password" autocomplete="current-password" maxlength="256" required></label><p role="alert"></p>'+
    '<button class="solid">Войти</button></form>';
}
async function login(form,staff,done){
  const btn=form.querySelector('button'),v=new FormData(form),id=v.get('user').trim(),password=v.get('password');
  if(btn.disabled||!id||!frameOK())return;
  btn.disabled=true;warn(form,'');
  try{
    const data=await request(staff?'/crm':'/account/login',{body:staff?{action:'login',login:id,password}:{email:id,password}});
    if(!form.isConnected)return;
    if(staff&&data.user?.mustChange)return warn(form,'Задайте личный пароль в CRM на сайте, затем войдите снова.');
    if(!data.token||staff&&!data.user?.id)throw Error('auth');
    session={token:data.token,admin:staff?data.adminToken:null};
    done();
  }catch(err){if(form.isConnected)warn(form,errorText(err));}
  finally{form.elements.password.value='';btn.disabled=false;}
}
function logout(){
  const old=session;session=null;++seq;close();
  if(app!=='ticket'&&old)request('/crm',{body:{action:'logout_current',request_id:crypto.randomUUID()},token:old.token}).catch(()=>{});
  location.reload();
}
window.addEventListener('pagehide',()=>{if(session){session=null;++seq;close();root.replaceChildren();}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
const safeLink=u=>{try{const x=new URL(u);return x.protocol==='https:'&&!x.username&&!x.password?x:null;}catch{return null;}};
const privacy=link('/privacy/','Обработка данных','quiet');
function run(fn){
  if(frameOK())fn();
  else root.innerHTML=title('АЭЛИТА')+muted('Откройте приложение во ВКонтакте или на сайте компании.')+link('/vk/'+(app==='ticket'?'':app+'/'),'На сайт АЭЛИТЫ','solid');
}
