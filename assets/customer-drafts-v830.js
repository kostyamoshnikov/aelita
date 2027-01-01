// Browser-only ownership labels. The account and payment APIs validate the token.
(function () {
  'use strict';
  const TOKEN_KEY = 'aelita_account_token';
  const PREFIX = 'aelita_draft_v830:';

  function token() {
    try { return localStorage.getItem(TOKEN_KEY); } catch (_) { return null; }
  }

  function emailOwner(email) {
    const normalized = String(email || '').trim().toLowerCase();
    return normalized.includes('@') ? 'email:' + normalized : null;
  }

  function owner(value) {
    if (!value) return 'guest';
    const parts = value.split('.');
    if (parts.length !== 2) return null;
    try {
      const bytes = atob(parts[0].replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(bytes, c => c.charCodeAt(0))));
      return emailOwner(payload.email);
    } catch (_) { return null; }
  }

  function remove(key) {
    try { sessionStorage.removeItem(PREFIX + key); } catch (_) {}
  }

  function read(key, expectedOwner, ttl) {
    try {
      const record = JSON.parse(sessionStorage.getItem(PREFIX + key) || 'null');
      if (!record) return null;
      const age = Date.now() - record.at;
      if (expectedOwner && record.owner === expectedOwner && age >= 0 && age < ttl) return record.value;
    } catch (_) {}
    remove(key);
    return null;
  }

  function write(key, expectedOwner, value, at = Date.now()) {
    if (!expectedOwner) return;
    try { sessionStorage.setItem(PREFIX + key, JSON.stringify({owner: expectedOwner, value, at})); } catch (_) {}
  }

  // sessionStorage is separate per tab. A non-secret sign-out marker also
  // reaches tabs that were suspended or displaying an unrelated page.
  const MARK = 'aelita_customer_logout_v1';
  const fields = new Set([
    'aelita_me_cache','aelita_guest_phone_v830','aelita_gift_selected','aelita_hold_id',
    'aelita-last-payment','aelita_checkout_draft','aelita_pending_selection',
    'aelita_last_phone','aelita_account_code_draft','aelita_email_change_draft',
    'aelita_email_changed','aelita_birthday_support_request','aelita_ticket_source_v1','aelita_sid'
  ]);
  const legacyTicket = /^aelita_ticket_[A-Za-z0-9_.-]{20,24}$/;
  function clean(storageName, legacyOnly = false) {
    try {
      const storage = window[storageName];
      for (let i = storage.length - 1; i >= 0; --i) {
        const key = storage.key(i);
        if (legacyTicket.test(key) || (!legacyOnly && (fields.has(key) ||
            /^(aelita_draft_v830:|aelita_form_draft:|aelita_sub_draft:|aelita-order-|aelita_ecom_)/.test(key)))) {
          storage.removeItem(key);
        }
      }
    } catch (_) {}
  }
  function marker() {
    try { return localStorage.getItem(MARK) || ''; } catch (_) { return ''; }
  }
  function cleanTab() {
    clean('sessionStorage');
    try { sessionStorage.setItem(MARK, marker()); } catch (_) {}
    try { window.AelitaMobileFiles?.clear(); } catch (_) {}
  }
  function signOut(expected = token(), redirect = true) {
    if (expected !== token()) return false;
    try { localStorage.removeItem(TOKEN_KEY); } catch (_) {}
    clean('localStorage');
    try { localStorage.setItem(MARK, Date.now() + '-' + Math.random()); } catch (_) {}
    atOpen = marker();
    cleanTab();
    try { navigator.serviceWorker?.controller?.postMessage({type:'AELITA_CUSTOMER_LOGOUT'}); } catch (_) {}
    window.dispatchEvent(new Event('aelita:account-changed'));
    if (dashboard && redirect && !token()) {
      document.documentElement.hidden = true;
      location.replace((location.pathname.startsWith('/en/') ? '/en' : '') + '/account/');
    }
    return !token();
  }
  clean('localStorage', true);
  try { if (marker() && sessionStorage.getItem(MARK) !== marker()) cleanTab(); } catch (_) {}
  let atOpen = marker();
  const sensitiveView = /^\/(en\/)?(account|ticket|ticket-refund|tickets-buy|gift-card|programs|book-concierge|book-space\/(main|business)\/pay)(\/|$)/i.test(location.pathname);
  const dashboard = /^\/(en\/)?account\/dashboard(\/|$)/i.test(location.pathname);
  const ticket = /^\/ticket(\/|$)/i.test(location.pathname);
  const openedWith = token();
  let leaving = false;
  function invalidate(e) {
    if (sensitiveView) e.stopImmediatePropagation?.();
    if (leaving) return;
    leaving = true;
    cleanTab();
    if (!sensitiveView) { leaving = false; return; }
    document.documentElement.hidden = true;
    const en = location.pathname.startsWith('/en/') || new URLSearchParams(location.search).get('lang') === 'en';
    location.replace((en ? '/en' : '') + '/account/');
  }
  window.addEventListener('storage', e => {
    if (e.key === null || (e.key === MARK && marker() !== atOpen) ||
        (e.key === TOKEN_KEY && e.oldValue && token() !== e.oldValue)) invalidate(e);
  });
  window.addEventListener('pagehide', e => {
    if (e.persisted && (dashboard || ticket)) document.documentElement.hidden = true;
  });
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    if (atOpen !== marker() || (openedWith && openedWith !== token())) invalidate(e);
    else if (dashboard || ticket) { e.stopImmediatePropagation?.(); location.reload(); }
  });
  if ('serviceWorker' in navigator && sensitiveView) {
    navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(() => {});
  }

  window.AelitaCustomerDrafts = {signOut, TOKEN_KEY, token, emailOwner, owner, read, write, remove};
})();
