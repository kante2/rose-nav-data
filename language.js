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
  // Keep stable dataset IDs in URLs and exports, and describe the query sets in the UI.
  function setName(db, tag) {
    return db.sets.added.includes(tag) ? t('Added', '신규') : t('Original', '기존');
  }
  function setLabel(db, tag) {
    return 'HB' + db.tags[tag].split('_').at(-1) + ' · ' + setName(db, tag);
  }
  function scopes(db) {
    const labels = {all: t('All homes','전체 환경'), hb1: t('Home Building 1','홈빌딩 1'),
      hb2: t('Home Building 2','홈빌딩 2'), base: t('Original queries','기존 질의'),
      added: t('Added queries','신규 질의')};
    for (const tag of [...db.sets.hb1, ...db.sets.hb2]) labels[tag] = setLabel(db, tag);
    return labels;
  }
  return {t, link, init, setName, setLabel, scopes};
})();
