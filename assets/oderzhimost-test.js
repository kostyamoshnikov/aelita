(() => {
  const questions = [
    'Я чувствую вину, когда отдыхаю.',
    'Мне трудно радоваться собственным достижениям.',
    'Критика мотивирует меня сильнее похвалы.',
    'Я продолжаю мысленно работать даже дома.',
    'Мне важно доказать кому-то, на что я способен.',
    'Я часто жертвую комфортом ради результата.',
    'Я постоянно сравниваю себя с лучшими.',
    'Мне страшно оказаться посредственностью.',
    'Я продолжаю работать, даже когда пора остановиться.',
    'После достижения цели я сразу ставлю новую.',
    'Мне трудно принять результат, который просто достаточно хорош.',
    'Иногда мне кажется, что без моих достижений я ничего собой не представляю.',
  ];
  const categories = [
    [25, 'Свободный художник', 'Ты способен стремиться к результату, не превращая его в единственный смысл своего существования.'],
    [50, 'Амбициозный исследователь', 'Тебе важно развиваться, но иногда стремление к большему мешает замечать уже достигнутое.'],
    [75, 'Неутомимый перфекционист', 'Совершенство становится твоей точкой отсчёта. Но существует ли момент, когда сделанного наконец достаточно?'],
    [100, 'Одержимый', 'Возможно, результат уже перестал быть просто результатом и стал способом определять собственную ценность. Какую цену ты готов за это заплатить?'],
  ];
  const note = 'Это художественный интерактив о фильме. Результат служит поводом для размышления. Психологическая диагностика выходит за рамки теста.';
  const base = '/razgovor-o-kino-oderzhimost/';
  const shareUrl = 'https://aelita-production.ru' + base + 'test/?utm_campaign=oderzhimost_2026&utm_source=result&utm_medium=share';
  const root = document.querySelector('#wc-content');
  const analytics = window.WhiplashCampaign;
  const answers = [];
  let step = 0;
  const tickets = '<a class="wc-button wc-primary" href="' + base + '#wc-tickets">О киноразборе</a>';

  function focus(id) {
    document.getElementById(id).focus({ preventScroll: true });
  }

  function start() {
    answers.length = 0;
    step = 0;
    analytics.track('test_start');
    renderQuestion();
  }

  function renderQuestion() {
    const position = step + 1;
    root.innerHTML = `
      <p class="wc-count"><span aria-hidden="true">${String(position).padStart(2, '0')} / 12</span>
        <span> · Вопрос ${position} из 12</span></p>
      <progress class="wc-progress" aria-label="Вопрос ${position} из 12" max="12" value="${position}"></progress>
      <form>
        <fieldset><legend id="wc-question" tabindex="-1">${questions[step]}</legend>
        ${['Нет', 'Иногда', 'Часто', 'Постоянно'].map((label, value) =>
          `<label class="wc-choice"><input type="radio" name="answer" value="${value}" ${answers[step] === value ? 'checked' : ''}> ${label}</label>`).join('')}
        </fieldset>
        <div class="wc-actions">
          <button class="wc-button" id="wc-back" type="button" ${step === 0 ? 'disabled' : ''}>← Назад</button>
          <button class="wc-button wc-primary" id="wc-next" type="submit" ${answers[step] === undefined ? 'disabled' : ''}>${position === 12 ? 'Узнать результат' : 'Далее →'}</button>
        </div>
      </form>`;
    root.querySelector('form').addEventListener('change', event => {
      answers[step] = Number(event.target.value);
      root.querySelector('#wc-next').disabled = false;
    });
    root.querySelector('#wc-back').onclick = () => { step--; renderQuestion(); };
    root.querySelector('form').onsubmit = event => {
      event.preventDefault();
      if (answers[step] === undefined) return;
      if (position === questions.length) renderResult();
      else { step++; renderQuestion(); }
    };
    focus('wc-question');
  }

  function card(percent, category) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#080808';
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px Arial';
    ctx.fillText('АЭЛИТА ПРОДАКШЕН', 78, 126);
    ctx.font = 'bold 62px Arial';
    ctx.fillText('ОДЕРЖИМОСТЬ', 78, 288);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--wc-red-text').trim() || '#f04b3a';
    ctx.font = 'bold 224px Arial';
    ctx.fillText(percent + '%', 70, 590);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 55px Arial';
    ctx.fillText(category, 78, 708, 924);
    ctx.strokeStyle = '#555';
    ctx.beginPath(); ctx.moveTo(78, 832); ctx.lineTo(1002, 832); ctx.stroke();
    ctx.font = '38px Arial';
    ctx.fillText('КИНОРАЗБОР ПЕРЕНОСИТСЯ', 78, 925);
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('png')), 'image/png'));
  }

  async function renderResult() {
    const sum = answers.reduce((total, value) => total + value, 0);
    const percent = Math.round(sum / 36 * 100);
    const [, category, description] = categories.find(([upper]) => percent <= upper);
    analytics.track('test_complete');
    root.innerHTML = `
      <p class="wc-score">${percent}%</p>
      <h2 id="wc-result" tabindex="-1">${category}</h2>
      <p>${description}</p>
      <p class="wc-note">${note}</p>
      <p>Где заканчивается стремление к совершенству и начинается одержимость? Киноразбор «Одержимость» с Катей Абдуловой переносится на неопределённый срок. О новой дате сообщим отдельно.</p>
      <div class="wc-actions">${tickets}
        <button class="wc-button" id="wc-save">Сохранить карточку</button>
        <button class="wc-button" id="wc-share">Поделиться</button>
        <button class="wc-button" id="wc-restart">Пройти ещё раз</button>
      </div>
      <label class="wc-field" id="wc-copy-fallback" hidden>Текст результата и ссылка<input class="ym-disable-keys" type="text" readonly></label>
      <p role="status" id="wc-message"></p>`;
    const message = root.querySelector('#wc-message');
    let png = null;
    card(percent, category).then(blob => {
      png = new File([blob], 'indeks-oderzhimosti.png', { type: 'image/png' });
    }).catch(() => { message.textContent = 'Не удалось подготовить карточку.'; });
    root.querySelector('#wc-restart').onclick = start;
    root.querySelector('#wc-save').onclick = () => {
      if (!png) { message.textContent = 'Карточка пока недоступна. Попробуй ещё раз.'; return; }
      const url = URL.createObjectURL(png);
      const link = Object.assign(document.createElement('a'), { href: url, download: png.name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    root.querySelector('#wc-share').onclick = async () => {
      const text = `Мой индекс одержимости — ${percent}%. ${category}.`;
      const data = png ? { files: [png], text, url: shareUrl } : null;
      if (data && navigator.canShare?.(data)) {
        try { await navigator.share(data); return; }
        catch (error) { if (error.name === 'AbortError') return; }
      }
      const copy = text + ' ' + shareUrl;
      try {
        await navigator.clipboard.writeText(copy);
        message.textContent = 'Текст результата и ссылка скопированы. Карточку можно скачать отдельно.';
      } catch (_) {
        const fallback = root.querySelector('#wc-copy-fallback');
        fallback.hidden = false;
        fallback.querySelector('input').value = copy;
        fallback.querySelector('input').select();
      }
    };
    focus('wc-result');
  }

  root.innerHTML = `<h2>Насколько ты одержим совершенством?</h2>
    <p>Где проходит граница между амбициями и одержимостью?</p>
    <p class="wc-note">${note}</p>
    <div class="wc-actions"><button class="wc-button wc-primary" id="wc-start">Пройти тест →</button>${tickets}</div>`;
  root.querySelector('#wc-start').onclick = start;
})();
