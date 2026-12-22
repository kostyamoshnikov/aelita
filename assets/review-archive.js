(() => {
  'use strict';
  const page = document.querySelector('.rv-page');
  if (!page) return;
  const en = document.documentElement.lang === 'en';
  const t = (ru,eng) => en ? eng : ru;
  const tools = page.querySelector('.rv-tools');
  const input = tools.querySelector('input');
  const reset = tools.querySelector('.rv-reset');
  const buttons = Array.from(tools.querySelectorAll('[data-filter]'));
  const sections = Array.from(page.querySelectorAll('.rv-section'));
  const records = Array.from(page.querySelectorAll('[data-kind]'));
  const nav = Array.from(page.querySelectorAll('.rv-index a'));
  const native = page.querySelector('.rv-native');
  const clean = s => s.toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const index = records.map(el => {
    const section = el.closest('section');
    const copy = el.cloneNode(true);
    copy.querySelectorAll('.rv-perma').forEach(a => a.remove());
    const sources = Array.from(copy.querySelectorAll('a[href^="https"]')).map(a => a.hostname==='t.me' ? 'Telegram Телеграм '+a.pathname : a.hostname);
    return clean([section.querySelector('h2').textContent, copy.textContent, ...sources].join(' '));
  });
  let active = 'all';
  function draw(){
    const terms = clean(input.value).split(/\s+/).filter(Boolean);
    let count = 0;
    records.forEach((node,i) => {
      node.hidden = (active !== 'all' && node.dataset.kind !== active) || !terms.every(w => index[i].includes(w));
      if (!node.hidden) count++;
    });
    buttons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.filter===active)));
    sections.forEach(section => {
      section.querySelectorAll('aside').forEach(el => {el.hidden = !el.querySelector('[data-kind]:not([hidden])');});
      section.hidden = !section.querySelector('[data-kind]:not([hidden])');
      const children = Array.from(section.lastElementChild.children);
      const first = children.find(el => !el.hidden);
      children.forEach(el => el.classList.toggle('rv-first',first===el));
    });
    native.hidden = active !== 'all' && active !== 'audience' || terms.length>0;
    nav.forEach(link => { link.parentElement.hidden = document.getElementById(link.hash.slice(1)).hidden; });
    reset.hidden = !input.value && active === 'all';
    tools.querySelector('.rv-result').textContent = count
      ? t('В подборке ','Showing ') + count + t(' из ',' of ') + records.length
      : t('Совпадений нет. Попробуйте фамилию или другое название.','No matches. Try a surname or another title.');
  }
  function change(kind){
    active=kind;
    if (location.hash) {
      try {history.replaceState(null,'',location.pathname+location.search);} catch (_) {}
    }
    draw();
  }
  function follow(){
    if (!location.hash) return;
    let id;
    try {id=decodeURIComponent(location.hash.slice(1));} catch (_) {return;}
    const target = document.getElementById(id);
    if (!target || !page.contains(target)) return;
    if (target.closest('[hidden]') || target===page) {
      input.value='';
      active='all';
      draw();
    }
    if (target === native) native.open=true;
    requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
  }
  buttons.forEach(b => b.addEventListener('click',() => change(b.dataset.filter)));
  input.addEventListener('input',() => change(active));
  reset.addEventListener('click',() => {input.value='';change('all');input.focus({preventScroll:true});});
  window.addEventListener('hashchange',follow);
  // Only public entries. Keep the same author display and restrictions as on each project.
  const list = Array.from(native.querySelectorAll('li[data-native]'));
  const status = native.querySelector('[role=status]');
  let busy = false;
  function paint(row,review){
    const text = review.text.trim();
    const card = document.createElement('article');
    const add = (parent,tag,value) => {
      const el = document.createElement(tag);
      el.textContent = value;
      parent.appendChild(el);
      return el;
    };
    if (text.length>260) {
      const preview = text.slice(0,237).replace(/\s+\S*$/,'')+'…';
      const p=add(card,'p',preview);
      const more=add(card,'details','');
      const label=add(more,'summary',t('Читать целиком','Read more'));
      more.addEventListener('toggle',() => {
        p.textContent = more.open ? text : preview;
        label.textContent = more.open ? t('Свернуть','Show less') : t('Читать целиком','Read more');
      });
    } else add(card,'p',text);
    const rating=Number(review.rating);
    add(card,'p',[review.name || t('Зритель','Audience member'),review.date, rating>=1 && rating<=5 ? rating+'/5' : ''].filter(Boolean).join(' · '));
    if (review.no_quote) add(card,'p',t('Автор разрешил публикацию только на этом сайте','The author permits publication only on this website.'));
    row.appendChild(card);
  }
  async function loadNative(){
    if (!native.open || busy) return;
    const queue = list.filter(li=>!li.dataset.loaded);
    if (!queue.length) return;
    busy=true;
    status.textContent=t('Загружаем опубликованные отзывы…','Loading published reviews…');
    async function worker(){
      while (queue.length) {
        const li = queue.shift();
        const ctrl = new AbortController();
        const stop = setTimeout(()=>ctrl.abort(),11500);
        try {
          const resp=await fetch('https://api.aelita-production.ru/reviews?slug='+encodeURIComponent(li.dataset.native),{signal:ctrl.signal,credentials:'omit'});
          if (!resp.ok) throw new Error();
          const data=await resp.json();
          if (!Array.isArray(data.reviews)) throw new Error();
          const rows=data.reviews.filter(r=>r && typeof r.text==='string' && r.text.trim() && r.published!==false);
          const fragment=document.createDocumentFragment();
          rows.forEach(r=>paint(fragment,r));
          li.appendChild(fragment);
          li.dataset.loaded='1';
          li.hidden=!rows.length;li.removeAttribute('data-failed');
        } catch (_) {li.hidden=false;li.dataset.failed='1';}
        finally {clearTimeout(stop);}
      }
    }
    try {
      await Promise.all([worker(),worker(),worker()]);
      const count = native.querySelectorAll('article').length;
      const missing = list.filter(li=>!li.dataset.loaded);
      const errors = missing.length>0;
      status.textContent=errors ? t('Не удалось загрузить отзывы для ' + missing.length + ' из ' + list.length + ' проектов. Можно открыть страницы по ссылкам ниже.','Reviews could not be loaded for '+missing.length+' of '+list.length+' projects. Use the project links below.') :
        count ? t('Опубликовано на сайте — ','Published on this site — ')+count : t('В загруженных подборках пока нет опубликованных отзывов. Оставить отзыв можно на странице проекта.','No published reviews were returned. Leave a review on a project page.');
      if (!count && !errors) list.forEach(li=>{li.hidden=false;});
    } finally {busy=false;}
  }
  native.addEventListener('toggle',loadNative);
  draw();
  tools.hidden=false;
  follow();
})();
