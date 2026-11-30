(() => {
  const block = document.getElementById('wc-admin');
  const signIn = document.getElementById('wc-signin');
  const staff = window.AelitaStaffSession;
  const session = () => staff?.adminScope()?.startsWith('staff:') ? staff.read() : null;
  function requireSignIn() {
    block.hidden = true;
    signIn.hidden = false;
  }
  if (!session()?.adminToken) { requireSignIn(); return; }
  block.hidden = false;

  async function inboxCall(body) {
    const token = session()?.adminToken;
    if (!token) {
      requireSignIn();
      throw new Error('Требуется вход в админку');
    }
    const response = await fetch('https://api.aelita-production.ru/admin/inbox', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    if (response.status === 401) requireSignIn();
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || result.error || 'Запрос не выполнен');
    return result;
  }
  const question = block.querySelector('#wc-admin-question');
  const status = block.querySelector('#wc-admin-status');
  const output = block.querySelector('#wc-admin-records');
  const report = block.querySelector('#wc-admin-report');
  const message = block.querySelector('[role="status"]');
  const statuses = { pending: 'На модерации', published: 'Опубликован', rejected: 'Отклонён', withdrawn: 'Снят с публикации' };
  const formatDate = value => new Date(value).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });
  let sequence = 0;

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function button(label, handler) {
    const node = element('button', label);
    node.className = 'wc-button';
    node.type = 'button';
    node.onclick = handler;
    return node;
  }

  function render(row, questions) {
    const record = document.createElement('article');
    record.className = 'editor-box';
    const answer = element('p', row.text);
    answer.style.whiteSpace = 'pre-wrap';
    answer.style.overflowWrap = 'anywhere';
    record.append(element('h4', row.question + ' · ' + questions[row.question]), answer,
      element('p', (row.name || 'Анонимно') + ' · ' + formatDate(row.createdAt)),
      element('p', (row.consent ? 'Согласие получено' : 'Без согласия') + ' · ' + statuses[row.status]));
    const controls = document.createElement('div');
    controls.className = 'wc-actions';
    const options = [];
    if (row.consent && row.status !== 'published') options.push(['Опубликовать', 'published']);
    if (row.status !== 'rejected') options.push(['Отклонить', 'rejected']);
    if (row.status === 'published') options.push(['Снять с публикации', 'withdrawn']);
    for (const [label, next] of options) {
      controls.append(button(label, async () => {
        const buttons = [...controls.querySelectorAll('button')];
        buttons.forEach(item => { item.disabled = true; });
        try {
          await inboxCall({ action: 'whiplash_moderate', question: row.question, id: row.id, status: next });
          await load();
        } catch (error) {
          message.textContent = error.message;
        } finally {
          buttons.forEach(item => { item.disabled = false; });
        }
      }));
    }
    record.append(controls);
    return record;
  }

  async function load() {
    const request = ++sequence;
    const selected = question.value;
    message.textContent = 'Загружаем…';
    try {
      const { questions, answers } = await inboxCall({ action: 'whiplash_list', question: selected, status: status.value });
      if (request !== sequence) return;
      question.replaceChildren(new Option('Все вопросы', ''));
      for (const [id, text] of Object.entries(questions)) {
        if (text) question.append(new Option(id + ' · ' + text, id));
      }
      question.value = selected;
      output.replaceChildren(...answers.map(row => render(row, questions)));
      message.textContent = answers.length ? 'Ответов: ' + answers.length : 'Ответов пока нет.';
    } catch (error) {
      if (request === sequence) message.textContent = error.message;
    }
  }

  function table(headings, rows) {
    const wrapper = document.createElement('div');
    wrapper.style.overflowX = 'auto';
    const grid = document.createElement('table');
    const header = grid.createTHead().insertRow();
    headings.forEach(heading => header.append(element('th', heading)));
    const body = grid.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      values.forEach(value => row.append(element('td', value)));
    }
    wrapper.append(grid);
    return wrapper;
  }

  async function loadReport() {
    report.textContent = 'Загружаем отчёт…';
    try {
      const { events, purchases } = await inboxCall({ action: 'whiplash_report' });
      const actions = { visit: 'Переход', test_start: 'Старт теста', test_complete: 'Завершение теста',
        buy_click: 'К покупке', format_choice: 'Выбор формата', answer_submit: 'Отправка ответа' };
      const formats = { offline: 'В зале', online: 'Онлайн' };
      report.replaceChildren(
        element('h4', 'Действия'),
        events.length ? table(['Источник', 'Канал', 'Метка', 'Вопрос', 'Формат', 'Действие', 'Количество'],
          events.map(row => [row.source, row.medium, row.content, row.question, formats[row.format] || '', actions[row.event], row.count])) :
          element('p', 'Действий пока нет.'),
        element('h4', 'Подтверждённые покупки'),
        purchases.length ? table(['Источник', 'Канал', 'Метка', 'Формат', 'Режим', 'Заказы', 'Билеты', 'Оплаты'],
          purchases.map(row => [row.source, row.medium, row.content, formats[row.format] || '', row.isTest ? 'Тест' : 'Продажа',
            row.orders, row.tickets, new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' }).format(row.moneyKop / 100)])) :
          element('p', 'Подтверждённых покупок пока нет.'));
    } catch (error) { report.textContent = error.message; }
  }

  for (const [value, label] of Object.entries(statuses)) status.append(new Option(label, value));
  question.onchange = status.onchange = load;
  block.querySelector('#wc-admin-load').onclick = load;
  block.querySelector('#wc-admin-analytics').onclick = loadReport;
  void load();
})();
