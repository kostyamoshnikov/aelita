(() => {
  const questions = [
    'I feel guilty when I take a break.',
    'I find it hard to enjoy my own achievements.',
    'Criticism motivates me more than praise.',
    'Even at home, I keep thinking about work.',
    'I feel a need to prove myself to someone.',
    'I often sacrifice comfort to get results.',
    'I constantly compare myself with the best.',
    'I’m afraid of being mediocre.',
    'I keep working even when it’s time to stop.',
    'As soon as I reach a goal, I set another.',
    'I struggle to accept work that’s just good enough.',
    'Sometimes I feel that without my achievements I’m nobody.',
  ];
  const categories = [
    [25, 'Free spirit', 'You can pursue a goal without making it your sole reason for living.'],
    [50, 'Ambitious explorer', 'You want to grow, but sometimes the desire for more keeps you from noticing how far you’ve come.'],
    [75, 'Tireless perfectionist', 'Perfection is your starting point. Is there ever a moment when you’ve done enough?'],
    [100, 'Driven by obsession', 'Your results may have become the way you measure your worth. What price are you willing to pay for that?'],
  ];
  const note = 'This creative quiz is inspired by the film. Use your result as a starting point for reflection. It has no diagnostic purpose.';
  const base = '/en/razgovor-o-kino-oderzhimost/';
  const shareUrl = 'https://aelita-production.ru' + base + 'test/?utm_campaign=oderzhimost_2026&utm_source=result&utm_medium=share';
  const root = document.querySelector('#wc-content');
  const analytics = window.WhiplashCampaign;
  const answers = [];
  let step = 0;
  const tickets = '<a class="wc-button wc-primary" href="' + base + '#wc-tickets">About the discussion</a>';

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
        <span> · Question ${position} of 12</span></p>
      <progress class="wc-progress" aria-label="Question ${position} of 12" max="12" value="${position}"></progress>
      <form>
        <fieldset><legend id="wc-question" tabindex="-1">${questions[step]}</legend>
        ${['Never', 'Sometimes', 'Often', 'Always'].map((label, value) =>
          `<label class="wc-choice"><input type="radio" name="answer" value="${value}" ${answers[step] === value ? 'checked' : ''}> ${label}</label>`).join('')}
        </fieldset>
        <div class="wc-actions">
          <button class="wc-button" id="wc-back" type="button" ${step === 0 ? 'disabled' : ''}>← Back</button>
          <button class="wc-button wc-primary" id="wc-next" type="submit" ${answers[step] === undefined ? 'disabled' : ''}>${position === 12 ? 'See my result' : 'Next →'}</button>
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
    ctx.fillText('AELITA PRODUCTION', 78, 126);
    ctx.font = 'bold 62px Arial';
    ctx.fillText('WHIPLASH', 78, 288);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--wc-red-text').trim() || '#f04b3a';
    ctx.font = 'bold 224px Arial';
    ctx.fillText(percent + '%', 70, 590);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 55px Arial';
    ctx.fillText(category, 78, 708, 924);
    ctx.strokeStyle = '#555';
    ctx.beginPath(); ctx.moveTo(78, 832); ctx.lineTo(1002, 832); ctx.stroke();
    ctx.font = '38px Arial';
    ctx.fillText('DISCUSSION POSTPONED', 78, 925);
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
      <p>When does striving for perfection become an obsession? The Whiplash film discussion with Katya Abdulova has been postponed indefinitely. We’ll announce the new date separately.</p>
      <div class="wc-actions">${tickets}
        <button class="wc-button" id="wc-save">Save result card</button>
        <button class="wc-button" id="wc-share">Share</button>
        <button class="wc-button" id="wc-restart">Take the quiz again</button>
      </div>
      <label class="wc-field" id="wc-copy-fallback" hidden>Result and link<input class="ym-disable-keys" type="text" readonly></label>
      <p role="status" id="wc-message"></p>`;
    const message = root.querySelector('#wc-message');
    let png = null;
    card(percent, category).then(blob => {
      png = new File([blob], 'obsession-index.png', { type: 'image/png' });
    }).catch(() => { message.textContent = 'Couldn’t create the result card.'; });
    root.querySelector('#wc-restart').onclick = start;
    root.querySelector('#wc-save').onclick = () => {
      if (!png) { message.textContent = 'The card isn’t ready yet. Try again.'; return; }
      const url = URL.createObjectURL(png);
      const link = Object.assign(document.createElement('a'), { href: url, download: png.name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    root.querySelector('#wc-share').onclick = async () => {
      const text = `My Obsession Index — ${percent}%. ${category}.`;
      const data = png ? { files: [png], text, url: shareUrl } : null;
      if (data && navigator.canShare?.(data)) {
        try { await navigator.share(data); return; }
        catch (error) { if (error.name === 'AbortError') return; }
      }
      const copy = text + ' ' + shareUrl;
      try {
        await navigator.clipboard.writeText(copy);
        message.textContent = 'Result and link copied. You can download the card separately.';
      } catch (_) {
        const fallback = root.querySelector('#wc-copy-fallback');
        fallback.hidden = false;
        fallback.querySelector('input').value = copy;
        fallback.querySelector('input').select();
      }
    };
    focus('wc-result');
  }

  root.innerHTML = `<h2>How obsessed are you with perfection?</h2>
    <p>Where do you draw the line between ambition and obsession?</p>
    <p class="wc-note">${note}</p>
    <div class="wc-actions"><button class="wc-button wc-primary" id="wc-start">Take the quiz →</button>${tickets}</div>`;
  root.querySelector('#wc-start').onclick = start;
})();
