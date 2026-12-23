import { Scene } from './scene.js?v=2';
import { report as rReport, loadData, loadPath, loadError } from './source.js?v=3';

const {t, link: languageLink} = RoseLanguage;
const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const formats = [1,2,3].map(n => new Intl.NumberFormat('en-US', {useGrouping:false,minimumFractionDigits:n,maximumFractionDigits:n}));
const fmt = (n, digits = 1) => Number.isFinite(n) ? formats[digits-1].format(Number(n.toFixed(10))) : '—';
const pct = n => Number.isFinite(n) ? fmt(n) + '%' : '—';
const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const press = (key, value) => all('[data-' + key + ']').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === value));
function options(id, pairs, preferred = $(id).value) {
  const sel = $(id);
  sel.replaceChildren(...pairs.map(([v, title]) => new Option(title, String(v))));
  if (pairs.some(([v]) => String(v) === String(preferred))) sel.value = preferred;
}

const names = {sysnav:'SysNav', frontier:'Frontier', room:'Room', hull:'Hull', room_hull_R2:'ROSE-Nav R2'};
const rose = 'room_hull_R2';
function scopeLabels() {
  const hb = t('Home Building', '홈빌딩');
  return {all:t('All homes', '전체 환경'), hb1:hb+' 1 · v38 + v48', hb2:hb+' 2 · v39 + v49',
    base:t('Original','기존')+' · v38 + v39', added:t('Added','신규')+' · v48 + v49',
    v38:'v38 · '+hb+' 1', v39:'v39 · '+hb+' 2', v48:'v48 · '+hb+' 1', v49:'v49 · '+hb+' 2'};
}
const taskTitles = () => [t('Numerical','수량 추정'), t('Object finding','물체 찾기'), t('Instruction following','순차 이동')];
const tasks = ['Q1', 'Q2', 'Q3'];
const stageKeys = ['Entry','First','Conditional'];
const columns = {
  Q1:['Acc','MAE','VR','Time','OFC','OFC_T','AUC'],
  Q2:['SR','SPT','AT','OFC','OFC_T','AUC','LocAcc','SPL'],
  Q3:['SR','SPT','AT','OFC','OFC_T','AUC',...stageKeys],
  micro:['SR','SPT','AT'],
};
const csvNames = {MAE:'MAE_v',Time:'Time (s)',AT:'AT (s)',OFC:'OFC_original',OFC_T:'OFC(T)',AUC:'AUC_OFC',
  planar_coverage:'OFC(T)_2D_matched_GT',planar_auc:'AUC_OFC_2D_matched_GT',
  height_coverage:'OFC(T)_height_50mm',height_auc:'AUC_OFC_height_50mm',
  LocAcc:'LocAcc@0.5m',Entry:'Room time (s)',First:'Step 1 SR',Conditional:'Conditional SR'};
const metricLabels = () => ({MAE:'MAE<sub>v</sub>',Time:'Time (s)',AT:'AT (s)',OFC:t('Original OFC','기존 OFC'),OFC_T:'OFC(T)',AUC:'AUC<sub>OFC</sub>',
  planar_coverage:'2D OFC(T)',planar_auc:'2D AUC',height_coverage:t('Height-aware OFC(T)','높이 OFC(T)'),height_auc:t('Height-aware AUC','높이 AUC'),
  LocAcc:'LocAcc@0.5m',Entry:t('Room entry (s)','방 진입 (s)'),First:t('Stage 1 SR','1단계 SR'),Conditional:t('Conditional SR','조건부 SR')});
const groups = {main:['Acc','SR','SR'],
  time:['Time','AT','AT'],steps:stageKeys};
const observation = {height:['height_coverage','height_auc'],planar:['planar_coverage','planar_auc'],original:['OFC_T','AUC']};
const precision = k => k === 'MAE' ? 3 : Object.values(observation).flat().includes(k) ? 2 : 1;
const stepTitles = () => [t('Room entry','첫 목표 방 진입'), t('Stage 1 success','1단계 성공'), t('Conditional success','조건부 성공')];
const lower = k => ['Time','AT','Entry','MAE'].includes(k);
const arrow = k => lower(k) ? ' ↓' : ' ↑';
const howMany = view => tasks.reduce((n,q) => n + view.counts[q][0], 0);
const mode = () => $('criterion').value;
const key = () => $('scope').value;
const weight = () => db.sets[key()].length === 1 ? 'seed' : 'question';
const spreadLabel = () => weight() === 'seed' ? t('SD across seeds','시드 간 표준편차') : t('SD across queries','질의 간 표준편차');
const countLabel = n => weight() === 'seed' ? t('Valid seeds · '+n, '유효 시드 '+n+'개') : t('Valid queries · '+n,'유효 질의 '+n+'개');
const srMode = () => mode() === 'near' ? t('Near SR','근접 SR') : t('Strict SR','엄격 SR');
const current = () => db.views[key()][weight()];
function scores(q) {
  const rows = current().modes[mode()][q];
  const extra = db.visibility[key()][weight()][q];
  if (!extra) return rows;
  return rows.map((r,i) => ({...r, ...extra[i], stats:{...r.stats,...extra[i].stats}}));
}
function metricKeys(q, exportAll = false) {
  // The stage charts and full CSV retain the auxiliary Q3 metrics.
  const keys = exportAll ? columns[q] : columns[q].filter(k => k !== 'VR' && !stageKeys.includes(k));
  const pairs = exportAll ? ['original','planar','height'] : [sight === 'original' ? 'original' : 'planar','height'];
  return keys.flatMap(k => k === 'OFC_T' ? pairs.flatMap(v => observation[v]) : k === 'AUC' ? [] : [k]);
}
function observed(row) {
  const variant = $('curveMode').value;
  if (variant === 'original') return row;
  return {coverage:row[variant+'_coverage'], auc:row[variant+'_auc'],
    curve:variant === 'height' ? row.height_curve : (row.planar_curve ?? row.curve)};
}
const passed = r => r.task === 'Q1' ? r.correct : r['s_' + mode()];
const scene = new Scene();
let db, questions, selectedRun, selectedPolicy = rose, stat = 'main', task = 'Q2', page = 1, sight = 'height';

// Use the original report's aggregates and its eligible groups. The cards
// never average across policies, buildings or seeds in the browser.
function chart(q, metric, title) {
  const stats = scores(q).map(r => r.stats[metric] || [null, null, 0]);
  const vals = stats.map(s => s[0]);
  const digits = precision(metric);
  const ours = db.policies.indexOf(rose), value = vals[ours], baseline = vals[db.policies.indexOf('sysnav')];
  const seconds = lower(metric);
  const max = seconds ? Math.max(1, ...vals.filter(Number.isFinite)) : 100;
  let comparison = '';
  if (Number.isFinite(value) && Number.isFinite(baseline)) {
    const diff = +(value - baseline).toFixed(digits);
    const bad = seconds ? diff > 0 : diff < 0;
    comparison = '<span class="delta' + (bad ? ' loss' : '') + '">' + (diff > 0 ? '+' : '') +
      fmt(diff,digits) + (seconds ? t(' s','초') : t(' pp','%p')) + '</span><span class="compare">' + t('vs. SysNav','SysNav 대비') + '</span>';
  }
  const order = [ours, ...db.policies.map((_,i) => i).filter(i => i !== ours)];
  const bars = order.map(i => {
    const [,sd,n] = stats[i];
    const bar = Math.min(100, Math.max(0, (vals[i] || 0) * 100 / max));
    return '<div class="barLabel' + (i === ours ? ' ours' : '') + '"><span>' + names[db.policies[i]] +
      '</span><span class="track"><i style="--value:' + bar + '%"></i></span><b title="' + countLabel(n) + '">' +
      fmt(vals[i],digits) + (sd == null ? '' : '<small>±' + fmt(sd,digits) + '</small>') + '</b></div>';
  }).join('');
  const unit = q === 'Q3' && metric === 'SR' ? t('Final SR','최종 SR') : metric === 'Entry' ? 'Time' : (metricLabels()[metric] || metric);
  return '<article class="card chartCard"><div class="badgeLine"><span class="tag">' + q + '</span><h3>' + title +
    '</h3><span class="unit">' + unit + arrow(metric) + '</span></div><div class="big"><strong>' + fmt(value,digits) +
    '<small>' + (value == null ? '' : seconds ? t('s','초') : '%') + '</small></strong>' + comparison + '</div>' + bars + '</article>';
}

function homeSummary() {
  const scopes = ['all','hb1','hb2'];
  $('tables').hidden = !scopes.every(id => db.views[id]?.question);
  if ($('tables').hidden) return;
  $('tableMode').value = mode();
  $('compareHomes').href = languageLink(rReport + '?layout=homes&weight=question&mode=' + mode() + '#all');
  const headers = ['Q1 Acc', 'Q2 SR', t('Q3 Final SR','Q3 최종 SR')];
  $('homeTables').innerHTML = scopes.map(id => {
    const v = db.views[id].question;
    const title = id === 'all' ? t('Combined','통합') : id.toUpperCase();
    const versions = id === 'all' ? 'HB1 + HB2' : db.sets[id].join(' + ');
    const trials = v.n.toLocaleString('en-US');
    const meta = t(`${howMany(v)} queries · ${trials} matched trials`, `질의 ${howMany(v)}개 · 공통 시행 ${trials}회`);
    const cols = tasks.map((task,i) => {
      const scores = v.modes[mode()][task].map(row => row.stats[groups.main[i]] || [null,null,0]);
      const best = Math.max(...scores.map(([m]) => m).filter(Number.isFinite));
      return scores.map(([mean,sd]) => {
        const win = Number.isFinite(mean) && Math.abs(mean-best)<1e-9;
        return `<td class="${win?'win':''}">${fmt(mean)}<small>${Number.isFinite(sd)?'± '+fmt(sd):'—'}</small></td>`;
      });
    });
    const rows = db.policies.map((p,i) => `<tr class="${p===rose?'ours':''}"><th scope="row">${names[p]}</th>${cols.map(c => c[i]).join('')}</tr>`).join('');
    return `<article class="card" data-home="${id}">
      <div><h3 id="home-${id}">${title} <span>${versions}</span></h3><p class="fine">${meta}</p></div>
      <table aria-labelledby="home-${id}"><thead><tr><th scope="col">${t('Policy','정책')}</th>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody></table></article>`;
  }).join('');
}

function charts() {
  const v = current();
  const total = howMany(v);
  const visibility = stat === 'coverage' || stat === 'auc';
  const coverageKey = sight === 'original' ? 'coverage' : sight + '_coverage';
  const eligible = new Set(db.runs.filter(r => db.sets[key()].includes(r.tag) && (weight() === 'seed' || r.common)
    && r[coverageKey] != null).map(r => JSON.stringify([r.scene,r.task,r.query]))).size;
  const metrics = visibility ? tasks.map(() => observation[sight][stat === 'auc' ? 1 : 0]) : groups[stat];
  $('sightBar').hidden = !visibility;
  $('sightNote').textContent = {
    height:t('Camera at 0.85 m · Object center height · ±5 cm tolerance','카메라 0.85m · 물체 중심 높이 · 차단 허용폭 ±5cm'),
    planar:t('Uses the same ground-truth objects as the height-aware model.','높이 반영 방식과 동일한 정답 물체로 비교합니다.'),
    original:t('Uses the original ground truth and skips queries with missing object IDs.','기존 R의 GT를 사용합니다. ID가 없는 문항은 제외합니다.')
  }[sight];
  press('sight', sight);
  const n = v.n.toLocaleString('en-US');
  const matched = weight() === 'question';
  $('cohort').textContent = 'ROSE-Nav R2 · ' +
    t(total+' queries · '+n+(matched ? ' matched trials · Equal query weights' : ' trials')+' · Mean ± ',
      '질의 '+total+'개 · '+n+'회 · '+(matched ? '공통 시행, 질의 동일 가중 · ' : '')+'평균 ± ') + spreadLabel();
  const titles = stat === 'steps' ? stepTitles() : taskTitles();
  $('charts').innerHTML = metrics.map((k,i) => chart(stat === 'steps' ? 'Q3' : tasks[i], k, titles[i])).join('');
  const notes = {
    main:t('Q1 measures exact count accuracy. Q2 measures object finding success. Q3 requires reaching both goals in order.',
      'Q1은 수량 정답률, Q2는 물체 찾기 성공률, Q3는 두 목표에 순서대로 도달한 최종 성공률입니다.'),
    coverage:t(`OFC(T) measures the share of target footprint points visible within the time budget. Coverage is available for ${eligible} of ${total} queries.`,
      `OFC(T)는 제한 시간 안에 관측 기회가 있었던 목표 물체의 외곽점 비율입니다. ${eligible}/${total}개 질의에 외곽점이 있습니다.`),
    auc:t(`Earlier coverage increases AUC. The calculation includes ${eligible} queries with footprint data.`,
      `관측 범위가 일찍 넓어질수록 AUC가 커집니다. 외곽점이 있는 ${eligible}개 질의만 반영했습니다.`),
    time:t('Q1 averages response time and assigns 600 s to missing or invalid answers. Q2 and Q3 average completion time over successful trials.',
      'Q1은 미응답을 600초로 포함한 평균 응답 시간, Q2와 Q3는 성공한 시행의 평균 완료 시간입니다.'),
    steps:t(`Room entry time covers ${v.counts.Q3[3]} queries that started outside the first goal room. Stage 1 SR measures first-goal success. Conditional SR measures how often those trials reached the second goal.`,
      `첫 목표 방 밖에서 출발한 ${v.counts.Q3[3]}개 질의로 진입 시간을 측정합니다. 1단계 성공률은 첫 목표에 도달한 비율이고, 조건부 성공률은 그중 두 번째 목표까지 도달한 비율입니다.`)
  };
  $('formula').textContent = notes[stat] + t(' Changes are relative to SysNav.',' 증감은 SysNav 대비 차이입니다.') +
    (!matched && db.views[key()].question.omitted ? t(' Trial counts vary by policy.',' 정책별 시행 수가 다릅니다.') : '');
  const params = new URLSearchParams({weight:weight(),mode:mode(),baseline:sight === 'original'?'original':'planar',chart:sight});
  $('openR').href = $('report').href = languageLink(rReport + '?' + params + '#' + key());
  press('stat', stat);
  homeSummary();
}

function metrics() {
  const rows = scores(task), cols = metricKeys(task);
  const best = cols.map(k => {
    const values = rows.map(r => r.stats[k]?.[0]).filter(Number.isFinite);
    return lower(k) ? Math.min(...values) : Math.max(...values);
  });
  const label = metricLabels();
  const head = [t('Policy','정책'),t('Queries','질의'),t('Trials','시행'),...cols.map(k => (observation.original.includes(k) ? t('Original ','원본 ') : '') +
    (task === 'Q3' && k === 'SR' ? t('Final SR','최종 SR') : label[k] || k) + arrow(k))];
  const missing = rows.reduce((n,row) => n + (row.planar ?? row.covered) - row.covered, 0);
  $('tableNote').hidden = task === 'micro';
  const original = sight === 'original';
  $('tableNote').textContent = t(
    'Compare height-aware coverage with 2D coverage using '+(original ? 'the original' : 'matched')+' ground truth.' +
      (missing ? original ? ` Original 2D scores omit ${missing} HB2 red pillow trials.` :
        ` Both models use object IDs 85 and 213 for ${missing} HB2 red pillow trials.` : ''),
    (original ? '기존 R의 2D 값' : '동일 GT의 2D 값')+'과 높이 반영 값을 비교합니다.' +
      (missing ? original ? ` 기존 2D 집계에서는 HB2 빨간 베개 ${missing}회가 제외됩니다.` :
        ` 두 방식 모두 HB2 빨간 베개 ${missing}회에 GT 85, 213을 적용했습니다.` : ''));
  $('metrics').innerHTML = '<table aria-label="' + task + t(' metrics by policy',' 정책별 지표') + '"><thead><tr>' +
    head.map((s,i) => '<th scope="col" class="'+ (observation.height.includes(cols[i-3])?'height':'') +'">' + s + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((row,i) => {
      const p = db.policies[i];
      return '<tr class="' + (p === rose ? 'ours' : '') + '"><th scope="row">' + names[p] +
        '</th><td>' + row.q + '</td><td>' + row.n + '</td>' + cols.map((k,j) => {
          const [mean, sd, n] = row.stats[k] || [null, null, 0];
          const digits = precision(k);
          const count = observation.height.includes(k) ? row.height : observation.planar.includes(k) ? row.planar :
            observation.original.includes(k) ? row.covered : null;
          const title = countLabel(n) + (count == null ? '' :
            t(` · Coverage available for ${count}/${row.n} trials`, ` · 관측 지표 산출 ${count}/${row.n}회`));
          return '<td data-key="' + k + '" class="' + (mean != null && Math.abs(mean - best[j]) < 1e-9 ? 'win' : '') + '" title="' + title + '">' + fmt(mean,digits) +
            (sd == null ? '' : '<small> ±' + fmt(sd,digits) + '</small>') + '</td>';
        }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  const omitted = current().omitted;
  $('legend').textContent = t('Mean ± ','평균 ± ') + spreadLabel() +
    t(' · Rates in % ± pp · Time in seconds · MAE in objects · Green marks the best in each column',
      ' · 비율 % ± %p · 시간 초 · MAE 개수 · 녹색은 지표별 최고 성능') +
    (omitted ? t(` · ${omitted} unmatched trials excluded`, ` · 공통 조건 외 ${omitted}회 제외`) : '');
  press('task', task);
}

function exportResults() {
  const rows = [['version','weighting','criterion','task','policy','questions','runs','metric','mean','seed_sd','valid_groups','question_sd']];
  for (const q of Object.keys(columns)) {
    const group = q === 'micro' ? (weight() === 'seed' ? 'Q2+Q3 micro' : 'Q2+Q3 macro') : q;
    scores(q).forEach((row,i) => {
      for (const k of metricKeys(q,true)) {
        const [mean,sd,n] = row.stats[k] || [null,null,0];
        rows.push([db.sets[key()].join('+'),weight(),mode(),group,db.policies[i],row.q,row.n,csvNames[k] || k,
          mean,weight() === 'seed' ? sd : null,n,weight() === 'question' ? sd : null]);
      }
    });
  }
  const a = document.createElement('a');
  const csv = rows.map(row => row.map(x => '"' + String(x ?? '').replaceAll('"','""') + '"').join(',')).join('\r\n');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], {type:'text/csv;charset=utf-8'}));
  a.download = 'rose_nav_' + key() + '_' + weight() + '_' + mode() + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function curve() {
  if (!selectedRun) return;
  const r = observed(selectedRun);
  const T = selectedRun.task === 'Q3' ? 600 : 420;
  $('coverageNote').textContent = 'OFC(T) ' + pct(r.coverage) + ' · AUC ' + pct(r.auc) + ' · ' + T + t(' s budget','초 기준');
  if (r.coverage == null) {
    $('curve').innerHTML = '<p class="empty">' + t('No coverage data for this visibility model.','이 기준으로 계산할 수 있는 관측 기록이 없습니다.') + '</p>';
    return;
  }
  const w = Math.max(250, $('curve').clientWidth), right = w - 20;
  const x = t => 36 + t / T * (right - 36);
  const y = n => 130 - n * 1.16;
  const axes = [0,25,50,75,100].map(n => '<text x="29" y="' + (y(n)+4) + '" text-anchor="end">' + n +
    '%</text><path stroke="#e4e6ef" stroke-width="1" d="M36 ' + y(n) + 'H' + right + '"/>').join('') +
    [0,1,2,3,4].map(i => '<text x="' + x(i*T/4) + '" y="151" text-anchor="middle">' + (i*T/4) + 's</text>').join('');
  let level = 0, d = 'M36 130';
  for (const [t, inc] of r.curve) {
    level += inc;
    d += 'H' + x(t) + 'V' + y(level);
  }
  d += 'H' + right;
  $('curve').innerHTML = '<svg viewBox="0 0 ' + w + ' 158" role="img" aria-label="' + t('Cumulative OFC over time ', '시간에 따른 누적 OFC ') + pct(r.coverage) + '">' +
    '<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#ff688b" stop-opacity=".38"/>' +
    '<stop offset="1" stop-color="#ff688b" stop-opacity=".04"/></linearGradient></defs>' + axes +
    '<path fill="url(#area)" d="' + d + 'V130Z"/><path d="' + d + '" stroke="#f34470" fill="none" stroke-width="2.5"/>' +
    '<circle cx="' + right + '" cy="' + y(level) + '" r="4" fill="#f34470"/></svg>';
}

function selectRun(policy) {
  const q = questions[+$('runQuery').value];
  if (!q) return;
  const runs = q.runs.filter(r => r.seed === +$('seed').value);
  const r = runs.find(r => r.policy === policy) || runs[0];
  if (!r) return;
  selectedPolicy = r.policy;
  $('policies').innerHTML = db.policies.map(p => {
    const row = runs.find(u => u.policy === p);
    const start = '<button class="method" data-policy="' + p + '"';
    if (!row) return start + ' disabled><b>' + names[p] + '</b><span>' + t('No trial','기록 없음') + '</span></button>';
    const time = row.task === 'Q1' ? row.tau : row.elapsed_s;
    return start + ' aria-pressed="' + (p === r.policy) + '"><b>' + names[p] + '</b><span>' + fmt(time) + ' s</span>' +
      '<span>OFC(T) ' + pct(observed(row).coverage) + '</span>' + (passed(row) ? '<em>' + t('Pass','성공') + '</em>' : '<em class="fail">' + t('Fail','실패') + '</em>') + icon('chev') + '</button>';
  }).join('');
  const first = r['first_' + mode()];
  const info = r.task === 'Q1' ? t('Answer ','응답 ') + (r.pred ?? t('None','없음')) + t(' · Ground truth ',' · 정답 ') + r.gt :
    r.task === 'Q2' ? t('Initial position error ','최초 위치 오차 ') + (r.distance == null ? (r.loc == null ? '—' : t('No answer','미응답')) : fmt(r.distance,3)+' m') :
    t('Stage 1 ','1단계 ') + (first == null ? '—' : first ? t('Pass','통과') : t('Fail','실패')) +
      t(' · Room entry ',' · 첫 방 진입 ') + (r.entry == null ? t('N/A','대상 외') : r.entry >= 600 ? t('No entry','미진입') : fmt(r.entry)+t('\u00a0s','초'));
  $('runDetails').textContent = names[r.policy] + ' · ' + (r.task === 'Q1' ? '' : srMode()+' · ') + info;
  $('sceneTag').textContent = r.tag + ' · ' + r.task + t(' · Seed ',' · 시드 ') + r.seed + (r.path_length_m == null ? '' : ' · ' + fmt(r.path_length_m) + ' m');
  if (r === selectedRun) return;
  selectedRun = r;
  $('sceneLabel').textContent = $('runBadge').textContent = names[r.policy];
  $('sceneTag').title = r.query;
  press('house', r.scene.split('_').at(-1));
  scene.load(r.scene, loadPath(r, $('rawRun')));
  curve();
}

function seeds(preferred) {
  const q = questions[+$('runQuery').value];
  if (!q) return;
  const ids = [...new Set(q.runs.map(r => r.seed))].sort((a,b) => a-b);
  options('seed', ids.map(n => [n,t('Seed ','시드 ') + n]), preferred);
  $('runQuery').title = q.query;
  $('queryText').textContent = q.query;
  selectRun(selectedPolicy);
}

function queries(preferred, seed) {
  const subset = questions.filter(q => q.tag === $('version').value);
  const choices = tasks.filter(t => subset.some(q => q.task === t));
  options('runTask', choices.map(t => [t,t]));
  const eligible = subset.filter(q => q.task === $('runTask').value);
  const demo = eligible.find(q => /TV in the bedroom and go to the towel|coffee table .*then go to a bed/.test(q.query));
  options('runQuery', eligible.map(q => [q.id, q.query]), preferred ?? demo?.id);
  seeds(seed);
}

function openQuestion(id, run) {
  const q = questions[id];
  selectedPolicy = run?.policy || rose;
  $('version').value = q.tag;
  // A previous version may have had fewer tasks.
  options('runTask', tasks.map(t => [t,t]), q.task);
  queries(id, run?.seed);
}

const terms = {'침실':'bedroom','안방':'bedroom','거실':'living room','주방':'kitchen','화장실':'bathroom','변기':'toilet',
  '화분':'potted plant','램프':'lamp','조명':'lamp','침대':'bed','의자':'chair','수건':'towel','소파':'sofa',
  '에어컨':'air conditioner','테이블':'table','책상':'desk','와인':'wine','화장대':'dressing table','옷장':'wardrobe','주전자':'kettle'};
function search(reset = false) {
  if (reset) page = 1;
  const words = $('filter').value.trim().toLowerCase().split(/\s+/).map(x => terms[x] || x);
  const rows = questions.filter(q => ($('findTag').value === 'all' || q.tag === $('findTag').value) &&
    ($('findTask').value === 'all' || q.task === $('findTask').value) && words.every(w => q.query.toLowerCase().includes(w)));
  $('found').textContent = rows.length + t('','개');
  const n = rows.reduce((acc,q) => acc + q.runs.length, 0);
  const extra = rows.reduce((acc,q) => acc + q.runs.filter(r => !r.common).length, 0);
  const formatted = n.toLocaleString('en-US');
  $('searchNote').textContent = t(
    `${formatted} scored trials` + (extra ? ` (including ${extra} unmatched)` : '') + ' · Successes / trials · ',
    `전체 채점 ${formatted}회` + (extra ? ` (공통 조건 밖 ${extra}회 포함)` : '') + ' · 성공 / 시행 · ') + srMode();
  const size = 8;
  const header = [t('Version','버전'),t('Query','질의'),...db.policies.map(p => names[p]),t('Replay','주행')];
  $('queryTable').innerHTML = !rows.length ? '<p class="empty">' + t('No matching queries.','조건에 맞는 질의가 없습니다.') + '</p>' :
    '<table aria-label="' + t('Success counts by query','질의별 성공 횟수') + '"><thead><tr>' + header.map(h => '<th scope="col">' + h + '</th>').join('') +
    '</tr></thead><tbody>' + rows.slice((page-1)*size, page*size).map(q => {
      const ratios = db.policies.map(p => {
        const runs = q.runs.filter(r => r.policy === p);
        const ok = runs.filter(passed).length;
        return '<td class="' + (runs.length && ok === runs.length ? 'win' : '') + '"><span class="methodName" aria-hidden="true">' +
          names[p].replace('ROSE-Nav R2','ROSE R2') + '</span>' + (runs.length ? ok + ' / ' + runs.length : '—') + '</td>';
      }).join('');
      return '<tr><td>' + escape(q.tag) + ' · ' + q.task + '</td><td lang="en">' + escape(q.query) + '</td>' + ratios +
        '<td><a href="#replay" data-question="' + q.id + '">' + t('View','보기') + icon('right') + '</a></td></tr>';
    }).join('') + '</tbody></table>';
  const count = Math.ceil(rows.length / size);
  $('pages').innerHTML = count < 2 ? '' : Array.from({length:count}, (_,i) =>
    '<button data-page="' + (i+1) + '"' + (page === i+1 ? ' aria-current="page"' : '') + '>' + (i+1) + '</button>').join('');
}

function navigation() {
  const toggle = visible => {
    $('nav').classList.toggle('open', visible);
    $('menuButton').setAttribute('aria-expanded', visible);
    $('menuButton').setAttribute('aria-label', visible ? t('Close menu','메뉴 닫기') : t('Open menu','메뉴 열기'));
  };
  $('menuButton').onclick = () => toggle(!$('nav').classList.contains('open'));
  $('nav').onclick = () => toggle(false);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
  const links = all('#nav a[href^="#"]');
  function active() {
    const current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2 ?
      links.at(-1) : links.filter(a => $(a.hash.slice(1)).getBoundingClientRect().top < 115).at(-1) || links[0];
    links.forEach(a => a === current ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  }
  active();
  window.addEventListener('scroll', active, {passive:true});
  $('guideBtn').onclick = () => $('guide').showModal();
  $('close').onclick = () => $('guide').close();
  $('guide').onclick = e => {
    const bounds = $('guide').getBoundingClientRect();
    if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) $('guide').close();
  };
}

function wire() {
  $('scope').onchange = () => { charts(); metrics(); };
  $('tableMode').onchange = () => {
    $('criterion').value = $('tableMode').value;
    $('criterion').dispatchEvent(new Event('change'));
  };
  $('criterion').onchange = () => { charts(); metrics(); search(); selectRun(selectedPolicy); };
  $('export').onclick = exportResults;
  $('curveMode').onchange = () => { selectRun(selectedPolicy); curve(); };
  all('[data-sight]').forEach(b => b.onclick = () => {
    sight = b.dataset.sight;
    $('curveMode').value = sight;
    charts(); metrics(); selectRun(selectedPolicy); curve();
  });
  all('[data-stat]').forEach(b => b.onclick = () => {
    stat = b.dataset.stat;
    if (stat === 'steps') task = 'Q3';
    charts(); metrics();
  });
  all('[data-task]').forEach(b => b.onclick = () => { task = b.dataset.task; metrics(); });
  all('[data-house]').forEach(b => b.onclick = () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    const tags = [...$('version').options].map(o => o.value).filter(t => db.tags[t] === 'home_building_' + b.dataset.house);
    const cohort = Object.values(db.sets).find(v => v.length === 2 && v.includes($('version').value) && v.some(t => tags.includes(t)));
    $('version').value = tags.find(t => cohort?.includes(t)) || tags[0];
    queries();
  });
  $('version').onchange = $('runTask').onchange = () => queries();
  $('runQuery').onchange = () => seeds();
  $('seed').onchange = () => selectRun(selectedPolicy);
  $('policies').onclick = e => {
    const b = e.target.closest('[data-policy]');
    if (b) selectRun(b.dataset.policy);
  };
  $('showRoute').onclick = () => { scene.pause(); scene.play(); };
  new ResizeObserver(curve).observe($('curve'));
  $('filter').oninput = $('findTag').onchange = $('findTask').onchange = () => search(true);
  $('queryTable').onclick = e => {
    const a = e.target.closest('[data-question]');
    if (a) openQuestion(+a.dataset.question);
  };
  $('pages').onclick = e => {
    if (!e.target.dataset.page) return;
    page = +e.target.dataset.page;
    search();
    $('queries').scrollIntoView();
  };
}

function buildingSummary(tags) {
  // Use inventory counts, independent of the selected scoring mode and number of seeds.
  const scenes = [...new Set(tags.map(tag => db.tags[tag]))].sort();
  const totals = tasks.map(() => 0);
  function row(name, versions, counts) {
    const sum = counts.reduce((a,b) => a+b, 0);
    return '<tr><th scope="row">' + escape(name) +
      (versions.length ? '<small>' + escape(versions.join(' + ')) + '</small>' : '') +
      '</th>' + [...counts,sum].map(n => '<td>' + n + '</td>').join('') + '</tr>';
  }
  $('buildingRows').innerHTML = scenes.map(scene => {
    const versions = tags.filter(t => db.tags[t] === scene);
    const counts = tasks.map((task,i) => {
      const n = versions.reduce((sum,t) => sum + db.views[t].seed.counts[task][0], 0);
      totals[i] += n;
      return n;
    });
    return row(t('Home Building ','홈빌딩 ') + scene.split('_').at(-1), versions, counts);
  }).join('');
  $('buildingTotal').innerHTML = row(t('Total','전체'), [], totals);
}

function dataSummary(tags) {
  buildingSummary(tags);
  const n = db.runs.length.toLocaleString('en-US');
  const target = questions.length * db.policies.length * 5;
  const total = target.toLocaleString('en-US');
  const rate = pct(db.runs.length * 100 / target);
  $('seedSummary').hidden = !db.views.all;
  $('seedCount').textContent = t(n+' / '+total+' trials scored · '+rate, n+' / '+total+'회 채점 · '+rate);
  $('seedBar').max = target;
  $('seedBar').value = db.runs.length;
  $('seedDetail').href = languageLink(rReport + '?weight=question&mode=near#all');
  const texts = new Set(questions.map(q => q.query)).size;
  const full = db.runs.filter(r => r.common).length.toLocaleString('en-US');
  const scopes = Object.keys(db.views).length;
  $('questionFile').textContent = t(`${questions.length} queries · ${texts} unique prompts`, `${questions.length}개 질의 · 영어 ${texts}문장`) + ' · CSV';
  $('trialFile').textContent = t(`${n} trials by policy and seed`, `${n}회 · 정책과 시드별`) + ' · CSV';
  $('metricFile').textContent = t(`${scopes} scopes · Near and strict`, `${scopes}개 범위 · 근접과 엄격`) + ' · CSV';
  $('dataSummary').textContent = t(`${full} matched trials out of ${n} · View by version`, `전체 ${n}회 중 공통 시행 ${full}회 · 버전별 상세 보기`);
  const head = [t('Version','버전'),t('Home','환경'),...tasks,t('Queries','질의 합계'),t('All trials','전체 시행'),t('Matched trials','공통 시행')];
  $('breakdown').innerHTML = '<table aria-label="' + t('Queries and trials by version','버전별 질의와 시행 수') + '"><thead><tr>' +
    head.map(h=>'<th>'+h+'</th>').join('') + '</tr></thead><tbody>' +
    [...tags].sort((a,b) => db.tags[a].localeCompare(db.tags[b])).map(tag => {
      const v = db.views[tag];
      return '<tr><th scope="row">' + escape(tag) + '</th><td>' + t('Home Building ','홈빌딩 ') + escape(db.tags[tag].split('_').at(-1)) + '</td>' +
        tasks.map(q => '<td>' + v.seed.counts[q][0] + '</td>').join('') +
        '<td>' + howMany(v.seed) + '</td><td>' + v.seed.n + '</td><td>' + v.question.n + '</td></tr>';
    }).join('') + '</tbody></table>';
}

function localizeFilters(tags, scope, version) {
  all('.sensitivityLink').forEach(a => a.href = languageLink('./sensitivity.html'));
  const scopes = scopeLabels();
  options('scope', Object.entries(scopes).filter(([k]) => db.views[k]), scope);
  options('version', tags.map(tag => [tag,scopes[tag]]), version);
  options('findTag', [['all',t('All versions','전체 버전')],...tags.map(tag => [tag,tag])]);
  if (!db.views.all) $('totalRuns').nextElementSibling.textContent = t('Selected trials','선택 범위 시행');
  dataSummary(tags);
}

const retiredMessage = () => t('This trial is no longer available. The map shows an example route.',
  '요청한 시행은 현재 데이터셋에 없습니다. 지도에는 기본 예시 경로가 표시됩니다.');
function updateLanguage() {
  $('menuButton').setAttribute('aria-label', $('nav').classList.contains('open') ? t('Close menu','메뉴 닫기') : t('Open menu','메뉴 열기'));
  scene.localize();
  if (!questions?.length) {
    if (!$('failure').hidden) showLoadError();
    return;
  }
  if (!$('failure').hidden) $('failure').textContent = retiredMessage();
  localizeFilters([...$('version').options].map(opt => opt.value));
  charts(); metrics(); search();
  seeds($('seed').value);
  curve();
}

async function init() {
  db = await loadData();
  if (!db.visibility) throw new Error('The report must include height-aware metrics.');
  const groups = new Map();
  for (const r of db.runs) {
    const id = JSON.stringify([r.tag,r.task,r.query]);
    if (!groups.has(id)) groups.set(id, {id:groups.size, tag:r.tag, task:r.task, query:r.query, runs:[]});
    groups.get(id).runs.push(r);
  }
  questions = [...groups.values()];
  if (!questions.length) throw new Error('No scored queries found.');
  const tags = Object.keys(db.tags).filter(t => questions.some(q => q.tag === t)).sort();
  const params = new URLSearchParams(location.search);
  if (['main','coverage','auc','time','steps'].includes(params.get('stat'))) stat = params.get('stat');
  if ([...tasks,'micro'].includes(params.get('task'))) task = params.get('task');
  if (stat === 'steps') task = 'Q3';
  if (['height','planar','original'].includes(params.get('sight'))) sight = params.get('sight');
  $('curveMode').value = sight;
  const scope = params.get('scope') || 'all';
  localizeFilters(tags, scope, 'v38');
  if (params.get('mode') === 'strict') $('criterion').value = 'strict';
  all('[data-house]').forEach(b => b.disabled = !tags.some(t => db.tags[t] === 'home_building_' + b.dataset.house));
  const overview = db.views.all?.question ?? current();
  $('totalQuestions').textContent = howMany(overview);
  $('totalRuns').textContent = overview.n.toLocaleString('en-US');
  $('totalMethods').textContent = db.policies.length;
  charts(); metrics(); search(); wire();
  const selected = db.runs.find(r => r.id && r.id === params.get('trial'));
  if (selected) openQuestion(questions.find(q => q.runs.includes(selected)).id, selected);
  else {
    if (params.has('trial')) {
      // Old replay links may refer to a trial retired from the published dataset.
      $('failure').textContent = retiredMessage();
      $('failure').hidden = false;
      $('home').prepend($('failure'));
    }
    queries();
  }
  if (['#data','#buildings','#results','#tables','#replay','#queries'].includes(location.hash)) {
    $(location.hash.slice(1)).scrollIntoView({behavior:'instant'});
  }
}
function showLoadError() {
  $('failure').textContent = loadError();
  $('failure').hidden = false;
  $('mapState').textContent = t('Check the evaluation data','평가표를 확인해 주세요');
}

RoseLanguage.init(updateLanguage);
navigation();
init().catch(e => {
  console.error(e);
  showLoadError();
});
