(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var presets = [
    ['Санкт-Петербург', 'Saint Petersburg', 498817], ['Калуга', 'Kaluga', 553915],
    ['Старый Оскол', 'Stary Oskol', 487846], ['Москва', 'Moscow', 524901], ['Казань', 'Kazan', 551487]
  ];
  var selected = null;

  function syncBirthday(profile) {
    var date = $('pf-birthday');
    date.value = profile.birthday || '';
    date.readOnly = Boolean(date.value);
    $('pf-birthday-lock-note').hidden = !date.readOnly;
    $('pf-birthday-first-note').hidden = date.readOnly;
    $('pf-birthday-offers').checked = profile.birthdayOffers === true;
  }

  function mountSupport(en) {
    var create = $('pf-birthday-support'), check = $('pf-birthday-check'), result = $('pf-birthday-result');
    var url = new URL(window.location.href);
    var reference = url.searchParams.get('support') || '';
    var requestId;
    var pendingKey = 'aelita_birthday_support_request';

    function render(data, created) {
      if (!data.request) return;
      reference = data.request.reference;
      url.searchParams.set('support', reference);
      window.history.replaceState(window.history.state, '', url);
      var processed = data.request.status === 'processed';
      result.textContent = (en
        ? (processed ? 'Processed' : 'Request received') + '. Reference: '
        : (processed ? 'Обработано' : 'Обращение принято') + '. Номер: ') + reference;
      if (created) {
        result.textContent += data.request.emailStatus === 'accepted'
          ? (en ? '. Reply to the confirmation email to add details.' : '. Чтобы уточнить детали, ответьте на письмо.')
          : (en ? '. Save this number in case the confirmation email does not arrive.' : '. Сохраните номер на случай, если письмо не придёт.');
      }
      create.hidden = true;
      check.hidden = false;
    }

    function checkStatus() {
      result.textContent = '';
      return window.AELITA_account.updateProfile({ action: 'support_status', reference: reference }, {
        buttonEl: check,
        onSuccess: function (data) { render(data, false); },
        onError: function (message) { result.textContent = message; check.hidden = false; },
      });
    }

    create.addEventListener('click', function () {
      if (!requestId) {
        try { requestId = window.sessionStorage.getItem(pendingKey); } catch (_) {}
        if (!/^[a-f0-9-]{36}$/.test(requestId || '')) requestId = window.crypto.randomUUID();
        try { window.sessionStorage.setItem(pendingKey, requestId); } catch (_) {}
      }
      result.textContent = '';
      window.AELITA_account.updateProfile({ action: 'support_create', requestId: requestId }, {
        buttonEl: create,
        onSuccess: function (data) {
          render(data, true);
          try { window.sessionStorage.removeItem(pendingKey); } catch (_) {}
        },
        onError: function (message) { result.textContent = message; },
      });
    });
    check.addEventListener('click', checkStatus);
    if (/^support-[a-f0-9]{32}$/.test(reference)) checkStatus();
  }

  function mount(profile, lang) {
    if (!profile.profilePreferencesAvailable) return;
    var input = $('pf-city'), results = $('pf-city-results'), source = $('pf-city-source'), en = lang === 'en';
    var date = $('pf-birthday'), consent = $('pf-birthday-offers');
    date.max = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
    syncBirthday(profile);
    mountSupport(en);
    date.addEventListener('change', function () { if (!date.value) consent.checked = false; });
    selected = profile.city;
    input.value = selected ? selected.name : '';
    $('profile-extras').hidden = false;

    var timer, controller;
    var favourites = presets.map(function (p) { return { name: p[en ? 1 : 0], country: 'RU', id: p[2] }; });
    function draw(places, remote) {
      results.replaceChildren();
      places.forEach(function (place) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'contract-btn';
        b.textContent = [place.name, place.region, place.country].filter(Boolean).join(' · ');
        b.onclick = function () {
          selected = place;
          input.value = place.name;
          results.hidden = true;
          input.focus();
        };
        results.append(b);
      });
      results.hidden = !places.length;
      source.hidden = !remote;
    }
    function suggest() {
      clearTimeout(timer);
      if (controller) controller.abort();
      var query = input.value.trim().toLowerCase();
      var local = favourites.filter(function (place, i) { return presets[i].slice(0,2).some(function (name) { return name.toLowerCase().includes(query); }); });
      draw(local, false);
      if (query.length < 2 || !profile.citySearchAvailable) return;
      timer = setTimeout(async function () {
        var request = new AbortController();
        controller = request;
        try {
          var data = await window.AELITA_account.searchCities(query, request.signal);
          if (request.signal.aborted || input.value.trim().toLowerCase() !== query ||
              (document.activeElement !== input && !results.contains(document.activeElement))) return;
          var remote = (data.places || []).filter(function (place) { return !local.some(function (x) { return x.id === place.id; }); });
          draw(local.concat(remote), remote.length > 0);
        } catch (_) {}
      }, 400);
    }
    input.addEventListener('focus', suggest);
    input.addEventListener('input', function () { selected = null; suggest(); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { results.hidden = true; clearTimeout(timer); if (controller) controller.abort(); } });
    input.closest('.profile-extras').addEventListener('focusout', function (e) {
      if (e.relatedTarget !== input && !results.contains(e.relatedTarget)) results.hidden = true;
    });
  }

  function fields() {
    if ($('profile-extras').hidden) return {};
    var name = $('pf-city').value.trim(), date = $('pf-birthday');
    var patch = { city: selected && selected.name === name ? selected : name, birthdayOffers: $('pf-birthday-offers').checked };
    if (!date.readOnly) patch.birthday = date.value;
    return patch;
  }

  function sticky() {
    return window.AelitaSectionNavigation.init($('accountSectionBar'));
  }

  window.AelitaPreferences = { mount: mount, fields: fields, syncBirthday: syncBirthday, sticky: sticky };
})();
