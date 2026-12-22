(function(){
 const root=document.querySelector('.m-archive');
 const tools=root&&root.querySelector('.m-tools');
 const cards=Array.from(document.querySelectorAll('details.m-item,details.press-read'));
 const fields=tools&&tools.querySelectorAll('input,select');
 const norm=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
 if(tools){
  const [q,project,genre]=fields;
  const data=cards.map(el=>norm(el.textContent+' '+el.dataset.tags));
  function run(){
   const keys=norm(q.value).split(' ').filter(Boolean);
   let count=0;
   cards.forEach((card,i)=>{
    const tags=card.dataset.projects.split(' ');
    const ok=(!project.value||tags.includes(project.value))&&(!genre.value||genre.value===card.dataset.group)&&keys.every(k=>data[i].includes(k));
    card.hidden=!ok;
    if(ok)count++;
   });
   const status=tools.querySelector('[role=status]');
   status.textContent=count?status.dataset.label+' '+count+' / '+cards.length:status.dataset.empty;
  }
  function clear(){q.value=project.value=genre.value='';run()}
  q.addEventListener('input',run);
  for(const field of [project,genre])field.addEventListener('change',run);
  tools.querySelector('button').addEventListener('click',()=>{clear();q.focus()});
  tools.hidden=false;run();
 }
 function jump(){
  const target=document.getElementById(location.hash.slice(1));
  if(!target||!cards.includes(target))return;
  if(target.hidden&&tools)tools.querySelector('button').click();
  target.open=true;
  requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
 }
 window.addEventListener('hashchange',jump);
 if(location.hash)jump();
 let open;
 window.addEventListener('beforeprint',()=>{open=cards.map(c=>c.open);cards.forEach(c=>{if(!c.hidden)c.open=true})});
 window.addEventListener('afterprint',()=>{if(open)cards.forEach((c,i)=>c.open=open[i])});
})();
