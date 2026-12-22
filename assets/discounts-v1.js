(()=>{
'use strict';
const en=document.documentElement.lang==='en',lang=en?'en':'ru',t=(ru,eng)=>en?eng:ru,prefix=en?'/en':'';
const root=document.getElementById('offer-list'),key='aelita_account_token';
const endpoint='https://functions.yandexcloud.net/d4e6fkhq38dljnvujudn';
const money=n=>(en?'₽':'')+n.toLocaleString(en?'en-GB':'ru-RU',{maximumFractionDigits:2})+(en?'':' ₽');
const date=ts=>new Intl.DateTimeFormat(en?'en-GB':'ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(ts)+t(' МСК',' MSK');
const controls=document.querySelectorAll('button[data-count]');
controls.forEach(b=>b.onclick=()=>{
 const full=Number(b.dataset.count)*2000;
 controls.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 document.getElementById('calc-sum').textContent=money(full-800);
 document.getElementById('calc-full').textContent=money(full);
});
const session=()=>{try{return localStorage.getItem(key)||''}catch{return ''}};
const node=(tag,cls='',text='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
const link=(text,url,cls='dr-link')=>{const x=node('a',cls,text);x.href=url;return x};
const button=(text,fn,cls='dr-cta')=>{const x=node('button',cls,text);x.type='button';x.onclick=fn;return x};
const para=s=>node('p','',s);
const login=prefix+'/account/?next='+encodeURIComponent(prefix+'/discounts/#offers');
let epoch=0,active='',timer;
async function request(action,id,token){
 const r=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,id,token}),signal:AbortSignal.timeout(24000)});
 const body=await r.json();if(!r.ok||!Array.isArray(body.offers))throw Error(body.error||'network');return body.offers;
}
function signup(){
 const form=node('form','offer-form'),field=node('label','',t('Почта для подписки и входа','Email for newsletter and sign-in')),email=node('input','ym-disable-keys');
 email.type='email';email.autocomplete='email';email.required=true;email.maxLength=200;
 field.append(email);form.append(field);
 for(const [text,anchor,label] of [[t('Согласен(на) на ','I consent to the '),'',t('обработку персональных данных','processing of my personal data')],[t('Согласен(на) получать ','I consent to receiving '),'#rassylka',t('новости и анонсы AELITA PRODUCTION','news and event announcements from AELITA PRODUCTION')]]){
  const wrap=node('label','cb-item'),input=node('input'),span=node('span','',text),a=link(label,prefix+'/consent/'+anchor,'');
  input.type='checkbox';input.required=true;a.target='_blank';a.rel='noopener';span.append(a);wrap.append(input,span);form.append(wrap);
 }
 const submit=node('button','dr-cta',t('Подписаться','Subscribe')),msg=node('p','offer-msg');
 msg.setAttribute('role','status');submit.type='submit';form.append(submit,msg);
 form.onsubmit=async e=>{
  e.preventDefault();if(submit.disabled||!form.reportValidity())return;
  submit.disabled=true;msg.textContent=t('Отправляем…','Submitting…');
  try{
   let result;
   const ok=await window.AELITA_sendLead('Скидки — подписка на показы',{Email:email.value.trim()},{newsletter:true,onSuccess:r=>{result=r}});
   if(!ok||!result?.ok||!['pending','subscribed'].includes(result.newsletter))throw Error('subscribe');
   msg.textContent=result.newsletter==='subscribed'?t('Подписка уже подтверждена. Войдите с этой почтой для проверки условий.','Subscription confirmed. Sign in with this email to check eligibility.'):t('Проверьте почту и подтвердите подписку по ссылке из письма. Затем вернитесь в раздел «Скидки» и войдите с той же почтой.','Check your email and confirm the subscription using the link. Then return to Discounts and sign in with the same address.');
   form.replaceChildren(msg);
  }catch{submit.disabled=false;msg.textContent=t('Не удалось проверить подписку. Проверьте почту и папку «Спам». Если письма нет, попробуйте позже.','Could not verify signup. Check your inbox and spam folder. If no email arrives, please try later.')}
 };
 return form;
}
function card(o,auth){
 const a=node('article','dr-card'),box=node('div'),side=node('div','dr-side'),row=node('div','draw-actions');
 box.append(node('h3','',o.event[lang]),para(date(o.event.start)),node('p','offer-price',money(o.price-o.amount)+t(' вместо ',' instead of ')+money(o.price)),para(t('Скидка на один билет — ','Saving on one ticket · ')+money(o.amount)),para(t('Промокод действует до ','Code expires ')+date(o.end)+'.'));
 if(o.code){
  const code=node('code','ym-hide-content',o.code),copy=button(t('Скопировать','Copy'),async()=>{
   try{await navigator.clipboard.writeText(o.code);copy.textContent=t('Скопировано','Copied')}
   catch{const range=document.createRange(),s=window.getSelection();range.selectNodeContents(code);s.removeAllRanges();s.addRange(range);copy.textContent=t('Код выделен','Code selected')}
  },'dr-link');
  side.append(node('span','dr-caption',t('Ваш промокод','Your promo code')),code,para(t('Скопируйте код и примените его до оплаты. Код одноразовый. Не передавайте его другим.','Copy the code and apply it before paying. This is a single-use code. Keep it private.')));
  row.append(copy,link(t('Купить билет','Buy ticket'),prefix+'/tickets-buy/?performance='+encodeURIComponent(o.event.id),'dr-cta'));
 }else if(o.step==='paused'){
  box.querySelector('.offer-price').remove();side.append(para(t('Выдача кодов временно недоступна. Проверьте условия позже.','Codes are temporarily unavailable. Please check again later.')));
 }else if(o.step==='existing'){
  side.append(para(t('Этот адрес уже был в рассылке до начала акции. Промокод доступен только новым подписчикам.','This address was already on the mailing list before the offer began. Only new subscribers qualify.')));
 }else if(o.step==='ready'){
  side.append(para(t('Подписка подтверждена. Получите одноразовый код на этот показ.','Subscription confirmed. Claim a single-use code for this performance.')));
  row.append(button(t('Получить промокод','Get promo code'),()=>load(o.id)));
 }else if(auth==='verify'){
  side.append(para(t('Подтвердите адрес для входа в личном кабинете.','Verify your account email first.')));
  row.append(link(t('Перейти в кабинет','Open account'),prefix+'/account/dashboard/'));
 }else{
  side.append(signup());
  row.append(auth==='yes'?button(t('Проверить подписку','Check subscription'),()=>load(),'dr-link'):link(t('Уже подтвердили? Войти','Already confirmed? Sign in'),login));
 }
 side.append(row);a.append(box,side);return a;
}
async function load(id){
 const run=++epoch,token=session();clearTimeout(timer);
 active=token;root.replaceChildren(para(t('Проверяем…','Checking…')));
 try{
  let auth=token?'yes':'guest',offers;
  try{offers=await request(id?'claim':token?'myOffers':'offers',id,token)}
  catch(e){
   if(!['verify_email','login'].includes(e.message))throw e;
   auth=e.message==='verify_email'?'verify':'guest';offers=await request('offers');
  }
  if(run!==epoch||session()!==token)return;
  root.replaceChildren();
  if(!offers.length){
   const box=node('div','dr-empty'),copy=node('div');
   copy.append(node('h2','',t('Сейчас открытых акций нет','No offers are open right now')),para(t('Когда акция начнётся, здесь появятся название показа, дата и срок действия кода.','When an offer opens, the performance, date and code expiry will appear here.')));
   box.append(copy,token&&auth==='yes'?link(t('Афиша','What’s on'),prefix+'/tickets/'):link(t('Войти и проверить свои коды','Sign in to check my codes'),login));root.append(box);
  }else{
   for(const o of offers)root.append(card(o,auth));
   timer=setTimeout(()=>load(),Math.max(500,Math.min(2147483000,Math.min(...offers.map(x=>x.end))-Date.now()+1000)));
  }
 }catch(e){
  if(run!==epoch)return;
  const msg={closed:t('Выдача завершена.','The offer has ended.'),not_confirmed:t('Подтвердите подписку по ссылке в письме.','Confirm your subscription using the link in your email.'),existing:t('Скидка доступна только новым подписчикам.','This offer is for new subscribers only.'),event_changed:t('Цена изменилась. Выдача приостановлена.','The price changed. New claims are paused.'),event_unavailable:t('Продажи сейчас недоступны.','Ticket sales are unavailable.')};
  root.replaceChildren(para(msg[e.message]||t('Не удалось проверить скидки. Повторите попытку.','Unable to check discounts. Please try again.')),button(t('Проверить снова','Check again'),()=>load(),'dr-link'));
 }
}
window.addEventListener('storage',e=>{if(!e.key||e.key===key)load()});
window.addEventListener('pageshow',e=>{if(e.persisted)load()});
window.addEventListener('aelita:account-changed',()=>load());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active!==session())load()});
load();
})();
