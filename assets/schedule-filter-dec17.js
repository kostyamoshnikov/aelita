/* Only present filters that separate the events still on sale or on display. */
(function () {
  'use strict';
  const strip = document.querySelector('[data-schedule-filters]');
  if (!strip) return;
  const area = strip.closest('section') || document;
  const en = document.documentElement.lang === 'en';
  const selector = '.tk-card,.event[data-city],[data-master-event][data-city],[data-announcement-event][data-city]';
  let choice = '', previous = '';
  function online(card) {
    return card.dataset.online === 'true' || card.dataset.city === 'online' ||
      !!card.querySelector('[data-attendance="online"],[href*="attendance=online"]') ||
      /онлайн|online/i.test(card.querySelector('.tk-formats')?.textContent || '');
  }
  function matches(card) {
    if (!choice) return true;
    return choice === 'online' ? online(card) : card.dataset.city === choice;
  }
  function refresh() {
    const cards = Array.from(area.querySelectorAll(selector));
    const visible = cards.filter(el => !el.hidden && !el.classList.contains('fest-gone'));
    const labels = new Map([['', en ? 'All' : 'Все']]);
    for (const card of visible) {
      const city = card.dataset.city;
      if (!city || city === 'online' || visible.every(c => c.dataset.city === city)) continue;
      const label = card.dataset.masterCity || card.dataset.cityName || ({
        kaluga: en ? 'Kaluga' : 'Калуга', spb: en ? 'Saint Petersburg' : 'Санкт-Петербург',
        osk: en ? 'Stary Oskol' : 'Старый Оскол', moscow: en ? 'Moscow' : 'Москва'
      })[city] || card.querySelector('.tk-city')?.textContent.trim();
      if (label) labels.set(city, label);
    }
    if (visible.some(online) && !visible.every(online)) labels.set('online', en ? 'Online' : 'Онлайн');
    if (!labels.has(choice)) choice = '';
    strip.hidden = visible.length < 2 || labels.size < 2;
    const signature = JSON.stringify([...labels]);
    if (signature !== previous) {
      previous = signature;
      strip.replaceChildren(...Array.from(labels, ([key, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'filter-btn';
        button.dataset.filter = key;
        button.textContent = label;
        return button;
      }));
      strip.dispatchEvent(new Event('scroll'));
    }
    for (const b of strip.querySelectorAll('[data-filter]')) {
      const active = b.dataset.filter === choice;
      b.classList.toggle('active',active);
      b.setAttribute('aria-pressed',String(active));
    }
    for (const card of cards) card.toggleAttribute('data-schedule-filtered',!matches(card));
  }
  strip.addEventListener('click',e=>{
    const b=e.target.closest('[data-filter]');
    if (b) { choice=b.dataset.filter; refresh(); }
  });
  const watch = new MutationObserver(records=>{
    if(records.some(r=> !strip.contains(r.target) &&
      (r.type === 'childList' || r.target.matches(selector)))) refresh();
  });
  watch.observe(area,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','data-city','data-online','data-master-city']});
  window.addEventListener('pageshow',refresh);
  refresh();
})();
