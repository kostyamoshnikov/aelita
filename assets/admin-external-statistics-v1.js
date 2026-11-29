(function (root) {
  'use strict';

  const schema = 'aelita.analytics-snapshot/v1';
  const storageKey = 'admin:external-statistics:v1';
  const sizeLimit = 512 * 1024;
  const countKeys = ['orders','ticketRows','free','refusals','ticketsInOrders','attendanceMarked'];
  const attribution = {source:'Источники трафика',channel:'Каналы регистрации',campaign:'Кампании'};
  const number = new Intl.NumberFormat('ru-RU');
  const percent = new Intl.NumberFormat('ru-RU',{style:'percent',maximumFractionDigits:2});
  const day = value => value.split('-').reverse().join('.');
  const dayTime = value => day(value.slice(0,10)) + ' ' + value.slice(11);
  const display = (value, formatter = number) => value == null ? '—' : formatter.format(value);

  function requireValue(ok) {
    if (!ok) throw new Error('Ожидается JSON со сводной статистикой Аэлиты. Проверьте формат файла.');
  }
  function keys(row, list) {
    requireValue(row && typeof row === 'object' && !Array.isArray(row) &&
      Object.keys(row).length === list.length && list.every(k => Object.hasOwn(row,k)));
  }
  function each(rows, limit, check) {
    requireValue(Array.isArray(rows) && rows.length <= limit);
    rows.forEach(check);
  }
  function count(value) {
    requireValue(Number.isSafeInteger(value) && value >= 0 && value <= 1e12);
  }
  function optional(value, max) {
    requireValue(value === null || (typeof value === 'number' && value >= 0 && value <= max));
  }
  function text(value) {
    requireValue(typeof value === 'string' && value.trim() && value.length <= 240 &&
      !/[@<>]|https?:\/\/|(?:\+?\d[\s().-]*){10,}/i.test(value));
  }
  function date(value) {
    requireValue(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value));
    const parsed = new Date(value + 'T00:00:00Z');
    requireValue(!Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0,10) === value);
  }
  function unique(rows, key) {
    requireValue(new Set(rows.map(key)).size === rows.length);
  }
  function sum(rows, key) {
    return rows.reduce((total,row) => total + row[key],0);
  }

  function checkBreakdown(report) {
    keys(report,['receivedRows','availableRows','visits','rows']);
    for (const field of ['receivedRows','availableRows','visits']) count(report[field]);
    requireValue(report.receivedRows <= report.availableRows);
    each(report.rows,100,row => {
      keys(row,['name','visits']);
      text(row.name);
      count(row.visits);
    });
    unique(report.rows,row => row.name);
    requireValue(sum(report.rows,'visits') === report.visits);
  }
  function checkCounter(counter) {
    keys(counter,['id','name','address','from','to','firstVisit','lastVisit','totals','months','sources','devices','goals']);
    requireValue(typeof counter.id === 'string' && /^\d{1,12}$/.test(counter.id));
    text(counter.name);
    text(counter.address);
    date(counter.from);
    date(counter.to);
    requireValue(counter.from <= counter.to);
    for (const field of ['firstVisit','lastVisit']) {
      if (counter[field] !== null) {
        date(counter[field]);
        requireValue(counter[field] >= counter.from && counter[field] <= counter.to);
      }
    }
    requireValue(counter.firstVisit === null || counter.lastVisit === null || counter.firstVisit <= counter.lastVisit);
    keys(counter.totals,['visits','visitors','views','bounce','depth','seconds']);
    for (const field of ['visits','visitors','views']) count(counter.totals[field]);
    optional(counter.totals.bounce,1);
    optional(counter.totals.depth,1e6);
    optional(counter.totals.seconds,1e9);
    each(counter.months,180,row => {
      keys(row,['month','visits','views']);
      requireValue(typeof row.month === 'string');
      date(row.month + '-01');
      requireValue(row.month >= counter.from.slice(0,7) && row.month <= counter.to.slice(0,7));
      count(row.visits);
      count(row.views);
    });
    unique(counter.months,row => row.month);
    for (const field of ['visits','views']) requireValue(sum(counter.months,field) === counter.totals[field]);
    checkBreakdown(counter.sources);
    checkBreakdown(counter.devices);
    each(counter.goals,400,row => {
      keys(row,['id','name','conversion','targetVisits','reaches']);
      requireValue(typeof row.id === 'string' && /^\d{1,12}$/.test(row.id));
      text(row.name);
      optional(row.conversion,1);
      for (const field of ['targetVisits','reaches']) if (row[field] !== null) count(row[field]);
    });
    unique(counter.goals,row => row.id);
  }

  function checkTimepad(report) {
    keys(report,['sessions','traffic','orderDays','missing']);
    each(report.sessions,800,row => {
      keys(row,['start','name',...countKeys,'arrived','complete']);
      requireValue(typeof row.start === 'string' && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.start));
      date(row.start.slice(0,10));
      text(row.name);
      for (const field of countKeys) count(row[field]);
      requireValue(row.free + row.refusals <= row.ticketRows && row.attendanceMarked <= row.ticketRows);
      if (row.arrived !== null) {
        count(row.arrived);
        requireValue(row.arrived <= row.attendanceMarked && row.attendanceMarked > 0);
      }
      requireValue(typeof row.complete === 'boolean');
    });
    unique(report.sessions,row => row.start + '\n' + row.name);
    each(report.traffic,800,row => {
      keys(row,['kind','name','ticketRows','orders']);
      requireValue(Object.hasOwn(attribution,row.kind));
      text(row.name);
      count(row.ticketRows);
      count(row.orders);
    });
    unique(report.traffic,row => row.kind + '\n' + row.name);
    for (const kind of Object.keys(attribution)) {
      const segment = report.traffic.filter(row => row.kind === kind);
      if (segment.length) for (const field of ['ticketRows','orders']) {
        requireValue(sum(segment,field) === sum(report.sessions,field));
      }
    }
    each(report.orderDays,2000,row => {
      keys(row,['day','orders']);
      date(row.day);
      count(row.orders);
    });
    unique(report.orderDays,row => row.day);
    requireValue(sum(report.orderDays,'orders') === sum(report.sessions,'orders'));
    each(report.missing,800,row => {
      keys(row,['name','days','status']);
      text(row.name);
      text(row.status);
      each(row.days,200,date);
    });
  }

  function validate(value) {
    keys(value,['schema','exportedOn','metrika','timepad']);
    requireValue(value.schema === schema);
    date(value.exportedOn);
    each(value.metrika,20,checkCounter);
    unique(value.metrika,row => row.id);
    checkTimepad(value.timepad);
    requireValue(value.metrika.length || value.timepad.sessions.length || value.timepad.missing.length);
    return value;
  }

  function metrikaDetails(snapshot, counter) {
    const v = counter.totals;
    const cards = [
      ['Визиты',display(v.visits)], ['Уникальные посетители',display(v.visitors)],
      ['Просмотры',display(v.views)], ['Отказы в Метрике',display(v.bounce,percent)],
      ['Страниц за визит',display(v.depth)], ['Среднее время на сайте',v.seconds == null ? '—' : display(v.seconds)+' с'],
    ];
    const counters = snapshot.metrika.map(item => ({
      name:item.name, period:day(item.from)+' — '+day(item.to),
      visits:display(item.totals.visits), visitors:display(item.totals.visitors), views:display(item.totals.views),
    }));
    const months = counter.months.map(row => ({
      date:row.month.split('-').reverse().join('.'), visits:display(row.visits), views:display(row.views),
    }));
    function breakdown(name, report) {
      const coverage = report.receivedRows < report.availableRows
        ? 'В выгрузке ' + display(report.receivedRows) + ' из ' + display(report.availableRows) + ' строк.'
        : '';
      return [
        name,
        report.rows.map(row => ({
          name:row.name, visits:display(row.visits), share:report.visits ? display(row.visits/report.visits,percent) : '—',
        })),
        [['name','Группа'],['visits','Визиты'],['share','Доля в выгрузке']],
        'В этом срезе ' + display(report.visits) + ' визитов. ' + coverage,
      ];
    }
    const goals = counter.goals.map(row => ({
      name:row.name+' · '+row.id,
      targetVisits:display(row.targetVisits), reaches:display(row.reaches), conversion:display(row.conversion,percent),
    }));
    return {
      period: counter.address+' · '+day(counter.from)+' — '+day(counter.to),
      cards,
      notes: ['Уникальные посетители рассчитаны Метрикой за период по выбранному счётчику.'],
      tables: [
        ['Все счётчики',counters,[['name','Счётчик'],['period','Период'],['visits','Визиты'],['visitors','Посетители'],['views','Просмотры']]],
        ['Динамика по месяцам',months,[['date','Месяц'],['visits','Визиты'],['views','Просмотры']]],
        breakdown('Источники трафика',counter.sources),
        breakdown('Устройства',counter.devices),
        ['Цели и конверсии',goals,[['name','Цель'],['targetVisits','Целевые визиты'],['reaches','Достижения'],['conversion','Конверсия']],
          'Прочерк означает, что Метрика не дала значение для этой цели.'],
      ],
    };
  }

  function timepadDetails(report) {
    const {sessions,traffic,orderDays,missing} = report;
    const totals = Object.fromEntries(countKeys.map(key => [key,sum(sessions,key)]));
    const dateRange = sessions.map(row => row.start.slice(0,10)).sort();
    const period = dateRange.length ? 'Даты сеансов '+day(dateRange.at(0))+' — '+day(dateRange.at(-1)) : 'Даты сеансов неизвестны';
    const notes = [
      'Заказы взяты из выгрузки «Заказы». Статусы и строки билетов — из выгрузки «Участники».',
      totals.attendanceMarked
        ? 'Приход отмечен у '+display(totals.attendanceMarked)+' записей из '+display(totals.ticketRows)+'.'
        : 'Отметок о приходе в выгрузке нет. Фактическая посещаемость неизвестна.',
    ];
    const tables = [
      ['По сеансам',sessions.map(r => ({
        name:r.name, time:dayTime(r.start), orders:display(r.orders), ticketRows:display(r.ticketRows),
        free:display(r.free), refusals:display(r.refusals), ticketsInOrders:display(r.ticketsInOrders),
        arrived:display(r.arrived), coverage:r.complete ? 'Обе выгрузки' : 'Частичный комплект',
      })),[['name','Событие'],['time','Сеанс · МСК'],['orders','Заказы'],['ticketRows','Записи билетов'],
        ['free','Бесплатно'],['refusals','Отказы'],['ticketsInOrders','Билеты в заказах'],['arrived','Пришли по отметкам'],['coverage','Комплект']]],
      ...Object.entries(attribution).map(([kind,name]) => [name,
        traffic.filter(row => row.kind === kind).map(row => ({
          name:row.name, ticketRows:display(row.ticketRows), orders:display(row.orders),
          share:totals.orders ? display(row.orders/totals.orders,percent) : '—',
        })),[['name','Группа'],['ticketRows','Записи билетов'],['orders','Заказы'],['share','Доля заказов']],
        'Источник, канал и кампания — три поля одной записи.']),
      ['Динамика заказов',orderDays.map(r => ({day:day(r.day),orders:display(r.orders)})),
        [['day','Дата регистрации'],['orders','Заказы']]],
      ['Охват событий',missing.map(r => ({name:r.name,dates:r.days.map(day).join(', ')||'Не указаны',status:r.status})),
        [['name','Событие'],['dates','Ожидаемые даты'],['status','Выгрузка']],
        'Позиции из общего списка Timepad, по которым нужен полный комплект.'],
    ];
    return {
      period, notes, tables,
      cards: [
        ['Сеансы',display(sessions.length)], ['Заказы',display(totals.orders)], ['Записи билетов',display(totals.ticketRows)],
        ['Бесплатно',display(totals.free)], ['Отказы',display(totals.refusals)], ['Билеты в заказах',display(totals.ticketsInOrders)],
        ['Позиций без полного комплекта',display(missing.length)],
      ],
    };
  }

  function mount() {
    const host = document.getElementById('externalStatistics');
    if (!host) return null;
    const file = host.querySelector('[data-external-file]');
    const status = host.querySelector('[data-external-status]');
    const filters = host.querySelector('[data-external-filters]');
    const provider = host.querySelector('[data-external-provider]');
    const select = host.querySelector('[data-external-counter]');
    const body = host.querySelector('[data-external-report]');
    const upload = host.querySelector('[data-external-import]');
    const remove = host.querySelector('[data-external-remove]');
    let token = '', actor = '', snapshot = null, importJob = 0;
    const escape = root.escapeHtml;

    function paint() {
      filters.hidden = !snapshot;
      remove.hidden = !snapshot;
      body.replaceChildren();
      if (!snapshot) return;
      const metrika = provider.value === 'metrika' && snapshot.metrika.length;
      select.closest('label').hidden = !metrika;
      const selected = snapshot.metrika.find(row => row.id === select.value) || snapshot.metrika[0];
      const report = metrika ? metrikaDetails(snapshot,selected) : timepadDetails(snapshot.timepad);
      body.innerHTML = '<p class="statistics-period">'+escape(report.period)+'</p>' +
        '<div class="statistics-tiles">'+report.cards.map(([label,value]) =>
          '<div class="stat-box"><span>'+escape(label)+'</span><strong>'+escape(value)+'</strong></div>').join('')+'</div>' +
        report.notes.map(note => '<p class="scope-label">'+escape(note)+'</p>').join('') +
        report.tables.map(([title,rows,columns,note]) =>
          '<details class="external-statistics-table"><summary>'+escape(title)+'</summary>' +
          (note ? '<p class="scope-label">'+escape(note)+'</p>' : '') +
          (root.statisticsTable(title,rows,columns,false) || '<p class="scope-label">Нет строк в выгрузке.</p>') +
          '</details>').join('');
    }
    function setSnapshot(value, saved = false) {
      snapshot = value;
      select.replaceChildren(...(value?.metrika || []).map(row => new Option(row.name,row.id)));
      provider.querySelector('option[value="metrika"]').disabled = !value?.metrika.length;
      provider.value = value?.metrika.length ? 'metrika' : 'timepad';
      status.textContent = !value ? 'Выберите JSON из папки «Данные» в архиве обновления.' :
        'Снимок от '+day(value.exportedOn)+'. '+(saved ? 'Доступен в этом браузере под вашей учётной записью.' : 'Доступен до закрытия вкладки.');
      paint();
    }
    function load() {
      const next = root.getToken() || '';
      const user = root.AelitaStaffSession?.read()?.user?.id || '';
      if (next === token && user === actor) return;
      ++importJob;
      token = next;
      actor = user;
      upload.disabled = !token;
      let stored = null;
      if (token && actor) {
        try { stored = validate(root.AelitaWork.read(storageKey,{actor,durable:true})); } catch {}
      }
      setSnapshot(stored,!!stored);
    }
    function reset() {
      ++importJob;
      token = '';
      actor = '';
      upload.disabled = true;
      setSnapshot(null);
    }
    upload.addEventListener('click',() => file.click());
    file.addEventListener('change',async () => {
      const selected = file.files[0];
      file.value = '';
      if (!selected || !token || token !== root.getToken()) return;
      const job = ++importJob;
      const current = () => job === importJob && token && token === root.getToken();
      try {
        requireValue(selected.size <= sizeLimit);
        const value = validate(JSON.parse((await selected.text()).replace(/^\uFEFF/,'')));
        if (!current()) return;
        const saved = !!actor && root.AelitaWork.write(storageKey,value,{actor,durable:true});
        setSnapshot(value,saved);
      } catch (error) {
        if (current()) status.textContent = 'Файл не загружен. Нужен JSON со сводной статистикой Аэлиты, до 512 КБ.' +
          (snapshot ? ' Открытый снимок доступен ниже.' : '');
      }
    });
    provider.addEventListener('change',paint);
    select.addEventListener('change',paint);
    remove.addEventListener('click',() => {
      if (!root.confirm('Убрать сводку из этого браузера?')) return;
      if (actor && !root.AelitaWork.write(storageKey,null,{actor,durable:true})) {
        status.textContent = 'Не удалось очистить сохранённую сводку в браузере.';
        return;
      }
      ++importJob;
      setSnapshot(null);
    });
    return {load,reset};
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {validate,metrikaDetails,timepadDetails};
    return;
  }
  let ui;
  root.AelitaExternalStatistics = {
    load() { (ui ||= mount())?.load(); },
    reset() { ui?.reset(); },
  };
})(typeof window === 'undefined' ? globalThis : window);
