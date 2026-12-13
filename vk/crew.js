'use strict';
const sections=[['tasks','Задачи'],['schedule','Календарь','agenda'],['team','Команда','people'],['crm','CRM','docs']];
let rows=[],query='',day='',step=0,previous=[],after=0;
const done=t=>['Готово','Отменена'].includes(t.status);
async function draw(n){
  const p=current();
  if(view==='tasks'){
    if(!p.tasks)return empty('В этом проекте задачи отключены.');
    const data=await call('crew_tasks',{project,view:tab||'open',page:offset+1});
    if(n!==seq)return;
    rows=data.items;
    return button('create','＋ Новая задача','solid wide')+
      tabs([['open','В работе'],['done','Завершённые'],['all','Все']],tab||'open')+
      (rows.map((t,i)=>{
        const late=!done(t)&&t.deadline&&t.deadline<msk();
        return '<article class="entry">'+meta(t.status+(t.priority?' · '+t.priority:''))+'<h3>'+esc(t.title)+'</h3>'+
          (t.description?'<p class="pre">'+esc(t.description)+'</p>':'')+muted(t.assignees?.join(', ')||'Без исполнителя')+
          '<p class="'+(late?'warn':'muted')+'">'+esc(!t.deadline?'Без срока':t.deadline===msk()?'Сегодня':(late?'Просрочено · ':'')+stamp(t.deadline)+' '+t.deadline.slice(0,4))+'</p>'+
          (t.status==='Отменена'?'':'<div class="foot">'+button('status:'+i,done(t)?'Вернуть в работу':'Завершить')+'</div>')+'</article>';
      }).join('')||empty('В этом списке пока нет задач.'))+pager(offset>0,data.page<data.pages);
  }
  if(view==='schedule'){
    if(p.schedule===false)return empty('Для этого проекта расписание отключено.')+link('/admin/crm/#calendar','Календарь CRM');
    const data=await call('crew_schedule',{project,day:tab||''});
    if(n!==seq)return;
    day=data.day;
    return (data.days.length?'<label class="picker">День · МСК<select id="day">'+opts(data.days.map(s=>[s,stamp(s)+' '+s.slice(0,4)]),day)+'</select></label>':'')+
      (data.events.map(x=>'<div class="entry">'+meta([x.start,x.end].filter(Boolean).join(' — '))+'<h3>'+esc(x.what)+'</h3>'+muted([x.where,x.who].filter(Boolean).join(' · '))+(x.note?'<p class="pre">'+esc(x.note)+'</p>':'')+'</div>').join('')||empty('На этот день записей нет.'))+link('/admin/crm/#calendar','Календарь CRM');
  }
  if(view==='team'){
    const data=await call('crew_project',{project});
    return meta('Состав · '+data.participants.length)+(data.participants.map(x=>'<div class="entry"><h3>'+esc(x.name)+'</h3>'+muted(x.role||'Участник')+'</div>').join('')||empty('Состав ещё не заполнен.'));
  }
  const type=tab||'contacts';
  if(!offset){step=0;previous=[];}
  const data=await call('list',{type,search:query,offset:step},true);
  if(n!==seq)return;
  rows=data.items;after=step+rows.length;
  return tabs([['contacts','Контакты'],['deals','Сделки и документы']],type)+
    '<form id="search"><label>Поиск в CRM<input name="q" type="search" value="'+esc(query)+'" maxlength="160"></label><button class="outline">Найти</button></form><br>'+meta('Найдено · '+data.total)+
    (rows.map((x,i)=>'<div class="entry"><h3>'+esc(x.name||x.title)+'</h3>'+
      (type==='contacts'?muted([x.city,...(x.emails||[]),...(x.phones||[])].filter(Boolean).join(' · ')):button('docs:'+i,'Документы','quiet'))+
      link('/admin/crm/?workType='+type+'&workRecord='+encodeURIComponent(x.id),'Карточка CRM','quiet')+'</div>').join('')||empty('Совпадений нет.'))+
    '<div class="foot">'+(step?button('back','Назад'):'')+(after<data.total&&rows.length?button('forward','Далее'):'')+'</div>'+link('/admin/crm/#audience','Аудитория и кастинг');
}
function bind(){
  if($('#day'))$('#day').onchange=e=>{tab=e.target.value;reload();};
  if($('#search'))$('#search').onsubmit=e=>{e.preventDefault();query=e.target.elements.q.value.trim();offset=0;reload();};
}
async function newTask(){
  const n=seq,owner=project;
  popup('Новая задача',muted('Загружаем состав…'));const revision=modalRevision;
  try{
    const info=await call('crew_project',{project});
    if(!modal.open||n!==seq||revision!==modalRevision)return;
    if(!info.project?.tasks||info.project.archived)throw Error('crew_task_locked');
    const names=[...new Set(info.participants.filter(x=>x.assignable).map(x=>x.name))];
    popup('Новая задача',meta(info.project.name)+'<form id="createTask"><label>Задача<input name="title" maxlength="3000" required></label>'+
      '<label>Описание<textarea rows="3" name="description" maxlength="30000"></textarea></label><label>Срок по Москве<input name="deadline" type="date" value="'+msk()+'"></label>'+
      '<label>Приоритет<select name="priority">'+opts(info.priorities.map(x=>[x,x]),'Средний')+'</select></label>'+
      (names.length?'<details><summary>Исполнители</summary>'+names.map(x=>'<label class="ck"><input type="checkbox" name="person" value="'+esc(x)+'">'+esc(x)+'</label>').join('')+'</details>':'')+
      '<p role="alert"></p><button class="solid">Создать задачу</button></form>');
    const id='W'+crypto.randomUUID();
    $('#createTask').onsubmit=e=>{
      e.preventDefault();const f=e.currentTarget,fd=new FormData(f),title=fd.get('title').trim();
      if(!title)return warn(f,'Введите название задачи.');
      submit(f,async()=>{
        await call('crew_task_create',{project:owner,id,title,description:fd.get('description').trim(),priority:fd.get('priority'),deadline:fd.get('deadline'),assignees:fd.getAll('person')});
        return ()=>{go('tasks');note('Задача создана');};
      });
    };
  }catch(e){if(n===seq&&modal.open&&revision===modalRevision)popup('Задача',muted(errorText(e)));}
}
async function act(action,i){
  if(action==='create')return newTask();
  if(action==='forward'){previous.push(step);step=after;offset++;reload();}
  if(action==='back'){step=previous.pop()||0;offset=Math.max(offset-1,0);reload();}
  if(action==='status'){
    const t=rows[i],status=done(t)?'В работе':'Готово';
    popup(status,muted(t.title)+'<p role="alert"></p>'+button('confirm','Подтвердить','solid wide'));
    $('#body button').onclick=()=>submit($('#body'),async()=>{
      await call('crew_task_status',{project,id:t.id,revision:t.revision,status});
      return ()=>{close();offset=0;reload();note('Статус изменён');};
    });
  }
  if(action==='docs'){
    const n=seq;popup('Документы',muted('Загружаем…'));const revision=modalRevision;
    try{
      const data=await call('get',{type:'deals',id:rows[i].id},true);
      if(!modal.open||n!==seq||revision!==modalRevision)return;
      const docs=(data.entity.documentLinks||[]).map(safeLink).filter(Boolean);
      popup('Документы сделки',docs.map((u,j)=>'<a class="line" href="'+esc(u.href)+'" rel="noopener noreferrer" target="_blank">'+esc((j+1)+' · '+u.host)+' <svg class="arrow" aria-hidden="true" viewBox="0 0 16 16"><path d="M2 14 14 2M3 2h11v11"/></svg></a>').join('')||empty('В сделке нет ссылок на документы.'));
    }catch(e){if(n===seq&&modal.open&&revision===modalRevision)popup('Документы',muted(errorText(e)));}
  }
}
start();
