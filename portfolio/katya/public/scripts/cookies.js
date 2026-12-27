(() => {
  const notice = document.querySelector("[data-cookie-notice]");
  const close = notice?.querySelector("[data-cookie-dismiss]");
  if (!notice || !close) return;

  const storageKey = "katya.cookie-notice.v1";
  const lifetime = 180 * 24 * 60 * 60 * 1000;

  const wasSeen = () => {
    try {
      const timestamp = Number(localStorage.getItem(storageKey));
      return timestamp > 0 && timestamp <= Date.now() && Date.now() - timestamp < lifetime;
    } catch {
      return false;
    }
  };

  let opener = null;
  notice.hidden = wasSeen();
  window.addEventListener("pageshow", () => { notice.hidden = wasSeen(); });

  function hide() {
    notice.hidden = true;
    opener?.focus();
    opener = null;
  }

  close.addEventListener("click", () => {
    try {
      localStorage.setItem(storageKey, String(Date.now()));
    } catch {
      // The notice can be dismissed when browser storage is unavailable.
    }
    hide();
  });

  notice.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
  });

  document.querySelectorAll("[data-cookie-settings]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      notice.hidden = false;
      close.focus();
    });
  });
})();

