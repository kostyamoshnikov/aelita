const catalog = 'https://api.aelita-production.ru/tickets/performances-list?catalog=1';
const status = document.querySelector('#status');
const items = document.querySelector('#events');
const refresh = document.querySelector('#refresh');
const ticketNotice = document.querySelector('#ticket-service-notice');
const dateLabel = () => new Intl.DateTimeFormat(window.AelitaUI?.en?'en-GB':'ru-RU', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow',
});

function prepareTelegram() {
  const telegram = window.Telegram?.WebApp;
  telegram?.ready();
  if (telegram?.initData) telegram.expand();
}

if (window.Telegram?.WebApp) prepareTelegram();
else document.querySelector('#telegram-sdk').addEventListener('load', prepareTelegram, { once: true });

document.addEventListener('click', event => {
  const telegram = window.Telegram?.WebApp;
  const anchor = event.target.closest('a[target="_blank"]');
  if (!telegram?.initData || !anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
  const url = new URL(anchor.href);
  try {
    if (url.origin === 'https://t.me') telegram.openTelegramLink(url.href);
    else telegram.openLink(url.href);
    event.preventDefault();
  } catch {
    // Older Telegram clients can follow the ordinary link.
  }
});

function element(tag, className, content) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = content;
  return node;
}

function render(events, salesNotice) {
  items.replaceChildren(...events.map(event => {
    const card = element('li', 'entry', '');
    const meta = [event.when, event.place].filter(Boolean).join(' · ');
    const title = element('strong', 'entry-title', event.title);
    const action = event.action === 'К билетам' && salesNotice !== false ? 'О событии' : event.action;
    const link = element('a', 'entry-cta', action);
    link.href = event.url;
    link.target = '_blank';
    link.rel = 'noopener';
    if (meta) card.append(element('span', 'entry-meta', meta));
    card.append(title, link);
    return card;
  }));
}

async function read(url, format) {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 4000);
  try {
    const response = await fetch(url, { signal: abort.signal, cache: 'no-store', credentials: 'omit', redirect: 'error' });
    if (!response.ok) throw new Error('agenda');
    return await response[format]();
  } finally {
    clearTimeout(timeout);
  }
}

async function liveEvents() {
  const data = await read(catalog, 'json');
  if (data.schema !== 'aelita.public-event-list/v1' || !Array.isArray(data.events)) throw new Error('catalog');
  const now = Date.now();
  return data.events.filter(event => event?.title && event.id !== 'oderzhimost-2026-12-20' && event.status !== 'canceled' &&
    typeof event.slug === 'string' && /^[a-z\d]+(?:-[a-z\d]+)*$/.test(event.slug) && Date.parse(event.datetime) >= now)
    .sort((first, second) => Date.parse(first.datetime) - Date.parse(second.datetime))
    .slice(0, 30)
    .map(event => ({
      title: window.AelitaUI?.en ? event.titleEn || event.title : event.title,
      when: `${dateLabel().format(new Date(event.datetime))} ${window.AelitaUI?.en?"MSK":"МСК"}`,
      place: window.AelitaUI?.en ? event.venue?.cityEn || event.venue?.city : event.venue?.city,
      action: event.accessKind === 'free' ? 'Об участии' : event.salesOpen === true ? 'К билетам' : 'О событии',
      url: `/${event.slug}/`,
    }));
}

async function publishedEvents() {
  // Read the same public cards the ticket page serves when its API is unavailable.
  const template = document.createElement('template');
  template.innerHTML = await read(window.AelitaUI?.en?'/en/tickets/':'/tickets/', 'text');
  const now = Date.now();
  const readText = (card, selector) => card.querySelector(selector)?.textContent.trim() ?? '';
  const result = [];
  for (const card of template.content.querySelectorAll('article.tk-card[data-ends]')) {
    if (card.dataset.coverSlot === 'performance:oderzhimost-2026-12-20') continue;
    if (!(Date.parse(card.dataset.ends) >= now)) continue;
    const title = readText(card, 'h3');
    const pageLink = card.querySelector('h3 a[href]') ?? card.querySelector('a.tk-img[href]');
    const url = pageLink?.getAttribute('href')?.replace(/^\/en\//, '/');
    if (!title || !url || !/^\/[a-z\d]+(?:-[a-z\d]+)*\/?$/.test(url)) continue;
    const time = readText(card, '.tk-badge').match(/^\d{1,2}:\d{2}/)?.[0];
    const date = readText(card, '.tk-date');
    result.push({
      title, when: [date, time && `${time} ${window.AelitaUI?.en?"MSK":"МСК"}`].filter(Boolean).join(', '),
      place: readText(card, '.tk-formats') ? [...card.querySelectorAll('.tk-formats span')]
        .map(format => format.textContent.trim()).filter(Boolean).join(' / ') : readText(card, '.tk-city'),
      action: 'О событии', url,
    });
  }
  return result;
}

async function readSalesNotice() {
  const page = document.createElement('template');
  page.innerHTML = await read('/tickets-buy/', 'text');
  return Boolean(page.content.querySelector('.ticket-sales-notice'));
}

let agendaRequest = 0;
async function agenda() {
  const requestId = ++agendaRequest;
  const notice = document.getElementById("film-postponed");
  if (notice) notice.textContent = window.AelitaUI?.en ? "The Whiplash film discussion with Katya Abdulova has been postponed indefinitely. We’ll announce the new date separately." : "Киноразбор «Одержимость» с Катей Абдуловой переносится на неопределённый срок. О новой дате сообщим отдельно.";
  refresh.disabled = true;
  status.textContent = 'Загружаем афишу…';
  try {
    const [events, salesNotice] = await Promise.all([
      liveEvents().catch(publishedEvents).catch(() => null),
      readSalesNotice().catch(() => null),
    ]);
    if (requestId !== agendaRequest) return;
    if (ticketNotice) ticketNotice.hidden = salesNotice !== true;
    if (!events) throw new Error('agenda');
    render(events, salesNotice);
    status.textContent = events.length ? '' : 'Ближайшие события пока не объявлены.';
  } catch {
    if (requestId !== agendaRequest) return;
    status.textContent = 'Откройте полную афишу или обновите список.';
  } finally {
    if (requestId === agendaRequest) refresh.disabled = false;
  }
}

if (refresh && status && items) {
  window.addEventListener('aelita-locale',agenda);
  refresh.addEventListener('click', agenda);
  agenda();
}
