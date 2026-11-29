(function(){'use strict';
const trigger=document.getElementById('pa-commercial'),picker=document.getElementById('pa-perf');let active=null;
const token=()=>{try{return localStorage.getItem('aelita_admin_token');}catch{return null;}};
const errors={commercial_changed:'Цена, вместимость, событие или занятость изменились. Поля сохранены в форме. Перечитайте состояние и проверьте новый макет.',capacity_below_committed:'Нельзя уменьшить вместимость ниже проданных и действующих резервов.',commercial_review_required:'Нужен свежий расчёт.',commercial_not_enabled:'Подготовка серверов ещё не завершена. Изменение пока недоступно.',unsupported_commercial_scope:'Этот показ не поддерживает обычное изменение цены и вместимости.',not_authenticated:'Сессия закончилась.',title_mismatch:'Введите название выбранного показа точно как показано.',bad_commercial_values:'Цена — целые рубли1–1000000, вместимость1–5000.',bad_action:'Обновление сервера ещё не завершено. Новая операция недоступна.'};
function close(){active?.close();active=null;}
function open(){close();const id=picker.value,t=token();if(!id||!t)return;
 const dialog=document.createElement('dialog');dialog.className='dl-dialog cm-dialog';dialog.setAttribute('aria-label','Цена и вместимость');const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const heading=el('h2','Цена и вместимость для новых оформлений'),status=el('p'),info=el('div'),fields=el('fieldset'),price=el('input'),capacity=el('input'),confirm=el('input'),history=el('div'),buttons=el('div');status.setAttribute('role','status');buttons.className='dl-actions';
 for(const [label,input]of [['Цена, целые рубли',price],['Вместимость',capacity],['Подтвердите название показа',confirm]]){const l=el('label',label);input.className='ym-disable-keys';l.append(input);fields.append(l);}price.type=capacity.type='number';price.min=capacity.min='1';price.max='1000000';capacity.max='5000';price.step=capacity.step='1';
 const reload=el('button','Перечитать состояние'),review=el('button','Проверить изменение'),save=el('button','Применить'),download=el('button','Скачать черновик'),exit=el('button','Закрыть');for(const b of [reload,review,save,download,exit]){b.type='button';buttons.append(b);}save.disabled=true;
 dialog.append(heading,status,info,fields,buttons,el('p','Начатые оплаты, суммы, чеки, билеты и остатки сертификатов сохраняются. История только заполняет форму; применение отдельно.'),history);document.body.append(dialog);dialog.showModal();
 let alive=true,epoch=0,busy=false,view=null,proof=null,operation=null,abort=null;
 const current=n=>alive&&n===epoch&&token()===t&&picker.value===id;
 function finish(){if(!alive)return;alive=false;epoch++;abort?.abort();view=proof=operation=null;info.replaceChildren();history.replaceChildren();for(const x of [price,capacity,confirm])x.value='';dialog.close();dialog.remove();}
 active={close:finish,token:t,id};exit.onclick=finish;dialog.addEventListener('close',finish);
 function invalidate(){proof=operation=null;save.disabled=true;}
 for(const x of [price,capacity,confirm])x.oninput=invalidate;
 window.AelitaTicketPrice?.mount(fields,{onSelect:rubles=>{
  if(!alive||busy||!view?.eligible)return false;
  price.value=String(rubles);
  invalidate();
  price.focus();
  return true;
 }});
 const values=()=>({price:Number(price.value),capacity:Number(capacity.value)});
 async function call(action,body={}){const n=epoch;abort=new AbortController();const r=await fetch('https://api.aelita-production.ru/admin/performance-action',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({action,performance_id:id,...body}),cache:'no-store',signal:abort.signal}),d=await r.json();if(!current(n)){if(token()!==t||picker.value!==id)finish();throw{code:'superseded'};}if(r.status===401){finish();throw{code:'superseded'};}if(!r.ok)throw{code:d.error};return d;}
 async function run(fn){if(busy||!alive)return;busy=true;for(const b of [reload,review,save])b.disabled=true;fields.disabled=true;try{await fn();}catch(e){if(alive&&e.code!=='superseded'){invalidate();status.textContent=errors[e.code]||'Ответ не подтверждён. Перечитайте состояние; не повторяйте применение вслепую.';}}finally{busy=false;if(alive){fields.disabled=false;reload.disabled=false;review.disabled=!view?.eligible;save.disabled=!proof||!view?.enabled;}}}
 function paint(v,fill){view=v;info.replaceChildren(el('p',v.title+' · '+new Date(v.datetime).toLocaleString('ru-RU')),el('p','Текущая цена: '+v.values.price+' ₽ · вместимость: '+v.values.capacity+' · продано: '+v.occupancy.sold+' · резервов: '+v.occupancy.held+' · ревизия: '+v.revision),el('p','Наблюдение: '+new Date(v.observedAt).toLocaleString('ru-RU')));if(fill){price.value=String(v.values.price);capacity.value=String(v.values.capacity);}history.replaceChildren();for(const h of v.history){const b=el('button','Взять в форму ревизию '+h.revision+': '+h.values.price+' ₽ / '+h.values.capacity+' мест');b.type='button';b.onclick=()=>{if(busy||!alive)return;price.value=String(h.values.price);capacity.value=String(h.values.capacity);invalidate();status.textContent='Прежние значения в форме. Требуется новый расчёт с текущей занятостью.';};history.append(b);}if(!v.eligible)status.textContent=errors.unsupported_commercial_scope;else if(!v.enabled)status.textContent=errors.commercial_not_enabled;}
 reload.onclick=()=>run(async()=>{invalidate();paint(await call('commercial_get'),!view);});
 review.onclick=()=>run(async()=>{invalidate();const d=await call('commercial_preview',{revision:view.revision,values:values()});paint(d,false);proof=d.reviewToken;operation=crypto.randomUUID();status.textContent='Было '+d.values.price+' ₽ / '+d.values.capacity+' мест → станет '+d.next.price+' ₽ / '+d.next.capacity+' мест. '+d.consequences+' Подтвердите название перед отдельным применением.';});
 // Typing the title does not alter the signed values; changing price/capacity does.
 confirm.oninput=()=>{};
 save.onclick=()=>run(async()=>{if(!proof)return;const d=await call('commercial_save',{reviewToken:proof,operationId:operation,confirm_title:confirm.value});invalidate();paint(d,true);confirm.value='';status.textContent='Сохранено решение ревизии '+d.revision+'. Применяется к новым резервам; публикация сайта для этой правки не требуется.';});
 download.onclick=()=>{const blob=new Blob([JSON.stringify({schema:'aelita.commercial-draft/v1',performanceId:id,revision:view?.revision??null,values:values()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='AELITA_commercial_draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 run(async()=>{paint(await call('commercial_get'),true);});
}
trigger.onclick=open;picker.addEventListener('change',close);window.addEventListener('storage',e=>{if(e.key==='aelita_admin_token')close();});window.addEventListener('focus',()=>{if(active&&(active.token!==token()||active.id!==picker.value))close();});window.AelitaCommercialAdmin={close};window.addEventListener('pagehide',close);
})();
