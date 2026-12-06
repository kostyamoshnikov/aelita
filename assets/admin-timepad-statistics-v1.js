(function (root) {
  'use strict';

  const marker = 'aelita.timepad-report/v1';
  const keys = ['orders','tickets','scanned','ordersWithoutTickets'];
  const malformed = 'Ответ Timepad не удалось сверить. Повторите обновление.';
  const number = new Intl.NumberFormat('ru-RU');
  const print = amount => number.format(amount);
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const moscowDay = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'});
  const showTime = new Intl.DateTimeFormat('ru-RU',{
    timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',
  });
  const displayDay = value => value.split('-').reverse().join('.');
  function pause(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal.aborted) return reject(signal.reason);
      const abort = () => { clearTimeout(timer); reject(signal.reason); };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort',abort);
        resolve();
      },ms);
      signal.addEventListener('abort',abort,{once:true});
    });
  }

  function verify(ok) {
    if (!ok) throw Error(malformed);
  }

  async function report(request, from, to, putStatus) {
    const events = [];
    const ids = new Set();
    let scope, total = null, skip = 0;
    do {
      putStatus('Загружаем события Timepad. Получено '+print(events.length)+'.');
      const page = await request('timepad_events',{from,to,skip,total});
      verify(page.from === from && page.to === to && count(page.total) &&
        (total === null || total === page.total) && Array.isArray(page.events) &&
        ['public','organizer'].includes(page.scope) && (!scope || scope === page.scope));
      total = page.total;
      scope = page.scope;
      for (const event of page.events) {
        verify(typeof event.id === 'string' && /^[1-9]\d{0,11}$/.test(event.id) && !ids.has(event.id) &&
          typeof event.name === 'string' && typeof event.start === 'string' && Number.isFinite(Date.parse(event.start)));
        ids.add(event.id);
        events.push(event);
      }
      verify(events.length <= total && (page.next === null
        ? events.length === total : page.next === events.length && page.next > skip && page.next < total));
      skip = page.next;
    } while (skip !== null);

    const sessions = [];
    for (const event of events) {
      putStatus('Сверяем заказы по событию '+print(sessions.length+1)+' из '+print(events.length)+'.');
      let seen = 0;
      let next = 0;
      let expected = null;
      const stats = {orders:0,tickets:0,scanned:0,ordersWithoutTickets:0};
      const statuses = new Map();
      do {
        const page = await request('timepad_orders_page',{event_id:event.id,skip:next,total:expected});
        verify(page.eventId === event.id && count(page.total) && (expected === null || expected === page.total) &&
          keys.every(key => count(page[key])) && Array.isArray(page.statuses) &&
          page.ordersWithoutTickets <= page.orders && page.scanned <= page.tickets);
        const used = new Set();
        let statusCount = 0;
        for (const row of page.statuses) {
          verify(typeof row.code === 'string' && !used.has(row.code) && typeof row.title === 'string' && count(row.count));
          used.add(row.code);
          const bucket = statuses.get(row.code) || {title:row.title,count:0};
          bucket.count += row.count;
          statusCount += row.count;
          statuses.set(row.code,bucket);
        }
        verify(statusCount === page.orders);
        expected = page.total;
        seen += page.orders;
        verify(seen <= expected && (page.next === null ? seen === expected : page.next === seen && page.next > next && seen < expected));
        for (const key of keys) stats[key] += page[key];
        next = page.next;
      } while (next !== null);
      sessions.push({...event,...stats,statuses});
    }
    sessions.sort((a,b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name,'ru'));
    return {from,to,scope,sessions};
  }

  function view(result) {
    const totals = Object.fromEntries(keys.map(key => [key,result.sessions.reduce((n,event) => n+event[key],0)]));
    const rows = result.sessions.map(row => ({
      name:row.name,
      time:showTime.format(new Date(row.start)),
      orders:print(row.orders),
      tickets:row.ordersWithoutTickets ? print(row.tickets)+' (частично)' : print(row.tickets),
      scanned:print(row.scanned),
      statuses:[...row.statuses.values()].map(item => item.title+' · '+print(item.count)).join(', ') || '—',
    }));
    const escape = root.escapeHtml;
    const code = [
      ['События',result.sessions.length], ['Заказы',totals.orders],
      ['Билеты в ответе API',totals.tickets], ['Билеты с отметкой входа',totals.scanned],
    ].map(([label,value]) => '<div class="stat-box"><span>'+escape(label)+'</span><strong>'+
      escape(typeof value === 'number' ? print(value) : value)+'</strong></div>').join('');
    const visibility = result.scope === 'public' ? 'Публичные события' : 'Публичные, скрытые и доступные по ссылке';
    return '<p class="statistics-period">'+escape(displayDay(result.from)+' — '+displayDay(result.to)+' · МСК · '+visibility)+'</p>'+
      '<div class="statistics-tiles">'+code+'</div>'+
      (totals.ordersWithoutTickets ? '<p class="scope-label">Заказы без списка билетов в API · '+print(totals.ordersWithoutTickets)+'</p>' : '')+
      '<p class="scope-label">Источник — заказы API. Для сверки отказов по билетам используйте выгрузку «Участники».</p>'+
      (root.statisticsTable('Timepad по событиям',rows,[['name','Событие'],['time','Дата · МСК'],['orders','Заказы'],
        ['tickets','Билеты'],['scanned','Отметки входа'],['statuses','Статусы заказов']],false) ||
        '<p class="scope-label">За период нет событий в выбранной организации.</p>');
  }

  function mount() {
    const panel = document.getElementById('timepadLiveStatistics');
    if (!panel) return null;
    const from = panel.querySelector('[data-timepad-from]');
    const to = panel.querySelector('[data-timepad-to]');
    const start = panel.querySelector('[data-timepad-fetch]');
    const stop = panel.querySelector('[data-timepad-stop]');
    const status = panel.querySelector('[data-timepad-status]');
    const output = panel.querySelector('[data-timepad-output]');
    let active = '', running = null;
    const today = moscowDay.format(new Date());
    to.value = today;
    from.value = new Date(Date.parse(today+'T00:00:00Z')-89*86400000).toISOString().slice(0,10);

    function busy(on) {
      start.disabled = !active || on;
      stop.hidden = !on;
      from.disabled = to.disabled = on;
    }
    function reset() {
      active = '';
      running?.abort();
      running = null;
      busy(false);
      status.textContent = '';
      output.replaceChildren();
    }
    function load() {
      const token = root.getToken();
      if (active === token) return;
      reset();
      active = token;
      busy(false);
    }
    stop.addEventListener('click',() => running?.abort());
    start.addEventListener('click',async () => {
      if (!active || active !== root.getToken() || running) return;
      if (!from.value || !to.value || from.value > to.value || Date.parse(to.value)-Date.parse(from.value) > 365*86400000) {
        status.textContent = 'Выберите период до 366 дней включительно.';
        return;
      }
      if (!root.ADMIN_ORDERS_URL) {
        status.textContent = 'Адрес серверной части пока недоступен.';
        return;
      }
      const task = new AbortController();
      running = task;
      busy(true);
      let nextAt = 0;
      try {
        const access = active;
        const request = async (which, params) => {
          await pause(Math.max(0,nextAt-Date.now()),task.signal);
          if (task.signal.aborted || access !== root.getToken()) throw Error('Обновление остановлено.');

          // The extra filter keeps the older orders handler from returning its full list.
          const query = new URLSearchParams({view:which,performance_id:'__timepad_aggregate_report__'});
          for (const [key,value] of Object.entries(params)) if (value != null) query.set(key,String(value));
          const result = await fetch(root.ADMIN_ORDERS_URL+'?'+query,{
            headers:{Authorization:'Bearer '+access},signal:task.signal,cache:'no-store',
          });
          // An order page uses two Timepad requests. Space calls after each response.
          nextAt = Date.now()+2100;
          const data = await result.json().catch(() => null);
          if (!result.ok) {
            const message = typeof data?.error === 'string' && data.error.startsWith('timepad_') && data.message;
            throw Error(message || (result.status === 401
              ? 'Сеанс завершён. Войдите в админку повторно.'
              : 'Сервер сводки временно недоступен. Повторите обновление.'));
          }
          if (data?.source !== marker) throw Error('В действующей серверной версии ещё нет сводки Timepad.');
          return data;
        };
        const result = await report(request,from.value,to.value,text => { if (running === task) status.textContent = text; });
        if (running === task && !task.signal.aborted && access === root.getToken()) {
          output.innerHTML = view(result);
          status.textContent = 'Сводка обновлена. Событий '+print(result.sessions.length)+'.';
        }
      } catch (error) {
        if (running === task && active === root.getToken()) {
          const previous = output.firstChild ? ' Показана предыдущая сводка.' : '';
          status.textContent = (task.signal.aborted ? 'Обновление остановлено.' : error.message) + previous;
        }
      } finally {
        if (running === task) {
          running = null;
          busy(false);
        }
      }
    });
    return {load,reset};
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {report};
    return;
  }
  let panel;
  root.AelitaTimepadStatistics = {
    load() { (panel ||= mount())?.load(); },
    reset() { panel?.reset(); },
  };
})(typeof window === 'undefined' ? globalThis : window);
