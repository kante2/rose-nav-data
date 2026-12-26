// The diagram is illustrative. The two HB1 replays use the released trial data.
import { loadTracks } from './source.js?v=4';

export function createCoverageGuide(ui, db, scene, policy) {
  const fold = ui.querySelector('.rn-trials');
  const guide = ui.querySelector('.rn-guide');
  const slider = ui.querySelector('#rn-live-observation');
  const scrub = ui.querySelector('#rn-live-position');
  const play = ui.querySelector('.rn-play');
  const trackSlider = ui.querySelector('#rn-live-second');
  const trackTime = ui.querySelector('.rn-trial-clock');
  const clock = ui.querySelector('.rn-clock');
  const quiet=typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let progress=.575, animation=0, lastTime=0, preview=true, playing=false;
  let visual=null, plotCursor=null;
  const portrait = ui.querySelector('.rn-topview');
  const sample = ui.querySelector('.rn-toy-plot');
  const charts = [...ui.querySelectorAll('figure')];
  const T = 600;
  const question = 'v38-q3-11';
  const runs = [0, 2].map(seed => {
    const run = db.runs.find(r => r.question_id === question && r.policy === policy && r.seed === seed);
    return run && {id:run.id, scene:run.scene, seed, events:run.height_curve};
  });
  fold.hidden = runs.some(r => !r?.events?.length);
  const copy = {
    "ko": {
      "x": "시간 (초)",
      "y": "누적 OFC (%)",
      "when": "OFC 100% 도달 ",
      "unit": "초",
      "ofc": "오른쪽 끝점 · 두 주행 모두 600초 이내에 모든 표본점을 볼 수 있었습니다.",
      "auc": "곡선 아래 면적 · Seed 0은 더 일찍 100%에 도달해 시간 평균도 높습니다.",
      "play": "궤적 재생",
      "pause": "일시 정지",
      "resume": "이어 재생",
      "again": "다시 재생",
      "step": "다음 위치",
      "first": "처음 위치",
      "mapName": "HB1 시뮬레이션 주행 궤적",
      "planAlt": "로버가 테이블 왼쪽에서 아래쪽으로 이동합니다. 진한 점은 지금 볼 수 있는 점, 연한 점은 이전에 관측한 점, 빈 점은 아직 보지 못한 점입니다.",
      "curveAlt": "각 외곽점이 처음 보인 시각마다 증가하는 누적 OFC. 420초 기준 시간 평균은 ",
      "endValue": "최종",
      "count": "누적",
      "seek": "주행 시각"
    },
    "en": {
      "x": "Time (s)",
      "y": "Cumulative OFC (%)",
      "when": "100% OFC at ",
      "unit": " s",
      "ofc": "Endpoint · All sampled points were viewable by 600 s in both runs.",
      "auc": "Area under the curve · Seed 0 reached full coverage earlier, raising its time average.",
      "play": "Play path",
      "pause": "Pause",
      "resume": "Resume",
      "again": "Replay",
      "step": "Step",
      "first": "Start",
      "mapName": "Simulated HB1 trajectory",
      "planAlt": "One rover travels around the table. Solid points are viewable now, pale points were visible earlier, and open points have not yet been visible.",
      "curveAlt": "Cumulative coverage increases when new perimeter samples become viewable. Average over 420 seconds ",
      "endValue": "Final",
      "count": "Cumulative",
      "seek": "Playback time"
    }
  };
  function add(parent,tag,attrs,label) {
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([key,value])=>node.setAttribute(key,value));
    if(label!=null) node.textContent=label;
    parent.appendChild(node);
    return node;
  }
  function plate(parent,w,h,alt) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    svg.setAttribute('height',h);
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',alt);
    parent.replaceChildren(svg);
    return svg;
  }
  const radius=120;
  function pose(theta) {
    const c=Math.cos(theta),s=Math.sin(theta);
    const x=-radius*c, y=radius*s;
    const heading=Math.atan2(c,s)*180/Math.PI;
    return {x,y,heading,transform:'translate('+x+' '+y+') rotate('+heading+')'};
  }
  function robot(parent,theta,name) {
    const g=add(parent,'g',{class:name,transform:pose(theta).transform});
    for(const sign of [-1,1]) {
      for(const fore of [-1,1]) {
        const joint=add(g,'g',{transform:'scale('+fore+' '+sign+')'});
        add(joint,'rect',{x:7,y:6,width:8,height:11,rx:2.5,fill:'#555860'});
        add(joint,'rect',{x:3,y:11.5,width:14,height:5,rx:2.5,fill:'#292e36'});
        add(joint,'rect',{x:12.5,y:12.5,width:7,height:3,rx:1.5,fill:'#737780'});
      }
    }
    add(g,'rect',{x:-18,y:-9,width:36,height:18,rx:5,fill:'#363943',stroke:'#20242b','stroke-width':1});
    add(g,'rect',{x:-16,y:-7,width:26,height:14,rx:3,fill:'#eeeae5'});
    add(g,'rect',{x:-12,y:-4,width:6,height:8,rx:1,fill:'#b8b7b9'});
    add(g,'rect',{x:13,y:-6,width:9,height:12,rx:3,fill:'#313c46'});
    add(g,'rect',{x:17.5,y:-4,width:2.2,height:8,rx:1,fill:'#79c2be'});
    add(g,'circle',{cx:0,cy:0,r:6.8,fill:'#494950'});
    add(g,'circle',{cx:0,cy:0,r:5,fill:'#f8f7f5'});
    add(g,'circle',{cx:0,cy:0,r:2.7,fill:'var(--rn-rose)'});
    add(g,'polygon',{points:'24,-6.8 38,0 24,6.8 27,0',fill:'#106967',stroke:'#fff','stroke-width':1.2,'stroke-linejoin':'round'});
    return g;
  }
  const departure=60, deadline=420, half=44, unitsPerMeter=88;
  const edges=[[-1,0,0,1],[0,1,1,0],[1,0,0,1],[0,-1,1,0]];
  const edgePoint=([nx,ny,tx,ty],u)=>[nx*half+tx*u,ny*half+ty*u];
  const position=f=>pose(Math.PI*.5*f);
  const percent=n=>Number(n.toFixed(2))+'%';
  const palette={live:'#8b234d',prior:'#d18aa6',off:'#89858a',track:'#106967'};
  // For this unobstructed convex target any front-facing ray has a clear path.
  // Its closest possible hit is 120 - sqrt(2)*44 units, beyond 0.5 m.
  function interval(p,side){
    const [nx,ny,tx,ty]=side;
    const depth=p.x*nx+p.y*ny-half;
    const along=p.x*tx+p.y*ty;
    if(depth<=0 || depth>3*unitsPerMeter)return null;
    const extent=Math.min(depth*Math.sqrt(3), Math.sqrt((3*unitsPerMeter)**2-depth**2));
    const lo=Math.max(-half,along-extent),hi=Math.min(half,along+extent);
    return lo<=hi ? [lo,hi] : null;
  }
  function sees(p,point) {
    const vx=p.x-point.x,vy=p.y-point.y;
    const distance=Math.hypot(vx,vy);
    const side=edges[point.side];
    return distance>=.5*unitsPerMeter && distance<=3*unitsPerMeter &&
      vx*side[0]+vy*side[1]>=distance*.5;
  }
  function firstVisible(point){
    if(sees(position(0),point))return 0;
    for(let j=1;j<=360;j++){
      if(!sees(position(j/360),point))continue;
      let a=(j-1)/360,b=j/360;
      for(let k=0;k<38;k++) {
        const middle=(a+b)/2;
        if(sees(position(middle),point))b=middle;else a=middle;
      }
      return b;
    }
    return Infinity;
  }
  const points=edges.flatMap((edge,side)=>[-33,-11,11,33].map(u=>{
    const [x,y]=edgePoint(edge,u);
    const point={x,y,side};
    point.first=firstVisible(point);
    return point;
  }));
  const hits=points.map(q=>q.first).filter(Number.isFinite).sort((a,b)=>a-b);
  const pctPerPoint=100/points.length;
  const atTime=(f,end)=>departure+f*(end-departure);
  const labelNow=ui.querySelector('.rn-now'),labelBefore=ui.querySelector('.rn-before');
  const labelUnseen=ui.querySelector('.rn-unseen'),labelCount=ui.querySelector('.rn-live-count');
  function attrs(node,values){for(const [name,value] of Object.entries(values))node.setAttribute(name,value);}
  function routePart(start,finish) {
    const a=position(start),b=position(finish);
    return 'M'+a.x+' '+a.y+(start===finish?'':' A'+radius+' '+radius+' 0 0 0 '+b.x+' '+b.y);
  }
  function footprint(w,end) {
    const lang=copy[ui.lang];
    const svg=plate(portrait,w,234,lang.planAlt);
    const defs=add(svg,'defs',{});
    const shades=['fan','line'].map((key,k)=>{
      const grad=add(defs,'linearGradient',{id:'rn-live-'+key,gradientUnits:'userSpaceOnUse'});
      const values=k?[.34,.54,.91]:[.025,.105,.245];
      values.forEach((v,j)=>add(grad,'stop',{offset:[0,.55,1][j],'stop-color':'#a22a57','stop-opacity':v}));
      return grad;
    });
    const g=add(svg,'g',{transform:'translate('+(Math.round(w/2)+32)+' 69)'});
    add(g,'path',{d:routePart(0,1),fill:'none',stroke:'#87939c','stroke-width':2,'stroke-dasharray':'4 5','stroke-linecap':'round'});
    const travelled=add(g,'path',{fill:'none',stroke:palette.track,'stroke-width':2.2,'stroke-linecap':'round'});
    add(g,'circle',{cx:-radius,cy:0,r:4,fill:'#fff',stroke:palette.track,'stroke-width':1.8});
    add(g,'circle',{cx:0,cy:radius,r:4,fill:'#fff',stroke:'#667683','stroke-width':1.6});
    add(g,'text',{x:-radius,y:-29,'text-anchor':'middle'},departure+lang.unit);
    add(g,'text',{x:44,y:radius+4,'text-anchor':'start'},end+lang.unit);
    const fans=edges.map(()=>add(g,'polygon',{fill:'url(#rn-live-fan)'}));
    const rays=points.map(q=>add(g,'line',{class:'rn-ray',x2:q.x,y2:q.y,'stroke-linecap':'round',stroke:'url(#rn-live-line)','stroke-width':1.3}));
    add(g,'rect',{x:-44,y:-44,width:88,height:88,rx:2,fill:'#ece8e1',stroke:'#77747a','stroke-width':1.35});
    add(g,'rect',{x:-38,y:-38,width:76,height:76,rx:2,fill:'#f5f1ea',stroke:'#d4cec3','stroke-width':1});
    const book=add(g,'g',{transform:'translate(-13 1) rotate(-12)'});
    add(book,'rect',{x:-13,y:-17,width:26,height:37,rx:1.4,fill:'#c9c4ba',stroke:'#8d8a84','stroke-width':.8});
    add(book,'rect',{x:-13,y:-17,width:26,height:35,rx:1.4,fill:'#d4dae0',stroke:'#808791','stroke-width':.9});
    add(book,'line',{x1:-9,y1:-17,x2:-9,y2:18,stroke:'#818994','stroke-width':1});
    for(const [yl,xr] of [[-8,7],[-4,4]])add(book,'line',{x1:-5,y1:yl,x2:xr,y2:yl,stroke:'#888f98','stroke-width':1.3});
    add(g,'ellipse',{cx:26,cy:-13,rx:4.2,ry:3.2,stroke:'#aaa194','stroke-width':1,fill:'none'});
    add(g,'circle',{cx:17,cy:-13,r:10,fill:'#fffcf7',stroke:'#aaa194','stroke-width':1});
    add(g,'circle',{cx:17,cy:-13,r:6.7,fill:'#957861'});
    const bands=edges.map((edge,i)=>{
      // Along this quarter circle, the left interval shrinks and the lower
      // interval grows. Previously covered edge is the union with the start.
      const initial=interval(position(0),edge);
      if(initial) {
        const [a,b]=initial.map(u=>edgePoint(edge,u));
        add(g,'line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:palette.prior,'stroke-width':3.6,'stroke-linecap':'round'});
      }
      return add(g,'line',{class:'rn-visible-edge',stroke:palette.live,'stroke-width':3.8,'stroke-linecap':'round'});
    });
    const marks=points.map(q=>({
      halo:add(g,'circle',{cx:q.x,cy:q.y,r:8.2,fill:'#ac2655',opacity:0}),
      dot:add(g,'circle',{cx:q.x,cy:q.y,r:4.5,class:'rn-sample'})
    }));
    const rover=robot(g,0,'rn-rover');
    visual={svg,shades,travelled,fans,rays,bands,marks,rover};
  }
  function drawScene(f) {
    const p=position(f);
    const {rover,shades,travelled,fans,rays,bands,marks}=visual;
    rover.setAttribute('transform',p.transform);
    travelled.setAttribute('d',routePart(0,f));
    for(const grad of shades)attrs(grad,{x1:p.x,y1:p.y,x2:p.x*.35,y2:p.y*.35});
    edges.forEach((edge,i)=>{
      const span=interval(p,edge);
      fans[i].setAttribute('opacity',span?1:0);
      bands[i].setAttribute('opacity',span?1:0);
      if(!span)return;
      const [a,b]=span.map(u=>edgePoint(edge,u));
      fans[i].setAttribute('points',p.x+','+p.y+' '+a.join(',')+' '+b.join(','));
      attrs(bands[i],{x1:a[0],y1:a[1],x2:b[0],y2:b[1]});
    });
    let visible=0,total=0;
    points.forEach((q,i)=>{
      const now=sees(p,q),seen=now||q.first<=f;
      const {dot,halo}=marks[i];
      if(now)visible++;
      if(seen)total++;
      attrs(rays[i],{x1:p.x,y1:p.y,opacity:now?1:0});
      halo.setAttribute('opacity',now ? .14 : 0);
      attrs(dot,{'data-state':now?'current':seen?'past':'unseen',
        r:now?5:4.2,fill:now?palette.live:seen?'#efd0da':'#fff',
        stroke:now?'#fff':seen?'#ad5173':palette.off,'stroke-width':1.5});
    });
    labelNow.textContent=visible;
    labelBefore.textContent=total-visible;
    labelUnseen.textContent=points.length-total;
    labelCount.textContent=copy[ui.lang].count+' '+total+'/'+points.length+' · OFC '+percent(total*pctPerPoint);
    return total*pctPerPoint;
  }
  function integralPlot(w,end,score) {
    const lang=copy[ui.lang],h=234;
    const svg=plate(sample,w,h,lang.curveAlt+score+'%');
    const l=64,r=w-7,t=12,b=h-46;
    const x=sec=>l+8+sec/deadline*(r-l-16);
    const y=v=>b-8-v/100*(b-t-16);
    add(svg,'rect',{'data-chart-frame':'',x:l,y:t,width:r-l,height:b-t,stroke:'var(--rn-rule)',fill:'none'});
    for(const v of [0,25,50,75,100]) {
      add(svg,'line',{x1:l,x2:r,y1:y(v),y2:y(v),stroke:'var(--rn-grid)'});
      add(svg,'text',{x:l-8,y:y(v)+4,'text-anchor':'end'},v);
    }
    for(const sec of [0,140,280,420]){
      if(sec>0&&sec<420)add(svg,'line',{x1:x(sec),x2:x(sec),y1:y(0),y2:y(55),stroke:'var(--rn-grid)'});
      add(svg,'text',{x:x(sec),y:b+16,'text-anchor':'middle'},sec);
    }
    add(svg,'text',{x:(l+r)/2,y:h-6,'text-anchor':'middle',class:'axis-title','data-axis':'x'},lang.x);
    add(svg,'text',{transform:'translate(15 '+(t+b)/2+') rotate(-90)','text-anchor':'middle',class:'axis-title','data-axis':'y'},lang.y);
    let d='M'+x(0)+' '+y(0);
    hits.forEach((f,j)=>{d+=' H'+x(atTime(f,end))+' V'+y(pctPerPoint*(j+1));});
    d+=' H'+x(deadline);
    const area=d+' V'+y(0)+' Z';
    add(svg,'path',{d:area,fill:'#f9eff3'});
    add(svg,'path',{d,stroke:'#b68396','stroke-width':1.7,'stroke-dasharray':'4 3',fill:'none'});
    const clip=add(add(svg,'defs',{}),'clipPath',{id:'rn-live-revealed'});
    const reveal=add(clip,'rect',{x:l,y:t,width:0,height:b-t});
    const past=add(svg,'g',{'clip-path':'url(#rn-live-revealed)'});
    add(past,'path',{class:'rn-area',d:area});
    add(past,'path',{class:'rn-curve',d});
    add(svg,'circle',{cx:x(deadline),cy:y(pctPerPoint*hits.length),r:3.2,class:'rn-end'});
    const read=add(svg,'text',{x:(l+r)/2,y:y(85),'text-anchor':'middle',class:'rn-chart-live'});
    add(svg,'text',{x:(l+r)/2,y:y(65),'text-anchor':'middle'},lang.endValue+' AUC = '+score+'%');
    const cursor=add(svg,'g',{'aria-hidden':'true'});
    add(cursor,'line',{x1:0,x2:0,y1:y(56),y2:b,stroke:palette.track,'stroke-width':1.4});
    const dot=add(cursor,'circle',{cx:0,r:4.8,fill:palette.track,stroke:'#fff','stroke-width':1.5});
    plotCursor={x,y,l,reveal,cursor,dot,read};
  }
  function syncMotion(){
    if(!visual||!plotCursor)return;
    const lang=copy[ui.lang],end=Number(slider.value);
    const time=atTime(progress,end);
    const score=drawScene(progress);
    const {x,y,l,reveal,cursor,dot,read}=plotCursor;
    const timeLabel=Number(time.toFixed(1))+lang.unit;
    cursor.setAttribute('transform','translate('+x(time)+' 0)');
    dot.setAttribute('cy',y(score));
    reveal.setAttribute('width',x(time)-l);
    read.textContent='OFC('+timeLabel+') = '+percent(score);
    scrub.value=time.toFixed(1);
    clock.textContent=timeLabel;
    scrub.setAttribute('aria-valuetext',timeLabel+' · '+labelCount.textContent);
    play.textContent=quiet?(preview||progress===1?lang.first:lang.step):playing?lang.pause:preview?lang.play:progress===1?lang.again:lang.resume;
  }
  function drawDemo(){
    if(!guide.open)return;
    const lang=copy[ui.lang],end=Number(slider.value);
    const area=hits.reduce((a,f)=>a+(deadline-atTime(f,end))*pctPerPoint,0);
    const mean=area/deadline;
    scrub.max=String(end);
    scrub.setAttribute('aria-label',lang.seek);
    slider.setAttribute('aria-valuetext',end+lang.unit);
    ui.querySelector('.rn-readout').textContent=end+lang.unit;
    ui.querySelector('.rn-numerator').textContent=area.toLocaleString('en-US',{maximumFractionDigits:1});
    ui.querySelector('.rn-score').textContent=mean.toFixed(1)+'%';
    ui.querySelector('.rn-ratio').textContent=hits.length+' / '+points.length+' × 100% =';
    ui.querySelector('.rn-final-value').textContent=percent(hits.length*pctPerPoint);
    const w=Math.floor(portrait.getBoundingClientRect().width);
    const cw=Math.floor(sample.getBoundingClientRect().width);
    if(w<180||cw<180)return;
    footprint(w,end);
    integralPlot(cw,end,mean.toFixed(1));
    syncMotion();
  }
  function stopMotion(){
    if(animation)cancelAnimationFrame(animation);
    playing=false;
    animation=0;
    syncMotion();
  }
  function advance(now){
    if(!playing)return;
    const dt=Math.min(100,Math.max(0,now-lastTime));
    lastTime=Math.max(lastTime,now);
    progress=Math.min(1,progress+dt/8500);
    if(progress===1){stopMotion();return;}
    syncMotion();
    animation=requestAnimationFrame(advance);
  }
  play.addEventListener('click',()=>{
    if(playing){stopMotion();return;}
    const restart=preview||progress>=1;
    preview=false;
    if(restart)progress=0;
    if(quiet) {
      if(!restart)progress=Math.min(1,progress+1/12+1e-12);
      syncMotion();return;
    }
    playing=true;
    lastTime=performance.now()+(restart?300:0);
    syncMotion();
    animation=requestAnimationFrame(advance);
  });
  scrub.addEventListener('input',()=>{
    const selected=Number(scrub.value);
    preview=false;
    progress=Math.min(1,Math.max(0,(selected-departure)/(Number(slider.value)-departure)));
    stopMotion();
  });
  // The HB1 point cloud and route samples share a centimetre coordinate frame.
  // Render a top-down maximum-height projection of the six-centimetre grid.
  const trialCursors=[];
  const status=ui.querySelector('.rn-status');
  let baseMap, positions, pending=false, failed=false;
  function projectMap(xyz) {
    const layer=document.createElement('canvas');
    const w=layer.width=375,h=layer.height=325;
    const ct=layer.getContext('2d'),pixels=ct.createImageData(w,h);
    const cells=new Uint8Array(w*h);
    for(let j=0;j<xyz.length;j+=3){
      const x=Math.round((xyz[j]+792)/6), y=Math.round((492-xyz[j+1])/6);
      if(x<0||y<0||x>=w||y>=h)continue;
      cells[y*w+x]=Math.max(cells[y*w+x], Math.min(255,xyz[j+2]+8));
    }
    for(let cell=0;cell<cells.length;cell++){
      const value=cells[cell], blend=Math.max(0,value-8)/216;
      const [r,g,b]=value===0 ? [21,23,36] : value<15 ? [46,51,74] : [67+107*blend,79+112*blend,108+113*blend];
      pixels.data.set([r,g,b,255],4*cell);
    }
    ct.putImageData(pixels,0,0);
    return layer;
  }
  function setStatus(){
    status.hidden=!pending&&!failed;
    if(!status.hidden) status.textContent=failed
      ? RoseLanguage.t('Unable to load the routes. Close and reopen to retry.', '경로를 불러오지 못했습니다. 접었다 다시 열면 재시도합니다.')
      : RoseLanguage.t('Loading the recorded routes…', '주행 기록을 불러오는 중…');
  }
  async function prepareTrails(){
    if(pending||positions||!fold.open||fold.hidden||ui.hidden)return;
    pending=true; failed=false; setStatus();
    try {
      const [xyz, tracks]=await Promise.all([scene.cloudFor(runs[0].scene),loadTracks(question)]);
      const paths=runs.map(run=>tracks[run.id]);
      if(paths.some(path=>!path?.length)||!xyz.length)throw new Error('Missing trajectory or point cloud');
      baseMap=projectMap(xyz);
      positions=paths;
      trackSlider.disabled=false;
    } catch(error) {
      failed=true;
      console.warn('HB1 comparison unavailable', error);
    }
    pending=false;
    setStatus();
    if(!failed)drawBoth();
  }
  function renderTrails(){
    if(!fold.open||!positions||ui.hidden)return;
    const seconds=Number(trackSlider.value), t=seconds*100;
    const lang=copy[ui.lang];
    trackTime.textContent=seconds+lang.unit;
    trackSlider.setAttribute('aria-valuetext',trackTime.textContent);
    charts.forEach((fig,i)=>{
      const run=runs[i],route=positions[i],map=fig.querySelector('.rn-map');
      const ctx=map.getContext('2d'),toX=x=>(x+795)*.4,toY=y=>(495-y)*.4;
      ctx.drawImage(baseMap,0,0,900,780);
      const start=[toX(route[0][1]),toY(route[0][2])];
      let tip=start, bearing=null;
      ctx.beginPath();ctx.moveTo(...start);
      for(let j=1;j<route.length;j++){
        const [a,x,y]=route[j-1],[b,u,v]=route[j];
        const frac=Math.max(0,Math.min(1,(t-a)/Math.max(1,b-a)));
        tip=[toX(x+(u-x)*frac),toY(y+(v-y)*frac)];
        // Positions are in map coordinates and the image y axis points downward.
        // Keep the last nonzero direction through a stop.
        if(frac>0 && (u!==x || v!==y)) bearing=Math.atan2(y-v,u-x);
        ctx.lineTo(...tip);
        if(t<=b)break;
      }
      ctx.lineJoin='round';ctx.lineCap='round';
      ctx.strokeStyle='#35152d';ctx.lineWidth=10;ctx.stroke();
      ctx.strokeStyle='#ff6289';ctx.lineWidth=5.7;ctx.stroke();
      function dot(pos,r,color){
        ctx.beginPath();ctx.arc(...pos,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      }
      dot(start,14,'#191724');dot(start,10,'#fff');
      if(bearing!==null) {
        dot(tip,27,'#ff507a38');
        ctx.save();ctx.translate(...tip);ctx.rotate(bearing);
        ctx.beginPath();ctx.moveTo(23,0);ctx.lineTo(-15,16);
        ctx.lineTo(-8,0);ctx.lineTo(-15,-16);ctx.closePath();
        ctx.strokeStyle='#30142c';ctx.lineWidth=9;ctx.stroke();
        ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke();
        ctx.fillStyle='#f23568';ctx.fill();ctx.restore();
      }
      const pct=run.events.reduce((sum,[at,amount])=>sum+(at<=seconds?amount:0),0);
      const status='OFC('+seconds+lang.unit+') = '+pct+'%';
      fig.querySelector('.rn-current').textContent=status;
      map.setAttribute('aria-label',lang.mapName+' · Seed '+run.seed+' · '+status);
      const marker=trialCursors[i];
      if(marker){
        marker.group.setAttribute('transform','translate('+marker.x(seconds)+' 0)');
        marker.group.setAttribute('opacity',seconds===600?0:1);
        marker.tip.setAttribute('cy',marker.y(pct));
      }
    });
  }
  function showScore(fig,index) {
    const events=runs[index].events;
    const area=events.reduce((n,[time,delta])=>n+(T-time)*delta,0);
    const total=events.reduce((n,p)=>n+p[1],0);
    fig.querySelector('.rn-calc').textContent=ui.dataset.focus==='auc'
      ? area.toLocaleString('en-US',{maximumFractionDigits:1})+' %·s ÷ '+T+' s ≈ '+(area/T).toFixed(1)+'%'
      : 'OFC('+T+' s) = '+events.map(p=>p[1]+'%').join(' + ')+' = '+total+'%';
  }
  function focusMetric(key) {
    ui.dataset.focus=key;
    ui.querySelector('.rn-keytext').textContent=copy[ui.lang][key];
    if(!fold.hidden) charts.forEach(showScore);
  }
  function draw(fig,index) {
    const plot=fig.querySelector('.rn-plot');
    const width=Math.floor(plot.getBoundingClientRect().width);
    if (!fold.open || width<100) return;
    const text=copy[ui.lang];
    const run=runs[index];
    const total=run.events.reduce((n,p)=>n+p[1],0);
    const mean=run.events.reduce((n,p)=>n+p[1]*(T-p[0])/T,0);
    const full=run.events[run.events.length-1][0].toFixed(1);
    const time=text.when+full+text.unit;
    fig.querySelector('.rn-ofc strong').textContent=total+'%';
    fig.querySelector('.rn-auc strong').textContent=mean.toFixed(1)+'%';
    fig.querySelector('.rn-time').textContent=time;
    const h=ui.lang==='en'?176:161;
    const l=64,r=width-7,t=4,b=h-44, inset=8;
    const x=s=>l+inset+s/T*(r-l-2*inset);
    const y=p=>b-inset-p/100*(b-t-2*inset);
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 '+width+' '+h);
    svg.setAttribute('height',h);
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label','Seed '+run.seed+' · OFC(T) '+total+'% · AUC '+mean.toFixed(1)+'% · '+time);
    function mark(tag,attrs,caption) {
      const el=document.createElementNS(ns,tag);
      Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));
      if(caption!=null) el.textContent=caption;
      svg.appendChild(el);
      return el;
    }
    mark('rect',{'data-chart-frame':'',x:l,y:t,width:r-l,height:b-t,stroke:'var(--rn-rule)',fill:'none'});
    const xticks=width<245?[0,T/2,T]:[0,T/3,2*T/3,T];
    xticks.forEach(s=>{
      if (s>0 && s<T) mark('line',{x1:x(s),x2:x(s),y1:t,y2:b,stroke:'var(--rn-grid)'});
      mark('text',{x:x(s),y:b+16,'text-anchor':'middle',class:'rn-tick'},String(s));
    });
    [0,50,100].forEach(p=>{
      mark('line',{x1:l,x2:r,y1:y(p),y2:y(p),stroke:'var(--rn-grid)'});
      mark('text',{x:l-9,y:y(p)+4,'text-anchor':'end'},p);
    });
    mark('text',{x:(l+r)/2,y:h-5,'text-anchor':'middle',class:'axis-title','data-axis':'x'},text.x);
    mark('text',{transform:'translate(15 '+((t+b)/2)+') rotate(-90)','text-anchor':'middle',class:'axis-title','data-axis':'y'},text.y);
    let line='M'+x(0)+' '+y(0),pct=0;
    run.events.forEach(([s,delta])=>{pct+=delta;line+=' H'+x(s)+' V'+y(pct);});
    line+=' H'+x(T);
    mark('path',{class:'rn-area',d:line+' V'+y(0)+' Z'});
    mark('path',{class:'rn-curve',d:line});
    mark('circle',{class:'rn-end',cx:x(T),cy:y(total),r:3.2});
    const group=mark('g',{'aria-hidden':'true'});
    add(group,'line',{x1:0,x2:0,y1:t,y2:b,stroke:'#526678','stroke-width':1.5});
    const tip=add(group,'circle',{cx:0,cy:y(total),r:4.8,fill:'#526678',stroke:'var(--rn-panel)','stroke-width':1.5});
    trialCursors[index]={group,tip,x,y};
    plot.replaceChildren(svg);
    const tickLabels=[...svg.querySelectorAll('.rn-tick')];
    const bounds=[...svg.querySelectorAll('text')].map(el=>({el,box:el.getBoundingClientRect()}));
    for (const item of bounds) {
      if (!tickLabels.slice(1,-1).includes(item.el)) continue;
      const a=item.box;
      if (bounds.some(({el,box:c})=>el!==item.el && a.left<c.right+4 && c.left<a.right+4 && a.top<c.bottom+4 && c.top<a.bottom+4)) item.el.remove();
    }
  }
  function drawBoth() {
    if(ui.hidden)return;
    drawDemo();
    if(fold.open && positions) {
      charts.forEach(draw);
      renderTrails();
    }
  }
  trackSlider.addEventListener('input',renderTrails);
  slider.addEventListener('input',()=>{stopMotion();drawDemo();});
  guide.addEventListener('toggle',()=>{if(!guide.open)stopMotion();else drawDemo();});
  fold.addEventListener('toggle',()=>{if(fold.open){prepareTrails();drawBoth();}});
  new ResizeObserver(drawBoth).observe(ui);
  return function update(stat) {
    if(ui.hidden){stopMotion();return;}
    ui.lang=document.documentElement.lang;
    focusMetric(stat==='auc'?'auc':'ofc');
    setStatus();
    prepareTrails();
    drawBoth();
  };
}
