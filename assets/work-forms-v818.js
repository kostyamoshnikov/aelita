/* Working-form state stays in memory; no field contents are persisted or logged. */
(function(){
 'use strict';
 const states=new WeakMap(),roots=new Set(),guards=new Map();
 const selector='dialog form,.modal-box form,#inv-form,#inv-import,[data-work-guard]';
 const controls='input,textarea,select,[contenteditable="true"],[data-work-state]';
 let scheduled=false;
 const eligible=root=>root&&!root.closest('[data-work-untracked],#crm-reauth')&&!root.matches('#filters,#login');
 function visible(root){return !!root?.isConnected&&!root.closest('[hidden]')&&(!root.closest('dialog')||root.closest('dialog').open)&&root.getClientRects().length>0;}
 function elements(root){return [...(root.matches?.(controls)?[root]:[]),...root.querySelectorAll(controls)].filter(el=>!el.closest('[data-work-untracked]')&&!el.matches('button,input[type=button],input[type=submit],input[type=reset],[data-social-search]'));}
 function value(el){
  if(el.hasAttribute('data-work-state'))return el.getAttribute('data-work-state');
  const inactive=!!el.closest('fieldset:disabled');let v;
  if(el.type==='checkbox'||el.type==='radio')v=el.checked;
  else if(el.type==='file')v=[...el.files||[]].map(f=>[f.name,f.size,f.lastModified]);
  else if(el.tagName==='SELECT')v=[...el.selectedOptions].map(o=>o.value);
  else v=el.isContentEditable?el.innerHTML:el.value;
  return JSON.stringify([v,inactive]);
 }
 function baseline(root){return new Map(elements(root).map(el=>[el,value(el)]));}
 function watch(root){if(!eligible(root))return null;if(!states.has(root)){states.set(root,baseline(root));roots.add(root);}return states.get(root);}
 function dirty(root){const saved=watch(root);if(!saved)return false;const fields=elements(root);return fields.length!==saved.size||fields.some(el=>!saved.has(el)||saved.get(el)!==value(el));}
 function clean(root){if(!eligible(root))return;states.set(root,baseline(root));roots.add(root);paint(root);}
 function adopt(root,area){const saved=watch(root);if(!saved)return;for(const el of elements(area))if(!saved.has(el))saved.set(el,value(el));paint(root);}
 function feedback(message,root){let host=root?.closest('dialog')||root;if(!host||!visible(host))host=document.querySelector('#notice')||document.body;let note=host.querySelector(':scope > .work-form-status');if(!note){note=document.createElement('p');note.className='work-form-status';note.setAttribute('role','status');host.prepend(note);}if(note.textContent!==message)note.textContent=message;}
 function inScope(scope){return [...roots].filter(root=>visible(root)&&(!scope||scope===root||scope.contains(root)));}
 function busy(scope){return inScope(scope).some(root=>root.dataset.saving==='1'||root.dataset.workBusy==='1');}
 function hasChanges(scope){return inScope(scope).some(dirty)||(!scope&&[...guards.values()].some(g=>(!g.visible||g.visible())&&g.dirty?.()));}
 function canClose(scope){if(busy(scope)){feedback('Сохранение ещё выполняется. Дождитесь результата.',scope);return false;}return !hasChanges(scope)||confirm('Закрыть без сохранения изменений?');}
 function canLeave(){
  if(busy()||[...guards.values()].some(g=>(!g.visible||g.visible())&&g.busy?.())){feedback('Выполняется операция. Дождитесь результата, затем повторите переход.');return false;}
  return !hasChanges()||confirm('Есть несохранённые изменения. Уйти со страницы?');
 }
 function paint(root){
  if(!visible(root))return;const changed=dirty(root);root.toggleAttribute('data-work-dirty',changed);
  const dialog=root.closest('dialog');if(!dialog||dialog.id==='crm-reauth')return;
  let hint=dialog.querySelector(':scope > .work-dirty-hint');if(!hint){hint=document.createElement('p');hint.className='work-dirty-hint';hint.setAttribute('role','status');const title=dialog.querySelector(':scope > .row,:scope > .ed-dialog-head,h2');const head=title&&[...dialog.children].find(el=>el===title||el.contains(title));head?head.after(hint):dialog.prepend(hint);}
  const text=inScope(dialog).some(dirty)?'Есть несохранённые изменения':'';if(hint.textContent!==text)hint.textContent=text;hint.hidden=!text;
 }
 function update(){scheduled=false;for(const root of [...roots])if(!root.isConnected)roots.delete(root);document.querySelectorAll(selector).forEach(root=>{watch(root);paint(root);});}
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 function prepare(e){const root=e.target.closest?.(selector);if(root)watch(root);}
 document.addEventListener('focusin',prepare,true);document.addEventListener('beforeinput',prepare,true);
 document.addEventListener('input',schedule,true);document.addEventListener('change',schedule,true);
 document.addEventListener('reset',e=>queueMicrotask(()=>clean(e.target)),true);
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-close],[data-dialog-close]');if(!b)return;
  const d=(b.dataset.close&&document.getElementById(b.dataset.close))||b.closest('dialog');
  if(!d||d.id==='editor')return;
  if(!canClose(d)){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 document.addEventListener('cancel',e=>{if(e.target.id==='editor'||e.target.hasAttribute('data-work-managed-close'))return;if(!canClose(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
 window.addEventListener('beforeunload',e=>{if(hasChanges()||busy()){e.preventDefault();e.returnValue='';}});
 window.AelitaWorkForms={watch,clean,adopt,dirty,hasChanges,busy,canClose,canLeave,feedback,refresh:schedule,register:(key,guard)=>{guards.set(key,guard);return()=>guards.delete(key);}};
 function start(){update();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});window.dispatchEvent(new Event('aelita-work-forms-ready'));}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

// Read-only breakdown in the existing authenticated Inbox. No audience export.
;(function(){
 'use strict';
 function init(){
  const place=document.getElementById('ld-total')?.closest('p');
  if(!place||document.getElementById('aw-insights')||typeof window.inboxCall!=='function'||typeof window.getToken!=='function')return;
  const make=(tag,label)=>{const x=document.createElement(tag);if(label)x.textContent=label;return x};
  const root=make('details'),head=make('summary','Интересы зрителей · почта и Telegram'),box=make('div');
  root.id='aw-insights';root.className='editor-box';head.style.cursor='pointer';
  const refresh=make('button','Обновить');refresh.className='mini-btn';refresh.type='button';
  box.setAttribute('aria-live','polite');root.append(head,refresh,box);place.after(root);
  let generation=0,monitor=null;
  function clear(){generation++;clearInterval(monitor);box.replaceChildren();refresh.disabled=false}
  async function load(){
   clear();const token=getToken(),rev=generation;
   if(!token||!root.open)return;
   refresh.disabled=true;box.textContent='Собираем сводку…';
   monitor=setInterval(()=>{if(!root.open||getToken()!==token){root.open=false;clear()}},1000);
   try{
    const [leads,apps]=await Promise.all([inboxCall({action:'leads_list'}),inboxCall({action:'apps_list'})]);
    if(rev!==generation||getToken()!==token||!root.open)return;
    const groups=new Map();
    function collect(a,channel){
     const general=/^(Главная — подписка на показы|Афиша — подписка на старт продаж)$/.test(a.form||'');
     if(!general&&!String(a.form||'').startsWith('Подписки · '))return;
     const val=key=>String((a.fields||[]).find(x=>x.label===key)?.value||'').trim().replace(/\s+/g,' ').slice(0,100);
     const topic=val('Интерес')||'Афиша',purpose=val('Запрос')||'Новости',city=val('Город')||'—',src=val('Источник')||(general?(a.form.startsWith('Главная')?'Главная':'Афиша'):'—');
     const key=JSON.stringify([topic,purpose,city,src]).toLocaleLowerCase('ru');
     if(!groups.has(key))groups.set(key,{topic,purpose,city,src,mail:0,tg:0,confirmed:0});
     const row=groups.get(key);row[channel]++;if(channel==='mail'&&a.newsletterStatus==='confirmed')row.confirmed++;
    }
    for(const a of leads.leads||[])collect(a,'mail');
    for(const a of apps.applications||[])collect(a,'tg');
    const frag=document.createDocumentFragment();
    frag.append(make('p','Число заявок по темам и городам. Один зритель может оставить несколько заявок. Согласие и отписку проверяет раздел рассылок.'));
    if(!groups.size)frag.append(make('p','Заявок по этим темам пока нет.'));
    const wrap=make('div');wrap.style.overflowX='auto';const grid=make('table');grid.style.cssText='width:100%;text-align:left;font-size:14px;line-height:1.45;border-collapse:collapse';
    function line(tag,vals){
     const row=make('tr');
     for(const v of vals){const cell=make(tag,String(v));cell.style.cssText='padding:8px;vertical-align:top;border-bottom:1px solid #8886;overflow-wrap:anywhere;min-width:100px';row.append(cell)}
     grid.append(row);
    }
    if(groups.size)line('th',['Интерес','Запрос','Город','Источник','Почта','Из них с подтверждённой почтой','Telegram']);
    for(const r of [...groups.values()].sort((a,b)=>b.mail+b.tg-a.mail-a.tg||a.topic.localeCompare(b.topic,'ru')))line('td',[r.topic,r.purpose,r.city,r.src,r.mail,r.confirmed,r.tg]);
    wrap.append(grid);frag.append(wrap);box.replaceChildren(frag);
   }catch{if(generation===rev)box.textContent='Не удалось получить обе части сводки. Повторите позже.'}
   finally{if(generation===rev)refresh.disabled=false}
  }
  refresh.onclick=load;root.ontoggle=()=>root.open?load():clear();
  window.addEventListener('pagehide',()=>{root.open=false;clear()});
  window.addEventListener('storage',()=>{if(root.open){root.open=false;clear()}});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
