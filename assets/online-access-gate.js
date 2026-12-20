(function () {
  'use strict';
  var API = 'https://api.aelita-production.ru/tickets/my-orders';
  var tokenPattern = /^[A-Za-z0-9_-]{10,600}\.[A-Za-z0-9_-]{43}$/;
  function telemost(raw) {
    try {
      var u = new URL(raw);
      return u.protocol === 'https:' && u.hostname === 'telemost.yandex.ru' && !u.port && !u.username && !u.password && !u.search && !u.hash && /^\/j\/[A-Za-z0-9_-]{6,200}\/?$/.test(u.pathname) ? u.href : null;
    } catch (_) { return null; }
  }
  function accessToken(raw, kind) {
    try {
      var u = new URL(raw), path = kind === 'invitation' ? /^\/(en\/)?online-invitation\/$/ : kind === 'program' ? /^\/(en\/)?event-online\/$/ : /^\/(en\/)?matrix-online\/$/;
      if (u.protocol !== 'https:' || u.hostname !== 'aelita-production.ru' || u.port || u.username || u.password || u.search || !path.test(u.pathname)) return null;
      var token = new URLSearchParams(u.hash.slice(1)).get('access');
      return tokenPattern.test(token || '') ? token : null;
    } catch (_) { return null; }
  }
  function start(kind) {
    var en = document.documentElement.lang === 'en', invitation = kind === 'invitation';
    function labels(en) { return en ? {
      invalid:'The link is invalid or no longer active. Open the latest email or recover access from your account.',
      scheduled:'Your access is confirmed. See below for the time the meeting link opens.',
      preparing:'Your access is confirmed. We are preparing the meeting link. Please check again later.',
      ready:'Your access is confirmed. Open Telemost to join the event.',
      error:'We couldn’t verify your access. Select “Check again”. If the event is about to start, contact us below with the event name and your ticket or invitation number.', checking:'Checking your access…',
      recover:'Restore access from my account', recovered:'Choose your ticket or invitation:', none:'No matching online access was found. Check the email address in your account or open your latest invitation email.',
      login:'Sign in to recover access', refresh:'Check again', start:'Start', release:'Link opens', item:invitation?'Invitation No. ':'Ticket '
    } : {
      invalid:'Ссылка недействительна или больше не активна. Откройте последнее письмо или восстановите доступ через кабинет.',
      scheduled:'Доступ подтверждён. Ниже указано, когда откроется ссылка на встречу.',
      preparing:'Доступ подтверждён. Мы готовим ссылку на встречу. Загляните сюда чуть позже.',
      ready:'Доступ подтверждён. Откройте Телемост, чтобы подключиться к встрече.',
      error:'Не удалось проверить доступ. Нажмите «Проверить ещё раз». Если показ скоро, свяжитесь с нами по ссылке ниже. Укажите название события и номер билета или приглашения.', checking:'Проверяем ваш доступ…',
      recover:'Восстановить доступ через кабинет', recovered:'Выберите свой билет или приглашение:', none:'Подходящий онлайн-доступ не найден. Проверьте почту в кабинете или откройте последнее письмо с приглашением.',
      login:'Войти для восстановления доступа', refresh:'Проверить ещё раз', start:'Начало', release:'Ссылка откроется', item:invitation?'Пригласительный №':'Билет '
    };
    }
    var T = labels(en), lastSchedule = null;
    var status = document.getElementById('stream-status'), when = document.getElementById('stream-when');
    var link = document.getElementById('stream-join'), refresh = document.getElementById('stream-refresh'), title = document.getElementById('stream-title');
    var controls = document.createElement('div'); controls.id = 'stream-recovery'; controls.className = 'online-access-recovery ym-hide-content'; refresh.after(controls);
    var hash = new URLSearchParams(location.hash.slice(1)), explicit = hash.has('access'), token = hash.get('access');
    var context = history.state && history.state.aelitaOnlineContext;
    if (!context || context.kind !== kind || !/^(tickets|invitations):[A-Za-z0-9_-]{1,150}$/.test(context.eventRef || '') || !/^[A-Za-z0-9_:-]{1,180}$/.test(context.document || '')) context = null;
    // Only non-secret event/document identifiers survive a reload. Bearer tokens stay in memory.
    function remember(value) { context = value; try { history.replaceState(value ? {aelitaOnlineContext:value} : null, '', location.pathname); } catch (_) {} }
    remember(context);
    var seq = 0, abort = null, hidden = false;
    function session() { try { return localStorage.getItem('aelita_account_token') || ''; } catch (_) { return ''; } }
    var filmCard = null, filmData = null;
    function updateFilmCard(data) {
      var opened = filmCard && filmCard.open;
      if (filmCard) filmCard.remove();
      filmCard = null; filmData = null;
      if (!data) return;
      var card = window.AelitaFilm201226 && window.AelitaFilm201226.stream(data, token, invitation, en);
      if (!card && window.AelitaTicketFollow) card = window.AelitaTicketFollow(en,invitation);
      if (!card) return;
      filmData = data; filmCard = card; card.open = !!opened;
      controls.after(card);
    }
    function clear() { updateFilmCard(null); lastSchedule=null; link.hidden = true; link.removeAttribute('href'); when.replaceChildren(); when.hidden = true; }
    function cancel() { seq++; if (abort) abort.abort(); clear(); refresh.disabled = false; }
    function button(text, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-outline'; b.textContent = text; b.addEventListener('click', fn); return b; }
    function recoveryControls() {
      controls.replaceChildren(); controls.append(button(T.recover, recover));
      var a = document.createElement('a'); a.className = 'btn-outline'; a.href = (en?'/en':'')+'/account/?next='+encodeURIComponent(location.pathname); a.textContent = T.login; controls.append(a);
    }
    function fmt(iso) { return new Date(iso).toLocaleString(en?'en-GB':'ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})+(en?' MSK':' МСК'); }
    function schedule(data) {
      lastSchedule={startsAt:data.startsAt,releaseAt:data.releaseAt,state:data.state,title:data.title,titleEn:data.titleEn};
      when.replaceChildren();
      var rows = [[T.start,data.startsAt]]; if (data.state === 'scheduled') rows.push([T.release,data.releaseAt]);
      rows.forEach(function(row) {
        if (!row[1] || !Number.isFinite(Date.parse(row[1]))) throw Error('date_unavailable');
        var el = document.createElement(when.tagName === 'DL'?'div':'span');
        if(when.tagName==='DL'){
          var dt=document.createElement('dt'),dd=document.createElement('dd'),time=document.createElement('time');
          dt.textContent=row[0];time.dateTime=row[1];time.textContent=fmt(row[1]);dd.appendChild(time);el.append(dt,dd);when.appendChild(el);
        }else{el.textContent=row[0]+': '+fmt(row[1]);when.append(el,document.createTextNode(' '));}
      }); when.hidden = false;
    }
    async function request(url, options) {
      var controller = new AbortController(); if (abort) abort.abort(); abort = controller;
      var timer = setTimeout(function(){controller.abort();},15000);
      try { var r = await fetch(url,Object.assign({cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal},options)); return {ok:r.ok,status:r.status,data:await r.json()}; }
      finally { clearTimeout(timer); }
    }
    async function check() {
      cancel(); var stamp = seq, owner = session(); controls.replaceChildren(); refresh.disabled = true; status.textContent = T.checking;
      if (!tokenPattern.test(token || '')) { status.textContent = T.invalid; refresh.disabled = false; recoveryControls(); return; }
      try {
        var r = await request(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:invitation?'online_invitation_access':'online_access',token:token})});
        if (hidden || stamp !== seq || owner !== session()) return;
        var data = r.data;
        if (!r.ok) {
          var temporary = r.status >= 500 || r.status === 429 || r.status === 408 || data.error === 'access_temporarily_unavailable';
          status.textContent = temporary ? T.error : T.invalid;
          recoveryControls();
          return;
        }
        if (!['scheduled','preparing','ready'].includes(data.state)) throw Error('invalid_state');
        if (data.eventRef === "tickets:oderzhimost-2026-12-20" || data.eventRef === "invitations:show-oderzhimost-2026-12-20") {
          clear();
          if (title) title.textContent = en ? "Whiplash" : "Одержимость";
          status.textContent = en ? "The Whiplash film discussion with Katya Abdulova has been postponed indefinitely. We’ll announce the new date separately." : "Киноразбор «Одержимость» с Катей Абдуловой переносится на неопределённый срок. О новой дате сообщим отдельно.";
          updateFilmCard(data);
          return;
        }
        schedule(data);
        if (title && (data.title || data.titleEn)) title.textContent = en ? data.titleEn || data.title : data.title;
        if (data.eventRef && data.document && /^(tickets|invitations):[A-Za-z0-9_-]{1,150}$/.test(data.eventRef) && /^[A-Za-z0-9_:-]{1,180}$/.test(data.document)) remember({kind:kind,eventRef:data.eventRef,document:String(data.document)});
        if (data.state === 'ready') { var url = telemost(data.joinUrl); if (!url) throw Error('unexpected_url'); link.href = url; link.hidden = false; }
        updateFilmCard(data);
        status.textContent = kind === 'program' && data.state === 'scheduled' && Date.parse(data.releaseAt) === Date.parse(data.startsAt)
          ? (en ? 'Your access is confirmed. The meeting link will open at the start.' : 'Доступ подтверждён. Ссылка на встречу появится в момент начала.')
          : T[data.state];
      } catch (_) { if (!hidden && stamp === seq && owner === session()) { clear(); status.textContent = T.error; recoveryControls(); } }
      finally { if (stamp === seq) refresh.disabled = false; }
    }
    async function recover() {
      cancel(); var stamp = seq, owner = session(); token = null; controls.replaceChildren(); status.textContent = T.checking;
      if (!owner) { status.textContent = T.invalid; recoveryControls(); return; }
      refresh.disabled = true;
      try {
        var r = await request(API+(invitation?'?invitations=1':''),{headers:{Authorization:'Bearer '+owner}});
        if (hidden || stamp !== seq || owner !== session()) return;
        if (!r.ok) throw Error('recovery_unavailable');
        var choices = [];
        if (invitation) (r.data.invitations || []).forEach(function(d) { var value = d.status === 'active' && !d.canceled && accessToken(d.accessUrl,kind); if (value) choices.push({eventRef:d.eventRef,document:d.ref,token:value,title:en?d.titleEn||d.title:d.title,number:d.number}); });
        else (r.data.orders || []).forEach(function(o) { if(o.canceled)return; (o.onlineTickets || []).forEach(function(d) { var value = d.mode === 'online' && accessToken(d.accessUrl,kind); if(value)choices.push({eventRef:o.eventRef,document:String(d.ticketNumber),token:value,title:en?o.titleEn||o.title:o.title,number:d.ticketNumber}); }); });
        if (context) choices = choices.filter(function(d) { return d.eventRef === context.eventRef && d.document === context.document; });
        if (choices.length === 1) { token = choices[0].token; await check(); return; }
        status.textContent = choices.length ? T.recovered : T.none; recoveryControls();
        choices.forEach(function(d) { controls.prepend(button(d.title+' · '+T.item+d.number,function(){token=d.token;check();})); });
      } catch (_) { if (!hidden && stamp === seq && owner === session()) { status.textContent = T.error; recoveryControls(); } }
      finally { if(stamp === seq)refresh.disabled=false; }
    }
    refresh.textContent = T.refresh; refresh.addEventListener('click',function(){token?check():recover();});
    window.addEventListener('storage',function(e){if(e.key === 'aelita_account_token' || e.key === null){cancel();token=null;status.textContent=T.invalid;recoveryControls();}});
    document.addEventListener('visibilitychange',function(){hidden=document.hidden;if(hidden)cancel();else token?check():recover();});
    window.addEventListener('pagehide',function(){hidden=true;cancel();token=null;});
    window.addEventListener('pageshow',function(e){if(e.persisted){hidden=false;recover();}});
    // Update the existing view. The access token stays in its original closure.
    var chooser = document.getElementById('stream-language');
    if (chooser) {
      const pairs = ({
  "matrix-online": [
    [
      "Матрица · Онлайн-трансляция — AELITA PRODUCTION",
      "The Matrix · Online stream — AELITA PRODUCTION"
    ],
    [
      "Аэлита Продакшен — главная",
      "Aelita Production home"
    ],
    [
      "АЭЛИТА",
      "AELITA"
    ],
    [
      "ПРОДАКШЕН",
      "PRODUCTION"
    ],
    [
      "Матрица · Онлайн-трансляция",
      "The Matrix · Online stream"
    ],
    [
      "Киноразбор с Катей Абдуловой · 18+",
      "Film talk with Katya Abdulova · 18+"
    ],
    [
      "Проверяем ваш доступ…",
      "Checking your access…"
    ],
    [
      "Открыть Телемост",
      "Open Telemost"
    ],
    [
      "Проверить ещё раз",
      "Check again"
    ],
    [
      "Подготовка к подключению",
      "Prepare to join"
    ],
    [
      "Подготовьтесь к подключению",
      "Prepare to join"
    ],
    [
      "Заранее установите или обновите",
      "Install or update"
    ],
    [
      "Яндекс Телемост",
      "Yandex Telemost"
    ],
    [
      ".",
      "in advance."
    ],
    [
      "Войдите в свой аккаунт Яндекса. Если аккаунта ещё нет — пожалуйста, зарегистрируйтесь.",
      "Please sign in to your Yandex account. If you do not have one yet, please register."
    ],
    [
      "Проверьте звук и интернет. Подключитесь за 10–15 минут до начала.",
      "Check your sound and internet connection and join 10–15 minutes before the start."
    ],
    [
      "С телефона откройте ссылку в приложении Телемост. С компьютера можно подключиться через приложение или поддерживаемый браузер. После перехода проверьте выбранные звук и микрофон.",
      "On your phone, open the link in the Telemost app. On a computer, use the app or a supported browser. Check the selected audio and microphone before joining."
    ],
    [
      "Открывайте событие через свою персональную страницу доступа. Вход в Яндекс не заменяет эту ссылку.",
      "Use your personal access page to open the event. Signing in to Yandex does not replace this link."
    ],
    [
      "Личный кабинет",
      "Your account"
    ],
    [
      "Не получается подключиться?",
      "Need help?"
    ],
    [
      "Связаться с нами",
      "Contact us"
    ],
    [
      "Включите JavaScript, чтобы проверить билет и открыть трансляцию.",
      "Enable JavaScript to verify your ticket and access the stream."
    ]
  ],
  "event-online": [
    [
      "Доступ к трансляции — AELITA PRODUCTION",
      "Stream access — AELITA PRODUCTION"
    ],
    [
      "Доступ к трансляции",
      "Stream access"
    ],
    [
      "Проверяем ваш билет…",
      "Checking your ticket…"
    ],
    [
      "Открыть Телемост",
      "Open Telemost"
    ],
    [
      "Проверить ещё раз",
      "Check again"
    ],
    [
      "Личный кабинет",
      "My account"
    ],
    [
      "Поддержка",
      "Support"
    ]
  ],
  "online-invitation": [
    [
      "Онлайн-пригласительный — AELITA PRODUCTION",
      "Online invitation — AELITA PRODUCTION"
    ],
    [
      "АЭЛИТА",
      "AELITA"
    ],
    [
      "ПРОДАКШЕН",
      "PRODUCTION"
    ],
    [
      "Онлайн-пригласительный",
      "Online invitation"
    ],
    [
      "Онлайн-пригласительный",
      "Online invitation"
    ],
    [
      "Персональный доступ к онлайн-событию АЭЛИТА ПРОДАКШЕН.",
      "Personal access to an AELITA PRODUCTION online event."
    ],
    [
      "Проверяем ваш доступ…",
      "Checking your access…"
    ],
    [
      "Открыть Телемост",
      "Open Telemost"
    ],
    [
      "Проверить ещё раз",
      "Check again"
    ],
    [
      "Подготовка к подключению",
      "Prepare to join"
    ],
    [
      "Подготовьтесь к подключению",
      "Prepare to join"
    ],
    [
      "Заранее установите или обновите",
      "Install or update"
    ],
    [
      "Яндекс Телемост",
      "Yandex Telemost"
    ],
    [
      ".",
      "in advance."
    ],
    [
      "Войдите в свой аккаунт Яндекса. Если аккаунта ещё нет — пожалуйста, зарегистрируйтесь.",
      "Please sign in to your Yandex account. If you do not have one yet, please register."
    ],
    [
      "Проверьте звук и интернет. Подключитесь за 10–15 минут до начала.",
      "Check your sound and internet connection and join 10–15 minutes before the start."
    ],
    [
      "С телефона откройте ссылку в приложении Телемост. С компьютера можно подключиться через приложение или поддерживаемый браузер. После перехода проверьте выбранные звук и микрофон.",
      "On your phone, open the link in the Telemost app. On a computer, use the app or a supported browser. Check the selected audio and microphone before joining."
    ],
    [
      "Открывайте событие через свою персональную страницу доступа. Вход в Яндекс не заменяет эту ссылку.",
      "Use your personal access page to open the event. Signing in to Yandex does not replace this link."
    ],
    [
      "Личный кабинет",
      "Your account"
    ],
    [
      "Не получается подключиться?",
      "Need help connecting?"
    ],
    [
      "Связаться с нами",
      "Contact us"
    ],
    [
      "Включите JavaScript, чтобы проверить пригласительный и открыть трансляцию.",
      "Enable JavaScript to verify your invitation and access the stream."
    ]
  ]
})[location.pathname.split('/').filter(Boolean).pop()] || [];
      const startNotice = ['Доступ подтверждён. Ссылка на встречу появится в момент начала.', 'Your access is confirmed. The meeting link will open at the start.'];
      chooser.addEventListener('click',function(){
        const previous = T;
        const ix = Number(en);
        en=!en;
        T=labels(en);
        document.documentElement.lang=en?'en':'ru';
        chooser.lang=en?'ru':'en';
        chooser.textContent=chooser.lang.toUpperCase();
        chooser.setAttribute('aria-label',en?'Русский':'English');
        const lookup = new Map(pairs.map(p=>[p[ix], p[1-ix]]));
        const text = s=>s.replace(/\S[\s\S]*\S|\S/u, m=>lookup.get(m.replace(/\s+/gu,' ')) ?? m);
        document.title=text(document.title);
        const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
        let n;
        while((n=walker.nextNode())) {
          if(!n.parentElement.closest('script,style,#stream-language,#stream-status,#stream-when,#stream-recovery')) n.data=text(n.data);
        }
        document.querySelectorAll('header [aria-label],main [aria-label]').forEach(x=>{
          if(x!==chooser)x.setAttribute('aria-label',text(x.getAttribute('aria-label')));
        });
        document.querySelectorAll('header a[href^="/"],main a[href^="/"]').forEach(a=>{
          if(a===link||a.closest('#stream-recovery')||a.getAttribute('href').startsWith('//'))return;
          a.pathname=(en?'/en':'')+a.pathname.replace(/^\/en\//,'/');
        });
        const k=Object.keys(previous).find(k=>status.textContent===previous[k]);
        if(k)status.textContent=T[k];
        else if(status.textContent===startNotice[ix])status.textContent=startNotice[1-ix];
        for(const node of controls.children){
          if(node.textContent===previous.recover)node.textContent=T.recover;
          else if(node.tagName==='A'){
            node.textContent=T.login;
            node.pathname=(en?'/en':'')+'/account/';
          }else node.textContent=node.textContent.replace(' · '+previous.item,' · '+T.item);
        }
        if(lastSchedule){
          schedule(lastSchedule);
          if (filmData) updateFilmCard(filmData);
          if(title&&lastSchedule.title)title.textContent=en?lastSchedule.titleEn||lastSchedule.title:lastSchedule.title;
        }
      });
    }
    if (explicit) check(); else recover();
    return {check:check,recover:recover};
  }
  window.AelitaOnlineGate = {start:start,telemost:telemost,accessToken:accessToken};
}());
