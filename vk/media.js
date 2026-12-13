'use strict';
const sections=[['queue','Очередь','tasks'],['plan','План','agenda'],['new','Новое','new'],['stats','Сводка','stats']];
let rows=[],draft,month=msk().slice(0,7);
const channels={vk:'ВКонтакте',telegram:'Telegram',instagram:'Instagram'};
const ready=p=>Object.keys(p.platforms||{}).filter(k=>p.platforms[k]);
const review=p=>Object.values(p.delivery?.channels||{}).some(s=>s.state==='review');
function state(p){
  if(p.status==='skipped')return 'Отменено';
  if(p.status==='published')return 'Опубликовано';
  if(review(p))return 'Требуется сверка';
  if(p.awaitingApproval)return 'На согласовании';
  if(ready(p).some(k=>p.publishedAt?.[k]))return 'Частично опубликовано';
  return p.approvedAt?'Согласовано':'В очереди';
}
function postText(p){
  return ready(p).map(k=>'<div class="pane">'+meta((channels[k]||k)+(p.publishedAt?.[k]?' · опубликовано':''))+'<p class="pre">'+esc(p.platforms[k]?.text)+'</p></div>').join('')+(p.photoUrl?muted('Фото · '+p.photoUrl):'')+(p.linkUrl?muted('Ссылка · '+p.linkUrl):'');
}
function list(){
  return rows.map((p,i)=>'<details><summary><div>'+meta(when(p.scheduledAt)+' · '+state(p))+'<h3>'+esc(p.label||'Публикация')+'</h3>'+muted(ready(p).map(k=>channels[k]||k).join(' / '))+'</div></summary>'+
    postText(p)+(p.awaitingApproval&&!limited&&!review(p)?button('approve:'+i,'Согласовать'):'')+'</details>').join('')||empty('Здесь пока нет публикаций.');
}
async function draw(n){
  if(view==='new')return editor();
  if(view==='plan'){
    const page=p=>call('social_list',{project,view:'all',page:p,month});
    const first=await page(1);
    if(n!==seq)return;
    const all=new Map(first.posts.map(p=>[p.id,p]));
    let partial=false;
    for(let i=2;i<=Math.min(20,first.pages||1);i++){
      try{
        const data=await page(i);if(n!==seq)return;
        if(data.total!==first.total||data.month!==first.month){partial=true;break;}
        data.posts.forEach(p=>all.set(p.id,p));
      }catch(e){if(['denied','auth'].includes(e.message))throw e;partial=true;break;}
    }
    rows=[...all.values()].filter(p=>Number.isFinite(Date.parse(p.scheduledAt))&&msk(p.scheduledAt).startsWith(month)).sort((a,b)=>Date.parse(a.scheduledAt)-Date.parse(b.scheduledAt));
    return '<label class="picker">Месяц · МСК<input id="month" type="month" value="'+esc(month)+'"></label>'+
      (partial||first.pages>20||Number.isInteger(first.total)&&first.total!==all.size?muted('Показана часть плана. Обновите список или откройте полную версию.'):'')+list();
  }
  const data=await call('social_list',{project,view:view==='stats'?'all':tab||'queue',page:offset+1});
  if(n!==seq)return;
  rows=data.posts;
  if(view==='stats'){
    const {sender}=await call('social_sender_status',{project}).catch(()=>({}));
    const checked=Date.parse(sender?.checkedAt),fresh=checked<=Date.now()&&Date.now()-checked<300000;
    const platforms=Object.keys(channels).filter(k=>sender?.connectionStatus?.[k]==='ready'||(!sender?.connectionStatus?.[k]&&sender?.enabled&&sender?.platforms?.includes(k)));
    return counts([['Всего',data.counts?.all??data.total],['В очереди',data.counts?.queue],['Требуют сверки',data.counts?.review],['В истории',data.counts?.history]])+
      '<h2>Автопостинг</h2>'+muted(checked?'Проверка очереди · '+when(sender.checkedAt):'Статус отправителя пока неизвестен.')+
      (checked&&!fresh?'<p class="warn">Нет свежего подтверждения работы таймера.</p>':'')+
      (fresh&&platforms.length?muted('Готовы к отправке · '+platforms.map(k=>channels[k]).join(', ')):'')+'<br>'+link('/admin/?view=full#statistics','Статистика сайта');
  }
  return tabs([['queue','В очереди'],['review','Сверка'],['history','История'],['all','Все']],tab||'queue')+list()+pager(data.page>1,data.page<data.pages);
}
function editor(){
  draft='web-'+crypto.randomUUID();
  return muted(limited?'Ваши публикации будут переданы на подтверждение.':'Перед добавлением в очередь проверьте тексты, время и получателя.')+
    '<form id="compose"><label>Название для команды<input name="label" maxlength="100" required></label>'+
    '<label>Публикация по Москве<input name="localTime" type="datetime-local" required></label>'+
    '<label>ВКонтакте<textarea rows="5" name="textVk" maxlength="12000"></textarea></label>'+
    '<label>Telegram<textarea rows="3" name="textTg" maxlength="4096"></textarea></label>'+
    '<label>Фото · публичная ссылка HTTPS<input type="url" name="photoUrl" placeholder="https://" maxlength="1500"></label>'+
    '<label>Режим<select name="mode"><option value="manual">После подтверждения</option>'+(limited?'':'<option value="auto">Автоматически по расписанию</option>')+'</select></label>'+
    '<p role="alert"></p><button class="solid">Предпросмотр</button></form>';
}
function bind(){
  if($('#month'))$('#month').onchange=e=>{if(/^\d{4}-\d{2}$/.test(e.target.value)){month=e.target.value;reload();}};
  const form=$('#compose');
  if(!form)return;
  form.oninput=()=>{dirty=true;};
  form.onsubmit=ev=>{
    ev.preventDefault();warn(form,'');
    const values=()=>Object.fromEntries(new FormData(form)),v=values();
    if(!v.label.trim()||!v.textVk.trim()&&!v.textTg.trim())return warn(form,'Добавьте название и текст хотя бы для одной площадки.');
    if(v.photoUrl&&!safeLink(v.photoUrl))return warn(form,'Нужна публичная HTTPS-ссылка на фото.');
    if(!(Date.parse(v.localTime+':00+03:00')>Date.now()))return warn(form,'Укажите будущее время по Москве.');
    const post={...v,id:draft,project,mode:limited?'manual':v.mode,textIg:'',linkText:'',linkUrl:''};
    submit(form,async()=>{
      const data=await call('social_preview',{post});
      if(!data.preview||!data.post||!data.targets||data.post.mode&&data.post.mode!==post.mode)throw Error('preview_required');
      return ()=>{
        if(JSON.stringify(values())!==JSON.stringify(v))return warn(form,'Текст изменился. Откройте предпросмотр ещё раз.');
        const p=data.post;
        const text=[['textVk','ВКонтакте','vk'],['textTg','Telegram','tg']].filter(([key])=>p[key]).map(([key,label,to])=>
          '<div class="pane">'+meta(label)+'<h3>'+esc(data.targets[to]||'Аккаунт проекта по умолчанию')+'</h3><p class="pre">'+esc(p[key])+'</p></div>').join('');
        const auto=post.mode==='auto';
        const destinationKnown=(!post.textVk.trim()||data.targets.vk)&&(!post.textTg.trim()||data.targets.tg);
        popup('Проверка публикации',meta(data.projectName)+'<h2>'+esc(p.label||post.label)+'</h2>'+muted(when(p.scheduledAt)||v.localTime+' МСК')+
          text+(p.photoUrl?muted('Фото · '+p.photoUrl):'')+
          (auto&&!destinationKnown?muted('Для автоматической отправки проверьте подключение площадки на сайте.')+full():
            muted(auto?'Публикация выйдет автоматически в указанное время.':'Запись будет ждать подтверждения.')+
            '<div class="foot">'+button('schedule',auto?'Запланировать':'На согласование','solid wide')+'</div><p role="alert"></p>'));
        const ok=$('[data-act="schedule"]');
        if(ok)ok.onclick=()=>submit($('#body'),async()=>{
          if(JSON.stringify(values())!==JSON.stringify(v)||post.project!==project)throw Error('preview_required');
          await call('social_schedule',{post,preview:data.preview});
          return ()=>{go('queue');note(auto?'Добавлено в очередь':'Передано на согласование');};
        });
      };
    });
  };
}
function act(action,i){
  if(action!=='approve'||limited)return;
  const p=rows[i];
  if(!p?.awaitingApproval||review(p))return;
  popup('Разрешить отправку?',meta(current().name)+'<h3>'+esc(p.label)+'</h3>'+muted(when(p.scheduledAt))+postText(p)+
    muted(Date.parse(p.scheduledAt)>Date.now()?'Отправитель получит запись в указанное время.':'Публикация может выйти сразу после подтверждения.')+
    '<div class="foot">'+button('yes','Подтвердить отправку','solid')+'</div><p role="alert"></p>');
  $('[data-act="yes"]').onclick=()=>submit($('#body'),async()=>{
    await call('social_approve',{id:p.id,revision:p.revision});
    return ()=>{close();reload();note('Публикация согласована');};
  });
}
start();
