/* Presentation only. Authorization, status and the QR payload come from the existing ticket services. */
(function () {
  'use strict';
  const id = 'oderzhimost-2026-12-20', start = Date.parse('2026-12-20T17:00:00+03:00');
  const same = d => d && !d.canceled && !d.cancelled && !d.unavailable && !d.postponedFrom &&
    !d.transitionPending && !d.isTest && !d.refundedAt && !d.redeemedAt && !d.checkedInAt &&
    Date.parse(d.datetime || d.startsAt) === start && (!d.endsAt || Date.parse(d.endsAt) === start + 10800000) &&
    (!d.performanceId || d.performanceId === id) && (!d.eventRef || d.eventRef === 'tickets:' + id) &&
    (!d.ageRating || d.ageRating === '16+');
  // Older ticket-page replies omit performanceId. Read the event label in the
  // returned document for presentation only. Never sign, change or log a code.
  function matches(raw, invite) {
    try {
      const part = raw.split('.')[0].replace(/-/g,'+').replace(/_/g,'/');
      const data = JSON.parse(atob(part));
      return invite ? data.e === 'show-' + id : data.p === id;
    } catch (_) { return false; }
  }
  function remoteUrl(raw, guest) {
    const prefix = guest ? 'online-invitation' : 'event-online';
    try {
      const u = new URL(raw);
      return u.origin === 'https://aelita-production.ru' && !u.username && !u.password && !u.search &&
        ['/'+prefix+'/','/en/'+prefix+'/'].includes(u.pathname) &&
        /^#access=[A-Za-z0-9_-]{10,600}\.[A-Za-z0-9_-]{43}$/.test(u.hash) && matches(u.hash.slice(8), guest);
    } catch (_) { return false; }
  }
  function make(d, payload, en, guest, online, accessPage) {
    if (!same(d) || !payload || typeof window.qrcode !== 'function') return null;
    const qr = window.qrcode(0,'M');
    qr.addData(payload); qr.make();
    const host = document.createElement('div');
    host.className = 'ym-hide-content aelita-201226';
    host.style.cssText = 'display:block;width:100%;max-width:480px;margin:14px auto;min-width:0;text-align:left';
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      :host{container-type:inline-size;display:block;font:16px/1.3 Arial,sans-serif}
      *{box-sizing:border-box} article{font:400 16px/1.35 Arial,sans-serif;background:#fbf9f4;color:#131313;letter-spacing:normal;text-transform:none;text-align:left;overflow-wrap:anywhere}
      img{display:block;width:100%;height:auto;background:black;color:white}
      section{padding:5% 6.25% 4%} header,.when,.stub,footer{display:flex;align-items:baseline;justify-content:space-between;gap:3%}
      header{color:#b91d17;font-weight:bold;font-size:clamp(10px,2.4cqw,14px);letter-spacing:.07em;text-transform:uppercase}
      header b{white-space:nowrap;color:#151515;font-size:clamp(12px,3.2cqw,18px)}
      .when{font-size:clamp(17px,5.75cqw,30px);letter-spacing:-.04em;font-weight:700;line-height:1.15;margin:4% 0 2%}
      .when small{font-weight:400;font-size:58%;letter-spacing:0}
      i{display:block;font:italic clamp(14px,4.0cqw,22px)/1.2 Georgia,serif}
      .place{margin-top:5%;font-weight:700;font-size:clamp(15px,4cqw,22px)}
      .note,aside{color:#484846;font-size:clamp(12px,3.25cqw,16px)}
      .stub{margin-top:5%;border-top:1px dashed #bbb5a9;padding-top:5%;align-items:center;gap:4%}
      aside{flex:1;min-width:0;line-height:1.48}
      aside strong{display:block;color:#111;font-size:clamp(14px,4cqw,22px);margin-bottom:5%;line-height:1.16}
      .code{width:42%;min-width:116px;background:white;flex:none}
      svg{display:block;width:100%;height:auto;shape-rendering:crispEdges}
      .hint{margin-top:7%;color:#191918} .hint a{color:#9e211c;font-weight:bold}
      .follow{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:6px 12px;border-top:1px solid #d3cec4;margin:0 6.25%;padding:3.2% 0;font-size:clamp(12px,3cqw,15px);line-height:1.55;color:#403c37}
      .follow span{display:flex;flex-wrap:wrap;gap:4px 10px}
      .follow a{font-weight:bold;color:#191918;text-decoration:underline;text-decoration-color:#c5b9ae}
      .follow>a{color:#a52118;text-decoration-color:#e8ada6}
      footer{flex-wrap:wrap;font-size:clamp(11px,3cqw,15px);background:#f1efe9;color:#474645;padding:4% 6.25%;line-height:1.5}
      a{color:inherit;text-underline-offset:2px}
      @container(max-width:290px){.stub{flex-direction:column;align-items:stretch}.code{align-self:center;width:78%;margin:12px auto}.when{flex-wrap:wrap}}
      @media print{article{break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style>
    <article><img referrerpolicy="no-referrer" src="/assets/whiplash-201226.jpg" width="1280" height="596">
    <section><header><span></span><b></b></header>
    <div class="when"><span></span><span>17:00–20:00 <small></small></span></div>
    <i></i><div class="place"></div><div class="note"></div>
    <div class="stub"><aside></aside><div class="code" role="img"></div></div></section><div class="follow"></div><footer></footer></article>`;
    const get = s => root.querySelector(s);
    const tr = (ru,eng) => en ? eng : ru;
    const put = (parent,tag,value) => {const e=document.createElement(tag);e.textContent=value;parent.appendChild(e);return e;};
    get('img').alt = tr('Одержимость · АЭЛИТА ПРОДАКШЕН · 16+','Whiplash · AELITA PRODUCTION · 16+');
    get('header span').textContent = (guest?tr('Пригласительный билет','Invitation'):tr('Электронный билет','E-ticket'))+' · '+(online?tr('Онлайн','Online'):tr('В зал','In person'));
    const money = guest ? 0 : d.price;
    if (Number.isFinite(money) && money >= 0) get('header b').textContent = money.toLocaleString('ru-RU')+' ₽';
    get('.when span').innerHTML = tr('20 декабря','20 December')+' <small>2026</small>';
    get('.when span:last-child small').textContent=tr('МСК','MSK');
    get('i').textContent=tr('Киноразбор «Одержимость» с Катей Абдуловой','Whiplash · Film discussion with Katya Abdulova');
    get('.place').textContent=online?tr('Яндекс Телемост','Yandex Telemost'):tr('Калуга, ул. Билибина, 33','33 Bilibina St., Kaluga');
    get('.note').textContent=online?tr('Персональный доступ','Personal access'):tr('Лофт «Креативного бюро» · Свободная рассадка','Kreativnoye Byuro loft · General admission');
    const details=get('aside'), name=guest?d.name:d.holderName, number=guest?d.number:d.ticketNumber;
    if(name) put(details,'strong',name);
    if(number!=null) put(details,'div',(d.ticketSeries?tr('Серия ','Series ')+d.ticketSeries+' ':'')+tr('№ ','No. ')+number);
    if(d.orderNumber) put(details,'div',tr('Заказ № ','Order No. ')+d.orderNumber);
    if(guest && d.persons) put(details,'div',tr('Гостей: ','Guests: ')+d.persons);
    if(d.issuedAt && Number.isFinite(Date.parse(d.issuedAt)))put(details,'div',tr('Оформлен ','Issued ')+new Date(d.issuedAt).toLocaleDateString(en?'en-GB':'ru-RU',{timeZone:'Europe/Moscow'}));
    const hint=put(details,'div','');hint.className='hint';
    if(online && !accessPage){
      const a=put(hint,'a',tr('Открыть доступ','Open access'));a.href=payload;a.rel='noreferrer noopener';
    }else hint.textContent=online?tr('Не передавайте QR-код другим.','Keep your QR code private.'):tr('Покажите QR-код на входе.','Show the QR code at the door.');
    get('.code').setAttribute('aria-label',online?tr('QR-код онлайн-доступа','Personal access QR'):tr('QR-код для входа','Admission QR'));
    get('.code').innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});
    const follow=get('.follow'), socials=put(follow,'span','');
    put(socials,'span',tr('Подписывайтесь на нас','Follow us'));
    function social(name,url,tag){
      const a=put(socials,'a',name);
      a.target='_blank';a.rel='noopener noreferrer';
      a.href=url+'?utm_source=aelita&utm_medium=ticket&utm_campaign=oderzhimost_20261220&utm_content='+
        [guest?'guest':'paid',online?'online':'offline',tag].join('_');
    }
    social(tr('ВКонтакте','VK'),'https://vk.com/aelita_production','vk');
    social('Telegram','https://t.me/aelita_production','telegram');
    put(follow,'a',tr('Делитесь отзывами','Share feedback')).href='mailto:aelita.production@yandex.ru?subject='+
      encodeURIComponent(tr('Отзыв о киноразборе «Одержимость»','Feedback on Whiplash'));
    const foot=get('footer');put(foot,'span',tr('ООО «АЭЛИТА ПРОДАКШЕН»','AELITA PRODUCTION LLC'));
    const support=put(foot,'a',tr('Поддержка','Help'));support.href='mailto:aelita.production@yandex.ru';
    return host;
  }
  function paid(d,en) {
    if(!same(d))return null;
    if(d.status==='valid' && d.attendanceMode!=='online' && matches(d.qrToken,false))
      return make(d,d.qrToken,en,false,false,false);
    if(d.status==='online' && remoteUrl(d.accessUrl,false))return make(d,d.accessUrl,en,false,true,false);
    return null;
  }
  function invite(d,en) {
    if(!same(d)||d.status!=='active'||d.visited||d.performanceId!==id||d.eventId!=='show-'+id||d.attendanceMode!=='offline'||!matches(d.qrToken,true))return null;
    return make(d,d.qrToken,en,true,false,false);
  }
  function stream(d,token,guest,en) {
    if(!same(d)||d.eventRef!=='tickets:'+id||!['scheduled','preparing','ready'].includes(d.state))return null;
    const url='https://aelita-production.ru/'+(en?'en/':'')+(guest?'online-invitation/':'event-online/')+'#access='+token;
    if(!remoteUrl(url,guest))return null;
    const ticket=make(Object.assign({},d,{ticketNumber:guest?null:d.document}),url,en,guest,true,true);
    if(!ticket)return null;
    const view=document.createElement('details'), summary=document.createElement('summary');
    view.className='ym-hide-content';view.style.cssText='margin:18px auto;max-width:480px;text-align:left';
    summary.textContent=en?'View ticket with a private QR code':'Показать билет с персональным QR-кодом';
    summary.style.cssText='cursor:pointer;text-decoration:underline;text-underline-offset:3px';
    view.append(summary,ticket);return view;
  }
  const safe = fn => function () { try {return fn.apply(null,arguments);} catch (_) {return null;} };
  window.AelitaFilm201226=Object.freeze({paid:safe(paid),invite:safe(invite),stream:safe(stream),remoteUrl:safe(remoteUrl),matchesOrder:d=>same(d)&&d.performanceId===id});
}());
