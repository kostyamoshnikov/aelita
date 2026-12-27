// Keep the current question or section. Never forward a private link to another host.
(() => {
  const button = document.querySelector('.parallel-link');
  if (!button || button.origin !== location.origin) return;
  const path = location.pathname.replace(/^\/en\//, '/');
  const target = new URL(button.href);
  if (target.pathname.replace(/^\/en\//, '/') !== path) return;
  function update() {
    target.search = location.search;
    target.hash = location.hash;
    button.href = target.pathname + target.search + target.hash;
  }
  update();
  addEventListener('hashchange', update);
})();
