(function(){
 'use strict';
 const types={organizations:'Организация',contacts:'Контакт',projects:'Проект',deals:'Сделка',tasks:'Задача'};
 const sample=JSON.stringify({items:[
  {key:'venue',type:'organizations',data:{name:'Название из источника',city:'Калуга'}},
  {key:'person',type:'contacts',data:{name:'Имя из источника',organizationIds:['@venue']}},
  {key:'event',type:'projects',data:{title:'Название проекта',kind:'project'}},
  {key:'deal',type:'deals',data:{title:'Название сделки',organizationId:'@venue',projectId:'@event'}},
  {key:'follow-up',type:'tasks',data:{title:'Следующее действие',dealId:'@deal',priority:'normal'}}
 ]},null,2);
 const prompt='Подготовь только JSON для CRM АЭЛИТЫ: объект {"items":[...]}, до 100 пунктов. Разделяй факты по типам organizations, contacts, projects, deals, tasks. Ключ key: латиница, цифры, дефис или _, уникальный. Не выдумывай имена, даты, суммы, контакты и ID. Для связи внутри списка используй @key нужной карточки. Обновляй только при наличии точных id и revision из CRM; если их нет, не угадывай. Сделке нужна связь с организацией или контактом. Суммы в копейках, сроки задач в ISO UTC. Не включай пароли, банковские данные и ссылки доступа. Шаблон:\n'+sample;
 function decode(text){
  if(new TextEncoder().encode(text).length>100000)throw Error('Разделите данные на партии до 100 КБ.');
  const cleaned=text.trim().replace(/^```(?:json)?\s*\n/i,'').replace(/\n```$/,'');
  let value;try{value=JSON.parse(cleaned);}catch{throw Error('Не удалось прочитать JSON. Вставьте только массив или объект с полем items.');}
  const items=Array.isArray(value)?value:value?.items;
  if(!Array.isArray(items)||!items.length||items.length>100)throw Error('Вставьте от 1 до 100 карточек.');
  return items;
 }
 function mount(host,{api,mutate,openRecord,draft={},requestId=()=>crypto.randomUUID()}) {
  const panel=document.createElement('details');
  panel.className='panel crm-ai-batch';
  panel.innerHTML='<summary>Пакет из ИИ</summary><p class="hint">Вставьте JSON, подготовленный ИИ. Сначала CRM проверит карточки, связи и возможные дубли. Без подтверждения ничего не меняется.</p>'+
    '<details><summary>Шаблон и задание для ИИ</summary><textarea class="ym-disable-keys" rows="7" readonly aria-label="Задание для ИИ"></textarea><button type="button" data-copy>Скопировать задание</button></details>'+
    '<form data-work-untracked><label>Карточки в JSON<textarea name="batch" rows="8" maxlength="100000" required spellcheck="false" class="ym-disable-keys" placeholder="Вставьте ответ ИИ"></textarea></label>'+
    '<button type="submit" class="primary">Проверить список</button></form><p data-status role="status" aria-live="polite"></p><div data-preview></div>';
  host.prepend(panel);
  const el=s=>panel.querySelector(s),form=el('form'),input=el('[name=batch]'),output=el('[data-preview]'),status=el('[data-status]'),verify=form.querySelector('button');
  panel.querySelector('textarea[readonly]').value=prompt;
  input.value=draft.raw||'';
  panel.open=Boolean(draft.open||draft.retry);
  panel.addEventListener('toggle',()=>{draft.open=panel.open;});
  let plan=null,busy=false,sequence=0;
  const setStatus=value=>{status.textContent=value;};
  const write=(tag,value,parent=output)=>{const node=document.createElement(tag);node.textContent=value;parent.append(node);return node;};
  const renderPlan=(result,snapshot,raw,retry=null)=>{
    if(!Array.isArray(result.items))throw Error('CRM не вернула список предпросмотра.');
    output.replaceChildren();
    write('h3','Предпросмотр · '+result.items.length);
    const list=write('ol','');list.className='crm-batch-list';
    for(const row of result.items){
      const li=write('li','',list),type=types[row.type]||row.type;
      if(row.error){write('strong',type+' · '+row.key,li);write('p',row.error,li).className='error';continue;}
      write('strong',(row.action==='update'?'Обновить':'Создать')+' · '+type+' · '+row.label,li);
      const fields=JSON.stringify(row.before?{было:row.before,станет:row.fields}:row.fields,null,2);
      write('pre',fields,li);
    }
    if(result.blocked||!result.token){setStatus('Есть ошибки. Исправьте отмеченные пункты и проверьте список снова. Ничего не записано.');return;}
    setStatus('Проверено '+result.items.length+'. Пока ничего не записано.');
    const form2=write('form','');form2.setAttribute('data-work-untracked','');
    const label=write('label',' Подтверждаю запись всех '+result.items.length+' карточек.',form2);
    const confirm=document.createElement('input');confirm.type='checkbox';confirm.required=true;label.prepend(confirm);
    const apply=write('button','Записать весь пакет',form2);apply.className='primary';apply.type='submit';apply.disabled=true;
    const job=plan=retry||{result,snapshot,raw,requestId:requestId()};
    if(retry){
      input.readOnly=true;
      verify.disabled=true;
      apply.textContent='Повторить отправку';
      setStatus('Результат предыдущей отправки неизвестен. Повторите отправку той же партии.');
    }
    confirm.onchange=()=>{apply.disabled=!confirm.checked||busy;};
    form2.onsubmit=async event=>{
      event.preventDefault();
      if(busy||plan!==job||input.value!==raw||!confirm.checked)return;
      busy=true;verify.disabled=true;apply.disabled=true;input.readOnly=true;
      draft.applying=true;
      try{
        const r=await mutate('ai_batch_apply',{items:snapshot,confirmed:true,previewToken:result.token,revision:result.revision,expires:result.expires},job.requestId);
        draft.retry=null;draft.raw='';
        if(!panel.isConnected||plan!==job)return;
        plan=null;input.value='';output.replaceChildren();
        setStatus('Записано карточек — '+r.count);
        const links=write('ul','');links.className='crm-batch-links';
        for(const row of r.items||[]){
          const item=write('li','',links),button=write('button',(types[row.type]||row.type)+' · '+row.key,item);
          button.type='button';button.addEventListener('click',()=>openRecord(row.type,row.id));
        }
      }catch(error){
        if(!error.status||error.status>=500||error.status===401){
          draft.retry=job;
          apply.textContent='Повторить отправку';
          if(panel.isConnected)setStatus('Результат отправки неизвестен. Повторите ту же отправку. '+error.message);
        }else{
          draft.retry=null;plan=null;output.replaceChildren();
          if(panel.isConnected)setStatus(error.message+' Проверьте список заново.');
        }
      }finally{
        draft.applying=false;busy=false;
        verify.disabled=Boolean(draft.retry);apply.disabled=!confirm.checked;
        input.readOnly=Boolean(draft.retry);
      }
    };
  };
  input.addEventListener('input',()=>{
    draft.raw=input.value;sequence++;plan=null;output.replaceChildren();setStatus('Список изменён. Проверьте его снова.');
  });
  form.onsubmit=async event=>{
    event.preventDefault();if(busy||draft.retry)return;const job=++sequence,raw=input.value;
    plan=null;output.replaceChildren();busy=true;verify.disabled=true;
    try{
      const items=decode(raw);setStatus('Проверяем карточки и связи…');
      const result=await api({action:'ai_batch_preview',items});
      if(panel.isConnected&&job===sequence)renderPlan(result,items,raw);
    }catch(error){if(panel.isConnected&&job===sequence)setStatus(error.message);}
    finally{busy=false;verify.disabled=false;}
  };
  el('[data-copy]').onclick=async()=>{
    try{await navigator.clipboard.writeText(prompt);setStatus('Задание скопировано.');}
    catch{const box=panel.querySelector('textarea[readonly]');box.focus();box.select();setStatus('Скопируйте выделенный текст.');}
  };
  if(draft.retry)renderPlan(draft.retry.result,draft.retry.snapshot,draft.retry.raw,draft.retry);
 }
 window.AelitaCrmAiBatch={mount};
})();
