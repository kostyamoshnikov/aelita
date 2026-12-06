/* Person details stay in memory. Tickets and delivery are not changed here. */
(function(){
 'use strict';
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const roles={participant:'Участник',buyer:'Покупатель',primaryInvitee:'Основной приглашённый',registrant:'Оформивший регистрацию'};
 const fields={phone:'Телефон',email:'Электронная почта'};
 const parts=['lastName','firstName','middleName'];
 const when=value=>new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}).format(new Date(value))+' МСК';
 function create(hooks){
  let dialog,current=null,contexts={},baselines={},startValues={},saving=false,reviewRequired=false,returnFocus,focusError=false,generation=0,contactRequest=null;
  const conflicting=new Set();
  const kinds=['identity','response'];
  const form=kind=>dialog.querySelector('[data-person-form='+kind+']'),forms=()=>dialog.querySelectorAll('form');
  function clean(el){window.AelitaWorkForms?.clean(el);}
  function message(el,text,bad=false){el.textContent=text;el.classList.toggle('error',bad);}
  function rowValue(row,kind){return JSON.stringify(kind==='identity'?row.identity:row.response);}
  function values(kind){
   const fields=form(kind).elements;
   return kind==='identity'?{identity:Object.fromEntries(parts.map(p=>[p,fields.namedItem(p).value]))}:{response:fields.namedItem('response').value};
  }
  function setFormValues(kind,input){
   const fields=form(kind).elements;
   if(kind==='identity')for(const p of parts)fields.namedItem(p).value=input.identity[p];
   else fields.namedItem('response').value=input.response;
  }
  function updateControls(){
   dialog.querySelectorAll('button,input,select').forEach(el=>el.disabled=saving);
   const editable=!saving&&!reviewRequired&&hooks.canEdit();
   dialog.querySelectorAll('form button,form input,form select').forEach(el=>el.disabled=!editable||el.type==='radio'&&el.value==='conflict');
   window.AelitaWorkForms?.refresh();
  }
  function requireReview(text){
   reviewRequired=true;
   clearContacts();
   dialog.querySelector('[data-person-refresh]').hidden=false;
   message(dialog.querySelector('[data-person-message]'),text,true);
   updateControls();
  }
  function fill(row,kind){
   const f=form(kind);
   if(kind==='identity')for(const p of parts)f.elements.namedItem(p).value=row.identity?.[p]||'';
   else {
    f.elements.namedItem('response').value=row.response||'unknown';
    const conflict=dialog.querySelector('[data-person-response-conflict]');
    if(conflict)conflict.hidden=row.response!=='conflict';
   }
   message(f.querySelector('[data-person-feedback]'),'');
   baselines[kind]=rowValue(row,kind);startValues[kind]=JSON.stringify(values(kind));clean(f);
  }
  function heading(row){
   dialog.querySelector('h2').textContent=row.name;
   dialog.querySelector('[data-person-original]').textContent='В исходных документах: '+row.originalNames.join('; ');
   dialog.querySelector('[data-person-source]').innerHTML=row.sources.map(s=>'<li>'+esc(window.AelitaParticipantsView.sourceLabel(s))+(s.mode?' · '+esc(window.AelitaParticipantsView.modeLabel[s.mode]||'Формат не указан'):'')+(s.seatKey?' · место '+esc(s.seatKey):'')+(s.price!==undefined?' · '+esc(s.price)+' ₽':'')+(s.orderId?'<button type="button" class="mini-btn" data-person-order="'+esc(s.orderId)+'">Открыть заказ и билеты</button>':'')+'</li>').join('');
   dialog.querySelector('[data-person-history]').innerHTML=row.history.length?row.history.slice().reverse().map(h=>'<li>'+esc(when(h.at))+' · '+esc(h.actor)+' · '+esc(h.action)+(h.value?' — '+esc(h.value):'')+'</li>').join(''):'<li>Ручных изменений пока нет.</li>';
  }
  function clearContacts(){
   contactRequest?.abort();contactRequest=null;
   if(dialog)dialog.querySelector('[data-person-contacts]').replaceChildren();
  }
  function drawContacts(result){
   const box=dialog.querySelector('[data-person-contacts]');
   while(box.firstChild)box.firstChild.remove();
   for(const [kind,label] of Object.entries(fields)){
    const group=document.createElement('div');group.className='person-contact-group';
    const title=document.createElement('h4');title.textContent=label;group.append(title);box.append(group);
    const values=result.contacts.filter(item=>item.kind===kind&&typeof item.value==='string');
    if(!values.length){
     const note=document.createElement('p');note.className='hint';note.textContent=result.partial?'Данные неполные':'Не указан';group.append(note);continue;
    }
    for(const item of values){
     const row=document.createElement('div');row.className='person-contact';
     const value=document.createElement('span');value.className='person-contact-value';value.textContent=item.value;
     const origin=document.createElement('p');origin.className='hint person-contact-origin';
     origin.textContent=item.origins.map(source=>(roles[source.ownerRole]||'Контакт в документе')+' — '+source.sourceLabel).join('; ');
     const button=document.createElement('button');button.type='button';button.className='mini-btn';button.textContent=kind==='phone'?'Копировать телефон':'Копировать email';
     const feedback=document.createElement('span');feedback.setAttribute('role','status');feedback.className='person-contact-feedback';
     const fallback=document.createElement('input');fallback.readOnly=true;fallback.hidden=true;fallback.className='ym-disable-keys';
     fallback.setAttribute('inputmode','none');fallback.setAttribute('aria-label',label+' для ручного копирования');
     const current=()=>feedback.isConnected&&dialog?.open&&hooks.sessionCurrent();
     button.onclick=async()=>{
      if(!current()||button.getAttribute('aria-busy')==='true')return;
      button.setAttribute('aria-busy','true');
      feedback.textContent='';fallback.hidden=true;fallback.value='';
      try{
       await navigator.clipboard.writeText(item.value);
       if(current())feedback.textContent='Скопировано';
      }catch{
       if(!current())return;
       feedback.textContent='Скопируйте выделенное значение.';fallback.hidden=false;fallback.value=item.value;fallback.focus();fallback.select();
      }finally{
       button.removeAttribute('aria-busy');
      }
     };
     const actions=document.createElement('div');actions.className='person-contact-actions';actions.append(button,feedback);
     row.append(value,origin,actions,fallback);group.append(row);
    }
   }
  }
  async function loadContacts(row){
   clearContacts();
   const box=dialog.querySelector('[data-person-contacts]');
   if(!hooks.hasContacts?.()){box.textContent='Контакты пока недоступны. Обновите данные.';return;}
   box.textContent='Загружаем контакты…';
   const request=new AbortController();contactRequest=request;
   try{
    const result=await hooks.contacts(row.id,request.signal);
    if(request!==contactRequest||!dialog?.open||current?.id!==row.id)return;
    if(result&&Array.isArray(result.contacts))drawContacts(result);
    else box.textContent='Контакты пока недоступны. Обновите данные.';
   }catch(e){
    if(request!==contactRequest||!dialog?.open)return;
    if(e.status===409){
     requireReview('Карточка изменилась. Сверьте свежие данные.');
     box.textContent='Контакты будут загружены после сверки.';
    }else box.textContent='Не удалось загрузить контакты. Откройте карточку ещё раз.';
   }
  }
  function close(){
   if(!dialog?.open)return true;
   if(saving||window.AelitaWorkForms&&!AelitaWorkForms.canClose(dialog))return false;
   forms().forEach(clean);clearContacts();dialog.close();
   const focus=returnFocus?.isConnected?returnFocus:document.querySelector('[data-participant-person="'+current?.id+'"]')||document.getElementById('participants-status');
   current=null;contexts={};baselines={};startValues={};conflicting.clear();reviewRequired=false;focus?.focus?.({preventScroll:true});return true;
  }
  function setup(){
   if(dialog)return;
   dialog=document.createElement('dialog');dialog.id='participants-person-dialog';dialog.setAttribute('data-work-managed-close','');dialog.setAttribute('aria-labelledby','participants-person-title');
   dialog.innerHTML=`
    <div class="participant-person-head">
     <h2 id="participants-person-title"></h2>
     <button type="button" class="mini-btn" data-person-close aria-label="Закрыть карточку участника">×</button>
    </div>
    <p data-person-message role="status" aria-live="polite"></p>
    <button type="button" class="mini-btn" data-person-refresh hidden>Сверить с актуальными данными</button>
    <form data-person-form="response">
     <fieldset class="person-response">
      <legend>Ответ об участии</legend>
      <div class="person-response-options">
       <label><input type="radio" name="response" value="unknown">Пока не подтвердил</label>
       <label><input type="radio" name="response" value="confirmed">Подтвердил участие</label>
       <label><input type="radio" name="response" value="declined">Отказался</label>
      </div>
      <input type="radio" name="response" value="conflict" hidden disabled>
      <p data-person-response-conflict class="hint" hidden>Ответы в источниках расходятся. Уточните ответ участника.</p>
      <p class="hint">Отказ убирает человека из ожидаемых зрителей. Билет и приглашение сохраняются.</p>
      <div class="participants-actions">
       <button type="submit" class="mini-btn">Сохранить ответ</button>
       <button type="button" class="mini-btn" data-person-reset="response">Вернуть ответ из источника</button>
      </div>
      <p class="person-form-feedback" data-person-feedback role="status"></p>
     </fieldset>
    </form>
    <section class="person-contacts" aria-label="Контакты" data-work-untracked>
     <h3>Контакты</h3><div data-person-contacts aria-live="polite"></div>
    </section>
    <p class="hint" data-person-original></p>
    <h3>Основания участия</h3><ul data-person-source></ul>
    <form data-person-form="identity">
     <h3>Имя в списке участников</h3><p class="hint">Заполняйте только известные части имени. Фамилия не определяется автоматически; исходные документы сохраняются.</p>
     <label>Фамилия<input class="ym-disable-keys" name="lastName" autocomplete="off" maxlength="80"></label>
     <label>Имя<input class="ym-disable-keys" name="firstName" autocomplete="off" maxlength="80"></label>
     <label>Отчество — если известно<input class="ym-disable-keys" name="middleName" autocomplete="off" maxlength="80"></label>
     <div class="participants-actions"><button type="submit" class="mini-btn">Сохранить имя</button><button type="button" class="mini-btn" data-person-reset="identity">Вернуть имя из документов</button></div>
     <p class="person-form-feedback" data-person-feedback role="status"></p>
    </form>
    <details><summary>История имени и ответов</summary><ol data-person-history></ol></details>`;
   document.body.append(dialog);
   dialog.querySelector('[data-person-close]').onclick=close;
   dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
   dialog.addEventListener('close',()=>{if(dialog&&!dialog.open)clearContacts();});
   dialog.querySelector('[data-person-refresh]').onclick=reconcile;
   for(const kind of kinds)form(kind).onsubmit=e=>{e.preventDefault();save(kind,false);};
   dialog.querySelectorAll('[data-person-reset]').forEach(b=>b.onclick=()=>save(b.dataset.personReset,true));
   dialog.addEventListener('click',e=>{const b=e.target.closest('[data-person-order]');if(b&&close())window.openWorkOrder?.(b.dataset.personOrder);});
  }
  async function reconcile(){
   if(!current||saving||!hooks.refresh)return;
   const epoch=generation;
   const draft=Object.fromEntries(kinds.map(kind=>[kind,values(kind)]));
   const dirty=kinds.filter(kind=>JSON.stringify(draft[kind])!==startValues[kind]);
   const previous={...baselines};
   const messageBox=dialog.querySelector('[data-person-message]');
   const refreshButton=dialog.querySelector('[data-person-refresh]');
   saving=true;updateControls();message(messageBox,'Загружаем актуальные данные…');
   try{
    const result=await hooks.refresh(current.id,current.members);
    if(epoch!==generation)return;
    if(!result){
     refreshButton.hidden=true;
     message(messageBox,'Основания участия изменились. Черновик остался здесь. Откройте карточку из обновлённого списка для новой правки.',true);
     return;
    }
    const {row,context,editable}=result;
    current=row;heading(row);
    const responseTitles={unknown:'Пока не подтвердил',confirmed:'Подтвердил участие',declined:'Отказался',conflict:'Ответы расходятся'};
    for(const kind of kinds){
     contexts[kind]=context;
     fill(row,kind);
     const latest=values(kind);
     const retain=dirty.includes(kind)&&JSON.stringify(draft[kind])!==startValues[kind];
     if(retain){
      setFormValues(kind,draft[kind]);
      if(rowValue(row,kind)!==previous[kind]||conflicting.has(kind)){
       conflicting.add(kind);
       const preview=kind==='identity'?parts.map(p=>latest.identity[p]).filter(Boolean).join(' '):responseTitles[latest.response];
       message(form(kind).querySelector('[data-person-feedback]'),'На сервере сейчас: '+(preview||'нет данных')+'. Проверьте свой черновик перед сохранением.',true);
      }
     }else conflicting.delete(kind);
    }
    reviewRequired=!editable;refreshButton.hidden=false;
    message(messageBox,editable?(dirty.length?'Данные обновлены. Ваш черновик сохранён в форме.':'Карточка обновлена.')
      :'Карточка обновлена из доступных источников. Правка появится после полной загрузки.',!editable);
   }catch(e){
    if(epoch===generation)message(messageBox,e.message||'Не удалось сверить данные. Повторите запрос.',true);
   }finally{
    if(epoch===generation){saving=false;updateControls();if(!reviewRequired)loadContacts(current);}
   }
  }
  async function save(kind,reset){
   if(saving||reviewRequired||!current||!hooks.canEdit())return;
   const f=form(kind),feedback=f.querySelector('[data-person-feedback]'),id=current.id,epoch=generation;
   const input=values(kind);
   if(!reset&&kind==='identity'&&!input.identity.lastName.trim()&&!input.identity.firstName.trim()){message(feedback,'Укажите известное имя или фамилию.',true);f.elements.namedItem('firstName').focus();return;}
   if(!reset&&kind==='response'&&!['unknown','confirmed','declined'].includes(input.response)){message(feedback,'Уточните ответ и выберите один из вариантов.',true);return;}
   if(reset&&!confirm('Вернуть '+(kind==='identity'?'имя из документов':'ответ из источника')+' для «'+current.name+'»?'))return;
   if(!reset&&conflicting.has(kind)&&!confirm('Заменить актуальное значение вашим черновиком?'))return;
   saving=true;forms().forEach(x=>x.dataset.workBusy='1');updateControls();message(feedback,'Сохраняем…');
   try{
    const next=await hooks.save(kind+(reset?'_reset':''),input,id,contexts[kind]);
    if(epoch!==generation)return;
    const row=next.rows.find(x=>x.id===id);if(!row)throw Error('Состав изменился. Обновите список участников.');
    const other=kind==='identity'?'response':'identity',ctx={ref:next.event.ref,snapshot:next.snapshot,revision:next.revision};
    contexts[kind]=ctx;if(rowValue(row,other)===baselines[other])contexts[other]=ctx;
    current=row;heading(row);fill(row,kind);conflicting.delete(kind);loadContacts(row);message(feedback,kind==='identity'?'Имя сохранено.':'Ответ сохранён.');
   }catch(e){
    if(epoch!==generation)return;
    message(feedback,e.message,true);
    if(e.code==='participants_changed'||e.code==='participants_review_required')requireReview('Коллега или источник обновили данные. Сверьте карточку. Ваш черновик останется в форме.');
    if(e.code==='participants_bad_identity')focusError=true;
   }finally{
    if(epoch!==generation)return;
    saving=false;forms().forEach(x=>delete x.dataset.workBusy);updateControls();
    if(reviewRequired&&!dialog.querySelector('[data-person-refresh]').hidden)dialog.querySelector('[data-person-refresh]').focus();
    if(focusError){focusError=false;form('identity').elements.namedItem('lastName').focus();}
   }
  }
  function open(id,trigger){
   setup();if(dialog.open&&!close())return false;
   const row=hooks.row(id);if(!row)return false;current=row;returnFocus=trigger;
   const ctx=hooks.context();contexts={identity:ctx,response:ctx};heading(row);fill(row,'identity');fill(row,'response');
   const editable=hooks.canEdit();
   reviewRequired=false;conflicting.clear();dialog.querySelector('[data-person-refresh]').hidden=true;updateControls();
   message(dialog.querySelector('[data-person-message]'),editable?'Изменения относятся только к списку этого события.':'Источники загружены не полностью. Просмотр доступен; для правки обновите участников.');
   dialog.showModal();dialog.querySelector('[data-person-close]').focus();loadContacts(row);return true;
  }
  function reset(){++generation;clearContacts();current=null;contexts={};baselines={};startValues={};conflicting.clear();reviewRequired=false;returnFocus=null;saving=false;focusError=false;if(dialog){forms().forEach(clean);dialog.querySelectorAll('input,select').forEach(x=>x.value='');if(dialog.open)dialog.close();dialog.remove();dialog=null;}}
  return{open,close,reset,active:()=>!!dialog?.open};
 }
 window.AelitaParticipantPerson={create};
})();
