export const report = './evaluation.html';
export const loadError = () => RoseLanguage.t('Could not load the dataset. Please refresh the page in a moment.', '데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.');

async function json(url) {
  const response = await fetch(url + '?v=20261223-1657');
  if (!response.ok) throw new Error(url + ' ' + response.status);
  return response.json();
}

export const loadData = () => json('./data/evaluation.json');

let group, tracks, previous;
export function loadTracks(questionId) {
  if (group !== questionId) {
    group = questionId;
    tracks = json('./routes/' + group + '.json').catch(error => {
      if (group === questionId) group = null;
      throw error;
    });
  }
  return tracks;
}

export async function loadPath(r, link) {
  if (previous) URL.revokeObjectURL(previous);
  link.hidden = true;
  link.dataset.id = r.id;
  const samples = (await loadTracks(r.question_id))[r.id].map(([t,x,y]) => [t/100, x/100, y/100]);
  if (link.dataset.id === r.id) {
    const csv = 't_s,x_m,y_m\r\n' + samples.map(p => p.join(',')).join('\r\n');
    previous = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
    link.href = previous;
    link.download = r.id + '.csv';
    link.hidden = false;
  }
  return samples;
}
