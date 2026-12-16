(() => {
  const nav = document.querySelector('.profile-nav');
  const share = document.querySelector('.profile-share');
  const feedback = document.querySelector('.profile-share-feedback');
  const address = document.querySelector('.profile-share-address');
  const canonical = document.querySelector('link[rel="canonical"]').href;

  share.hidden = false;
  share.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(canonical);
      address.hidden = true;
      feedback.textContent = document.documentElement.lang === 'en' ? 'Link copied.' : 'Ссылка скопирована.';
    } catch {
      address.hidden = false;
      const field = address.querySelector('input');
      field.value = canonical;
      field.focus();
      field.select();
      feedback.textContent = document.documentElement.lang === 'en' ? 'Link selected. Copy it now.' : 'Адрес выделен для копирования.';
    }
  });

  const links = [...nav.querySelectorAll('a')];
  const headings = links.map(link => document.querySelector(link.hash));
  let active = -1;
  let frame = 0;
  let previousOffset = 0;

  function update() {
    frame = 0;
    const offset = nav.offsetHeight + 21;
    if (offset !== previousOffset) {
      document.body.style.setProperty('--profile-nav-offset', offset + 'px');
      previousOffset = offset;
    }
    let current = -1;
    for (const [index, heading] of headings.entries()) {
      if (heading.getBoundingClientRect().top <= offset + 1) current = index;
    }
    const fragment = links.findIndex(link => link.hash === location.hash);
    if (fragment >= 0) {
      const top = headings[fragment].getBoundingClientRect().top;
      if (Math.abs(top - offset) <= nav.offsetHeight + 4) current = fragment;
    }
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      current = headings.length - 1;
    }
    if (current === active) return;
    links[active]?.removeAttribute('aria-current');
    links[current]?.setAttribute('aria-current', 'location');
    active = current;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('hashchange', schedule);
  update();
})();
