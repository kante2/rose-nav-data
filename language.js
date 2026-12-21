// Shared by the data dashboard and the self-contained evaluation report.
const RoseLanguage = (() => {
  const key = 'rose-nav-data.language';
  const param = new URLSearchParams(location.search).get('lang');
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
  let lang = ['en','ko'].includes(param) ? param : saved === 'ko' ? 'ko' : 'en';
  document.documentElement.lang = lang;

  const t = (en, ko) => lang === 'ko' ? ko : en;
  const link = path => {
    const url = new URL(path, location.href);
    url.searchParams.set('lang', lang);
    return url.href;
  };

  function init(onChange) {
    // Capture only annotated static text, leaving nested controls, SVGs and data intact.
    const updates = [];
    for (const element of document.querySelectorAll('[data-ko]')) {
      const text = [...element.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.data.trim());
      if (!text) throw new Error('Missing translatable text on ' + element.outerHTML.slice(0, 90));
      const en = text.data;
      const ko = en.replace(en.trim(), () => element.dataset.ko);
      updates.push(() => { text.data = t(en, ko); });
    }
    for (const attr of ['aria-label','title','placeholder','content','href']) {
      const translation = 'data-ko-' + attr;
      for (const element of document.querySelectorAll('[' + translation + ']')) {
        const en = element.getAttribute(attr), ko = element.getAttribute(translation);
        updates.push(() => element.setAttribute(attr, t(en, ko)));
      }
    }
    const buttons = document.querySelectorAll('button[data-lang]');
    function apply() {
      document.documentElement.lang = lang;
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
      updates.forEach(update => update());
    }
    for (const button of buttons) {
      button.addEventListener('click', () => {
        lang = button.dataset.lang;
        try { localStorage.setItem(key, lang); } catch { /* URL still carries the preference. */ }
        if (/^https?:$/.test(location.protocol)) history.replaceState(history.state, '', link(location.href));
        apply();
        onChange();
      });
    }
    apply();
  }
  return {t, link, init};
})();
