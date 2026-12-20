// The CRM owns the controls and their listeners. Only move them while the narrow layout is active.
(() => {
  'use strict';
  const narrow = matchMedia('(max-width: 680px)');
  const root = document.querySelector('#root');
  const identity = document.querySelector('#identity');
  const tools = document.createElement('div');
  tools.className = 'crm-mobile-tools';
  tools.hidden = true;
  tools.innerHTML = `
    <button type="button" aria-controls="crm-sections" aria-expanded="false">Разделы CRM</button>
    <button type="button" aria-controls="crm-search" aria-expanded="false" aria-label="Поиск по CRM" title="Поиск по CRM">
      <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    </button>
    <button type="button" aria-controls="crm-pins" aria-expanded="false" aria-label="Избранные разделы" title="Избранные разделы">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 3 6.4 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7-5.1-5 7-.9Z"/></svg>
    </button>`;
  identity.before(tools);
  const triggers = [...tools.children];
  function panels() {
    return [root.querySelector('.crm-directory-more'), root.querySelector('.work-search'), root.querySelector('.crm-nav-settings')];
  }
  function connect() {
    if (tools.hidden) return;
    panels().forEach((panel,i) => {
      const trigger = triggers[i];
      trigger.hidden = !panel;
      if (panel) {
        panel.id = trigger.getAttribute('aria-controls');
        trigger.setAttribute('aria-expanded',String(panel.open));
      }
    });
  }
  function select(target) {
    panels().forEach(panel => {
      if (panel) panel.open = panel === target;
    });
    connect();
  }
  tools.addEventListener('click', event => {
    const trigger = event.target.closest('button');
    if (!trigger) return;
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    if (!panel) return;
    select(panel.open ? null : panel);
    if (panel.open) panel.querySelector('input,button')?.focus({preventScroll:true});
  });
  identity.addEventListener('click', event => {
    if (!tools.hidden && event.target.closest('summary')) select(null);
  });
  document.addEventListener('keydown', event => {
    if (tools.hidden || event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    const index = panels().findIndex(panel => panel?.open);
    if (index === -1) return;
    event.preventDefault();
    select(null);
    triggers[index].focus({preventScroll:true});
  }, true);
  // Remember each node's original position, including the asynchronously mounted language selector.
  const positions = new Map();
  function move(node, parent, before = null) {
    if (!node || positions.has(node)) return;
    const mark = document.createComment('crm');
    node.before(mark);
    positions.set(node,mark);
    parent.insertBefore(node,before);
  }
  function language() {
    const menu = identity.querySelector('.crm-header-menu');
    if (!tools.hidden && menu) move(document.querySelector('#admin-language'),menu,menu.querySelector('.crm-team-link'));
  }
  function release() {
    tools.hidden = true;
    document.body.classList.remove('crm-compact');
    for (const [node,mark] of positions) mark.replaceWith(node);
    positions.clear();
  }
  function mount() {
    const menu = identity.querySelector('.crm-header-menu');
    if (!narrow.matches || !menu || !root.querySelector('.crm-directory')) return;
    move(document.querySelector('.crm-team-link'),menu,menu.firstChild);
    move(document.querySelector('#crm-person'),menu,menu.firstChild);
    move(identity.querySelector('[data-logout]'),menu,menu.querySelector('[data-logout-all]'));
    tools.hidden = false;
    document.body.classList.add('crm-compact');
    language();
    connect();
  }
  function list() {
    const presets = root.querySelector('#view > .work-preset');
    if (!narrow.matches || !presets) return;
    const box = document.createElement('details');
    box.className = 'crm-mobile-presets';
    box.innerHTML = '<summary>Сохранённые подборки</summary>';
    presets.before(box);
    box.append(presets);
    // Keep the controls in the same form. The active filter chips remain visible above it.
    const form = root.querySelector('#filters');
    const fields = form?.querySelector('.extra-filters > .filter-fields');
    if (!fields) return;
    const secondary = form.querySelectorAll(':scope > label:not(.search)');
    for (const label of secondary) label.classList.add('crm-mobile-field');
    fields.prepend(...secondary);
    labelFilters();
  }
  function labelFilters() {
    const title = root.querySelector('#filters .extra-filters > summary');
    if (!title || !narrow.matches) return;
    if (!title.dataset.fullTitle) title.dataset.fullTitle = title.textContent;
    title.textContent = document.documentElement.lang === 'en' ? 'Filters' : 'Фильтры';
  }
  narrow.addEventListener('change', () => {
    const box = root.querySelector('.crm-mobile-presets');
    if (box) box.replaceWith(box.querySelector('.work-preset'));
    const extra = root.querySelector('#filters .extra-filters');
    if (extra) {
      extra.before(...extra.querySelectorAll('.crm-mobile-field'));
      const title = extra.querySelector('summary');
      if (title.dataset.fullTitle) title.textContent = title.dataset.fullTitle;
    }
    release();
    mount();
    list();
  });
  window.addEventListener('aelita-admin-language', () => { language(); labelFilters(); });
  window.AelitaCrmMobile = {mount,release,connect,list};
})();
