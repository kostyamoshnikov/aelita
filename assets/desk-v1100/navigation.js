/* АЭЛИТА ПРОДАКШЕН • Навигация сотрудников. Данные и права проверяет каждый штатный раздел. */
(() => {
  'use strict';
  const page = document.documentElement.dataset.aelita;
  if (!page || page === 'access' || document.getElementById('aelita-work-nav')) return;
  const host = document.createElement('div');
  host.id = 'aelita-work-nav';
  const root = host.attachShadow({mode:'open'});
  const desk = '/admin/?view=desk', crm = '/admin/crm/';
  const full = key => '/admin/?view=full#' + key;
  const routes = {
    today:['Сегодня',desk], events:['Афиша',desk+'#desk-events'], orders:['Заказы',desk+'#desk-orders'],
    crm:['CRM',crm], team:['Команда',desk+'#desk-team'], social:['Автопостинг','/admin/social-posts/'],
    bot:['Админка бота','/admin/bot/']
  };
  const drawPath='/admin/randomizer/';
  function drawOwner(){
    const staff=window.AelitaStaffSession?.read?.();
    return !!staff?.crmToken && staff.user?.role==='owner' && !staff.user?.disabled && !staff.user?.mustChange;
  }
  const sections = [
    ['Работа компании',[
      ['Обзор','overview'],['Показы','shows'],['Заказы','orders'],['Пригласительные','invites'],
      ['Участники','participants'],['Регистрации','events'],['Контролёры','staff'],['Входящие','inbox']
    ]],
    ['Продажи и аналитика',[
      ['Статистика','statistics'],['Яндекс Метрика','metrika'],['Возвраты','refunds'],['Подписки и карты','money'],['Промокоды','/admin/promocodes/']
    ]],
    ['Команда и CRM',[
      ['Контакты и проекты',crm],['Аудитория и кастинг',crm+'#audience'],['Клиенты','clients'],
      ['Приложение команды','/admin/team/'],['Состав и расписание','/admin/crew-ops/'],['Справочник','/admin/directory/']
    ]],
    ['Публикации и связь',[
      ['Автопостинг','/admin/social-posts/'],['Рандомайзер',drawPath],['Админка бота','/admin/bot/'],['Рассылки','news'],['Тексты писем','/admin/mail-texts/'],
      ['ИИ · Тест','ai'],['Модерация «Ответишь?»','/admin/oderzhimost/']
    ]],
    ['Управление сайтом',[
      ['Мастер событий','/admin/events/'],['Сайт','site'],['Редактор сайта','/admin/editor/'],
      ['Новые страницы','/admin/pages/'],['Меню и афиша','/admin/site-nav/']
    ]],
    ['Вход и приложения',[
      ['Контроль билетов','/tickets-scan/'],['Контроль регистраций','/events-scan/'],
      ['Mini App зрителя','/miniapp/'],['Mini App CREW','/miniapp/crew/']
    ]]
  ];
  sections.unshift(['Рабочий кабинет',[
    ['Сегодня',desk],['Заказы и доставка',desk+'#desk-orders'],['Контакты и касания',desk+'#desk-crm'],
    ['Задачи CREW',desk+'#desk-team'],['Финансы',desk+'#desk-finance'],['Медиа',desk+'#desk-media'],
    ['Актёры и кастинг',crm+'?workTab=audience&group=casting#audience'],['Полный режим',full('overview')]
  ]]);
  const paths = {
    today:'M3 5h7v7H3z M14 5h7v4h-7z M3 16h7v4H3z M14 13h7v7h-7z',
    events:'M4 5h16v16H4z M4 10h16M8 3v4m8-4v4M8 14h2m4 0h2M8 17h2',
    orders:'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z M15 8v1m0 3v1m0 3v1',
    crm:'M4 21c0-9 16-9 16 0M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    team:'M2 20c0-8 14-8 14 0 M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 5a3.4 3.4 0 0 1 0 6.6 M18 14q4 1 4 6',
    social:'M3 9h5l11-5v16L8 15H3z M8 9v6m-3 0 2 6h4l-2-5 M22 10v4',
    bot:'M3 6h18v13H3z M12 6V2 M8 11v2m8-2v2M1 10v5m22-5v5M9 16h6',
    menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5 5 19',
    search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5'
  };
  const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
  const brand = '<a class="word" href="/admin/?view=desk" aria-label="Аэлита Продакшен — сегодня">АЭЛИТА<small>ПРОДАКШЕН</small><svg viewBox="0 0 72 20" aria-hidden="true"><path d="M1 13Q29 -2 58 11" fill="none" stroke="currentColor"/><path d="M61 0Q60 10 72 12Q60 11 58 20Q59 12 47 9Q59 11 61 0" fill="currentColor"/></svg></a>';
  const nav = Object.entries(routes).map(([key,[name,url]])=>'<a data-route="'+key+'" href="'+url+'">'+icon(key)+'<span>'+name+'</span></a>').join('');
  const contents = sections.map(([title,items])=>'<section><h3>'+title+'</h3>'+items.map(([name,url])=>{
    const tab = !url.startsWith('/');
    return '<a '+(tab?'data-tab="'+url+'" ':'')+'href="'+(tab?full(url):url)+'">'+name+'</a>';
  }).join('')+'</section>').join('');
  root.innerHTML = '<link rel="stylesheet" href="/assets/desk-v1100/navigation.css?v=1102">'+
    '<aside hidden>'+brand+'<nav aria-label="Рабочие разделы Аэлиты">'+nav+'</nav>'+
    '<button class="more" type="button" aria-haspopup="dialog">'+icon('menu')+'Меню</button></aside>'+
    '<dialog aria-labelledby="heading"><header><h2 id="heading">Все разделы</h2><button class="close" type="button" aria-label="Закрыть">'+icon('close')+'</button></header>'+
    '<label>'+icon('search')+'<input type="search" aria-label="Найти раздел" placeholder="Найти раздел" autocomplete="off"></label>'+
    '<div class="grid">'+contents+'</div><p role="status" hidden>Разделов с таким названием нет.</p>'+
    '<footer><a href="/">На сайт</a><button type="button" data-action="reload">Обновить</button><button type="button" data-action="exit">Выйти</button><button type="button" data-action="exitAll">Выйти на всех устройствах</button></footer></dialog>';
  const $ = sel => root.querySelector(sel);
  const links = [...root.querySelectorAll('section a')], dialog = $('dialog'), rail = $('aside'), search = $('input');
  let ready=false, actions=null;
  function active() {
    if (page==='main') {
      const key = location.hash.substring(1);
      return ['orders','refunds','money','statistics','metrika'].includes(key)?'orders':['shows','events','invites','participants','staff'].includes(key)?'events':key==='clients'?'crm':'today';
    }
    return ({'crew-ops':'team',team:'team','social-posts':'social',events:'events',promocodes:'orders',directory:'crm',crm:'crm',bot:'bot',oderzhimost:'events'})[page];
  }
  function canNavigate() {
    if (page==='main') return document.getElementById('dataScreen')?.style.display==='block';
    const staff=window.AelitaStaffSession?.read();
    if(staff?.user?.smmProject || staff?.user?.mustChange || staff?.user?.adminAccess===false) return false;
    if(document.getElementById('social-admin-back')?.hidden) return false;
    return !!(staff?.adminToken || window.AelitaStaffSession?.adminScope?.());
  }
  function sync() {
    const allowed = canNavigate();
    for(const a of document.querySelectorAll('.aw-jump a[href="/admin/randomizer/"]'))a.hidden=!allowed||!drawOwner();
    if(!allowed && dialog.open)dialog.close();
    const visible = ready && allowed && !document.body.classList.contains('desk-active');
    rail.hidden=!visible;
    document.body.classList.toggle('aw-shell',visible);
    for(const a of root.querySelectorAll('[data-route]')){
      if(a.dataset.route===active())a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
  }
  const norm = s=>s.trim().toLowerCase().replace(/ё/g,'е');
  const synonyms={
    inbox:'заявка заявки обращения отзывы модерация сообщения',
    participants:'гости гость список гостей зрители посетители вход',
    refunds:'вернуть деньги возврат выплаты',
    orders:'билет билеты покупка покупатель чек чеки',
    statistics:'продажи выручка отчет отчеты timepad таймпад',
    news:'письмо письма рассылка подписчики',
    invites:'приглашения пригласить гость',
    clients:'покупатели клиенты сайта',
    '/admin/?view=desk#desk-crm':'найти зрителя контакты человек телефон почта',
    '/admin/?view=desk#desk-team':'задача задачи команда поручения',
    '/admin/crm/?workTab=audience&group=casting#audience':'проба пробы самопробы актеры иов'
  };
  function filter() {
    const q=norm(search.value);
    const owner=drawOwner();
    const drawLink=links.find(a=>a.pathname===drawPath);
    if(drawLink)drawLink.textContent=document.documentElement.lang==='en'?'Randomizer':'Рандомайзер';
    for(const a of links){
      const key=a.dataset.tab||a.getAttribute('href');
      const terms=norm(a.textContent+' '+a.parentElement.firstChild.textContent+' '+(synonyms[key]||''));
      a.hidden=(a.pathname===drawPath&&!owner)||!terms.includes(q);
    }
    for(const section of root.querySelectorAll('section'))section.hidden=!section.querySelector('a:not([hidden])');
    $('p').hidden=links.some(a=>!a.hidden);
  }
  function open(handlers) {
    if(!ready||!canNavigate()||dialog.open)return false;
    actions=handlers||null;
    search.value='';filter();
    for(const b of root.querySelectorAll('footer button'))b.hidden=!actions?.[b.dataset.action];
    dialog.showModal();
    if(matchMedia('(pointer:fine)').matches)search.focus();else $('.close').focus();
    return true;
  }
  $('.more').onclick=()=>open();
  $('.close').onclick=()=>dialog.close();
  search.oninput=filter;
  search.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();const matches=links.filter(a=>!a.hidden);if(matches.length===1)matches[0].click();else matches[0]?.focus();}
  };
  dialog.addEventListener('click',e=>{
    if(e.target===dialog){
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
    }
    const button=e.target.closest('button[data-action]');
    if(button&&actions){const run=actions[button.dataset.action];dialog.close();run?.();}
  });
  root.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    const dest=new URL(a.href);
    if(dialog.open)dialog.close();
    if(page==='main' && a.dataset.tab && !document.body.classList.contains('desk-active')){
      const target=document.querySelector('[data-adm-tab-btn="'+a.dataset.tab+'"]');
      if(target){e.preventDefault();target.click();window.scrollTo(0,0);sync();return;}
    }
    if(page==='main'&&document.body.classList.contains('desk-active')&&dest.pathname==='/admin/'&&dest.search==='?view=desk'){
      if(window.AelitaDesk?.navigate?.(dest.hash)){e.preventDefault();return;}
    }
    if(dest.pathname===location.pathname && dest.search===location.search && dest.hash!==location.hash){
      if(page==='crm' && dest.hash==='#audience'){e.preventDefault();location.assign(crm+'?workTab=audience#audience');}
      else if(page==='main' && a.dataset.tab){e.preventDefault();location.assign('/admin/#'+a.dataset.tab);}
    }
  });
  dialog.addEventListener('close',()=>{actions=null;});
  $('link').onload=()=>{ready=true;sync();};
  document.body.append(host);
  // Переходы к штатным инструментам. Не заменяем формы, сессии и подтверждения.
  function jumps(container,items){
    const mount=document.querySelector(container);
    if(!mount)return;
    const bar=document.createElement('nav');
    bar.setAttribute('aria-label','Перейти к разделу');bar.className='aw-jump';
    const targets=[];
    for(const [text,selector] of items){
      if(selector.startsWith('/')){
        const a=document.createElement('a');a.textContent=text;a.href=selector;bar.append(a);continue;
      }
      const node=document.querySelector(selector);if(!node)continue;
      node.classList.add('aw-destination');
      const b=document.createElement('button');b.type='button';b.textContent=text;
      const syncButton=()=>{b.hidden=node.hidden;};
      new MutationObserver(syncButton).observe(node,{attributes:true,attributeFilter:['hidden']});
      syncButton();
      b.onclick=()=>{
        if(node.hidden)return;
        if(node.tagName==='DETAILS')node.open=true;
        node.scrollIntoView({block:'start'});if(!node.matches('input,select,button,textarea,[tabindex]'))node.tabIndex=-1;
        node.focus({preventScroll:true});
      };
      bar.append(b);targets.push(node);
    }
    if(bar.childElementCount)mount.prepend(bar);
  }
  if(page==='social-posts')jumps('#social-app',[
    ['Календарь','.social-calendar'],['Написать пост','#social-form'],['Очередь','[data-admin-touch-section="queue"]'],
    ['Согласование','#social-review'],['Площадки','#social-connections'],['Рандомайзер',drawPath],['Помощник','#social-ai-panel']
  ]);
  if(page==='main')jumps('#nlBlock',[
    ['Кампании','#nl2'],['Рандомайзер',drawPath],['Простое письмо','#nlV1Box'],['Тексты писем','/admin/mail-texts/'],['Медиа',desk+'#desk-media']
  ]);
  if(page==='bot')jumps('#ba-app',[
    ['Найти раздел','#ba-screen-search'],['Редактор','.ba-tabs'],['Проверка и публикация','.ba-tools']
  ]);


  sync();
  const observer=new MutationObserver(sync);
  for(const el of [document.body,document.getElementById('dataScreen'),document.getElementById('social-admin-back')]){
    if(el)observer.observe(el,{attributes:true,attributeFilter:['class','style','hidden']});
  }
  for(const name of ['pageshow','hashchange','popstate','aelita-admin-ready','aelita-staff-session-changed','storage'])window.addEventListener(name,sync);
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-adm-tab-btn]'))queueMicrotask(sync);});
  window.AelitaWorkMenu={open};
})();
