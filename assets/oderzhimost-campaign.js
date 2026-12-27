(() => {
  const base = (document.documentElement.lang === 'en' ? '/en' : '') + '/razgovor-o-kino-oderzhimost/';
  const campaign = 'oderzhimost_2026';
  const endpoint = 'https://api.aelita-production.ru/reviews?campaign=' + campaign;
  const storageKey = 'aelita-whiplash-attribution';
  const sitePage = location.pathname.startsWith(base) || location.pathname === base.slice(0, -1);
  const params = new URLSearchParams(location.search);
  const printedCode = /^w(?:1_0[1-6]|2_(?:0[7-9]|1[0-2]))$/.exec(params.get('utm_content') || '');
  const originalPoster = params.get('utm_campaign') === 'whiplash_20261220' &&
    params.get('utm_source') === 'poster' && params.get('utm_medium') === 'qr' && printedCode;
  if (originalPoster && (location.pathname === base || location.pathname === base.slice(0, -1))) {
    params.set('q', printedCode[0].slice(-2));
    location.replace(base + 'otvetish/?' + params.toString());
    return;
  }
  const checkout = /^\/(en\/)?tickets-buy\/?$/.test(location.pathname) &&
    params.get('performance') === 'oderzhimost-2026-12-20';
  const field = value => /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(value || '') ? value : '';
  let current;

  function attribution() {
    if (!window.AelitaCookies?.canTrack()) return null;
    if (current) return current;
    const legacySource = /^(partner|team|poster)_oderzhimost-2026-12-20$/.exec(params.get('utm_source') || '');
    const legacyCampaign = ['show_social', 'show_posters'].includes(params.get('utm_campaign'));
    if (params.get('utm_campaign') === campaign || originalPoster || (legacyCampaign && legacySource)) {
      current = { campaign, source: legacySource?.[1] || field(params.get('utm_source')) || 'direct',
        medium: field(params.get('utm_medium')), content: field(params.get('utm_content')) };
    } else {
      try {
        current = JSON.parse(localStorage.getItem(storageKey));
        if (current?.expires <= Date.now() || current?.campaign !== campaign) current = null;
      } catch (_) { current = null; }
    }
    if (!current && sitePage) current = { campaign, source: 'direct', medium: '', content: '' };
    if (current && !current.expires) {
      current.expires = Date.now() + 30 * 86400000;
      try { localStorage.setItem(storageKey, JSON.stringify(current)); } catch (_) {}
    }
    return current;
  }

  async function call(action, data = {}) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...data }),
      keepalive: action === 'track',
    });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status });
    return result;
  }

  function track(event, options = {}) {
    const source = attribution();
    if (source) void call('track', { event, source, ...options }).catch(() => {});
  }

  function initialize() {
    if ((!sitePage && !checkout) || !attribution() || initialize.tracked) return;
    initialize.tracked = true;
    const q = params.get('q');
    if (sitePage || params.has('utm_campaign')) track('visit', { question: /^0[1-9]$|^1[0-2]$/.test(q || '') ? q : '' });
    if (checkout && params.has('utm_campaign')) track('buy_click');
  }

  addEventListener('aelita:cookie-choice', () => {
    if (!window.AelitaCookies?.canTrack()) {
      current = null;
      try { localStorage.removeItem(storageKey); } catch (_) {}
    }
    initialize();
  });
  if (sitePage) {
    document.addEventListener('click', event => {
      if (event.target.closest('[data-whiplash-buy]')) track('buy_click');
    });
  }
  initialize();
  window.WhiplashCampaign = { attribution, call, track };
})();
