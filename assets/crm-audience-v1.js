/* Uses the native staff session, API, revision checks and record permissions. */
'use strict';
window.AelitaCrmAudience=async function(view,{api,mutate,ownerId,owner,editable,requestId,download,refresh}){
  const M=window.AelitaAudienceModel;
  const esc=v=>String(v??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
  const options=(xs,v)=>xs.map(t=>'<option'+(v===t?' selected':'')+'>'+esc(t)+'</option>').join('');
  const button=(key,title,style='')=>'<button type="button" class="'+style+'" data-au="'+key+'">'+esc(title)+'</button>';
  const labels=['Участники','Подписчики событий','Актёры и кастинг','Без группы'];
  const selected=new Set(),pictures=new Map();
  let active=new URLSearchParams(location.search).get('group')==='casting'?2:0,all=[],visible=[],group=[],page=0,busy=false,stopped=false,pending=[],editing=null,dirty=false;
  const size=30;
  const $=s=>view.querySelector(s);
  let mount;
  const scope=()=>view.isConnected&&mount&&mount===$('.au');
  const notify=(s,bad=false)=>{if(!scope())return;const el=$('[data-au-note]');el.textContent=s;el.classList.toggle('error',bad)};
  const tabs=labels.map((n,i)=>button('group'+i,n)).join('');
  // Only spreadsheet tab links belong here. Google Drive enforces file access.
  function festivalLinks(){
    if(!owner)return '';
    const book='https://docs.google.com/spreadsheets/d/1ftaSzKeuS9i9MT8aJNWqSqi2k3vkIY5dwcuseV2F2o0/edit#gid=';
    const item=([name,gid])=>'<a href="'+book+gid+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">'+esc(name)+'</a>';
    const genres=[
      ['Кино',57264383],
      ['Музыка',648078433],
      ['Театр',1382959578],
      ['Танец и перформанс',1770683993],
      ['Лекции и дискуссии',1266628675],
      ['Искусство и дизайн',1791769190],
      ['Литература и чтения',864254652],
      ['Мастер-классы',465937839],
      ['Семейная программа',2118759306],
      ['Креативные индустрии',1360283436]
    ];
    return '<details class="au-fest" data-au-fest><summary>Фестивали · Timepad и таблицы по жанрам</summary>'+
      '<div class="au-title"><h2>Фестивали · Timepad</h2><span>2023–2026</span></div>'+
      '<div class="au-fest-grid au-fest-main">'+[
        ['«Одержимость»',753679891],['Статистика',1584935675],['Сводка',1038482228]
      ].map(item).join('')+'</div>'+
      '<details open><summary>Аудитория по жанрам и форматам</summary>'+
      '<div class="au-fest-grid">'+genres.map(item).join('')+'</div></details>'+
      '<div class="au-fest-foot">'+item(['Все записи Timepad',1454228732])+item(['Сверка контактов',169086423])+'</div>'+
      '<p class="au-sub">Списки открываются в закрытой Google Таблице. Для доступа войдите в аккаунт владельца.</p>'+
      '</details>';
  }
  view.innerHTML='<section class="au">'+
    '<div class="au-top"><h1>Аудитория и кастинг</h1><div>'+button('reload','Обновить')+(owner?button('import','Импорт Excel','primary'):'')+'</div></div>'+
    '<div class="au-tabs" aria-label="Группы">'+tabs+'</div><p class="au-sub" data-au-summary></p><p data-au-note role="status">Загружаем контакты…</p>'+
    '<div data-au-import hidden></div><div data-au-browser hidden>'+
    '<div class="au-filters"><label>Поиск<input class="ym-disable-keys" type="search" placeholder="Имя, почта, навык, код" data-au-search></label>'+
    '<label>Фестиваль или проект<select data-au-project></select></label><label><span data-au-caption>Событие</span><select data-au-event></select></label>'+
    '<label><span data-au-state>Основание</span><select data-au-filter></select></label></div>'+
    '<div class="au-actions"><strong data-au-total></strong>'+button('reset','Сбросить')+(owner?button('csv','Скачать CSV'):'')+'</div>'+
    '<div class="au-actions" data-au-tools hidden>'+button('pick','Выбрать найденных')+button('clear','Снять выбор')+button('print','Печать / PDF','primary')+button('html','Выгрузить карточки')+'</div>'+
    festivalLinks()+'<div data-au-editor hidden></div><div data-au-list></div><div class="au-pages"></div></div></section>';
  const browser=$('[data-au-browser]'),importBox=$('[data-au-import]'),editor=$('[data-au-editor]');
  const search=$('[data-au-search]'),project=$('[data-au-project]'),event=$('[data-au-event]'),filter=$('[data-au-filter]');
  view.crmWorkbenchDirty=()=>(busy&&!reading)||dirty;
  view.auCanLeave=()=>{if(busy&&!reading){notify('Дождитесь сохранения или остановите импорт.',true);return false}return !dirty||confirm('Закрыть несохранённые изменения?')};
  mount=$('.au');
  const loaded=new Map();
  let snapshot=null, generation=0,reading=false;
  const bucket=x=>{const i=M.groupOf(x);return i<0?3:i};
  function expand(x){
    const base=M.fields(x.notes),g=M.groupOf(x);
    let list=[base],invalid=false;
    if(g===2){
      try{list=list.concat(M.jobs(base).map(k=>({...base,...Object.fromEntries(['Проект','Роль для пробы','Результат','Этап','Заявка','Дата заявки','Дата пробы','Площадка','Самопроба','Гонорар','Занятость','Задача для пробы','Источник'].map(t=>[t,k[t]||(t==='Источник'?base[t]:'')||'']))})))}
      catch{invalid=true}
    }
    function searchText(f){
      if(g!==2)return M.fold([x.name,x.city,...x.emails,...x.phones,...x.tags,x.notes].join(' '));
      const tags=x.tags.filter(t=>!list.some(job=>job['Роль для пробы']===t||job['Проект']===t));
      const values=Object.entries(f).filter(([k])=>k!=='Дополнительные пробы').map(([,v])=>v);
      return M.fold([x.name,x.city,...x.emails,...x.phones,...tags,...values].join(' '));
    }
    return list.map((f,i)=>({x,f,g,i,invalid,key:x.id+':'+i,project:f['Проект']||'Без проекта',events:g===2?[f['Роль для пробы']||'Без роли']:(f['Событие']||'Без названия').split(' / '),
      status:(g===2?f['Результат']||'Не уточнён':g===1?f['Проверка']||'Без замечаний':f['Основание']||'Без отметки'),
      text:searchText(f)}));
  }
  async function fetchAll(archived=false,tag='',job=generation){
    const seen=new Set(),contacts=[];
    const page=offset=>api({action:'list',type:'contacts',offset,archived,...(tag?{tag}:{})});
    const first=await page(0),limit=first.next||first.total||1;
    const queue=[first];
    let offset=0;
    for(;;){
      if(job!==generation||!scope())throw Error('Раздел закрыт');
      if(!queue.length){
        const offsets=[offset,offset+limit,offset+2*limit].filter(v=>v<first.total);
        queue.push(...await Promise.all(offsets.map(page)));
      }
      const r=queue.shift();
      if(!r||r.total!==first.total)throw Error('Список изменился. Обновите контакты.');
      for(const row of r.items)if(!seen.has(row.id)){contacts.push(row);seen.add(row.id)}
      notify('Получено '+contacts.length+' из '+r.total+(archived?' в архиве':''));
      if(r.next==null){
        if(contacts.length!==r.total)throw Error('Список изменился. Обновите контакты.');
        return contacts;
      }
      if(r.next<=offset)throw Error('Не удалось получить следующую страницу.');
      offset=r.next;
    }
  }
  function combo(el,list){
    const vals=M.uniq(list).sort((a,b)=>a.localeCompare(b,'ru')),prev=el.value;
    el.innerHTML='<option value="">Все</option>'+options(vals,prev);
  }
  function facets(){
    const sub=group.filter(r=>!project.value||r.project===project.value);
    combo(event,sub.flatMap(r=>r.events));combo(filter,sub.filter(r=>!event.value||r.events.includes(event.value)).map(r=>r.status));
    page=0;paint();
  }
  function reset(){
    search.value='';project.value=event.value=filter.value='';facets();
  }
  function changeGroup(i){
    const festival=$('[data-au-fest]');
    if(festival)festival.hidden=i!==0;
    active=i;selected.clear();editing=null;dirty=false;editor.hidden=true;editor.replaceChildren();browser.hidden=false;importBox.hidden=true;importBox.replaceChildren();pending=[];
    group=all.filter(x=>bucket(x)===i).flatMap(expand);
    labels.forEach((v,n)=>{
      const b=$('[data-au="group'+n+'"]');b.setAttribute('aria-pressed',String(n===i));
      b.textContent=v+(loaded.has(n)?' · '+loaded.get(n).length:'');
    });
    $('[data-au-caption]').textContent=i===2?'Роль для пробы':'Событие';
    $('[data-au-state]').textContent=['Основание','Проверка','Результат','Основание'][i];
    $('[data-au-tools]').hidden=i!==2||!owner;
    combo(project,group.map(r=>r.project));reset();
    notify(['Регистрация и факт посещения учитываются отдельно.','Источник подписки указан в карточке. Этот список не включает рассылку «Аэлиты».','Роль для пробы и решение об отборе хранятся отдельно. CSV с контактами, печать и карточки включают только отмеченные пробы в текущем фильтре.','У этих контактов нет меток трёх групп. Откройте карточку для проверки. Согласие на рассылку учитывается отдельно.'][i]);
  }
  async function load(i=active,fresh=true){
    const job=++generation;
    if(fresh){loaded.clear();snapshot=null;all=[];$('[data-au-summary]').textContent='';labels.forEach((name,n)=>$('[data-au="group'+n+'"]').textContent=name)}
    active=i;busy=reading=true;browser.hidden=true;editor.hidden=true;importBox.hidden=true;
    notify(i===3?'Сверяем все активные контакты…':'Загружаем группу…');
    try{
      // Small groups need only their own pages. Only a reconciliation or an import reads the full list.
      if(!loaded.has(i)){
        const rows=await fetchAll(false,M.labels[i]||'',job);
        if(!scope()||job!==generation)return;
        if(i===3||rows.some(x=>!x.tags?.includes(M.labels[i]))){
          snapshot=i===3?rows:await fetchAll(false,'',job);
          if(!scope()||job!==generation)return;
          const groups=labels.map(()=>[]);
          for(const x of snapshot)groups[bucket(x)].push(x);
          groups.forEach((rows,n)=>loaded.set(n,rows));
          $('[data-au-summary]').textContent='Активных контактов · '+snapshot.length+' · в группах '+(snapshot.length-groups[3].length)+' · без группы '+groups[3].length;
        }else loaded.set(i,rows.filter(x=>bucket(x)===i));
      }
      all=loaded.get(i);changeGroup(i);
    }catch(e){if(job===generation&&scope())notify(e.message+' Нажмите «Обновить».',true)}
    finally{if(job===generation)busy=reading=false}
  }
  function picked(){return visible.filter(r=>selected.has(r.key))}
  function counter(){
    const n=picked().length;
    $('[data-au-total]').textContent='Найдено '+visible.length+' из '+group.length+(active===2&&owner?' · выбрано '+n:'');
    for(const k of ['print','html'])$('[data-au="'+k+'"]').disabled=!n;
    if(owner){
      const csvButton=$('[data-au="csv"]'),count=active===2?n:visible.length;
      csvButton.disabled=!count;
      csvButton.textContent=(active===2?'CSV выбранных проб':'CSV по фильтру')+' · '+count;
    }
  }
  const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>';
  function paint(){
    const q=M.fold(search.value).split(' ');
    visible=group.filter(r=>(!project.value||r.project===project.value)&&(!event.value||r.events.includes(event.value))&&(!filter.value||r.status===filter.value)&&q.every(t=>r.text.includes(t)));
    page=Math.max(0,Math.min(page,Math.ceil(visible.length/size)-1));counter();
    const rows=visible.slice(page*size,(page+1)*size);
    $('[data-au-list]').innerHTML=rows.map(({x,f,key,events,status,project,g,invalid},i)=>{
      const actor=g===2,links=actor?M.showCard(x,f).links.map(([label,href])=>link(href,label)).join(' '):'';
      const secondary=actor?[x.city,f['Возраст'],f['Рост']?f['Рост']+' см':'',f['Этап'],f['Навыки'],f['Музыка и вокал']]:[...x.emails,...x.phones];
      return '<article class="au-person"><div class="au-title">'+(actor&&owner?'<input type="checkbox" aria-label="Выбрать '+esc(x.name)+'" data-au-mark="'+i+'" '+(selected.has(key)?'checked':'')+'>':'')+
        '<h2>'+link(AelitaWork.recordUrl('contacts',x.id),x.name)+'</h2><span>'+esc(status)+'</span></div>'+
        '<p>'+esc(project)+' · '+esc(events.join(' / '))+'</p>'+
        '<p class="au-sub">'+esc(secondary.filter(Boolean).join(' · '))+'</p>'+
        '<p class="au-sub">'+esc([f['Источник'],f['Сеансы'],f['Дата заявки'],f['Общий контакт']?'Общий контакт':'',g===0?f['Проверка']:''].filter(Boolean).join(' · '))+'</p>'+
        (invalid?'<p role="alert">В описании повреждены дополнительные пробы. Проверьте карточку.</p>':'')+
        (actor?'<div class="au-materials">'+links+'</div><div class="au-actions">'+
        (editable(x)&&!invalid?button('edit'+i,'Изменить пробу')+button('new'+i,'Новая проба'):'')+
        (owner?'<label class="au-photo">Фото для выгрузки<input type="file" accept="image/png,image/jpeg,image/webp" data-au-photo="'+i+'"></label>':'')+'</div>':'')+'</article>';
    }).join('')||'<p class="panel">По этим условиям нет записей.</p>';
    $('.au-pages').innerHTML=visible.length>size?((page?button('prev','Назад'):'')+'<span>Страница '+(page+1)+' из '+Math.ceil(visible.length/size)+'</span>'+(visible.length>(page+1)*size?button('next','Далее'):'')):'';
  }
  function edit(r,fresh){
    const i=fresh?M.jobs(M.fields(r.x.notes)).length+1:r.i;
    const f=fresh?{}:r.f;
    editing={...r,i};dirty=false;editor.hidden=false;
    const input=(k,needed=false)=>'<label>'+k+'<input class="ym-disable-keys" name="'+k+'" value="'+esc(f[k])+'" maxlength="250"'+(needed?' required':'')+'></label>';
    const select=(k,xs)=>'<label>'+k+'<select name="'+k+'">'+options(M.uniq([...xs,f[k]]),f[k])+'</select></label>';
    editor.innerHTML='<form class="panel" data-work-untracked><h2>'+esc(r.x.name)+' · '+(fresh?'Новая проба':'Кастинг')+'</h2><div class="au-filters">'+
      input('Проект',true)+input('Роль для пробы',true)+select('Этап',M.stages)+select('Результат',M.results)+input('Дата пробы')+input('Площадка')+input('Занятость')+input('Самопроба')+'</div>'+
      input('Задача для пробы')+'<div class="au-actions"><button class="primary">Сохранить</button>'+button('cancel','Отмена')+'</div></form>';
    editor.scrollIntoView({block:'center'});editor.querySelector('input').focus({preventScroll:true});
  }
  editor.oninput=()=>dirty=true;
  editor.onsubmit=async e=>{
    e.preventDefault();if(busy||!editing)return;
    const {x,i}=editing,patch=Object.fromEntries(new FormData(e.target));
    if(!M.str(patch['Проект'])||!M.str(patch['Роль для пробы']))return notify('Укажите проект и роль.',true);
    if(patch['Самопроба']&&!M.safeLink(patch['Самопроба']))return notify('Проверьте ссылку на самопробу.',true);
    const notes=M.setJob(x,i,patch);
    if(notes.length>4000)return notify('Описание превышает 4000 символов. Сократите заметки.',true);
    const tags=M.uniq([...x.tags.filter(t=>!(i===0&&(t===editing.f['Проект']||t===editing.f['Роль для пробы']))),patch['Проект'],patch['Роль для пробы']].filter(v=>v.length<=40)).slice(0,20);
    const form=e.target;busy=true;form.inert=true;
    try{
      await mutate('save',{type:'contacts',id:x.id,base_revision:x.revision,data:{...M.contact(x),notes,tags}});
      if(!scope())return;
      dirty=false;editing=null;editor.hidden=true;editor.replaceChildren();
      const saved=await api({action:'get',type:'contacts',id:x.id});
      if(!scope())return;
      all=all.map(a=>a.id===x.id?saved.entity:a);
      loaded.set(2,all);changeGroup(2);notify('Данные пробы сохранены. '+x.name);
    }catch(error){notify(error.message,true)}finally{busy=false;form.inert=false}
  };
  function renderCards(rows){
    return rows.map(({x,f})=>{
      const c=M.showCard(x,f);
      return '<article>'+(pictures.has(x.id)?'<img alt="" src="'+pictures.get(x.id)+'">':'')+
        '<h2>'+esc(c.name)+'</h2><p>'+esc(c.city)+'</p><dl>'+c.props.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+
        '</dl><div>'+c.links.map(([l,u])=>link(u,l)).join(' · ')+'</div></article>';
    }).join('');
  }
  function output(print){
    const selectedRows=picked();if(!owner||!selectedRows.length)return;
    const cards=renderCards(selectedRows);
    if(print){
      const section=document.createElement('section');section.className='au-print';section.innerHTML=cards;
      document.body.append(section);document.body.classList.add('au-printing');
      const cleanup=()=>{section.remove();document.body.classList.remove('au-printing')};
      window.addEventListener('afterprint',cleanup,{once:true});
      Promise.all([...section.querySelectorAll('img')].map(img=>img.decode())).then(()=>{if(scope())window.print();else cleanup()}).catch(()=>{cleanup();notify('Не удалось прочитать фото.',true)});
    }else{
      const head='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>АЭЛИТА ПРОДАКШЕН · Карточки</title><style>body{font:16px/1.5 Arial;color:#1b2b36;margin:auto;max-width:740px;padding:24px}article{break-before:page;border-top:3px solid;padding-block:12px 30px;overflow-wrap:anywhere;display:flow-root}article:first-child{break-before:auto}img{float:right;max-width:35%;max-height:230px;margin:12px}dt{font-weight:bold}dd{margin:0 0 12px}a{color:#145766}</style><body>';
      download(new Blob([head,cards,'</body></html>'],{type:'text/html;charset=utf-8'}),'АЭЛИТА_карточки.html');
    }
  }
  function csv(){
    if(!owner)return;
    const chosen=active===2?picked():visible;
    if(!chosen.length)return;
    const q=v=>'"'+String(v??'').replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"';
    const rows=[['Имя','Проект','Событие или роль','Статус','Источник','Почта','Телефон','Код'],...chosen.map(r=>[r.x.name,r.project,r.events.join(' / '),r.status,r.f['Источник'],r.x.emails.join(', '),r.x.phones.join(', '),r.f['Код участника']||r.f['Код актёра']||r.f['Строка']])];
    download(new Blob(['\ufeff'+rows.map(row=>row.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),M.labels[active]+'.csv');
  }
  function importForm(){
    if(!owner)return;
    pending=[];browser.hidden=true;importBox.hidden=false;
    importBox.innerHTML='<div class="panel"><div class="au-actions"><h2>Проверка рабочей книги</h2>'+button('back','К списку')+'</div><p>Загрузите XLSX с листами «Участники», «Подписчики почты» и «Актёры». Связанные листы «Билеты» и «Кастинг» дополняют карточки. Подписки и рассылки не меняются.</p><label>Книга Excel<input data-au-file type="file" accept=".xlsx"></label><div data-au-plan></div></div>';
    notify('Сначала проверьте результаты сопоставления.');
  }
  async function checkFile(file){
    if(!owner||!file)return;
    const input=$('[data-au-file]'),box=$('[data-au-plan]');input.disabled=true;busy=true;box.replaceChildren();pending=[];
    try{
      notify('Читаем рабочую книгу…');
      if(!/\.xlsx$/i.test(file.name))throw Error('Выберите XLSX.');
      const workbook=await AelitaReadOrganizationFile(file),tables={};
      const wanted=['Участники','Подписчики почты','Актёры','Кастинг','Билеты'];
      for(const name of wanted){
        const index=workbook.sheets.indexOf(name);
        if(index!==-1)tables[name]=(index===0?workbook:await AelitaReadOrganizationFile(file,{sheet:index})).rows;
      }
      const rows=M.fromBook(tables,ownerId);
      const current=await fetchAll(),archive=await fetchAll(true);
      if(!scope())return;
      const plan=M.plan(rows,[...current,...archive]),count=s=>plan.filter(p=>p.status===s).length;
      const titles={new:'Новые контакты',shared:'Разные участники с общим контактом',profile:'Анкеты без почты и телефона',append:'Дополнить существующую карточку',review:'Требуют сверки, пропускаются'};
      const html=Object.entries(titles).map(([k,name])=>{
        const subset=plan.filter(p=>p.status===k);
        if(!subset.length)return '';
        return '<details><summary>'+name+' · '+subset.length+'</summary><div class="au-review">'+subset.map(r=>'<p><b>'+esc(r.item.name)+'</b> · '+esc(M.fields(r.item.notes)['Проект'])+' · '+esc(M.fields(r.item.notes)['Источник'])+(r.matches.length?' · Совпадения с '+esc(M.uniq(r.matches.map(t=>t.name)).join(', ')):'')+'</p>').join('')+'</div></details>';
      }).join('');
      pending=plan.filter(r=>!['review','skip'].includes(r.status)).map(r=>({...r,id:requestId()}));
      const extra=(count('shared')?'<label class="au-consent"><input type="checkbox" data-au-confirm>Сохранить разных участников с общим адресом или телефоном раздельно</label>':'')+
        (count('append')?'<label class="au-consent"><input type="checkbox" data-au-confirm>Дополнить совпадения по имени и почте новыми данными и сохранить прежние записи</label>':'');
      box.innerHTML='<h3>Проверено '+plan.length+' · уже есть '+count('skip')+' · требуют сверки '+count('review')+'</h3>'+html+
        (pending.length?extra+'<div class="au-actions">'+button('apply','Перенести в CRM · '+pending.length,'primary')+button('stop','Остановить')+'</div>':'');
      if(pending.length){$('[data-au="apply"]').disabled=!!extra;$('[data-au="stop"]').hidden=true}
      notify('Создать '+(pending.length-count('append'))+' · дополнить '+count('append')+' · без изменений '+(count('skip')+count('review')));
    }finally{input.disabled=false;busy=false}
  }
  async function apply(){
    if(!owner||busy||!pending.length||$('[data-au-confirm]:not(:checked)'))return;
    busy=true;stopped=false;
    const total=pending.length,applyBtn=$('[data-au="apply"]'),stopBtn=$('[data-au="stop"]'),file=$('[data-au-file]');
    for(const el of importBox.querySelectorAll('input'))el.disabled=true;
    applyBtn.disabled=true;stopBtn.hidden=false;
    try{
      while(scope()&&pending.length&&!stopped){
        const {item,status,old,id}=pending[0];
        notify('Сохранено '+(total-pending.length)+' из '+total+'. Дождитесь окончания записи.');
        const r=await mutate('save',{type:'contacts',data:item,allow_duplicate:status==='shared',...(old?{id:old.id,base_revision:old.revision}:{})},id);
        if(!r.id)throw Error('Сохранение не подтверждено');
        pending.shift();
      }
      if(!scope())return;
      if(pending.length){notify('Приостановлено. Осталось '+pending.length+'.');return}
      await refresh();await load();notify('Сохранено '+total+' записей. Рассылки не изменены. Проверьте результаты по группам.');
    }catch(error){notify(error.message+' Осталось '+pending.length+'. Повторите запись или заново проверьте книгу.',true)}
    finally{busy=false;file.disabled=false;stopBtn.hidden=true;applyBtn.disabled=false;applyBtn.textContent='Продолжить · '+pending.length}
  }
  view.onchange=async e=>{
    const t=e.target;
    try{
      if(t===project||t===event)return facets();
      if(t===filter){page=0;paint();return}
      if(t.hasAttribute('data-au-confirm')){$('[data-au="apply"]').disabled=!!$('[data-au-confirm]:not(:checked)');return}
      if(t.hasAttribute('data-au-file'))return await checkFile(t.files[0]);
      if(t.hasAttribute('data-au-mark')){
        const k=visible[page*size+Number(t.dataset.auMark)].key;
        if(t.checked)selected.add(k);else selected.delete(k);counter();
      }
      if(t.hasAttribute('data-au-photo')){
        const x=visible[page*size+Number(t.dataset.auPhoto)].x,file=t.files[0];
        if(!file){pictures.delete(x.id);return}
        if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5242880)throw Error('Нужен JPG, PNG или WebP до 5 МБ.');
        const reader=new FileReader();reader.onload=()=>{pictures.set(x.id,reader.result);notify('Фото для карточки загружено до выхода из раздела.')};reader.readAsDataURL(file);
      }
    }catch(err){notify(err.message,true)}
  };
  search.oninput=()=>{page=0;paint()};
  view.onclick=async e=>{
    const b=e.target.closest('button[data-au]');if(!b)return;
    const key=b.dataset.au;
    if(key==='stop'){stopped=true;return}
    if(busy){if(reading&&key.startsWith('group'))return await load(Number(key.at(-1)),false);return}
    try{
      if(key==='pick'||key==='clear'){if(key==='pick')visible.forEach(r=>selected.add(r.key));else selected.clear();return paint()}
      if(key==='print'||key==='html')return output(key==='print');
      if(key==='csv')return csv();
      if(key==='prev'||key==='next'){page+=key==='prev'?-1:1;paint();$('[data-au-total]').scrollIntoView({block:'center'});return}
      if(key==='reset')return reset();
      if(key==='apply')return await apply();
      if(!view.auCanLeave())return;
      if(key.startsWith('group'))return await load(Number(key.at(-1)),false);
      if(key==='reload'||key==='back')return await load();
      if(key==='cancel'){editor.replaceChildren();editor.hidden=true;dirty=false;editing=null;return}
      if(key==='import'){dirty=false;return importForm()}
      if(/^(edit|new)\d+$/.test(key))return edit(visible[page*size+Number(key.match(/\d+/)[0])],key.startsWith('new'));
    }catch(err){notify(err.message,true)}
  };
  await load();
};
