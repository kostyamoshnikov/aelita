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
    date.readOnly = Boolean(profile.birthdayLocked || profile.birthday);
    $('pf-birthday-support').hidden = !date.readOnly;
    $('pf-birthday-initial').hidden = date.readOnly;
  }

  function mount(profile, lang) {
    if (!profile.profilePreferencesAvailable) return;
    var input = $('pf-city'), results = $('pf-city-results'), source = $('pf-city-source'), en = lang === 'en';
    var date = $('pf-birthday'), consent = $('pf-birthday-offers');
    date.max = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
    syncBirthday(profile);
    consent.checked = profile.birthdayOffers === true;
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
    var name = $('pf-city').value.trim(), birthday = $('pf-birthday').value;
    var data = { city: selected && selected.name === name ? selected : name, birthdayOffers: $('pf-birthday-offers').checked };
    if (!$('pf-birthday').readOnly) data.birthday = birthday;
    return data;
  }

  function sticky() {
    return window.AelitaSectionNavigation.init($('accountSectionBar'));
  }

  window.AelitaPreferences = { mount: mount, fields: fields, sticky: sticky, syncBirthday: syncBirthday };
})();
