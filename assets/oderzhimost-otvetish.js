(() => {
  const campaign = window.WhiplashCampaign;
  const root = document.querySelector('#wc-content');
  const base = '/razgovor-o-kino-oderzhimost/';
  const questionId = new URLSearchParams(location.search).get('q');
  const validId = value => /^(0[1-9]|1[0-2])$/.test(value || '');
  const href = id => base + 'otvetish/?q=' + id;
  const buy = '<a class="wc-button wc-primary" data-whiplash-buy href="' + base + '#wc-tickets">Купить билет →</a>';

  async function loadAnswers() {
    const list = root.querySelector('#wc-answers');
    list.textContent = 'Загружаем ответы…';
    try {
      const { answers } = await campaign.call('answers_list', { question: questionId });
      list.replaceChildren();
      for (const item of answers) {
        const block = document.createElement('li');
        const author = document.createElement('strong');
        const answer = document.createElement('div');
        author.textContent = item.name;
        answer.textContent = item.text;
        answer.className = 'wc-answer';
        block.append(author, answer);
        list.append(block);
      }
      if (!answers.length) list.textContent = 'Здесь появятся ответы после модерации';
    } catch (_) {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'wc-button';
      retry.textContent = 'Повторить загрузку ответов';
      retry.onclick = loadAnswers;
      list.replaceChildren(retry);
    }
  }

  function showQuestion(question) {
    root.innerHTML = `<h2 id="wc-poster-question"></h2>
      <form class="wc-form">
        <label class="wc-field">Ответ <textarea name="answer" required></textarea></label>
        <label class="wc-field">Имя или псевдоним <input type="text" name="name" maxlength="80"></label>
        <label hidden>Сайт <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
        <label class="wc-check"><input type="checkbox" name="consent"> Разрешаю опубликовать мой ответ на сайте АЭЛИТА ПРОДАКШЕН</label>
        <p class="wc-error" role="alert" id="wc-form-error" hidden></p>
        <div class="wc-actions"><button class="wc-button wc-primary" type="submit">Ответить →</button></div>
      </form>
      <div id="wc-thanks" hidden>
        <h3 tabindex="-1">Спасибо за ответ. Продолжим разговор 20 декабря на киноразборе «Одержимости».</h3>
        <div class="wc-actions">${buy}
          <a class="wc-button" href="#wc-all">Ответить на другой вопрос →</a>
          <a class="wc-button" href="#wc-public">Посмотреть ответы →</a>
        </div>
      </div>
      <section id="wc-public" tabindex="-1"><h3>Ответы</h3><ul class="wc-list" id="wc-answers" aria-live="polite"></ul></section>`;
    root.querySelector('#wc-poster-question').textContent = question;
    const form = root.querySelector('form');
    const button = form.querySelector('button[type="submit"]');
    const error = root.querySelector('#wc-form-error');
    let submission;
    form.onsubmit = async event => {
      event.preventDefault();
      if (button.disabled) return;
      const fields = new FormData(form);
      const text = fields.get('answer').trim();
      const name = fields.get('name').trim();
      if (!text || [...text].length > 2000) {
        error.textContent = 'Введи от 1 до 2 000 символов.';
        error.hidden = false;
        form.elements.answer.focus();
        return;
      }
      const payload = { question: questionId, text, name, consent: fields.has('consent'),
        website: fields.get('website') };
      const serialized = JSON.stringify(payload);
      if (submission?.serialized !== serialized) submission = { serialized, id: crypto.randomUUID() };
      button.disabled = true;
      error.hidden = true;
      try {
        await campaign.call('answer_submit', { ...payload, id: submission.id, source: campaign.attribution() });
        form.hidden = true;
        const thanks = root.querySelector('#wc-thanks');
        thanks.hidden = false;
        thanks.querySelector('h3').focus();
      } catch (err) {
        error.textContent = err.status === 429 ? 'Слишком много попыток. Повтори отправку позже.' :
          'Ответ не удалось отправить. Текст сохранён в форме, можно попробовать ещё раз.';
        error.hidden = false;
      } finally {
        button.disabled = false;
      }
    };
    void loadAnswers();
  }

  function showList(questions) {
    const section = document.createElement('section');
    section.id = 'wc-all';
    section.tabIndex = -1;
    section.innerHTML = '<h2>Все вопросы</h2><ul class="wc-list"></ul>' +
      (root.querySelector('#wc-poster-question') ? '' : '<div class="wc-actions">' + buy + '</div>');
    const list = section.querySelector('ul');
    for (const [id, text] of Object.entries(questions)) {
      if (!validId(id) || !text) continue;
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = href(id);
      link.textContent = text;
      row.append(link);
      list.append(row);
    }
    if (!list.children.length) list.textContent = 'Вопросы появятся здесь после утверждения афиш.';
    root.append(section);
  }

  fetch(base + 'otvetish/questions.json').then(response => {
    if (!response.ok) throw Error('questions');
    return response.json();
  }).then(questions => {
    if (validId(questionId) && Object.hasOwn(questions, questionId) && questions[questionId]) {
      showQuestion(questions[questionId]);
    } else if (questionId !== null) {
      root.textContent = validId(questionId) ? 'Вопрос для этой афиши пока недоступен.' : 'Такого номера вопроса нет.';
    }
    showList(questions);
  }).catch(() => {
    root.innerHTML = '<p role="alert">Не удалось загрузить вопросы. Обнови страницу и попробуй ещё раз.</p>' + buy;
  });
})();
