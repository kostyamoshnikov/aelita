/* Staff only. Session credentials are kept in memory, never in the launch URL. */
'use strict';
let projects=[],project='',view='',tab='',offset=0,busy=false,dirty=false,limited=true,lastRead=0;
const media=app==='media';
const base=media?'/admin/social-posts/':'/admin/crew-ops/';
const full=()=>link(base,'Полная версия на сайте','quiet');
async function call(action,args={},crm=false){
  const token=crm?session?.token:session?.admin;
  if(!token)throw Error('denied');
  const data=await request(crm?'/crm':'/admin/site-edit',{token,body:{action,...args}});
  if(token!==(crm?session?.token:session?.admin))throw Error('auth');
  return data;
}
const current=()=>projects.find(p=>p.id===project);
const counts=items=>'<div class="stats">'+items.map(([t,v])=>'<div><b>'+esc(v??'—')+'</b><small>'+esc(t)+'</small></div>').join('')+'</div>';
const pager=(prev,next)=>'<div class="foot">'+(prev?button('prev','← Назад'):'')+(next?button('next','Далее →'):'')+'</div>';
const section=()=>$('section');
function gate(){
  navbar([],'');$('#account').replaceChildren();
  root.innerHTML='<div class="login"><div class="banner"><img src="'+(media?'/images/iov-card-1.jpg':'/miniapp/stage.webp')+'" alt="">'+meta(media?'Редакция':'Команда')+'<h1>AELITA '+app.toUpperCase()+'</h1></div>'+
    muted(media?'Контент-план, согласование и автопостинг.':'Задачи, расписание и CRM.')+
    signIn(true)+link('/admin/crm/','Управление доступом','quiet')+privacy+'</div>';
  $('#login').onsubmit=ev=>{ev.preventDefault();login(ev.currentTarget,true,boot);};
}
async function boot(){
  const n=++seq;
  root.innerHTML=muted('Проверяем права…');
  $('#account').innerHTML=button('logout','Выйти','quiet');
  try{
    const list=await call(media?'social_projects':'crew_projects',media?{}:{scope:'active'});
    if(n!==seq)return;
    projects=list.projects.filter(p=>p?.id&&!p.archived);
    if(!projects.length)throw Error('denied');
    limited=list.preparationOnly===true;
    project=projects.find(p=>p.name==='Аэлита Продакшен · Соцсети'&&media)?.id||projects[0].id;
    go(sections[0][0]);
  }catch(e){if(n===seq)root.innerHTML=title('Доступ')+muted(errorText(e))+'<div class="foot">'+button('boot','Повторить')+full()+'</div>';}
}
function leave(){return !busy&&(!dirty||confirm(window.AelitaUI?.en?'Close the unsaved draft?':'Закрыть несохранённый черновик?'));}
function go(next,reset=true){
  if(!session||!current())return;
  if(reset){view=next;tab='';offset=0;dirty=false;}
  close();navbar(sections,view);
  const label=sections.find(([key])=>key===view)?.[1];
  root.innerHTML=title(label,view==='new'?'':button('refresh','Обновить','quiet'))+
    (view==='crm'?meta('Общая база CRM'):'<label class="picker">Проект<select id="project">'+opts(projects.map(p=>[p.id,p.name]),project)+'</select></label>')+
    '<section></section>'+full();
  const picker=$('#project');
  if(picker)picker.onchange=()=>{if(!leave()){picker.value=project;return;}project=picker.value;go(view);};
  if(reset)window.scrollTo(0,0);
  reload();
}
async function reload(auto=false){
  if(!session||busy||dirty)return;
  const n=++seq;lastRead=Date.now();
  if(!auto)section().innerHTML=muted('Загружаем…');
  try{
    const html=await draw(n);
    if(n!==seq||!session||dirty||auto&&modal.open)return;
    section().innerHTML=html;bind();
  }catch(e){
    if(n!==seq)return;
    if(e.message==='auth'){session=null;projects=[];project='';rows=[];close();gate();note('Сеанс завершён. Войдите заново.');return;}
    if(auto&&e.message!=='denied')note('Не удалось обновить данные. На экране предыдущая версия.');
    else section().innerHTML=empty(errorText(e))+button('refresh','Повторить');
  }
}
async function submit(panel,fn){
  if(busy||!session)return;
  busy=true;
  const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  $('#close').disabled=modal.open;const n=seq;
  try{const after=await fn();if(n===seq&&session){busy=false;if(after)after();}}
  catch(err){if(n===seq&&panel.isConnected)warn(panel,errorText(err));}
  finally{busy=false;buttons.forEach(b=>b.disabled=false);$('#close').disabled=false;}
}
function autoRefresh(){
  if(!current()||!session||busy||dirty||document.hidden||!navigator.onLine||modal.open||view==='new'||view==='crm'||Date.now()-lastRead<90000||document.activeElement?.matches('input,textarea,select'))return;
  reload(true);
}
function start(){
  run(()=>{
    gate();
    setInterval(autoRefresh,30000);document.addEventListener('visibilitychange',autoRefresh);
    document.addEventListener('click',ev=>{
      const control=ev.target.closest('[data-act]');if(!control||busy)return;
      const [action,value]=control.dataset.act.split(':');
      if(action==='logout'){if(leave())logout();return;}
      if(action==='boot'){boot();return;}
      if(!session||!current())return;
      if(action==='go'){if(leave())go(value);return;}
      if(action==='refresh'){if(leave())go(view,false);return;}
      if(action==='tab'){tab=value;offset=0;reload();return;}
      if(action==='prev'||action==='next'){offset=Math.max(0,offset+(action==='prev'?-1:1));reload();return;}
      act(action,value);
    });
    modal.oncancel=e=>{e.preventDefault();if(!busy)close();};
  });
}
