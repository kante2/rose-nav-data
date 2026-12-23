// Shared by the data dashboard and the self-contained evaluation report.
const RoseLanguage = (() => {
  const key = 'rose-nav-data.language';
  // Historic result links carried a scoring selector. Preserve the rest of the link.
  const url = new URL(location.href);
  if (url.searchParams.has('mode') && /^https?:$/.test(url.protocol)) {
    url.searchParams.delete('mode');
    history.replaceState(history.state, '', url);
  }
  const param = url.searchParams.get('lang');
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
  let lang = ['en','ko'].includes(param) ? param : saved === 'ko' ? 'ko' : 'en';
  document.documentElement.lang = lang;

  const t = (en, ko) => lang === 'ko' ? ko : en;
  const rateNames = () => ({
    Acc: t('Accuracy (Acc.)', '정확도 (Acc.)'),
    SR: t('Success Rate (SR)', '성공률 (SR)'),
  });
  const rateHeaders = {Acc: 'Acc. (%) ↑', SR: 'SR (%) ↑'};
  const link = path => {
    const url = new URL(path, location.href);
    url.searchParams.set('lang', lang);
    return url.href;
  };

  function init(onChange) {
    // Capture only annotated static text, leaving nested controls, SVGs and data intact.
    const updates = [];
    for (const element of document.querySelectorAll('[data-success-rule]')) {
      updates.push(() => { element.textContent = t(
        'Q2 accepts a correct object location or a submitted position within 2 m of an accepted target’s center in the horizontal plane. Q3 requires completing both stages in order and passing within 2 m of each target’s footprint during its stage. Both tasks have a 600 s limit.',
        'Q2는 제출 위치가 정답이거나 정답 물체 중심에서 수평 거리 2m 이내이면 성공입니다. Q3는 두 단계를 순서대로 완료하고 각 단계에서 해당 목표 물체의 바닥 투영 영역까지 2m 이내로 접근해야 합니다. 두 과제의 제한 시간은 600초입니다.'
      ); });
    }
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
  // Display one scope per home. Resolve saved links that still contain a dataset tag.
  const homeId = scene => 'hb' + scene.split('_').at(-1);
  const scopes = () => ({all:t('All homes','전체 환경'), hb1:'HB1', hb2:'HB2'});
  function resolveScope(db, value) {
    const id = Object.hasOwn(db.tags, value) ? homeId(db.tags[value]) : value;
    return Object.hasOwn(scopes(), id) && db.views[id] ? id : 'all';
  }
  // Keep the original identifier in the data. Shared links use the same numeric
  // query suffix, which uniquely identifies a query within each home.
  const publicId = (id, scene) => id.replace(/^[^-]+-/, homeId(scene) + '-');
  return {t, link, init, homeId, scopes, resolveScope, publicId, rateNames, rateHeaders};
})();
